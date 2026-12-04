export declare const USER_ROLES: readonly ["OWNER", "ADMIN"];
export type UserRole = (typeof USER_ROLES)[number];
export declare const ORDER_STATUSES: readonly ["PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED"];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export declare const PACKAGE_STATUSES: readonly ["PICKUP_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "AT_HUB", "OUT_FOR_DELIVERY", "DELIVERED", "ON_HOLD", "EXCEPTION"];
export type PackageStatus = (typeof PACKAGE_STATUSES)[number];
export declare const HUB_TYPES: readonly ["SEAPORT_TERMINAL", "AIR_FREIGHT_HUB", "GROUND_DEPOT", "CUSTOMS_CLEARANCE", "DISTRIBUTION_CENTER"];
export type HubType = (typeof HUB_TYPES)[number];
export declare const SERVICE_TIERS: readonly ["HARBOR_EXPRESS", "PRIORITY_GROUND", "MARITIME_FREIGHT", "SECURE_COURIER"];
export type ServiceTier = (typeof SERVICE_TIERS)[number];
export declare const ANNOUNCEMENT_LEVELS: readonly ["INFO", "ADVISORY", "URGENT"];
export type AnnouncementLevel = (typeof ANNOUNCEMENT_LEVELS)[number];
export declare const HST_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export declare const ORDER_NUMBER_REGEX: RegExp;
export declare const TRACKING_CODE_REGEX: RegExp;
export declare const DRIVER_CODE_REGEX: RegExp;
export declare const HUB_CODE_REGEX: RegExp;
export interface PackageStatusMeta {
    label: string;
    description: string;
    progress: number;
    tone: 'sky' | 'indigo' | 'amber' | 'emerald' | 'rose';
}
export declare const PACKAGE_STATUS_META: Record<PackageStatus, PackageStatusMeta>;
export declare const SERVICE_TIER_LABELS: Record<ServiceTier, string>;
