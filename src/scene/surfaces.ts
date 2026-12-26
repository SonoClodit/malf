import * as THREE from 'three';

// Procedural surfaces: every map (colour, normal, roughness, ambient occlusion) is computed here from
// tileable value noise, so nothing is downloaded.

const hash = (x: number, y: number, seed: number) => {
  let h = (x * 374761393 + y * 668265263 + seed * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const fade = (t: number) => t * t * (3 - 2 * t);
const wrap = (n: number, period: number) => ((n % period) + period) % period;

// The random values at the corners of the noise grid, computed once per grid and then only read.
const grids: Float64Array[][] = [];
function grid(period: number, seed: number) {
  const bySeed = (grids[seed] ??= []);
  if (bySeed[period]) return bySeed[period];
  const values = new Float64Array(period * period);
  for (let y = 0; y < period; y += 1) for (let x = 0; x < period; x += 1) values[y * period + x] = hash(x, y, seed);
  return (bySeed[period] = values);
}

function noise(u: number, v: number, period: number, seed: number) {
  const g = grid(period, seed);
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = fade(x - xi);
  const fy = fade(y - yi);
  const x0 = wrap(xi, period);
  const x1 = wrap(xi + 1, period);
  const y0 = wrap(yi, period) * period;
  const y1 = wrap(yi + 1, period) * period;
  const top = g[y0 + x0] * (1 - fx) + g[y0 + x1] * fx;
  const low = g[y1 + x0] * (1 - fx) + g[y1 + x1] * fx;
  return top * (1 - fy) + low * fy;
}
export function fbm(u: number, v: number, period: number, octaves: number, seed: number) {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += noise(u, v, period * 2 ** i, seed + i) * amp;
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}

// The same noise for every pixel of a square texture. Along a row only the position inside the cell changes, so cells
// and weights are worked out once per side instead of once per pixel.
export function field(size: number, period: number, octaves: number, seed: number) {
  const sum = new Float64Array(size * size);
  const low = new Uint16Array(size);
  const high = new Uint16Array(size);
  const mix = new Float64Array(size);
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    const cells = period * 2 ** o;
    const g = grid(cells, seed + o);
    for (let i = 0; i < size; i += 1) {
      const at = (i / size) * cells;
      low[i] = Math.floor(at);
      high[i] = (low[i] + 1) % cells;
      mix[i] = fade(at - low[i]);
    }
    for (let y = 0, i = 0; y < size; y += 1) {
      const y0 = low[y] * cells;
      const y1 = high[y] * cells;
      const fy = mix[y];
      for (let x = 0; x < size; x += 1, i += 1) {
        const fx = mix[x];
        const top = g[y0 + low[x]] * (1 - fx) + g[y0 + high[x]] * fx;
        const bottom = g[y1 + low[x]] * (1 - fx) + g[y1 + high[x]] * fx;
        sum[i] += (top * (1 - fy) + bottom * fy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < sum.length; i += 1) sum[i] /= total;
  return sum;
}

type Sample = { height: number; tone: number; rough: number; ao: number };
export type Surface = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture };

export function bake(size: number, relief: number, repeat: number, sample: (u: number, v: number, i: number) => Sample): Surface {
  const height = new Float32Array(size * size);
  const tone = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const packed = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const s = sample(x / size, y / size, i);
      height[i] = s.height;
      const t = Math.min(255, s.tone * 255);
      const o = i * 4;
      tone[o] = tone[o + 1] = tone[o + 2] = t;
      packed[o] = Math.min(255, s.ao * 255);
      packed[o + 1] = Math.min(255, s.rough * 255);
      tone[o + 3] = packed[o + 3] = 255;
    }
  }
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (height[y * size + wrap(x - 1, size)] - height[y * size + wrap(x + 1, size)]) * relief;
      const dy = (height[wrap(y - 1, size) * size + x] - height[wrap(y + 1, size) * size + x]) * relief;
      const l = Math.hypot(dx, dy, 1);
      const o = (y * size + x) * 4;
      normal[o] = (dx / l * 0.5 + 0.5) * 255;
      normal[o + 1] = (dy / l * 0.5 + 0.5) * 255;
      normal[o + 2] = (1 / l * 0.5 + 0.5) * 255;
      normal[o + 3] = 255;
    }
  }
  const texture = (data: Uint8Array, srgb = false) => {
    const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.repeat.set(repeat, repeat);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const shared = texture(packed);
  // One texture carries both maps: three reads occlusion from red and roughness from green.
  return { map: texture(tone, true), normalMap: texture(normal), roughnessMap: shared, aoMap: shared };
}

export const smooth = (a: number, b: number, x: number) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const once = <T,>(make: () => T) => { let value: T | undefined; return () => (value ??= make()); };

const COLS = 4;
const ROWS = 12;
// Running-bond bricks, each with its own tone, in soft recessed mortar.
export const brick = once(() => {
  const grainAt = field(512, 24, 3, 3);
  const stainAt = field(512, 3, 3, 21);
  return bake(512, 3.2, 1, (u, v, i) => {
    const row = Math.floor(v * ROWS);
    const x = u * COLS + (row % 2) * 0.5;
    const fx = x - Math.floor(x);
    const fy = v * ROWS - row;
    const edge = Math.min(Math.min(fx, 1 - fx) * 3, Math.min(fy, 1 - fy));
    const face = smooth(0.05, 0.17, edge);
    const grain = grainAt[i];
    const own = hash(wrap(Math.floor(x), COLS), row, 9);
    const stain = stainAt[i];
    return { height: face * (0.75 + own * 0.25) + grain * 0.22, tone: (0.5 + face * (0.26 + own * 0.2)) * (0.8 + stain * 0.35), rough: 0.72 + grain * 0.28, ao: 0.42 + face * 0.58 };
  });
});

// Paving slabs, also used for stone trim.
export const concrete = once(() => {
  const grainAt = field(256, 20, 3, 5);
  return bake(256, 2.4, 0.8, (u, v, i) => {
    const fx = (u * 2) % 1;
    const fy = (v * 2) % 1;
    const face = smooth(0.008, 0.045, Math.min(fx, 1 - fx, fy, 1 - fy));
    const grain = grainAt[i];
    const own = hash(Math.floor(u * 2), Math.floor(v * 2), 4);
    return { height: face * 0.8 + grain * 0.35, tone: (0.45 + face * 0.38) * (0.75 + grain * 0.3 + own * 0.14), rough: 0.62 + grain * 0.35, ao: 0.45 + face * 0.55 };
  });
});

// Wet asphalt: rough grain, with smooth low areas where the water collects.
export const asphalt = once(() => {
  const poolAt = field(512, 5, 3, 31);
  const grainAt = field(512, 96, 2, 7);
  const broadAt = field(512, 9, 3, 12);
  return bake(512, 2.2, 1, (_u, _v, i) => {
    const wet = smooth(0.5, 0.62, poolAt[i]);
    const grain = grainAt[i];
    const broad = broadAt[i];
    return { height: grain * (1 - wet) * 0.8, tone: (0.55 + grain * 0.3 + broad * 0.2) * (1 - wet * 0.45), rough: 0.92 - wet * 0.84, ao: 0.75 + grain * 0.25 };
  });
});

// Fresh snow: soft lumps with a fine sparkle of grain.
export const snowfield = once(() => {
  const lumpsAt = field(256, 5, 4, 51);
  const grainAt = field(256, 64, 2, 8);
  return bake(256, 2.6, 0.6, (_u, _v, i) => {
    const lumps = lumpsAt[i];
    const grain = grainAt[i];
    return { height: lumps * 1.6 + grain * 0.12, tone: 0.86 + lumps * 0.14, rough: 0.78 + grain * 0.2, ao: 0.7 + lumps * 0.3 };
  });
});

type Look = { rim?: number; rimColor?: string; sss?: number };

// Adds a fresnel rim and, for thin things (awnings, leaves, lamp globes), light scattering through them.
export function enhance<T extends THREE.MeshStandardMaterial>(material: T, { rim = 0.35, rimColor = '#F2A5A0', sss = 0 }: Look = {}): T {
  const color = new THREE.Color(rimColor);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: color.clone().multiplyScalar(rim) };
    shader.uniforms.uSss = { value: sss };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;\nuniform float uSss;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 lookDir = normalize(vViewPosition);
        reflectedLight.indirectDiffuse += uRim * pow(1.0 - saturate(dot(normal, lookDir)), 3.0);
        #if NUM_DIR_LIGHTS > 0
          vec3 sunDir = directionalLights[0].direction;
          float through = pow(saturate(dot(lookDir, -normalize(sunDir + normal * 0.35))), 2.0);
          float wrapLight = saturate((dot(normal, sunDir) + 0.7) / 1.7) - saturate(dot(normal, sunDir));
          reflectedLight.directDiffuse += uSss * (through * 1.4 + wrapLight * 0.6) * directionalLights[0].color * diffuseColor.rgb;
        #endif`);
  };
  material.customProgramCacheKey = () => 'malf-look';
  return material;
}
// A material without rim or scattering. It goes through the same shader as the others: every different shader is
// one more to compile before the scene can appear.
export const plainly = (parameters: THREE.MeshStandardMaterialParameters) => enhance(new THREE.MeshStandardMaterial(parameters), { rim: 0 });

// Volumetric fog for every material: the shader walks from the camera to the surface and sums a drifting,
// noisy density that is thick on the street and thin above the roofs. The street glows warm inside it.
// scene.fog carries the settings: near = time, far = density.
THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
  varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
  vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  vec3 fogRay = vFogWorld - cameraPosition;
  float fogLength = length(fogRay);
  float fogSum = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 q = cameraPosition + fogRay * ((float(i) + 0.5) / 6.0);
    float puff = sin(q.x * 0.8 + fogNear * 0.22) * sin(q.z * 0.6 - fogNear * 0.16 + q.y * 0.9);
    fogSum += (exp(-max(q.y + 0.9, 0.0) * 0.32) + 0.1) * (0.7 + 0.3 * puff);
  }
  float fogAmount = 1.0 - exp(-fogSum / 6.0 * max(fogLength - 9.0, 0.0) * fogFar);
  vec3 toStreet = vec3(1.0, 0.0, 2.5) - cameraPosition;
  vec3 fogDir = fogRay / fogLength;
  vec3 nearest = toStreet - fogDir * clamp(dot(toStreet, fogDir), 0.0, fogLength);
  vec3 fogGlow = mix(fogColor, vec3(0.6, 0.29, 0.17), 0.45 * exp(-dot(nearest, nearest) * 0.05));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogGlow, fogAmount);
#endif`;
