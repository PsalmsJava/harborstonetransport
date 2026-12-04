import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { env } from './config/env';
import { attachAuthContext } from './middleware/auth';
import { healthRoutes } from './routes/health.routes';
import { publicRoutes } from './routes/public.routes';
import { authRoutes } from './routes/auth.routes';
import { ordersRoutes } from './routes/orders.routes';
import { packagesRoutes } from './routes/packages.routes';
import { adminRoutes, DRIVER_UPLOADS_DIR } from './routes/admin.routes';
import { streamRoutes } from './routes/stream.routes';

const SAFE_DRIVER_IMAGE_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === 'development',
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 1024 * 1024 // 1 MB JSON payload limit
  });

  await app.register(helmet, {
    global: true,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    }
  });

  await app.register(cors, {
    delegator: (request, cb) => {
      const origin = request.headers.origin;
      const host = request.headers.host;
      const sameHostOrigin = host ? `${request.protocol}://${host}` : '';
      if (
        !origin ||
        env.allowedOrigins.includes(origin) ||
        (sameHostOrigin && origin === sameHostOrigin)
      ) {
        return cb(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'X-CSRF-Token']
        });
      }
      return cb(new Error('Origin not allowed by CORS policy'), { origin: false });
    }
  });

  await app.register(cookie, {
    secret: env.SESSION_SECRET
  });

  await app.register(rateLimit, {
    global: true,
    max: 180,
    timeWindow: '1 minute'
  });

  await app.register(multipart, {
    limits: {
      files: 1,
      fileSize: 2 * 1024 * 1024
    }
  });

  app.addHook('preHandler', attachAuthContext);

  // Serve strictly verified uploaded driver badge images
  app.get('/api/uploads/drivers/:filename', async (request, reply) => {
    const { filename } = request.params as { filename: string };
    if (!SAFE_DRIVER_IMAGE_RE.test(filename)) {
      return reply.code(404).send({ error: 'File not found' });
    }
    const targetPath = path.join(DRIVER_UPLOADS_DIR, filename);
    try {
      const data = await fs.readFile(targetPath);
      const ext = filename.split('.').pop();
      const mime =
        ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      return reply
        .header('Content-Type', mime)
        .header('X-Content-Type-Options', 'nosniff')
        .header('Content-Security-Policy', "default-src 'none'")
        .header('Cache-Control', 'public, max-age=86400')
        .send(data);
    } catch {
      return reply.code(404).send({ error: 'File not found' });
    }
  });

  await app.register(healthRoutes);
  await app.register(publicRoutes);
  await app.register(authRoutes);
  await app.register(ordersRoutes);
  await app.register(packagesRoutes);
  await app.register(adminRoutes);
  await app.register(streamRoutes);

  // Unified production SPA hosting (serves apps/web/dist under the same origin)
  const webDistCandidates = [
    path.resolve(__dirname, '../../web/dist'),
    path.resolve(process.cwd(), 'apps/web/dist'),
    path.resolve(process.cwd(), '../web/dist')
  ];
  const webDistPath = webDistCandidates.find((candidate) => fsSync.existsSync(candidate));
  if (webDistPath) {
    await app.register(fastifyStatic, {
      root: webDistPath,
      prefix: '/'
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: 'API route not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  app.setErrorHandler((error, request, reply) => {
    if (error.code === 'FST_REQ_FILE_TOO_LARGE' || error.statusCode === 413) {
      return reply.code(413).send({ error: 'Uploaded file exceeds the 2 MB size limit' });
    }
    if (error.validation) {
      return reply.code(400).send({ error: 'Invalid request parameters' });
    }
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    request.log.error(error);
    return reply.code(500).send({
      error: 'An internal dispatch service error occurred'
    });
  });

  return app;
}
