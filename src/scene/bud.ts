import * as THREE from 'three';

// One AirPod, modelled from the product photos: an egg-shaped head leaning towards the speaker, the stem behind it.
// It is described as a distance field (so head and stem melt into each other) and turned into a mesh once.
// Local axes: +x towards the speaker, +z the side that faces the ear, -z the outer side. 25 mm = 1 unit.

const HEAD = { x: 0.035, y: 0.246, z: 0.055, long: 0.36, short: 0.322, deep: 0.3, tilt: -0.72 };
const STEM = { z: -0.21, rx: 0.127, rz: 0.112, bottom: -0.62, top: 0.5, round: 0.075 };
const FLOOR = 0.03;
const NOZZLE = { at: new THREE.Vector3(0.272, 0.128, 0.215), out: new THREE.Vector3(0.76, -0.26, 0.6).normalize(), w: 0.118, h: 0.176, turn: 0.2 };
const flat = new THREE.Vector3(0, 1, 0).cross(NOZZLE.out).normalize();
const side = flat.clone().applyAxisAngle(NOZZLE.out, NOZZLE.turn);
const up = NOZZLE.out.clone().cross(side).normalize();
const tc = Math.cos(HEAD.tilt);
const ts = Math.sin(HEAD.tilt);

const mix = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const cut = (a: number, b: number, k: number) => -mix(-a, b, k);

// An egg: a tilted ellipsoid, a little fuller on the side of the speaker.
function head(x: number, y: number, z: number) {
  const px = x - HEAD.x; const py = y - HEAD.y; const pz = z - HEAD.z;
  const u = px * tc + py * ts;
  const v = -px * ts + py * tc;
  const short = HEAD.short * (1 + u * 0.1);
  const a = u / HEAD.long; const b = v / short; const c = pz / HEAD.deep;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const k1 = Math.hypot(a / HEAD.long, b / short, c / HEAD.deep);
  return k1 < 1e-6 ? -HEAD.deep : (k0 * (k0 - 1)) / k1;
}
function stem(x: number, y: number, z: number) {
  // the top leans into the head
  const bend = Math.max(0, y - 0.12);
  const pz = z - STEM.z - bend * bend * 0.85;
  const ring = (Math.hypot(x / STEM.rx, pz / STEM.rz) - 1) * STEM.rz + STEM.round;
  const half = (STEM.top - STEM.bottom) / 2;
  const tall = Math.abs(y - (STEM.top + STEM.bottom) / 2) - half + STEM.round;
  const body = Math.min(Math.max(ring, tall), 0) + Math.hypot(Math.max(ring, 0), Math.max(tall, 0)) - STEM.round;
  // the shallow groove for the fingers, on the side of the speaker
  const groove = Math.hypot(x - 0.158, Math.max(Math.abs(y + 0.17) - 0.17, 0), pz - 0.078) - 0.066;
  return cut(body, groove, 0.025);
}
export function budField(x: number, y: number, z: number) {
  const shape = mix(head(x, y, z), stem(x, y, z), 0.07);
  // the speaker sits in a recess with a soft rim
  const dx = x - NOZZLE.at.x; const dy = y - NOZZLE.at.y; const dz = z - NOZZLE.at.z;
  const w = dx * NOZZLE.out.x + dy * NOZZLE.out.y + dz * NOZZLE.out.z;
  if (w < -0.12) return shape;
  const u = dx * side.x + dy * side.y + dz * side.z;
  const v = dx * up.x + dy * up.y + dz * up.z;
  const oval = (Math.hypot(u / NOZZLE.w, v / NOZZLE.h) - 1) * NOZZLE.w;
  return cut(shape, cut(oval, w + FLOOR, 0.025), 0.04);
}

type Field = (x: number, y: number, z: number) => number;
const E = 0.003;
function normalAt(p: THREE.Vector3, out: THREE.Vector3, field: Field = budField) {
  return out.set(
    field(p.x + E, p.y, p.z) - field(p.x - E, p.y, p.z),
    field(p.x, p.y + E, p.z) - field(p.x, p.y - E, p.z),
    field(p.x, p.y, p.z + E) - field(p.x, p.y, p.z - E),
  ).normalize();
}

// Surface nets: one vertex for every cell the surface crosses, then pulled exactly onto it.
// How closed-in each point is (ambient occlusion) is stored in the vertex colours.
function meshField(field: Field, min: number[], max: number[], step: number, shade: number) {
  const [nx, ny, nz] = min.map((v, i) => Math.ceil((max[i] - v) / step) + 1);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const grid = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) grid[at(i, j, k)] = field(min[0] + i * step, min[1] + j * step, min[2] + k * step);
  const cell = new Int32Array(grid.length).fill(-1);
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const o = [0, 0, 0];
  const strides = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
    const base = at(i, j, k);
    if (Math.abs(grid[base]) > step * 4) continue;
    let count = 0;
    p.set(0, 0, 0);
    for (let e = 0; e < 12; e += 1) {
      const d = e >> 2; // edge direction
      const u = (d + 1) % 3; const v = (d + 2) % 3;
      o[d] = 0; o[u] = e & 1; o[v] = (e >> 1) & 1;
      const start = base + o[0] * strides[0] + o[1] * strides[1] + o[2] * strides[2];
      const f0 = grid[start]; const f1 = grid[start + strides[d]];
      if (f0 < 0 === f1 < 0) continue;
      o[d] = f0 / (f0 - f1);
      p.x += o[0]; p.y += o[1]; p.z += o[2];
      count += 1;
    }
    if (!count) continue;
    p.multiplyScalar(1 / count);
    p.set(min[0] + (i + p.x) * step, min[1] + (j + p.y) * step, min[2] + (k + p.z) * step);
    for (let r = 0; r < 2; r += 1) { normalAt(p, n, field); p.addScaledVector(n, -field(p.x, p.y, p.z) * 0.8); }
    normalAt(p, n, field);
    let closed = 0;
    for (let r = 1; r <= 4; r += 1) { const far = r * 0.045; closed += Math.max(0, far - field(p.x + n.x * far, p.y + n.y * far, p.z + n.z * far)) / far / 4; }
    const light = Math.max(0.12, 1 - closed * shade);
    cell[base] = position.length / 3;
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    color.push(light, light, Math.min(1, light * 1.02));
  }
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
    const base = at(i, j, k);
    for (let d = 0; d < 3; d += 1) {
      const inside = grid[base] < 0;
      if (inside === grid[base + strides[d]] < 0) continue;
      const u = strides[(d + 1) % 3]; const v = strides[(d + 2) % 3];
      const a = cell[base - u - v]; const b = cell[base - v]; const c = cell[base]; const e = cell[base - u];
      if (Math.min(a, b, c, e) < 0) continue;
      if (inside) index.push(a, b, c, a, c, e); else index.push(a, c, b, a, e, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

export const buildBud = () => meshField(budField, [-0.38, -0.66, -0.38], [0.46, 0.64, 0.42], 0.015, 0.6);

// The inside of the case: a tray carved by the shape of the two AirPods themselves.
export const SEAT = { x: 0.47, y: 0.07, z: 0.01, scale: 0.85 };
export function buildTray(a: number, b: number, top: number) {
  const k = SEAT.scale;
  const field: Field = (x, y, z) => {
    const wall = ((Math.abs(x / a) ** 2.7 + Math.abs(z / b) ** 2.7) ** (1 / 2.7) - 1) * b;
    const slab = Math.max(wall, y - top, top - 0.42 - y);
    // both halves are the same, mirrored
    const seat = budField((SEAT.x - Math.abs(x)) / k, (y - SEAT.y) / k, (z - SEAT.z) / k) * k - 0.02;
    return cut(slab, seat, 0.03);
  };
  return meshField(field, [-a - 0.05, top - 0.38, -b - 0.05], [a + 0.05, top + 0.05, b + 0.05], 0.022, 1);
}

// The hairline where the bottom of the stem is joined.
export function buildSeam() {
  const points = Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2;
    let r = 0.25;
    for (let m = 0; m < 40; m += 1) r -= budField(Math.cos(t) * r, -0.565, STEM.z + Math.sin(t) * r) * 0.9;
    return new THREE.Vector3(Math.cos(t) * r, -0.565, STEM.z + Math.sin(t) * r);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 96, 0.0016, 4, true);
}

// The round grille lies flat on the floor of the recess, clear of its soft edge.
export function buildSpeaker() {
  const geometry = new THREE.CircleGeometry(1, 56);
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(side.clone().multiplyScalar(NOZZLE.w * 0.82), up.clone().multiplyScalar(NOZZLE.h * 0.87), NOZZLE.out).setPosition(NOZZLE.at.clone().addScaledVector(NOZZLE.out, 0.007 - FLOOR)));
  geometry.computeVertexNormals();
  return geometry;
}

// A pill laid on the surface like a decal: grilles, sensor, contacts, the letter.
export function patch(from: [number, number, number], toward: [number, number, number], w: number, h: number, turn = 0, lift = 0.0035) {
  const dir = new THREE.Vector3(...toward).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(dir).negate();
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();
  const top = right.clone().cross(dir).normalize();
  const RINGS = 10;
  const AROUND = 56;
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const r = Math.min(w, h) / 2;
  // the outline is walked at a constant pace, so the straight sides follow the curve of the surface too
  const long = Math.max(w, h) - 2 * r;
  const outline = Array.from({ length: AROUND }, (_, j) => {
    let d = ((j + 0.5) / AROUND) * (2 * long + 2 * Math.PI * r);
    let q: [number, number];
    if (d < long) q = [long / 2 - d, r];
    else if ((d -= long) < Math.PI * r) q = [-long / 2 - Math.sin(d / r) * r, Math.cos(d / r) * r];
    else if ((d -= Math.PI * r) < long) q = [-long / 2 + d, -r];
    else { d -= long; q = [long / 2 + Math.sin(d / r) * r, -Math.cos(d / r) * r]; }
    return w >= h ? q : [-q[1], q[0]];
  });
  for (let i = 0; i <= RINGS; i += 1) for (let j = 0; j < AROUND; j += 1) {
    const k = i / RINGS;
    const x = k * outline[j][0];
    const y = k * outline[j][1];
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
