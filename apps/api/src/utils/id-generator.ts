import crypto from 'node:crypto';
import { HST_ALPHABET } from '@harborstone/shared';
import { prisma } from '../db/prisma';

function randomHstChars(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += HST_ALPHABET[bytes[i] % HST_ALPHABET.length];
  }
  return out;
}

export function buildOrderNumber(date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `HST-ORD-${yyyy}${mm}-${randomHstChars(6)}`;
}

export function buildTrackingCode(): string {
  return `HST-TRK-${randomHstChars(4)}-${randomHstChars(4)}-${randomHstChars(2)}`;
}

export function buildDriverCode(): string {
  return `HST-DRV-${randomHstChars(4)}`;
}

export async function generateUniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = buildOrderNumber();
    const existing = await prisma.shipmentOrder.findUnique({
      where: { orderNumber: candidate },
      select: { id: true }
    });
    if (!existing) return candidate;
  }
  throw new Error('Unable to generate unique HarborStone Order Number');
}

export async function generateUniqueTrackingCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = buildTrackingCode();
    const existing = await prisma.package.findUnique({
      where: { trackingCode: candidate },
      select: { id: true }
    });
    if (!existing) return candidate;
  }
  throw new Error('Unable to generate unique HarborStone Tracking Code');
}

export async function generateUniqueDriverCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = buildDriverCode();
    const existing = await prisma.driverAssignment.findUnique({
      where: { driverCode: candidate },
      select: { id: true }
    });
    if (!existing) return candidate;
  }
  throw new Error('Unable to generate unique HarborStone Driver Code');
}
