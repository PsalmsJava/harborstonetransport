"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicRoutes = publicRoutes;
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
async function publicRoutes(app) {
    app.get('/api/public/config', async (_request, reply) => {
        const [settings, hubs, policies] = await Promise.all([
            prisma_1.prisma.appSetting.findUnique({ where: { id: 1 } }),
            prisma_1.prisma.locationHub.findMany({
                where: { isActive: true },
                orderBy: { city: 'asc' },
                select: {
                    id: true,
                    code: true,
                    name: true,
                    hubType: true,
                    city: true,
                    stateProvince: true,
                    country: true,
                    latitude: true,
                    longitude: true
                }
            }),
            prisma_1.prisma.policyDocument.findMany({
                where: { isPublished: true },
                orderBy: { title: 'asc' },
                select: {
                    id: true,
                    slug: true,
                    title: true,
                    category: true,
                    summary: true,
                    version: true,
                    effectiveDate: true,
                    updatedAt: true
                }
            })
        ]);
        let serviceTiers = [];
        if (settings?.serviceTiersJson) {
            try {
                serviceTiers = JSON.parse(settings.serviceTiersJson);
            }
            catch {
                serviceTiers = [];
            }
        }
        return reply.send({
            settings: settings
                ? {
                    companyName: settings.companyName,
                    tagline: settings.tagline,
                    heroHeadline: settings.heroHeadline,
                    heroSubheadline: settings.heroSubheadline,
                    announcementEnabled: settings.announcementEnabled,
                    announcementLevel: settings.announcementLevel,
                    announcementText: settings.announcementText,
                    supportEmail: settings.supportEmail,
                    supportPhone: settings.supportPhone,
                    hqAddress: settings.hqAddress,
                    dispatchHours: settings.dispatchHours,
                    serviceTiers
                }
                : null,
            hubs,
            policies
        });
    });
    app.get('/api/public/policies', async (_request, reply) => {
        const policies = await prisma_1.prisma.policyDocument.findMany({
            where: { isPublished: true },
            orderBy: { title: 'asc' },
            select: {
                id: true,
                slug: true,
                title: true,
                category: true,
                summary: true,
                version: true,
                effectiveDate: true,
                updatedAt: true
            }
        });
        return reply.send({ policies });
    });
    app.get('/api/public/policies/:slug', async (request, reply) => {
        const { slug } = request.params;
        if (!/^[a-z0-9-]+$/.test(slug)) {
            return reply.code(404).send({ error: 'Policy not found' });
        }
        const policy = await prisma_1.prisma.policyDocument.findFirst({
            where: { slug, isPublished: true },
            select: {
                id: true,
                slug: true,
                title: true,
                category: true,
                summary: true,
                contentMarkdown: true,
                version: true,
                effectiveDate: true,
                updatedAt: true
            }
        });
        if (!policy) {
            return reply.code(404).send({ error: 'Policy not found' });
        }
        return reply.send({ policy });
    });
    // Public tracking lookup — STRICTLY honors publicTrackingEnabled flag.
    // Private packages return the exact same 404 payload as unknown codes (anti-enumeration).
    app.get('/api/track/:trackingCode', {
        config: {
            rateLimit: {
                max: 25,
                timeWindow: '1 minute'
            }
        }
    }, async (request, reply) => {
        const parsed = shared_1.trackingLookupParamSchema.safeParse(request.params);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Invalid HarborStone Tracking ID format. Expected HST-TRK-XXXX-XXXX-XX'
            });
        }
        const pkg = await prisma_1.prisma.package.findFirst({
            where: {
                trackingCode: parsed.data.trackingCode,
                publicTrackingEnabled: true
            },
            include: {
                order: {
                    select: {
                        orderNumber: true,
                        serviceTier: true,
                        packageTitle: true,
                        category: true,
                        pickupCity: true,
                        deliveryCity: true
                    }
                },
                driverAssignment: {
                    select: {
                        driverCode: true,
                        driverName: true,
                        vehicleMakeModel: true,
                        vehicleColor: true,
                        pickupWindowStart: true,
                        pickupWindowEnd: true
                    }
                },
                checkpoints: {
                    orderBy: { recordedAt: 'desc' },
                    select: {
                        id: true,
                        status: true,
                        locationName: true,
                        city: true,
                        country: true,
                        latitude: true,
                        longitude: true,
                        remarks: true,
                        recordedAt: true
                    }
                }
            }
        });
        if (!pkg) {
            return reply.code(404).send({
                error: 'Tracking ID not found or public recipient tracking is disabled. Package owners must sign in to view private shipments.'
            });
        }
        // Data-minimized public view (no owner email, phone, private street address, or license plate)
        return reply.send({
            shipment: {
                trackingCode: pkg.trackingCode,
                orderNumber: pkg.order.orderNumber,
                packageTitle: pkg.order.packageTitle,
                category: pkg.order.category,
                serviceTier: pkg.order.serviceTier,
                status: pkg.status,
                publicTrackingEnabled: pkg.publicTrackingEnabled,
                originCity: pkg.originCity,
                originLat: pkg.originLat,
                originLng: pkg.originLng,
                destinationCity: pkg.destinationCity,
                destinationLat: pkg.destinationLat,
                destinationLng: pkg.destinationLng,
                currentLocationName: pkg.currentLocationName,
                currentCity: pkg.currentCity,
                currentCountry: pkg.currentCountry,
                currentLat: pkg.currentLat,
                currentLng: pkg.currentLng,
                estimatedDeliveryAt: pkg.estimatedDeliveryAt,
                deliveredAt: pkg.deliveredAt,
                updatedAt: pkg.updatedAt,
                driverPreview: pkg.driverAssignment
                    ? {
                        driverCode: pkg.driverAssignment.driverCode,
                        driverFirstName: pkg.driverAssignment.driverName.split(' ')[0],
                        vehicleMakeModel: pkg.driverAssignment.vehicleMakeModel,
                        vehicleColor: pkg.driverAssignment.vehicleColor,
                        pickupWindowStart: pkg.driverAssignment.pickupWindowStart,
                        pickupWindowEnd: pkg.driverAssignment.pickupWindowEnd
                    }
                    : null,
                checkpoints: pkg.checkpoints
            }
        });
    });
}
