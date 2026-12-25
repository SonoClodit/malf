import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { sounds } from '../lib/sfx';
import { buildBud, buildSeam, buildSpeaker, buildTray, patch, SEAT } from './bud';
import { STILL } from './motion';
import { Warm } from './Warm';

// The first gift: a parcel to untie and tear open, the charging case with its magnetic lid, the two AirPods.
// Sizes follow the real ones: case 50.1 x 46.2 x 21.2 mm, 25 mm = 1 unit.

export type Phase = 'ribbon' | 'paper' | 'case' | 'buds' | 'worn';
// Written by the pointer handlers of the screen, read here at every frame.
export type Gesture = { active: boolean; dx: number; dy: number; started: number; auto: boolean };

const v1 = new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;
const smooth = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const easeOut = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;

/* ---------- Shapes ---------- */

type Ring = [y: number, a: number, b: number, cx?: number, cz?: number];
const SIDES = 72;
// Joins horizontal rings into one smooth skin. square = 2 is an ellipse, more is closer to a rounded rectangle.
function skin(rings: Ring[], square = 2) {
  const position: number[] = [];
  const index: number[] = [];
  rings.forEach(([y, a, b, cx = 0, cz = 0], r) => {
    for (let i = 0; i < SIDES; i += 1) {
      const t = (i / SIDES) * Math.PI * 2;
      const c = Math.cos(t);
      const s = Math.sin(t);
      position.push(cx + a * Math.sign(c) * Math.abs(c) ** (2 / square), y, cz + b * Math.sign(s) * Math.abs(s) ** (2 / square));
      if (r === 0) continue;
      const j = (i + 1) % SIDES;
      const low = (r - 1) * SIDES;
      const high = r * SIDES;
      index.push(low + i, high + i, low + j, low + j, high + i, high + j);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const CASE = { a: 1, b: 0.424, h: 0.925, split: 0.36 };
const PIVOT_Z = -CASE.b * 0.86;
const contour = (y: number, scale = 1): Ring => {
  const k = Math.min(1, Math.abs(y / CASE.h));
  return [y, CASE.a * scale * (1 - k ** 3.5) ** (1 / 3.5), CASE.b * scale * (1 - k ** 2.7) ** (1 / 2.7)];
};
const levels = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => {
  // denser towards the poles, where the profile turns fastest
  const angle = (y: number) => Math.asin(Math.sign(y) * Math.min(1, Math.abs(y / CASE.h)) ** 1.4);
  const t = angle(from) + (angle(to) - angle(from)) * (i / n);
  return CASE.h * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** (1 / 1.4);
});
const buildBody = () => {
  const y = CASE.split;
  const [, a, b] = contour(y);
  const lip = (s: number, at: number): Ring => [at, a - s, b - s];
  return skin([...levels(-CASE.h, y - 0.012, 26).map((l) => contour(l)), lip(0.004, y - 0.003), lip(0.014, y), lip(0.046, y), lip(0.056, y - 0.006), lip(0.06, y - 0.03), lip(0.064, y - 0.1)], 2.7);
};
const buildLid = () => {
  const y = CASE.split;
  const [, a, b] = contour(y);
  const lip = (s: number, at: number): Ring => [at, a - s, b - s];
  const inner = levels(CASE.h, y, 14).map((l): Ring => { const [, ia, ib] = contour(l); return [y + (l - y) * 0.92 + 0.004, Math.max(0, ia - 0.066), Math.max(0, ib - 0.066)]; });
  return skin([...inner, lip(0.06, y + 0.006), lip(0.05, y + 0.004), lip(0.014, y + 0.004), lip(0.004, y + 0.007), ...levels(y + 0.016, CASE.h, 20).map((l) => contour(l))], 2.7);
};
// The shallow finger notch across the opening line, half on the body and half on the lid.
function buildNotch(upper: boolean) {
  const W = 0.45;
  const R = 0.064;
  const nx = 60;
  const ny = 10;
  const front = (x: number, y: number) => { const [, a, b] = contour(y); return b * (1 - Math.abs(x / a) ** 2.7) ** (1 / 2.7); };
  const depth = (x: number, y: number) => smooth((R - Math.hypot(Math.max(Math.abs(x) - W + R, 0), y - CASE.split)) / (R * 0.55)) * 0.03;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= ny; j += 1) for (let i = 0; i <= nx; i += 1) {
    const x = (i / nx - 0.5) * 2 * W;
    const y = CASE.split + (upper ? 0.008 + (j / ny) * (R - 0.008) : -0.004 - (1 - j / ny) * (R - 0.004));
    const e = 0.004;
    const f = (u: number, v: number) => front(u, v) - depth(u, v);
    v1.set(f(x - e, y) - f(x + e, y), f(x, y - e) - f(x, y + e), 2 * e).normalize();
    position.push(x, y, front(x, y) + 0.003);
    normal.push(v1.x, v1.y, v1.z);
    if (i < nx && j < ny) { const k = j * (nx + 1) + i; index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

// Fine metal mesh for the grilles, and the small letter on the stem.
function drawTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const meshTexture = () => drawTexture(256, (ctx) => {
  ctx.fillStyle = '#0B0B0D';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#7C7C84';
  ctx.lineWidth = 5;
  for (let i = -256; i < 512; i += 21.33) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 256, 256); ctx.moveTo(i + 256, 0); ctx.lineTo(i, 256); ctx.stroke(); }
});
const letterTexture = (letter: string) => drawTexture(128, (ctx) => {
  ctx.font = '300 112px -apple-system, "Helvetica Neue", Manrope, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8E8E93';
  ctx.fillText(letter, 64, 68);
});

const BOX = { w: 2.5, h: 2.3, d: 1.2 };
const ROLL = 0.26;

// Wrapping paper: ivory with small gold stars, white on the inside.
function paperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#A32A3E';
  ctx.fillRect(0, 0, 256, 256);
  const star = (x: number, y: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) { const l = i % 2 ? r * 0.34 : r; ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * l, y + Math.sin((i * Math.PI) / 4) * l); }
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#F0C987';
  star(64, 64, 24); star(192, 192, 24);
  ctx.fillStyle = '#F9EBD8';
  star(192, 62, 9); star(64, 194, 9); star(128, 128, 5); star(0, 0, 5); star(256, 0, 5); star(0, 256, 5); star(256, 256, 5);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const tornEdge = (y: number) => 0.1 * Math.sin(y * 4.1 + 0.6) + 0.05 * Math.sin(y * 13) + 0.028 * Math.sin(y * 37 + 1);

const COLS = 26;
const ROWS = 34;
// Half of the front sheet, from its outer edge to the jagged tear in the middle.
function buildSheet(side: 1 | -1) {
  const geometry = new THREE.PlaneGeometry(1, 1, COLS, ROWS);
  const flat = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) {
    const u = side > 0 ? 1 - uv.getX(i) : uv.getX(i);
    const y = (uv.getY(i) - 0.5) * BOX.h;
    const width = BOX.w / 2 + side * -tornEdge(y);
    flat[i * 2] = u * width;
    flat[i * 2 + 1] = y;
    uv.setXY(i, side * (BOX.w / 2 - u * width) / 1.1, y / 1.1);
  }
  return { geometry, flat, side };
}
// Peels the sheet: past the line it rolls over a cylinder, like paper pulled by a hand.
function curl({ geometry, flat, side }: ReturnType<typeof buildSheet>, amount: number) {
  const p = geometry.getAttribute('position') as THREE.BufferAttribute;
  const line = (BOX.w / 2 + 0.25) * (1 - amount);
  for (let i = 0; i < p.count; i += 1) {
    const y = flat[i * 2 + 1];
    const over = flat[i * 2] - line - y * 0.12;
    const angle = Math.max(0, over) / ROLL;
    const u = over > 0 ? flat[i * 2] - over + Math.sin(angle) * ROLL : flat[i * 2];
    p.setXYZ(i, side * (BOX.w / 2 - u), y, over > 0 ? (1 - Math.cos(angle)) * ROLL + angle * 0.006 : 0);
  }
  p.needsUpdate = true;
  geometry.computeVertexNormals();
}

function strip(points: [number, number, number][], width: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const position: number[] = [];
  const index: number[] = [];
  curve.getPoints(40).forEach((p, i) => {
    position.push(p.x, p.y, p.z - width / 2, p.x, p.y, p.z + width / 2);
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/* ---------- Scene ---------- */

const STEM_Z = -0.215;
const VISIBLE = { w: 3.5, h: 6.1 };
const WORDS = 300; // pixels kept free for the bar at the top and the words below
const FOV = 28;
const OPEN = 1.88;
const SCRAPS = 46;

const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const e1 = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();

export const makeShapes = () => ({
  body: buildBody(),
  lid: buildLid(),
  bud: buildBud(),
  seam: buildSeam(),
  tray: (() => { const [, a, b] = contour(CASE.split); return buildTray(a - 0.056, b - 0.056, CASE.split - 0.045); })(),
  notch: [buildNotch(false), buildNotch(true)],
  speaker: buildSpeaker(),
  grilles: [patch([0, 0.335, 0], [0, 0, 1], 0.127, 0.258), patch([-0.11, 0.48, 0.17], [0.24, -1, -0.62], 0.29, 0.07, 0.14)],
  sensor: patch([-0.018, 0.26, 0.3], [0.05, 0, -1], 0.145, 0.098, -0.7),
  ring: patch([0, -0.555, -0.3], [0, 0, 1], 0.108, 0.062),
  mic: patch([0, -0.555, -0.3], [0, 0, 1], 0.068, 0.028, 0, 0.005),
  pads: [-1, 1].map((x) => patch([x * 0.08, -0.555, STEM_Z + 0.06], [-x, 0, -0.7], 0.05, 0.066)),
  letter: patch([0, -0.44, 0], [0, 0, -1], 0.085, 0.085),
  sheets: [buildSheet(-1), buildSheet(1)],
  loop: strip([[0, 0, 0], [0.22, 0.2, 0], [0.52, 0.27, 0], [0.62, 0.1, 0], [0.44, -0.03, 0], [0.2, -0.03, 0], [0, 0, 0]], 0.3),
});
export const makeMaterials = () => {
  const paper = new THREE.MeshPhysicalMaterial({ map: paperTexture(), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  paper.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.86, 0.8, 0.75);');
  };
  return {
    paper,
    white: new THREE.MeshPhysicalMaterial({ color: '#FBFBFC', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
    shell: new THREE.MeshPhysicalMaterial({ color: '#FBFBFC', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, vertexColors: true }),
    line: new THREE.MeshBasicMaterial({ color: '#B4B4BA' }),
    dark: new THREE.MeshStandardMaterial({ color: '#17131A', roughness: 0.65 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#DCDCE0', roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide }),
    mesh: new THREE.MeshStandardMaterial({ map: meshTexture(), roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#0A0A0C', roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide }),
    letters: ['L', 'R'].map((letter) => new THREE.MeshBasicMaterial({ map: letterTexture(letter), transparent: true, side: THREE.DoubleSide })),
    led: new THREE.MeshBasicMaterial({ color: '#8CFFB0', transparent: true, opacity: 0, toneMapped: false }),
    satin: new THREE.MeshPhysicalMaterial({ color: '#F1C67C', roughness: 0.32, metalness: 0.35, sheen: 1, sheenColor: new THREE.Color('#FFF0CE'), side: THREE.DoubleSide }),
  };
};

type Shapes = ReturnType<typeof makeShapes>;
type Materials = ReturnType<typeof makeMaterials>;

export function Bud({ right, shapes, m }: { right: boolean; shapes: Shapes; m: Materials }) {
  return (
    <>
      <mesh geometry={shapes.bud} material={m.shell} />
      <mesh geometry={shapes.speaker} material={m.mesh} />
      {shapes.grilles.map((grille) => <mesh key={grille.uuid} geometry={grille} material={m.mesh} />)}
      <mesh geometry={shapes.sensor} material={m.glass} />
      <mesh geometry={shapes.seam} material={m.line} />
      <mesh geometry={shapes.ring} material={m.chrome} />
      <mesh geometry={shapes.mic} material={m.glass} />
      {shapes.pads.map((pad) => <mesh key={pad.uuid} geometry={pad} material={m.chrome} />)}
      <mesh geometry={shapes.letter} material={m.letters[right ? 1 : 0]} scale={[right ? -1 : 1, 1, 1]} />
    </>
  );
}

function Stage({ phase, onPhase, gesture, onWorn }: { phase: Phase; onPhase: (next: Phase) => void; gesture: RefObject<Gesture>; onWorn: () => void }) {
  const shapes = useMemo(makeShapes, []);
  const m = useMemo(makeMaterials, []);
  useEffect(() => () => {
    const { sheets, ...rest } = shapes;
    [...Object.values(rest).flat(), ...sheets.map((sheet) => sheet.geometry)].forEach((g) => g.dispose());
    m.paper.map?.dispose();
    m.mesh.map?.dispose();
    m.letters.forEach((material) => material.map?.dispose());
    Object.values(m).flat().forEach((material) => material.dispose());
  }, [shapes, m]);

  const all = useRef<THREE.Group>(null);
  const ribbon = useRef<THREE.Group>(null);
  const loops = useRef<(THREE.Mesh | null)[]>([]);
  const tails = useRef<(THREE.Mesh | null)[]>([]);
  const knot = useRef<THREE.Mesh>(null);
  const sheets = useRef<(THREE.Mesh | null)[]>([]);
  const walls = useRef<(THREE.Group | null)[]>([]);
  const box = useRef<THREE.Group>(null);
  const caseGroup = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const buds = useRef<(THREE.Group | null)[]>([]);
  const scraps = useRef<THREE.InstancedMesh>(null);
  const bits = useMemo(() => Array.from({ length: SCRAPS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: Math.random() * 6, s: 0.04 + Math.random() * 0.07 })), []);

  const s = useRef({
    pull: 0, untied: 0, tear: [0, 0], torn: 0, gesture: 0, away: [0, 0], burst: 0, reveal: 0,
    angle: 0, speed: 0, grab: 0, held: false, released: false, opened: 0, kick: 0, kickSpeed: 0, tilt: 0, buds: 0, worn: 0, done: false,
  });

  const throwScraps = (x: number, count: number) => {
    let left = count;
    for (const bit of bits) {
      if (left <= 0) break;
      if (bit.p.y > -5) continue;
      bit.p.set(x * Math.random(), (Math.random() - 0.5) * BOX.h, 0.7);
      bit.v.set((Math.random() - 0.3) * 2.6 * Math.sign(x || 1), 0.6 + Math.random() * 2.4, 0.6 + Math.random() * 1.6);
      left -= 1;
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const g = gesture.current;
    const c = s.current;
    const view = state.size.height / (2 * Math.tan((FOV * Math.PI) / 360));
    const camera = state.camera as THREE.PerspectiveCamera;
    // Fit: the parcel fills the width on a phone, and always leaves the lower third to the words.
    const room = Math.max(120, state.size.height - WORDS);
    const height = Math.max(VISIBLE.h, VISIBLE.w / camera.aspect, (state.size.height * 4.1) / room);
    const distance = height / (2 * Math.tan((FOV * Math.PI) / 360));
    const middle = -0.79 - (height - VISIBLE.h) * 0.24;
    camera.position.set(0, middle + 0.5, distance);
    camera.lookAt(0, middle, 0);
    const unit = view / distance; // pixels per unit
    const fresh = g.started !== c.gesture;
    if (fresh) c.gesture = g.started;
    const travel = Math.hypot(g.dx, g.dy);

    /* 1. the bow: it follows the finger, and comes undone past half way */
    if (phase === 'ribbon') {
      if (g.auto) c.pull = Math.min(1, c.pull + dt * 1.8);
      else if (g.active && c.untied === 0) c.pull += (clamp(travel / 150, 0, 1) - c.pull) * (1 - Math.exp(-dt * 22));
      else if (c.pull > 0.5) c.pull = Math.min(1, c.pull + dt * 3);
      else c.pull *= Math.exp(-dt * 9);
      if (c.pull > 0.985) { c.pull = 1; c.untied = 0.001; c.held = true; g.auto = false; sounds.ribbon(); onPhase('paper'); }
    }
    if (c.untied > 0) c.untied = Math.min(1.4, c.untied + dt);
    if (ribbon.current) {
      const pull = c.pull;
      const wiggle = phase === 'ribbon' && !g.active && !STILL ? Math.max(0, Math.sin(time * 2.2)) ** 6 * 0.09 : 0;
      loops.current.forEach((loop, i) => {
        if (!loop) return;
        const size = Math.max(0.001, 1 - pull * (i ? 1 : 0.92));
        loop.scale.set((i ? 1 : -1) * size * 1.12, size * (1.1 + wiggle), 1);
        loop.rotation.set(0.85, 0, (i ? 1 : -1) * (0.12 + wiggle));
      });
      tails.current.forEach((tail, i) => {
        if (!tail) return;
        const long = i ? 1 + pull * 2.1 : Math.max(0.05, 1 - pull * 0.8);
        tail.scale.set(i ? 1 : -1, long + wiggle * 0.6, 1);
        tail.rotation.z = i ? (g.active ? clamp(g.dx / 260, -0.9, 0.9) * pull : 0) + 0.22 * (1 - pull) : -0.22;
      });
      knot.current?.scale.setScalar(Math.max(0.001, 1 - smooth((pull - 0.6) / 0.4)));
      const u = c.untied;
      ribbon.current.visible = u < 1.3;
      ribbon.current.position.set(u * 0.5, -5.2 * u * u, u * 0.7);
      ribbon.current.rotation.set(u * 0.5, 0, -u * 0.8);
    }

    /* 2. the paper: two sheets, one swipe each, then the box falls open */
    const target = c.torn;
    if (phase === 'paper' && target < 2) {
      if (g.auto) c.tear[target] = Math.min(1, c.tear[target] + dt * 1.4);
      else if (g.active && !c.held && c.untied > 0.15) c.tear[target] += (Math.max(c.tear[target], clamp(travel / (BOX.w * 0.42 * unit), 0, 1)) - c.tear[target]) * (1 - Math.exp(-dt * 20));
      else if (!g.active) c.tear[target] = c.tear[target] > 0.4 ? Math.min(1, c.tear[target] + dt * 3) : c.tear[target] * Math.exp(-dt * 7);
      if (c.tear[target] > 0.985) {
        c.tear[target] = 1;
        c.torn += 1;
        c.held = true; // every step asks for a new touch
        sounds.tear();
        throwScraps(target ? 1 : -1, SCRAPS / 2);
      }
    }
    if (!g.active) c.held = false;
    sheets.current.forEach((mesh, i) => {
      if (!mesh) return;
      if (c.torn > i) c.away[i] += dt;
      const a = c.away[i];
      mesh.visible = a < 1.5;
      if (a < 0.4) curl(shapes.sheets[i], smooth(c.tear[i]) * 0.94);
      const side = shapes.sheets[i].side;
      mesh.position.set(side * a * 2.6, 0.9 * a - 3.6 * a * a, BOX.d / 2 + 0.012 + a * 1.8);
      mesh.rotation.set(a * 1.2, side * a * 1.4, -side * a * 1.6);
    });
    if (c.torn === 2 && c.away[1] > 0.35) {
      if (c.burst === 0) { sounds.ribbon(); g.auto = false; onPhase('case'); }
      c.burst = Math.min(1.6, c.burst + dt);
    }
    const b = c.burst;
    walls.current.forEach((wall, i) => {
      if (!wall) return;
      const open = easeOut(b / 0.8) * 1.75;
      wall.rotation.set(i === 2 ? -open : i === 3 ? open : 0, i === 0 ? -open : i === 1 ? open : 0, 0);
    });
    if (box.current) {
      box.current.visible = b < 1.5;
      box.current.position.set(0, -6 * Math.max(0, b - 0.35) ** 2, -b * 1.6);
    }
    if (scraps.current) {
      bits.forEach((bit, i) => {
        bit.v.y -= dt * 5.5;
        bit.v.multiplyScalar(Math.exp(-dt * 1.1));
        bit.p.addScaledVector(bit.v, dt);
        bit.r += dt * 5;
        dummy.position.copy(bit.p);
        dummy.rotation.set(bit.r, bit.r * 0.7, i);
        dummy.scale.set(bit.s, bit.s * 0.7, 1);
        dummy.updateMatrix();
        scraps.current!.setMatrixAt(i, dummy.matrix);
      });
      scraps.current.instanceMatrix.needsUpdate = true;
    }

    /* 3. the lid. The finger pulls on it through a spring; a short-range magnet holds it shut, then lets go all at
       once; past the middle the hinge finishes the movement by itself and the lid bounces on its stop. */
    if (b > 0) c.reveal = Math.min(1, c.reveal + dt / 1.5);
    const ready = phase === 'case' && c.reveal > 0.75;
    if (ready && c.opened === 0) {
      if (fresh) c.grab = c.angle;
      const pulling = g.active && !c.held;
      const wanted = g.auto ? OPEN : clamp(c.grab - g.dy / 105, 0, OPEN);
      const steps = 8;
      const h = dt / steps;
      for (let i = 0; i < steps; i += 1) {
        const finger = pulling || g.auto ? 230 * (wanted - c.angle) : 0;
        const magnet = -78 * Math.exp(-c.angle / 0.075);
        const hinge = c.angle < 0.78 ? -13 : 30;
        c.speed += (finger + magnet + hinge - c.speed * (pulling || g.auto ? 17 : 4)) * h;
        c.angle += c.speed * h;
        if (c.angle > 0.16 && !c.released) { c.released = true; c.kickSpeed += 1.5; sounds.release(); }
        if (c.angle <= 0) {
          if (c.speed < -1) { sounds.stop(0.7); c.kickSpeed -= 1.4; }
          c.angle = 0;
          c.speed = c.speed < -1 ? -c.speed * 0.18 : 0;
          c.released = false;
        }
        if (c.angle >= OPEN) {
          const hit = c.speed;
          c.angle = OPEN;
          c.speed = hit > 0.8 ? -hit * 0.26 : 0;
          if (hit > 0.8) { sounds.stop(clamp(hit / 9, 0.25, 1)); c.kickSpeed += hit * 0.22; }
          if (!g.active || hit <= 0.8) c.opened = 0.001;
        }
      }
    } else if (c.opened > 0) {
      c.speed += ((OPEN - c.angle) * 420 - c.speed * 16) * dt;
      c.angle = Math.min(OPEN, c.angle + c.speed * dt);
      c.opened += dt;
      if (phase === 'case' && c.opened > 0.45) { g.auto = false; onPhase('buds'); }
    }
    c.kickSpeed += (-c.kick * 190 - c.kickSpeed * 13) * dt;
    c.kick += c.kickSpeed * dt;
    if (lid.current) lid.current.rotation.x = -c.angle;
    m.led.opacity = smooth(c.opened * 3) * (0.75 + 0.25 * Math.sin(time * 2.4));

    if (phase === 'buds' || phase === 'worn') c.buds += dt;
    const out = c.buds;
    const leave = smooth((out - 0.95) / 1.2);
    if (caseGroup.current) {
      const r = easeOut(c.reveal);
      const float = STILL ? 0 : Math.sin(time * 1.3) * 0.035 * r;
      const strain = ready && !c.opened && g.active && !c.held && !c.released ? clamp(-g.dy / 90, 0, 1) : 0;
      c.tilt += ((c.opened > 0 ? 0.5 : 0.16) - c.tilt) * (1 - Math.exp(-dt * 4));
      caseGroup.current.position.set(0, -0.06 + float + strain * 0.05 - leave * 1.25, r * 0.45 - leave * 1.6);
      caseGroup.current.rotation.set(c.tilt * r - c.kick - strain * 0.05, (1 - r) * -Math.PI * 2 + (STILL ? 0 : Math.sin(time * 0.7) * 0.1 * r * (1 - leave)), 0);
      caseGroup.current.scale.setScalar(0.94 + r * 0.14 - leave * 0.2);
      caseGroup.current.updateMatrixWorld();
    }

    /* 4. the two AirPods rise one after the other, turn, and wait to be worn */
    if (phase === 'worn') c.worn += dt;
    const gone = c.worn > 0 ? smooth(c.worn / 0.8) : 0;
    buds.current.forEach((bud, i) => {
      if (!bud || !caseGroup.current) return;
      const side = i ? 1 : -1;
      const t = Math.max(0, out - i * 0.16);
      const up = smooth(t / 0.9);
      const go = smooth((t - 0.65) / 1.4);
      v1.set(side * SEAT.x, SEAT.y + up * 1.15, SEAT.z).applyMatrix4(caseGroup.current.matrix);
      const bob = STILL ? 0 : Math.sin(time * 1.5 + i * 1.4) * 0.05;
      v2.set(side * 0.8, 0.1 + bob, 1);
      v3.set(side * (height * camera.aspect * 0.5 + 0.7), 0.35, 2);
      bud.position.copy(v1.lerp(v2, go)).lerp(v3, gone);
      // The pose blends from the case to the air; the full turn is added on top. Blending the turn itself would jump
      // half way, where the shortest path between the two poses changes side.
      q1.copy(caseGroup.current.quaternion);
      q2.setFromEuler(e1.set(0.1, side * (0.12 + (STILL ? 0 : Math.sin(time * 0.7) * 0.42) - gone * 1.2), side * 0.1));
      bud.quaternion.copy(q1.slerp(q2, go)).multiply(q2.setFromAxisAngle(UP, side * (go - 1) * Math.PI * 2));
      const size = THREE.MathUtils.lerp(SEAT.scale * caseGroup.current.scale.x, 1.36, go) * (1 + gone * 0.3);
      bud.scale.set(-side * size, size, size);
    });
    if (c.worn > 0.8 && !c.done) { c.done = true; onWorn(); }

    if (all.current) {
      const idle = phase === 'ribbon' && !STILL ? 1 : 0;
      all.current.rotation.y = Math.sin(time * 0.6) * 0.16 * idle * (1 - c.pull);
      all.current.rotation.x = 0.06 * (1 - easeOut(b));
    }
  });

  const wall = (i: number, at: [number, number, number], turn: [number, number, number], size: [number, number], offset: [number, number, number]) => (
    <group key={i} ref={(el) => { walls.current[i] = el; }} position={at}>
      <mesh position={offset} rotation={turn} material={m.paper}><planeGeometry args={size} /></mesh>
    </group>
  );

  return (
    <group ref={all}>
      <group ref={box}>
        {wall(0, [-BOX.w / 2, 0, -BOX.d / 2], [0, -Math.PI / 2, 0], [BOX.d, BOX.h], [0, 0, BOX.d / 2])}
        {wall(1, [BOX.w / 2, 0, -BOX.d / 2], [0, Math.PI / 2, 0], [BOX.d, BOX.h], [0, 0, BOX.d / 2])}
        {wall(2, [0, BOX.h / 2, -BOX.d / 2], [-Math.PI / 2, 0, 0], [BOX.w, BOX.d], [0, 0, BOX.d / 2])}
        {wall(3, [0, -BOX.h / 2, -BOX.d / 2], [Math.PI / 2, 0, 0], [BOX.w, BOX.d], [0, 0, BOX.d / 2])}
        <mesh position={[0, 0, -BOX.d / 2]} rotation={[0, Math.PI, 0]} material={m.paper}><planeGeometry args={[BOX.w, BOX.h]} /></mesh>
      </group>
      {shapes.sheets.map((sheet, i) => <mesh key={sheet.side} ref={(el) => { sheets.current[i] = el; }} geometry={sheet.geometry} material={m.paper} frustumCulled={false} />)}

      <group ref={ribbon}>
        <mesh position={[0, 0, BOX.d / 2 + 0.03]} material={m.satin}><boxGeometry args={[0.26, BOX.h + 0.06, 0.012]} /></mesh>
        <mesh position={[0, 0, BOX.d / 2 + 0.024]} material={m.satin}><boxGeometry args={[BOX.w + 0.06, 0.26, 0.012]} /></mesh>
        <mesh position={[0, BOX.h / 2 + 0.03, 0]} material={m.satin}><boxGeometry args={[0.26, 0.012, BOX.d + 0.06]} /></mesh>
        {[-1, 1].map((side) => <mesh key={side} position={[side * (BOX.w / 2 + 0.03), 0, 0]} material={m.satin}><boxGeometry args={[0.012, 0.26, BOX.d + 0.06]} /></mesh>)}
        <group position={[0, 0, BOX.d / 2 + 0.17]}>
          {[0, 1].map((i) => <mesh key={i} ref={(el) => { loops.current[i] = el; }} geometry={shapes.loop} material={m.satin} />)}
          {[0, 1].map((i) => (
            <mesh key={i} ref={(el) => { tails.current[i] = el; }} material={m.satin} position={[0, -0.02, -0.06]}><TailShape /></mesh>
          ))}
          <mesh ref={knot} material={m.satin}><capsuleGeometry args={[0.1, 0.07, 8, 18]} /></mesh>
        </group>
      </group>

      <group ref={caseGroup}>
        <mesh geometry={shapes.body} material={m.white} />
        <mesh geometry={shapes.notch[0]} material={m.white} />
        <mesh geometry={shapes.tray} material={m.shell} />
        <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.dark}><planeGeometry args={[1.5, 0.46]} /></mesh>
        <mesh position={[0, 0.18, CASE.b + 0.001]} material={m.led}><circleGeometry args={[0.026, 20]} /></mesh>
        <mesh position={[0, CASE.split, -CASE.b * 0.955]} rotation={[0, 0, Math.PI / 2]} material={m.chrome}><cylinderGeometry args={[0.03, 0.03, 0.72, 16]} /></mesh>
        <mesh position={[0, -CASE.h + 0.012, 0]} material={m.dark}><boxGeometry args={[0.24, 0.03, 0.075]} /></mesh>
        <group ref={lid} position={[0, CASE.split, PIVOT_Z]}>
          <mesh geometry={shapes.lid} material={m.white} position={[0, -CASE.split, -PIVOT_Z]} />
          <mesh geometry={shapes.notch[1]} material={m.white} position={[0, -CASE.split, -PIVOT_Z]} />
        </group>
      </group>

      {[0, 1].map((i) => (
        <group key={i} ref={(el) => { buds.current[i] = el; }}>
          <Bud right={i === 1} shapes={shapes} m={m} />
        </group>
      ))}

      <instancedMesh ref={scraps} args={[undefined, undefined, SCRAPS]} material={m.paper} frustumCulled={false}><planeGeometry args={[1, 1]} /></instancedMesh>
    </group>
  );
}

// A ribbon end with its swallow-tail cut, hanging from the knot.
function TailShape() {
  const shape = useMemo(() => {
    const t = new THREE.Shape();
    t.moveTo(-0.07, 0); t.lineTo(0.07, 0); t.lineTo(0.26, -0.72); t.lineTo(0.13, -0.66); t.lineTo(0.03, -0.78);
    return t;
  }, []);
  return <shapeGeometry args={[shape]} />;
}

// Neutral product light: white softboxes over a grey room, so the shape reads in greys and not in pinks.
export function Studio() {
  return (
    <>
      <ambientLight intensity={0.28} color="#F4F4FA" />
      <directionalLight position={[-2.5, 5, 6]} intensity={1.25} color="#FFFFFF" />
      <directionalLight position={[5, 1.5, 2]} intensity={0.35} color="#FFE9DA" />
      <Environment frames={1} resolution={256}>
        <color attach="background" args={['#77777D']} />
        <Lightformer form="rect" intensity={3.2} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[6, 4, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2.4} position={[-5, 1.5, 1.5]} rotation={[0, Math.PI / 2, 0]} scale={[2, 7, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={1.8} position={[5, 1.5, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[1.4, 7, 1]} color="#FFF6F0" />
        <Lightformer form="rect" intensity={0.9} position={[0, 2, 6]} scale={[8, 4, 1]} color="#F3F3F7" />
        <Lightformer form="rect" intensity={0.35} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#55555C" />
      </Environment>
    </>
  );
}

// A constant element: rendered again at each step, it would rebuild its reflections while the AirPods are moving.
const STUDIO = <Studio />;

// `live` is false while the first page is on screen: the parcel is drawn once out of sight, then waits.
export default function AirPodsScene({ live, onShown, ...props }: { live: boolean; onShown: () => void; phase: Phase; onPhase: (next: Phase) => void; gesture: RefObject<Gesture>; onWorn: () => void }) {
  const [warm, setWarm] = useState(false);
  const [drawn, setDrawn] = useState(false);
  return (
    <Canvas frameloop={warm && (live || !drawn) ? 'always' : 'never'} dpr={[1, 2]} camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0, 14] }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.95 }}>
      {STUDIO}
      <Stage {...props} />
      <Warm onReady={() => setWarm(true)} onShown={() => { setDrawn(true); onShown(); }} />
    </Canvas>
  );
}
