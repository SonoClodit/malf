import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { time } from './Atmosphere';
import { Batch } from './batch';
import { HOUSES, TREES, WALK } from './City';
import { enhance, plainly, snowfield } from './surfaces';

// Everything here is in building-local space, like the palazzo itself.
const DECK = 3.25;
export const GIFT = new THREE.Vector3(0.85, DECK, 0.42);
const TREE = new THREE.Vector3(-0.72, DECK, 0);
const FLAKES = 2600;
const TREE_SIZE = 1.2;

const SNOW_VERTEX = `
  uniform float uTime;
  uniform float uScale;
  attribute float aSeed;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * (0.35 + aSeed * 0.45), 11.0) - 1.4;
    p.x += sin(uTime * 0.5 + aSeed * 40.0) * 0.4 + sin(uTime * 0.13) * 0.8;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp((0.045 + aSeed * aSeed * 0.075) * uScale / -mv.z, 1.0, 26.0);
    gl_Position = projectionMatrix * mv;
  }`;
const SNOW_FRAGMENT = `
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(1.0, 0.96, 0.93, smoothstep(0.5, 0.1, d) * 0.8);
  }`;

function Snow() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SNOW_VERTEX, fragmentShader: SNOW_FRAGMENT, transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1000 } },
  }), []);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const position = new Float32Array(FLAKES * 3);
    const seed = new Float32Array(FLAKES);
    for (let i = 0; i < FLAKES; i += 1) {
      position.set([(Math.random() - 0.5) * 24, Math.random() * 11, (Math.random() - 0.5) * 24], i * 3);
      seed[i] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, []);
  useEffect(() => () => { material.dispose(); geometry.dispose(); }, [material, geometry]);
  useFrame((state, dt) => {
    material.uniforms.uTime.value += Math.min(dt, 0.1);
    material.uniforms.uScale.value = state.size.height * state.viewport.dpr * 1.4;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

type Point = [number, number, number];
const RED = '#FF4A40';
const GREEN = '#4FD98A';
const GOLD = '#FFC05A';
const WHITE = '#FFEBCB';
const PARTY = [RED, GOLD, GREEN, WHITE];
const decor = () => {
  const bulbs: { at: Point; color: string; size: number }[] = [];
  const balls: { at: Point; color: string; size: number }[] = [];
  const fronds: { matrix: THREE.Matrix4; color: string }[] = [];
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const frond = (at: Point, yaw: number, pitch: number, length: number, color: string, roll = 0) => {
    dummy.position.set(...at);
    dummy.rotation.set(pitch, yaw, roll);
    dummy.scale.setScalar(length);
    dummy.updateMatrix();
    fronds.push({ matrix: dummy.matrix.clone(), color });
  };
  const needles = ['#2F7A4E', '#1F5F3E', '#3F8F5C', '#27694A'];

  // A fir: whorls of drooping branches, longer towards the ground, some of them carrying snow.
  const fir = ([x, y, z]: Point, s: number, branches: number, lights: number, snowy: number) => {
    for (let i = 0; i < branches; i += 1) {
      const up = 1 - Math.sqrt(1 - (i + 0.5) / branches);
      const layer = 1 - ((up * 7) % 1);
      const reach = 0.52 * (1 - up) * (0.8 + 0.24 * layer) + 0.03;
      const a = i * 2.39996;
      const length = reach * 0.62 + 0.09;
      const start = Math.max(0, reach - length * 0.9);
      frond([x + Math.sin(a) * start * s, y + (0.2 + up * 1.2) * s, z + Math.cos(a) * start * s], a, up > 0.93 ? -0.7 : 0.42 - up * 0.35 + 0.12 * Math.sin(i * 5.1), length * s, i % snowy === 0 ? '#F4F1EC' : needles[i % needles.length], 0.3 * Math.sin(i * 3.7));
    }
    for (let i = 0; i < lights; i += 1) {
      const t = i / (lights - 1);
      const a = t * Math.PI * 2 * Math.sqrt(lights) * 0.72;
      const r = 0.52 * (1 - t) + 0.045;
      bulbs.push({ at: [x + Math.sin(a) * r * s, y + (0.2 + t * 1.2) * s, z + Math.cos(a) * r * s], color: PARTY[i % 4], size: 0.017 * s + 0.004 });
    }
    for (let i = 0; i < lights / 3; i += 1) {
      const t = (i + 0.5) / (lights / 3);
      const a = i * 2.39996 + 1;
      const r = 0.5 * (1 - t) + 0.02;
      balls.push({ at: [x + Math.sin(a) * r * s, y + (0.14 + t * 1.16) * s, z + Math.cos(a) * r * s], color: ['#D4263A', '#E8B04A', '#F3E6D2'][i % 3], size: 0.034 * s });
    }
  };
  fir([TREE.x, TREE.y, TREE.z], TREE_SIZE, 640, 120, 9);
  TREES.forEach(([x, z, s]) => fir([x, WALK + 0.03, z], s * 1.05, 230, 44, 4));

  // Lights hanging in swags between two points.
  const swag = (a: Point, b: Point, loops: number, drop: number, every: number, colors: string[], size = 0.024) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / every);
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      bulbs.push({ at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * Math.PI * loops)) * drop, a[2] + (b[2] - a[2]) * t], color: colors[i % colors.length], size });
    }
  };
  // A fir garland with red berries, along a straight edge.
  const garland = (a: Point, b: Point, face: number) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.045);
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const at: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      frond(at, face + Math.sin(i * 2.3) * 1.25, 0.3 + Math.sin(i * 1.9) * 0.6, 0.13, needles[i % 4]);
      if (i % 5 === 2) balls.push({ at: [at[0] + Math.sin(face) * 0.07, at[1] - 0.02, at[2] + Math.cos(face) * 0.07], color: i % 2 ? '#D4263A' : '#E8B04A', size: 0.027 });
    }
  };

  // MALF: cornice, corners, windows, shopfronts, terrace
  const east = Math.PI / 2;
  garland([-2.12, 2.77, 1.27], [2.14, 2.77, 1.27], 0);
  garland([2.14, 2.77, 1.24], [2.14, 2.77, -1.2], east);
  swag([-2.12, 2.72, 1.31], [2.17, 2.72, 1.31], 6, 0.17, 0.07, [GOLD, WHITE]);
  swag([2.19, 2.72, 1.29], [2.19, 2.72, -1.2], 3, 0.17, 0.07, [GOLD, WHITE]);
  swag([-2.28, 3.05, 1.39], [2.28, 3.05, 1.39], 1, 0, 0.085, PARTY, 0.022);
  swag([2.28, 3.05, 1.39], [2.28, 3.05, -1.38], 1, 0, 0.085, PARTY, 0.022);
  swag([-1.94, 1.56, 1.19], [1.94, 1.56, 1.19], 1, 0, 0.09, [RED, WHITE], 0.02);
  swag([-1.35, 3.39, 0.93], [1.35, 3.39, 0.93], 5, 0.08, 0.075, [GOLD], 0.018);
  for (const x of [-1.42, -0.48, 0.48, 1.42]) {
    swag([x - 0.33, 1.72, 1.2], [x - 0.33, 2.4, 1.2], 1, 0, 0.085, PARTY, 0.016);
    swag([x + 0.33, 1.72, 1.2], [x + 0.33, 2.4, 1.2], 1, 0, 0.085, PARTY, 0.016);
  }
  for (const x of [-1.05, 1.05]) {
    garland([x - 0.78, 0.98, 1.38], [x + 0.78, 0.98, 1.38], 0);
    swag([x - 0.79, -0.1, 1.36], [x - 0.79, 0.94, 1.36], 1, 0, 0.09, [GOLD, WHITE], 0.018);
    swag([x + 0.79, -0.1, 1.36], [x + 0.79, 0.94, 1.36], 1, 0, 0.09, [GOLD, WHITE], 0.018);
  }
  const wreath = ([x, y, z]: Point, r: number, face: number) => {
    for (let i = 0; i < 46; i += 1) {
      const a = (i / 46) * Math.PI * 2;
      const side = Math.cos(a) * r;
      frond([x + side * Math.cos(face), y + Math.sin(a) * r, z - side * Math.sin(face)], face + Math.sin(i * 2.1) * 1.2, Math.sin(i * 1.3) * 1.2, 0.1, needles[i % 4]);
      if (i % 6 === 0) balls.push({ at: [x + side * Math.cos(face) + Math.sin(face) * 0.06, y + Math.sin(a) * r, z - side * Math.sin(face) + Math.cos(face) * 0.06], color: '#D4263A', size: 0.024 });
    }
  };
  wreath([0, 1.24, 1.2], 0.15, 0);
  wreath([2.06, 0.72, 0.55], 0.13, east);

  // the street: every house has its own string, the avenue is crossed by golden arches of light
  HOUSES.forEach(({ x, z, w, d, h, west }, i) => {
    const y = WALK + h + 0.08;
    const colors = [[GOLD, WHITE], PARTY, [RED, WHITE], [GREEN, GOLD]][i % 4];
    if (z > -4) swag([x - w / 2 - 0.14, y, z + d / 2 + 0.17], [x + w / 2 + 0.14, y, z + d / 2 + 0.17], 4, 0.16, 0.12, colors, 0.032);
    if (west) swag([x - w / 2 - 0.17, y, z + d / 2], [x - w / 2 - 0.17, y, z - d / 2], 4, 0.16, 0.12, colors, 0.034);
    else if (x > 0) swag([x + w / 2 + 0.17, y, z + d / 2], [x + w / 2 + 0.17, y, z - d / 2], 4, 0.16, 0.12, colors, 0.034);
    else if (h > 7) swag([x - w / 2, y, z + d / 2 + 0.17], [x + w / 2, y, z + d / 2 + 0.17], 5, 0.18, 0.12, colors, 0.034);
  });
  const stars: Point[] = [];
  [[-2.6, 2.9], [-5.6, 3.4], [-8.6, 3.6]].forEach(([z, y]) => {
    swag([2.3, y, z], [9.35, y, z], 1, 0.75, 0.13, [GOLD, WHITE], 0.034);
    swag([2.3, y + 0.35, z], [9.35, y + 0.35, z], 3, 0.4, 0.16, PARTY, 0.03);
    stars.push([5.85, y - 0.98, z]);
  });
  return { bulbs, balls, fronds, stars };
};
const DECOR = decor();

// All the bulbs of the city in one draw call; each one twinkles at its own moment.
function Bulbs() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.3, 2.3) });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <color_vertex>', `#include <color_vertex>
          float beat = sin(uTime * 1.7 + dot(instanceMatrix[3].xyz, vec3(37.1, 17.7, 29.3)));
          vColor.rgb *= 0.45 + 0.75 * smoothstep(-0.9, 0.7, beat);`);
    };
    return m;
  }, []);
  useScatter(mesh, DECOR.bulbs);
  useEffect(() => () => material.dispose(), [material]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, DECOR.bulbs.length]} material={material} frustumCulled={false} raycast={() => null}><icosahedronGeometry args={[1, 1]} /></instancedMesh>;
}

function useScatter(mesh: RefObject<THREE.InstancedMesh | null>, items: { at: Point; color: string; size: number }[]) {
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    items.forEach(({ at, color: c, size }, i) => { m.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(...at)); m.setColorAt(i, color.set(c)); });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [mesh, items]);
}

function Baubles() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useScatter(mesh, DECOR.balls);
  return <instancedMesh ref={mesh} args={[undefined, undefined, DECOR.balls.length]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial roughness={0.18} metalness={0.45} envMapIntensity={1.8} /></instancedMesh>;
}

// Instanced fir branches: a stem with needles on both sides, used for trees, garlands and wreaths.
function Fronds() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const p: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      const z = i * 0.13;
      const wide = 0.36 - i * 0.035;
      for (const side of [-1, 1]) {
        const tip = [side * wide, -0.05 + (i % 2) * 0.07, z + 0.27];
        p.push(...(side > 0 ? [0, 0.02, z, ...tip, 0, 0.02, z + 0.15] : [0, 0.02, z, 0, 0.02, z + 0.15, ...tip]));
      }
    }
    p.push(-0.06, 0, 0.84, 0, 0.02, 1.08, 0.06, 0, 0.84);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const material = useMemo(() => enhance(new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), { rim: 0.12, rimColor: '#CFE8C8', sss: 0.9 }), []);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const color = new THREE.Color();
    DECOR.fronds.forEach((frond, i) => { m.setMatrixAt(i, frond.matrix); m.setColorAt(i, color.set(frond.color)); });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <instancedMesh ref={mesh} args={[geometry, material, DECOR.fronds.length]} castShadow receiveShadow frustumCulled={false} raycast={() => null} />;
}

// What stays still: the dark heart of every fir, trunks, striped poles, red bows.
function buildStill() {
  const batch = new Batch();
  const core = ([x, y, z]: Point, s: number) => {
    batch.cylinder(0.045 * s, 0.06 * s, 0.24 * s, x, y + 0.12 * s, z, '#4E3129', 8);
    batch.cylinder(0.01, 0.34 * s, 1.15 * s, x, y + 0.77 * s, z, '#12382A', 12);
  };
  core([TREE.x, TREE.y, TREE.z], TREE_SIZE);
  TREES.forEach(([x, z, s]) => core([x, WALK + 0.03, z], s * 1.05));
  for (const x of [-2.2, 2.2]) for (let i = 0; i < 9; i += 1) batch.cylinder(0.052, 0.052, 0.115, x, -0.24 + i * 0.115, 1.9, i % 2 ? '#F6EFE8' : '#C3202F', 10);
  const bow = (x: number, y: number, z: number, s: number, turn = 0) => {
    for (const side of [-1, 1]) {
      batch.add(new THREE.TorusGeometry(0.075, 0.026, 8, 16).scale(1, 0.62, 0.7).rotateZ(side * -0.5).translate(side * 0.085, 0.02, 0).scale(s, s, s), '#D4263A', [x, y, z], turn);
      batch.add(new THREE.BoxGeometry(0.045, 0.2, 0.012).rotateZ(side * 0.35).translate(side * 0.045, -0.11, 0).scale(s, s, s), '#B81E30', [x, y, z], turn);
    }
    batch.add(new THREE.SphereGeometry(0.036, 10, 8).scale(s, s, s), '#E8B04A', [x, y, z + (turn ? 0 : 0.01)], turn);
  };
  bow(0, 1.1, 1.29, 0.8);
  bow(2.14, 0.6, 0.55, 0.65, Math.PI / 2);
  bow(-2.2, 0.62, 1.96, 0.9);
  bow(2.2, 0.62, 1.96, 0.9);
  return batch.build();
}

const SNOW_CAPS: { at: Point; size: Point }[] = [
  { at: [0, 3.14, 1.15], size: [4.5, 0.05, 0.45] },
  { at: [0, 3.14, -1.15], size: [4.5, 0.05, 0.45] },
  { at: [-1.8, 3.14, 0], size: [0.9, 0.05, 1.9] },
  { at: [1.8, 3.14, 0], size: [0.9, 0.05, 1.9] },
  { at: [0, 4.24, -0.58], size: [2.24, 0.04, 0.09] },
  ...[-1.42, -0.48, 0.48, 1.42].map((x) => ({ at: [x, 2.48, 1.2] as Point, size: [0.76, 0.04, 0.14] as Point })),
  ...[-1.05, 1.05].map((x) => ({ at: [x, 1.16, 1.28] as Point, size: [1.64, 0.035, 0.22] as Point })),
  { at: [0, -0.11, 1.5], size: [5.42, 0.035, 0.54] },
  { at: [2.35, -0.11, 0], size: [0.72, 0.035, 3.4] },
];

function Gift({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const lid = useRef<THREE.Group>(null);
  const box = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const since = useRef(0);
  const paper = useMemo(() => plainly({ color: '#F9F4EA', roughness: 0.55, emissive: '#F9D9B0', emissiveIntensity: 0.22 }), []);
  const ribbon = useMemo(() => plainly({ color: '#A8324A', roughness: 0.35, emissive: '#A8324A', emissiveIntensity: 0.45 }), []);
  useFrame(({ clock }, dt) => {
    since.current = opening ? since.current + dt : 0;
    const t = clock.elapsedTime;
    // Waiting: a small hop every few seconds. Opening: after the flight, the lid flies off and light comes out.
    const beat = t % 3.4;
    if (box.current) {
      box.current.position.y = opening ? 0 : beat < 0.5 ? Math.sin((beat / 0.5) * Math.PI) * 0.07 : 0;
      box.current.rotation.z = !opening && beat < 0.5 ? Math.sin(beat * 25) * 0.05 : 0;
    }
    const k = THREE.MathUtils.smoothstep(since.current, 1.05, 2.1);
    if (lid.current) { lid.current.position.set(k * 0.3, 0.38 + k * 0.75, -k * 0.1); lid.current.rotation.set(k * 0.7, k * 1.6, -k * 1.1); }
    if (glow.current) glow.current.intensity = 1.4 + Math.sin(t * 2) * 0.3 + k * 14;
    if (beam.current) beam.current.opacity = k * 0.55;
  });
  const tap = (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onOpen(); };
  return (
    <group position={GIFT} rotation={[0, 0.35, 0]} onClick={tap}>
      <group ref={box}>
        <mesh position={[0, 0.18, 0]} castShadow material={paper}><boxGeometry args={[0.42, 0.36, 0.42]} /></mesh>
        <mesh position={[0, 0.18, 0]} material={ribbon}><boxGeometry args={[0.07, 0.365, 0.43]} /></mesh>
        <mesh position={[0, 0.18, 0]} material={ribbon}><boxGeometry args={[0.43, 0.365, 0.07]} /></mesh>
        <group ref={lid} position={[0, 0.38, 0]}>
          <mesh castShadow material={paper}><boxGeometry args={[0.47, 0.08, 0.47]} /></mesh>
          <mesh material={ribbon}><boxGeometry args={[0.075, 0.086, 0.478]} /></mesh>
          <mesh material={ribbon}><boxGeometry args={[0.478, 0.086, 0.075]} /></mesh>
          {[-1, 1].map((side) => <mesh key={side} position={[side * 0.085, 0.1, 0]} rotation={[0, 0, side * -0.6]} scale={[1, 0.65, 0.7]} material={ribbon}><torusGeometry args={[0.075, 0.024, 10, 20]} /></mesh>)}
          <mesh position={[0, 0.07, 0]} material={ribbon}><sphereGeometry args={[0.035, 12, 12]} /></mesh>
        </group>
      </group>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.55, 0.18, 1.2, 28, 1, true]} />
        <meshBasicMaterial ref={beam} color="#FFD9A0" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight ref={glow} position={[0, 0.75, 0.3]} color="#FFC98A" intensity={1.4} distance={3} decay={2} />
    </group>
  );
}

const STAR = new THREE.Color(2.4, 1.6, 0.7);

export function Christmas({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const snow = useMemo(() => enhance(new THREE.MeshStandardMaterial({ color: '#FBF7F6', ...snowfield() }), { rim: 0.22, rimColor: '#FFE3DC', sss: 0.35 }), []);
  const still = useMemo(buildStill, []);
  const m = useMemo(() => ({ still: plainly({ vertexColors: true, roughness: 0.5 }), star: plainly({ color: '#FFE7B8', emissive: '#FFC867', emissiveIntensity: 3.4 }) }), []);
  useEffect(() => () => { still.dispose(); snow.dispose(); m.still.dispose(); m.star.dispose(); }, [still, snow, m]);
  return (
    <>
      <Snow />
      {SNOW_CAPS.map(({ at, size }) => <mesh key={at.join()} position={at} receiveShadow material={snow}><boxGeometry args={size} /></mesh>)}
      {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 0.88, 1.9]} scale={[1, 0.45, 1]} material={snow}><sphereGeometry args={[0.12, 16, 10]} /></mesh>)}
      {/* the palazzo's water tank */}
      <mesh position={[-1.78, 4.4, -0.62]} material={snow}><coneGeometry args={[0.39, 0.24, 18]} /></mesh>
      <mesh geometry={still} material={m.still} castShadow />
      <Fronds />
      <Baubles />
      <Bulbs />
      <group position={TREE}>
        <mesh position={[0, 1.5 * TREE_SIZE, 0]} rotation={[0, 0.4, 0]} material={m.star}><octahedronGeometry args={[0.1]} /></mesh>
        <pointLight position={[0.35, 0.7, 0.6]} color="#FFC98A" intensity={2.2} distance={3} decay={2} />
      </group>
      {DECOR.stars.map((at) => <mesh key={at[2]} position={at} scale={[1, 1.5, 0.5]}><octahedronGeometry args={[0.2]} /><meshBasicMaterial color={STAR} /></mesh>)}
      <Gift opening={opening} onOpen={onOpen} />
    </>
  );
}
