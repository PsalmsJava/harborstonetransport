"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SERVICE_TIER_LABELS = exports.PACKAGE_STATUS_META = exports.HUB_CODE_REGEX = exports.DRIVER_CODE_REGEX = exports.TRACKING_CODE_REGEX = exports.ORDER_NUMBER_REGEX = exports.HST_ALPHABET = exports.ANNOUNCEMENT_LEVELS = exports.SERVICE_TIERS = exports.HUB_TYPES = exports.PACKAGE_STATUSES = exports.ORDER_STATUSES = exports.USER_ROLES = void 0;
exports.USER_ROLES = ['OWNER', 'ADMIN'];
exports.ORDER_STATUSES = [
    'PENDING_APPROVAL',
    'APPROVED',
    'REJECTED',
    'CANCELLED'
];
exports.PACKAGE_STATUSES = [
    'PICKUP_ASSIGNED',
    'PICKED_UP',
    'IN_TRANSIT',
    'AT_HUB',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'EXCEPTION'
];
exports.HUB_TYPES = [
    'SEAPORT_TERMINAL',
    'AIR_FREIGHT_HUB',
    'GROUND_DEPOT',
    'CUSTOMS_CLEARANCE',
    'DISTRIBUTION_CENTER'
];
exports.SERVICE_TIERS = [
    'HARBOR_EXPRESS',
    'PRIORITY_GROUND',
    'MARITIME_FREIGHT',
    'SECURE_COURIER'
];
exports.ANNOUNCEMENT_LEVELS = ['INFO', 'ADVISORY', 'URGENT'];
// Crockford-inspired unambiguous uppercase alphabet
exports.HST_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
exports.ORDER_NUMBER_REGEX = /^HST-ORD-\d{6}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
exports.TRACKING_CODE_REGEX = /^HST-TRK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{2}$/;
exports.DRIVER_CODE_REGEX = /^HST-DRV-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;
exports.HUB_CODE_REGEX = /^HST-[A-Z0-9-]{3,20}$/;
exports.PACKAGE_STATUS_META = {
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
exports.SERVICE_TIER_LABELS = {
    HARBOR_EXPRESS: 'Harbor Express (Next-Day Air & Courier)',
    PRIORITY_GROUND: 'Priority Ground Corridor',
    MARITIME_FREIGHT: 'Maritime & Port Container Freight',
    SECURE_COURIER: 'Armored / Chain-of-Custody Courier'
};
