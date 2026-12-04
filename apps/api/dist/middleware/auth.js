"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SESSION_TTL_MS = exports.SESSION_COOKIE_NAME = void 0;
exports.getClientIp = getClientIp;
exports.getUserAgent = getUserAgent;
exports.setSessionCookie = setSessionCookie;
exports.clearSessionCookie = clearSessionCookie;
exports.attachAuthContext = attachAuthContext;
exports.requireAuth = requireAuth;
exports.requireAdmin = requireAdmin;
const prisma_1 = require("../db/prisma");
const env_1 = require("../config/env");
const security_1 = require("../utils/security");
exports.SESSION_COOKIE_NAME = 'hst_session';
exports.SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
function getClientIp(request) {
    return request.ip || 'unknown';
}
function getUserAgent(request) {
    const ua = request.headers['user-agent'];
    return typeof ua === 'string' ? ua.slice(0, 240) : 'unknown';
}
function setSessionCookie(reply, rawToken) {
    reply.setCookie(exports.SESSION_COOKIE_NAME, rawToken, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: env_1.env.COOKIE_SECURE,
        maxAge: Math.floor(exports.SESSION_TTL_MS / 1000)
    });
}
function clearSessionCookie(reply) {
    reply.clearCookie(exports.SESSION_COOKIE_NAME, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: env_1.env.COOKIE_SECURE
    });
}
async function attachAuthContext(request) {
    request.authUser = null;
    request.authSession = null;
    const rawToken = request.cookies?.[exports.SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 32) {
        return;
    }
    const tokenHash = (0, security_1.hashToken)(rawToken);
    const session = await prisma_1.prisma.session.findUnique({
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
    if (!session)
        return;
    if (session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
        await prisma_1.prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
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
        prisma_1.prisma.session
            .update({
            where: { id: session.id },
            data: { lastActiveAt: new Date() }
        })
            .catch(() => undefined);
    }
}
async function requireAuth(request, reply) {
    if (!request.authUser || !request.authSession) {
        return reply.code(401).send({
            error: 'Authentication required',
            code: 'UNAUTHORIZED'
        });
    }
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
        const headerToken = request.headers['x-csrf-token'];
        if (typeof headerToken !== 'string' ||
            !(0, security_1.constantTimeEqual)(headerToken, request.authSession.csrfToken)) {
            return reply.code(403).send({
                error: 'Invalid or missing CSRF verification token',
                code: 'CSRF_MISMATCH'
            });
        }
    }
}
async function requireAdmin(request, reply) {
    await requireAuth(request, reply);
    if (reply.sent)
        return;
    if (request.authUser?.role !== 'ADMIN') {
        return reply.code(403).send({
            error: 'Administrator privileges required',
            code: 'FORBIDDEN'
        });
    }
}
