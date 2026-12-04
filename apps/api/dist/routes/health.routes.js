"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthRoutes = healthRoutes;
const prisma_1 = require("../db/prisma");
async function healthRoutes(app) {
    app.get('/api/health', async (_request, reply) => {
        try {
            await prisma_1.prisma.$queryRaw `SELECT 1`;
            return reply.send({
                status: 'ok',
                service: 'harborstone-transport-api',
                timestamp: new Date().toISOString()
            });
        }
        catch {
            return reply.code(503).send({
                status: 'degraded',
                service: 'harborstone-transport-api'
            });
        }
    });
}
