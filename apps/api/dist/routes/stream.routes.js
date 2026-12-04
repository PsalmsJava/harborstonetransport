"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamRoutes = streamRoutes;
const node_crypto_1 = __importDefault(require("node:crypto"));
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const sse_service_1 = require("../services/sse.service");
function openSseChannel(request, reply, options) {
    reply.hijack();
    reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no'
    });
    const clientId = node_crypto_1.default.randomUUID();
    sse_service_1.sseHub.addClient({
        id: clientId,
        reply,
        ...options
    });
    const keepAlive = setInterval(() => {
        try {
            reply.raw.write(': heartbeat\n\n');
        }
        catch {
            clearInterval(keepAlive);
            sse_service_1.sseHub.removeClient(clientId);
        }
    }, 25000);
    request.raw.on('close', () => {
        clearInterval(keepAlive);
        sse_service_1.sseHub.removeClient(clientId);
    });
}
async function streamRoutes(app) {
    app.get('/api/stream/owner', { preHandler: auth_1.requireAuth }, async (request, reply) => {
        openSseChannel(request, reply, {
            userId: request.authUser.id,
            role: request.authUser.role
        });
    });
    app.get('/api/stream/admin', { preHandler: auth_1.requireAdmin }, async (request, reply) => {
        openSseChannel(request, reply, {
            userId: request.authUser.id,
            role: 'ADMIN'
        });
    });
    app.get('/api/stream/public/:trackingCode', async (request, reply) => {
        const parsed = shared_1.trackingLookupParamSchema.safeParse(request.params);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Invalid Tracking ID format' });
        }
        const pkg = await prisma_1.prisma.package.findFirst({
            where: {
                trackingCode: parsed.data.trackingCode,
                publicTrackingEnabled: true
            },
            select: { trackingCode: true }
        });
        if (!pkg) {
            return reply.code(404).send({ error: 'Public tracking stream unavailable' });
        }
        openSseChannel(request, reply, {
            publicTrackingCode: pkg.trackingCode
        });
    });
}
