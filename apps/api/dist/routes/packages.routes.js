"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.packagesRoutes = packagesRoutes;
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const audit_service_1 = require("../services/audit.service");
const sse_service_1 = require("../services/sse.service");
async function packagesRoutes(app) {
    app.get('/api/packages', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const { status, q } = request.query;
        const validStatus = status && shared_1.PACKAGE_STATUSES.includes(status)
            ? status
            : undefined;
        const packages = await prisma_1.prisma.package.findMany({
            where: {
                ownerId: request.authUser.id,
                ...(validStatus ? { status: validStatus } : {}),
                ...(q
                    ? {
                        OR: [
                            { trackingCode: { contains: q, mode: 'insensitive' } },
                            { currentCity: { contains: q, mode: 'insensitive' } },
                            { destinationCity: { contains: q, mode: 'insensitive' } },
                            { order: { orderNumber: { contains: q, mode: 'insensitive' } } },
                            { order: { packageTitle: { contains: q, mode: 'insensitive' } } }
                        ]
                    }
                    : {})
            },
            orderBy: { updatedAt: 'desc' },
            include: {
                order: {
                    select: {
                        orderNumber: true,
                        packageTitle: true,
                        category: true,
                        weightKg: true,
                        dimensions: true,
                        serviceTier: true,
                        pickupAddress: true,
                        pickupCity: true,
                        recipientName: true,
                        recipientPhone: true,
                        deliveryAddress: true,
                        deliveryCity: true,
                        preferredPickupDate: true
                    }
                },
                driverAssignment: {
                    select: {
                        driverCode: true,
                        driverName: true,
                        driverPhone: true,
                        vehicleMakeModel: true,
                        vehicleColor: true,
                        licensePlate: true,
                        photoUrl: true,
                        pickupWindowStart: true,
                        pickupWindowEnd: true,
                        dispatchNotes: true
                    }
                },
                checkpoints: {
                    orderBy: { recordedAt: 'desc' },
                    take: 5
                }
            }
        });
        return reply.send({ packages });
    });
    app.get('/api/packages/history/summary', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const userId = request.authUser.id;
        const [packages, orders] = await Promise.all([
            prisma_1.prisma.package.findMany({
                where: { ownerId: userId },
                orderBy: { updatedAt: 'desc' },
                include: {
                    order: {
                        select: {
                            orderNumber: true,
                            packageTitle: true,
                            serviceTier: true,
                            pickupCity: true,
                            deliveryCity: true,
                            weightKg: true,
                            declaredValueUsd: true,
                            createdAt: true
                        }
                    },
                    checkpoints: {
                        orderBy: { recordedAt: 'desc' }
                    },
                    driverAssignment: {
                        select: {
                            driverCode: true,
                            driverName: true,
                            vehicleMakeModel: true,
                            licensePlate: true
                        }
                    }
                }
            }),
            prisma_1.prisma.shipmentOrder.findMany({
                where: { ownerId: userId },
                orderBy: { createdAt: 'desc' }
            })
        ]);
        return reply.send({ packages, orders });
    });
    app.get('/api/packages/:trackingCode', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const parsed = shared_1.trackingLookupParamSchema.safeParse(request.params);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Invalid Tracking ID format' });
        }
        const isAdmin = request.authUser.role === 'ADMIN';
        const pkg = await prisma_1.prisma.package.findFirst({
            where: {
                trackingCode: parsed.data.trackingCode,
                ...(isAdmin ? {} : { ownerId: request.authUser.id })
            },
            include: {
                owner: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        phone: true,
                        companyName: true
                    }
                },
                order: true,
                driverAssignment: true,
                currentLocation: true,
                checkpoints: {
                    orderBy: { recordedAt: 'desc' }
                }
            }
        });
        if (!pkg) {
            return reply.code(404).send({
                error: 'Package not found in your account'
            });
        }
        return reply.send({ package: pkg });
    });
    app.patch('/api/packages/:trackingCode/public-tracking', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const paramParsed = shared_1.trackingLookupParamSchema.safeParse(request.params);
        if (!paramParsed.success) {
            return reply.code(400).send({ error: 'Invalid Tracking ID format' });
        }
        const bodyParsed = shared_1.togglePublicTrackingSchema.safeParse(request.body);
        if (!bodyParsed.success) {
            return reply.code(400).send({ error: 'Invalid visibility payload' });
        }
        const isAdmin = request.authUser.role === 'ADMIN';
        const existing = await prisma_1.prisma.package.findFirst({
            where: {
                trackingCode: paramParsed.data.trackingCode,
                ...(isAdmin ? {} : { ownerId: request.authUser.id })
            }
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Package not found in your account' });
        }
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const pkg = await tx.package.update({
                where: { id: existing.id },
                data: { publicTrackingEnabled: bodyParsed.data.publicTrackingEnabled }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: request.authUser.id,
                actorEmail: request.authUser.email,
                actorRole: request.authUser.role,
                action: bodyParsed.data.publicTrackingEnabled
                    ? 'PUBLIC_TRACKING_ENABLED'
                    : 'PUBLIC_TRACKING_DISABLED',
                resourceType: 'Package',
                resourceId: pkg.trackingCode,
                summary: `${bodyParsed.data.publicTrackingEnabled ? 'Enabled' : 'Disabled'} unauthenticated recipient tracking for ${pkg.trackingCode}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return pkg;
        });
        sse_service_1.sseHub.broadcast({
            type: 'PUBLIC_VISIBILITY_CHANGED',
            trackingCode: updated.trackingCode,
            ownerId: updated.ownerId,
            publicTrackingEnabled: updated.publicTrackingEnabled,
            timestamp: new Date().toISOString()
        });
        return reply.send({ package: updated });
    });
}
