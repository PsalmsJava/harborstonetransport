import { z } from 'zod';
import {
  ANNOUNCEMENT_LEVELS,
  HUB_CODE_REGEX,
  HUB_TYPES,
  ORDER_STATUSES,
  PACKAGE_STATUSES,
  SERVICE_TIERS,
  TRACKING_CODE_REGEX,
  USER_ROLES
} from './constants';

const strongPasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[0-9]/, 'Password must include a number')
  .regex(/[^A-Za-z0-9]/, 'Password must include a special character');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(180),
  phone: z.string().trim().min(7).max(30),
  companyName: z.string().trim().max(120).optional().or(z.literal('')),
  password: strongPasswordSchema
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
  password: z.string().min(1).max(128),
  totpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, '2FA code must be 6 digits')
    .optional()
    .or(z.literal(''))
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: strongPasswordSchema
});

export const totpVerifySchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Verification code must be 6 digits')
});

export const trackingLookupParamSchema = z.object({
  trackingCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(TRACKING_CODE_REGEX, 'Invalid HarborStone tracking ID format (HST-TRK-XXXX-XXXX-XX)')
});

export const createUserOrderSchema = z.object({
  packageTitle: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(60),
  weightKg: z.coerce.number().positive().max(25000),
  dimensions: z.string().trim().min(2).max(60),
  declaredValueUsd: z.coerce.number().nonnegative().max(10000000),
  serviceTier: z.enum(SERVICE_TIERS),
  pickupAddress: z.string().trim().min(5).max(240),
  pickupCity: z.string().trim().min(2).max(120),
  pickupContactName: z.string().trim().min(2).max(100),
  pickupContactPhone: z.string().trim().min(7).max(30),
  recipientName: z.string().trim().min(2).max(100),
  recipientEmail: z.string().trim().toLowerCase().email().max(180).optional().or(z.literal('')),
  recipientPhone: z.string().trim().min(7).max(30),
  deliveryAddress: z.string().trim().min(5).max(240),
  deliveryCity: z.string().trim().min(2).max(120),
  preferredPickupDate: z.string().trim().min(4).max(64),
  specialInstructions: z.string().trim().max(600).optional().or(z.literal('')),
  publicTrackingRequested: z.boolean().default(false)
});

export const adminCreatePackageSchema = createUserOrderSchema.extend({
  ownerEmail: z.string().trim().toLowerCase().email().max(180),
  driverName: z.string().trim().min(2).max(100),
  driverPhone: z.string().trim().min(7).max(30),
  vehicleMakeModel: z.string().trim().min(2).max(100),
  vehicleColor: z.string().trim().min(2).max(40),
  licensePlate: z.string().trim().min(2).max(25),
  driverPhotoUrl: z.string().trim().max(300).optional().or(z.literal('')),
  pickupWindowStart: z.string().trim().min(4).max(64),
  pickupWindowEnd: z.string().trim().min(4).max(64),
  dispatchNotes: z.string().trim().max(500).optional().or(z.literal('')),
  initialLocationId: z.string().uuid().optional().or(z.literal('')),
  initialLocationName: z.string().trim().min(2).max(140),
  initialCity: z.string().trim().min(2).max(120),
  initialCountry: z.string().trim().min(2).max(100).default('United States'),
  initialLat: z.coerce.number().min(-90).max(90).optional(),
  initialLng: z.coerce.number().min(-180).max(180).optional(),
  destinationLat: z.coerce.number().min(-90).max(90).optional(),
  destinationLng: z.coerce.number().min(-180).max(180).optional(),
  estimatedDeliveryAt: z.string().trim().optional().or(z.literal(''))
});

export const approveOrderWithDriverSchema = z.object({
  driverName: z.string().trim().min(2).max(100),
  driverPhone: z.string().trim().min(7).max(30),
  vehicleMakeModel: z.string().trim().min(2).max(100),
  vehicleColor: z.string().trim().min(2).max(40),
  licensePlate: z.string().trim().min(2).max(25),
  driverPhotoUrl: z.string().trim().max(300).optional().or(z.literal('')),
  pickupWindowStart: z.string().trim().min(4).max(64),
  pickupWindowEnd: z.string().trim().min(4).max(64),
  dispatchNotes: z.string().trim().max(500).optional().or(z.literal('')),
  initialLocationId: z.string().uuid().optional().or(z.literal('')),
  initialLocationName: z.string().trim().min(2).max(140),
  initialCity: z.string().trim().min(2).max(120),
  initialCountry: z.string().trim().min(2).max(100).default('United States'),
  initialLat: z.coerce.number().min(-90).max(90).optional(),
  initialLng: z.coerce.number().min(-180).max(180).optional(),
  destinationLat: z.coerce.number().min(-90).max(90).optional(),
  destinationLng: z.coerce.number().min(-180).max(180).optional(),
  estimatedDeliveryAt: z.string().trim().optional().or(z.literal('')),
  publicTrackingEnabled: z.boolean().optional()
});

export const rejectOrderSchema = z.object({
  rejectionReason: z.string().trim().min(5).max(500)
});

export const togglePublicTrackingSchema = z.object({
  publicTrackingEnabled: z.boolean()
});

export const updatePackageCheckpointSchema = z.object({
  status: z.enum(PACKAGE_STATUSES),
  locationId: z.string().uuid().optional().or(z.literal('')),
  locationName: z.string().trim().min(2).max(140),
  city: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(100).default('United States'),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  remarks: z.string().trim().min(2).max(600),
  estimatedDeliveryAt: z.string().trim().optional().or(z.literal('')),
  reassignDriver: z
    .object({
      driverName: z.string().trim().min(2).max(100),
      driverPhone: z.string().trim().min(7).max(30),
      vehicleMakeModel: z.string().trim().min(2).max(100),
      vehicleColor: z.string().trim().min(2).max(40),
      licensePlate: z.string().trim().min(2).max(25),
      driverPhotoUrl: z.string().trim().max(300).optional().or(z.literal('')),
      dispatchNotes: z.string().trim().max(500).optional().or(z.literal(''))
    })
    .optional()
});

export const createLocationSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(HUB_CODE_REGEX, 'Hub code must begin with HST- (e.g. HST-HUB-NYC)'),
  name: z.string().trim().min(2).max(140),
  hubType: z.enum(HUB_TYPES),
  address: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(100),
  stateProvince: z.string().trim().min(1).max(100),
  country: z.string().trim().min(2).max(100),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  phone: z.string().trim().min(5).max(30),
  isActive: z.boolean().default(true)
});

export const updateLocationSchema = createLocationSchema.partial();

export const createPolicySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .min(2)
    .max(80),
  title: z.string().trim().min(3).max(140),
  category: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(10).max(300),
  contentMarkdown: z.string().trim().min(20).max(25000),
  version: z.string().trim().min(1).max(24),
  isPublished: z.boolean().default(true),
  effectiveDate: z.string().trim().min(4).max(64)
});

export const updatePolicySchema = createPolicySchema.partial();

export const serviceTierCardSchema = z.object({
  tier: z.enum(SERVICE_TIERS),
  title: z.string().trim().min(2).max(80),
  subtitle: z.string().trim().min(4).max(200),
  transitWindow: z.string().trim().min(2).max(60),
  baseRateLabel: z.string().trim().min(2).max(40)
});

export const updateAppSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(4).max(180),
  heroHeadline: z.string().trim().min(6).max(180),
  heroSubheadline: z.string().trim().min(10).max(400),
  announcementEnabled: z.boolean(),
  announcementLevel: z.enum(ANNOUNCEMENT_LEVELS),
  announcementText: z.string().trim().max(300),
  supportEmail: z.string().trim().email().max(160),
  supportPhone: z.string().trim().min(5).max(40),
  hqAddress: z.string().trim().min(5).max(240),
  dispatchHours: z.string().trim().min(3).max(120),
  serviceTiers: z.array(serviceTierCardSchema).min(1).max(6)
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional()
});

export const orderStatusFilterSchema = z.enum(ORDER_STATUSES);
