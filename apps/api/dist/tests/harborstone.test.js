"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = __importDefault(require("node:crypto"));
const vitest_1 = require("vitest");
const shared_1 = require("@harborstone/shared");
const app_1 = require("../app");
const prisma_1 = require("../db/prisma");
const id_generator_1 = require("../utils/id-generator");
const security_1 = require("../utils/security");
(0, vitest_1.describe)('HarborStone Transport Core & OWASP Security Suite', () => {
    let app;
    const suffix = node_crypto_1.default.randomBytes(4).toString('hex');
    const ownerAEmail = `test-owner-a-${suffix}@example.com`;
    const ownerBEmail = `test-owner-b-${suffix}@example.com`;
    const testPassword = 'StrongTest#Password2026!';
    let ownerACookie = '';
    let ownerACsrf = '';
    let ownerBCookie = '';
    let ownerBCsrf = '';
    let adminCookie = '';
    let adminCsrf = '';
    let createdOrderId = '';
    let createdTrackingCode = '';
    (0, vitest_1.beforeAll)(async () => {
        app = await (0, app_1.buildApp)();
        await app.ready();
    });
    (0, vitest_1.afterAll)(async () => {
        // Clean up test records cleanly
        await prisma_1.prisma.user.deleteMany({
            where: { email: { in: [ownerAEmail, ownerBEmail] } }
        });
        await prisma_1.prisma.policyDocument.deleteMany({
            where: { slug: `test-policy-${suffix}` }
        });
        await app.close();
        await prisma_1.prisma.$disconnect();
    });
    (0, vitest_1.it)('generates HarborStone branded high-entropy IDs', () => {
        const orderNo = (0, id_generator_1.buildOrderNumber)();
        const trackNo = (0, id_generator_1.buildTrackingCode)();
        const drvNo = (0, id_generator_1.buildDriverCode)();
        (0, vitest_1.expect)(orderNo).toMatch(shared_1.ORDER_NUMBER_REGEX);
        (0, vitest_1.expect)(trackNo).toMatch(shared_1.TRACKING_CODE_REGEX);
        (0, vitest_1.expect)(drvNo).toMatch(shared_1.DRIVER_CODE_REGEX);
        (0, vitest_1.expect)(orderNo.startsWith('HST-ORD-')).toBe(true);
        (0, vitest_1.expect)(trackNo.startsWith('HST-TRK-')).toBe(true);
        (0, vitest_1.expect)(drvNo.startsWith('HST-DRV-')).toBe(true);
    });
    (0, vitest_1.it)('hashes passwords via scrypt and verifies image magic bytes strictly', async () => {
        const hash = await (0, security_1.hashPassword)(testPassword);
        (0, vitest_1.expect)(hash.startsWith('scrypt$')).toBe(true);
        (0, vitest_1.expect)(await (0, security_1.verifyPassword)(testPassword, hash)).toBe(true);
        (0, vitest_1.expect)(await (0, security_1.verifyPassword)('WrongPassword#123', hash)).toBe(false);
        // Real PNG header vs fake text masquerading as PNG
        const realPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
        const fakeScript = Buffer.from('<script>alert(1)</script>');
        (0, vitest_1.expect)((0, security_1.detectImageMagicBytes)(realPng)).toBe('png');
        (0, vitest_1.expect)((0, security_1.detectImageMagicBytes)(fakeScript)).toBeNull();
    });
    (0, vitest_1.it)('sets OWASP Helmet security headers on responses', async () => {
        const res = await app.inject({ method: 'GET', url: '/api/health' });
        (0, vitest_1.expect)(res.statusCode).toBe(200);
        (0, vitest_1.expect)(res.headers['x-frame-options']).toBe('DENY');
        (0, vitest_1.expect)(res.headers['x-content-type-options']).toBe('nosniff');
        (0, vitest_1.expect)(res.headers['content-security-policy']).toBeTruthy();
    });
    (0, vitest_1.it)('registers owners, enforces CSRF, RBAC, IDOR isolation, and driver approval workflow', async () => {
        // 1. Register Owner A & Owner B
        const regA = await app.inject({
            method: 'POST',
            url: '/api/auth/register',
            payload: {
                fullName: 'Owner Alpha',
                email: ownerAEmail,
                phone: '+1 (555) 111-2222',
                companyName: 'Alpha Marine',
                password: testPassword
            }
        });
        (0, vitest_1.expect)(regA.statusCode).toBe(201);
        const setCookieA = regA.headers['set-cookie'];
        const rawCookieA = Array.isArray(setCookieA) ? setCookieA[0] : setCookieA;
        (0, vitest_1.expect)(rawCookieA).toContain('HttpOnly');
        (0, vitest_1.expect)(rawCookieA).toContain('SameSite=Strict');
        ownerACookie = rawCookieA.split(';')[0];
        ownerACsrf = regA.json().csrfToken;
        const regB = await app.inject({
            method: 'POST',
            url: '/api/auth/register',
            payload: {
                fullName: 'Owner Beta',
                email: ownerBEmail,
                phone: '+1 (555) 333-4444',
                password: testPassword
            }
        });
        (0, vitest_1.expect)(regB.statusCode).toBe(201);
        const setCookieB = regB.headers['set-cookie'];
        const rawCookieB = Array.isArray(setCookieB) ? setCookieB[0] : setCookieB;
        ownerBCookie = rawCookieB.split(';')[0];
        ownerBCsrf = regB.json().csrfToken;
        // 2. CSRF protection blocks mutating request without X-CSRF-Token
        const csrfBlocked = await app.inject({
            method: 'POST',
            url: '/api/orders',
            headers: { cookie: ownerACookie },
            payload: {}
        });
        (0, vitest_1.expect)(csrfBlocked.statusCode).toBe(403);
        (0, vitest_1.expect)(csrfBlocked.json().code).toBe('CSRF_MISMATCH');
        // 3. Owner A creates private pickup order
        const orderRes = await app.inject({
            method: 'POST',
            url: '/api/orders',
            headers: { cookie: ownerACookie, 'x-csrf-token': ownerACsrf },
            payload: {
                packageTitle: 'Test Gyro Stabilizer',
                category: 'Marine Hardware',
                weightKg: 24,
                dimensions: '60 x 40 x 40 cm',
                declaredValueUsd: 3500,
                serviceTier: 'HARBOR_EXPRESS',
                pickupAddress: '10 Harbor Pier',
                pickupCity: 'Boston',
                pickupContactName: 'Owner Alpha',
                pickupContactPhone: '+1 (555) 111-2222',
                recipientName: 'Savannah Receiving',
                recipientPhone: '+1 (912) 555-0100',
                deliveryAddress: '1180 Ocean Terminal Blvd',
                deliveryCity: 'Savannah',
                preferredPickupDate: '2026-12-05 Morning',
                publicTrackingRequested: false
            }
        });
        (0, vitest_1.expect)(orderRes.statusCode).toBe(201);
        createdOrderId = orderRes.json().order.id;
        (0, vitest_1.expect)(orderRes.json().order.orderNumber).toMatch(shared_1.ORDER_NUMBER_REGEX);
        // 4. Owner A CANNOT approve their own order (RBAC check)
        const forbiddenApprove = await app.inject({
            method: 'POST',
            url: `/api/admin/orders/${createdOrderId}/approve`,
            headers: { cookie: ownerACookie, 'x-csrf-token': ownerACsrf },
            payload: {}
        });
        (0, vitest_1.expect)(forbiddenApprove.statusCode).toBe(403);
        // 5. Admin signs in and approves order with Driver Details
        const adminLogin = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: {
                email: 'dispatch@harborstonetransport.com',
                password: 'HarborAdmin#2026!'
            }
        });
        (0, vitest_1.expect)(adminLogin.statusCode).toBe(200);
        const adminSetCookie = adminLogin.headers['set-cookie'];
        adminCookie = (Array.isArray(adminSetCookie) ? adminSetCookie[0] : adminSetCookie).split(';')[0];
        adminCsrf = adminLogin.json().csrfToken;
        const approveRes = await app.inject({
            method: 'POST',
            url: `/api/admin/orders/${createdOrderId}/approve`,
            headers: { cookie: adminCookie, 'x-csrf-token': adminCsrf },
            payload: {
                driverName: 'Devon Brooks',
                driverPhone: '+1 (617) 555-0182',
                vehicleMakeModel: 'Ford Transit 350',
                vehicleColor: 'Harbor Navy',
                licensePlate: 'MA-HST-904',
                pickupWindowStart: '09:00 EST',
                pickupWindowEnd: '11:00 EST',
                initialLocationName: 'Boston Harbor Terminal',
                initialCity: 'Boston',
                initialCountry: 'United States'
            }
        });
        (0, vitest_1.expect)(approveRes.statusCode).toBe(200);
        createdTrackingCode = approveRes.json().pkg.trackingCode;
        (0, vitest_1.expect)(createdTrackingCode).toMatch(shared_1.TRACKING_CODE_REGEX);
        (0, vitest_1.expect)(approveRes.json().driver.driverCode).toMatch(shared_1.DRIVER_CODE_REGEX);
        // 6. Private tracking check: unauthenticated /api/track returns same 404 as unknown code
        const unauthTrack = await app.inject({
            method: 'GET',
            url: `/api/track/${createdTrackingCode}`
        });
        const fakeTrack = await app.inject({
            method: 'GET',
            url: '/api/track/HST-TRK-ZZZZ-ZZZZ-ZZ'
        });
        (0, vitest_1.expect)(unauthTrack.statusCode).toBe(404);
        (0, vitest_1.expect)(fakeTrack.statusCode).toBe(404);
        (0, vitest_1.expect)(unauthTrack.json().error).toBe(fakeTrack.json().error);
        // 7. IDOR protection: Owner B cannot access Owner A's package or toggle visibility
        const idorRead = await app.inject({
            method: 'GET',
            url: `/api/packages/${createdTrackingCode}`,
            headers: { cookie: ownerBCookie }
        });
        (0, vitest_1.expect)(idorRead.statusCode).toBe(404);
        const idorToggle = await app.inject({
            method: 'PATCH',
            url: `/api/packages/${createdTrackingCode}/public-tracking`,
            headers: { cookie: ownerBCookie, 'x-csrf-token': ownerBCsrf },
            payload: { publicTrackingEnabled: true }
        });
        (0, vitest_1.expect)(idorToggle.statusCode).toBe(404);
        // 8. Owner A CAN access full driver details and toggle public sharing ON
        const ownerRead = await app.inject({
            method: 'GET',
            url: `/api/packages/${createdTrackingCode}`,
            headers: { cookie: ownerACookie }
        });
        (0, vitest_1.expect)(ownerRead.statusCode).toBe(200);
        (0, vitest_1.expect)(ownerRead.json().package.driverAssignment.licensePlate).toBe('MA-HST-904');
        const enablePublic = await app.inject({
            method: 'PATCH',
            url: `/api/packages/${createdTrackingCode}/public-tracking`,
            headers: { cookie: ownerACookie, 'x-csrf-token': ownerACsrf },
            payload: { publicTrackingEnabled: true }
        });
        (0, vitest_1.expect)(enablePublic.statusCode).toBe(200);
        // 9. Public recipient track now succeeds AND omits private owner PII / license plate
        const publicTrack = await app.inject({
            method: 'GET',
            url: `/api/track/${createdTrackingCode}`
        });
        (0, vitest_1.expect)(publicTrack.statusCode).toBe(200);
        const pubJson = publicTrack.json().shipment;
        (0, vitest_1.expect)(pubJson.trackingCode).toBe(createdTrackingCode);
        (0, vitest_1.expect)(pubJson.owner).toBeUndefined();
        (0, vitest_1.expect)(pubJson.driverPreview.licensePlate).toBeUndefined();
        // 10. Admin logs checkpoint location update
        const checkpointRes = await app.inject({
            method: 'POST',
            url: `/api/admin/packages/${createdTrackingCode}/checkpoints`,
            headers: { cookie: adminCookie, 'x-csrf-token': adminCsrf },
            payload: {
                status: 'IN_TRANSIT',
                locationName: 'Port Newark Relay',
                city: 'Newark / New York',
                country: 'United States',
                remarks: 'Driver Devon called in from Newark checkpoint.'
            }
        });
        (0, vitest_1.expect)(checkpointRes.statusCode).toBe(200);
        (0, vitest_1.expect)(checkpointRes.json().package.status).toBe('IN_TRANSIT');
        (0, vitest_1.expect)(checkpointRes.json().package.currentCity).toBe('Newark / New York');
        // 11. Admin policy creation works and appears publicly
        const polRes = await app.inject({
            method: 'POST',
            url: '/api/admin/policies',
            headers: { cookie: adminCookie, 'x-csrf-token': adminCsrf },
            payload: {
                slug: `test-policy-${suffix}`,
                title: 'Test Verification Policy',
                category: 'Compliance',
                summary: 'Automated policy integration check summary.',
                contentMarkdown: '## Verification\nAll shipments follow OWASP custody standards.',
                version: '1.0',
                effectiveDate: '2026-11-30',
                isPublished: true
            }
        });
        (0, vitest_1.expect)(polRes.statusCode).toBe(201);
    });
    (0, vitest_1.it)('serves built SPA routes, public config, policies, and enforces seeded public vs private tracking', async () => {
        const homeHtml = await app.inject({ method: 'GET', url: '/' });
        (0, vitest_1.expect)(homeHtml.statusCode).toBe(200);
        (0, vitest_1.expect)(homeHtml.headers['content-type']).toContain('text/html');
        (0, vitest_1.expect)(homeHtml.body).toContain('HarborStone Transport');
        const spaFallback = await app.inject({ method: 'GET', url: '/dashboard' });
        (0, vitest_1.expect)(spaFallback.statusCode).toBe(200);
        (0, vitest_1.expect)(spaFallback.headers['content-type']).toContain('text/html');
        const heroImg = await app.inject({ method: 'GET', url: '/images/hero-multimodal.jpg' });
        (0, vitest_1.expect)(heroImg.statusCode).toBe(200);
        (0, vitest_1.expect)(heroImg.headers['content-type']).toContain('image/jpeg');
        const courierImg = await app.inject({ method: 'GET', url: '/images/courier-character.webp' });
        (0, vitest_1.expect)(courierImg.statusCode).toBe(200);
        const truckImg = await app.inject({ method: 'GET', url: '/images/freight-truck.webp' });
        (0, vitest_1.expect)(truckImg.statusCode).toBe(200);
        const harborAvif = await app.inject({ method: 'GET', url: '/images/harbor.avif' });
        (0, vitest_1.expect)(harborAvif.statusCode).toBe(200);
        const harbor1Avif = await app.inject({ method: 'GET', url: '/images/harbor1.avif' });
        (0, vitest_1.expect)(harbor1Avif.statusCode).toBe(200);
        const harbor2Avif = await app.inject({ method: 'GET', url: '/images/harbor2.avif' });
        (0, vitest_1.expect)(harbor2Avif.statusCode).toBe(200);
        const logoJpg = await app.inject({ method: 'GET', url: '/images/harborstone-logo.jpg' });
        (0, vitest_1.expect)(logoJpg.statusCode).toBe(200);
        const markPng = await app.inject({ method: 'GET', url: '/images/harborstone-mark.png' });
        (0, vitest_1.expect)(markPng.statusCode).toBe(200);
        const faviconPng = await app.inject({ method: 'GET', url: '/favicon.png' });
        (0, vitest_1.expect)(faviconPng.statusCode).toBe(200);
        // Verify login works with Origin: http://127.0.0.1:4000
        const sameHostLogin = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            headers: {
                host: '127.0.0.1:4000',
                origin: 'http://127.0.0.1:4000'
            },
            payload: {
                email: 'client@atlanticcraft.com',
                password: 'HarborOwner#2026!'
            }
        });
        (0, vitest_1.expect)(sameHostLogin.statusCode).toBe(200);
        const configRes = await app.inject({ method: 'GET', url: '/api/public/config' });
        (0, vitest_1.expect)(configRes.statusCode).toBe(200);
        (0, vitest_1.expect)(configRes.json().settings.companyName).toBe('HarborStone Transport');
        (0, vitest_1.expect)(configRes.json().settings.supportEmail).toBe('support@harborstonetransport.com');
        (0, vitest_1.expect)(configRes.json().hubs.length).toBeGreaterThanOrEqual(6);
        (0, vitest_1.expect)(configRes.json().policies.length).toBeGreaterThanOrEqual(4);
        const policyRes = await app.inject({
            method: 'GET',
            url: '/api/public/policies/shipping-and-custody-policy'
        });
        (0, vitest_1.expect)(policyRes.statusCode).toBe(200);
        (0, vitest_1.expect)(policyRes.json().policy.contentMarkdown).toContain('Dispatch-Verified Pickups');
        // Seeded public shipment vs seeded private shipment
        const pubSeeded = await app.inject({
            method: 'GET',
            url: '/api/track/HST-TRK-7F9A-3K8M-4P'
        });
        (0, vitest_1.expect)(pubSeeded.statusCode).toBe(200);
        (0, vitest_1.expect)(pubSeeded.json().shipment.trackingCode).toBe('HST-TRK-7F9A-3K8M-4P');
        const privSeeded = await app.inject({
            method: 'GET',
            url: '/api/track/HST-TRK-9M2C-5X7V-8N'
        });
        (0, vitest_1.expect)(privSeeded.statusCode).toBe(404);
    });
    (0, vitest_1.it)('exercises complete User and Admin workflows (cancel, reject, direct create, handoff, uploads, hubs, settings, users, 2FA, password rotation)', async () => {
        const newSuffix = node_crypto_1.default.randomBytes(3).toString('hex');
        const userEmail = `workflow-user-${newSuffix}@example.com`;
        const pw1 = 'WorkflowUser#2026!';
        const pw2 = 'WorkflowUser#2027!';
        // Register workflow user
        const reg = await app.inject({
            method: 'POST',
            url: '/api/auth/register',
            payload: {
                fullName: 'Workflow Tester',
                email: userEmail,
                phone: '+1 555-777-8888',
                password: pw1
            }
        });
        (0, vitest_1.expect)(reg.statusCode).toBe(201);
        const userId = reg.json().user.id;
        let userCookie = (Array.isArray(reg.headers['set-cookie'])
            ? reg.headers['set-cookie'][0]
            : reg.headers['set-cookie']).split(';')[0];
        let userCsrf = reg.json().csrfToken;
        // Submit & cancel a pending order
        const ord1 = await app.inject({
            method: 'POST',
            url: '/api/orders',
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf },
            payload: {
                packageTitle: 'Cancellable Order Item',
                category: 'General',
                weightKg: 4,
                dimensions: '20 x 20 x 20 cm',
                declaredValueUsd: 200,
                serviceTier: 'PRIORITY_GROUND',
                pickupAddress: '100 Dock Street',
                pickupCity: 'Boston',
                pickupContactName: 'Workflow Tester',
                pickupContactPhone: '+1 555-777-8888',
                recipientName: 'Receiver One',
                recipientPhone: '+1 555-222-3333',
                deliveryAddress: '200 Bay Street',
                deliveryCity: 'Miami',
                preferredPickupDate: '2026-12-10',
                publicTrackingRequested: false
            }
        });
        (0, vitest_1.expect)(ord1.statusCode).toBe(201);
        const cancelRes = await app.inject({
            method: 'POST',
            url: `/api/orders/${ord1.json().order.id}/cancel`,
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf }
        });
        (0, vitest_1.expect)(cancelRes.statusCode).toBe(200);
        (0, vitest_1.expect)(cancelRes.json().order.status).toBe('CANCELLED');
        // Submit second order to be rejected by Admin
        const ord2 = await app.inject({
            method: 'POST',
            url: '/api/orders',
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf },
            payload: {
                packageTitle: 'Order For Rejection',
                category: 'Industrial',
                weightKg: 10,
                dimensions: '30 x 30 x 30 cm',
                declaredValueUsd: 400,
                serviceTier: 'HARBOR_EXPRESS',
                pickupAddress: '100 Dock Street',
                pickupCity: 'Boston',
                pickupContactName: 'Workflow Tester',
                pickupContactPhone: '+1 555-777-8888',
                recipientName: 'Receiver Two',
                recipientPhone: '+1 555-222-3333',
                deliveryAddress: '200 Bay Street',
                deliveryCity: 'Miami',
                preferredPickupDate: '2026-12-11',
                publicTrackingRequested: false
            }
        });
        (0, vitest_1.expect)(ord2.statusCode).toBe(201);
        // Invalid status filter query does not cause 500
        const badFilter = await app.inject({
            method: 'GET',
            url: '/api/packages?status=INVALID_ENUM',
            headers: { cookie: userCookie }
        });
        (0, vitest_1.expect)(badFilter.statusCode).toBe(200);
        // Owner history summary
        const histRes = await app.inject({
            method: 'GET',
            url: '/api/packages/history/summary',
            headers: { cookie: userCookie }
        });
        (0, vitest_1.expect)(histRes.statusCode).toBe(200);
        (0, vitest_1.expect)(histRes.json().orders.length).toBe(2);
        // Admin login
        const admLogin = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: {
                email: 'dispatch@harborstonetransport.com',
                password: 'HarborAdmin#2026!'
            }
        });
        (0, vitest_1.expect)(admLogin.statusCode).toBe(200);
        const admCookie = (Array.isArray(admLogin.headers['set-cookie'])
            ? admLogin.headers['set-cookie'][0]
            : admLogin.headers['set-cookie']).split(';')[0];
        const admCsrf = admLogin.json().csrfToken;
        // Admin overview
        const ov = await app.inject({
            method: 'GET',
            url: '/api/admin/overview',
            headers: { cookie: admCookie }
        });
        (0, vitest_1.expect)(ov.statusCode).toBe(200);
        (0, vitest_1.expect)(ov.json().metrics.activeHubsCount).toBeGreaterThanOrEqual(6);
        // Admin rejects second order
        const rej = await app.inject({
            method: 'POST',
            url: `/api/admin/orders/${ord2.json().order.id}/reject`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: { rejectionReason: 'Missing commercial invoice attachment.' }
        });
        (0, vitest_1.expect)(rej.statusCode).toBe(200);
        (0, vitest_1.expect)(rej.json().order.status).toBe('REJECTED');
        // Admin direct package creation + driver handoff + DELIVERED
        const direct = await app.inject({
            method: 'POST',
            url: '/api/admin/packages',
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: {
                ownerEmail: userEmail,
                packageTitle: 'Admin Direct Cargo',
                category: 'Electronics',
                weightKg: 8.5,
                dimensions: '40 x 30 x 25 cm',
                declaredValueUsd: 1900,
                serviceTier: 'SECURE_COURIER',
                pickupAddress: '240 Harbor Berth Way',
                pickupCity: 'Newark / New York',
                pickupContactName: 'Dispatch Desk',
                pickupContactPhone: '+1 800-555-4780',
                recipientName: 'Workflow Tester',
                recipientPhone: '+1 555-777-8888',
                deliveryAddress: '1180 Ocean Terminal Blvd',
                deliveryCity: 'Savannah',
                preferredPickupDate: 'Immediate',
                publicTrackingRequested: false,
                driverName: 'Caleb Mercer',
                driverPhone: '+1 201-555-0177',
                vehicleMakeModel: 'Sprinter 2500',
                vehicleColor: 'Harbor Navy',
                licensePlate: 'NJ-HST-409',
                pickupWindowStart: '09:00',
                pickupWindowEnd: '12:00',
                initialLocationName: 'Port Newark Terminal',
                initialCity: 'Newark / New York',
                initialCountry: 'United States'
            }
        });
        (0, vitest_1.expect)(direct.statusCode).toBe(201);
        const trk = direct.json().pkg.trackingCode;
        // Driver handoff + DELIVERED checkpoint
        const deliver = await app.inject({
            method: 'POST',
            url: `/api/admin/packages/${trk}/checkpoints`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: {
                status: 'DELIVERED',
                locationName: 'Savannah Coastal Freight Hub',
                city: 'Savannah',
                country: 'United States',
                remarks: 'Final-mile handoff completed and signed.',
                reassignDriver: {
                    driverName: 'Nadia Okafor',
                    driverPhone: '+1 912-555-0133',
                    vehicleMakeModel: 'Ford Transit',
                    vehicleColor: 'White',
                    licensePlate: 'GA-HST-310'
                }
            }
        });
        (0, vitest_1.expect)(deliver.statusCode).toBe(200);
        (0, vitest_1.expect)(deliver.json().package.status).toBe('DELIVERED');
        (0, vitest_1.expect)(deliver.json().package.driverAssignment.driverName).toBe('Nadia Okafor');
        // Admin Hub CRUD (create, patch, delete)
        const hubCode = `HST-HUB-${newSuffix.toUpperCase()}`;
        const hubCreate = await app.inject({
            method: 'POST',
            url: '/api/admin/locations',
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: {
                code: hubCode,
                name: 'Temporary Test Hub',
                hubType: 'GROUND_DEPOT',
                address: '10 Test Way',
                city: 'Charleston',
                stateProvince: 'SC',
                country: 'United States',
                latitude: 32.7765,
                longitude: -79.9311,
                phone: '+1 843-555-0100',
                isActive: true
            }
        });
        (0, vitest_1.expect)(hubCreate.statusCode).toBe(201);
        const hubId = hubCreate.json().location.id;
        const hubPatch = await app.inject({
            method: 'PATCH',
            url: `/api/admin/locations/${hubId}`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: { name: 'Updated Test Hub' }
        });
        (0, vitest_1.expect)(hubPatch.statusCode).toBe(200);
        const hubDel = await app.inject({
            method: 'DELETE',
            url: `/api/admin/locations/${hubId}`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf }
        });
        (0, vitest_1.expect)(hubDel.statusCode).toBe(200);
        // Admin suspends user -> login blocked -> reactivates user
        const suspend = await app.inject({
            method: 'PATCH',
            url: `/api/admin/users/${userId}`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: { isActive: false }
        });
        (0, vitest_1.expect)(suspend.statusCode).toBe(200);
        const suspendedLogin = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: { email: userEmail, password: pw1 }
        });
        (0, vitest_1.expect)(suspendedLogin.statusCode).toBe(403);
        const reactivate = await app.inject({
            method: 'PATCH',
            url: `/api/admin/users/${userId}`,
            headers: { cookie: admCookie, 'x-csrf-token': admCsrf },
            payload: { isActive: true }
        });
        (0, vitest_1.expect)(reactivate.statusCode).toBe(200);
        // Re-login and rotate password
        const relogin = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: { email: userEmail, password: pw1 }
        });
        (0, vitest_1.expect)(relogin.statusCode).toBe(200);
        userCookie = (Array.isArray(relogin.headers['set-cookie'])
            ? relogin.headers['set-cookie'][0]
            : relogin.headers['set-cookie']).split(';')[0];
        userCsrf = relogin.json().csrfToken;
        const pwChange = await app.inject({
            method: 'POST',
            url: '/api/auth/change-password',
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf },
            payload: { currentPassword: pw1, newPassword: pw2 }
        });
        (0, vitest_1.expect)(pwChange.statusCode).toBe(200);
        const oldPwFail = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: { email: userEmail, password: pw1 }
        });
        (0, vitest_1.expect)(oldPwFail.statusCode).toBe(401);
        // Setup TOTP 2FA -> verify login requires 2FA -> disable 2FA
        const totpSetup = await app.inject({
            method: 'POST',
            url: '/api/auth/2fa/setup',
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf }
        });
        (0, vitest_1.expect)(totpSetup.statusCode).toBe(200);
        const secret = totpSetup.json().secret;
        // Generate live 6-digit RFC 6238 code matching secret
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        let bits = 0;
        let val = 0;
        const keyBytes = [];
        for (const ch of secret) {
            const idx = alphabet.indexOf(ch);
            if (idx === -1)
                continue;
            val = (val << 5) | idx;
            bits += 5;
            if (bits >= 8) {
                keyBytes.push((val >>> (bits - 8)) & 255);
                bits -= 8;
            }
        }
        const cBuf = Buffer.alloc(8);
        cBuf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30)));
        const hmac = node_crypto_1.default.createHmac('sha1', Buffer.from(keyBytes)).update(cBuf).digest();
        const off = hmac[hmac.length - 1] & 0x0f;
        const codeInt = ((hmac[off] & 0x7f) << 24) |
            ((hmac[off + 1] & 0xff) << 16) |
            ((hmac[off + 2] & 0xff) << 8) |
            (hmac[off + 3] & 0xff);
        const liveTotp = String(codeInt % 1_000_000).padStart(6, '0');
        const enable2fa = await app.inject({
            method: 'POST',
            url: '/api/auth/2fa/enable',
            headers: { cookie: userCookie, 'x-csrf-token': userCsrf },
            payload: { code: liveTotp }
        });
        (0, vitest_1.expect)(enable2fa.statusCode).toBe(200);
        const step1 = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: { email: userEmail, password: pw2 }
        });
        (0, vitest_1.expect)(step1.statusCode).toBe(202);
        (0, vitest_1.expect)(step1.json().requiresTotp).toBe(true);
        const step2 = await app.inject({
            method: 'POST',
            url: '/api/auth/login',
            payload: { email: userEmail, password: pw2, totpCode: liveTotp }
        });
        (0, vitest_1.expect)(step2.statusCode).toBe(200);
        // Driver photo upload persisted in PostgreSQL + served with nosniff
        const boundary = '----HarborStoneBoundary';
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
            0x49, 0x48, 0x44, 0x52
        ]);
        const multipartBody = Buffer.concat([
            Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="driver.png"\r\nContent-Type: image/png\r\n\r\n`),
            pngHeader,
            Buffer.from(`\r\n--${boundary}--\r\n`)
        ]);
        const uploadRes = await app.inject({
            method: 'POST',
            url: '/api/admin/uploads/driver-photo',
            headers: {
                cookie: admCookie,
                'x-csrf-token': admCsrf,
                'content-type': `multipart/form-data; boundary=${boundary}`
            },
            payload: multipartBody
        });
        (0, vitest_1.expect)(uploadRes.statusCode).toBe(201);
        const photoUrl = uploadRes.json().photoUrl;
        (0, vitest_1.expect)(photoUrl).toMatch(/^\/api\/uploads\/drivers\/[0-9a-f-]+\.png$/);
        const fetchImg = await app.inject({ method: 'GET', url: photoUrl });
        (0, vitest_1.expect)(fetchImg.statusCode).toBe(200);
        (0, vitest_1.expect)(fetchImg.headers['x-content-type-options']).toBe('nosniff');
        (0, vitest_1.expect)(fetchImg.headers['content-type']).toBe('image/png');
        // Clean up workflow user and uploaded test image
        await prisma_1.prisma.uploadedAsset.deleteMany({
            where: { filename: photoUrl.split('/').pop() }
        });
        await prisma_1.prisma.user.delete({ where: { id: userId } });
    });
});
