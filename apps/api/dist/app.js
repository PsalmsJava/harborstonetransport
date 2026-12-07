"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildApp = buildApp;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const fastify_1 = __importDefault(require("fastify"));
const cookie_1 = __importDefault(require("@fastify/cookie"));
const cors_1 = __importDefault(require("@fastify/cors"));
const helmet_1 = __importDefault(require("@fastify/helmet"));
const multipart_1 = __importDefault(require("@fastify/multipart"));
const rate_limit_1 = __importDefault(require("@fastify/rate-limit"));
const static_1 = __importDefault(require("@fastify/static"));
const env_1 = require("./config/env");
const prisma_1 = require("./db/prisma");
const auth_1 = require("./middleware/auth");
const health_routes_1 = require("./routes/health.routes");
const public_routes_1 = require("./routes/public.routes");
const auth_routes_1 = require("./routes/auth.routes");
const orders_routes_1 = require("./routes/orders.routes");
const packages_routes_1 = require("./routes/packages.routes");
const admin_routes_1 = require("./routes/admin.routes");
const stream_routes_1 = require("./routes/stream.routes");
const SAFE_DRIVER_IMAGE_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
async function buildApp() {
    const app = (0, fastify_1.default)({
        logger: env_1.env.NODE_ENV === 'development',
        trustProxy: env_1.env.TRUST_PROXY,
        bodyLimit: 1024 * 1024 // 1 MB JSON payload limit
    });
    await app.register(helmet_1.default, {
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
    await app.register(cors_1.default, {
        delegator: (request, cb) => {
            const origin = request.headers.origin;
            const host = request.headers.host;
            const sameHostOrigin = host ? `${request.protocol}://${host}` : '';
            if (!origin ||
                env_1.env.allowedOrigins.includes(origin) ||
                (sameHostOrigin && origin === sameHostOrigin)) {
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
    await app.register(cookie_1.default, {
        secret: env_1.env.SESSION_SECRET
    });
    await app.register(rate_limit_1.default, {
        global: true,
        max: 180,
        timeWindow: '1 minute'
    });
    await app.register(multipart_1.default, {
        limits: {
            files: 1,
            fileSize: 2 * 1024 * 1024
        }
    });
    app.addHook('preHandler', auth_1.attachAuthContext);
    // Serve strictly verified uploaded driver badge images from PostgreSQL
    app.get('/api/uploads/drivers/:filename', async (request, reply) => {
        const { filename } = request.params;
        if (!SAFE_DRIVER_IMAGE_RE.test(filename)) {
            return reply.code(404).send({ error: 'File not found' });
        }
        const asset = await prisma_1.prisma.uploadedAsset.findUnique({
            where: { filename },
            select: { mimeType: true, data: true }
        });
        if (!asset) {
            return reply.code(404).send({ error: 'File not found' });
        }
        return reply
            .header('Content-Type', asset.mimeType)
            .header('X-Content-Type-Options', 'nosniff')
            .header('Content-Security-Policy', "default-src 'none'")
            .header('Cache-Control', 'public, max-age=86400')
            .send(Buffer.from(asset.data));
    });
    await app.register(health_routes_1.healthRoutes);
    await app.register(public_routes_1.publicRoutes);
    await app.register(auth_routes_1.authRoutes);
    await app.register(orders_routes_1.ordersRoutes);
    await app.register(packages_routes_1.packagesRoutes);
    await app.register(admin_routes_1.adminRoutes);
    await app.register(stream_routes_1.streamRoutes);
    // Unified production SPA hosting (serves apps/web/dist under the same origin)
    const webDistCandidates = [
        node_path_1.default.resolve(__dirname, '../../web/dist'),
        node_path_1.default.resolve(process.cwd(), 'apps/web/dist'),
        node_path_1.default.resolve(process.cwd(), '../web/dist')
    ];
    const webDistPath = webDistCandidates.find((candidate) => node_fs_1.default.existsSync(candidate));
    if (webDistPath) {
        await app.register(static_1.default, {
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
