"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DRIVER_UPLOADS_DIR = void 0;
exports.adminRoutes = adminRoutes;
const node_crypto_1 = __importDefault(require("node:crypto"));
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const id_generator_1 = require("../utils/id-generator");
const security_1 = require("../utils/security");
const audit_service_1 = require("../services/audit.service");
const sse_service_1 = require("../services/sse.service");
exports.DRIVER_UPLOADS_DIR = node_path_1.default.resolve(__dirname, '../../uploads/drivers');
async function adminRoutes(app) {
    app.addHook('preHandler', auth_1.requireAdmin);
    app.get('/api/admin/overview', async (_request, reply) => {
        const [pendingOrdersCount, activePackagesCount, deliveredPackagesCount, totalOwnersCount, activeHubsCount, publishedPoliciesCount, recentOrders, recentAuditLogs] = await Promise.all([
            prisma_1.prisma.shipmentOrder.count({ where: { status: 'PENDING_APPROVAL' } }),
            prisma_1.prisma.package.count({ where: { status: { not: 'DELIVERED' } } }),
            prisma_1.prisma.package.count({ where: { status: 'DELIVERED' } }),
            prisma_1.prisma.user.count({ where: { role: 'OWNER' } }),
            prisma_1.prisma.locationHub.count({ where: { isActive: true } }),
            prisma_1.prisma.policyDocument.count({ where: { isPublished: true } }),
            prisma_1.prisma.shipmentOrder.findMany({
                take: 6,
                orderBy: { createdAt: 'desc' },
                include: {
                    owner: { select: { fullName: true, email: true, companyName: true } },
                    package: { select: { trackingCode: true, status: true } }
                }
            }),
            prisma_1.prisma.auditLog.findMany({
                take: 12,
                orderBy: { createdAt: 'desc' }
            })
        ]);
        return reply.send({
            metrics: {
                pendingOrdersCount,
                activePackagesCount,
                deliveredPackagesCount,
                totalOwnersCount,
                activeHubsCount,
                publishedPoliciesCount
            },
            recentOrders,
            recentAuditLogs
        });
    });
    app.get('/api/admin/orders', async (request, reply) => {
        const { status, q } = request.query;
        const validStatus = status && shared_1.ORDER_STATUSES.includes(status)
            ? status
            : undefined;
        const orders = await prisma_1.prisma.shipmentOrder.findMany({
            where: {
                ...(validStatus ? { status: validStatus } : {}),
                ...(q
                    ? {
                        OR: [
                            { orderNumber: { contains: q, mode: 'insensitive' } },
                            { packageTitle: { contains: q, mode: 'insensitive' } },
                            { pickupCity: { contains: q, mode: 'insensitive' } },
                            { deliveryCity: { contains: q, mode: 'insensitive' } },
                            { owner: { email: { contains: q, mode: 'insensitive' } } },
                            { owner: { fullName: { contains: q, mode: 'insensitive' } } }
                        ]
                    }
                    : {})
            },
            orderBy: { createdAt: 'desc' },
            include: {
                owner: {
                    select: { id: true, fullName: true, email: true, phone: true, companyName: true }
                },
                reviewedBy: {
                    select: { fullName: true, email: true }
                },
                package: {
                    include: {
                        driverAssignment: true
                    }
                }
            }
        });
        return reply.send({ orders });
    });
    app.post('/api/admin/uploads/driver-photo', async (request, reply) => {
        const file = await request.file();
        if (!file) {
            return reply.code(400).send({ error: 'No image file provided' });
        }
        const buffer = await file.toBuffer();
        if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
            return reply.code(400).send({ error: 'Driver photo must be between 1 byte and 2 MB' });
        }
        const ext = (0, security_1.detectImageMagicBytes)(buffer);
        if (!ext) {
            return reply.code(400).send({
                error: 'Unsupported image format. Only verified JPEG, PNG, or WebP files are accepted.'
            });
        }
        await promises_1.default.mkdir(exports.DRIVER_UPLOADS_DIR, { recursive: true });
        const safeFilename = `${node_crypto_1.default.randomUUID()}.${ext}`;
        const destPath = node_path_1.default.join(exports.DRIVER_UPLOADS_DIR, safeFilename);
        await promises_1.default.writeFile(destPath, buffer);
        const photoUrl = `/api/uploads/drivers/${safeFilename}`;
        await (0, audit_service_1.writeAuditLog)({
            actorId: request.authUser.id,
            actorEmail: request.authUser.email,
            actorRole: request.authUser.role,
            action: 'DRIVER_PHOTO_UPLOADED',
            resourceType: 'Upload',
            resourceId: safeFilename,
            summary: `Uploaded verified driver badge photo ${safeFilename}`,
            ipAddress: (0, auth_1.getClientIp)(request),
            userAgent: (0, auth_1.getUserAgent)(request)
        });
        return reply.code(201).send({ photoUrl });
    });
    app.post('/api/admin/orders/:id/approve', async (request, reply) => {
        const { id } = request.params;
        const parsed = shared_1.approveOrderWithDriverSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const existing = await prisma_1.prisma.shipmentOrder.findUnique({
            where: { id },
            include: { package: true }
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Order not found' });
        }
        if (existing.status !== 'PENDING_APPROVAL' || existing.package) {
            return reply.code(409).send({ error: 'Order has already been processed' });
        }
        let hubLocationId = null;
        let locName = parsed.data.initialLocationName;
        let locCity = parsed.data.initialCity;
        let locCountry = parsed.data.initialCountry;
        let locLat = parsed.data.initialLat;
        let locLng = parsed.data.initialLng;
        if (parsed.data.initialLocationId) {
            const hub = await prisma_1.prisma.locationHub.findUnique({
                where: { id: parsed.data.initialLocationId }
            });
            if (hub) {
                hubLocationId = hub.id;
                locName = hub.name;
                locCity = hub.city;
                locCountry = hub.country;
                locLat = hub.latitude;
                locLng = hub.longitude;
            }
        }
        const originCoords = (0, security_1.inferCoordinates)(existing.pickupCity, locLat, locLng);
        const destCoords = (0, security_1.inferCoordinates)(existing.deliveryCity, parsed.data.destinationLat, parsed.data.destinationLng);
        const [trackingCode, driverCode] = await Promise.all([
            (0, id_generator_1.generateUniqueTrackingCode)(),
            (0, id_generator_1.generateUniqueDriverCode)()
        ]);
        const admin = request.authUser;
        const estimatedDeliveryAt = parsed.data.estimatedDeliveryAt
            ? new Date(parsed.data.estimatedDeliveryAt)
            : new Date(Date.now() + 72 * 60 * 60 * 1000);
        const result = await prisma_1.prisma.$transaction(async (tx) => {
            const driver = await tx.driverAssignment.create({
                data: {
                    driverCode,
                    driverName: parsed.data.driverName,
                    driverPhone: parsed.data.driverPhone,
                    vehicleMakeModel: parsed.data.vehicleMakeModel,
                    vehicleColor: parsed.data.vehicleColor,
                    licensePlate: parsed.data.licensePlate.toUpperCase(),
                    photoUrl: parsed.data.driverPhotoUrl || null,
                    pickupWindowStart: parsed.data.pickupWindowStart,
                    pickupWindowEnd: parsed.data.pickupWindowEnd,
                    dispatchNotes: parsed.data.dispatchNotes || null,
                    assignedById: admin.id
                }
            });
            const order = await tx.shipmentOrder.update({
                where: { id: existing.id },
                data: {
                    status: 'APPROVED',
                    reviewedById: admin.id,
                    reviewedAt: new Date()
                }
            });
            const publicEnabled = typeof parsed.data.publicTrackingEnabled === 'boolean'
                ? parsed.data.publicTrackingEnabled
                : existing.publicTrackingRequested;
            const pkg = await tx.package.create({
                data: {
                    trackingCode,
                    orderId: order.id,
                    ownerId: order.ownerId,
                    status: 'PICKUP_ASSIGNED',
                    publicTrackingEnabled: publicEnabled,
                    currentLocationId: hubLocationId,
                    currentLocationName: locName,
                    currentCity: locCity,
                    currentCountry: locCountry,
                    currentLat: originCoords.lat,
                    currentLng: originCoords.lng,
                    originCity: existing.pickupCity,
                    originLat: originCoords.lat,
                    originLng: originCoords.lng,
                    destinationCity: existing.deliveryCity,
                    destinationLat: destCoords.lat,
                    destinationLng: destCoords.lng,
                    estimatedDeliveryAt,
                    driverAssignmentId: driver.id
                }
            });
            await tx.packageCheckpoint.create({
                data: {
                    packageId: pkg.id,
                    locationHubId: hubLocationId,
                    status: 'PICKUP_ASSIGNED',
                    locationName: locName,
                    city: locCity,
                    country: locCountry,
                    latitude: originCoords.lat,
                    longitude: originCoords.lng,
                    remarks: `Pickup approved. Driver ${driver.driverName} (${driver.driverCode}, ${driver.vehicleColor} ${driver.vehicleMakeModel}, Plate ${driver.licensePlate}) scheduled for ${driver.pickupWindowStart} - ${driver.pickupWindowEnd}.`,
                    recordedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'ORDER_APPROVED_DRIVER_ASSIGNED',
                resourceType: 'Package',
                resourceId: pkg.trackingCode,
                summary: `Approved order ${order.orderNumber} -> issued ${pkg.trackingCode} with driver ${driver.driverName} (${driver.driverCode})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return { order, pkg, driver };
        });
        sse_service_1.sseHub.broadcast({
            type: 'ORDER_APPROVED',
            orderNumber: result.order.orderNumber,
            trackingCode: result.pkg.trackingCode,
            ownerId: result.pkg.ownerId,
            status: result.pkg.status,
            city: result.pkg.currentCity,
            publicTrackingEnabled: result.pkg.publicTrackingEnabled,
            timestamp: new Date().toISOString()
        });
        return reply.send(result);
    });
    app.post('/api/admin/orders/:id/reject', async (request, reply) => {
        const { id } = request.params;
        const parsed = shared_1.rejectOrderSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Provide a clear rejection reason (minimum 5 characters)'
            });
        }
        const existing = await prisma_1.prisma.shipmentOrder.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'Order not found' });
        }
        if (existing.status !== 'PENDING_APPROVAL') {
            return reply.code(409).send({ error: 'Only pending orders can be rejected' });
        }
        const admin = request.authUser;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const ord = await tx.shipmentOrder.update({
                where: { id },
                data: {
                    status: 'REJECTED',
                    rejectionReason: parsed.data.rejectionReason,
                    reviewedById: admin.id,
                    reviewedAt: new Date()
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'ORDER_REJECTED',
                resourceType: 'ShipmentOrder',
                resourceId: ord.orderNumber,
                summary: `Rejected order ${ord.orderNumber}: ${parsed.data.rejectionReason}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return ord;
        });
        sse_service_1.sseHub.broadcast({
            type: 'ORDER_REJECTED',
            orderNumber: updated.orderNumber,
            ownerId: updated.ownerId,
            status: updated.status,
            timestamp: new Date().toISOString()
        });
        return reply.send({ order: updated });
    });
    // Admin creates a shipment directly on behalf of an owner (creates Order + Package + Driver immediately)
    app.post('/api/admin/packages', async (request, reply) => {
        const parsed = shared_1.adminCreatePackageSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const owner = await prisma_1.prisma.user.findUnique({
            where: { email: parsed.data.ownerEmail }
        });
        if (!owner) {
            return reply.code(404).send({
                error: `No registered Package Owner found for ${parsed.data.ownerEmail}`
            });
        }
        let hubLocationId = null;
        let locName = parsed.data.initialLocationName;
        let locCity = parsed.data.initialCity;
        let locCountry = parsed.data.initialCountry;
        let locLat = parsed.data.initialLat;
        let locLng = parsed.data.initialLng;
        if (parsed.data.initialLocationId) {
            const hub = await prisma_1.prisma.locationHub.findUnique({
                where: { id: parsed.data.initialLocationId }
            });
            if (hub) {
                hubLocationId = hub.id;
                locName = hub.name;
                locCity = hub.city;
                locCountry = hub.country;
                locLat = hub.latitude;
                locLng = hub.longitude;
            }
        }
        const originCoords = (0, security_1.inferCoordinates)(parsed.data.pickupCity, locLat, locLng);
        const destCoords = (0, security_1.inferCoordinates)(parsed.data.deliveryCity, parsed.data.destinationLat, parsed.data.destinationLng);
        const [orderNumber, trackingCode, driverCode] = await Promise.all([
            (0, id_generator_1.generateUniqueOrderNumber)(),
            (0, id_generator_1.generateUniqueTrackingCode)(),
            (0, id_generator_1.generateUniqueDriverCode)()
        ]);
        const admin = request.authUser;
        const estimatedDeliveryAt = parsed.data.estimatedDeliveryAt
            ? new Date(parsed.data.estimatedDeliveryAt)
            : new Date(Date.now() + 72 * 60 * 60 * 1000);
        const created = await prisma_1.prisma.$transaction(async (tx) => {
            const order = await tx.shipmentOrder.create({
                data: {
                    orderNumber,
                    ownerId: owner.id,
                    status: 'APPROVED',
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
                    publicTrackingRequested: parsed.data.publicTrackingRequested,
                    reviewedById: admin.id,
                    reviewedAt: new Date()
                }
            });
            const driver = await tx.driverAssignment.create({
                data: {
                    driverCode,
                    driverName: parsed.data.driverName,
                    driverPhone: parsed.data.driverPhone,
                    vehicleMakeModel: parsed.data.vehicleMakeModel,
                    vehicleColor: parsed.data.vehicleColor,
                    licensePlate: parsed.data.licensePlate.toUpperCase(),
                    photoUrl: parsed.data.driverPhotoUrl || null,
                    pickupWindowStart: parsed.data.pickupWindowStart,
                    pickupWindowEnd: parsed.data.pickupWindowEnd,
                    dispatchNotes: parsed.data.dispatchNotes || null,
                    assignedById: admin.id
                }
            });
            const pkg = await tx.package.create({
                data: {
                    trackingCode,
                    orderId: order.id,
                    ownerId: owner.id,
                    status: 'PICKUP_ASSIGNED',
                    publicTrackingEnabled: parsed.data.publicTrackingRequested,
                    currentLocationId: hubLocationId,
                    currentLocationName: locName,
                    currentCity: locCity,
                    currentCountry: locCountry,
                    currentLat: originCoords.lat,
                    currentLng: originCoords.lng,
                    originCity: parsed.data.pickupCity,
                    originLat: originCoords.lat,
                    originLng: originCoords.lng,
                    destinationCity: parsed.data.deliveryCity,
                    destinationLat: destCoords.lat,
                    destinationLng: destCoords.lng,
                    estimatedDeliveryAt,
                    driverAssignmentId: driver.id
                }
            });
            await tx.packageCheckpoint.create({
                data: {
                    packageId: pkg.id,
                    locationHubId: hubLocationId,
                    status: 'PICKUP_ASSIGNED',
                    locationName: locName,
                    city: locCity,
                    country: locCountry,
                    latitude: originCoords.lat,
                    longitude: originCoords.lng,
                    remarks: `Direct shipment dispatched by HarborStone Admin. Driver ${driver.driverName} (${driver.driverCode}) assigned.`,
                    recordedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'ADMIN_DIRECT_PACKAGE_CREATED',
                resourceType: 'Package',
                resourceId: pkg.trackingCode,
                summary: `Admin created shipment ${pkg.trackingCode} (${order.orderNumber}) for owner ${owner.email}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return { order, pkg, driver };
        });
        sse_service_1.sseHub.broadcast({
            type: 'ORDER_APPROVED',
            orderNumber: created.order.orderNumber,
            trackingCode: created.pkg.trackingCode,
            ownerId: created.pkg.ownerId,
            status: created.pkg.status,
            city: created.pkg.currentCity,
            publicTrackingEnabled: created.pkg.publicTrackingEnabled,
            timestamp: new Date().toISOString()
        });
        return reply.code(201).send(created);
    });
    app.get('/api/admin/packages', async (request, reply) => {
        const { status, q } = request.query;
        const validStatus = status && shared_1.PACKAGE_STATUSES.includes(status)
            ? status
            : undefined;
        const packages = await prisma_1.prisma.package.findMany({
            where: {
                ...(validStatus ? { status: validStatus } : {}),
                ...(q
                    ? {
                        OR: [
                            { trackingCode: { contains: q, mode: 'insensitive' } },
                            { currentCity: { contains: q, mode: 'insensitive' } },
                            { destinationCity: { contains: q, mode: 'insensitive' } },
                            { owner: { email: { contains: q, mode: 'insensitive' } } },
                            { owner: { fullName: { contains: q, mode: 'insensitive' } } },
                            { order: { orderNumber: { contains: q, mode: 'insensitive' } } },
                            { order: { packageTitle: { contains: q, mode: 'insensitive' } } }
                        ]
                    }
                    : {})
            },
            orderBy: { updatedAt: 'desc' },
            include: {
                owner: {
                    select: { id: true, fullName: true, email: true, phone: true, companyName: true }
                },
                order: true,
                driverAssignment: true,
                checkpoints: {
                    orderBy: { recordedAt: 'desc' },
                    take: 6
                }
            }
        });
        return reply.send({ packages });
    });
    app.post('/api/admin/packages/:trackingCode/checkpoints', async (request, reply) => {
        const paramParsed = shared_1.trackingLookupParamSchema.safeParse(request.params);
        if (!paramParsed.success) {
            return reply.code(400).send({ error: 'Invalid Tracking ID format' });
        }
        const bodyParsed = shared_1.updatePackageCheckpointSchema.safeParse(request.body);
        if (!bodyParsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: bodyParsed.error.flatten().fieldErrors
            });
        }
        const existing = await prisma_1.prisma.package.findUnique({
            where: { trackingCode: paramParsed.data.trackingCode },
            include: { driverAssignment: true }
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Package not found' });
        }
        let hubLocationId = null;
        let locName = bodyParsed.data.locationName;
        let locCity = bodyParsed.data.city;
        let locCountry = bodyParsed.data.country;
        let locLat = bodyParsed.data.latitude;
        let locLng = bodyParsed.data.longitude;
        if (bodyParsed.data.locationId) {
            const hub = await prisma_1.prisma.locationHub.findUnique({
                where: { id: bodyParsed.data.locationId }
            });
            if (hub) {
                hubLocationId = hub.id;
                locName = hub.name;
                locCity = hub.city;
                locCountry = hub.country;
                locLat = hub.latitude;
                locLng = hub.longitude;
            }
        }
        const coords = (0, security_1.inferCoordinates)(locCity, locLat, locLng);
        const admin = request.authUser;
        const newDriverCode = bodyParsed.data.reassignDriver
            ? await (0, id_generator_1.generateUniqueDriverCode)()
            : null;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            let driverAssignmentId = existing.driverAssignmentId;
            if (bodyParsed.data.reassignDriver && newDriverCode) {
                const rd = bodyParsed.data.reassignDriver;
                const newDriver = await tx.driverAssignment.create({
                    data: {
                        driverCode: newDriverCode,
                        driverName: rd.driverName,
                        driverPhone: rd.driverPhone,
                        vehicleMakeModel: rd.vehicleMakeModel,
                        vehicleColor: rd.vehicleColor,
                        licensePlate: rd.licensePlate.toUpperCase(),
                        photoUrl: rd.driverPhotoUrl || null,
                        pickupWindowStart: existing.driverAssignment?.pickupWindowStart || 'Dispatched',
                        pickupWindowEnd: existing.driverAssignment?.pickupWindowEnd || 'Active Route',
                        dispatchNotes: rd.dispatchNotes || null,
                        assignedById: admin.id
                    }
                });
                driverAssignmentId = newDriver.id;
            }
            const pkg = await tx.package.update({
                where: { id: existing.id },
                data: {
                    status: bodyParsed.data.status,
                    currentLocationId: hubLocationId,
                    currentLocationName: locName,
                    currentCity: locCity,
                    currentCountry: locCountry,
                    currentLat: coords.lat,
                    currentLng: coords.lng,
                    driverAssignmentId,
                    ...(bodyParsed.data.estimatedDeliveryAt
                        ? { estimatedDeliveryAt: new Date(bodyParsed.data.estimatedDeliveryAt) }
                        : {}),
                    ...(bodyParsed.data.status === 'DELIVERED'
                        ? { deliveredAt: new Date() }
                        : existing.deliveredAt
                            ? { deliveredAt: null }
                            : {})
                },
                include: {
                    driverAssignment: true,
                    order: true
                }
            });
            const checkpoint = await tx.packageCheckpoint.create({
                data: {
                    packageId: pkg.id,
                    locationHubId: hubLocationId,
                    status: bodyParsed.data.status,
                    locationName: locName,
                    city: locCity,
                    country: locCountry,
                    latitude: coords.lat,
                    longitude: coords.lng,
                    remarks: bodyParsed.data.remarks,
                    recordedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'PACKAGE_LOCATION_UPDATED',
                resourceType: 'Package',
                resourceId: pkg.trackingCode,
                summary: `Updated ${pkg.trackingCode} -> ${pkg.status} at ${locName}, ${locCity} (${bodyParsed.data.remarks})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return { package: pkg, checkpoint };
        });
        sse_service_1.sseHub.broadcast({
            type: 'PACKAGE_UPDATED',
            trackingCode: updated.package.trackingCode,
            ownerId: updated.package.ownerId,
            status: updated.package.status,
            city: updated.package.currentCity,
            publicTrackingEnabled: updated.package.publicTrackingEnabled,
            timestamp: new Date().toISOString()
        });
        return reply.send(updated);
    });
    // Locations / Hubs CRUD
    app.get('/api/admin/locations', async (_request, reply) => {
        const locations = await prisma_1.prisma.locationHub.findMany({
            orderBy: [{ isActive: 'desc' }, { city: 'asc' }]
        });
        return reply.send({ locations });
    });
    app.post('/api/admin/locations', async (request, reply) => {
        const parsed = shared_1.createLocationSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const exists = await prisma_1.prisma.locationHub.findUnique({
            where: { code: parsed.data.code },
            select: { id: true }
        });
        if (exists) {
            return reply.code(409).send({ error: `Hub code ${parsed.data.code} already exists` });
        }
        const admin = request.authUser;
        const location = await prisma_1.prisma.$transaction(async (tx) => {
            const created = await tx.locationHub.create({ data: parsed.data });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'LOCATION_CREATED',
                resourceType: 'LocationHub',
                resourceId: created.code,
                summary: `Created hub ${created.code} (${created.name}, ${created.city})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return created;
        });
        return reply.code(201).send({ location });
    });
    app.patch('/api/admin/locations/:id', async (request, reply) => {
        const { id } = request.params;
        const parsed = shared_1.updateLocationSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const existing = await prisma_1.prisma.locationHub.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'Location hub not found' });
        }
        const admin = request.authUser;
        const location = await prisma_1.prisma.$transaction(async (tx) => {
            const updated = await tx.locationHub.update({
                where: { id },
                data: parsed.data
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'LOCATION_UPDATED',
                resourceType: 'LocationHub',
                resourceId: updated.code,
                summary: `Updated hub ${updated.code} (${updated.name})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return updated;
        });
        return reply.send({ location });
    });
    app.delete('/api/admin/locations/:id', async (request, reply) => {
        const { id } = request.params;
        const existing = await prisma_1.prisma.locationHub.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'Location hub not found' });
        }
        const admin = request.authUser;
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.locationHub.delete({ where: { id } });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'LOCATION_DELETED',
                resourceType: 'LocationHub',
                resourceId: existing.code,
                summary: `Deleted hub ${existing.code} (${existing.name})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
        });
        return reply.send({ success: true });
    });
    // Policies CRUD
    app.get('/api/admin/policies', async (_request, reply) => {
        const policies = await prisma_1.prisma.policyDocument.findMany({
            orderBy: { updatedAt: 'desc' },
            include: {
                updatedBy: { select: { fullName: true, email: true } }
            }
        });
        return reply.send({ policies });
    });
    app.post('/api/admin/policies', async (request, reply) => {
        const parsed = shared_1.createPolicySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const exists = await prisma_1.prisma.policyDocument.findUnique({
            where: { slug: parsed.data.slug },
            select: { id: true }
        });
        if (exists) {
            return reply.code(409).send({ error: `Policy slug "${parsed.data.slug}" already exists` });
        }
        const admin = request.authUser;
        const policy = await prisma_1.prisma.$transaction(async (tx) => {
            const created = await tx.policyDocument.create({
                data: {
                    ...parsed.data,
                    updatedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'POLICY_CREATED',
                resourceType: 'PolicyDocument',
                resourceId: created.slug,
                summary: `Created policy "${created.title}" v${created.version}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return created;
        });
        return reply.code(201).send({ policy });
    });
    app.patch('/api/admin/policies/:id', async (request, reply) => {
        const { id } = request.params;
        const parsed = shared_1.updatePolicySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const existing = await prisma_1.prisma.policyDocument.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'Policy document not found' });
        }
        const admin = request.authUser;
        const policy = await prisma_1.prisma.$transaction(async (tx) => {
            const updated = await tx.policyDocument.update({
                where: { id },
                data: {
                    ...parsed.data,
                    updatedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'POLICY_UPDATED',
                resourceType: 'PolicyDocument',
                resourceId: updated.slug,
                summary: `Updated policy "${updated.title}" to v${updated.version}`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return updated;
        });
        return reply.send({ policy });
    });
    app.delete('/api/admin/policies/:id', async (request, reply) => {
        const { id } = request.params;
        const existing = await prisma_1.prisma.policyDocument.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'Policy document not found' });
        }
        const admin = request.authUser;
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.policyDocument.delete({ where: { id } });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'POLICY_DELETED',
                resourceType: 'PolicyDocument',
                resourceId: existing.slug,
                summary: `Deleted policy "${existing.title}"`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
        });
        return reply.send({ success: true });
    });
    // Dynamic Application Settings CMS
    app.put('/api/admin/settings', async (request, reply) => {
        const parsed = shared_1.updateAppSettingsSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Validation failed',
                details: parsed.error.flatten().fieldErrors
            });
        }
        const admin = request.authUser;
        const { serviceTiers, ...rest } = parsed.data;
        const settings = await prisma_1.prisma.$transaction(async (tx) => {
            const saved = await tx.appSetting.upsert({
                where: { id: 1 },
                update: {
                    ...rest,
                    serviceTiersJson: JSON.stringify(serviceTiers),
                    updatedById: admin.id
                },
                create: {
                    id: 1,
                    ...rest,
                    serviceTiersJson: JSON.stringify(serviceTiers),
                    updatedById: admin.id
                }
            });
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'APP_SETTINGS_UPDATED',
                resourceType: 'AppSetting',
                resourceId: '1',
                summary: `Updated HarborStone dynamic site & application settings`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return saved;
        });
        sse_service_1.sseHub.broadcast({
            type: 'SETTINGS_UPDATED',
            timestamp: new Date().toISOString()
        });
        return reply.send({ settings });
    });
    // Users Management
    app.get('/api/admin/users', async (_request, reply) => {
        const users = await prisma_1.prisma.user.findMany({
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                email: true,
                fullName: true,
                phone: true,
                companyName: true,
                role: true,
                isActive: true,
                totpEnabled: true,
                createdAt: true,
                _count: {
                    select: { orders: true, packages: true }
                }
            }
        });
        return reply.send({ users });
    });
    app.patch('/api/admin/users/:id', async (request, reply) => {
        const { id } = request.params;
        const parsed = shared_1.adminUpdateUserSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Invalid user update payload' });
        }
        if (id === request.authUser.id && (parsed.data.isActive === false || parsed.data.role === 'OWNER')) {
            return reply.code(400).send({
                error: 'Administrators cannot deactivate or demote their own active account'
            });
        }
        const existing = await prisma_1.prisma.user.findUnique({ where: { id } });
        if (!existing) {
            return reply.code(404).send({ error: 'User not found' });
        }
        const admin = request.authUser;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const user = await tx.user.update({
                where: { id },
                data: parsed.data,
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
            });
            if (parsed.data.isActive === false) {
                await tx.session.deleteMany({ where: { userId: id } });
            }
            await (0, audit_service_1.writeAuditLog)({
                actorId: admin.id,
                actorEmail: admin.email,
                actorRole: admin.role,
                action: 'USER_UPDATED',
                resourceType: 'User',
                resourceId: user.id,
                summary: `Updated account ${user.email} (role=${user.role}, active=${user.isActive})`,
                ipAddress: (0, auth_1.getClientIp)(request),
                userAgent: (0, auth_1.getUserAgent)(request)
            }, tx);
            return user;
        });
        return reply.send({ user: updated });
    });
    // Audit Log Viewer
    app.get('/api/admin/audit-logs', async (request, reply) => {
        const { action, q } = request.query;
        const logs = await prisma_1.prisma.auditLog.findMany({
            where: {
                ...(action && action !== 'ALL' ? { action } : {}),
                ...(q
                    ? {
                        OR: [
                            { actorEmail: { contains: q, mode: 'insensitive' } },
                            { resourceId: { contains: q, mode: 'insensitive' } },
                            { summary: { contains: q, mode: 'insensitive' } }
                        ]
                    }
                    : {})
            },
            orderBy: { createdAt: 'desc' },
            take: 150
        });
        return reply.send({ logs });
    });
}
