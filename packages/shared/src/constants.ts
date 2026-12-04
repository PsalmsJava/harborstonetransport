export const USER_ROLES = ['OWNER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'CANCELLED'
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PACKAGE_STATUSES = [
  'PICKUP_ASSIGNED',
  'PICKED_UP',
  'IN_TRANSIT',
  'AT_HUB',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'ON_HOLD',
  'EXCEPTION'
] as const;
export type PackageStatus = (typeof PACKAGE_STATUSES)[number];

export const HUB_TYPES = [
  'SEAPORT_TERMINAL',
  'AIR_FREIGHT_HUB',
  'GROUND_DEPOT',
  'CUSTOMS_CLEARANCE',
  'DISTRIBUTION_CENTER'
] as const;
export type HubType = (typeof HUB_TYPES)[number];

export const SERVICE_TIERS = [
  'HARBOR_EXPRESS',
  'PRIORITY_GROUND',
  'MARITIME_FREIGHT',
  'SECURE_COURIER'
] as const;
export type ServiceTier = (typeof SERVICE_TIERS)[number];

export const ANNOUNCEMENT_LEVELS = ['INFO', 'ADVISORY', 'URGENT'] as const;
export type AnnouncementLevel = (typeof ANNOUNCEMENT_LEVELS)[number];

// Crockford-inspired unambiguous uppercase alphabet
export const HST_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const ORDER_NUMBER_REGEX =
  /^HST-ORD-\d{6}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
export const TRACKING_CODE_REGEX =
  /^HST-TRK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{2}$/;
export const DRIVER_CODE_REGEX =
  /^HST-DRV-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;
export const HUB_CODE_REGEX = /^HST-[A-Z0-9-]{3,20}$/;

export interface PackageStatusMeta {
  label: string;
  description: string;
  progress: number;
  tone: 'sky' | 'indigo' | 'amber' | 'emerald' | 'rose';
}

export const PACKAGE_STATUS_META: Record<PackageStatus, PackageStatusMeta> = {
  PICKUP_ASSIGNED: {
    label: 'Pickup Assigned',
    description: 'Order approved and HarborStone driver dispatched for pickup.',
    progress: 14,
    tone: 'sky'
  },
  PICKED_UP: {
    label: 'Picked Up',
    description: 'Courier has verified and collected the package from sender.',
    progress: 28,
    tone: 'indigo'
  },
  IN_TRANSIT: {
    label: 'In Transit',
    description: 'Package is moving along the active HarborStone corridor.',
    progress: 52,
    tone: 'sky'
  },
  AT_HUB: {
    label: 'At Sorting Hub',
    description: 'Package checked into a HarborStone hub for routing or clearance.',
    progress: 68,
    tone: 'indigo'
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    description: 'Final-mile driver is en route to the recipient destination.',
    progress: 86,
    tone: 'amber'
  },
  DELIVERED: {
    label: 'Delivered',
    description: 'Package successfully handed off at the destination.',
    progress: 100,
    tone: 'emerald'
  },
  ON_HOLD: {
    label: 'On Hold',
    description: 'Shipment paused pending dispatch verification or customs check.',
    progress: 45,
    tone: 'amber'
  },
  EXCEPTION: {
    label: 'Dispatch Exception',
    description: 'Route delay or address clarification required by dispatch.',
    progress: 45,
    tone: 'rose'
  }
};

export const SERVICE_TIER_LABELS: Record<ServiceTier, string> = {
  HARBOR_EXPRESS: 'Harbor Express (Next-Day Air & Courier)',
  PRIORITY_GROUND: 'Priority Ground Corridor',
  MARITIME_FREIGHT: 'Maritime & Port Container Freight',
  SECURE_COURIER: 'Armored / Chain-of-Custody Courier'
};
