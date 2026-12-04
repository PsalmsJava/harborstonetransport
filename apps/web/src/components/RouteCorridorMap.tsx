import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, MapPin, Navigation, Radio } from 'lucide-react';
import { PACKAGE_STATUS_META, type PackageStatus } from '@harborstone/shared';
import type { CheckpointDto, LocationHubDto } from '../types/domain';

interface RouteCorridorMapProps {
  originCity: string;
  originLat: number;
  originLng: number;
  currentLocationName: string;
  currentCity: string;
  currentCountry: string;
  currentLat: number;
  currentLng: number;
  destinationCity: string;
  destinationLat: number;
  destinationLng: number;
  status: string;
  checkpoints?: CheckpointDto[];
  hubs?: LocationHubDto[];
}

export function RouteCorridorMap({
  originCity,
  originLat,
  originLng,
  currentLocationName,
  currentCity,
  currentCountry,
  currentLat,
  currentLng,
  destinationCity,
  destinationLat,
  destinationLng,
  status,
  checkpoints = [],
  hubs = []
}: RouteCorridorMapProps) {
  const [hoveredHub, setHoveredHub] = useState<string | null>(null);

  const meta = PACKAGE_STATUS_META[status as PackageStatus] ?? {
    label: status,
    progress: 50,
    description: ''
  };

  const projection = useMemo(() => {
    const allPoints = [
      { lat: originLat, lng: originLng },
      { lat: currentLat, lng: currentLng },
      { lat: destinationLat, lng: destinationLng },
      ...checkpoints.map((c) => ({ lat: c.latitude, lng: c.longitude }))
    ];

    const lats = allPoints.map((p) => p.lat);
    const lngs = allPoints.map((p) => p.lng);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latSpan = Math.max(maxLat - minLat, 6);
    const lngSpan = Math.max(maxLng - minLng, 10);

    const padLat = latSpan * 0.28;
    const padLng = lngSpan * 0.22;

    const project = (lat: number, lng: number) => {
      const xNorm = (lng - (minLng - padLng)) / (lngSpan + padLng * 2);
      const yNorm = 1 - (lat - (minLat - padLat)) / (latSpan + padLat * 2);
      return {
        x: Math.max(48, Math.min(752, xNorm * 800)),
        y: Math.max(44, Math.min(276, yNorm * 320))
      };
    };

    const origin = project(originLat, originLng);
    const current = project(currentLat, currentLng);
    const dest = project(destinationLat, destinationLng);

    const mid1X = (origin.x + current.x) / 2;
    const mid1Y = Math.min(origin.y, current.y) - 28;
    const activePath = `M ${origin.x} ${origin.y} Q ${mid1X} ${mid1Y} ${current.x} ${current.y}`;

    const mid2X = (current.x + dest.x) / 2;
    const mid2Y = Math.min(current.y, dest.y) - 24;
    const remainingPath = `M ${current.x} ${current.y} Q ${mid2X} ${mid2Y} ${dest.x} ${dest.y}`;

    const visibleHubs = hubs
      .map((h) => ({ ...h, pt: project(h.latitude, h.longitude) }))
      .filter((h) => h.pt.x > 30 && h.pt.x < 770 && h.pt.y > 25 && h.pt.y < 295);

    const checkpointPts = checkpoints.map((cp) => ({
      ...cp,
      pt: project(cp.latitude, cp.longitude)
    }));

    return { origin, current, dest, activePath, remainingPath, visibleHubs, checkpointPts };
  }, [originLat, originLng, currentLat, currentLng, destinationLat, destinationLng, checkpoints, hubs]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-harbor-950 text-white shadow-harbor-card">
      {/* Top Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-harbor-900/90 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <Navigation className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active HarborStone Corridor
            </div>
            <div className="text-sm font-semibold text-white">
              {originCity} <span className="text-sky-400">→</span> {destinationCity}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] text-slate-400">Current Checkpoint</div>
            <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-sky-300">
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
              {currentCity}, {currentCountry}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Route Progress</div>
            <div className="font-mono text-sm font-bold text-emerald-400">{meta.progress}%</div>
          </div>
        </div>
      </div>

      {/* SVG Maritime Geo-Corridor Canvas */}
      <div className="relative">
        <svg viewBox="0 0 800 320" className="h-64 w-full select-none sm:h-72">
          <defs>
            <linearGradient id="hstRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <radialGradient id="hstRadarGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(56,189,248,0.22)" />
              <stop offset="100%" stopColor="rgba(56,189,248,0)" />
            </radialGradient>
            <pattern id="hstGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="rgba(148,163,184,0.09)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width="800" height="320" fill="#050B16" />
          <rect width="800" height="320" fill="url(#hstGrid)" />

          {/* Ambient glow around current position */}
          <circle cx={projection.current.x} cy={projection.current.y} r="95" fill="url(#hstRadarGlow)" />

          {/* Subtle Network Hubs */}
          {projection.visibleHubs.map((hub) => (
            <g
              key={hub.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredHub(`${hub.code} · ${hub.name}`)}
              onMouseLeave={() => setHoveredHub(null)}
            >
              <rect
                x={hub.pt.x - 4}
                y={hub.pt.y - 4}
                width="8"
                height="8"
                transform={`rotate(45 ${hub.pt.x} ${hub.pt.y})`}
                fill="#1E293B"
                stroke="#475569"
                strokeWidth="1.2"
              />
            </g>
          ))}

          {/* Remaining route arc */}
          {status !== 'DELIVERED' && (
            <path
              d={projection.remainingPath}
              fill="none"
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
          )}

          {/* Completed route arc with Framer Motion draw */}
          <motion.path
            key={`${originLat}-${currentLat}-${destinationLat}`}
            d={projection.activePath}
            pathLength={1}
            fill="none"
            stroke="url(#hstRouteGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />

          {/* Historical Checkpoint dots */}
          {projection.checkpointPts.map((cp) => (
            <circle
              key={cp.id}
              cx={cp.pt.x}
              cy={cp.pt.y}
              r="3.5"
              fill="#38BDF8"
              opacity="0.6"
            />
          ))}

          {/* Origin Marker */}
          <g>
            <circle cx={projection.origin.x} cy={projection.origin.y} r="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
            <text
              x={projection.origin.x}
              y={projection.origin.y - 14}
              textAnchor="middle"
              className="fill-slate-300 text-[11px] font-semibold"
            >
              Origin: {originCity}
            </text>
          </g>

          {/* Destination Marker */}
          <g>
            <circle
              cx={projection.dest.x}
              cy={projection.dest.y}
              r="7"
              fill="#0F172A"
              stroke={status === 'DELIVERED' ? '#10B981' : '#94A3B8'}
              strokeWidth="2.5"
            />
            <text
              x={projection.dest.x}
              y={projection.dest.y + 22}
              textAnchor="middle"
              className="fill-slate-300 text-[11px] font-semibold"
            >
              Dest: {destinationCity}
            </text>
          </g>

          {/* Current Location Animated Pulsing Beacon */}
          <g>
            <motion.circle
              cx={projection.current.x}
              cy={projection.current.y}
              r="18"
              fill="none"
              stroke={status === 'DELIVERED' ? '#10B981' : '#38BDF8'}
              strokeWidth="2"
              initial={{ scale: 0.6, opacity: 0.9 }}
              animate={{ scale: [0.7, 1.5, 0.7], opacity: [0.85, 0.1, 0.85] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: `${projection.current.x}px ${projection.current.y}px` }}
            />
            <circle
              cx={projection.current.x}
              cy={projection.current.y}
              r="8"
              fill={status === 'DELIVERED' ? '#10B981' : '#38BDF8'}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <rect
              x={Math.max(16, Math.min(610, projection.current.x - 84))}
              y={Math.max(8, projection.current.y - 36)}
              width="168"
              height="22"
              rx="6"
              fill="#0F172A"
              stroke="#38BDF8"
              strokeOpacity="0.55"
            />
            <text
              x={Math.max(100, Math.min(694, projection.current.x))}
              y={Math.max(23, projection.current.y - 21)}
              textAnchor="middle"
              className="fill-sky-200 text-[10.5px] font-semibold"
            >
              {currentCity} · {meta.label}
            </text>
          </g>
        </svg>

        {hoveredHub && (
          <div className="pointer-events-none absolute left-4 top-3 rounded-lg border border-slate-700 bg-slate-900/95 px-2.5 py-1 text-xs font-medium text-sky-200 shadow-lg">
            {hoveredHub}
          </div>
        )}
      </div>

      {/* Bottom Location Details + Progress Bar */}
      <div className="border-t border-slate-800/80 bg-harbor-900/70 px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-semibold text-white">{currentLocationName}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
            <Compass className="h-3.5 w-3.5 text-sky-400" />
            {currentLat.toFixed(3)}°, {currentLng.toFixed(3)}°
          </div>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400"
            initial={{ width: 0 }}
            animate={{ width: `${meta.progress}%` }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </div>
      </div>
    </div>
  );
}
