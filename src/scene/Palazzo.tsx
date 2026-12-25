import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, PerformanceMonitor, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Batch, paint } from './batch';
import { Christmas, GIFT } from './Christmas';
import { City, Neon, waterTank } from './City';
import { Effects } from './Effects';
import { STILL } from './motion';
import { brick, concrete, enhance, plainly } from './surfaces';
import { rememberView } from '../lib/view';
import { Warm } from './Warm';

export type Zone = 'album' | 'bistro' | 'universe' | 'gift' | 'movies';

// Night-only palette from the MALF identity: burgundy depth, dusty rose, warm ivory, candlelight.
const PALETTE = {
  skyTop: '#1E0812',
  horizon: '#5A2A44',
  haze: '#43233A',
  candle: '#FFB86C',
  rose: '#C5949E',
};

// Anchors are in building-local space (the group is offset by BASE_Y).
const BASE_Y = -0.55;
// Badge anchors, each centred on its point: the shopfronts on the sidewalk just under the windows, the
// rooftop on the front of the cornice, so no badge covers a sign, a window or the terrace.
const ANCHOR: Record<Zone, THREE.Vector3> = {
  album: new THREE.Vector3(-1.05, -0.27, 1.9),
  bistro: new THREE.Vector3(1.05, -0.27, 1.9),
  universe: new THREE.Vector3(0, 2.95, 1.38),
  gift: GIFT.clone().setY(GIFT.y + 0.88),
  movies: new THREE.Vector3(2.5, 0.98, 0),
};
export const ANCHOR_WORLD: Record<Zone, THREE.Vector3> = Object.fromEntries(
  (Object.keys(ANCHOR) as Zone[]).map((z) => [z, ANCHOR[z].clone().add(new THREE.Vector3(0, BASE_Y, 0))]),
) as Record<Zone, THREE.Vector3>;

// Camera poses for the cinematic fly-in: position and look-at point for each zone.
const ZONE_POSE: Record<Zone, { pos: THREE.Vector3; look: THREE.Vector3 }> = {
  album: { pos: new THREE.Vector3(-1.05, 0.2, 3.7), look: ANCHOR_WORLD.album.clone().setY(0.45) },
  bistro: { pos: new THREE.Vector3(1.05, 0.2, 3.7), look: ANCHOR_WORLD.bistro.clone().setY(0.45) },
  universe: { pos: new THREE.Vector3(0, 3.7, 5.2), look: new THREE.Vector3(0, 2.7, 0) },
  gift: { pos: new THREE.Vector3(1.5, 3.75, 2.7), look: new THREE.Vector3(0.62, 3.05, 0.3) },
  movies: { pos: new THREE.Vector3(4.7, 0.15, 0.5), look: new THREE.Vector3(2, 0.1, 0.45) },
};
// Home: the corner seen from across the crossing. It drifts slowly from side to side.
const HOME = { look: new THREE.Vector3(0.45, 1.35, 0), height: 4.6, azimuth: 0.6, drift: 0.13 };
const homeDistance = (aspect: number) => (aspect < 0.8 ? 24 : 15.5);
const START: [number, number, number] = [13.8, HOME.height + 1.35, 19.8];

const tmpV = new THREE.Vector3();
const UNIT = new THREE.Vector3(1, 1, 1);
const HOVER = new THREE.Vector3(1.04, 1.04, 1.04);

// Night sky: a vertical gradient dome in the palette, so the horizon matches the fog.
const SKY_VERTEX = 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FRAGMENT = `
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.0, 0.42, h)), 1.0);
  }`;

function NightSky() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: {
      uTop: { value: new THREE.Color(PALETTE.skyTop) },
      uHorizon: { value: new THREE.Color(PALETTE.horizon) },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }), []);
  return (
    <mesh renderOrder={-1} material={material}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  );
}

function Zone3D({ zone, position, onZone, children }: { zone: Zone; position: [number, number, number]; onZone: (z: Zone) => void; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const hover = useRef(false);
  useFrame((_, dt) => {
    if (ref.current) ref.current.scale.lerp(tmpV.copy(hover.current ? HOVER : UNIT), 1 - Math.exp(-dt * 13));
  });
  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => { stop(e); hover.current = true; document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { hover.current = false; document.body.style.cursor = ''; }}
      onClick={(e) => { stop(e); onZone(zone); }}
    >
      {children}
    </group>
  );
}

const sign = (text: string, ink: string, ground: string) => paint(512, 128, (ctx) => {
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = ink;
  ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 68);
});

// A lit room behind the glass: warm wall, curtains, a hanging lamp.
const room = () => paint(128, 160, (ctx) => {
  const glow = ctx.createRadialGradient(64, 50, 4, 64, 60, 110);
  glow.addColorStop(0, '#FFE3AE');
  glow.addColorStop(0.45, '#F2A356');
  glow.addColorStop(1, '#8A3A2C');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 160);
  ctx.fillStyle = '#5A2A24';
  ctx.fillRect(63, 0, 2, 34);
  ctx.beginPath();
  ctx.moveTo(46, 50); ctx.lineTo(56, 32); ctx.lineTo(72, 32); ctx.lineTo(82, 50);
  ctx.fill();
  for (const side of [0, 1]) for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#C9615C' : '#A8444A';
    ctx.fillRect(side ? 128 - (i + 1) * 8 : i * 8, 0, 8, 160);
  }
});

// The Studio window: a small gallery of framed pictures.
const gallery = () => paint(512, 400, (ctx) => {
  const glow = ctx.createLinearGradient(0, 0, 0, 400);
  glow.addColorStop(0, '#FFDDA8');
  glow.addColorStop(1, '#C4693E');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 400);
  const inks = ['#2F7F78', '#A8324A', '#D9912F', '#6B3A5C', '#C5748A', '#2F5A41'];
  [[40, 50, 120, 90], [190, 40, 130, 130], [350, 60, 120, 84], [40, 175, 120, 130], [190, 205, 130, 96], [350, 180, 120, 126]].forEach(([x, y, w, h], i) => {
    ctx.fillStyle = '#FFF3DF';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = inks[i];
    ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
    ctx.fillStyle = '#FFD08A';
    ctx.beginPath();
    ctx.arc(x + w * 0.62, y + h * 0.42, 15, 0, 7);
    ctx.fill();
  });
  ctx.fillStyle = '#5A2A24';
  ctx.fillRect(0, 336, 512, 64);
});

// Mural on the avenue side: a sunrise over the city, with the two initials.
const mural = () => paint(1024, 512, (ctx) => {
  ['#2F6F69', '#3F8E86', '#D9912F', '#E8B45A', '#D9703A', '#C8475A', '#E58A98', '#F6DCC8'].forEach((color, i) => {
    ctx.fillStyle = color;
    if (!i) ctx.fillRect(0, 0, 1024, 512);
    else { ctx.beginPath(); ctx.arc(512, 512, 610 - i * 72, Math.PI, 0); ctx.fill(); }
  });
  ctx.fillStyle = '#4A1628';
  [[0, 90, 120], [90, 70, 190], [160, 90, 90], [250, 60, 150], [310, 80, 70], [640, 80, 80], [720, 60, 170], [780, 90, 110], [870, 70, 210], [940, 84, 130]].forEach(([x, w, h]) => ctx.fillRect(x, 512 - h, w, h));
  ctx.font = '600 170px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MA', 512, 500);
});

const DAILY = { brick: '#C4566A', studio: '#2F857C', bistro: '#D9912F', cornice: '#3F9187', cream: '#F3E3CB', iron: '#2A161C', door: '#A8324A' };

// Christmas dress: fir green, candy red, gold, snow white.
const FESTIVE: typeof DAILY = { brick: '#B8323F', studio: '#1F7A52', bistro: '#DDA63A', cornice: '#1F7A52', cream: '#FBF1E2', iron: '#2A161C', door: '#C3202F' };

function buildPalazzo(christmas: boolean) {
  const COLORS = christmas ? FESTIVE : DAILY;
  const walls = new Batch().box(3.95, 2.9, 2.25, 0, 1.34, 0, COLORS.brick, 1, 0.6);
  const stone = new Batch()
    .box(5.4, 0.22, 3.5, 0, -0.23, 0, '#B79A90')
    .box(4.22, 0.16, 2.5, 0, 2.83, 0, COLORS.cream)
    .box(4.5, 0.18, 2.75, 0, 3.04, 0, COLORS.cornice)
    .box(4.02, 0.07, 2.34, 0, 1.55, 0, COLORS.cream);
  const trim = new Batch();
  const iron = new Batch();
  const wood = new Batch();
  const leaves = new Batch();
  // brackets under the cornice, corner stones, arched windows with flower boxes
  for (let i = 0; i < 17; i += 1) trim.box(0.08, 0.15, 0.14, -1.98 + i * 0.2475, 2.68, 1.18, COLORS.cornice);
  for (let i = 0; i < 10; i += 1) trim.box(0.14, 0.15, 0.08, 2.03, 2.68, -1.05 + i * 0.233, COLORS.cornice);
  for (let i = 0; i < 6; i += 1) trim.box(0.24 - (i % 2) * 0.08, 0.15, 0.24 - (i % 2) * 0.08, 1.9, 1.68 + i * 0.17, 1.05, COLORS.cream);
  for (let i = 0; i < 6; i += 1) trim.box(0.24 - (i % 2) * 0.08, 0.15, 0.08, -1.88, 1.68 + i * 0.17, 1.1, COLORS.cream);
  WINDOWS.forEach((x, n) => {
    trim.box(0.62, 0.76, 0.06, x, 2.05, 1.15, COLORS.cream);
    trim.box(0.74, 0.07, 0.12, x, 2.43, 1.2, COLORS.cream);
    trim.box(0.58, 0.12, 0.13, x, 1.67, 1.22, n % 2 ? COLORS.studio : COLORS.bistro);
    iron.box(0.03, 0.62, 0.02, x, 2.07, 1.205, COLORS.studio);
    iron.box(0.48, 0.03, 0.02, x, 2.12, 1.205, COLORS.studio);
    for (let i = 0; i < 6; i += 1) leaves.add(new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.008, 1), (christmas ? ['#2F7A4E', '#C3202F', '#1F5F3E'] : ['#4F8B5E', '#E58A98', '#D94F62'])[(i + n) % 3], [x - 0.22 + i * 0.088, 1.76, 1.24]);
  });
  // avenue side: a door, a small window, the lamp above them
  trim.box(0.06, 1.14, 0.62, 1.98, 0.45, 0.55, COLORS.cream).box(0.08, 1.02, 0.48, 1.985, 0.4, 0.55, COLORS.door);
  trim.box(0.06, 0.82, 0.82, 1.98, 0.62, -0.5, COLORS.cream);
  iron.box(0.03, 0.03, 0.03, 2.04, 0.4, 0.38, '#F2C46A');
  iron.box(0.2, 0.03, 0.03, 2.07, 1.2, 0.55, COLORS.iron);
  waterTank(wood, iron, -1.78, 3.13, -0.62, 1.15);
  return { walls: walls.build(), stone: stone.build(), trim: trim.build(), iron: iron.build(), wood: wood.build(), leaves: leaves.build() };
}
const WINDOWS = [-1.42, -0.48, 0.48, 1.42];

// Striped canvas awning, sloping out over a shopfront. Light passes through the cloth.
function awning(color: string, light: string) {
  const batch = new Batch();
  for (let i = 0; i < 9; i += 1) {
    const cloth = i % 2 ? light : color;
    const x = -0.72 + i * 0.18;
    batch.add(new THREE.BoxGeometry(0.18, 0.015, 0.4).rotateX(0.42), cloth, [x, 0.5, 0.26]);
    batch.add(new THREE.CylinderGeometry(0.09, 0.09, 0.014, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), cloth, [x, 0.42, 0.44]);
  }
  return batch.build();
}

// The cinema on the avenue: a marquee over the red door, lit bulbs all around it. No lamp of its own.
function CinemaFront({ onZone }: { onZone: (z: Zone) => void }) {
  const parts = useMemo(() => {
    const body = new Batch(); const bulbs = new Batch();
    body.box(0.5, 0.34, 1.74, 0.25, 0, 0, '#7A1626').box(0.54, 0.035, 1.8, 0.26, 0.185, 0, '#E9C58A').box(0.54, 0.035, 1.8, 0.26, -0.185, 0, '#E9C58A');
    for (let i = 0; i < 17; i += 1) for (const y of [-0.215, 0.215]) bulbs.add(new THREE.SphereGeometry(0.022, 8, 6), '#FFD9A0', [0.52, y, -0.86 + (i * 1.72) / 16]);
    for (let i = 0; i < 5; i += 1) for (const y of [-0.215, 0.215]) for (const z of [-0.89, 0.89]) bulbs.add(new THREE.SphereGeometry(0.022, 8, 6), '#FFD9A0', [0.04 + i * 0.105, y, z]);
    return { body: body.build(), bulbs: bulbs.build() };
  }, []);
  const m = useMemo(() => ({
    body: plainly({ vertexColors: true, roughness: 0.6 }),
    bulbs: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7), toneMapped: false }),
    sign: new THREE.MeshBasicMaterial({ map: sign('CINEMA', '#FFE9C4', '#7A1626'), color: new THREE.Color(1.15, 1.15, 1.15) }),
    side: new THREE.MeshBasicMaterial({ map: sign('FILM', '#FFE9C4', '#7A1626'), color: new THREE.Color(1.15, 1.15, 1.15) }),
  }), []);
  useEffect(() => () => { Object.values(parts).forEach((part) => part.dispose()); Object.values(m).forEach((material) => { if ('map' in material) material.map?.dispose(); material.dispose(); }); }, [parts, m]);
  return (
    <Zone3D zone="movies" position={[1.97, 1.36, 0.1]} onZone={onZone}>
      <mesh geometry={parts.body} material={m.body} castShadow receiveShadow />
      <mesh geometry={parts.bulbs} material={m.bulbs} />
      <mesh position={[0.507, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.sign}><planeGeometry args={[1.62, 0.29]} /></mesh>
      <mesh position={[0.26, 0, 0.877]} material={m.side}><planeGeometry args={[0.42, 0.26]} /></mesh>
      <mesh position={[0.05, -0.92, 0.45]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.6, 1.1]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </Zone3D>
  );
}

function Building({ onZone, christmas, cinema, opening }: { onZone: (z: Zone) => void; christmas: boolean; cinema: boolean; opening: boolean }) {
  const COLORS = christmas ? FESTIVE : DAILY;
  const parts = useMemo(() => buildPalazzo(christmas), [christmas]);
  const cloth = useMemo(() => ({ album: awning(COLORS.studio, COLORS.cream), bistro: awning(COLORS.door, COLORS.cream) }), [COLORS]);
  const m = useMemo(() => {
    const plain = { vertexColors: true };
    const view = room();
    const pictures = gallery();
    const wall = mural();
    const standard = (color: string, roughness: number, metalness = 0) => enhance(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    const glowing = (map: THREE.Texture, intensity: number) => new THREE.MeshStandardMaterial({ color: '#2B1A22', roughness: 0.08, metalness: 0.4, emissive: '#FFFFFF', emissiveMap: map, emissiveIntensity: intensity });
    return {
      walls: enhance(new THREE.MeshStandardMaterial({ ...plain, ...brick() })),
      stone: enhance(new THREE.MeshStandardMaterial({ ...plain, ...concrete() }), { rim: 0.2 }),
      trim: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.55 })),
      ironwork: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.45, metalness: 0.3 })),
      wood: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.85 })),
      leaves: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.8 }), { sss: 1.6 }),
      cloth: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.75, side: THREE.DoubleSide, emissive: '#FFB86C', emissiveIntensity: 0.06 }), { sss: 1.3 }),
      globe: enhance(new THREE.MeshStandardMaterial({ color: '#FFE0B0', emissive: PALETTE.candle, emissiveIntensity: 2.1 }), { rim: 1.2, rimColor: '#FF9A6B', sss: 1.5 }),
      studio: standard(COLORS.studio, 0.4),
      bistro: standard(COLORS.bistro, 0.4),
      iron: standard(COLORS.iron, 0.5, 0.4),
      candle: plainly({ color: '#FFE0B0', emissive: PALETTE.candle, emissiveIntensity: 2.6 }),
      bulbs: plainly({ color: '#FFD9A8', emissive: PALETTE.candle, emissiveIntensity: 3.2 }),
      niche: plainly({ color: '#8A3432', emissive: PALETTE.candle, emissiveIntensity: 0.2, roughness: 0.9 }),
      tabletop: plainly({ color: '#F3E3CB', roughness: 0.5 }),
      deck: plainly({ color: '#5A3A34', roughness: 0.8 }),
      table: plainly({ color: '#8E5F48', roughness: 0.5 }),
      windows: glowing(view, 1.15),
      gallery: glowing(pictures, 1.05),
      mural: enhance(new THREE.MeshStandardMaterial({ map: wall, normalMap: brick().normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.8, emissive: '#FFFFFF', emissiveMap: wall, emissiveIntensity: 0.2 })),
      albumSign: new THREE.MeshBasicMaterial({ map: sign('MALF STUDIO', '#F9EBD2', '#17443F'), color: new THREE.Color(1.25, 1.25, 1.25) }),
      bistroSign: new THREE.MeshBasicMaterial({ map: sign('BISTROT', '#FFE3B0', '#6B1A2C'), color: new THREE.Color(1.25, 1.25, 1.25) }),
    };
  }, [COLORS]);
  useEffect(() => () => { Object.values(parts).forEach((g) => g.dispose()); Object.values(cloth).forEach((g) => g.dispose()); }, [parts, cloth]);
  useEffect(() => () => { Object.values(m).forEach((material) => material.dispose()); }, [m]);
  const { iron, candle } = m;
  const bulbs = Array.from({ length: 14 }, (_, i) => -1.7 + (i * 3.4) / 13);

  return (
    <group position={[0, BASE_Y, 0]}>
      <City snow={christmas} />
      <mesh geometry={parts.walls} material={m.walls} castShadow receiveShadow />
      <mesh geometry={parts.stone} material={m.stone} castShadow receiveShadow />
      <mesh geometry={parts.trim} material={m.trim} castShadow receiveShadow />
      <mesh geometry={parts.iron} material={m.ironwork} castShadow />
      <mesh geometry={parts.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={parts.leaves} material={m.leaves} />
      {WINDOWS.map((x) => <mesh key={x} position={[x, 2.05, 1.187]} material={m.windows}><planeGeometry args={[0.5, 0.64]} /></mesh>)}
      <mesh position={[2.015, 0.62, -0.5]} rotation={[0, Math.PI / 2, 0]} material={m.gallery}><planeGeometry args={[0.7, 0.7]} /></mesh>
      <mesh position={[2.03, 0.68, 0.55]} rotation={[0, Math.PI / 2, 0]} material={m.windows}><planeGeometry args={[0.3, 0.34]} /></mesh>
      <mesh position={[2.17, 1.14, 0.55]} material={m.globe}><sphereGeometry args={[0.06, 14, 12]} /></mesh>
      <mesh position={[1.982, 2.1, -0.08]} rotation={[0, Math.PI / 2, 0]} material={m.mural} receiveShadow><planeGeometry args={[2.0, 0.96]} /></mesh>
      <Neon text="MALF" color="#FF9A8A" at={[2.28, 2.02, 1.12]} size={[0.3, 1.02]} vertical />

      {/* Studio shopfront */}
      <Zone3D zone="album" position={[-1.05, 0.48, 1.25]} onZone={onZone}>
        <mesh castShadow receiveShadow material={m.studio}><boxGeometry args={[1.62, 1.32, 0.18]} /></mesh>
        <mesh position={[0, -0.02, 0.1]} material={iron}><boxGeometry args={[1.3, 0.96, 0.05]} /></mesh>
        <mesh position={[0, -0.02, 0.128]} material={m.gallery}><planeGeometry args={[1.2, 0.88]} /></mesh>
        {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, -0.02, 0.135]} material={iron}><boxGeometry args={[0.025, 0.88, 0.02]} /></mesh>)}
        <mesh geometry={cloth.album} material={m.cloth} castShadow />
        <mesh position={[0, 0.79, 0.14]} material={m.albumSign}><planeGeometry args={[1.3, 0.32]} /></mesh>
      </Zone3D>

      {/* Bistrot shopfront: an open niche (1.2 x 0.94) with the table standing inside it */}
      <Zone3D zone="bistro" position={[1.05, 0.48, 1.25]} onZone={onZone}>
        <mesh position={[0, 0.555, 0]} castShadow material={m.bistro}><boxGeometry args={[1.62, 0.21, 0.18]} /></mesh>
        <mesh position={[0, -0.575, 0]} castShadow material={m.bistro}><boxGeometry args={[1.62, 0.17, 0.18]} /></mesh>
        {[-0.705, 0.705].map((x) => <mesh key={x} position={[x, -0.02, 0]} castShadow material={m.bistro}><boxGeometry args={[0.21, 0.94, 0.18]} /></mesh>)}
        {[-0.585, 0.585].map((x) => <mesh key={x} position={[x, -0.02, 0.1]} material={iron}><boxGeometry args={[0.03, 0.94, 0.05]} /></mesh>)}
        {[-0.475, 0.435].map((y) => <mesh key={y} position={[0, y, 0.1]} material={iron}><boxGeometry args={[1.2, 0.03, 0.05]} /></mesh>)}
        <mesh position={[0, -0.02, -0.11]} material={m.niche}><planeGeometry args={[1.2, 0.94]} /></mesh>
        <mesh position={[0, -0.2, 0]} scale={[1, 1, 0.26]} material={m.tabletop}><cylinderGeometry args={[0.32, 0.32, 0.03, 32]} /></mesh>
        <mesh position={[0, -0.34, 0]} material={iron}><cylinderGeometry args={[0.02, 0.03, 0.27, 10]} /></mesh>
        {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, -0.105, 0]} material={candle}><cylinderGeometry args={[0.018, 0.018, 0.16, 8]} /></mesh>)}
        <mesh geometry={cloth.bistro} material={m.cloth} castShadow />
        <mesh position={[0, 0.79, 0.14]} material={m.bistroSign}><planeGeometry args={[1.3, 0.32]} /></mesh>
      </Zone3D>

      {/* Rooftop terrace: deck seated on the parapet (top at y 3.13), slim railing, pergola, one table, two stools */}
      <Zone3D zone="universe" position={[0, 3.19, 0]} onZone={onZone}>
        <mesh receiveShadow material={m.deck}><boxGeometry args={[2.7, 0.12, 1.85]} /></mesh>
        {/* railing: thin iron rail on posts around the deck edge */}
        <mesh position={[0, 0.17, 0.915]} material={iron}><boxGeometry args={[2.7, 0.03, 0.03]} /></mesh>
        <mesh position={[0, 0.17, -0.915]} material={iron}><boxGeometry args={[2.7, 0.03, 0.03]} /></mesh>
        <mesh position={[1.335, 0.17, 0]} material={iron}><boxGeometry args={[0.03, 0.03, 1.85]} /></mesh>
        <mesh position={[-1.335, 0.17, 0]} material={iron}><boxGeometry args={[0.03, 0.03, 1.85]} /></mesh>
        {[-1.335, 1.335].flatMap((x) => [-0.915, 0.915].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.08, z]} material={iron}><boxGeometry args={[0.03, 0.18, 0.03]} /></mesh>
        )))}
        {/* pergola over the back of the deck */}
        {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.48, -0.58]} castShadow material={iron}><boxGeometry args={[0.07, 1.05, 0.07]} /></mesh>)}
        <mesh position={[0, 1.0, -0.58]} material={iron}><boxGeometry args={[2.2, 0.07, 0.07]} /></mesh>
        {bulbs.map((x, i) => <mesh key={i} position={[x * 0.62, 0.98 - Math.sin((x + 1.7) * 0.9) * 0.05, -0.58]} material={m.bulbs}><sphereGeometry args={[0.028, 8, 8]} /></mesh>)}
        {/* low round table with a candle lantern */}
        <mesh position={[0, 0.178, 0.3]} castShadow material={iron}><cylinderGeometry args={[0.025, 0.025, 0.235, 10]} /></mesh>
        <mesh position={[0, 0.31, 0.3]} castShadow material={m.table}><cylinderGeometry args={[0.2, 0.2, 0.03, 28]} /></mesh>
        <mesh position={[0, 0.355, 0.3]} material={candle}><cylinderGeometry args={[0.04, 0.05, 0.08, 12]} /></mesh>
        {/* two minimal stools */}
        {[-0.45, 0.45].map((x) => (
          <group key={x} position={[x, 0, 0.3]}>
            <mesh position={[0, 0.09, 0]} material={iron}><cylinderGeometry args={[0.02, 0.02, 0.06, 10]} /></mesh>
            <mesh position={[0, 0.15, 0]} castShadow material={iron}><cylinderGeometry args={[0.09, 0.09, 0.04, 20]} /></mesh>
          </group>
        ))}
      </Zone3D>

      {cinema && <CinemaFront onZone={onZone} />}
      {christmas && <Christmas opening={opening} onOpen={() => onZone('gift')} />}

      {/* street lamps */}
      {[-2.2, 2.2].map((x) => (
        <group key={x} position={[x, -0.35, 1.9]}>
          <mesh position={[0, 0.55, 0]} castShadow material={iron}><cylinderGeometry args={[0.035, 0.05, 1.1, 10]} /></mesh>
          <mesh position={[0, 1.13, 0]} material={m.globe}><sphereGeometry args={[0.13, 20, 16]} /></mesh>
        </group>
      ))}
    </group>
  );
}

// Camera: home orbit by default; when a zone is chosen it flies in with a damped lerp. The orbit stays on the
// crossing side, where no other building stands between the camera and the palazzo.
function CameraRig({ flyTo, active }: { flyTo: Zone | null; active: boolean }) {
  const controls = useRef<React.ElementRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  // Back from a room: the view starts again from the crossing, not from the door it flew into.
  useEffect(() => {
    if (!active) return;
    camera.position.set(...START);
    controls.current?.target.copy(HOME.look);
  }, [active, camera]);
  useFrame((state, dt) => {
    const c = controls.current;
    if (!c) return;
    c.enabled = !flyTo;
    if (flyTo) {
      const pose = ZONE_POSE[flyTo];
      const k = 1 - Math.exp(-dt * 3.4);
      state.camera.position.lerp(pose.pos, k);
      c.target.lerp(pose.look, k);
    } else {
      const angle = HOME.azimuth + (STILL ? 0 : Math.sin(state.clock.elapsedTime * 0.16) * HOME.drift);
      const distance = homeDistance(state.size.width / state.size.height);
      const k = (1 - Math.exp(-dt * 2.2)) * 0.2;
      state.camera.position.lerp(tmpV.set(Math.sin(angle) * distance, HOME.height, Math.cos(angle) * distance).add(HOME.look), k);
      c.target.lerp(HOME.look, k);
    }
    c.update();
  });
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.085}
      minPolarAngle={flyTo ? 0 : Math.PI / 3.2}
      maxPolarAngle={flyTo ? Math.PI : Math.PI / 2.08}
      minAzimuthAngle={flyTo ? -Infinity : 0.02}
      maxAzimuthAngle={flyTo ? Infinity : 1.08}
      minDistance={flyTo ? 0 : 7}
      maxDistance={26}
      rotateSpeed={0.6}
      target={HOME.look.toArray()}
    />
  );
}

// Projects each zone anchor to screen space and moves the DOM badges there. No drei Html involved.
// Keeps each badge fully inside the screen, however the palazzo is turned.
const SCREEN_MARGIN = 14;
function BadgeProjector({ refs }: { refs: Record<Zone, HTMLElement | null> }) {
  const { camera, size } = useThree();
  // Badge widths are measured once per badge, not every frame, to avoid forcing layout in the loop.
  const widths = useRef<Partial<Record<Zone, number>>>({});
  useFrame(() => {
    (Object.keys(ANCHOR_WORLD) as Zone[]).forEach((zone) => {
      const el = refs[zone];
      if (!el) return;
      if (widths.current[zone] === undefined) widths.current[zone] = el.offsetWidth;
      const half = (widths.current[zone] ?? 0) / 2;
      tmpV.copy(ANCHOR_WORLD[zone]).project(camera);
      const raw = (tmpV.x * 0.5 + 0.5) * size.width;
      const min = half + SCREEN_MARGIN;
      const max = Math.max(min, size.width - half - SCREEN_MARGIN);
      const x = Math.min(Math.max(raw, min), max);
      const y = (-tmpV.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = tmpV.z > 1 ? '0' : '1';
    });
  });
  return null;
}

// Night lighting: a soft moon that casts the shadows, a warm sky glow, light spilling from the shops.
function Lighting({ christmas }: { christmas: boolean }) {
  return (
    <>
      <ambientLight intensity={0.35} color="#FFD0B8" />
      <hemisphereLight args={[christmas ? '#D6CBDA' : '#A88AA6', christmas ? '#7A5F62' : '#5A3A34', 1]} />
      <directionalLight position={[-7, 11, 9]} intensity={christmas ? 1.8 : 1.5} color={christmas ? '#FFF1EA' : '#FFE0D0'} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-far={34} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <pointLight position={[-1.05, 0.1, 2.2]} color={PALETTE.candle} intensity={christmas ? 1.8 : 6} distance={4.5} decay={2} />
      <pointLight position={[1.05, 0.1, 2.2]} color={PALETTE.candle} intensity={christmas ? 2.2 : 7} distance={4.5} decay={2} />
      <pointLight position={[2.9, 0.9, 1]} color="#FFA77A" intensity={6} distance={5} decay={2} />
    </>
  );
}

// The volumetric fog reads the time from fog.near (see surfaces.ts).
function FogDrift() {
  useFrame(({ scene, clock }) => { if (scene.fog && !STILL) (scene.fog as THREE.Fog).near = clock.elapsedTime; });
  return null;
}

// Sharpness steps down when the phone cannot keep the frame rate.
// At the last step bloom and grading are switched off too.
const SHARPNESS = [2, 1.5, 1.15, 1];

// What the shiny surfaces reflect. A constant element: inside the component it would be rebuilt at every render.
const AMBIENCE = (
  <Environment frames={1} resolution={256}>
    <color attach="background" args={[PALETTE.haze]} />
    <Lightformer form="rect" intensity={0.8} position={[0, 6, -4]} scale={[12, 4, 1]} color={PALETTE.rose} />
    <Lightformer form="rect" intensity={1.6} position={[-6, 2, 4]} scale={[4, 6, 1]} color={PALETTE.candle} />
    <Lightformer form="rect" intensity={0.8} position={[6, 1, 2]} scale={[3, 5, 1]} color="#D5BEC3" />
  </Environment>
);

// Drawn only on the home; in the other rooms it stays ready but still. Night only: no day code path.
export function PalazzoScene({ flyTo, onZone, badgeRefs, christmas, cinema, active, onShown }: { flyTo: Zone | null; christmas: boolean; cinema: boolean; active: boolean; onShown: () => void; onZone: (z: Zone) => void; badgeRefs: Record<Zone, HTMLElement | null> }) {
  const [level, setLevel] = useState(0);
  const dress = `${christmas ? 'festive' : 'daily'}${cinema ? ' cinema' : ''}`;
  const [warm, setWarm] = useState(''); // the dress whose shaders are ready
  return (
    <div className="palazzo-canvas">
      <Canvas
        frameloop={active && warm === dress ? 'always' : 'never'}
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={Math.min(window.devicePixelRatio, SHARPNESS[level])}
        camera={{ position: START, fov: 40, near: 0.1, far: 900 }}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      >
        <PerformanceMonitor onDecline={() => setLevel((current) => Math.min(current + 1, SHARPNESS.length - 1))} />
        <NightSky />
        <fog attach="fog" args={[PALETTE.haze, 0, 0.05]} />
        <FogDrift />
        <Stars radius={80} depth={40} count={700} factor={3} fade speed={0.3} />
        <Lighting christmas={christmas} />
        <Building onZone={onZone} christmas={christmas} cinema={cinema} opening={flyTo === 'gift'} />
        {AMBIENCE}
        <CameraRig flyTo={flyTo} active={active} />
        <BadgeProjector refs={badgeRefs} />
        {level < SHARPNESS.length - 1 && <Effects />}
        <Warm version={dress} offscreen onFrame={(canvas) => rememberView({ christmas, cinema }, canvas)} onReady={() => setWarm(dress)} onShown={onShown} />
      </Canvas>
    </div>
  );
}
