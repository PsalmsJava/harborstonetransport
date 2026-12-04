import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Lock, Radio, Search, ShieldCheck, Truck } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { usePublicConfig } from '../context/PublicConfigContext';
import { Navbar } from '../components/Navbar';
import { BrandCodeChip } from '../components/BrandCodeChip';
import { PackageStatusBadge } from '../components/StatusBadge';
import { RouteCorridorMap } from '../components/RouteCorridorMap';
import { CheckpointTimeline } from '../components/CheckpointTimeline';
import { SkeletonCard } from '../components/MotionPrimitives';
import type { CheckpointDto } from '../types/domain';

interface PublicShipmentView {
  trackingCode: string;
  orderNumber: string;
  packageTitle: string;
  category: string;
  serviceTier: string;
  status: string;
  publicTrackingEnabled: boolean;
  originCity: string;
  originLat: number;
  originLng: number;
  destinationCity: string;
  destinationLat: number;
  destinationLng: number;
  currentLocationName: string;
  currentCity: string;
  currentCountry: string;
  currentLat: number;
  currentLng: number;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  updatedAt: string;
  driverPreview: {
    driverCode: string;
    driverFirstName: string;
    vehicleMakeModel: string;
    vehicleColor: string;
    pickupWindowStart: string;
    pickupWindowEnd: string;
  } | null;
  checkpoints: CheckpointDto[];
}

export function PublicTrackPage() {
  const { trackingCode: paramCode } = useParams();
  const navigate = useNavigate();
  const { hubs } = usePublicConfig();

  const [inputCode, setInputCode] = useState(paramCode || '');
  const [shipment, setShipment] = useState<PublicShipmentView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const loadShipment = useCallback(async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ shipment: PublicShipmentView }>(
        `/api/track/${encodeURIComponent(normalized)}`
      );
      setShipment(res.shipment);
    } catch (err) {
      setShipment(null);
      setError(err instanceof ApiError ? err.message : 'Unable to verify tracking ID');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCode) {
      setInputCode(paramCode.toUpperCase());
      void loadShipment(paramCode);
    } else {
      setShipment(null);
      setError(null);
    }
  }, [paramCode, loadShipment]);

  useEffect(() => {
    if (!shipment?.trackingCode) {
      setLiveConnected(false);
      return;
    }

    const es = new EventSource(
      `/api/stream/public/${encodeURIComponent(shipment.trackingCode)}`
    );
    es.addEventListener('connected', () => setLiveConnected(true));
    es.addEventListener('PACKAGE_UPDATED', () => void loadShipment(shipment.trackingCode));
    es.addEventListener('PUBLIC_VISIBILITY_CHANGED', () => void loadShipment(shipment.trackingCode));
    es.onerror = () => setLiveConnected(false);

    return () => {
      es.close();
      setLiveConnected(false);
    };
  }, [shipment?.trackingCode, loadShipment]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <div className="bg-harbor-950 py-12 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                HarborStone Public Recipient Tracking
              </div>
              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Track a Shared Shipment
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                Shipments enabled for <strong>Public Recipient Tracking</strong> appear here without requiring login. Private shipments remain protected behind owner sign-in.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-harbor-900 px-4 py-2.5 text-xs font-bold text-white hover:border-sky-500"
            >
              <Lock className="h-3.5 w-3.5 text-sky-400" />
              Package Owner Sign In
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="HST-TRK-XXXX-XXXX-XX"
                className="w-full rounded-xl border border-slate-700 bg-harbor-900 py-3.5 pl-10 pr-4 font-mono text-sm uppercase text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-sky-400 px-7 py-3.5 text-sm font-extrabold text-harbor-950 transition hover:bg-sky-300 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Locate Package'}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="font-mono">Expected format: HST-TRK-XXXX-XXXX-XX</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {loading && (
          <div className="space-y-4">
            <SkeletonCard className="h-36" />
            <SkeletonCard className="h-72" />
          </div>
        )}

        {error && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="text-sm font-extrabold">Protected or Unavailable Tracking ID</div>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">{error}</p>
              </div>
            </div>
            <Link
              to="/login"
              className="shrink-0 rounded-xl bg-harbor-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-harbor-800"
            >
              Sign In to View Private Shipments
            </Link>
          </motion.div>
        )}

        {shipment && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-harbor-card">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BrandCodeChip code={shipment.trackingCode} label="Tracking" />
                    <BrandCodeChip code={shipment.orderNumber} label="Order" />
                  </div>
                  <h2 className="mt-3 text-xl font-extrabold text-harbor-950">
                    {shipment.packageTitle}
                  </h2>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <PackageStatusBadge status={shipment.status} />
                  {liveConnected && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                      <Radio className="h-3 w-3 animate-pulse" />
                      Live Dispatch Stream Active
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-stone-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Origin → Destination</div>
                  <div className="mt-1 text-sm font-extrabold text-harbor-950">
                    {shipment.originCity} → {shipment.destinationCity}
                  </div>
                </div>
                <div className="rounded-2xl bg-stone-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Estimated Delivery</div>
                  <div className="mt-1 text-sm font-extrabold text-harbor-950">
                    {shipment.deliveredAt
                      ? `Delivered ${new Date(shipment.deliveredAt).toLocaleDateString()}`
                      : shipment.estimatedDeliveryAt
                        ? new Date(shipment.estimatedDeliveryAt).toLocaleDateString()
                        : 'Confirmed by Dispatch'}
                  </div>
                </div>
                <div className="rounded-2xl bg-stone-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Courier Verification</div>
                  {shipment.driverPreview ? (
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-harbor-950">
                      <Truck className="h-4 w-4 text-sky-600" />
                      <span>
                        {shipment.driverPreview.driverFirstName} ({shipment.driverPreview.driverCode})
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1 text-sm text-slate-500">Assigned</div>
                  )}
                </div>
              </div>
            </div>

            <RouteCorridorMap
              originCity={shipment.originCity}
              originLat={shipment.originLat}
              originLng={shipment.originLng}
              currentLocationName={shipment.currentLocationName}
              currentCity={shipment.currentCity}
              currentCountry={shipment.currentCountry}
              currentLat={shipment.currentLat}
              currentLng={shipment.currentLng}
              destinationCity={shipment.destinationCity}
              destinationLat={shipment.destinationLat}
              destinationLng={shipment.destinationLng}
              status={shipment.status}
              checkpoints={shipment.checkpoints}
              hubs={hubs}
            />

            <div>
              <h3 className="mb-4 text-lg font-extrabold text-harbor-950">
                Dispatch Checkpoint History
              </h3>
              <CheckpointTimeline checkpoints={shipment.checkpoints} />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
