"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runDatabaseSeed = runDatabaseSeed;
const security_1 = require("../utils/security");
async function runDatabaseSeed(prisma, options = {}) {
    const { onlyIfEmpty = false, includeSampleShipments = false } = options;
    if (onlyIfEmpty) {
        const existingUsers = await prisma.user.count();
        if (existingUsers > 0) {
            return;
        }
    }
    const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() ||
        'dispatch@harborstonetransport.com';
    const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD || 'HarborAdmin#2026!';
    const [adminPasswordHash, ownerPasswordHash] = await Promise.all([
        (0, security_1.hashPassword)(adminPassword),
        (0, security_1.hashPassword)('HarborOwner#2026!')
    ]);
    const admin = await prisma.user.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            email: adminEmail,
            fullName: 'Elena Vance',
            phone: '+1 (212) 555-0190',
            companyName: 'HarborStone Transport HQ',
            passwordHash: adminPasswordHash,
            role: 'ADMIN',
            isActive: true
        }
    });
    let ownerId = admin.id;
    if (includeSampleShipments) {
        const owner = await prisma.user.upsert({
            where: { email: 'client@atlanticcraft.com' },
            update: {},
            create: {
                email: 'client@atlanticcraft.com',
                fullName: 'Marcus Sterling',
                phone: '+1 (912) 555-0144',
                companyName: 'Atlantic Craft Supply Co.',
                passwordHash: ownerPasswordHash,
                role: 'OWNER',
                isActive: true
            }
        });
        ownerId = owner.id;
    }
    const hubsData = [
        {
            code: 'HST-HUB-NYC',
            name: 'Port Newark / NY Harbor Terminal',
            hubType: 'SEAPORT_TERMINAL',
            address: '240 Harbor Berth Way, Newark, NJ 07114',
            city: 'Newark / New York',
            stateProvince: 'NJ',
            country: 'United States',
            latitude: 40.684,
            longitude: -74.151,
            phone: '+1 (973) 555-0101'
        },
        {
            code: 'HST-HUB-SAV',
            name: 'Savannah Coastal Freight Hub',
            hubType: 'SEAPORT_TERMINAL',
            address: '1180 Ocean Terminal Blvd, Savannah, GA 31401',
            city: 'Savannah',
            stateProvince: 'GA',
            country: 'United States',
            latitude: 32.0809,
            longitude: -81.0912,
            phone: '+1 (912) 555-0128'
        },
        {
            code: 'HST-HUB-ORD',
            name: 'Chicago Midwest Air & Rail Corridor',
            hubType: 'AIR_FREIGHT_HUB',
            address: '8800 Cargo Access Rd, Chicago, IL 60666',
            city: 'Chicago',
            stateProvince: 'IL',
            country: 'United States',
            latitude: 41.8781,
            longitude: -87.6298,
            phone: '+1 (312) 555-0162'
        },
        {
            code: 'HST-HUB-MIA',
            name: 'Miami Customs & Maritime Gateway',
            hubType: 'CUSTOMS_CLEARANCE',
            address: '1015 Port Blvd, Miami, FL 33132',
            city: 'Miami',
            stateProvince: 'FL',
            country: 'United States',
            latitude: 25.7617,
            longitude: -80.1918,
            phone: '+1 (305) 555-0175'
        },
        {
            code: 'HST-HUB-HOU',
            name: 'Houston Gulf Logistics Depot',
            hubType: 'GROUND_DEPOT',
            address: '4500 Channel Dock Rd, Houston, TX 77012',
            city: 'Houston',
            stateProvince: 'TX',
            country: 'United States',
            latitude: 29.7604,
            longitude: -95.3698,
            phone: '+1 (713) 555-0184'
        },
        {
            code: 'HST-HUB-LAX',
            name: 'Long Beach Pacific Distribution Center',
            hubType: 'DISTRIBUTION_CENTER',
            address: '300 Pier A Way, Long Beach, CA 90802',
            city: 'Los Angeles / Long Beach',
            stateProvince: 'CA',
            country: 'United States',
            latitude: 33.7701,
            longitude: -118.1937,
            phone: '+1 (562) 555-0199'
        }
    ];
    const hubs = {};
    for (const h of hubsData) {
        const saved = await prisma.locationHub.upsert({
            where: { code: h.code },
            update: h,
            create: h
        });
        hubs[h.code] = saved;
    }
    const serviceTiers = [
        {
            tier: 'HARBOR_EXPRESS',
            title: 'Harbor Express',
            subtitle: 'Priority coastal air & dedicated courier linehaul with direct driver verification.',
            transitWindow: '24–48 Hours',
            baseRateLabel: 'From $48'
        },
        {
            tier: 'PRIORITY_GROUND',
            title: 'Priority Ground',
            subtitle: 'Scheduled hub-to-hub corridor transport with verified telemetry checkpoints.',
            transitWindow: '2–4 Business Days',
            baseRateLabel: 'From $29'
        },
        {
            tier: 'MARITIME_FREIGHT',
            title: 'Maritime Freight',
            subtitle: 'Palletized and containerized port-to-port cargo with customs clearance.',
            transitWindow: '5–9 Business Days',
            baseRateLabel: 'Custom Quote'
        },
        {
            tier: 'SECURE_COURIER',
            title: 'Armored Chain-of-Custody',
            subtitle: 'High-value sealed transport with dual-factor recipient verification.',
            transitWindow: '12–36 Hours',
            baseRateLabel: 'From $120'
        }
    ];
    await prisma.appSetting.upsert({
        where: { id: 1 },
        update: {
            supportEmail: 'support@harborstonetransport.com'
        },
        create: {
            id: 1,
            companyName: 'HarborStone Transport',
            tagline: 'Precision Maritime & Overland Freight Dispatch',
            heroHeadline: 'Every Mile Verified by HarborStone Dispatch.',
            heroSubheadline: 'Schedule vetted pickup couriers, verify incoming drivers before handoff, and monitor real-time dispatch checkpoints across our coastal and overland network.',
            announcementEnabled: true,
            announcementLevel: 'INFO',
            announcementText: 'All East & Gulf Coast dispatch corridors are operating on schedule. Same-day pickup windows open until 17:00 EST.',
            supportEmail: 'support@harborstonetransport.com',
            supportPhone: '+1 (800) 555-4780',
            hqAddress: '240 Harbor Berth Way, Suite 400, Newark, NJ 07114',
            dispatchHours: 'Mon–Sat · 06:00 – 22:00 EST (24/7 Critical Cargo Desk)',
            serviceTiersJson: JSON.stringify(serviceTiers),
            updatedById: admin.id
        }
    });
    const policies = [
        {
            slug: 'shipping-and-custody-policy',
            title: 'Shipping & Chain-of-Custody Policy',
            category: 'Operations',
            summary: 'How HarborStone verifies pickups, driver identity badges, and dispatch checkpoint updates.',
            version: '2.4',
            effectiveDate: '2026-01-15',
            contentMarkdown: `## 1. Dispatch-Verified Pickups
Every user-submitted pickup order receives a HarborStone Order Number (\`HST-ORD-...\`) and undergoes dispatch verification prior to courier assignment. Once approved, HarborStone issues a unique **Driver Verification Card** containing the courier's full name, vehicle make/color, license plate, badge ID (\`HST-DRV-...\`), and scheduled pickup window.

## 2. Tracking Privacy & Public Recipient Codes
By default, **all HarborStone Tracking IDs (\`HST-TRK-...\`) are private** and accessible exclusively to the authenticated Package Owner. Senders may explicitly enable **Public Recipient Tracking** when creating an order or from their package dashboard to share live location progress with a recipient without requiring the recipient to register.

## 3. Checkpoint Verification
Field drivers report arrival, departure, customs clearance, and delivery confirmations directly to HarborStone Dispatch Control. Every checkpoint is timestamped and permanently logged in the shipment audit history.`
        },
        {
            slug: 'claims-and-liability',
            title: 'Cargo Claims & Declared Value Policy',
            category: 'Insurance & Claims',
            summary: 'Coverage limits, inspection protocols, and claims resolution timelines for insured parcels.',
            version: '1.8',
            effectiveDate: '2026-02-01',
            contentMarkdown: `## 1. Declared Value Protection
Shipments carry standard carrier coverage up to $250 unless a higher Declared Value is specified on the pickup order. High-value equipment should utilize **Armored Chain-of-Custody** service.

## 2. Filing a Claim
Claims for transit damage or exception delays must reference the \`HST-TRK-...\` Tracking ID within **14 calendar days** of delivery or exception notice.`
        },
        {
            slug: 'prohibited-and-restricted-items',
            title: 'Prohibited & Restricted Cargo Schedule',
            category: 'Compliance',
            summary: 'Materials prohibited from HarborStone corridors and items requiring hazmat clearance.',
            version: '3.0',
            effectiveDate: '2026-03-01',
            contentMarkdown: `## 1. Strictly Prohibited Items
- Unregistered explosives, flammable compressed gases, and volatile corrosives
- Unlicensed firearms or controlled substances
- Unsealed perishable biological specimens

## 2. Restricted Industrial Equipment
Lithium-ion battery arrays exceeding 300Wh require advance UN3480 documentation uploaded during order submission.`
        },
        {
            slug: 'privacy-and-security-policy',
            title: 'Privacy & Data Protection Policy',
            category: 'Privacy & Security',
            summary: 'How HarborStone protects account credentials, shipment telemetry, and recipient data under OWASP standards.',
            version: '2.1',
            effectiveDate: '2026-01-01',
            contentMarkdown: `## 1. Zero-Leakage Tracking Architecture
HarborStone enforces strict authentication, encrypted session cookies, cryptographic tracking codes, and server-side ownership checks. When Public Recipient Tracking is enabled by a sender, only non-sensitive transit status, hub cities, and verification summaries are exposed.

## 2. Security Controls
All administrative dispatch changes, driver assignments, and policy revisions are recorded in an immutable security audit log.`
        }
    ];
    for (const pol of policies) {
        await prisma.policyDocument.upsert({
            where: { slug: pol.slug },
            update: { ...pol, updatedById: admin.id },
            create: { ...pol, isPublished: true, updatedById: admin.id }
        });
    }
    if (includeSampleShipments && (await prisma.package.count()) === 0) {
        const ord1 = await prisma.shipmentOrder.create({
            data: {
                orderNumber: 'HST-ORD-202611-7K9M2P',
                ownerId,
                status: 'APPROVED',
                packageTitle: 'Precision Marine Radar Assembly',
                category: 'Marine Electronics',
                weightKg: 18.4,
                dimensions: '62 x 44 x 36 cm',
                declaredValueUsd: 4200,
                serviceTier: 'HARBOR_EXPRESS',
                pickupAddress: '240 Harbor Berth Way, Newark, NJ',
                pickupCity: 'Newark / New York',
                pickupContactName: 'Marcus Sterling',
                pickupContactPhone: '+1 (912) 555-0144',
                recipientName: 'Port Savannah Marine Tech',
                recipientEmail: 'receiving@savannahmarine.example',
                recipientPhone: '+1 (912) 555-0188',
                deliveryAddress: '1180 Ocean Terminal Blvd, Savannah, GA',
                deliveryCity: 'Savannah',
                preferredPickupDate: '2026-11-28 Morning',
                specialInstructions: 'Keep upright; anti-static shock seal attached.',
                publicTrackingRequested: true,
                reviewedById: admin.id,
                reviewedAt: new Date(Date.now() - 48 * 3600 * 1000)
            }
        });
        const drv1 = await prisma.driverAssignment.create({
            data: {
                driverCode: 'HST-DRV-8M4K',
                driverName: 'Caleb Mercer',
                driverPhone: '+1 (201) 555-0177',
                vehicleMakeModel: 'Mercedes-Benz Sprinter 2500 Cargo',
                vehicleColor: 'Harbor Navy',
                licensePlate: 'NJ-HST-409',
                pickupWindowStart: '08:30 EST',
                pickupWindowEnd: '10:00 EST',
                dispatchNotes: 'Linehaul transfer cleared at Newark South Gate.',
                assignedById: admin.id
            }
        });
        const pkg1 = await prisma.package.create({
            data: {
                trackingCode: 'HST-TRK-7F9A-3K8M-4P',
                orderId: ord1.id,
                ownerId,
                status: 'IN_TRANSIT',
                publicTrackingEnabled: true,
                currentLocationId: hubs['HST-HUB-SAV'].id,
                currentLocationName: 'I-95 Coastal Corridor Relay',
                currentCity: 'Charleston',
                currentCountry: 'United States',
                currentLat: 32.7765,
                currentLng: -79.9311,
                originCity: 'Newark / New York',
                originLat: hubs['HST-HUB-NYC'].latitude,
                originLng: hubs['HST-HUB-NYC'].longitude,
                destinationCity: 'Savannah',
                destinationLat: hubs['HST-HUB-SAV'].latitude,
                destinationLng: hubs['HST-HUB-SAV'].longitude,
                estimatedDeliveryAt: new Date(Date.now() + 18 * 3600 * 1000),
                driverAssignmentId: drv1.id
            }
        });
        await prisma.packageCheckpoint.createMany({
            data: [
                {
                    packageId: pkg1.id,
                    locationHubId: hubs['HST-HUB-NYC'].id,
                    status: 'PICKUP_ASSIGNED',
                    locationName: hubs['HST-HUB-NYC'].name,
                    city: 'Newark / New York',
                    country: 'United States',
                    latitude: hubs['HST-HUB-NYC'].latitude,
                    longitude: hubs['HST-HUB-NYC'].longitude,
                    remarks: 'Order approved by HarborStone Dispatch. Driver Caleb Mercer (HST-DRV-8M4K) assigned.',
                    recordedById: admin.id,
                    recordedAt: new Date(Date.now() - 46 * 3600 * 1000)
                },
                {
                    packageId: pkg1.id,
                    locationHubId: hubs['HST-HUB-NYC'].id,
                    status: 'PICKED_UP',
                    locationName: hubs['HST-HUB-NYC'].name,
                    city: 'Newark / New York',
                    country: 'United States',
                    latitude: hubs['HST-HUB-NYC'].latitude,
                    longitude: hubs['HST-HUB-NYC'].longitude,
                    remarks: 'Driver confirmed pickup scan and intact anti-static seal.',
                    recordedById: admin.id,
                    recordedAt: new Date(Date.now() - 42 * 3600 * 1000)
                },
                {
                    packageId: pkg1.id,
                    locationHubId: null,
                    status: 'IN_TRANSIT',
                    locationName: 'I-95 Coastal Corridor Relay',
                    city: 'Charleston',
                    country: 'United States',
                    latitude: 32.7765,
                    longitude: -79.9311,
                    remarks: 'Driver reported passing Charleston checkpoint; inbound to Savannah Terminal.',
                    recordedById: admin.id,
                    recordedAt: new Date(Date.now() - 4 * 3600 * 1000)
                }
            ]
        });
        const ord2 = await prisma.shipmentOrder.create({
            data: {
                orderNumber: 'HST-ORD-202611-4P8W9X',
                ownerId,
                status: 'APPROVED',
                packageTitle: 'Hydraulic Valve Manifold Crate',
                category: 'Industrial Hardware',
                weightKg: 64.0,
                dimensions: '90 x 70 x 60 cm',
                declaredValueUsd: 6800,
                serviceTier: 'PRIORITY_GROUND',
                pickupAddress: '8800 Cargo Access Rd, Chicago, IL',
                pickupCity: 'Chicago',
                pickupContactName: 'Marcus Sterling',
                pickupContactPhone: '+1 (912) 555-0144',
                recipientName: 'Gulf Coast Rig Supply',
                recipientEmail: 'dock@gulfcoast.example',
                recipientPhone: '+1 (713) 555-0192',
                deliveryAddress: '4500 Channel Dock Rd, Houston, TX',
                deliveryCity: 'Houston',
                preferredPickupDate: '2026-11-22 Afternoon',
                specialInstructions: 'Forklift available at receiving dock B.',
                publicTrackingRequested: false,
                reviewedById: admin.id,
                reviewedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000)
            }
        });
        const drv2 = await prisma.driverAssignment.create({
            data: {
                driverCode: 'HST-DRV-3Q7R',
                driverName: 'Nadia Okafor',
                driverPhone: '+1 (312) 555-0139',
                vehicleMakeModel: 'Freightliner M2 Box Truck',
                vehicleColor: 'Warm Stone / Navy',
                licensePlate: 'IL-HST-882',
                pickupWindowStart: '13:00 CST',
                pickupWindowEnd: '15:00 CST',
                dispatchNotes: 'Dock B verified delivery.',
                assignedById: admin.id
            }
        });
        const pkg2 = await prisma.package.create({
            data: {
                trackingCode: 'HST-TRK-9M2C-5X7V-8N',
                orderId: ord2.id,
                ownerId,
                status: 'DELIVERED',
                publicTrackingEnabled: false,
                currentLocationId: hubs['HST-HUB-HOU'].id,
                currentLocationName: hubs['HST-HUB-HOU'].name,
                currentCity: 'Houston',
                currentCountry: 'United States',
                currentLat: hubs['HST-HUB-HOU'].latitude,
                currentLng: hubs['HST-HUB-HOU'].longitude,
                originCity: 'Chicago',
                originLat: hubs['HST-HUB-ORD'].latitude,
                originLng: hubs['HST-HUB-ORD'].longitude,
                destinationCity: 'Houston',
                destinationLat: hubs['HST-HUB-HOU'].latitude,
                destinationLng: hubs['HST-HUB-HOU'].longitude,
                estimatedDeliveryAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
                deliveredAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
                driverAssignmentId: drv2.id
            }
        });
        await prisma.packageCheckpoint.createMany({
            data: [
                {
                    packageId: pkg2.id,
                    locationHubId: hubs['HST-HUB-ORD'].id,
                    status: 'PICKED_UP',
                    locationName: hubs['HST-HUB-ORD'].name,
                    city: 'Chicago',
                    country: 'United States',
                    latitude: hubs['HST-HUB-ORD'].latitude,
                    longitude: hubs['HST-HUB-ORD'].longitude,
                    remarks: 'Pallet picked up from Chicago Midwest Air & Rail Corridor.',
                    recordedById: admin.id,
                    recordedAt: new Date(Date.now() - 6 * 24 * 3600 * 1000)
                },
                {
                    packageId: pkg2.id,
                    locationHubId: hubs['HST-HUB-HOU'].id,
                    status: 'DELIVERED',
                    locationName: hubs['HST-HUB-HOU'].name,
                    city: 'Houston',
                    country: 'United States',
                    latitude: hubs['HST-HUB-HOU'].latitude,
                    longitude: hubs['HST-HUB-HOU'].longitude,
                    remarks: 'Signed by Dock Supervisor R. Morales at Channel Dock B.',
                    recordedById: admin.id,
                    recordedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000)
                }
            ]
        });
        await prisma.shipmentOrder.create({
            data: {
                orderNumber: 'HST-ORD-202611-6R2T9Z',
                ownerId,
                status: 'PENDING_APPROVAL',
                packageTitle: 'Custom Titanium Propeller Shaft',
                category: 'Marine Engineering',
                weightKg: 42.5,
                dimensions: '140 x 28 x 28 cm',
                declaredValueUsd: 9500,
                serviceTier: 'SECURE_COURIER',
                pickupAddress: '1180 Ocean Terminal Blvd, Savannah, GA',
                pickupCity: 'Savannah',
                pickupContactName: 'Marcus Sterling',
                pickupContactPhone: '+1 (912) 555-0144',
                recipientName: 'Miami Yacht Refit Yard',
                recipientEmail: 'intake@miamiyacht.example',
                recipientPhone: '+1 (305) 555-0141',
                deliveryAddress: '1015 Port Blvd, Miami, FL',
                deliveryCity: 'Miami',
                preferredPickupDate: '2026-12-01 09:00 EST',
                specialInstructions: 'Requires enclosed padded van and ID check at shipyard gate.',
                publicTrackingRequested: true
            }
        });
    }
    await prisma.auditLog.create({
        data: {
            actorId: admin.id,
            actorEmail: admin.email,
            actorRole: admin.role,
            action: 'SYSTEM_SEEDED',
            resourceType: 'System',
            resourceId: 'harborstone',
            summary: 'Initialized HarborStone Transport admin, hubs, policies, and settings',
            ipAddress: '127.0.0.1',
            userAgent: 'HarborStone-Bootstrap/1.0'
        }
    });
}
