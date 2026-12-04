import crypto from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { trackingLookupParamSchema } from '@harborstone/shared';
import { prisma } from '../db/prisma';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { sseHub } from '../services/sse.service';

function openSseChannel(
  request: FastifyRequest,
  reply: FastifyReply,
  options: {
    userId?: string;
    role?: 'OWNER' | 'ADMIN';
    publicTrackingCode?: string;
  }
): void {
  reply.hijack();
  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  const clientId = crypto.randomUUID();
  sseHub.addClient({
    id: clientId,
    reply,
    ...options
  });

  const keepAlive = setInterval(() => {
    try {
      reply.raw.write(': heartbeat\n\n');
    } catch {
      clearInterval(keepAlive);
      sseHub.removeClient(clientId);
    }
  }, 25000);

  request.raw.on('close', () => {
    clearInterval(keepAlive);
    sseHub.removeClient(clientId);
  });
}

export async function streamRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/stream/owner', { preHandler: requireAuth }, async (request, reply) => {
    openSseChannel(request, reply, {
      userId: request.authUser!.id,
      role: request.authUser!.role
    });
  });

  app.get('/api/stream/admin', { preHandler: requireAdmin }, async (request, reply) => {
    openSseChannel(request, reply, {
      userId: request.authUser!.id,
      role: 'ADMIN'
    });
  });

  app.get('/api/stream/public/:trackingCode', async (request, reply) => {
    const parsed = trackingLookupParamSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid Tracking ID format' });
    }

    const pkg = await prisma.package.findFirst({
      where: {
        trackingCode: parsed.data.trackingCode,
        publicTrackingEnabled: true
      },
      select: { trackingCode: true }
    });

    if (!pkg) {
      return reply.code(404).send({ error: 'Public tracking stream unavailable' });
    }

    openSseChannel(request, reply, {
      publicTrackingCode: pkg.trackingCode
    });
  });
}
