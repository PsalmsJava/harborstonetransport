import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ShieldCheck } from 'lucide-react';

/**
 * Interactive Three.js 3D HarborStone Courier Character & Cargo Pod.
 * Tracks user pointer movement in real time with studio PBR lighting and animated orbital rings.
 */
export function CourierCharacter3D({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 300;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 0.45, 5.2);

    // Three-point Studio Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(3, 5, 4);
    const fill = new THREE.DirectionalLight(0x38bdf8, 1.3);
    fill.position.set(-4, 2, 3);
    const rim = new THREE.DirectionalLight(0x10b981, 1.1);
    rim.position.set(0, -3, -4);
    scene.add(ambient, key, fill, rim);

    const character = new THREE.Group();
    scene.add(character);

    const navyMetal = new THREE.MeshStandardMaterial({
      color: 0x0f2040,
      roughness: 0.28,
      metalness: 0.65
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.8
    });
    const visorGlass = new THREE.MeshStandardMaterial({
      color: 0x050b16,
      roughness: 0.1,
      metalness: 0.9
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const emeraldGlow = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const parcelMat = new THREE.MeshStandardMaterial({
      color: 0xd9a066,
      roughness: 0.65,
      metalness: 0.1
    });

    // Head Group (tracks cursor)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.82, 0);
    character.add(headGroup);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.86, 0.92), titaniumMat);
    headGroup.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.52, 0.12), visorGlass);
    visor.position.set(0, 0.02, 0.45);
    headGroup.add(visor);

    // Expressive Glowing Courier Eyes
    const eyeGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const leftEye = new THREE.Mesh(eyeGeo, cyanGlow);
    leftEye.position.set(-0.22, 0.05, 0.51);
    const rightEye = new THREE.Mesh(eyeGeo, cyanGlow);
    rightEye.position.set(0.22, 0.05, 0.51);
    headGroup.add(leftEye, rightEye);

    // Antenna Beacon
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), titaniumMat);
    stem.position.set(0.36, 0.56, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), emeraldGlow);
    tip.position.set(0.36, 0.75, 0);
    headGroup.add(stem, tip);

    // Torso Chassis
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.96, 24), navyMetal);
    torso.position.set(0, -0.14, 0);
    character.add(torso);

    const chestBadge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.1), cyanGlow);
    chestBadge.position.set(0, 0.06, 0.49);
    character.add(chestBadge);

    // Floating Arms + Sealed HarborStone Parcel Box
    const parcelGroup = new THREE.Group();
    parcelGroup.position.set(0, -0.35, 0.92);
    character.add(parcelGroup);

    const parcelBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.62), parcelMat);
    parcelGroup.add(parcelBox);

    const securityStrap = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.1, 0.65), navyMetal);
    parcelGroup.add(securityStrap);

    const armGeo = new THREE.CapsuleGeometry(0.11, 0.44, 8, 16);
    const leftArm = new THREE.Mesh(armGeo, titaniumMat);
    leftArm.position.set(-0.62, -0.22, 0.44);
    leftArm.rotation.x = -Math.PI / 3;
    leftArm.rotation.z = -0.25;
    const rightArm = new THREE.Mesh(armGeo, titaniumMat);
    rightArm.position.set(0.62, -0.22, 0.44);
    rightArm.rotation.x = -Math.PI / 3;
    rightArm.rotation.z = 0.25;
    character.add(leftArm, rightArm);

    // Rotating Telemetry Halo Ring
    const ringGeo = new THREE.TorusGeometry(1.42, 0.022, 12, 80);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45
    });
    const telemetryRing = new THREE.Mesh(ringGeo, ringMat);
    telemetryRing.rotation.x = Math.PI / 2.25;
    telemetryRing.position.set(0, -0.9, 0);
    character.add(telemetryRing);

    let targetX = 0;
    let targetY = 0;

    const handleMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
    };

    window.addEventListener('pointermove', handleMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 300;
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

      // Hover & gentle breathing motion
      character.position.y = Math.sin(t * 2.1) * 0.1;
      character.rotation.y += (targetX * 0.38 - character.rotation.y) * 0.06;
      headGroup.rotation.y += (targetX * 0.42 - headGroup.rotation.y) * 0.08;
      headGroup.rotation.x += (targetY * 0.22 - headGroup.rotation.x) * 0.08;

      // Occasional friendly eye blink
      const blinkWave = Math.sin(t * 1.35);
      const eyeScaleY = blinkWave > 0.985 ? 0.15 : 1;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      telemetryRing.rotation.z = t * 0.8;
      parcelGroup.position.y = -0.35 + Math.sin(t * 2.6 + 0.5) * 0.04;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      {webglReady ? (
        <div ref={containerRef} className="h-72 w-full" />
      ) : (
        <div className="flex h-72 flex-col items-center justify-center rounded-2xl bg-harbor-900/50 text-sky-300">
          <ShieldCheck className="h-14 w-14" />
          <span className="mt-2 text-xs font-bold">HarborStone 3D Dispatch</span>
        </div>
      )}
    </div>
  );
}
