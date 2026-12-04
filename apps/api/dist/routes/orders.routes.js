"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ordersRoutes = ordersRoutes;
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const id_generator_1 = require("../utils/id-generator");
const audit_service_1 = require("../services/audit.service");
const sse_service_1 = require("../services/sse.service");
async function ordersRoutes(app) {
    app.get('/api/orders', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const { status, q } = request.query;
        const validStatus = status && shared_1.ORDER_STATUSES.includes(status)
            ? status
            : undefined;
        const orders = await prisma_1.prisma.shipmentOrder.findMany({
            where: {
                ownerId: request.authUser.id,
                ...(validStatus ? { status: validStatus } : {}),
                ...(q
                    ? {
                        OR: [
                            { orderNumber: { contains: q, mode: 'insensitive' } },
                            { packageTitle: { contains: q, mode: 'insensitive' } },
                            { deliveryCity: { contains: q, mode: 'insensitive' } }
                        ]
                    }
                    : {})
            },
            orderBy: { createdAt: 'desc' },
            include: {
                package: {
                    select: {
                        id: true,
                        trackingCode: true,
                        status: true,
                        publicTrackingEnabled: true,
                        currentCity: true,
                        currentLocationName: true,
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
                        }
                    }
                }
            }
        });
        return reply.send({ orders });
    });
    app.post('/api/orders', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const parsed = shared_1.createUserOrderSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const orderNumber = await (0, id_generator_1.generateUniqueOrderNumber)();
        const user = request.authUser;
        const order = await prisma_1.prisma.$transaction(async (tx) => {
            const created = await tx.shipmentOrder.create({
                data: {
                    orderNumber,
                    ownerId: user.id,
                    status: 'PENDING_APPROVAL',
                    packageTitle: parsed.data.packageTitle,
                    category: parsed.data.category,
                    weightKg: parsed.data.weightKg,
                    dimensions: parsed.data.dimensions,
                    declaredValueUsd: parsed.data.declaredValueUsd,
                    serviceTier: parsed.data.serviceTier,
                    pickupAddress: parsed.data.pickupAddress,
                    pickupCity: parsed.data.pickupCity,
                    pickupContactName: parsed.data.pickupContactName,
                    pickupContactPhone: parsed.data.pickupContactPhone,
                    recipientName: parsed.data.recipientName,
                    recipientEmail: parsed.data.recipientEmail || null,
                    recipientPhone: parsed.data.recipientPhone,
                    deliveryAddress: parsed.data.deliveryAddress,
                    deliveryCity: parsed.data.deliveryCity,
                    preferredPickupDate: parsed.data.preferredPickupDate,
                    specialInstructions: parsed.data.specialInstructions || null,
                    publicTrackingRequested: parsed.data.publicTrackingRequested
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: 'ORDER_SUBMITTED',
                resourceType: 'ShipmentOrder',
                resourceId: created.orderNumber,
                summary: `Owner submitted pickup order ${created.orderNumber} (${created.pickupCity} -> ${created.deliveryCity})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return created;
        });
        sse_service_1.sseHub.broadcast({
            type: 'ORDER_CREATED',
            orderNumber: order.orderNumber,
            ownerId: user.id,
            status: order.status,
            city: order.pickupCity,
            timestamp: new Date().toISOString()
        });
        return reply.code(201).send({ order });
    });
    app.get('/api/orders/:id', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const { id } = request.params;
        const isAdmin = request.authUser.role === 'ADMIN';
        const order = await prisma_1.prisma.shipmentOrder.findFirst({
            where: {
                id,
                ...(isAdmin ? {} : { ownerId: request.authUser.id })
            },
            include: {
                package: {
                    include: {
                        driverAssignment: true,
                        checkpoints: { orderBy: { recordedAt: 'desc' } }
                    }
                }
            }
        });
        if (!order) {
            return reply.code(404).send({ error: 'Order not found' });
        }
        return reply.send({ order });
    });
    app.post('/api/orders/:id/cancel', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        const { id } = request.params;
        const user = request.authUser;
        const existing = await prisma_1.prisma.shipmentOrder.findFirst({
            where: { id, ownerId: user.id }
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Order not found' });
        }
        if (existing.status !== 'PENDING_APPROVAL') {
            return reply.code(409).send({
                error: 'Only pending orders awaiting dispatch review can be cancelled'
            });
        }
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const ord = await tx.shipmentOrder.update({
                where: { id },
                data: { status: 'CANCELLED' }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: user.id,
                actorEmail: user.email,
                actorRole: user.role,
                action: 'ORDER_CANCELLED',
                resourceType: 'ShipmentOrder',
                resourceId: ord.orderNumber,
                summary: `Owner cancelled pending pickup order ${ord.orderNumber}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return ord;
        });
        return reply.send({ order: updated });
    });
}
