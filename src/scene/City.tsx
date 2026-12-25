import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { AirClock, Foliage, LightCones, Petals, Steam, type Tree } from './Atmosphere';
import { Batch, paint } from './batch';
import { STILL } from './motion';
import { asphalt, brick, concrete, enhance, fbm, plainly, snowfield } from './surfaces';

// The block around the palazzo, in building-local space: MALF stands on the corner of a street (along x)
// and an avenue (along z). Everything still is merged into a handful of meshes.
const ROAD = -0.37;
export const WALK = -0.26;
const CURB = { x: 3.7, z: 3.2 };
const FAR = { x: 8.1, z: 7.2 };
export const FOUNTAIN: [number, number, number] = [3.02, WALK, 2.46];


export const TREES: Tree[] = [[-3.5, 2.55, 1], [-6, 2.55, 1.15], [-9, 2.55, 1], [3.1, -1.9, 1.05], [3.1, -4.6, 1.2], [3.1, -7.6, 1], [8.7, -1.2, 1.1], [8.7, -4.6, 1]];
export const LAMPS: [number, number][] = [[-4.7, 2.75], [-7.6, 2.75], [3.25, -3.2], [3.25, -6.4], [8.5, 1.9], [8.5, -3]];
// Tops of the light cones: the lamps above plus the two in front of MALF.
const CONES: [number, number, number][] = [...LAMPS.map(([x, z]): [number, number, number] => [x, WALK + 1.58, z]), [-2.2, 0.78, 1.9], [2.2, 0.78, 1.9]];

let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
const LIT = ['#FFC27A', '#FFB05E', '#FFD9A6', '#FFA860', '#FFCB8E'];

type House = { x: number; z: number; w: number; d: number; h: number; color: string; trim?: string; tank?: boolean; escape?: boolean; west?: boolean };
export const HOUSES: House[] = [
  // same street, west of MALF
  { x: -3.42, z: 0, w: 2.3, d: 2.3, h: 3.9, color: '#C98A3C', trim: '#F0DFC4', escape: true },
  { x: -5.75, z: -0.05, w: 2.3, d: 2.3, h: 5.1, color: '#5F8F7E', trim: '#EAD8BE', tank: true },
  { x: -8.1, z: 0, w: 2.35, d: 2.3, h: 4.2, color: '#B5594B', trim: '#F0DFC4', escape: true },
  { x: -10.5, z: 0.05, w: 2.4, d: 2.3, h: 6.2, color: '#8A6A8C', trim: '#E3CDB8', tank: true },
  { x: -13, z: 0, w: 2.5, d: 2.3, h: 4.6, color: '#B98A5C' },
  // up the avenue, behind MALF
  { x: 0.75, z: -3.1, w: 3, d: 2.7, h: 3.5, color: '#4F8480', trim: '#F0DFC4', escape: true },
  { x: 0.75, z: -5.9, w: 3, d: 2.7, h: 6.6, color: '#C99652', trim: '#EAD8BE', tank: true },
  { x: 0.75, z: -8.8, w: 3, d: 2.9, h: 5.4, color: '#5F8F7E', trim: '#F0DFC4', escape: true },
  { x: 0.6, z: -11.9, w: 3.2, d: 3, h: 8.6, color: '#7D5670', tank: true },
  // back of the block, seen above the roofs
  { x: -2.7, z: -5.2, w: 3.2, d: 3, h: 7.6, color: '#7A6484', tank: true },
  { x: -6.4, z: -5, w: 3.4, d: 3, h: 8.8, color: '#6F8F84' },
  // across the avenue
  { x: 10.9, z: 0.4, w: 3, d: 3, h: 4.8, color: '#B8506A', trim: '#F0DFC4', west: true, tank: true },
  { x: 10.9, z: -2.9, w: 3, d: 3.2, h: 6.9, color: '#CF8F45', trim: '#EAD8BE', west: true },
  { x: 10.9, z: -6.3, w: 3, d: 3.2, h: 5.6, color: '#4F8480', west: true, tank: true },
  { x: 10.9, z: -9.9, w: 3, d: 3.4, h: 9, color: '#A65A4C', west: true },
];
const TOWERS = [[-13, -14, 3.4, 13], [-9, -19, 3.6, 18], [-5, -15, 3, 14], [-1.4, -21, 3.4, 21], [2.6, -17.5, 2.6, 15], [6, -24, 4, 24], [9.4, -17, 3, 13], [13.5, -16, 3.6, 19], [17, -11, 3.6, 14], [-17.5, -9, 4, 15]];

// Christmas paint for the houses: fir green, red, gold, cream.
const FESTIVE = ['#C9A25E', '#2F7355', '#A8383F', '#D9C6A4', '#2F7355', '#2F7355', '#B4483F', '#D0A555', '#7E2E3C', '#A8383F', '#2F6B50', '#A8383F', '#D0A555', '#2F7355', '#B4483F'];
const SNOW = '#FBF7F6';

function waterTank(wood: Batch, metal: Batch, x: number, y: number, z: number, s = 1) {
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) metal.box(0.035 * s, 0.42 * s, 0.035 * s, x + dx * 0.19 * s, y + 0.21 * s, z + dz * 0.19 * s, '#3A2228');
  metal.box(0.5 * s, 0.035 * s, 0.5 * s, x, y + 0.42 * s, z, '#3A2228');
  wood.cylinder(0.29 * s, 0.31 * s, 0.52 * s, x, y + 0.7 * s, z, '#9A6242', 18);
  for (const h of [0.55, 0.72, 0.89]) metal.cylinder(0.312 * s, 0.312 * s, 0.018 * s, x, y + h * s, z, '#2E1A20', 18);
  wood.cylinder(0, 0.35 * s, 0.24 * s, x, y + 1.08 * s, z, '#6B3D34', 18);
}
export { waterTank };

function buildCity(snow: boolean) {
  seed = 7;
  const walls = new Batch();
  const stone = new Batch();
  const metal = new Batch();
  const lit = new Batch();
  const glass = new Batch();
  const wood = new Batch();
  const paintwork = new Batch();
  const towers = new Batch();
  const leaves = new Batch();
  const drifts = new Batch();
  // A soft heap of snow: a flattened ball with its surface moved by noise.
  const heap = (x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) => {
    const ball = new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = ball.getAttribute('position') as THREE.BufferAttribute;
    const uv = ball.getAttribute('uv');
    for (let k = 0; k < p.count; k += 1) { const n = 0.8 + 0.4 * fbm(uv.getX(k), uv.getY(k), 6, 2, Math.floor(random() * 3)); p.setXYZ(k, p.getX(k) * n * w, p.getY(k) * n * h * 2, p.getZ(k) * n * d); }
    ball.computeVertexNormals();
    drifts.add(ball, SNOW, [x, y, z], turn);
  };

  HOUSES.forEach((house, index) => {
    const { x, z, w, d, h, trim = '#D9C3AC' } = house;
    const color = snow ? FESTIVE[index] : house.color;
    const base = WALK;
    const top = base + h;
    walls.box(w, h, d, x, base + h / 2, z, color, 1, 0.45);
    stone.box(w + 0.16, 0.14, d + 0.16, x, top, z, trim);
    stone.box(w + 0.28, 0.1, d + 0.28, x, top + 0.12, z, trim, 0.9);
    stone.box(w + 0.05, 0.06, d + 0.05, x, base + 1.12, z, trim);
    if (house.tank) waterTank(wood, metal, x - w * 0.18, top + 0.15, z - d * 0.1, 1.35);
    else { stone.box(0.4, 0.42, 0.3, x + w * 0.2, top + 0.3, z - 0.2, '#8C5A50'); metal.cylinder(0.05, 0.05, 0.3, x - w * 0.25, top + 0.3, z, '#3A2228'); }

    // One face of windows: nx, nz is the direction it looks at.
    const face = (nx: number, nz: number) => {
      const span = nx ? d : w;
      const columns = Math.max(2, Math.round(span / 0.72));
      const floors = Math.floor((h - 1.35) / 0.86);
      const px = x + (nx * w) / 2;
      const pz = z + (nz * d) / 2;
      const put = (batch: Batch, along: number, y: number, out: number, sw: number, sh: number, depth: number, c: string, gain = 1) => batch.box(
        nx ? depth : sw, sh, nx ? sw : depth, px + nx * out + (nx ? 0 : along), y, pz + nz * out + (nx ? along : 0), c, gain);
      for (let floor = 0; floor < floors; floor += 1) {
        const y = base + 1.7 + floor * 0.86;
        for (let c = 0; c < columns; c += 1) {
          const along = ((c + 0.5) / columns - 0.5) * span * 0.94;
          put(stone, along, y, 0.012, 0.42, 0.6, 0.05, trim);
          const on = random() < 0.56;
          put(on ? lit : glass, along, y, 0.03, 0.32, 0.5, 0.03, on ? pick(LIT) : '#3B2630', on ? 0.5 + random() * 0.75 : 1);
          put(metal, along, y, 0.048, 0.32, 0.025, 0.02, '#3A2228');
          put(stone, along, y - 0.33, 0.05, 0.48, 0.05, 0.12, trim);
          if (snow) put(drifts, along, y - 0.295, 0.055, 0.46, 0.035, 0.12, SNOW);
        }
        if (house.escape && (nz || nx < 0)) {
          put(metal, 0, y - 0.36, 0.2, span * 0.62, 0.03, 0.36, '#2A161C');
          put(metal, 0, y - 0.12, 0.37, span * 0.62, 0.02, 0.02, '#2A161C');
          for (let p = 0; p < 9; p += 1) put(metal, (p / 8 - 0.5) * span * 0.62, y - 0.24, 0.37, 0.012, 0.24, 0.012, '#2A161C');
        }
      }
      // shop at street level
      put(paintwork, 0, base + 0.55, 0.02, span * 0.92, 1.02, 0.06, pick(['#A8324A', '#2F6F69', '#C9862F', '#6B3A5C', '#315A48']));
      put(lit, -span * 0.12, base + 0.5, 0.055, span * 0.5, 0.62, 0.03, pick(LIT), 0.95);
      put(glass, span * 0.3, base + 0.44, 0.055, 0.32, 0.78, 0.03, '#4A2A34');
      if (snow) put(drifts, 0, base + 1.0, 0.2, span * 0.92, 0.045, 0.42, SNOW);
      for (let s = 0; s < 6; s += 1) put(paintwork, ((s + 0.5) / 6 - 0.5) * span * 0.9, base + 0.96, 0.2, (span * 0.9) / 6, 0.05, 0.4, s % 2 ? '#F3E6D2' : pick(['#A8324A', '#2F6F69', '#C9862F']));
    };
    if (z > -4) face(0, 1);
    if (house.west) face(-1, 0);
    else if (x > 0) face(1, 0);
    else if (h > 7) face(0, 1);
    if (snow) {
      drifts.box(w + 0.3, 0.1, d + 0.3, x, top + 0.21, z, SNOW);
      heap(x + w * 0.1, top + 0.24, z + d * 0.1, w * 0.8, 0.09, d * 0.7);
      if (house.tank) drifts.cylinder(0.02, 0.36, 0.25, x - w * 0.18, top + 0.15 + 1.48, z - d * 0.1, SNOW, 18);
    }
  });

  for (const [x, z, w, h] of TOWERS) {
    towers.box(w, h, w, x, h / 2 - 0.4, z, '#6A3A4C');
    towers.box(w * 0.68, h * 0.18, w * 0.68, x, h * 1.09 - 0.4, z, '#7A4456');
    metal.cylinder(0.02, 0.07, h * 0.18, x, h * 1.26 - 0.4, z, '#8A5562', 6);
    lit.box(0.12, 0.12, 0.12, x, h * 1.35 - 0.4, z, '#FF6A5E', 2.4);
  }

  // sidewalks: the MALF block, and the far sides of the two roads
  const walk = '#A98F88';
  const curb = '#C9B3A4';
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    stone.box(x1 - x0, WALK - ROAD + 0.1, z1 - z0, (x0 + x1) / 2, (WALK + ROAD - 0.1) / 2, (z0 + z1) / 2, walk);
    stone.box(x1 - x0 + 0.1, WALK - ROAD + 0.08, z1 - z0 + 0.1, (x0 + x1) / 2, (WALK + ROAD - 0.1) / 2, (z0 + z1) / 2, curb, 0.8);
    if (snow) drifts.box(x1 - x0 - 0.06, 0.04, z1 - z0 - 0.06, (x0 + x1) / 2, WALK + 0.012, (z0 + z1) / 2, SNOW);
  };
  slab(-30, CURB.x, -30, CURB.z);
  slab(FAR.x, 34, -30, CURB.z);
  slab(-30, CURB.x, FAR.z, 34);
  slab(FAR.x, 34, FAR.z, 34);

  // road paint
  const marks = new Batch();
  const stripe = (w: number, d: number, x: number, z: number, c: string) => marks.box(w, 0.004, d, x, ROAD + 0.006, z, c);
  const midZ = (CURB.z + FAR.z) / 2;
  const midX = (CURB.x + FAR.x) / 2;
  for (let x = -26; x < CURB.x - 1.6; x += 1.5) stripe(0.8, 0.06, x, midZ, '#E8A93C');
  for (let z = -26; z < CURB.z - 1.6; z += 1.5) stripe(0.06, 0.8, midX, z, '#E8A93C');
  for (let x = FAR.x + 1.6; x < 26; x += 1.5) stripe(0.8, 0.06, x, midZ, '#E8A93C');
  for (let z = FAR.z + 1.6; z < 26; z += 1.5) stripe(0.06, 0.8, midX, z, '#E8A93C');
  for (let i = 0; i < 9; i += 1) {
    const z = CURB.z + 0.32 + i * 0.42;
    const x = CURB.x + 0.34 + i * 0.465;
    stripe(0.8, 0.22, CURB.x - 0.7, z, '#EFE2D2');
    stripe(0.8, 0.22, FAR.x + 0.7, z, '#EFE2D2');
    stripe(0.24, 0.8, x, CURB.z - 0.7, '#EFE2D2');
    stripe(0.24, 0.8, x, FAR.z + 0.7, '#EFE2D2');
  }

  if (snow) {
    // ploughed heaps along the kerbs, and snow on the parked cars
    for (let i = 0; i < 26; i += 1) {
      const at = -20 + i * 0.86 + random() * 0.3;
      if (at < 1.9) heap(at, ROAD, CURB.z + 0.12, 1.1, 0.13 + random() * 0.08, 0.42);
      if (at < 1.5) heap(CURB.x + 0.12, ROAD, at, 0.42, 0.13 + random() * 0.08, 1.1);
      if (at < 1.5) heap(FAR.x - 0.12, ROAD, at, 0.42, 0.12 + random() * 0.08, 1.1);
      if (at < 1.9) heap(at, ROAD, FAR.z - 0.12, 1.1, 0.12 + random() * 0.08, 0.42);
    }
    PARKED.forEach(({ at: [x, z], turn }) => { heap(x, ROAD + 0.615, z, 0.6, 0.07, 0.6, turn); });
    heap(0, WALK + 0.25, 2.85, 0.13, 0.03, 0.13);
  }

  // street trees in bloom, lamps along the sidewalks, hydrant, traffic lights
  const tree = (x: number, z: number, s: number) => {
    wood.cylinder(0.035 * s, 0.06 * s, 0.95 * s, x, WALK + 0.47 * s, z, '#5B3A34', 7);
    metal.box(0.5, 0.02, 0.5, x, WALK + 0.012, z, '#2A161C');
    for (let i = 0; i < 7; i += 1) {
      const blob = new THREE.IcosahedronGeometry((0.24 + random() * 0.13) * s, 2);
      const p = blob.getAttribute('position') as THREE.BufferAttribute;
      const uv = blob.getAttribute('uv');
      for (let k = 0; k < p.count; k += 1) {
        // noise displacement: every vertex moves along its radius
        const n = 0.72 + 0.56 * fbm(uv.getX(k), uv.getY(k), 7, 2, 40 + i);
        p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.86, p.getZ(k) * n);
      }
      const angle = i * 2.4;
      const r = i ? 0.27 * s : 0;
      leaves.add(blob, pick(['#D98A9C', '#C5748A', '#E3A5B0', '#CF7F86']), [x + Math.cos(angle) * r, WALK + (1.05 + random() * 0.34) * s, z + Math.sin(angle) * r], 0, 1, 0.5);
    }
  };
  // At Christmas the street trees are firs: see Christmas.tsx.
  if (!snow) TREES.forEach(([x, z, s]) => tree(x, z, s));
  const lamp = (x: number, z: number) => {
    if (snow) for (let i = 0; i < 12; i += 1) metal.cylinder(0.042, 0.042, 0.125, x, WALK + 0.1 + i * 0.125, z, i % 2 ? '#F6EFE8' : '#C3202F', 8);
    else metal.cylinder(0.03, 0.05, 1.5, x, WALK + 0.75, z, '#2A161C', 8);
    metal.cylinder(0.06, 0.08, 0.12, x, WALK + 0.06, z, '#2A161C', 8);
    lit.add(new THREE.SphereGeometry(0.11, 14, 10), '#FFD29A', [x, WALK + 1.58, z], 0, 2.1);
  };
  LAMPS.forEach(([x, z]) => lamp(x, z));
  metal.cylinder(0.05, 0.06, 0.2, 0, WALK + 0.1, 2.85, '#C23A3A', 10);
  metal.cylinder(0.02, 0.055, 0.06, 0, WALK + 0.23, 2.85, '#C23A3A', 10);
  metal.box(0.18, 0.05, 0.05, 0, WALK + 0.14, 2.85, '#C23A3A');
  const signal = (x: number, z: number, dx: number) => {
    metal.cylinder(0.03, 0.04, 2, x, WALK + 1, z, '#3A2228', 8);
    metal.box(0.9, 0.03, 0.03, x + dx * 0.45, WALK + 1.97, z, '#3A2228');
    metal.box(0.13, 0.36, 0.13, x + dx * 0.85, WALK + 1.8, z, '#D9992E');
    lit.add(new THREE.SphereGeometry(0.035, 8, 8), '#FF4A3E', [x + dx * 0.85, WALK + 1.91, z + 0.06], 0, 2.6);
    lit.add(new THREE.SphereGeometry(0.035, 8, 8), '#5A3420', [x + dx * 0.85, WALK + 1.8, z + 0.06]);
    lit.add(new THREE.SphereGeometry(0.035, 8, 8), '#2C4A3A', [x + dx * 0.85, WALK + 1.69, z + 0.06]);
  };
  signal(FAR.x + 0.2, CURB.z - 0.2, -1);
  signal(CURB.x - 0.2, -0.75, 1);

  return {
    walls: walls.build(), stone: stone.build(), metal: metal.build(), lit: lit.build(), glass: glass.build(), wood: wood.build(),
    paintwork: paintwork.build(), towers: towers.build(), marks: marks.build(),
    ...(snow ? { drifts: drifts.build() } : { leaves: leaves.build() }),
  };
}

// Built once per look: coming back home only uploads it again.
const cities = new Map<boolean, ReturnType<typeof buildCity>>();
const cityFor = (snow: boolean) => {
  if (!cities.has(snow)) cities.set(snow, buildCity(snow));
  return cities.get(snow)!;
};

const towerWindows = () => {
  const texture = paint(256, 256, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 12; y += 1) for (let x = 0; x < 12; x += 1) {
      if (random() > 0.4) continue;
      ctx.fillStyle = pick(LIT);
      ctx.globalAlpha = 0.35 + random() * 0.65;
      ctx.fillRect(x * 21.33 + 6, y * 21.33 + 5, 9, 12);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.28, 0.28);
  return texture;
};

const neon = (text: string, color: string, vertical = false) => paint(vertical ? 128 : 512, vertical ? 512 : 160, (ctx) => {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = '#1E0A12';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 7;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.font = `700 ${vertical ? 82 : 96}px "Manrope", "Helvetica Neue", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (vertical) [...text].forEach((letter, i) => ctx.fillText(letter, width / 2, 66 + ((height - 124) / (text.length - 1)) * i));
  else ctx.fillText(text, width / 2, height / 2 + 5);
});

export function Neon({ text, color, at, size, turn = 0, vertical }: { text: string; color: string; at: [number, number, number]; size: [number, number]; turn?: number; vertical?: boolean }) {
  const map = useMemo(() => neon(text, color, vertical), [text, color, vertical]);
  return (
    <mesh position={at} rotation={[0, turn, 0]} raycast={() => null}>
      <boxGeometry args={[size[0], size[1], 0.06]} />
      <meshBasicMaterial map={map} color={[1.9, 1.9, 1.9]} />
    </mesh>
  );
}

/* ---------- Cars ---------- */

function buildCar(color: string, taxi: boolean) {
  const body = new Batch();
  const lights = new Batch();
  const profile = (points: [number, number][]) => { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
  const extrude = (shape: THREE.Shape, width: number, bevel: number) => new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1 }).translate(0, 0, -(width - bevel * 2) / 2);
  body.add(extrude(profile([[-0.78, 0.15], [-0.76, 0.34], [-0.42, 0.39], [0.42, 0.39], [0.76, 0.33], [0.8, 0.15]]), 0.7, 0.04), color);
  body.add(extrude(profile([[-0.5, 0.38], [-0.33, 0.6], [0.16, 0.6], [0.42, 0.38]]), 0.6, 0.035), '#22121A');
  body.add(extrude(profile([[-0.33, 0.6], [-0.3, 0.625], [0.13, 0.625], [0.16, 0.6]]), 0.58, 0.02), color);
  for (const x of [-0.47, 0.49]) for (const z of [-0.33, 0.33]) {
    body.add(new THREE.CylinderGeometry(0.135, 0.135, 0.1, 18).rotateX(Math.PI / 2), '#140A0E', [x, 0.135, z]);
    body.add(new THREE.CylinderGeometry(0.07, 0.07, 0.11, 12).rotateX(Math.PI / 2), '#C9B8B4', [x, 0.135, z]);
  }
  body.box(1.5, 0.04, 0.72, 0, 0.15, 0, '#1E1016');
  for (const z of [-0.25, 0.25]) {
    lights.box(0.03, 0.07, 0.13, 0.835, 0.28, z, '#FFE9C8', 3);
    lights.box(0.03, 0.06, 0.13, -0.815, 0.29, z, '#FF3B32', 2.4);
  }
  if (taxi) {
    lights.box(0.1, 0.08, 0.26, -0.08, 0.7, 0, '#FFD98A', 1.8);
    for (let i = 0; i < 12; i += 1) body.box(0.06, 0.035, 0.706, -0.33 + i * 0.06, 0.3 + (i % 2) * 0.035, 0, '#1A0D12');
  }
  return { body: body.build(), lights: lights.build() };
}

// Two flows that alternate like the lights at the crossing, so they never meet.
const CYCLE = 17;
type Drive = { color: string; taxi?: boolean; axis: 'x' | 'z'; dir: 1 | -1; start: number };
const DRIVES: Drive[] = [
  { color: '#F2B21F', taxi: true, axis: 'x', dir: 1, start: 0 },
  { color: '#2F7F78', axis: 'x', dir: -1, start: 0.9 },
  { color: '#C8374A', axis: 'x', dir: 1, start: 1.5 },
  { color: '#F2B21F', taxi: true, axis: 'z', dir: 1, start: 8.6 },
  { color: '#E9DCCB', axis: 'z', dir: -1, start: 9.2 },
];
const PARKED: { color: string; taxi?: boolean; at: [number, number]; turn: number }[] = [
  { color: '#8A4A7C', at: [-4.6, 3.66], turn: 0 },
  { color: '#D9703A', at: [-7.2, 3.66], turn: 0 },
  { color: '#F2B21F', taxi: true, at: [7.66, -1.9], turn: Math.PI / 2 },
  { color: '#3F7F6E', at: [4.14, -4.4], turn: -Math.PI / 2 },
];
const SPAN = 26;
const CROSS_SECONDS = 9;

function Cars() {
  const moving = useRef<(THREE.Group | null)[]>([]);
  const paintMaterial = useMemo(() => enhance(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.25, envMapIntensity: 1.5 }), { rim: 0.6 }), []);
  const lightMaterial = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const models = useMemo(() => {
    const cache = new Map<string, ReturnType<typeof buildCar>>();
    [...DRIVES, ...PARKED].forEach(({ color, taxi }) => { if (!cache.has(color)) cache.set(color, buildCar(color, Boolean(taxi))); });
    return cache;
  }, []);
  useEffect(() => () => { models.forEach((m) => { m.body.dispose(); m.lights.dispose(); }); paintMaterial.dispose(); lightMaterial.dispose(); }, [models, paintMaterial, lightMaterial]);
  useFrame(({ clock }) => {
    DRIVES.forEach((drive, i) => {
      const car = moving.current[i];
      if (!car) return;
      // With reduced motion the traffic is a still picture.
      const t = STILL ? 4 : (((clock.elapsedTime + 3 - drive.start) % CYCLE) + CYCLE) % CYCLE;
      car.visible = t < CROSS_SECONDS;
      const along = (t / CROSS_SECONDS - 0.5) * 2 * SPAN * drive.dir;
      const right = drive.axis === 'x' ? drive.dir : -drive.dir;
      if (drive.axis === 'x') car.position.set(along, ROAD, 5.2 + right * 0.82);
      else car.position.set(5.9 + right * 0.85, ROAD, along);
    });
  });
  const model = (color: string) => (
    <>
      <mesh geometry={models.get(color)!.body} material={paintMaterial} castShadow raycast={() => null} />
      <mesh geometry={models.get(color)!.lights} material={lightMaterial} raycast={() => null} />
    </>
  );
  return (
    <>
      {DRIVES.map((drive, i) => (
        <group key={i} ref={(el) => { moving.current[i] = el; }} rotation={[0, drive.axis === 'x' ? (drive.dir > 0 ? 0 : Math.PI) : drive.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>{model(drive.color)}</group>
      ))}
      {PARKED.map((car, i) => <group key={i} position={[car.at[0], ROAD, car.at[1]]} rotation={[0, car.turn, 0]}>{model(car.color)}</group>)}
    </>
  );
}

/* ---------- Fountain ---------- */

const CAUSTICS = `
  uniform float uTime;
  varying vec2 vPlace;
  varying vec3 vWorld;
  float caustic(vec2 p) {
    p = mod(p * 6.2832, 6.2832) - 250.0;
    vec2 i = p;
    float c = 1.0;
    for (int n = 0; n < 4; n++) {
      float t = uTime * 0.55 * (1.0 - 3.5 / float(n + 1));
      i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
    }
    c = 1.17 - pow(c / 4.0, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 1.0);
  }`;
const PLACE_VERTEX = 'varying vec2 vPlace; varying vec3 vWorld; void main() { vPlace = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
// Pool: the tiled floor is seen through moving water, with caustics on it and a fresnel sheen on top.
const WATER_FRAGMENT = `${CAUSTICS}
  void main() {
    vec3 look = normalize(cameraPosition - vWorld);
    vec2 wave = vec2(sin(vPlace.x * 34.0 + uTime * 2.1) + sin(vPlace.y * 23.0 - uTime * 1.6), cos(vPlace.y * 31.0 + uTime * 1.8) + cos(vPlace.x * 21.0 + uTime * 1.3)) * 0.012;
    vec2 bed = vPlace + wave - vec2(look.x, -look.z) * 0.08;
    vec2 tile = abs(fract(bed * 9.0) - 0.5);
    float grout = smoothstep(0.4, 0.48, max(tile.x, tile.y));
    vec3 color = mix(vec3(0.05, 0.3, 0.29), vec3(0.02, 0.13, 0.14), grout);
    color += vec3(1.0, 0.82, 0.56) * (caustic(bed * 1.5) + 0.6 * caustic(bed * 2.3 + 0.37)) * 1.5;
    vec3 normal = normalize(vec3(wave.x * 9.0, 1.0, wave.y * 9.0));
    float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(normal, look), 0.0), 5.0);
    color = mix(color, vec3(0.55, 0.26, 0.24), fresnel);
    gl_FragColor = vec4(color, 1.0);
  }`;
// The same light thrown by the water on the pavement around it.
const SPILL_FRAGMENT = `${CAUSTICS}
  void main() {
    float r = length(vPlace);
    float mask = smoothstep(0.5, 0.58, r) * (1.0 - smoothstep(0.62, 1.25, r));
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.45) * caustic(vPlace * 0.9) * mask * 0.85, 1.0);
  }`;

function Fountain() {
  const time = useMemo(() => ({ value: 0 }), []);
  const water = useMemo(() => new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: WATER_FRAGMENT, uniforms: { uTime: time } }), [time]);
  const spill = useMemo(() => new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: SPILL_FRAGMENT, uniforms: { uTime: time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [time]);
  const basin = useMemo(() => {
    const rim = [[0.45, 0], [0.56, 0], [0.56, 0.05], [0.52, 0.08], [0.52, 0.2], [0.57, 0.23], [0.57, 0.27], [0.46, 0.27], [0.45, 0.24], [0.45, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const cup = [[0, 0], [0.09, 0], [0.05, 0.12], [0.05, 0.4], [0.2, 0.47], [0.21, 0.5], [0.05, 0.47], [0.03, 0.56], [0, 0.57]].map(([x, y]) => new THREE.Vector2(x, y));
    return new Batch().add(new THREE.LatheGeometry(rim, 36), '#EAD8C6').add(new THREE.LatheGeometry(cup, 24), '#EAD8C6').build();
  }, []);
  const jets = useMemo(() => {
    const batch = new Batch();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const point = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      batch.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(point(0.02, 0.55), point(0.2, 0.86), point(0.33, 0.21)), 14, 0.009, 5), '#FFE2C4');
    }
    return batch.build();
  }, []);
  const marble = useMemo(() => enhance(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), { sss: 0.7 }), []);
  useEffect(() => () => { water.dispose(); spill.dispose(); basin.dispose(); jets.dispose(); marble.dispose(); }, [water, spill, basin, jets, marble]);
  useFrame((_, dt) => { if (!STILL) time.value += Math.min(dt, 0.1); });
  return (
    <group position={FOUNTAIN}>
      <mesh geometry={basin} material={marble} castShadow receiveShadow />
      <mesh material={water} position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.455, 36]} /></mesh>
      <mesh material={spill} position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><circleGeometry args={[1.25, 36]} /></mesh>
      <mesh geometry={jets}><meshBasicMaterial vertexColors transparent opacity={0.55} depthWrite={false} /></mesh>
    </group>
  );
}

/* ---------- Street ---------- */

// Outside the component: a new array at each render would rebuild the reflection from scratch.
const ROAD_BLUR: [number, number] = [220, 60];

export function City({ snow }: { snow: boolean }) {
  const parts = useMemo(() => cityFor(snow), [snow]);
  const windows = useMemo(towerWindows, []);
  const wet = useMemo(asphalt, []);
  const materials = useMemo(() => {
    const plain = { vertexColors: true };
    return {
      walls: enhance(new THREE.MeshStandardMaterial({ ...plain, ...brick(), aoMapIntensity: 1 })),
      stone: enhance(new THREE.MeshStandardMaterial({ ...plain, ...concrete() }), { rim: 0.12 }),
      metal: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.5, metalness: 0.35 }), { rim: 0.4 }),
      lit: new THREE.MeshBasicMaterial(plain),
      glass: plainly({ ...plain, roughness: 0.1, metalness: 0.6 }),
      wood: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.85 })),
      paintwork: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.5 })),
      towers: new THREE.MeshStandardMaterial({ ...plain, roughness: 0.9, emissive: '#FFFFFF', emissiveMap: windows, emissiveIntensity: 0.9 }),
      leaves: enhance(new THREE.MeshStandardMaterial({ ...plain, roughness: 0.8 }), { rim: 0.5, sss: 1.6 }),
      drifts: enhance(new THREE.MeshStandardMaterial({ ...plain, ...snowfield() }), { rim: 0.22, rimColor: '#FFE3DC', sss: 0.35 }),
      marks: new THREE.MeshStandardMaterial({ ...plain, roughness: 0.7, transparent: true, opacity: snow ? 0.35 : 0.62, depthWrite: false }),
    };
  }, [windows, snow]);
  useEffect(() => () => { Object.values(parts).forEach((g) => g.dispose()); }, [parts]);
  useEffect(() => () => { Object.values(materials).forEach((m) => m.dispose()); }, [materials]);
  const cast = ['walls', 'metal', 'wood', 'leaves', 'paintwork'];
  const receive = ['walls', 'stone', 'paintwork', 'marks', 'drifts'];
  return (
    <>
      {(Object.entries(parts) as [keyof typeof materials, THREE.BufferGeometry][]).map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={materials[key]} castShadow={cast.includes(key)} receiveShadow={receive.includes(key)} raycast={() => null} />
      ))}
      {/* Wet road: a planar reflection, sharp in the puddles and blurred on the rough asphalt. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD, 0]} receiveShadow raycast={() => null}>
        <planeGeometry args={[80, 80]} />
        <MeshReflectorMaterial
          resolution={512} blur={ROAD_BLUR} mixBlur={1} mixStrength={3.4} mixContrast={1} mirror={0.55} depthScale={0}
          map={wet.map} normalMap={wet.normalMap} roughnessMap={wet.roughnessMap} color={snow ? '#8C8A92' : '#5C5660'} roughness={1} metalness={0.1}
          map-repeat={[16, 16]} normalMap-repeat={[16, 16]} roughnessMap-repeat={[16, 16]}
        />
      </mesh>
      <Neon text="HOTEL" color="#FF8A6B" at={[-4.42, 2.9, 1.42]} size={[0.34, 1.3]} turn={Math.PI / 2} vertical />
      <Neon text="PIZZA" color="#FFB44F" at={[-5.75, 0.98, 1.36]} size={[1.1, 0.32]} />
      <Neon text="JAZZ" color="#F07A9A" at={[2.5, 2.1, -4.7]} size={[0.32, 1.2]} vertical />
      <Neon text="DINER" color="#FF8A6B" at={[9.36, 1, 0.4]} size={[1.3, 0.34]} turn={-Math.PI / 2} />
      <AirClock />
      {!snow && <Foliage trees={TREES} base={WALK} />}
      <LightCones lamps={CONES} base={WALK} />
      <Steam />
      {!snow && <Petals />}
      <Cars />
      <Fountain />
    </>
  );
}
