import * as THREE from 'three';
import { bake, field, smooth } from './surfaces';

// What the bedroom is made of. Relief, roughness and occlusion are baked from noise; one shader adds what the standard
// one lacks: fresnel rim, light through thin cloth, water caustics, haze, wind. The settings are shared by every
// material, so a film changes them all at once.
export const mood = {
  uTime: { value: 0 },
  uRimTone: { value: new THREE.Color('#F2A5A0') },
  uCaustic: { value: new THREE.Color(0, 0, 0) }, // black = no water in the room
  uHaze: { value: new THREE.Color(0, 0, 0) },
  uHazeDensity: { value: 0 },
};

const once = <T,>(make: () => T) => { let value: T | undefined; return () => (value ??= make()); };
export const plasterRelief = once(() => {
  const broad = field(256, 5, 4, 61); const grain = field(256, 48, 2, 17);
  return bake(256, 2.2, 3, (_u, _v, i) => ({ height: broad[i] * 0.8 + grain[i] * 0.3, tone: 1, rough: 0.78 + grain[i] * 0.2, ao: 0.86 + broad[i] * 0.16 }));
});
export const woodRelief = once(() => {
  // long fibres: the same noise, stretched along the board
  const fibre = field(256, 6, 3, 23); const pore = field(256, 32, 2, 41);
  return bake(256, 2.6, 1.6, (u, v, i) => {
    const row = Math.floor(v * 256); const at = row * 256 + (Math.floor(u * 32) % 256);
    const lines = 0.5 + 0.5 * Math.sin((v * 46 + fibre[at] * 9) * Math.PI * 2);
    return { height: lines * 0.16 + pore[at] * 0.5, tone: 0.8 + lines * 0.05 + fibre[at] * 0.16, rough: 0.42 + lines * 0.2 + pore[i] * 0.25, ao: 0.8 + lines * 0.2 };
  });
});
export const weaveRelief = once(() => {
  const lump = field(256, 6, 3, 71); const fuzz = field(256, 64, 1, 5);
  return bake(256, 2.4, 9, (u, v, i) => {
    const a = Math.sin(u * 32 * Math.PI * 2); const b = Math.sin(v * 32 * Math.PI * 2);
    const over = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? Math.abs(a) : Math.abs(b);
    return { height: over * 0.5 + fuzz[i] * 0.25 + lump[i] * 0.5, tone: 1, rough: 0.8 + fuzz[i] * 0.2, ao: 0.55 + smooth(0, 0.7, over) * 0.45 };
  });
});
// Fine grain for the small objects: enough for the light to catch.
export const skinRelief = once(() => {
  const broad = field(256, 9, 3, 83); const grain = field(256, 40, 2, 29);
  return bake(256, 1.5, 4, (_u, _v, i) => ({ height: broad[i] * 0.8 + grain[i] * 0.3, tone: 1, rough: 0.7 + broad[i] * 0.45, ao: 0.8 + broad[i] * 0.25 }));
});
export const relief = (make: typeof skinRelief, strength = 1) => {
  const { normalMap, roughnessMap, aoMap } = make();
  return { normalMap, roughnessMap, aoMap, normalScale: new THREE.Vector2(strength, strength) };
};

// Texture coordinates in metres, projected from the side each face looks at: the grain keeps its size on every piece.
export function metreUv(geometry: THREE.BufferGeometry) {
  const p = geometry.getAttribute('position'); const n = geometry.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 1) {
    const x = Math.abs(n.getX(i)); const y = Math.abs(n.getY(i)); const z = Math.abs(n.getZ(i));
    uv[i * 2] = x > y && x > z ? p.getZ(i) : p.getX(i);
    uv[i * 2 + 1] = y >= x && y >= z ? p.getZ(i) : p.getY(i);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/* ---------- The shader ---------- */

// Light bent by moving water: bright lines where two warped wave fields meet.
export const CAUSTIC = `
float causticLines(vec2 p, float t) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    p = mat2(0.80, -0.60, 0.60, 0.80) * p * 1.12 + vec2(t * 0.21, -t * 0.17);
    p += 0.55 * vec2(sin(p.y * 1.7 + t * 0.9), cos(p.x * 1.5 - t * 0.7));
    sum += 1.0 - abs(sin(p.x) * 0.55 + sin(p.y) * 0.55);
  }
  return pow(clamp(sum / 2.55, 0.0, 1.0), 7.0) * 1.7;
}`;
type Matter = { rim?: number; sss?: number; gloss?: boolean; wind?: boolean };
export function matter<T extends THREE.MeshStandardMaterial>(material: T, { rim = 0.12, sss = 0, gloss = false, wind = false }: Matter = {}): T {
  if (gloss) material.defines = { ...material.defines, MALF_GLOSS: '' };
  if (wind) material.defines = { ...material.defines, MALF_WIND: '' };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mood, { uRimGain: { value: rim }, uSss: { value: sss } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRoom; uniform float uTime;
        #ifdef MALF_GLOSS
          attribute float gloss; varying float vGloss;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef MALF_GLOSS
          vGloss = gloss;
        #endif`)
      .replace('#include <project_vertex>', `
        vec4 roomAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          roomAt = instanceMatrix * roomAt;
        #endif
        roomAt = modelMatrix * roomAt;
        #ifdef MALF_WIND
          float lean = uv.y * uv.y;
          roomAt.x += lean * 0.035 * sin(uTime * 1.3 + roomAt.x * 3.1 + roomAt.z * 5.0);
          roomAt.z += lean * 0.02 * cos(uTime * 1.1 + roomAt.x * 4.3);
        #endif
        vRoom = roomAt.xyz;
        vec4 mvPosition = viewMatrix * roomAt;
        gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRoom; uniform float uTime; uniform vec3 uRimTone; uniform float uRimGain; uniform float uSss; uniform vec3 uCaustic; uniform vec3 uHaze; uniform float uHazeDensity;
        #ifdef MALF_GLOSS
          varying float vGloss;
        #endif
        ${CAUSTIC}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        #ifdef MALF_GLOSS
          metalnessFactor = max(metalnessFactor, smoothstep(0.6, 1.0, vGloss) * 0.9);
          roughnessFactor *= mix(1.0, 0.42, smoothstep(0.0, 0.6, vGloss));
        #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 toEye = normalize(vViewPosition);
        reflectedLight.indirectDiffuse += uRimTone * uRimGain * pow(1.0 - saturate(dot(normal, toEye)), 3.0);
        #if NUM_DIR_LIGHTS > 0
          vec3 sunDir = directionalLights[0].direction;
          float behind = saturate(-dot(normal, sunDir)) * 0.6 + pow(saturate(dot(toEye, -normalize(sunDir + normal * 0.35))), 2.0);
          float wrapped = saturate((dot(normal, sunDir) + 0.6) / 1.6) - saturate(dot(normal, sunDir));
          reflectedLight.directDiffuse += uSss * (behind + wrapped * 0.5) * directionalLights[0].color * diffuseColor.rgb;
        #endif
        if (uCaustic.r + uCaustic.g + uCaustic.b > 0.001) {
          float lines = causticLines(vRoom.xz * 2.6 + vRoom.y * vec2(1.9, -2.3), uTime);
          reflectedLight.directDiffuse += uCaustic * lines * diffuseColor.rgb;
        }`)
      // the haze of the room, thicker near the floor, in slow puffs
      .replace('#include <opaque_fragment>', `
        float puff = 0.75 + 0.25 * sin(vRoom.x * 2.1 + uTime * 0.23) * sin(vRoom.z * 2.7 - uTime * 0.17);
        float veil = 1.0 - exp(-length(vViewPosition) * uHazeDensity * (0.45 + 1.1 * exp(-vRoom.y * 1.5)) * puff);
        outgoingLight = mix(outgoingLight, uHaze, veil);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'malf-matter';
  return material;
}
