import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const matrix = new THREE.Matrix4();
const tint = new THREE.Color();

// Collects coloured pieces and merges them into one geometry: a whole street costs one draw call per material.
export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  get empty() { return this.parts.length === 0; }

  // low < 1 darkens the vertices at the foot of the piece, like the occlusion where a wall meets the ground.
  add(source: THREE.BufferGeometry, color: string, at?: [number, number, number], turn = 0, gain = 1, low = 1) {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const position = geometry.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    tint.set(color).multiplyScalar(gain);
    for (let i = 0; i < position.count; i += 1) {
      const k = low + (1 - low) * ((position.getY(i) - min.y) / Math.max(1e-6, max.y - min.y));
      colors.set([tint.r * k, tint.g * k, tint.b * k], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (turn) geometry.applyMatrix4(matrix.makeRotationY(turn));
    if (at) geometry.translate(...at);
    this.parts.push(geometry);
    return this;
  }

  // Texture coordinates are in scene units, so bricks keep the same size on every wall.
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, gain = 1, low = 1) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
    const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i += 1) { const [su, sv] = sides[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    return this.add(geometry, color, [x, y, z], 0, gain, low);
  }

  cylinder(top: number, bottom: number, h: number, x: number, y: number, z: number, color: string, sides = 12, gain = 1) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), color, [x, y, z], 0, gain);
  }

  build() {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((part) => part.dispose());
    this.parts = [];
    return merged;
  }
}

// Text and drawings painted once on a canvas.
export function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
