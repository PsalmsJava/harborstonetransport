import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import { constantTimeEqual, hashToken } from '../utils/security';

export const SESSION_COOKIE_NAME = 'hst_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  companyName: string | null;
  role: 'OWNER' | 'ADMIN';
  isActive: boolean;
  totpEnabled: boolean;
}

export interface AuthSession {
  id: string;
  csrfToken: string;
  expiresAt: Date;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthUser | null;
    authSession: AuthSession | null;
  }
}

export function getClientIp(request: FastifyRequest): string {
  return request.ip || 'unknown';
}

export function getUserAgent(request: FastifyRequest): string {
  const ua = request.headers['user-agent'];
  return typeof ua === 'string' ? ua.slice(0, 240) : 'unknown';
}

export function setSessionCookie(reply: FastifyReply, rawToken: string): void {
  reply.setCookie(SESSION_COOKIE_NAME, rawToken, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: env.COOKIE_SECURE,
    maxAge: Math.floor(SESSION_TTL_MS / 1000)
  });
}

export function clearSessionCookie(reply: FastifyReply): void {
  reply.clearCookie(SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: env.COOKIE_SECURE
  });
}

export async function attachAuthContext(request: FastifyRequest): Promise<void> {
  request.authUser = null;
  request.authSession = null;

  const rawToken = request.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 32) {
    return;
  }

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          companyName: true,
          role: true,
          isActive: true,
          totpEnabled: true
        }
      }
    }
  });

  if (!session) return;

  if (session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return;
  }

  request.authUser = session.user;
  request.authSession = {
    id: session.id,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt
  };

  // Throttled activity update (at most once per 5 minutes)
  if (Date.now() - session.lastActiveAt.getTime() > 5 * 60 * 1000) {
    prisma.session
      .update({
        where: { id: session.id },
        data: { lastActiveAt: new Date() }
      })
      .catch(() => undefined);
  }
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.authUser || !request.authSession) {
    return reply.code(401).send({
      error: 'Authentication required',
      code: 'UNAUTHORIZED'
    });
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    const headerToken = request.headers['x-csrf-token'];
    if (
      typeof headerToken !== 'string' ||
      !constantTimeEqual(headerToken, request.authSession.csrfToken)
    ) {
      return reply.code(403).send({
        error: 'Invalid or missing CSRF verification token',
        code: 'CSRF_MISMATCH'
      });
    }
  }
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  await requireAuth(request, reply);
  if (reply.sent) return;

  if (request.authUser?.role !== 'ADMIN') {
    return reply.code(403).send({
      error: 'Administrator privileges required',
      code: 'FORBIDDEN'
    });
  }
}
