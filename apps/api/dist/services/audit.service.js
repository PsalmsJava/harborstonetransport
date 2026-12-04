"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeAuditLog = writeAuditLog;
const prisma_1 = require("../db/prisma");
async function writeAuditLog(input, tx) {
    const client = tx ?? prisma_1.prisma;
    await client.auditLog.create({
        data: {
            actorId: input.actorId ?? null,
            actorEmail: input.actorEmail,
            actorRole: input.actorRole,
            action: input.action,
            resourceType: input.resourceType,
            resourceId: input.resourceId,
            summary: input.summary,
            metadataJson: input.metadata ? JSON.stringify(input.metadata) : null,
            ipAddress: input.ipAddress.slice(0, 64),
            userAgent: input.userAgent.slice(0, 240)
        }
    });
}
