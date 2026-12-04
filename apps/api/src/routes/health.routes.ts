import type { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/health', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return reply.send({
        status: 'ok',
        service: 'harborstone-transport-api',
        timestamp: new Date().toISOString()
      });
    } catch {
      return reply.code(503).send({
        status: 'degraded',
        service: 'harborstone-transport-api'
      });
    }
  });
}
