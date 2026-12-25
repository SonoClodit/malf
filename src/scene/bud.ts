import * as THREE from 'three';

// One AirPod, modelled from the product photos: an egg-shaped head leaning towards the speaker, the stem behind it.
// It is described as a distance field (so head and stem melt into each other) and turned into a mesh once.
// Local axes: +x towards the speaker, +z the side that faces the ear, -z the outer side. 25 mm = 1 unit.

const HEAD = { a: new THREE.Vector3(-0.025, 0.27, 0.03), ra: 0.298, b: new THREE.Vector3(0.15, 0.115, 0.075), rb: 0.215 };
const STEM = { z: -0.215, rx: 0.126, rz: 0.108, bottom: -0.62, top: 0.36, round: 0.07 };
const NOZZLE = { at: new THREE.Vector3(0.275, 0.12, 0.17), out: new THREE.Vector3(0.8, -0.24, 0.55).normalize(), w: 0.106, h: 0.166 };
const FLOOR = 0.026;
const side = new THREE.Vector3(0, 1, 0).cross(NOZZLE.out).normalize();
const up = NOZZLE.out.clone().cross(side).normalize();

const mix = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const cut = (a: number, b: number, k: number) => -mix(-a, b, k);

const axis = HEAD.b.clone().sub(HEAD.a);
const l2 = axis.lengthSq();
const rr = HEAD.ra - HEAD.rb;
const a2 = l2 - rr * rr;
function head(x: number, y: number, z: number) {
  const px = x - HEAD.a.x; const py = y - HEAD.a.y; const pz = z - HEAD.a.z;
  const t = px * axis.x + py * axis.y + pz * axis.z;
  const w = t - l2;
  const cx = px * l2 - axis.x * t; const cy = py * l2 - axis.y * t; const cz = pz * l2 - axis.z * t;
  const x2 = cx * cx + cy * cy + cz * cz;
  const y2 = t * t * l2;
  const z2 = w * w * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(w) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - HEAD.rb;
  if (Math.sign(t) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - HEAD.ra;
  return (Math.sqrt((x2 * a2) / l2) + t * rr) / l2 - HEAD.ra;
}
function stem(x: number, y: number, z: number) {
  const ring = (Math.hypot(x / STEM.rx, (z - STEM.z) / STEM.rz) - 1) * STEM.rz + STEM.round;
  const half = (STEM.top - STEM.bottom) / 2;
  const tall = Math.abs(y - (STEM.top + STEM.bottom) / 2) - half + STEM.round;
  const body = Math.min(Math.max(ring, tall), 0) + Math.hypot(Math.max(ring, 0), Math.max(tall, 0)) - STEM.round;
  // the shallow groove for the fingers
  const groove = Math.hypot(x, Math.max(Math.abs(y + 0.3) - 0.13, 0), z - STEM.z - STEM.rz - 0.055) - 0.072;
  return cut(body, groove, 0.02);
}
export function budField(x: number, y: number, z: number) {
  const shape = mix(head(x, y, z), stem(x, y, z), 0.085);
  // the speaker sits in a recess
  const dx = x - NOZZLE.at.x; const dy = y - NOZZLE.at.y; const dz = z - NOZZLE.at.z;
  const u = dx * side.x + dy * side.y + dz * side.z;
  const v = dx * up.x + dy * up.y + dz * up.z;
  const w = dx * NOZZLE.out.x + dy * NOZZLE.out.y + dz * NOZZLE.out.z;
  const hole = Math.max((Math.hypot(u / NOZZLE.w, v / NOZZLE.h) - 1) * NOZZLE.w, -w - FLOOR);
  return cut(shape, hole, 0.03);
}

const E = 0.002;
function normalAt(p: THREE.Vector3, out: THREE.Vector3) {
  return out.set(
    budField(p.x + E, p.y, p.z) - budField(p.x - E, p.y, p.z),
    budField(p.x, p.y + E, p.z) - budField(p.x, p.y - E, p.z),
    budField(p.x, p.y, p.z + E) - budField(p.x, p.y, p.z - E),
  ).normalize();
}

// Surface nets: one vertex for every cell the surface crosses, then pulled exactly onto it.
export function buildBud(step = 0.02) {
  const min = [-0.38, -0.67, -0.38];
  const size = [0.86, 1.32, 0.82].map((v) => Math.ceil(v / step) + 1);
  const [nx, ny, nz] = size;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) field[at(i, j, k)] = budField(min[0] + i * step, min[1] + j * step, min[2] + k * step);
  const cell = new Int32Array(field.length).fill(-1);
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const strides = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
    const base = at(i, j, k);
    let count = 0;
    p.set(0, 0, 0);
    for (let e = 0; e < 12; e += 1) {
      const d = e >> 2; // edge direction
      const u = (d + 1) % 3; const v = (d + 2) % 3;
      const o = [0, 0, 0]; o[u] = e & 1; o[v] = (e >> 1) & 1;
      const start = base + o[0] * strides[0] + o[1] * strides[1] + o[2] * strides[2];
      const f0 = field[start]; const f1 = field[start + strides[d]];
      if (f0 < 0 === f1 < 0) continue;
      o[d] = f0 / (f0 - f1);
      p.x += o[0]; p.y += o[1]; p.z += o[2];
      count += 1;
    }
    if (!count) continue;
    p.multiplyScalar(1 / count);
    p.set(min[0] + (i + p.x) * step, min[1] + (j + p.y) * step, min[2] + (k + p.z) * step);
    for (let r = 0; r < 2; r += 1) { normalAt(p, n); p.addScaledVector(n, -budField(p.x, p.y, p.z) * 0.9); }
    normalAt(p, n);
    cell[base] = position.length / 3;
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
  }
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
    const base = at(i, j, k);
    for (let d = 0; d < 3; d += 1) {
      const inside = field[base] < 0;
      if (inside === field[base + strides[d]] < 0) continue;
      const u = strides[(d + 1) % 3]; const v = strides[(d + 2) % 3];
      const [a, b, c, e] = [cell[base - u - v], cell[base - v], cell[base], cell[base - u]];
      if (inside) index.push(a, b, c, a, c, e); else index.push(a, c, b, a, e, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

// The round grille lies flat on the floor of the recess, clear of its soft edge.
export function buildSpeaker() {
  const geometry = new THREE.CircleGeometry(1, 56);
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(side.clone().multiplyScalar(NOZZLE.w * 0.8), up.clone().multiplyScalar(NOZZLE.h * 0.87), NOZZLE.out).setPosition(NOZZLE.at.clone().addScaledVector(NOZZLE.out, 0.007 - FLOOR)));
  geometry.computeVertexNormals();
  return geometry;
}

// A pill laid on the surface like a decal: grilles, sensor, contacts, the letter.
export function patch(from: [number, number, number], toward: [number, number, number], w: number, h: number, turn = 0, lift = 0.003) {
  const dir = new THREE.Vector3(...toward).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(dir).negate();
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();
  const top = right.clone().cross(dir).normalize();
  const RINGS = 7;
  const AROUND = 40;
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const r = Math.min(w, h) / 2;
  for (let i = 0; i <= RINGS; i += 1) for (let j = 0; j < AROUND; j += 1) {
    const t = ((j + 0.5) / AROUND) * Math.PI * 2;
    const c = Math.cos(t); const s = Math.sin(t); const k = i / RINGS;
    const x = k * (c * r + Math.sign(c) * (w / 2 - r));
    const y = k * (s * r + Math.sign(s) * (h / 2 - r));
    const a = x * Math.cos(turn) - y * Math.sin(turn);
    const b = x * Math.sin(turn) + y * Math.cos(turn);
    p.set(...from).addScaledVector(dir, -0.5).addScaledVector(right, a).addScaledVector(top, b);
    for (let m = 0; m < 60; m += 1) { const d = budField(p.x, p.y, p.z); if (d < 0.0004) break; p.addScaledVector(dir, d * 0.85); }
    normalAt(p, n);
    p.addScaledVector(n, lift);
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    uv.push(x / w + 0.5, y / h + 0.5);
    if (!i) continue;
    const j2 = (j + 1) % AROUND; const low = (i - 1) * AROUND; const high = i * AROUND;
    index.push(low + j, high + j, low + j2, low + j2, high + j, high + j2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}
