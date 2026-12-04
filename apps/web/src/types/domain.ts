export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  companyName: string | null;
  role: 'OWNER' | 'ADMIN';
  totpEnabled: boolean;
}

export interface ServiceTierCard {
  tier: 'HARBOR_EXPRESS' | 'PRIORITY_GROUND' | 'MARITIME_FREIGHT' | 'SECURE_COURIER';
  title: string;
  subtitle: string;
  transitWindow: string;
  baseRateLabel: string;
}

export interface PublicAppSettings {
  companyName: string;
  tagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  announcementEnabled: boolean;
  announcementLevel: 'INFO' | 'ADVISORY' | 'URGENT';
  announcementText: string;
  supportEmail: string;
  supportPhone: string;
  hqAddress: string;
  dispatchHours: string;
  serviceTiers: ServiceTierCard[];
}

export interface LocationHubDto {
  id: string;
  code: string;
  name: string;
  hubType: string;
  address?: string;
  city: string;
  stateProvince: string;
  country: string;
  latitude: number;
  longitude: number;
  phone?: string;
  isActive?: boolean;
}

export interface PolicySummaryDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  version: string;
  effectiveDate: string;
  updatedAt: string;
  contentMarkdown?: string;
  isPublished?: boolean;
}

export interface DriverAssignmentDto {
  id?: string;
  driverCode: string;
  driverName: string;
  driverPhone: string;
  vehicleMakeModel: string;
  vehicleColor: string;
  licensePlate: string;
  photoUrl: string | null;
  pickupWindowStart: string;
  pickupWindowEnd: string;
  dispatchNotes: string | null;
}

export interface CheckpointDto {
  id: string;
  status: string;
  locationName: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  remarks: string;
  recordedAt: string;
}

export interface ShipmentOrderDto {
  id: string;
  orderNumber: string;
  ownerId: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  packageTitle: string;
  category: string;
  weightKg: number;
  dimensions: string;
  declaredValueUsd: number;
  serviceTier: string;
  pickupAddress: string;
  pickupCity: string;
  pickupContactName: string;
  pickupContactPhone: string;
  recipientName: string;
  recipientEmail: string | null;
  recipientPhone: string;
  deliveryAddress: string;
  deliveryCity: string;
  preferredPickupDate: string;
  specialInstructions: string | null;
  publicTrackingRequested: boolean;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    companyName: string | null;
  };
  package?: PackageDto | null;
}

export interface PackageDto {
  id: string;
  trackingCode: string;
  orderId: string;
  ownerId: string;
  status:
    | 'PICKUP_ASSIGNED'
    | 'PICKED_UP'
    | 'IN_TRANSIT'
    | 'AT_HUB'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'ON_HOLD'
    | 'EXCEPTION';
  publicTrackingEnabled: boolean;
  currentLocationName: string;
  currentCity: string;
  currentCountry: string;
  currentLat: number;
  currentLng: number;
  originCity: string;
  originLat: number;
  originLng: number;
  destinationCity: string;
  destinationLat: number;
  destinationLng: number;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    companyName: string | null;
  };
  order: ShipmentOrderDto;
  driverAssignment: DriverAssignmentDto | null;
  checkpoints: CheckpointDto[];
}
