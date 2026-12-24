import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STILL } from './motion';
import { Batch } from './batch';
import { enhance } from './surfaces';

// Moving air: leaves in the wind, falling petals, steam from the street, light cones under the lamps.
// All of it runs on the graphics chip; each system is a single draw call.
const time = { value: 0 };
export function AirClock() {
  useFrame((_, dt) => { if (!STILL) time.value += Math.min(dt, 0.1); });
  return null;
}

export type Tree = [x: number, z: number, scale: number];
const LEAVES_PER_TREE = 190;
const BLOSSOM = ['#E3A5B0', '#D98A9C', '#F0C4C8', '#C5748A'];

// Instanced foliage: one small folded leaf repeated around every crown.
export function Foliage({ trees, base, snow }: { trees: Tree[]; base: number; snow: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = trees.length * LEAVES_PER_TREE;
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.032, 0.045, 0.014, 0, 0.1, 0, 0, 0, 0, 0, 0.1, 0, -0.032, 0.045, 0.014], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const material = useMemo(() => {
    const m = enhance(new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), { rim: 0.3, sss: 1.8 });
    const look = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      look(shader, renderer);
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float gust = sin(uTime * 1.3 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) * 0.5 + 0.5;
          transformed.xz += vec2(sin(uTime * 5.0 + instanceMatrix[3].y * 40.0), cos(uTime * 4.1 + instanceMatrix[3].x * 31.0)) * position.y * (0.12 + gust * 0.35);`);
    };
    m.customProgramCacheKey = () => 'malf-leaf';
    return m;
  }, []);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    trees.forEach(([x, z, s], t) => {
      for (let i = 0; i < LEAVES_PER_TREE; i += 1) {
        // evenly spread directions on a sphere
        const y = 1 - (2 * (i + 0.5)) / LEAVES_PER_TREE;
        const a = i * 2.39996 + t;
        const r = Math.sqrt(1 - y * y);
        const reach = (0.44 + 0.1 * Math.sin(i * 7.3)) * s;
        dummy.position.set(x + Math.cos(a) * r * reach, base + 1.2 * s + y * reach * 0.76, z + Math.sin(a) * r * reach);
        dummy.rotation.set(i * 1.7, i * 2.9, i * 0.8);
        dummy.scale.setScalar(0.9 + 0.5 * Math.abs(Math.sin(i * 3.1)));
        dummy.updateMatrix();
        mesh.current!.setMatrixAt(t * LEAVES_PER_TREE + i, dummy.matrix);
        mesh.current!.setColorAt(t * LEAVES_PER_TREE + i, color.set(snow && i % 3 === 0 ? '#F6E9EC' : BLOSSOM[i % BLOSSOM.length]));
      }
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [trees, base, snow]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} raycast={() => null} />;
}

function useParticles(count: number, vertexShader: string, fragmentShader: string, blending: THREE.Blending = THREE.NormalBlending) {
  const size = useMemo(() => ({ value: 1000 }), []);
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader, fragmentShader, blending, transparent: true, depthWrite: false, uniforms: { uTime: time, uScale: size } }), [vertexShader, fragmentShader, blending, size]);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
    return g;
  }, [count]);
  useEffect(() => () => { material.dispose(); geometry.dispose(); }, [material, geometry]);
  useFrame((state) => { size.value = state.size.height * state.viewport.dpr * 1.4; });
  return <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />;
}

// position holds three random numbers per particle; the shaders turn them into a path.
const PETAL_VERTEX = `
  uniform float uTime; uniform float uScale; varying float vTurn;
  void main() {
    float fall = fract(position.y + uTime * (0.035 + position.x * 0.03));
    vec3 p = vec3((position.x - 0.5) * 20.0 + sin(uTime * 0.7 + position.z * 30.0) * 0.5 + fall * 1.6, 4.2 - fall * 4.5, (position.z - 0.5) * 13.0 + cos(uTime * 0.5 + position.x * 30.0) * 0.4);
    vTurn = uTime * 2.0 + position.x * 40.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(0.075 * uScale / -mv.z, 1.0, 26.0);
    gl_Position = projectionMatrix * mv;
  }`;
const PETAL_FRAGMENT = `
  varying float vTurn;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    p = mat2(cos(vTurn), -sin(vTurn), sin(vTurn), cos(vTurn)) * p;
    p.x /= 0.35 + 0.65 * abs(cos(vTurn * 0.7));
    float shape = 1.0 - smoothstep(0.34, 0.42, length(vec2(p.x * 1.6, p.y)));
    if (shape < 0.05) discard;
    gl_FragColor = vec4(0.82, 0.42, 0.48, shape * 0.9);
  }`;
export const Petals = () => useParticles(110, PETAL_VERTEX, PETAL_FRAGMENT);

const STEAM_VERTEX = `
  uniform float uTime; uniform float uScale; varying float vAge; varying float vSeed;
  void main() {
    vAge = fract(position.y + uTime * (0.09 + position.z * 0.05));
    vSeed = position.x * 20.0;
    vec3 p = vec3(-1.9 + (position.x - 0.5) * 0.25 + vAge * vAge * 0.9 + sin(uTime + position.z * 20.0) * 0.1 * vAge, -0.35 + vAge * 1.7, 5.15 + (position.z - 0.5) * 0.25);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp((0.25 + vAge * 1.1) * uScale / -mv.z, 1.0, 220.0);
    gl_Position = projectionMatrix * mv;
  }`;
const STEAM_FRAGMENT = `
  varying float vAge; varying float vSeed;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) + 0.05 * sin(p.x * 17.0 + vSeed) * sin(p.y * 15.0 - vSeed);
    gl_FragColor = vec4(0.78, 0.5, 0.46, smoothstep(0.5, 0.0, d) * smoothstep(0.0, 0.12, vAge) * (1.0 - vAge) * 0.13);
  }`;
export const Steam = () => useParticles(34, STEAM_VERTEX, STEAM_FRAGMENT);

// Volumetric light: each lamp fills a cone of air. It fades towards the edge of the cone, with the distance
// from the lamp, and through slow drifting dust.
const CONE_VERTEX = `
  varying vec3 vNormalView; varying vec3 vView; varying vec3 vSpot; varying float vDown;
  void main() {
    vDown = uv.y; vSpot = position; vNormalView = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const CONE_FRAGMENT = `
  uniform float uTime; varying vec3 vNormalView; varying vec3 vView; varying vec3 vSpot; varying float vDown;
  void main() {
    float core = pow(abs(dot(normalize(vNormalView), normalize(vView))), 1.8);
    float dust = 0.72 + 0.28 * sin(vSpot.x * 5.0 + uTime * 0.4) * sin(vSpot.y * 6.0 - uTime * 0.5) * sin(vSpot.z * 5.0 + 1.0);
    gl_FragColor = vec4(vec3(1.0, 0.56, 0.27) * core * dust * vDown * vDown * 0.3, 1.0);
  }`;
export function LightCones({ lamps, base }: { lamps: [x: number, y: number, z: number][]; base: number }) {
  const geometry = useMemo(() => {
    const batch = new Batch();
    lamps.forEach(([x, y, z]) => batch.add(new THREE.ConeGeometry(0.62, y - base, 24, 1, true), '#FFFFFF', [x, (y + base) / 2, z]));
    return batch.build();
  }, [lamps, base]);
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: CONE_VERTEX, fragmentShader: CONE_FRAGMENT, uniforms: { uTime: time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh geometry={geometry} material={material} raycast={() => null} />;
}
