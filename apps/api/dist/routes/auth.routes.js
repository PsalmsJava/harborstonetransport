"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRoutes = authRoutes;
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
const security_1 = require("../utils/security");
const auth_1 = require("../middleware/auth");
const audit_service_1 = require("../services/audit.service");
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
async function authRoutes(app) {
    app.post('/api/auth/register', {
        config: {
            rateLimit: {
                max: 10,
                timeWindow: '15 minutes'
            }
        }
    }, async (request, reply) => {
        const parsed = shared_1.registerSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const { fullName, email, phone, companyName, password } = parsed.data;
        const existing = await prisma_1.prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (existing) {
            return reply.code(409).send({
                error: 'An account with this email already exists'
            });
        }
        const passwordHash = await (0, security_1.hashPassword)(password);
        const rawSessionToken = (0, security_1.generateOpaqueToken)(32);
        const csrfToken = (0, security_1.generateOpaqueToken)(24);
        const expiresAt = new Date(Date.now() + auth_1.SESSION_TTL_MS);
        const user = await prisma_1.prisma.$transaction(async (tx) => {
            const created = await tx.user.create({
                data: {
                    email,
                    fullName,
                    phone,
                    companyName: companyName || null,
                    passwordHash,
                    role: 'OWNER'
                },
                select: {
                    id: true,
                    email: true,
                    fullName: true,
                    phone: true,
                    companyName: true,
                    role: true,
                    totpEnabled: true
                }
            });
            await tx.session.create({
                data: {
                    userId: created.id,
                    tokenHash: (0, security_1.hashToken)(rawSessionToken),
                    csrfToken,
                    ipAddress: (0, auth_1.getClientIp)(request),
                    userAgent: (0, auth_1.getUserAgent)(request),
                    expiresAt
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: created.id,
                actorEmail: created.email,
                actorRole: created.role,
                action: 'USER_REGISTERED',
                resourceType: 'User',
                resourceId: created.id,
                summary: `Package Owner account registered for ${created.email}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return created;
        });
        (0, auth_1.setSessionCookie)(reply, rawSessionToken);
        return reply.code(201).send({ user, csrfToken });
    });
    app.post('/api/auth/login', {
        config: {
            rateLimit: {
                max: 15,
                timeWindow: '15 minutes'
            }
        }
    }, async (request, reply) => {
        const parsed = shared_1.loginSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Invalid login payload',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const { email, password, totpCode } = parsed.data;
        const ip = (0, auth_1.getClientIp)(request);
        const ua = (0, auth_1.getUserAgent)(request);
        const user = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            await (0, audit_service_1.writeAuditLog)({
                actorEmail: email,
                actorRole: 'ANONYMOUS',
                action: 'LOGIN_FAILED_UNKNOWN_USER',
                resourceType: 'Auth',
                resourceId: email,
                summary: `Failed sign-in attempt for unknown email ${email}`,
                ipAddress: ip,
                userAgent: ua
            });
            return reply.code(401).send({ error: 'Invalid email or password' });
        }
        if (!user.isActive) {
            return reply.code(403).send({
                error: 'Account suspended. Contact HarborStone Dispatch Support.'
            });
        }
        if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
            return reply.code(429).send({
                error: 'Account temporarily locked due to repeated failed attempts. Try again later.'
            });
        }
        const validPassword = await (0, security_1.verifyPassword)(password, user.passwordHash);
        if (!validPassword) {
            const nextAttempts = user.failedLoginAttempts + 1;
            const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
            await prisma_1.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: shouldLock ? 0 : nextAttempts,
                    lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_MS) : null
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED_BAD_PASSWORD',
                resourceType: 'User',
                resourceId: user.id,
                summary: shouldLock
                    ? `Account temporarily locked after ${MAX_FAILED_ATTEMPTS} failed sign-in attempts`
                    : `Failed sign-in attempt (${nextAttempts}/${MAX_FAILED_ATTEMPTS})`,
                ipAddress: ip,
                userAgent: ua
            });
            return reply.code(401).send({ error: 'Invalid email or password' });
        }
        if (user.totpEnabled && user.totpSecret) {
            if (!totpCode) {
                return reply.code(202).send({
                    requiresTotp: true,
                    message: 'Two-factor authentication code required'
                });
            }
            if (!(0, security_1.verifyTotpCode)(user.totpSecret, totpCode)) {
                await (0, audit_service_1.writeAuditLog)({
                    actorId: user.id,
                    actorEmail: user.email,
                    actorRole: user.role,
                    action: 'LOGIN_FAILED_BAD_TOTP',
                    resourceType: 'User',
                    resourceId: user.id,
                    summary: 'Invalid 2FA verification code during login',
                    ipAddress: ip,
                    userAgent: ua
                });
                return reply.code(401).send({ error: 'Invalid 2FA verification code' });
            }
        }
        const rawSessionToken = (0, security_1.generateOpaqueToken)(32);
        const csrfToken = (0, security_1.generateOpaqueToken)(24);
        const expiresAt = new Date(Date.now() + auth_1.SESSION_TTL_MS);
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: user.id },
                data: { failedLoginAttempts: 0, lockedUntil: null }
            });
            await tx.session.create({
                data: {
                    userId: user.id,
                    tokenHash: (0, security_1.hashToken)(rawSessionToken),
                    csrfToken,
                    ipAddress: ip,
                    userAgent: ua,
                    expiresAt
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: 'USER_LOGIN',
                resourceType: 'Session',
                resourceId: user.id,
                summary: `${user.role} signed in`,
                ipAddress: ip,
                userAgent: ua
            }, tx);
        });
        (0, auth_1.setSessionCookie)(reply, rawSessionToken);
        return reply.send({
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                phone: user.phone,
                companyName: user.companyName,
                role: user.role,
                totpEnabled: user.totpEnabled
            },
            csrfToken
        });
    });
    app.get('/api/auth/me', async (request, reply) => {
        if (!request.authUser || !request.authSession) {
            return reply.send({ user: null, csrfToken: null });
        }
        return reply.send({
            user: request.authUser,
            csrfToken: request.authSession.csrfToken
        });
    });
    app.post('/api/auth/logout', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        if (request.authSession) {
            await prisma_1.prisma.session.delete({ where: { id: request.authSession.id } }).catch(() => undefined);
        }
        (0, auth_1.clearSessionCookie)(reply);
        return reply.send({ success: true });
    });
    app.get('/api/auth/sessions', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const sessions = await prisma_1.prisma.session.findMany({
            where: {
                userId: request.authUser.id,
                expiresAt: { gt: new Date() }
            },
            orderBy: { lastActiveAt: 'desc' },
            select: {
                id: true,
                ipAddress: true,
                userAgent: true,
                lastActiveAt: true,
                createdAt: true,
                expiresAt: true
            }
        });
        return reply.send({
            sessions: sessions.map((s) => ({
                ...s,
                isCurrent: s.id === request.authSession.id
            }))
        });
    });
    app.delete('/api/auth/sessions/:id', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const { id } = request.params;
        const existing = await prisma_1.prisma.session.findFirst({
            where: { id, userId: request.authUser.id }
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Session not found' });
        }
        await prisma_1.prisma.session.delete({ where: { id } });
        if (id === request.authSession.id) {
            (0, auth_1.clearSessionCookie)(reply);
        }
        return reply.send({ success: true });
    });
    app.post('/api/auth/change-password', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const parsed = shared_1.changePasswordSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const user = await prisma_1.prisma.user.findUnique({ where: { id: request.authUser.id } });
        if (!user) {
            return reply.code(404).send({ error: 'User not found' });
        }
        const matches = await (0, security_1.verifyPassword)(parsed.data.currentPassword, user.passwordHash);
        if (!matches) {
            return reply.code(400).send({ error: 'Current password is incorrect' });
        }
        const newHash = await (0, security_1.hashPassword)(parsed.data.newPassword);
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: user.id },
                data: { passwordHash: newHash }
            });
            // Revoke all other sessions on password change
            await tx.session.deleteMany({
                where: {
                    userId: user.id,
                    id: { not: request.authSession.id }
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: 'PASSWORD_CHANGED',
                resourceType: 'User',
                resourceId: user.id,
                summary: 'User updated password and revoked other active sessions',
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
        });
        return reply.send({ success: true });
    });
    app.post('/api/auth/2fa/setup', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const secret = (0, security_1.generateTotpSecret)();
        await prisma_1.prisma.user.update({
            where: { id: request.authUser.id },
            data: { totpSecret: secret, totpEnabled: false }
        });
        return reply.send({
            secret,
            otpauthUri: (0, security_1.buildOtpAuthUri)(request.authUser.email, secret)
        });
    });
    app.post('/api/auth/2fa/enable', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const parsed = shared_1.totpVerifySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Enter a valid 6-digit code' });
        }
        const user = await prisma_1.prisma.user.findUnique({ where: { id: request.authUser.id } });
        if (!user?.totpSecret) {
            return reply.code(400).send({ error: 'Run 2FA setup first' });
        }
        if (!(0, security_1.verifyTotpCode)(user.totpSecret, parsed.data.code)) {
            return reply.code(400).send({ error: 'Verification code does not match' });
        }
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { totpEnabled: true }
        });
        await (0, audit_service_1.writeAuditLog)({
            actorId: user.id,
            actorEmail: user.email,
            actorRole: user.role,
            action: 'TOTP_ENABLED',
            resourceType: 'User',
            resourceId: user.id,
            summary: 'Two-factor authentication enabled',
            ipAddress: (0, auth_1.getClientIp)(request),
            userAgent: (0, auth_1.getUserAgent)(request)
        });
        return reply.send({ success: true, totpEnabled: true });
    });
    app.post('/api/auth/2fa/disable', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const parsed = shared_1.totpVerifySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Enter a valid 6-digit code to disable 2FA' });
        }
        const user = await prisma_1.prisma.user.findUnique({ where: { id: request.authUser.id } });
        if (!user?.totpEnabled || !user.totpSecret) {
            return reply.code(400).send({ error: '2FA is not currently enabled' });
        }
        if (!(0, security_1.verifyTotpCode)(user.totpSecret, parsed.data.code)) {
            return reply.code(400).send({ error: 'Invalid verification code' });
        }
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { totpEnabled: false, totpSecret: null }
        });
        await (0, audit_service_1.writeAuditLog)({
            actorId: user.id,
            actorEmail: user.email,
            actorRole: user.role,
            action: 'TOTP_DISABLED',
            resourceType: 'User',
            resourceId: user.id,
            summary: 'Two-factor authentication disabled',
            ipAddress: (0, auth_1.getClientIp)(request),
            userAgent: (0, auth_1.getUserAgent)(request)
        });
        return reply.send({ success: true, totpEnabled: false });
    });
}
