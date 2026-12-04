import { z } from 'zod';
export declare const registerSchema: z.ZodObject<{
    fullName: z.ZodString;
    email: z.ZodString;
    phone: z.ZodString;
    companyName: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName?: string | undefined;
}, {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName?: string | undefined;
}>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    totpCode: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    totpCode?: string | undefined;
}, {
    email: string;
    password: string;
    totpCode?: string | undefined;
}>;
export declare const changePasswordSchema: z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>;
export declare const totpVerifySchema: z.ZodObject<{
    code: z.ZodString;
}, "strip", z.ZodTypeAny, {
    code: string;
}, {
    code: string;
}>;
export declare const trackingLookupParamSchema: z.ZodObject<{
    trackingCode: z.ZodString;
}, "strip", z.ZodTypeAny, {
    trackingCode: string;
}, {
    trackingCode: string;
}>;
export declare const createUserOrderSchema: z.ZodObject<{
    packageTitle: z.ZodString;
    category: z.ZodString;
    weightKg: z.ZodNumber;
    dimensions: z.ZodString;
    declaredValueUsd: z.ZodNumber;
    serviceTier: z.ZodEnum<["HARBOR_EXPRESS", "PRIORITY_GROUND", "MARITIME_FREIGHT", "SECURE_COURIER"]>;
    pickupAddress: z.ZodString;
    pickupCity: z.ZodString;
    pickupContactName: z.ZodString;
    pickupContactPhone: z.ZodString;
    recipientName: z.ZodString;
    recipientEmail: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    recipientPhone: z.ZodString;
    deliveryAddress: z.ZodString;
    deliveryCity: z.ZodString;
    preferredPickupDate: z.ZodString;
    specialInstructions: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    publicTrackingRequested: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    packageTitle: string;
    category: string;
    weightKg: number;
    dimensions: string;
    declaredValueUsd: number;
    serviceTier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    pickupAddress: string;
    pickupCity: string;
    pickupContactName: string;
    pickupContactPhone: string;
    recipientName: string;
    recipientPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    preferredPickupDate: string;
    publicTrackingRequested: boolean;
    recipientEmail?: string | undefined;
    specialInstructions?: string | undefined;
}, {
    packageTitle: string;
    category: string;
    weightKg: number;
    dimensions: string;
    declaredValueUsd: number;
    serviceTier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    pickupAddress: string;
    pickupCity: string;
    pickupContactName: string;
    pickupContactPhone: string;
    recipientName: string;
    recipientPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    preferredPickupDate: string;
    recipientEmail?: string | undefined;
    specialInstructions?: string | undefined;
    publicTrackingRequested?: boolean | undefined;
}>;
export declare const adminCreatePackageSchema: z.ZodObject<{
    packageTitle: z.ZodString;
    category: z.ZodString;
    weightKg: z.ZodNumber;
    dimensions: z.ZodString;
    declaredValueUsd: z.ZodNumber;
    serviceTier: z.ZodEnum<["HARBOR_EXPRESS", "PRIORITY_GROUND", "MARITIME_FREIGHT", "SECURE_COURIER"]>;
    pickupAddress: z.ZodString;
    pickupCity: z.ZodString;
    pickupContactName: z.ZodString;
    pickupContactPhone: z.ZodString;
    recipientName: z.ZodString;
    recipientEmail: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    recipientPhone: z.ZodString;
    deliveryAddress: z.ZodString;
    deliveryCity: z.ZodString;
    preferredPickupDate: z.ZodString;
    specialInstructions: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    publicTrackingRequested: z.ZodDefault<z.ZodBoolean>;
} & {
    ownerEmail: z.ZodString;
    driverName: z.ZodString;
    driverPhone: z.ZodString;
    vehicleMakeModel: z.ZodString;
    vehicleColor: z.ZodString;
    licensePlate: z.ZodString;
    driverPhotoUrl: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    pickupWindowStart: z.ZodString;
    pickupWindowEnd: z.ZodString;
    dispatchNotes: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    initialLocationId: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    initialLocationName: z.ZodString;
    initialCity: z.ZodString;
    initialCountry: z.ZodDefault<z.ZodString>;
    initialLat: z.ZodOptional<z.ZodNumber>;
    initialLng: z.ZodOptional<z.ZodNumber>;
    destinationLat: z.ZodOptional<z.ZodNumber>;
    destinationLng: z.ZodOptional<z.ZodNumber>;
    estimatedDeliveryAt: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
}, "strip", z.ZodTypeAny, {
    packageTitle: string;
    category: string;
    weightKg: number;
    dimensions: string;
    declaredValueUsd: number;
    serviceTier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    pickupAddress: string;
    pickupCity: string;
    pickupContactName: string;
    pickupContactPhone: string;
    recipientName: string;
    recipientPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    preferredPickupDate: string;
    publicTrackingRequested: boolean;
    ownerEmail: string;
    driverName: string;
    driverPhone: string;
    vehicleMakeModel: string;
    vehicleColor: string;
    licensePlate: string;
    pickupWindowStart: string;
    pickupWindowEnd: string;
    initialLocationName: string;
    initialCity: string;
    initialCountry: string;
    recipientEmail?: string | undefined;
    specialInstructions?: string | undefined;
    driverPhotoUrl?: string | undefined;
    dispatchNotes?: string | undefined;
    initialLocationId?: string | undefined;
    initialLat?: number | undefined;
    initialLng?: number | undefined;
    destinationLat?: number | undefined;
    destinationLng?: number | undefined;
    estimatedDeliveryAt?: string | undefined;
}, {
    packageTitle: string;
    category: string;
    weightKg: number;
    dimensions: string;
    declaredValueUsd: number;
    serviceTier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    pickupAddress: string;
    pickupCity: string;
    pickupContactName: string;
    pickupContactPhone: string;
    recipientName: string;
    recipientPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    preferredPickupDate: string;
    ownerEmail: string;
    driverName: string;
    driverPhone: string;
    vehicleMakeModel: string;
    vehicleColor: string;
    licensePlate: string;
    pickupWindowStart: string;
    pickupWindowEnd: string;
    initialLocationName: string;
    initialCity: string;
    recipientEmail?: string | undefined;
    specialInstructions?: string | undefined;
    publicTrackingRequested?: boolean | undefined;
    driverPhotoUrl?: string | undefined;
    dispatchNotes?: string | undefined;
    initialLocationId?: string | undefined;
    initialCountry?: string | undefined;
    initialLat?: number | undefined;
    initialLng?: number | undefined;
    destinationLat?: number | undefined;
    destinationLng?: number | undefined;
    estimatedDeliveryAt?: string | undefined;
}>;
export declare const approveOrderWithDriverSchema: z.ZodObject<{
    driverName: z.ZodString;
    driverPhone: z.ZodString;
    vehicleMakeModel: z.ZodString;
    vehicleColor: z.ZodString;
    licensePlate: z.ZodString;
    driverPhotoUrl: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    pickupWindowStart: z.ZodString;
    pickupWindowEnd: z.ZodString;
    dispatchNotes: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    initialLocationId: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    initialLocationName: z.ZodString;
    initialCity: z.ZodString;
    initialCountry: z.ZodDefault<z.ZodString>;
    initialLat: z.ZodOptional<z.ZodNumber>;
    initialLng: z.ZodOptional<z.ZodNumber>;
    destinationLat: z.ZodOptional<z.ZodNumber>;
    destinationLng: z.ZodOptional<z.ZodNumber>;
    estimatedDeliveryAt: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    publicTrackingEnabled: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    driverName: string;
    driverPhone: string;
    vehicleMakeModel: string;
    vehicleColor: string;
    licensePlate: string;
    pickupWindowStart: string;
    pickupWindowEnd: string;
    initialLocationName: string;
    initialCity: string;
    initialCountry: string;
    driverPhotoUrl?: string | undefined;
    dispatchNotes?: string | undefined;
    initialLocationId?: string | undefined;
    initialLat?: number | undefined;
    initialLng?: number | undefined;
    destinationLat?: number | undefined;
    destinationLng?: number | undefined;
    estimatedDeliveryAt?: string | undefined;
    publicTrackingEnabled?: boolean | undefined;
}, {
    driverName: string;
    driverPhone: string;
    vehicleMakeModel: string;
    vehicleColor: string;
    licensePlate: string;
    pickupWindowStart: string;
    pickupWindowEnd: string;
    initialLocationName: string;
    initialCity: string;
    driverPhotoUrl?: string | undefined;
    dispatchNotes?: string | undefined;
    initialLocationId?: string | undefined;
    initialCountry?: string | undefined;
    initialLat?: number | undefined;
    initialLng?: number | undefined;
    destinationLat?: number | undefined;
    destinationLng?: number | undefined;
    estimatedDeliveryAt?: string | undefined;
    publicTrackingEnabled?: boolean | undefined;
}>;
export declare const rejectOrderSchema: z.ZodObject<{
    rejectionReason: z.ZodString;
}, "strip", z.ZodTypeAny, {
    rejectionReason: string;
}, {
    rejectionReason: string;
}>;
export declare const togglePublicTrackingSchema: z.ZodObject<{
    publicTrackingEnabled: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    publicTrackingEnabled: boolean;
}, {
    publicTrackingEnabled: boolean;
}>;
export declare const updatePackageCheckpointSchema: z.ZodObject<{
    status: z.ZodEnum<["PICKUP_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "AT_HUB", "OUT_FOR_DELIVERY", "DELIVERED", "ON_HOLD", "EXCEPTION"]>;
    locationId: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    locationName: z.ZodString;
    city: z.ZodString;
    country: z.ZodDefault<z.ZodString>;
    latitude: z.ZodOptional<z.ZodNumber>;
    longitude: z.ZodOptional<z.ZodNumber>;
    remarks: z.ZodString;
    estimatedDeliveryAt: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    reassignDriver: z.ZodOptional<z.ZodObject<{
        driverName: z.ZodString;
        driverPhone: z.ZodString;
        vehicleMakeModel: z.ZodString;
        vehicleColor: z.ZodString;
        licensePlate: z.ZodString;
        driverPhotoUrl: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
        dispatchNotes: z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>;
    }, "strip", z.ZodTypeAny, {
        driverName: string;
        driverPhone: string;
        vehicleMakeModel: string;
        vehicleColor: string;
        licensePlate: string;
        driverPhotoUrl?: string | undefined;
        dispatchNotes?: string | undefined;
    }, {
        driverName: string;
        driverPhone: string;
        vehicleMakeModel: string;
        vehicleColor: string;
        licensePlate: string;
        driverPhotoUrl?: string | undefined;
        dispatchNotes?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    status: "PICKUP_ASSIGNED" | "PICKED_UP" | "IN_TRANSIT" | "AT_HUB" | "OUT_FOR_DELIVERY" | "DELIVERED" | "ON_HOLD" | "EXCEPTION";
    locationName: string;
    city: string;
    country: string;
    remarks: string;
    estimatedDeliveryAt?: string | undefined;
    locationId?: string | undefined;
    latitude?: number | undefined;
    longitude?: number | undefined;
    reassignDriver?: {
        driverName: string;
        driverPhone: string;
        vehicleMakeModel: string;
        vehicleColor: string;
        licensePlate: string;
        driverPhotoUrl?: string | undefined;
        dispatchNotes?: string | undefined;
    } | undefined;
}, {
    status: "PICKUP_ASSIGNED" | "PICKED_UP" | "IN_TRANSIT" | "AT_HUB" | "OUT_FOR_DELIVERY" | "DELIVERED" | "ON_HOLD" | "EXCEPTION";
    locationName: string;
    city: string;
    remarks: string;
    estimatedDeliveryAt?: string | undefined;
    locationId?: string | undefined;
    country?: string | undefined;
    latitude?: number | undefined;
    longitude?: number | undefined;
    reassignDriver?: {
        driverName: string;
        driverPhone: string;
        vehicleMakeModel: string;
        vehicleColor: string;
        licensePlate: string;
        driverPhotoUrl?: string | undefined;
        dispatchNotes?: string | undefined;
    } | undefined;
}>;
export declare const createLocationSchema: z.ZodObject<{
    code: z.ZodString;
    name: z.ZodString;
    hubType: z.ZodEnum<["SEAPORT_TERMINAL", "AIR_FREIGHT_HUB", "GROUND_DEPOT", "CUSTOMS_CLEARANCE", "DISTRIBUTION_CENTER"]>;
    address: z.ZodString;
    city: z.ZodString;
    stateProvince: z.ZodString;
    country: z.ZodString;
    latitude: z.ZodNumber;
    longitude: z.ZodNumber;
    phone: z.ZodString;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    code: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
    name: string;
    hubType: "SEAPORT_TERMINAL" | "AIR_FREIGHT_HUB" | "GROUND_DEPOT" | "CUSTOMS_CLEARANCE" | "DISTRIBUTION_CENTER";
    address: string;
    stateProvince: string;
    isActive: boolean;
}, {
    phone: string;
    code: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
    name: string;
    hubType: "SEAPORT_TERMINAL" | "AIR_FREIGHT_HUB" | "GROUND_DEPOT" | "CUSTOMS_CLEARANCE" | "DISTRIBUTION_CENTER";
    address: string;
    stateProvince: string;
    isActive?: boolean | undefined;
}>;
export declare const updateLocationSchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    hubType: z.ZodOptional<z.ZodEnum<["SEAPORT_TERMINAL", "AIR_FREIGHT_HUB", "GROUND_DEPOT", "CUSTOMS_CLEARANCE", "DISTRIBUTION_CENTER"]>>;
    address: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
    stateProvince: z.ZodOptional<z.ZodString>;
    country: z.ZodOptional<z.ZodString>;
    latitude: z.ZodOptional<z.ZodNumber>;
    longitude: z.ZodOptional<z.ZodNumber>;
    phone: z.ZodOptional<z.ZodString>;
    isActive: z.ZodOptional<z.ZodDefault<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    phone?: string | undefined;
    code?: string | undefined;
    city?: string | undefined;
    country?: string | undefined;
    latitude?: number | undefined;
    longitude?: number | undefined;
    name?: string | undefined;
    hubType?: "SEAPORT_TERMINAL" | "AIR_FREIGHT_HUB" | "GROUND_DEPOT" | "CUSTOMS_CLEARANCE" | "DISTRIBUTION_CENTER" | undefined;
    address?: string | undefined;
    stateProvince?: string | undefined;
    isActive?: boolean | undefined;
}, {
    phone?: string | undefined;
    code?: string | undefined;
    city?: string | undefined;
    country?: string | undefined;
    latitude?: number | undefined;
    longitude?: number | undefined;
    name?: string | undefined;
    hubType?: "SEAPORT_TERMINAL" | "AIR_FREIGHT_HUB" | "GROUND_DEPOT" | "CUSTOMS_CLEARANCE" | "DISTRIBUTION_CENTER" | undefined;
    address?: string | undefined;
    stateProvince?: string | undefined;
    isActive?: boolean | undefined;
}>;
export declare const createPolicySchema: z.ZodObject<{
    slug: z.ZodString;
    title: z.ZodString;
    category: z.ZodString;
    summary: z.ZodString;
    contentMarkdown: z.ZodString;
    version: z.ZodString;
    isPublished: z.ZodDefault<z.ZodBoolean>;
    effectiveDate: z.ZodString;
}, "strip", z.ZodTypeAny, {
    category: string;
    slug: string;
    title: string;
    summary: string;
    contentMarkdown: string;
    version: string;
    isPublished: boolean;
    effectiveDate: string;
}, {
    category: string;
    slug: string;
    title: string;
    summary: string;
    contentMarkdown: string;
    version: string;
    effectiveDate: string;
    isPublished?: boolean | undefined;
}>;
export declare const updatePolicySchema: z.ZodObject<{
    slug: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    contentMarkdown: z.ZodOptional<z.ZodString>;
    version: z.ZodOptional<z.ZodString>;
    isPublished: z.ZodOptional<z.ZodDefault<z.ZodBoolean>>;
    effectiveDate: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    category?: string | undefined;
    slug?: string | undefined;
    title?: string | undefined;
    summary?: string | undefined;
    contentMarkdown?: string | undefined;
    version?: string | undefined;
    isPublished?: boolean | undefined;
    effectiveDate?: string | undefined;
}, {
    category?: string | undefined;
    slug?: string | undefined;
    title?: string | undefined;
    summary?: string | undefined;
    contentMarkdown?: string | undefined;
    version?: string | undefined;
    isPublished?: boolean | undefined;
    effectiveDate?: string | undefined;
}>;
export declare const serviceTierCardSchema: z.ZodObject<{
    tier: z.ZodEnum<["HARBOR_EXPRESS", "PRIORITY_GROUND", "MARITIME_FREIGHT", "SECURE_COURIER"]>;
    title: z.ZodString;
    subtitle: z.ZodString;
    transitWindow: z.ZodString;
    baseRateLabel: z.ZodString;
}, "strip", z.ZodTypeAny, {
    title: string;
    tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    subtitle: string;
    transitWindow: string;
    baseRateLabel: string;
}, {
    title: string;
    tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
    subtitle: string;
    transitWindow: string;
    baseRateLabel: string;
}>;
export declare const updateAppSettingsSchema: z.ZodObject<{
    companyName: z.ZodString;
    tagline: z.ZodString;
    heroHeadline: z.ZodString;
    heroSubheadline: z.ZodString;
    announcementEnabled: z.ZodBoolean;
    announcementLevel: z.ZodEnum<["INFO", "ADVISORY", "URGENT"]>;
    announcementText: z.ZodString;
    supportEmail: z.ZodString;
    supportPhone: z.ZodString;
    hqAddress: z.ZodString;
    dispatchHours: z.ZodString;
    serviceTiers: z.ZodArray<z.ZodObject<{
        tier: z.ZodEnum<["HARBOR_EXPRESS", "PRIORITY_GROUND", "MARITIME_FREIGHT", "SECURE_COURIER"]>;
        title: z.ZodString;
        subtitle: z.ZodString;
        transitWindow: z.ZodString;
        baseRateLabel: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        title: string;
        tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
        subtitle: string;
        transitWindow: string;
        baseRateLabel: string;
    }, {
        title: string;
        tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
        subtitle: string;
        transitWindow: string;
        baseRateLabel: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    companyName: string;
    tagline: string;
    heroHeadline: string;
    heroSubheadline: string;
    announcementEnabled: boolean;
    announcementLevel: "INFO" | "ADVISORY" | "URGENT";
    announcementText: string;
    supportEmail: string;
    supportPhone: string;
    hqAddress: string;
    dispatchHours: string;
    serviceTiers: {
        title: string;
        tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
        subtitle: string;
        transitWindow: string;
        baseRateLabel: string;
    }[];
}, {
    companyName: string;
    tagline: string;
    heroHeadline: string;
    heroSubheadline: string;
    announcementEnabled: boolean;
    announcementLevel: "INFO" | "ADVISORY" | "URGENT";
    announcementText: string;
    supportEmail: string;
    supportPhone: string;
    hqAddress: string;
    dispatchHours: string;
    serviceTiers: {
        title: string;
        tier: "HARBOR_EXPRESS" | "PRIORITY_GROUND" | "MARITIME_FREIGHT" | "SECURE_COURIER";
        subtitle: string;
        transitWindow: string;
        baseRateLabel: string;
    }[];
}>;
export declare const adminUpdateUserSchema: z.ZodObject<{
    role: z.ZodOptional<z.ZodEnum<["OWNER", "ADMIN"]>>;
    isActive: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    isActive?: boolean | undefined;
    role?: "OWNER" | "ADMIN" | undefined;
}, {
    isActive?: boolean | undefined;
    role?: "OWNER" | "ADMIN" | undefined;
}>;
export declare const orderStatusFilterSchema: z.ZodEnum<["PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED"]>;
