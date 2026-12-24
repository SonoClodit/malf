import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

// Everything here is in building-local space, like the palazzo itself.
const DECK = 3.25;
export const GIFT = new THREE.Vector3(0.85, DECK, 0.42);
const TREE = new THREE.Vector3(-0.72, DECK, 0);
const FLAKES = 900;

const SNOW_VERTEX = `
  uniform float uTime;
  uniform float uScale;
  attribute float aSeed;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * (0.35 + aSeed * 0.45), 11.0) - 1.4;
    p.x += sin(uTime * 0.5 + aSeed * 40.0) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp((0.035 + aSeed * 0.045) * uScale / -mv.z, 1.0, 26.0);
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
      position.set([(Math.random() - 0.5) * 17, Math.random() * 11, (Math.random() - 0.5) * 17], i * 3);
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

// One draw call per colour; each colour breathes at its own pace.
function Lights({ points, color, size, phase }: { points: Point[]; color: string; size: number; phase: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 }), [color]);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    points.forEach((p, i) => mesh.current?.setMatrixAt(i, matrix.makeTranslation(...p)));
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [points]);
  useFrame(({ clock }) => { material.emissiveIntensity = 2.1 + Math.sin(clock.elapsedTime * 1.7 + phase) * 1.1; });
  return <instancedMesh ref={mesh} args={[undefined, undefined, points.length]} material={material} frustumCulled={false}><sphereGeometry args={[size, 8, 8]} /></instancedMesh>;
}

const COLORS = ['#FFC67A', '#F9F4EA', '#E58A98'];
const byColor = (points: Point[]) => COLORS.map((_, c) => points.filter((__, i) => i % COLORS.length === c));

// Strings of lights: swags hanging from the cornice on the street and on the two sides.
const CORNICE = byColor([
  ...Array.from({ length: 49 }, (_, i): Point => [-2.12 + (i * 4.24) / 48, 2.76 - Math.abs(Math.sin((i / 48) * Math.PI * 6)) * 0.13, 1.29]),
  ...[-2.14, 2.14].flatMap((x) => Array.from({ length: 22 }, (_, i): Point => [x, 2.76 - Math.abs(Math.sin((i / 21) * Math.PI * 3)) * 0.13, -1.2 + (i * 2.4) / 21])),
]);
const TIERS = [{ y: 0.42, r: 0.46, h: 0.52 }, { y: 0.72, r: 0.37, h: 0.48 }, { y: 1.0, r: 0.27, h: 0.42 }, { y: 1.24, r: 0.17, h: 0.34 }];
const TREE_LIGHTS = byColor(Array.from({ length: 66 }, (_, i): Point => {
  const t = i / 65;
  const angle = t * Math.PI * 13;
  const radius = 0.45 * (1 - t) + 0.05;
  return [Math.cos(angle) * radius, 0.24 + t * 1.12, Math.sin(angle) * radius];
}));
const SNOW_CAPS: { at: Point; size: Point }[] = [
  { at: [0, 3.14, 1.15], size: [4.5, 0.05, 0.45] },
  { at: [0, 3.14, -1.15], size: [4.5, 0.05, 0.45] },
  { at: [-1.8, 3.14, 0], size: [0.9, 0.05, 1.9] },
  { at: [1.8, 3.14, 0], size: [0.9, 0.05, 1.9] },
  { at: [0, 4.24, -0.58], size: [2.24, 0.04, 0.09] },
  ...[-1.42, -0.48, 0.48, 1.42].map((x) => ({ at: [x, 2.48, 1.2] as Point, size: [0.76, 0.04, 0.14] as Point })),
  ...[-1.05, 1.05].map((x) => ({ at: [x, 1.155, 1.28] as Point, size: [1.52, 0.035, 0.22] as Point })),
  { at: [0, -0.11, 1.5], size: [5.4, 0.03, 0.5] },
];

function Gift({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const lid = useRef<THREE.Group>(null);
  const box = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const since = useRef(0);
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ color: '#F9F4EA', roughness: 0.55, emissive: '#F9D9B0', emissiveIntensity: 0.22 }), []);
  const ribbon = useMemo(() => new THREE.MeshStandardMaterial({ color: '#A8324A', roughness: 0.35, emissive: '#A8324A', emissiveIntensity: 0.45 }), []);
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

export function Christmas({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const snow = useMemo(() => new THREE.MeshStandardMaterial({ color: '#F4E9EA', roughness: 0.95, emissive: '#C9A9B4', emissiveIntensity: 0.18 }), []);
  const fir = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2F5A41', roughness: 0.9, emissive: '#16301F', emissiveIntensity: 0.6, flatShading: true }), []);
  return (
    <>
      <Snow />
      {SNOW_CAPS.map(({ at, size }) => <mesh key={at.join()} position={at} receiveShadow material={snow}><boxGeometry args={size} /></mesh>)}
      {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 0.88, 1.9]} scale={[1, 0.45, 1]} material={snow}><sphereGeometry args={[0.12, 16, 10]} /></mesh>)}
      {COLORS.map((color, i) => <Lights key={color} points={CORNICE[i]} color={color} size={0.028} phase={i * 2.1} />)}

      {/* wreath between the two shops */}
      <group position={[0, 1.24, 1.17]}>
        <mesh material={fir}><torusGeometry args={[0.15, 0.05, 8, 22]} /></mesh>
        <mesh position={[0, -0.15, 0.05]}><sphereGeometry args={[0.045, 12, 12]} /><meshStandardMaterial color="#A8324A" emissive="#A8324A" emissiveIntensity={0.7} /></mesh>
      </group>

      {/* tree on the terrace */}
      <group position={TREE}>
        <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.05, 0.06, 0.2, 10]} /><meshStandardMaterial color="#4E3129" /></mesh>
        {TIERS.map((tier) => <mesh key={tier.y} position={[0, tier.y, 0]} castShadow material={fir}><coneGeometry args={[tier.r, tier.h, 14]} /></mesh>)}
        {COLORS.map((color, i) => <Lights key={color} points={TREE_LIGHTS[i]} color={color} size={0.021} phase={i * 1.3 + 0.6} />)}
        <mesh position={[0, 1.47, 0]} rotation={[0, 0.4, 0]}><octahedronGeometry args={[0.08]} /><meshStandardMaterial color="#FFE7B8" emissive="#FFC867" emissiveIntensity={3.4} /></mesh>
        <pointLight position={[0.35, 0.7, 0.6]} color="#FFC98A" intensity={2.2} distance={3} decay={2} />
      </group>
      <Gift opening={opening} onOpen={onOpen} />
    </>
  );
}
