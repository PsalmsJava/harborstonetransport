"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildOrderNumber = buildOrderNumber;
exports.buildTrackingCode = buildTrackingCode;
exports.buildDriverCode = buildDriverCode;
exports.generateUniqueOrderNumber = generateUniqueOrderNumber;
exports.generateUniqueTrackingCode = generateUniqueTrackingCode;
exports.generateUniqueDriverCode = generateUniqueDriverCode;
const node_crypto_1 = __importDefault(require("node:crypto"));
const shared_1 = require("@harborstone/shared");
const prisma_1 = require("../db/prisma");
function randomHstChars(length) {
    const bytes = node_crypto_1.default.randomBytes(length);
    let out = '';
    for (let i = 0; i < length; i += 1) {
        out += shared_1.HST_ALPHABET[bytes[i] % shared_1.HST_ALPHABET.length];
    }
    return out;
}
function buildOrderNumber(date = new Date()) {
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `HST-ORD-${yyyy}${mm}-${randomHstChars(6)}`;
}
function buildTrackingCode() {
    return `HST-TRK-${randomHstChars(4)}-${randomHstChars(4)}-${randomHstChars(2)}`;
}
function buildDriverCode() {
    return `HST-DRV-${randomHstChars(4)}`;
}
async function generateUniqueOrderNumber() {
    for (let attempt = 0; attempt < 8; attempt += 1) {
        const candidate = buildOrderNumber();
        const existing = await prisma_1.prisma.shipmentOrder.findUnique({
            where: { orderNumber: candidate },
            select: { id: true }
        });
        if (!existing)
            return candidate;
    }
    throw new Error('Unable to generate unique HarborStone Order Number');
}
async function generateUniqueTrackingCode() {
    for (let attempt = 0; attempt < 8; attempt += 1) {
        const candidate = buildTrackingCode();
        const existing = await prisma_1.prisma.package.findUnique({
            where: { trackingCode: candidate },
            select: { id: true }
        });
        if (!existing)
            return candidate;
    }
    throw new Error('Unable to generate unique HarborStone Tracking Code');
}
async function generateUniqueDriverCode() {
    for (let attempt = 0; attempt < 8; attempt += 1) {
        const candidate = buildDriverCode();
        const existing = await prisma_1.prisma.driverAssignment.findUnique({
            where: { driverCode: candidate },
            select: { id: true }
        });
        if (!existing)
            return candidate;
    }
    throw new Error('Unable to generate unique HarborStone Driver Code');
}
