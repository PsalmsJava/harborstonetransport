import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  FileText,
  Globe2,
  Lock,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Plane,
  Radio,
  Search,
  ShieldCheck,
  Ship,
  Truck
} from 'lucide-react';
import { usePublicConfig } from '../context/PublicConfigContext';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { HarborGlobe3D } from '../components/HarborGlobe3D';
import { AnimatedCounter, TiltCard3D } from '../components/MotionPrimitives';

export function HomePage() {
  const { settings, hubs, policies } = usePublicConfig();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trackingQuery, setTrackingQuery] = useState('');

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackingQuery.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const tickerItems =
    hubs.length > 0
      ? hubs.map((h) => `${h.code} · ${h.city.toUpperCase()} (${h.hubType.replace(/_/g, ' ')})`)
      : [
          'HST-HUB-NYC · PORT NEWARK TERMINAL',
          'HST-HUB-SAV · SAVANNAH COASTAL HUB',
          'HST-HUB-MIA · MIAMI CUSTOMS GATEWAY',
          'HST-HUB-HOU · HOUSTON GULF DEPOT'
        ];

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      <Navbar />

      {/* 1. MULTIMODAL AIR · SEA · GROUND HERO */}
      <section className="relative overflow-hidden bg-harbor-950 text-white">
        <div className="harbor-grid-bg absolute inset-0" />
        <div className="pointer-events-none absolute -left-32 top-16 h-[420px] w-[420px] rounded-full bg-sky-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-[380px] w-[380px] rounded-full bg-amber-500/15 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-12 lg:pb-20 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-300">
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
              Air · Ocean · Ground Dispatch — harborstonetransport.com
            </div>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
              {settings?.heroHeadline || 'Every Mile Verified by HarborStone Dispatch.'}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {settings?.heroSubheadline ||
                'Schedule vetted pickup couriers, verify incoming drivers before handoff, and monitor real-time dispatch checkpoints across our coastal and overland network.'}
            </p>

            {/* Quick Tracking Scanner */}
            <form
              onSubmit={handleTrackSubmit}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-slate-700/80 bg-harbor-900/90 p-2 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="h-5 w-5 shrink-0 text-amber-400" />
                <input
                  type="text"
                  value={trackingQuery}
                  onChange={(e) => setTrackingQuery(e.target.value)}
                  placeholder="Enter recipient Tracking ID (HST-TRK-XXXX-XXXX-XX)"
                  className="w-full bg-transparent py-2.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-6 py-3 text-sm font-extrabold text-harbor-950 shadow-lg transition hover:brightness-105"
              >
                Track Package
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Private shipments require account sign-in
              </span>
              <span className="font-mono text-slate-500">Format: HST-TRK-XXXX-XXXX-XX</span>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={user ? (user.role === 'ADMIN' ? '/admin' : '/dashboard/orders/new') : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-harbor-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-stone-100"
              >
                <PackageCheck className="h-4 w-4 text-harbor-800" />
                {user ? 'Schedule Pickup Order' : 'Create Client Account'}
              </Link>
              <Link
                to={user ? (user.role === 'ADMIN' ? '/admin' : '/dashboard') : '/login'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-harbor-900/90 px-5 py-3 text-sm font-bold text-white transition hover:border-sky-500/60 hover:bg-harbor-800"
              >
                {user ? 'Enter Portal' : 'Sign In'}
                <ArrowUpRight className="h-4 w-4 text-sky-400" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-6">
              <div>
                <div className="font-mono text-2xl font-extrabold text-white">
                  <AnimatedCounter value={hubs.length || 6} />
                </div>
                <div className="mt-0.5 text-xs text-slate-400">Active Coastal & Air Hubs</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-extrabold text-emerald-400">
                  <AnimatedCounter value={99} suffix=".8%" />
                </div>
                <div className="mt-0.5 text-xs text-slate-400">Verified Custody SLA</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-extrabold text-amber-400">24/7</div>
                <div className="mt-0.5 text-xs text-slate-400">Admin Dispatch Control</div>
              </div>
            </div>
          </motion.div>

          {/* Right Multimodal Logistics Visual Stack */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="relative lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-harbor-900 shadow-[0_30px_90px_-15px_rgba(245,158,11,0.22)]">
              <img
                src="/images/hero-multimodal.jpg"
                alt="HarborStone Multimodal Air Freight, Ocean Container Vessel, and Road Transport Hub"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-harbor-950/90 via-harbor-950/15 to-transparent" />

              {/* Top Multimodal Corridor Badges */}
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-950/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <Plane className="h-3.5 w-3.5 text-amber-400" /> Air
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-950/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <Ship className="h-3.5 w-3.5 text-sky-400" /> Ocean
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-950/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  <Truck className="h-3.5 w-3.5 text-emerald-400" /> Overland
                </span>
              </div>

              {/* Bottom Verification Strip */}
              <div className="relative border-t border-slate-800/90 bg-harbor-950/95 p-4 backdrop-blur-xl sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                      <BadgeCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-mono text-[11px] font-bold text-amber-300">
                        HST-ORD → HST-DRV → HST-TRK
                      </div>
                      <div className="text-xs font-semibold text-white">
                        Dispatch-verified driver details & live checkpoint tracking
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                    Live Network
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Continuous Corridor Telemetry Ticker */}
        <div className="overflow-hidden border-t border-slate-800/80 bg-harbor-900/60 py-2.5">
          <div className="flex w-[200%] animate-marquee whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="mx-6 inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-sky-300/85"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE 3D NETWORK GLOBE + DEDICATED FLEET */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="text-xs font-extrabold uppercase tracking-widest text-sky-700">
              Interactive 3D Dispatch Infrastructure
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-harbor-950 sm:text-4xl">
              Human-Verified Drivers Meet Real-Time 3D Telemetry.
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 lg:col-span-5">
            Drivers report checkpoint progress directly to HarborStone Dispatch Control. Every approval issues a verified driver identity card and streams live coordinates to package owners.
          </p>
        </div>

        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <HarborGlobe3D hubs={hubs} className="h-full" />
          </div>

          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-[#181A20] p-6 text-white shadow-2xl lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300">
                  Dedicated Fleet & Pallet Linehaul
                </span>
                <span className="font-mono text-[11px] text-slate-400">HST-ORD → HST-TRK</span>
              </div>

              <div className="relative mt-4 flex items-center justify-center overflow-hidden rounded-2xl bg-[#1E2026]">
                <motion.img
                  src="/images/freight-truck.webp"
                  alt="HarborStone Palletized Freight Truck"
                  whileHover={{ scale: 1.04 }}
                  transition={{ duration: 0.4 }}
                  className="h-60 w-full object-contain p-2"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-800 pt-4">
              {[
                {
                  code: 'HST-ORD',
                  title: 'Owner Submits Pickup Order',
                  text: 'Choose private tracking or toggle shareable recipient Tracking IDs.'
                },
                {
                  code: 'HST-DRV',
                  title: 'Admin Approves & Uploads Driver Card',
                  text: 'Driver photo, vehicle make/model, license plate & arrival window.'
                },
                {
                  code: 'HST-TRK',
                  title: 'Live Admin Checkpoint Streaming',
                  text: 'Drivers radio dispatch; owners watch route beacons update live.'
                }
              ].map((step) => (
                <div
                  key={step.code}
                  className="flex items-start gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-3"
                >
                  <span className="rounded-lg bg-sky-500/15 px-2 py-1 font-mono text-[10px] font-bold text-sky-300">
                    {step.code}
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-white">{step.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{step.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. MULTIMODAL PORT, AIR & OVERLAND OPERATIONS GALLERY */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-sky-700">
              Field & Terminal Operations
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-harbor-950">
              From Harbor Berths to Final-Mile Delivery
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Coordinated across sea, air, and overland dispatch
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:col-span-5"
          >
            <img
              src="/images/harbor.avif"
              alt="HarborStone maritime freight operations"
              className="h-72 w-full object-cover transition duration-500 group-hover:scale-105 md:h-80"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-harbor-950/90 via-harbor-950/40 to-transparent p-5 text-white">
              <div className="font-mono text-[11px] font-bold text-sky-300">CORRIDOR DISPATCH</div>
              <div className="text-base font-extrabold">Coastal & Port Terminal Network</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 }}
            className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:col-span-3"
          >
            <img
              src="/images/harbor1.avif"
              alt="HarborStone courier pickup logistics"
              className="h-72 w-full object-cover transition duration-500 group-hover:scale-105 md:h-80"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-harbor-950/90 via-harbor-950/40 to-transparent p-5 text-white">
              <div className="font-mono text-[11px] font-bold text-emerald-300">CUSTODY</div>
              <div className="text-base font-extrabold">Verified Pickup Windows</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.16 }}
            className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:col-span-4"
          >
            <img
              src="/images/harbor2.avif"
              alt="HarborStone parcel sorting and hub operations"
              className="h-72 w-full object-cover transition duration-500 group-hover:scale-105 md:h-80"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-harbor-950/90 via-harbor-950/40 to-transparent p-5 text-white">
              <div className="font-mono text-[11px] font-bold text-amber-300">TELEMETRY</div>
              <div className="text-base font-extrabold">Real-Time Hub Checkpoints</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. DYNAMIC SERVICE TIERS (3D TILT CARDS) */}
      <section className="border-y border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-sky-700">
                Admin-Configured Service Catalog
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-harbor-950">
                Engineered Corridors for Every Cargo Class
              </h2>
            </div>
            <Link
              to="/policies"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-stone-50 px-4 py-2 text-xs font-bold text-harbor-900 hover:bg-stone-100"
            >
              Read Custody & Claims Policies
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(settings?.serviceTiers || []).map((tier, idx) => (
              <TiltCard3D key={tier.tier}>
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.07 }}
                  className="group flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-stone-50 p-6 shadow-sm transition hover:border-sky-400 hover:shadow-harbor-card"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-harbor-950 text-sky-300 shadow-sm transition group-hover:scale-105">
                        <Truck className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                        {tier.tier.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-extrabold text-harbor-950">{tier.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{tier.subtitle}</p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs">
                    <span className="font-semibold text-slate-500">{tier.transitWindow}</span>
                    <span className="rounded-lg bg-harbor-950 px-2.5 py-1 font-mono font-bold text-sky-300">
                      {tier.baseRateLabel}
                    </span>
                  </div>
                </motion.div>
              </TiltCard3D>
            ))}
          </div>
        </div>
      </section>

      {/* 5. COURIER VERIFICATION & OWASP SECURITY SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-slate-800 bg-harbor-950 p-8 text-white shadow-2xl lg:grid-cols-12 lg:p-12">
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-800 bg-gradient-to-b from-harbor-900 to-harbor-950 p-6 lg:col-span-5">
            <motion.img
              src="/images/courier-character.webp"
              alt="HarborStone Courier Verification Character"
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="h-72 w-auto object-contain drop-shadow-[0_24px_35px_rgba(0,0,0,0.65)]"
            />
            <div className="mt-4 w-full rounded-2xl border border-slate-700/80 bg-harbor-950/90 p-3.5 text-center text-xs">
              <div className="font-mono font-bold text-amber-300">DRIVER HANDOFF VERIFICATION</div>
              <div className="mt-1 text-slate-300">
                Inspect assigned driver identity, vehicle & plate before releasing cargo
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              OWASP Top 10 Hardened Platform
            </div>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Private Shipments Stay Locked. Share Only When You Choose.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              HarborStone generates cryptographic <span className="font-mono text-sky-300">HST-TRK</span> IDs and defaults every shipment to authenticated owner-only access. When you want a recipient to follow delivery progress without creating an account, enable Public Recipient Tracking for that shipment in one click.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: 'Cryptographic Branded IDs',
                  desc: 'Non-sequential HST-ORD, HST-TRK & HST-DRV identifiers prevent enumeration.'
                },
                {
                  title: 'HttpOnly + CSRF + scrypt',
                  desc: 'Server-side PostgreSQL sessions, optional TOTP 2FA, and strict RBAC isolation.'
                },
                {
                  title: 'Verified Photo Uploads',
                  desc: 'Magic-byte inspection enforces real JPEG/PNG/WebP driver identity photos.'
                },
                {
                  title: 'Immutable Audit Trail',
                  desc: 'Every approval, location checkpoint, policy edit, and sign-in is permanently logged.'
                }
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
                >
                  <div className="text-sm font-bold text-white">{item.title}</div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="border-t border-slate-800 bg-harbor-950 py-16 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-black p-3 pr-5">
              <img
                src="/images/harborstone-logo.jpg"
                alt="HarborStone Delivery Official Logo"
                className="h-16 w-16 rounded-xl object-contain"
              />
              <div>
                <div className="text-base font-extrabold text-white">
                  {settings?.companyName || 'HarborStone Transport'}
                </div>
                <div className="text-xs text-slate-400">
                  {settings?.tagline || 'Precision Maritime & Overland Freight Dispatch'}
                </div>
              </div>
            </div>
            <div className="mt-5 space-y-2.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-sky-400" />
                {settings?.hqAddress || '240 Harbor Berth Way, Suite 400, Newark, NJ 07114'}
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-sky-400" />
                {settings?.supportPhone || '+1 (800) 555-4780'}
              </div>
              <a
                href={`mailto:${settings?.supportEmail || 'support@harborstonetransport.com'}`}
                className="flex items-center gap-2 text-sky-300 hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0 text-sky-400" />
                {settings?.supportEmail || 'support@harborstonetransport.com'}
              </a>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-sky-400" />
                {settings?.dispatchHours || 'Mon–Sat · 06:00 – 22:00 EST'}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Governance & Transport Policies
            </h4>
            <ul className="mt-4 space-y-2.5">
              {policies.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/policies/${p.slug}`}
                    className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-sky-300"
                  >
                    <FileText className="h-3.5 w-3.5 text-sky-400" />
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Portals & Tracking
            </h4>
            <div className="mt-4 space-y-2.5 text-sm">
              <Link to="/track" className="block hover:text-sky-300">
                Public Recipient Tracking
              </Link>
              <Link to="/login" className="block hover:text-sky-300">
                Sign In
              </Link>
              <Link to="/register" className="block hover:text-sky-300">
                Create Account
              </Link>
              <div className="pt-2 text-xs text-slate-500">
                <Globe2 className="mr-1.5 inline h-3.5 w-3.5 text-sky-400" />
                harborstonetransport.com
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
