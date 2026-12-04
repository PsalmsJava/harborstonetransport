"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderStatusFilterSchema = exports.adminUpdateUserSchema = exports.updateAppSettingsSchema = exports.serviceTierCardSchema = exports.updatePolicySchema = exports.createPolicySchema = exports.updateLocationSchema = exports.createLocationSchema = exports.updatePackageCheckpointSchema = exports.togglePublicTrackingSchema = exports.rejectOrderSchema = exports.approveOrderWithDriverSchema = exports.adminCreatePackageSchema = exports.createUserOrderSchema = exports.trackingLookupParamSchema = exports.totpVerifySchema = exports.changePasswordSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("./constants");
const strongPasswordSchema = zod_1.z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number')
    .regex(/[^A-Za-z0-9]/, 'Password must include a special character');
exports.registerSchema = zod_1.z.object({
    fullName: zod_1.z.string().trim().min(2).max(100),
    email: zod_1.z.string().trim().toLowerCase().email().max(180),
    phone: zod_1.z.string().trim().min(7).max(30),
    companyName: zod_1.z.string().trim().max(120).optional().or(zod_1.z.literal('')),
    password: strongPasswordSchema
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().toLowerCase().email().max(180),
    password: zod_1.z.string().min(1).max(128),
    totpCode: zod_1.z
        .string()
        .trim()
        .regex(/^\d{6}$/, '2FA code must be 6 digits')
        .optional()
        .or(zod_1.z.literal(''))
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1).max(128),
    newPassword: strongPasswordSchema
});
exports.totpVerifySchema = zod_1.z.object({
    code: zod_1.z.string().trim().regex(/^\d{6}$/, 'Verification code must be 6 digits')
});
exports.trackingLookupParamSchema = zod_1.z.object({
    trackingCode: zod_1.z
        .string()
        .trim()
        .toUpperCase()
        .regex(constants_1.TRACKING_CODE_REGEX, 'Invalid HarborStone tracking ID format (HST-TRK-XXXX-XXXX-XX)')
});
exports.createUserOrderSchema = zod_1.z.object({
    packageTitle: zod_1.z.string().trim().min(2).max(140),
    category: zod_1.z.string().trim().min(2).max(60),
    weightKg: zod_1.z.coerce.number().positive().max(25000),
    dimensions: zod_1.z.string().trim().min(2).max(60),
    declaredValueUsd: zod_1.z.coerce.number().nonnegative().max(10000000),
    serviceTier: zod_1.z.enum(constants_1.SERVICE_TIERS),
    pickupAddress: zod_1.z.string().trim().min(5).max(240),
    pickupCity: zod_1.z.string().trim().min(2).max(120),
    pickupContactName: zod_1.z.string().trim().min(2).max(100),
    pickupContactPhone: zod_1.z.string().trim().min(7).max(30),
    recipientName: zod_1.z.string().trim().min(2).max(100),
    recipientEmail: zod_1.z.string().trim().toLowerCase().email().max(180).optional().or(zod_1.z.literal('')),
    recipientPhone: zod_1.z.string().trim().min(7).max(30),
    deliveryAddress: zod_1.z.string().trim().min(5).max(240),
    deliveryCity: zod_1.z.string().trim().min(2).max(120),
    preferredPickupDate: zod_1.z.string().trim().min(4).max(64),
    specialInstructions: zod_1.z.string().trim().max(600).optional().or(zod_1.z.literal('')),
    publicTrackingRequested: zod_1.z.boolean().default(false)
});
exports.adminCreatePackageSchema = exports.createUserOrderSchema.extend({
    ownerEmail: zod_1.z.string().trim().toLowerCase().email().max(180),
    driverName: zod_1.z.string().trim().min(2).max(100),
    driverPhone: zod_1.z.string().trim().min(7).max(30),
    vehicleMakeModel: zod_1.z.string().trim().min(2).max(100),
    vehicleColor: zod_1.z.string().trim().min(2).max(40),
    licensePlate: zod_1.z.string().trim().min(2).max(25),
    driverPhotoUrl: zod_1.z.string().trim().max(300).optional().or(zod_1.z.literal('')),
    pickupWindowStart: zod_1.z.string().trim().min(4).max(64),
    pickupWindowEnd: zod_1.z.string().trim().min(4).max(64),
    dispatchNotes: zod_1.z.string().trim().max(500).optional().or(zod_1.z.literal('')),
    initialLocationId: zod_1.z.string().uuid().optional().or(zod_1.z.literal('')),
    initialLocationName: zod_1.z.string().trim().min(2).max(140),
    initialCity: zod_1.z.string().trim().min(2).max(120),
    initialCountry: zod_1.z.string().trim().min(2).max(100).default('United States'),
    initialLat: zod_1.z.coerce.number().min(-90).max(90).optional(),
    initialLng: zod_1.z.coerce.number().min(-180).max(180).optional(),
    destinationLat: zod_1.z.coerce.number().min(-90).max(90).optional(),
    destinationLng: zod_1.z.coerce.number().min(-180).max(180).optional(),
    estimatedDeliveryAt: zod_1.z.string().trim().optional().or(zod_1.z.literal(''))
});
exports.approveOrderWithDriverSchema = zod_1.z.object({
    driverName: zod_1.z.string().trim().min(2).max(100),
    driverPhone: zod_1.z.string().trim().min(7).max(30),
    vehicleMakeModel: zod_1.z.string().trim().min(2).max(100),
    vehicleColor: zod_1.z.string().trim().min(2).max(40),
    licensePlate: zod_1.z.string().trim().min(2).max(25),
    driverPhotoUrl: zod_1.z.string().trim().max(300).optional().or(zod_1.z.literal('')),
    pickupWindowStart: zod_1.z.string().trim().min(4).max(64),
    pickupWindowEnd: zod_1.z.string().trim().min(4).max(64),
    dispatchNotes: zod_1.z.string().trim().max(500).optional().or(zod_1.z.literal('')),
    initialLocationId: zod_1.z.string().uuid().optional().or(zod_1.z.literal('')),
    initialLocationName: zod_1.z.string().trim().min(2).max(140),
    initialCity: zod_1.z.string().trim().min(2).max(120),
    initialCountry: zod_1.z.string().trim().min(2).max(100).default('United States'),
    initialLat: zod_1.z.coerce.number().min(-90).max(90).optional(),
    initialLng: zod_1.z.coerce.number().min(-180).max(180).optional(),
    destinationLat: zod_1.z.coerce.number().min(-90).max(90).optional(),
    destinationLng: zod_1.z.coerce.number().min(-180).max(180).optional(),
    estimatedDeliveryAt: zod_1.z.string().trim().optional().or(zod_1.z.literal('')),
    publicTrackingEnabled: zod_1.z.boolean().optional()
});
exports.rejectOrderSchema = zod_1.z.object({
    rejectionReason: zod_1.z.string().trim().min(5).max(500)
});
exports.togglePublicTrackingSchema = zod_1.z.object({
    publicTrackingEnabled: zod_1.z.boolean()
});
exports.updatePackageCheckpointSchema = zod_1.z.object({
    status: zod_1.z.enum(constants_1.PACKAGE_STATUSES),
    locationId: zod_1.z.string().uuid().optional().or(zod_1.z.literal('')),
    locationName: zod_1.z.string().trim().min(2).max(140),
    city: zod_1.z.string().trim().min(2).max(120),
    country: zod_1.z.string().trim().min(2).max(100).default('United States'),
    latitude: zod_1.z.coerce.number().min(-90).max(90).optional(),
    longitude: zod_1.z.coerce.number().min(-180).max(180).optional(),
    remarks: zod_1.z.string().trim().min(2).max(600),
    estimatedDeliveryAt: zod_1.z.string().trim().optional().or(zod_1.z.literal('')),
    reassignDriver: zod_1.z
        .object({
        driverName: zod_1.z.string().trim().min(2).max(100),
        driverPhone: zod_1.z.string().trim().min(7).max(30),
        vehicleMakeModel: zod_1.z.string().trim().min(2).max(100),
        vehicleColor: zod_1.z.string().trim().min(2).max(40),
        licensePlate: zod_1.z.string().trim().min(2).max(25),
        driverPhotoUrl: zod_1.z.string().trim().max(300).optional().or(zod_1.z.literal('')),
        dispatchNotes: zod_1.z.string().trim().max(500).optional().or(zod_1.z.literal(''))
    })
        .optional()
});
exports.createLocationSchema = zod_1.z.object({
    code: zod_1.z
        .string()
        .trim()
        .toUpperCase()
        .regex(constants_1.HUB_CODE_REGEX, 'Hub code must begin with HST- (e.g. HST-HUB-NYC)'),
    name: zod_1.z.string().trim().min(2).max(140),
    hubType: zod_1.z.enum(constants_1.HUB_TYPES),
    address: zod_1.z.string().trim().min(4).max(240),
    city: zod_1.z.string().trim().min(2).max(100),
    stateProvince: zod_1.z.string().trim().min(1).max(100),
    country: zod_1.z.string().trim().min(2).max(100),
    latitude: zod_1.z.coerce.number().min(-90).max(90),
    longitude: zod_1.z.coerce.number().min(-180).max(180),
    phone: zod_1.z.string().trim().min(5).max(30),
    isActive: zod_1.z.boolean().default(true)
});
exports.updateLocationSchema = exports.createLocationSchema.partial();
exports.createPolicySchema = zod_1.z.object({
    slug: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
        .min(2)
        .max(80),
    title: zod_1.z.string().trim().min(3).max(140),
    category: zod_1.z.string().trim().min(2).max(60),
    summary: zod_1.z.string().trim().min(10).max(300),
    contentMarkdown: zod_1.z.string().trim().min(20).max(25000),
    version: zod_1.z.string().trim().min(1).max(24),
    isPublished: zod_1.z.boolean().default(true),
    effectiveDate: zod_1.z.string().trim().min(4).max(64)
});
exports.updatePolicySchema = exports.createPolicySchema.partial();
exports.serviceTierCardSchema = zod_1.z.object({
    tier: zod_1.z.enum(constants_1.SERVICE_TIERS),
    title: zod_1.z.string().trim().min(2).max(80),
    subtitle: zod_1.z.string().trim().min(4).max(200),
    transitWindow: zod_1.z.string().trim().min(2).max(60),
    baseRateLabel: zod_1.z.string().trim().min(2).max(40)
});
exports.updateAppSettingsSchema = zod_1.z.object({
    companyName: zod_1.z.string().trim().min(2).max(100),
    tagline: zod_1.z.string().trim().min(4).max(180),
    heroHeadline: zod_1.z.string().trim().min(6).max(180),
    heroSubheadline: zod_1.z.string().trim().min(10).max(400),
    announcementEnabled: zod_1.z.boolean(),
    announcementLevel: zod_1.z.enum(constants_1.ANNOUNCEMENT_LEVELS),
    announcementText: zod_1.z.string().trim().max(300),
    supportEmail: zod_1.z.string().trim().email().max(160),
    supportPhone: zod_1.z.string().trim().min(5).max(40),
    hqAddress: zod_1.z.string().trim().min(5).max(240),
    dispatchHours: zod_1.z.string().trim().min(3).max(120),
    serviceTiers: zod_1.z.array(exports.serviceTierCardSchema).min(1).max(6)
});
exports.adminUpdateUserSchema = zod_1.z.object({
    role: zod_1.z.enum(constants_1.USER_ROLES).optional(),
    isActive: zod_1.z.boolean().optional()
});
exports.orderStatusFilterSchema = zod_1.z.enum(constants_1.ORDER_STATUSES);
