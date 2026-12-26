import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { paint } from './batch';
import { CAUSTIC, matter, mood, relief, skinRelief } from './matter';
import { field } from './surfaces';
import { VIEW, type Layer } from './views';

// The landscape of a film: painted layer over layer with volume and depth, then alive on the wall (water, mist, light)
// and continued inside the room by grass, leaves and a film of water on the floor.

const SCALE = 1.5;
// From the bed one looks at the left part of the wall: the middle of the landscape goes there.
const SHIFT = 0.16;

const canvasOf = (w: number, h: number) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return canvas; };
// Fine and broad noise in greys: laid over a flat colour it reads as matter.
let mottle: HTMLCanvasElement | undefined;
function mottled() {
  if (mottle) return mottle;
  mottle = canvasOf(256, 256);
  const ctx = mottle.getContext('2d')!; const image = ctx.createImageData(256, 256);
  const broad = field(256, 6, 5, 47);
  for (let i = 0; i < broad.length; i += 1) { const v = (broad[i] - 0.5) * 2.4; image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = v > 0 ? 255 : 0; image.data[i * 4 + 3] = Math.min(255, Math.abs(v) * (v > 0 ? 150 : 55)); }
  ctx.putImageData(image, 0, 0);
  return mottle;
}

export type Scenery = { view: THREE.CanvasTexture; water: THREE.CanvasTexture; shore: number; grass?: string; leaf?: string };
export function paintView(layers: Layer[], light: string): Scenery {
  const w = VIEW.w * SCALE; const h = VIEW.h * SCALE;
  const sheet = canvasOf(w, h); const rim = canvasOf(w, h); const mask = canvasOf(256, 145);
  const s = sheet.getContext('2d')!; const r = rim.getContext('2d')!; const m = mask.getContext('2d')!;
  m.fillStyle = '#000000'; m.fillRect(0, 0, 256, 145);
  const wet = canvasOf(256, 145); const wctx = wet.getContext('2d')!;
  let shore = 0; let grass: string | undefined; let leaf: string | undefined;
  const view = paint(w, h, (ctx) => {
    layers.forEach((layer) => {
      if (layer.flat) { ctx.save(); ctx.scale(SCALE, SCALE); layer(ctx); ctx.restore(); return; }
      s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, w, h);
      s.save(); s.scale(SCALE, SCALE); layer(s); s.restore(); s.globalAlpha = 1;
      const still = layer.shore === undefined;
      if (still) {
        // a thin edge of light on top of every silhouette
        r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, w, h); r.drawImage(sheet, 0, 0);
        r.globalCompositeOperation = 'source-in'; r.fillStyle = light; r.fillRect(0, 0, w, h);
        r.globalCompositeOperation = 'destination-out'; r.drawImage(sheet, -2, 5);
        // its own matter, darker towards the ground
        s.globalCompositeOperation = 'source-atop';
        s.globalAlpha = 0.34; s.fillStyle = s.createPattern(mottled(), 'repeat')!; s.fillRect(0, 0, w, h);
        s.globalAlpha = 1;
        const shade = s.createLinearGradient(0, h * 0.2, 0, h); shade.addColorStop(0, 'rgba(8,4,16,0)'); shade.addColorStop(1, 'rgba(8,4,16,0.42)');
        s.fillStyle = shade; s.fillRect(0, 0, w, h);
        s.globalAlpha = 0.55; s.drawImage(rim, 0, 0); s.globalAlpha = 1;
      }
      ctx.save();
      if (still) { ctx.shadowColor = 'rgba(8,4,18,0.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = -3; }
      ctx.drawImage(sheet, 0, 0); ctx.restore();
      // the air between this layer and the next one
      const air = ctx.createLinearGradient(0, h * 0.35, 0, h); air.addColorStop(0, `${light}00`); air.addColorStop(0.55, `${light}10`); air.addColorStop(1, `${light}08`);
      ctx.fillStyle = air; ctx.fillRect(0, 0, w, h);
      // where the water still shows
      wctx.globalCompositeOperation = 'source-over'; wctx.clearRect(0, 0, 256, 145); wctx.drawImage(sheet, 0, 0, 256, 145);
      wctx.globalCompositeOperation = 'source-in'; wctx.fillStyle = still ? '#000000' : '#FFFFFF'; wctx.fillRect(0, 0, 256, 145);
      m.drawImage(wet, 0, 0);
      if (layer.shore !== undefined) shore = 1 - layer.shore;
      grass = layer.grass ?? grass; leaf = layer.leaf ?? leaf;
    });
    const corner = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.4, w / 2, h * 0.45, w * 0.64);
    corner.addColorStop(0, 'rgba(12,6,10,0)'); corner.addColorStop(1, 'rgba(12,6,10,0.5)');
    ctx.fillStyle = corner; ctx.fillRect(0, 0, w, h);
  });
  const water = new THREE.CanvasTexture(mask);
  for (const texture of [view, water]) { texture.wrapS = THREE.MirroredRepeatWrapping; texture.offset.x = SHIFT; }
  return { view, water, shore, grass, leaf };
}

/* ---------- The wall ---------- */

const NOISE = `
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm2(vec2 p) { return noise2(p) * 0.55 + noise2(p * 2.1 + 7.3) * 0.3 + noise2(p * 4.3 + 1.7) * 0.15; }`;
const WALL_FRAGMENT = `
varying vec2 vUv; uniform sampler2D map; uniform sampler2D water; uniform float shore; uniform float dim; uniform float uTime; uniform vec3 light;
${NOISE}
void main() {
  vec2 uv = vUv + vec2(${SHIFT.toFixed(2)}, 0.0);
  vec3 c = texture2D(map, uv).rgb;
  float wet = shore > 0.0 ? texture2D(water, uv).r * smoothstep(0.0, 0.02, shore - uv.y) : 0.0;
  if (wet > 0.01) {
    // waves get closer together towards the horizon
    float depth = clamp((shore - uv.y) / shore, 0.0, 1.0);
    float row = 1.0 / (depth + 0.09);
    vec2 q = vec2((uv.x - 0.5) * row * 5.0, row * 9.0);
    float n = noise2(q + vec2(uTime * 0.25, uTime * 0.9)) + 0.6 * noise2(q * 2.3 - vec2(uTime * 0.4, -uTime * 1.2)) - 0.8;
    vec2 bend = vec2(n * 0.012, n * 0.02) * (0.25 + depth);
    vec3 sea = texture2D(map, vec2(uv.x + bend.x, min(uv.y + bend.y, shore - 0.004))).rgb;
    vec3 mirror = textureLod(map, vec2(uv.x + bend.x * 2.0, 2.0 * shore - uv.y + bend.y * 2.5), 1.5).rgb;
    float fresnel = mix(0.75, 0.2, depth);
    float glint = pow(clamp(n + 0.42, 0.0, 1.0), 9.0) * 1.5;
    c = mix(c, mix(sea, mirror, fresnel * 0.7) + (light * 0.5 + mirror) * glint, wet);
  }
  // mist rising from the bottom of the landscape
  float mist = fbm2(vec2(uv.x * 4.0 + uTime * 0.035, uv.y * 7.0 - uTime * 0.02)) * smoothstep(0.55, 0.0, uv.y);
  c = mix(c, light * 0.4, mist * 0.2 * (1.0 - wet * 0.6));
  // what is bright really shines
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= 1.0 + 0.9 * smoothstep(0.6, 1.0, lum);
  gl_FragColor = vec4(c * dim, 1.0);
  #include <colorspace_fragment>
}`;
const PLAIN_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function Wall({ scenery, light, dim }: { scenery: Scenery; light: string; dim: RefObject<number> }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX, fragmentShader: WALL_FRAGMENT, toneMapped: false,
    uniforms: { map: { value: scenery.view }, water: { value: scenery.water }, shore: { value: scenery.shore }, light: { value: new THREE.Color(light) }, dim: { value: 0 }, uTime: mood.uTime },
  }), [scenery, light]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => { material.uniforms.dim.value = dim.current; });
  return <mesh position={[2.6, 1.475, 0.006]} material={material}><planeGeometry args={[5.2, 2.95]} /></mesh>;
}

/* ---------- Grass and leaves, one drawing for all of them ---------- */

const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function bladeShape() {
  const geometry = new THREE.PlaneGeometry(0.022, 1, 1, 5).translate(0, 0.5, 0);
  const p = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 1) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (1 - y ** 1.6 * 0.94), y, y * y * 0.32); }
  geometry.computeVertexNormals();
  return geometry;
}
function leafShape() {
  const geometry = new THREE.PlaneGeometry(0.06, 0.09, 4, 5).translate(0, -0.045, 0);
  const p = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 1) { const t = -p.getY(i) / 0.09; const x = p.getX(i) * Math.max(0, Math.sin(Math.min(1, t * 1.02) * Math.PI)) ** 0.7; p.setXYZ(i, x, p.getY(i), Math.abs(x) * 0.5 - t * t * 0.018); }
  geometry.computeVertexNormals();
  return geometry;
}
const spot = new THREE.Object3D();
const tone = new THREE.Color();
const GRASS = 1500;
const LEAVES = 620;
export function Growth({ grass, leaf }: { grass?: string; leaf?: string }) {
  const made = useMemo(() => {
    const plant = (color: string, geometry: THREE.BufferGeometry, n: number, place: (random: () => number, i: number) => void) => {
      const material = matter(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...relief(skinRelief, 0.5) }), { rim: 0.1, sss: 0.9, wind: true });
      const mesh = new THREE.InstancedMesh(geometry, material, n);
      const random = dice(41);
      const lightness = tone.set(color).getHSL({ h: 0, s: 0, l: 0 }).l;
      for (let i = 0; i < n; i += 1) {
        place(random, i); spot.updateMatrix(); mesh.setMatrixAt(i, spot.matrix);
        // silhouettes are painted almost black: what is near has more light
        tone.set(color).offsetHSL((random() - 0.5) * 0.05, 0, Math.max(0, 0.27 - lightness) + (random() - 0.5) * 0.14); mesh.setColorAt(i, tone);
      }
      mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    };
    const list: THREE.InstancedMesh[] = [];
    if (grass) list.push(plant(grass, bladeShape(), GRASS, (random) => {
      // tufts along the painted wall, lower and rarer towards the bed
      const deep = random() ** 2.2; const x = 0.05 + random() * 5.1;
      const tuft = 0.55 + 0.45 * Math.sin(x * 5.3) * Math.sin(x * 2.1 + 1);
      spot.position.set(x, 0, 0.03 + deep * 1.5);
      spot.rotation.set((random() - 0.5) * 0.35, random() * Math.PI * 2, (random() - 0.5) * 0.35);
      spot.scale.set(1, (0.1 + 0.34 * random()) * (1 - deep * 0.55) * (0.6 + tuft * 0.6), 1);
    }));
    if (leaf) list.push(plant(leaf, leafShape(), LEAVES, (random, i) => {
      // sprays that hang from the top of the wall, longer at the sides
      const spray = i % 31; const x = ((spray + 0.5) / 31) * 5.2 + (random() - 0.5) * 0.13; const edge = 0.35 + Math.abs(x / 5.2 - 0.42) * 1.25;
      const down = random() * edge * (0.45 + 0.4 * Math.sin(spray * 2.7) ** 2);
      spot.position.set(x + Math.sin(down * 9 + spray) * 0.03, 2.93 - down, 0.05 + random() * 0.16);
      spot.rotation.set((random() - 0.5) * 1.2, random() * Math.PI * 2, (random() - 0.5) * 1.6);
      spot.scale.setScalar(0.65 + random() * 0.75);
    }));
    return list;
  }, [grass, leaf]);
  useEffect(() => () => made.forEach((mesh) => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }), [made]);
  return <>{made.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}</>;
}

/* ---------- A film of water on the floor ---------- */

const POOL_VERTEX = 'varying vec3 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }';
const POOL_FRAGMENT = `
varying vec3 vAt; uniform sampler2D map; uniform vec3 light; uniform float dim; uniform float uTime;
${NOISE}${CAUSTIC}
float swell(vec2 p) { return fbm2(p * 3.0 + vec2(uTime * 0.22, uTime * 0.13)) + 0.5 * noise2(p * 9.0 - vec2(uTime * 0.5, uTime * 0.35)); }
void main() {
  vec2 p = vAt.xz; const float e = 0.03;
  float here = swell(p);
  vec3 n = normalize(vec3((here - swell(p + vec2(e, 0.0))) * 1.6, 1.0, (here - swell(p + vec2(0.0, e))) * 1.6));
  vec3 eye = normalize(cameraPosition - vAt);
  vec3 ray = reflect(-eye, n);
  // the painted wall, seen in the water: where the reflected ray meets it
  float far = ray.z < -0.02 ? -vAt.z / ray.z : 9.0;
  vec3 hit = vAt + ray * min(far, 9.0);
  vec3 mirror = textureLod(map, vec2(clamp(hit.x / 5.2, 0.0, 1.0) + ${SHIFT.toFixed(2)}, clamp(hit.y / 2.95, 0.0, 1.0)), 2.0).rgb;
  float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(n, eye), 0.0), 4.0);
  float lines = causticLines(p * 3.2 + n.xz * 1.5, uTime);
  vec3 c = mirror * (0.25 + fresnel) + light * lines * 0.3 + light * pow(max(dot(n, normalize(eye + vec3(-0.75, 0.6, 0.35))), 0.0), 220.0) * 2.0;
  gl_FragColor = vec4(c * dim, clamp(0.32 + fresnel * 0.6, 0.0, 0.94));
  #include <colorspace_fragment>
}`;
export function Pool({ scenery, light, dim }: { scenery: Scenery; light: string; dim: RefObject<number> }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { map: { value: scenery.view }, light: { value: new THREE.Color(light) }, dim: { value: 0 }, uTime: mood.uTime },
  }), [scenery, light]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => { material.uniforms.dim.value = dim.current; });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.6, 0.022, 2]} material={material}><planeGeometry args={[5.2, 4]} /></mesh>;
}

/* ---------- Light through the windows ---------- */

// Where the sun or the moon stands, and the sheets of lit air it draws from the two openings.
export const SUN = new THREE.Vector3(-1, 0.62, 0.34);
const SHEETS = 15;
function buildShafts() {
  const position: number[] = []; const uv: number[] = []; const index: number[] = [];
  const long = 3.4;
  for (const [z0, z1] of [[0.24, 1.8], [2.28, 3.76]]) for (let i = 0; i < SHEETS; i += 1) {
    const z = z0 + ((i + 0.5) / SHEETS) * (z1 - z0); const k = position.length / 3;
    for (const [t, y] of [[0, 0.95], [1, 0.95], [1, 2.55], [0, 2.55]]) { position.push(t * long, y - t * long * SUN.y, z - t * long * SUN.z); uv.push(t, (y - 0.95) / 1.6); }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  return geometry;
}
const SHAFT_VERTEX = 'varying vec3 vAt; varying vec2 vUv; varying float vNear; void main() { vAt = position; vUv = uv; vec4 at = modelViewMatrix * vec4(position, 1.0); vNear = -at.z; gl_Position = projectionMatrix * at; }';
const SHAFT_FRAGMENT = `
varying vec3 vAt; varying vec2 vUv; varying float vNear; uniform vec3 tint; uniform float power; uniform float uTime;
${NOISE}
void main() {
  if (vAt.y < 0.0) discard;
  float smoke = 0.35 + 1.1 * fbm2(vec2(vAt.x * 1.7 - uTime * 0.05 + vAt.z, vAt.y * 2.2 + uTime * 0.04 + vAt.z * 1.7));
  float soft = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y) * smoothstep(0.45, 0.5, abs(vUv.y - 0.5) + 0.47);
  // towards the window the sheets pile up: there the air counts less
  float along = abs(dot(normalize(vAt - cameraPosition), normalize(vec3(1.0, -0.62, -0.34))));
  float k = 0.0095 * mix(1.0, 0.04, smoothstep(0.1, 0.7, along)) * exp(-vUv.x * 1.7) * soft * smoke * smoothstep(0.25, 1.1, vNear);
  gl_FragColor = vec4(tint * k * power, 1.0);
}`;
export function Shafts({ light }: { light: RefObject<{ color: THREE.Color; power: number }> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(buildShafts, []);
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SHAFT_VERTEX, fragmentShader: SHAFT_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { tint: { value: new THREE.Color() }, power: { value: 0 }, uTime: mood.uTime } }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(() => {
    (material.uniforms.tint.value as THREE.Color).copy(light.current.color); material.uniforms.power.value = light.current.power;
    if (mesh.current) mesh.current.visible = light.current.power > 0.01;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}
