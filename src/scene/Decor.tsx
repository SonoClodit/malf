import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Batch, paint } from './batch';
import type { AirKind, Look, Slot } from './looks';
import { metreUv } from './matter';
import { STILL } from './motion';
import { buildProp } from './props';
import { Growth, Pool, Wall, type Scenery } from './World';

// What a film brings into the room: the painted wall, the poster, the objects, what floats in the air.
// `dim` is how lit the room is, from 0 to 1: the change happens in the dark.

const SLOT: Record<Slot, { at: [number, number, number]; turn?: number; size?: number }> = {
  shelf: { at: [1.74, 1.06, 0.22] },
  shelfR: { at: [2.16, 1.06, 0.22] },
  desk: { at: [1.08, 0.76, 0.5], turn: 0.15 },
  chair: { at: [2.93, 0.45, 0.5], turn: -0.35 },
  table: { at: [1.5, 0.6, 2.36], size: 0.74 },
  left: { at: [1.16, 0, 1.3], turn: 0.4 },
  right: { at: [2.6, 0, 1.36], turn: -0.45 },
  front: { at: [1.98, 0, 0.84], turn: -0.12 },
  far: { at: [3.7, 0, 1.0], turn: -0.7 },
  bed: { at: [2.02, 0.57, 2.24], size: 0.84 },
  ceiling: { at: [1.75, 2.95, 1.3] },
};

/* ---------- The air ---------- */

type Kind = { n: number; size: number; fall: number; sway: number; spin: number; shine: number; twinkle: number; near: number; draw: (ctx: CanvasRenderingContext2D) => void };
const blob = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); ctx.fill(); };
const spark = (ctx: CanvasRenderingContext2D) => { const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.22, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); };
const petal = (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); ctx.moveTo(32, 6); ctx.bezierCurveTo(58, 18, 54, 50, 32, 58); ctx.bezierCurveTo(10, 50, 6, 18, 32, 6); ctx.fill(); };
const AIR: Record<AirKind, Kind> = {
  fireflies: { n: 46, size: 0.055, fall: 0, sway: 0.3, spin: 0, shine: 1, twinkle: 1, near: 2.7, draw: spark },
  dust: { n: 70, size: 0.022, fall: -0.02, sway: 0.12, spin: 0, shine: 1, twinkle: 0.5, near: 2.7, draw: spark },
  embers: { n: 60, size: 0.034, fall: -0.24, sway: 0.16, spin: 0, shine: 1, twinkle: 0.7, near: 2.4, draw: spark },
  snow: { n: 110, size: 0.03, fall: 0.17, sway: 0.1, spin: 0, shine: 0.3, twinkle: 0, near: 2.6, draw: spark },
  petals: { n: 60, size: 0.045, fall: 0.15, sway: 0.22, spin: 1.2, shine: 0, twinkle: 0, near: 2.5, draw: petal },
  leaves: { n: 40, size: 0.06, fall: 0.17, sway: 0.28, spin: 1, shine: 0, twinkle: 0, near: 2.4, draw: (ctx) => { petal(ctx); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(32, 8); ctx.lineTo(32, 62); ctx.stroke(); } },
  bubbles: { n: 46, size: 0.07, fall: -0.16, sway: 0.1, spin: 0, shine: 0.6, twinkle: 0, near: 2.5, draw: (ctx) => { ctx.globalAlpha = 0.14; blob(ctx, 32, 32, 28, 28); ctx.globalAlpha = 0.85; ctx.lineWidth = 2.6; ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(32, 32, 28, 0, 7); ctx.stroke(); blob(ctx, 22, 20, 7, 4, -0.7); } },
  lanterns: { n: 24, size: 0.13, fall: -0.06, sway: 0.07, spin: 0, shine: 0.35, twinkle: 0.15, near: 2, draw: (ctx) => { ctx.globalAlpha = 0.28; spark(ctx); ctx.globalAlpha = 1; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(21, 16); ctx.quadraticCurveTo(32, 10, 43, 16); ctx.lineTo(40, 46); ctx.lineTo(24, 46); ctx.fill(); } },
  confetti: { n: 60, size: 0.03, fall: 0.16, sway: 0.12, spin: 2.6, shine: 0, twinkle: 0, near: 2.5, draw: (ctx) => ctx.fillRect(18, 6, 28, 52) },
  stars: { n: 60, size: 0.045, fall: 0, sway: 0.05, spin: 0, shine: 1, twinkle: 1, near: 2.3, draw: (ctx) => { ctx.beginPath(); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; const l = i % 2 ? 5 : 31; ctx.lineTo(32 + Math.cos(a) * l, 32 + Math.sin(a) * l); } ctx.fill(); } },
  hearts: { n: 34, size: 0.055, fall: -0.09, sway: 0.12, spin: 0, shine: 0.2, twinkle: 0, near: 2.3, draw: (ctx) => { ctx.beginPath(); ctx.moveTo(32, 56); ctx.bezierCurveTo(-8, 28, 14, 0, 32, 18); ctx.bezierCurveTo(50, 0, 72, 28, 32, 56); ctx.fill(); } },
  pages: { n: 20, size: 0.12, fall: 0.09, sway: 0.24, spin: 0.7, shine: 0, twinkle: 0, near: 2, draw: (ctx) => { ctx.fillRect(12, 5, 40, 54); ctx.fillStyle = 'rgba(40,30,40,0.5)'; for (let i = 0; i < 6; i += 1) ctx.fillRect(18, 13 + i * 7, i % 3 === 2 ? 16 : 28, 2); } },
  rain: { n: 130, size: 0.07, fall: 1.9, sway: 0, spin: 0, shine: 0.7, twinkle: 0, near: 0.75, draw: (ctx) => { ctx.globalAlpha = 0.6; blob(ctx, 32, 32, 1.8, 30); } },
};
const AIR_VERTEX = `
attribute vec4 seed; attribute vec3 tone; uniform float time; uniform float fall; uniform float sway; uniform float spin; uniform float twinkle; uniform float size; uniform float px;
varying vec3 vTone; varying float vTurn; varying float vFlat; varying float vAlpha;
void main() {
  vec3 p = position;
  float t = time * (0.65 + 0.7 * seed.x);
  p.y = mod(p.y - fall * t, 2.9);
  p.x += sway * sin(t * 0.7 + seed.y * 40.0); p.z += sway * 0.7 * cos(t * 0.53 + seed.z * 40.0);
  if (fall == 0.0) p.y = clamp(p.y + sway * 0.6 * sin(t * 0.61 + seed.w * 40.0), 0.05, 2.9);
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  vTone = tone;
  vTurn = seed.w * 6.283 * step(0.001, spin) + spin * t * (seed.z - 0.5) * 2.0;
  vFlat = spin > 0.0 ? 0.35 + 0.65 * abs(cos(t * spin * 1.3 + seed.y * 9.0)) : 1.0;
  vAlpha = mix(1.0, 0.12 + 0.88 * pow(0.5 + 0.5 * sin(t * 2.1 + seed.x * 60.0), 2.0), twinkle) * smoothstep(0.35, 0.9, -view.z) * smoothstep(0.0, 0.15, p.y) * smoothstep(2.9, 2.7, p.y);
  gl_PointSize = size * (0.6 + 0.8 * seed.z) * px / -view.z;
  gl_Position = projectionMatrix * view;
}`;
const AIR_FRAGMENT = `
uniform sampler2D map; uniform float shine; uniform float dim; varying vec3 vTone; varying float vTurn; varying float vFlat; varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vTurn); float s = sin(vTurn);
  p = vec2(c * p.x - s * p.y, (s * p.x + c * p.y) / vFlat);
  if (abs(p.x) > 0.5 || abs(p.y) > 0.5) discard;
  vec4 t = texture2D(map, vec2(p.x + 0.5, 0.5 - p.y));
  float a = pow(t.a, 1.8) * vAlpha * dim;
  gl_FragColor = vec4(vTone * (t.rgb / max(t.a, 0.01)) * mix(0.82, 1.05, shine), 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - shine));
}`;

function Air({ air, dim }: { air: Look['air']; dim: RefObject<number> }) {
  const [name, ...tones] = air;
  const key = air.join();
  const { geometry, material } = useMemo(() => {
    const kind = AIR[name];
    const at = new Float32Array(kind.n * 3); const seed = new Float32Array(kind.n * 4); const tone = new Float32Array(kind.n * 3);
    const color = new THREE.Color();
    for (let i = 0; i < kind.n; i += 1) {
      at.set([0.3 + Math.random() * 3.4, Math.random() * 2.9, 0.12 + Math.random() * (kind.near - 0.12)], i * 3);
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      color.set(tones[i % tones.length]).toArray(tone, i * 3);
    }
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(at, 3));
    points.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    points.setAttribute('tone', new THREE.BufferAttribute(tone, 3));
    const map = paint(64, 64, (ctx) => { ctx.fillStyle = '#FFFFFF'; kind.draw(ctx); });
    map.colorSpace = THREE.NoColorSpace;
    return {
      geometry: points,
      material: new THREE.ShaderMaterial({
        vertexShader: AIR_VERTEX, fragmentShader: AIR_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { map: { value: map }, time: { value: 20 }, dim: { value: 0 }, px: { value: 800 }, fall: { value: kind.fall }, sway: { value: kind.sway }, spin: { value: kind.spin }, twinkle: { value: kind.twinkle }, shine: { value: kind.shine }, size: { value: kind.size } },
      }),
    };
  // the kind and the colours are the key
  }, [key]);
  useEffect(() => () => { geometry.dispose(); (material.uniforms.map.value as THREE.Texture).dispose(); material.dispose(); }, [geometry, material]);
  useFrame(({ gl, camera }, dt) => {
    const u = material.uniforms;
    if (!STILL) u.time.value += Math.min(dt, 0.06);
    u.dim.value = dim.current;
    u.px.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

// Films by the sea, under it or in the rain leave the floor wet.
const WET: AirKind[] = ['bubbles', 'rain'];
export const isWet = (look: Look, scenery: Scenery) => scenery.shore > 0 || WET.includes(look.air[0]);

/* ---------- The room, dressed ---------- */

// A little wooden tray on the bed, for the object that says it best.
function buildTray() {
  const wood = new Batch();
  wood.add(new THREE.BoxGeometry(0.46, 0.014, 0.3), '#8A5A3A');
  for (const s of [-1, 1]) { wood.add(new THREE.BoxGeometry(0.46, 0.035, 0.012), '#74482C', [0, 0.012, s * 0.15]); wood.add(new THREE.BoxGeometry(0.012, 0.05, 0.3), '#74482C', [s * 0.23, 0.02, 0]); }
  return metreUv(wood.build());
}

// What shines by itself is lit from inside: full in the middle, deeper in colour at the edges.
const GLOW_VERTEX = 'varying vec3 vTone; varying float vFace; void main() { vTone = color; vec4 at = modelViewMatrix * vec4(position, 1.0); vFace = abs(dot(normalize(normalMatrix * normal), normalize(-at.xyz))); gl_Position = projectionMatrix * at; }';
const GLOW_FRAGMENT = `
varying vec3 vTone; varying float vFace; uniform float power;
void main() { gl_FragColor = vec4(mix(vTone * vTone * 0.5, vTone, 0.25 + 0.75 * vFace) * power, 1.0);
  #include <colorspace_fragment>
}`;

export type Poster = { texture: THREE.Texture; ratio: number };
export function Decor({ look, scenery, poster, solid, wood, dim }: { look: Look; scenery: Scenery; poster: Poster | null; solid: THREE.Material; wood: THREE.Material; dim: RefObject<number> }) {
  const things = useMemo(() => {
    const placed = [...look.props, ['popcorn', 'bed'] as const].map(([name, slot, color, scale]) => ({ ...buildProp(name, color, slot === 'ceiling'), ...SLOT[slot], scale: (scale ?? 1) * (SLOT[slot].size ?? 1) }));
    const frame = new THREE.BoxGeometry(1, 1, 0.03);
    return { placed, tray: buildTray(), frame };
  }, [look]);
  useEffect(() => () => {
    things.placed.forEach(({ solid: a, glow }) => { a?.dispose(); glow?.dispose(); });
    things.tray.dispose(); things.frame.dispose();
  }, [things]);
  const m = useMemo(() => ({
    glow: new THREE.ShaderMaterial({ vertexShader: GLOW_VERTEX, fragmentShader: GLOW_FRAGMENT, vertexColors: true, toneMapped: false, uniforms: { power: { value: 0 } } }),
    poster: new THREE.MeshBasicMaterial({ toneMapped: false }),
    frame: new THREE.MeshStandardMaterial({ color: '#1B1216', roughness: 0.5 }),
  }), []);
  useEffect(() => () => Object.values(m).forEach((material) => material.dispose()), [m]);
  m.poster.map = poster?.texture ?? null;
  useFrame(() => {
    m.glow.uniforms.power.value = dim.current * 1.5; // above white: it blooms
    m.poster.color.setScalar(dim.current * 0.9);
  });
  const ratio = poster?.ratio ?? 2 / 3;
  const w = Math.min(0.66, 0.84 * ratio); const h = w / ratio;
  return (
    <>
      <Wall scenery={scenery} light={look.light} dim={dim} />
      <Growth grass={scenery.grass} leaf={scenery.leaf} />
      {isWet(look, scenery) && <Pool scenery={scenery} light={look.light} dim={dim} />}
      {poster && (
        <group position={[2.62, 1.98, 0.03]}>
          <mesh geometry={things.frame} material={m.frame} scale={[w + 0.05, h + 0.05, 1]} />
          <mesh position={[0, 0, 0.017]} material={m.poster}><planeGeometry args={[w, h]} /></mesh>
        </group>
      )}
      <mesh geometry={things.tray} material={wood} position={[1.5, 0.592, 2.36]} castShadow receiveShadow />
      {things.placed.map(({ solid: body, glow, at, turn = 0, scale }, i) => (
        <group key={i} position={at} rotation={[0, turn, 0]} scale={scale}>
          {body && <mesh geometry={body} material={solid} castShadow receiveShadow />}
          {glow && <mesh geometry={glow} material={m.glow} />}
        </group>
      ))}
      <Air air={look.air} dim={dim} />
    </>
  );
}
