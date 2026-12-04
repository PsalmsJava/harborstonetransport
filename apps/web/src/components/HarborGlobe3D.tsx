import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Globe, Radio } from 'lucide-react';
import type { LocationHubDto } from '../types/domain';

interface HarborGlobe3DProps {
  hubs: LocationHubDto[];
  className?: string;
}

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export function HarborGlobe3D({ hubs, className = '' }: HarborGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [activeHub, setActiveHub] = useState<LocationHubDto | null>(hubs[0] || null);

  useEffect(() => {
    if (!activeHub && hubs[0]) setActiveHub(hubs[0]);
  }, [hubs, activeHub]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 4.35);

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0x93c5fd, 0.85);
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
    keyLight.position.set(4, 3, 5);
    const rimLight = new THREE.DirectionalLight(0x10b981, 1.2);
    rimLight.position.set(-4, -2, -3);
    scene.add(ambient, keyLight, rimLight);

    const globeGroup = new THREE.Group();
    // Tilt initial view toward North Atlantic / Americas
    globeGroup.rotation.y = 0.35;
    globeGroup.rotation.x = 0.28;
    scene.add(globeGroup);

    const RADIUS = 1.45;

    // Deep Harbor Core Sphere
    const coreGeo = new THREE.SphereGeometry(RADIUS, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x071329,
      roughness: 0.72,
      metalness: 0.25
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Precision Wireframe Meridian Mesh
    const wireGeo = new THREE.SphereGeometry(RADIUS + 0.008, 28, 20);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1e40af,
      wireframe: true,
      transparent: true,
      opacity: 0.24
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // Atmospheric Rim Halo
    const haloGeo = new THREE.SphereGeometry(RADIUS + 0.14, 40, 40);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.07,
      side: THREE.BackSide
    });
    globeGroup.add(new THREE.Mesh(haloGeo, haloMat));

    // Surface Dotted Matrix (procedural geodesic points)
    const dotPositions: number[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 650; i += 1) {
      const y = 1 - (i / 649) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      dotPositions.push(
        Math.cos(theta) * r * (RADIUS + 0.012),
        y * (RADIUS + 0.012),
        Math.sin(theta) * r * (RADIUS + 0.012)
      );
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    const dotMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.022,
      transparent: true,
      opacity: 0.42
    });
    globeGroup.add(new THREE.Points(dotGeo, dotMat));

    // Plot HarborStone Hubs & Animated Corridor Arcs
    const hubPoints = (hubs.length > 0
      ? hubs
      : [
          { latitude: 40.684, longitude: -74.151 },
          { latitude: 32.0809, longitude: -81.0912 },
          { latitude: 25.7617, longitude: -80.1918 },
          { latitude: 29.7604, longitude: -95.3698 },
          { latitude: 41.8781, longitude: -87.6298 },
          { latitude: 33.7701, longitude: -118.1937 }
        ]
    ).map((h) => latLngToVec3(h.latitude, h.longitude, RADIUS + 0.025));

    const beaconGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const ringGeo = new THREE.RingGeometry(0.048, 0.068, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });

    hubPoints.forEach((pt) => {
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.copy(pt);
      globeGroup.add(beacon);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pt.clone().multiplyScalar(1.004));
      ring.lookAt(pt.clone().multiplyScalar(2));
      globeGroup.add(ring);
    });

    const animatedPackets: Array<{
      curve: THREE.QuadraticBezierCurve3;
      mesh: THREE.Mesh;
      offset: number;
      speed: number;
    }> = [];

    const packetGeo = new THREE.SphereGeometry(0.028, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    for (let i = 0; i < hubPoints.length; i += 1) {
      const a = hubPoints[i];
      const b = hubPoints[(i + 1) % hubPoints.length];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const lift = 1.28 + a.distanceTo(b) * 0.22;
      mid.normalize().multiplyScalar(RADIUS * lift);

      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const arcPoints = curve.getPoints(44);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
      const arcMat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0x10b981,
        transparent: true,
        opacity: 0.55
      });
      globeGroup.add(new THREE.Line(arcGeo, arcMat));

      const packet = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(packet);
      animatedPackets.push({
        curve,
        mesh: packet,
        offset: i * 0.19,
        speed: 0.22 + (i % 3) * 0.06
      });
    }

    // Orbital Outer Telemetry Ring
    const orbitGeo = new THREE.TorusGeometry(RADIUS + 0.36, 0.004, 8, 120);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = 0.2;
    scene.add(orbitRing);

    // Interactive Drag-to-Orbit
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0.0025;
    let velY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      velX = dx * 0.006;
      velY = dy * 0.006;
      globeGroup.rotation.y += velX;
      globeGroup.rotation.x = Math.max(-0.85, Math.min(0.85, globeGroup.rotation.x + velY));
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!isDragging) {
        globeGroup.rotation.y += 0.0022 + velX * 0.92;
        velX *= 0.94;
        velY *= 0.94;
      }

      orbitRing.rotation.z = t * 0.12;

      for (const p of animatedPackets) {
        const u = (t * p.speed + p.offset) % 1;
        const pos = p.curve.getPointAt(u);
        p.mesh.position.copy(pos);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [hubs]);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-slate-800/90 bg-harbor-950 shadow-2xl ${className}`}
    >
      {/* Top HUD */}
      <div className="pointer-events-none absolute left-5 right-5 top-4 z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-harbor-900/80 px-3 py-1 text-[11px] font-bold text-sky-300 backdrop-blur-md">
          <Radio className="h-3 w-3 animate-pulse text-emerald-400" />
          Interactive 3D Corridor Network
        </div>
        <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-md sm:inline-flex">
          <Compass className="h-3.5 w-3.5 text-sky-400" />
          Drag to Orbit
        </div>
      </div>

      {webglReady ? (
        <div ref={containerRef} className="h-[390px] w-full cursor-grab active:cursor-grabbing sm:h-[430px]" />
      ) : (
        <div className="flex h-[390px] flex-col items-center justify-center bg-harbor-950 text-sky-300">
          <Globe className="h-16 w-16 animate-spin opacity-60" style={{ animationDuration: '18s' }} />
          <p className="mt-3 text-xs text-slate-400">HarborStone 3D Corridor Mesh</p>
        </div>
      )}

      {/* Bottom Hub Switcher Strip */}
      {hubs.length > 0 && (
        <div className="border-t border-slate-800/80 bg-harbor-900/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {hubs.slice(0, 6).map((h) => {
              const selected = activeHub?.id === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setActiveHub(h)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-left text-[11px] transition ${
                    selected
                      ? 'border-sky-400/60 bg-sky-500/15 text-white'
                      : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="font-mono font-bold text-sky-300">{h.code}</span> · {h.city}
                </button>
              );
            })}
          </div>
          {activeHub && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-semibold text-white">{activeHub.name}</span>
              <span className="font-mono text-[11px] text-emerald-400">
                {activeHub.latitude.toFixed(3)}°, {activeHub.longitude.toFixed(3)}°
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
