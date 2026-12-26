import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { Batch, paint } from './batch';
import { Decor, isWet, type Poster } from './Decor';
import { Effects } from './Effects';
import { LOOKS } from './looks';
import { matter, metreUv, mood, plasterRelief, relief, skinRelief, weaveRelief, woodRelief } from './matter';
import { STILL } from './motion';
import { fbm } from './surfaces';
import { paintView, Shafts, SUN } from './World';

// The bedroom, in metres, from the floor plan and the photos: x from the windows to the door, z from the wall
// with the desk (where the films are projected) to the wall with the bed.
const W = 5.2;
const D = 4;
const H = 2.95;
const BED = { x: 1.6, w: 1.4, foot: 1.95, top: 0.54 };
const SCREEN = { x: 1.75, y: 1.84, w: 2.4, h: 1.35 };
const LENS = new THREE.Vector3(0.62, 0.62, 3.56);
const SEAT = new THREE.Vector3(1.75, 1.12, 3.45);

// The surprise plays 'film' and 'end'. The cinema shows the covers ('browse'), then the room dressed as a film ('theme').
export type RoomPhase = 'enter' | 'bed' | 'film' | 'end' | 'browse' | 'theme';
export type Title = { id: string; title: string; year: number; cover: string };
type Evening = { title?: Title; gaze?: RefObject<{ x: number; y: number }>; quick?: boolean };
type Props = Evening & { phase: RoomPhase; large: boolean; video: HTMLVideoElement | null; photos: string[] | null; onSeated: () => void; onEnd: () => void };

const WHITE = '#E9E4DA';
const WOOD = '#B99B80';
const NAVY = '#161B33';

/* ---------- Textures ---------- */

// Dark polished terrazzo with pale chips.
const terrazzo = () => paint(1024, 1024, (ctx) => {
  ctx.fillStyle = '#23282B';
  ctx.fillRect(0, 0, 1024, 1024);
  const tones = ['#2E3638', '#1A1E21', '#3B4544', '#151819', '#46504C', '#5A5F56', '#8B8674', '#C9C2AE'];
  for (let i = 0; i < 5200; i += 1) {
    const pale = Math.random();
    ctx.fillStyle = tones[pale > 0.985 ? 7 : pale > 0.95 ? 6 : Math.floor(Math.random() * 6)];
    const x = Math.random() * 1024; const y = Math.random() * 1024; const r = 2 + Math.random() ** 2 * 15; const turn = Math.random() * 6;
    for (const ox of [0, x < 40 ? 1024 : -1024]) {
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) { const a = turn + (k / 6) * Math.PI * 2; const l = r * (0.6 + 0.4 * Math.abs(Math.sin(i * 7.3 + k * 2.1))); ctx.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l * 0.8); }
      ctx.fill();
    }
  }
});
// Plaster, darker towards the corners like a real room.
const plaster = (tone: string) => paint(512, 288, (ctx) => {
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 512, 288);
  const shade = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(38,26,24,0.5)'); g.addColorStop(0.35, 'rgba(38,26,24,0.14)'); g.addColorStop(1, 'rgba(38,26,24,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 288);
  };
  shade(0, 0, 52, 0); shade(512, 0, 460, 0); shade(0, 0, 0, 40); shade(0, 288, 0, 236);
});
// The green blanket, in squares with a stitched border.
const GREENS = ['#2F6B4C', '#3F8260', '#25563D', '#4E9470', '#356F55', '#1F4A35'];
const quilt = (relief: boolean, tones = GREENS) => paint(512, 512, (ctx) => {
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) {
    const x = i * 128; const y = j * 128;
    if (relief) {
      const g = ctx.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 86);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.7, '#BBBBBB'); g.addColorStop(1, '#222222');
      ctx.fillStyle = g; ctx.fillRect(x, y, 128, 128);
      continue;
    }
    ctx.fillStyle = tones[(i * 2 + j * 3 + (i & j)) % 6];
    ctx.fillRect(x, y, 128, 128);
    ctx.strokeStyle = 'rgba(214,236,220,0.28)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.strokeRect(x + 7, y + 7, 114, 114);
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(8,26,18,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 128, 128);
  }
});
// Where the furniture meets the floor no light arrives: soft dark shapes, from the floor plan.
const contactShade = () => paint(520, 400, (ctx) => {
  ctx.clearRect(0, 0, 520, 400);
  const dark = (x0: number, z0: number, x1: number, z1: number, k: number, soft: number) => {
    ctx.shadowColor = `rgba(6,3,5,${k})`; ctx.shadowBlur = soft; ctx.shadowOffsetX = 2000; ctx.fillStyle = '#000000';
    ctx.fillRect(x0 * 100 - 2000, z0 * 100, (x1 - x0) * 100, (z1 - z0) * 100);
  };
  dark(0.88, 1.92, 2.32, 4, 0.85, 34); dark(2.42, 3.4, 5.2, 4, 0.8, 26); dark(0.2, 3.38, 0.84, 3.86, 0.8, 22);
  dark(1.02, 0.08, 1.42, 0.68, 0.75, 18); dark(1.58, 0, 2.36, 0.42, 0.75, 20); dark(2.62, 0.14, 3.24, 0.82, 0.6, 26);
  dark(3.5, 0.12, 4.15, 0.62, 0.35, 30); dark(0.42, 0.7, 0.88, 1.18, 0.35, 26); dark(4.52, 2.52, 4.95, 2.92, 0.35, 24);
  dark(-0.2, -0.2, 5.4, 0.02, 0.7, 24); dark(-0.2, -0.2, 0.02, 4.2, 0.7, 24); dark(5.18, -0.2, 5.4, 4.2, 0.7, 24);
});
const heartsRug = () => paint(256, 512, (ctx) => {
  ctx.fillStyle = '#CFC4AE'; ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#6C5F52'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, 232, 488); ctx.strokeRect(84, 110, 88, 292);
  ctx.fillStyle = '#6C5F52';
  const heart = (x: number, y: number) => { ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.bezierCurveTo(x - 30, y - 6, x - 13, y - 26, x, y - 9); ctx.bezierCurveTo(x + 13, y - 26, x + 30, y - 6, x, y + 16); ctx.fill(); };
  for (let i = 0; i < 6; i += 1) { heart(48, 56 + i * 80); heart(208, 56 + i * 80); }
  heart(128, 62); heart(128, 454);
  for (let y = 122; y < 396; y += 14) for (let x = 94; x < 166; x += 14) ctx.fillRect(x, y, 6, 6);
});
// The building across the street, at night.
const outside = () => paint(1024, 512, (ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#1B1A33'); sky.addColorStop(1, '#4A3240');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#2A212B'; ctx.fillRect(0, 96, 1024, 416);
  for (let x = 14; x < 1010; x += 44) for (let y = 116; y < 500; y += 46) {
    const lit = Math.random();
    ctx.fillStyle = '#3A2F3A'; ctx.fillRect(x - 2, y - 2, 21, 30);
    const g = ctx.createLinearGradient(0, y, 0, y + 26);
    g.addColorStop(0, lit > 0.72 ? '#C98F4E' : '#17131D'); g.addColorStop(1, lit > 0.72 ? '#E9BE7E' : '#221C28');
    ctx.fillStyle = g; ctx.fillRect(x, y, 17, 26);
    ctx.fillStyle = '#3A2F3A'; ctx.fillRect(x + 8, y, 1.5, 26);
  }
});

// The same blanket in the two colours of a film.
const shadeOf = (color: string, k: number) => `#${c1.set(color).multiplyScalar(k).getHexString()}`;
const quiltOf = ([main, other]: [string, string]) => quilt(false, [main, shadeOf(main, 1.35), shadeOf(main, 0.7), other, shadeOf(main, 1.12), shadeOf(main, 0.5)]);
// A cover that is missing: the title, as on an old cinema card.
function titleCard({ title, year }: Title) {
  return paint(512, 768, (ctx) => {
    ctx.fillStyle = '#451425'; ctx.fillRect(0, 0, 512, 768);
    ctx.strokeStyle = '#C5949E'; ctx.lineWidth = 3; ctx.strokeRect(26, 26, 460, 716); ctx.strokeRect(38, 38, 436, 692);
    ctx.fillStyle = '#F9F4EA'; ctx.textAlign = 'center'; ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
    const lines: string[] = [];
    title.split(' ').forEach((word) => { const last = lines[lines.length - 1]; if (last !== undefined && ctx.measureText(`${last} ${word}`).width < 380) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word); });
    lines.forEach((line, i) => ctx.fillText(line, 256, 384 + (i - (lines.length - 1) / 2) * 66));
    ctx.fillStyle = '#C5949E'; ctx.font = '500 34px Manrope, sans-serif'; ctx.fillText(String(year), 256, 670);
  });
}

/* ---------- Shapes ---------- */

// Texture coordinates of a flat piece, in metres.
const rounded = (w: number, h: number, d: number, r = 0.012) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

function buildFurniture() {
  const matte = new Batch();
  const wood = new Batch();
  const cloth = new Batch();
  const shiny = new Batch();
  const put = (batch: Batch, color: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r = 0.01, low = 1) =>
    batch.add(rounded(x1 - x0, y1 - y0, z1 - z0, r), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0, 1, low);

  // skirting board and the pillar beside the bed
  put(matte, '#4A3128', 0, W, 0, 0.09, 0, 0.018, 0.004);
  put(matte, '#4A3128', 0, W, 0, 0.09, D - 0.018, D, 0.004);
  put(matte, '#4A3128', W - 0.018, W, 0, 0.09, 1.98, D, 0.004);
  put(matte, WHITE, 0, 0.5, 0, H, D - 0.14, D + 0.02, 0.004);

  // wardrobe: two doors, the chest of drawers, two doors
  const from = 2.44; const col = 0.452; const front = D - 0.6;
  put(matte, '#CFC9BE', from, from + col * 6, 0, 2.66, front + 0.02, D, 0.004);
  for (let i = 0; i < 6; i += 1) {
    const x = from + i * col;
    put(matte, WHITE, x + 0.003, x + col - 0.003, 1.42, 2.65, front, front + 0.03, 0.005);
    const knob = x + (i % 2 ? 0.05 : col - 0.05);
    put(shiny, '#C9B48C', knob - 0.012, knob + 0.012, 1.48, 1.56, front - 0.025, front + 0.005, 0.008);
    if (i === 2 || i === 3) continue;
    put(matte, WHITE, x + 0.003, x + col - 0.003, 0.06, 1.412, front, front + 0.03, 0.005);
    put(shiny, '#C9B48C', knob - 0.012, knob + 0.012, 1.27, 1.35, front - 0.025, front + 0.005, 0.008);
  }
  for (let i = 0; i < 9; i += 1) {
    const y = 0.06 + i * 0.1502; const x = from + col * 2;
    put(matte, WHITE, x + 0.003, x + col * 2 - 0.003, y, y + 0.144, front, front + 0.03, 0.005);
    for (const k of [0.2, 0.7]) put(shiny, '#C9B48C', x + k, x + k + 0.07, y + 0.066, y + 0.084, front - 0.022, front + 0.005, 0.007);
  }

  // bed: headboard, frame, mattress, pillows
  const left = BED.x - BED.w / 2; const right = BED.x + BED.w / 2;
  put(wood, WOOD, left - 0.03, right + 0.03, 0.22, 1.02, D - 0.05, D - 0.01, 0.02);
  put(wood, WOOD, left, right, 0.16, 0.28, BED.foot + 0.04, D - 0.05);
  for (const x of [left + 0.1, right - 0.1]) shiny.cylinder(0.025, 0.025, 0.17, x, 0.085, BED.foot + 0.14, '#A8A8AC');
  put(cloth, '#EDE9E2', left + 0.01, right - 0.01, 0.27, 0.5, BED.foot + 0.05, D - 0.06, 0.06);

  // bedside table, with the thin black lamp and the projector
  put(wood, WOOD, 0.2, 0.84, 0.47, 0.5, 3.36, 3.84);
  put(wood, WOOD, 0.22, 0.82, 0.05, 0.47, 3.4, 3.83);
  for (const y of [0.07, 0.27]) put(wood, '#C7AA8F', 0.23, 0.81, y, y + 0.185, 3.385, 3.41, 0.006);
  put(shiny, '#101013', 0.25, 0.41, 0.5, 0.515, 3.66, 3.8, 0.006);
  put(shiny, '#101013', 0.32, 0.345, 0.51, 0.93, 3.74, 3.755, 0.005);
  put(shiny, '#101013', 0.3, 0.62, 0.925, 0.94, 3.73, 3.765, 0.005);
  put(matte, '#F0EEEA', 0.5, 0.74, 0.525, 0.7, 3.57, 3.8, 0.035);
  put(shiny, '#1B1B20', 0.53, 0.71, 0.55, 0.68, 3.562, 3.58, 0.03);
  for (const x of [0.54, 0.7]) shiny.cylinder(0.012, 0.012, 0.03, x, 0.512, 3.7, '#333338');
  for (let i = 0; i < 6; i += 1) put(shiny, '#2A2A30', 0.739, 0.742, 0.57 + i * 0.018, 0.578 + i * 0.018, 3.63, 3.75, 0.001);

  // desk by the window, its drawers, the turquoise chair
  put(wood, '#CDB18F', 0.12, 1.46, 0.72, 0.75, 0.04, 0.72);
  put(matte, '#33343C', 0.16, 0.19, 0, 0.72, 0.08, 0.66);
  put(matte, '#33343C', 0.19, 1.05, 0.36, 0.7, 0.06, 0.08);
  put(wood, WOOD, 1.02, 1.42, 0.05, 0.62, 0.1, 0.66);
  for (let i = 0; i < 3; i += 1) { put(wood, '#C7AA8F', 1.03, 1.41, 0.06 + i * 0.188, 0.238 + i * 0.188, 0.655, 0.675, 0.005); put(shiny, '#9A9AA0', 1.16, 1.28, 0.145 + i * 0.188, 0.155 + i * 0.188, 0.67, 0.69, 0.004); }
  put(cloth, '#1D7FA8', 0.42, 0.88, 0.42, 0.51, 0.72, 1.16, 0.035);
  cloth.add(rounded(0.44, 0.52, 0.07, 0.03).rotateX(0.09), '#1D7FA8', [0.65, 0.75, 1.17]);
  for (const x of [0.45, 0.85]) { put(shiny, '#121215', x - 0.02, x + 0.02, 0, 0.44, 0.74, 0.78, 0.006); put(shiny, '#121215', x - 0.02, x + 0.02, 0, 0.5, 1.11, 1.15, 0.006); put(shiny, '#121215', x - 0.012, x + 0.012, 0.16, 0.19, 0.78, 1.12, 0.004); }

  // the white shelf
  const s0 = 1.58; const s1 = 2.36;
  put(matte, WHITE, s0, s0 + 0.025, 0, 1.06, 0.02, 0.42, 0.004);
  put(matte, WHITE, s1 - 0.025, s1, 0, 1.06, 0.02, 0.42, 0.004);
  put(matte, '#B9B3A8', s0, s1, 0, 1.05, 0.015, 0.03, 0.002);
  for (const y of [0.05, 0.39, 0.72, 1.045]) put(matte, WHITE, s0, s1, y - 0.012, y + 0.013, 0.02, 0.42, 0.004);
  const books = ['#7A2F3A', '#C98F4E', '#2F5D73', '#D8C7A6', '#4B6B57', '#8C5A6B', '#33425C'];
  let x = s0 + 0.05;
  for (let i = 0; x < s1 - 0.12; i += 1) { const w = 0.022 + ((i * 7) % 5) * 0.006; if (i !== 9) put(matte, books[i % 7], x, x + w, 0.735, 0.92 + ((i * 5) % 4) * 0.022, 0.12, 0.32, 0.003); x += w + 0.004; }
  put(cloth, '#1D7FA8', s0 + 0.08, s0 + 0.4, 0.41, 0.62, 0.08, 0.36, 0.02);
  put(matte, '#D8C7A6', s0 + 0.44, s1 - 0.08, 0.41, 0.53, 0.08, 0.36, 0.01);

  // the navy armchair and the low table
  put(cloth, NAVY, 2.62, 3.24, 0.24, 0.45, 0.16, 0.82, 0.06);
  cloth.add(rounded(0.6, 0.62, 0.13, 0.055).rotateX(-0.14), NAVY, [2.93, 0.68, 0.16]);
  for (const cx of [2.68, 3.18]) for (const cz of [0.22, 0.76]) put(shiny, '#121215', cx - 0.02, cx + 0.02, 0, 0.26, cz - 0.02, cz + 0.02, 0.005);
  put(wood, WOOD, 3.5, 4.15, 0.4, 0.43, 0.12, 0.62);
  for (const cx of [3.54, 4.11]) for (const cz of [0.16, 0.58]) put(matte, '#33343C', cx - 0.02, cx + 0.02, 0, 0.4, cz - 0.02, cz + 0.02, 0.004);

  // the bentwood chair beside the door
  const tube = (points: number[][], r: number) => shiny.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as [number, number, number])))), 40, r, 8), '#141013');
  shiny.cylinder(0.205, 0.205, 0.03, 4.72, 0.46, 2.72, '#141013', 32);
  wood.add(new THREE.CylinderGeometry(0.17, 0.17, 0.034, 32), WOOD, [4.72, 0.461, 2.72]);
  tube([[4.92, 0, 2.55], [4.9, 0.46, 2.56], [4.97, 0.8, 2.55], [4.98, 0.93, 2.72], [4.97, 0.8, 2.89], [4.9, 0.46, 2.88], [4.92, 0, 2.89]], 0.014);
  tube([[4.9, 0.47, 2.63], [4.955, 0.74, 2.63], [4.965, 0.82, 2.72], [4.955, 0.74, 2.81], [4.9, 0.47, 2.81]], 0.01);
  tube([[4.53, 0, 2.57], [4.57, 0.45, 2.6]], 0.015); tube([[4.53, 0, 2.87], [4.57, 0.45, 2.84]], 0.015);

  // door with its frosted glass, frames of the windows
  for (const [z0, z1] of [[0.45, 0.53], [1.9, 1.98]]) put(matte, WHITE, W - 0.05, W, 0, 2.2, z0, z1, 0.004);
  put(matte, WHITE, W - 0.05, W, 2.12, 2.2, 0.45, 1.98, 0.004);
  for (const z of [0.53, 1.215]) {
    put(matte, WHITE, W - 0.045, W - 0.01, 0, 2.12, z, z + 0.14, 0.006); put(matte, WHITE, W - 0.045, W - 0.01, 0, 2.12, z + 0.545, z + 0.685, 0.006);
    put(matte, WHITE, W - 0.045, W - 0.01, 0, 0.3, z, z + 0.685, 0.006); put(matte, WHITE, W - 0.045, W - 0.01, 1.98, 2.12, z, z + 0.685, 0.006);
  }
  put(shiny, '#C9B48C', W - 0.1, W - 0.04, 1.03, 1.05, 1.24, 1.36, 0.008);
  for (const [z0, z1] of [[0.2, 1.84], [2.24, 3.8]]) {
    const mid = (z0 + z1) / 2;
    for (const z of [z0, mid - 0.035, z1 - 0.07]) put(matte, WHITE, -0.03, 0.05, 0.92, 2.6, z, z + 0.07, 0.006);
    for (const y of [0.9, 2.55]) put(matte, WHITE, -0.03, y < 1 ? 0.1 : 0.05, y, y + 0.06, z0, z1, 0.006);
  }
  put(matte, WHITE, 0.02, 0.2, 2.72, 2.86, 0.02, 3.86, 0.008);

  return { matte: metreUv(matte.build()), wood: metreUv(wood.build()), cloth: metreUv(cloth.build()), shiny: shiny.build() };
}

// The wall of the windows, with its two openings.
function buildWindowWall() {
  const shape = new THREE.Shape([[0, 0], [D, 0], [D, H], [0, H]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [a, b] of [[0.2, 1.84], [2.24, 3.8]]) shape.holes.push(new THREE.Path([[a, 0.92], [a, 2.6], [b, 2.6], [b, 0.92]].map(([x, y]) => new THREE.Vector2(x, y))));
  const geometry = new THREE.ShapeGeometry(shape);
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) / D, uv.getY(i) / H);
  return geometry;
}

// The blanket: it falls over the edges, and two pairs of legs are under it.
function buildBlanket() {
  const nx = 120; const nz = 130;
  const drop = 0.36; const head = 3.42;
  const total = BED.w + drop * 2; const length = head - BED.foot + drop;
  const position: number[] = []; const uv: number[] = []; const index: number[] = [];
  const bend = (over: number): [number, number] => { // how far out, how far down
    const r = 0.055;
    const a = Math.min(over / r, Math.PI / 2);
    return [Math.sin(a) * r, (1 - Math.cos(a)) * r + Math.max(0, over - (r * Math.PI) / 2)];
  };
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const u = (i / nx - 0.5) * total;
    const v = (j / nz) * length; // from the head to the foot
    const z0 = head - v;
    // beyond the edges the cloth falls; around the corner it turns as one piece
    const au = Math.max(0, Math.abs(u) - BED.w / 2); const az = Math.max(0, BED.foot - z0);
    const over = Math.hypot(au, az);
    const [out, hang] = bend(Math.min(over, drop + 0.02));
    const fold = Math.min(1, hang / 0.25);
    let y = BED.top + 0.015 - hang;
    const on = 1 - Math.min(1, hang / 0.05);
    const wx = BED.x + u;
    let body = 0;
    for (const [cx, foot] of [[1.66, 2.2], [1.87, 2.24], [1.17, 2.12], [1.36, 2.16]]) {
      const spread = Math.exp(-(((wx - cx) / 0.105) ** 2));
      const near = THREE.MathUtils.smoothstep(z0, foot - 0.2, foot + 0.04);
      body += (1 - body / 0.2) * spread * near * (0.05 + 0.062 * Math.exp(-(((z0 - foot - 0.04) / 0.14) ** 2)));
    }
    y += on * (body + 0.022 * (fbm(wx / 2.4, z0 / 2.4, 9, 3, 7) - 0.4) + 0.006 * Math.sin(z0 * 23 + wx * 9));
    const along = Math.atan2(az, au) * 0.4 + (au > 0 ? z0 : 0) + (az > 0 ? wx : 0);
    const reach = over > 0 ? (out + fold * (0.02 * Math.sin(along * 17) + 0.01 * Math.sin(along * 41))) / over : 0;
    position.push(over > 0 && au > 0 ? BED.x + Math.sign(u) * (BED.w / 2 + au * reach) : wx, Math.max(0.06, y), az > 0 ? BED.foot - az * reach : z0);
    uv.push(wx / 0.92, z0 / 0.92);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function buildCurtain(z0: number, z1: number, folds: number) {
  const geometry = new THREE.PlaneGeometry(1, 1, folds * 10, 14);
  const p = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 1) {
    const t = p.getX(i) + 0.5; const y = p.getY(i) + 0.5;
    const a = t * folds * Math.PI * 2;
    p.setXYZ(i, 0.13 + Math.sin(a + Math.sin(t * 9) * 0.8) * (0.028 + 0.025 * (1 - y)) + 0.012 * Math.sin(a * 2.3), 0.04 + y * 2.7, z0 + t * (z1 - z0) + Math.cos(a) * 0.012);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildPillow() {
  const geometry = new THREE.SphereGeometry(1, 40, 28);
  const p = geometry.getAttribute('position') as THREE.BufferAttribute;
  const flat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); p.setXYZ(i, flat(x) * 0.31, y * 0.085 * (1 - 0.35 * Math.abs(x * z)), flat(z) * 0.2); }
  geometry.computeVertexNormals();
  return geometry;
}

// The light of the projector: many faint slices of the picture, from the lens to the wall.
const SLICES = 34;
function buildBeam() {
  const position: number[] = []; const uv: number[] = []; const far: number[] = []; const index: number[] = [];
  for (let i = 0; i < SLICES; i += 1) {
    const t = 0.03 + 0.9 * (i / (SLICES - 1));
    const x = THREE.MathUtils.lerp(LENS.x, SCREEN.x, t); const y = THREE.MathUtils.lerp(LENS.y, SCREEN.y, t);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { position.push(x + (u - 0.5) * SCREEN.w * t, y + (v - 0.5) * SCREEN.h * t, LENS.z * (1 - t)); uv.push(u, v); far.push(t); }
    const k = i * 4; index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('far', new THREE.Float32BufferAttribute(far, 1));
  geometry.setIndex(index);
  return geometry;
}

/* ---------- The film ---------- */

const FILM_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// Two pictures at a time, each whole over a blurred copy of itself. A projector only adds light to the wall.
const FILM_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D a; uniform sampler2D b; uniform float ra; uniform float rb; uniform float za; uniform float zb;
uniform float blend; uniform float power; uniform float focus; uniform float video;
const float R = ${(SCREEN.w / SCREEN.h).toFixed(4)};
vec3 soft(sampler2D t, vec2 p, float lod, float r) {
  vec3 c = textureLod(t, p, lod).rgb;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996; float l = sqrt((float(i) + 1.0) / 12.0) * r;
    c += textureLod(t, p + vec2(cos(a), sin(a)) * l, lod).rgb;
  }
  return c / 13.0;
}
vec3 frame(sampler2D t, float r, float z) {
  if (r <= 0.0) return vec3(0.0);
  vec2 p = vUv - 0.5;
  vec2 cover = r > R ? vec2(R / r, 1.0) : vec2(1.0, r / R);
  vec3 back = soft(t, p * cover * 0.86 + 0.5, 5.0, 0.055) * 0.26;
  vec2 fit = r > R ? vec2(1.0, r / R) : vec2(R / r, 1.0);
  vec2 q = p * fit / z;
  if (abs(r / R - 1.0) < 0.35) q = p * cover / z;
  vec2 e = smoothstep(vec2(0.5), vec2(0.497), abs(q));
  vec3 full = focus > 0.02 ? soft(t, q + 0.5, focus * 4.5, focus * 0.05) : texture2D(t, q + 0.5).rgb;
  return mix(back, full, e.x * e.y);
}
void main() {
  vec3 c = mix(frame(a, ra, za), frame(b, rb, zb), blend);
  if (video > 0.5) c = sRGBTransferEOTF(vec4(c, 1.0)).rgb; // three hands over video frames still encoded
  vec2 d = 0.5 - abs(vUv - 0.5);
  float edge = smoothstep(0.0, 0.006, d.x) * smoothstep(0.0, 0.01, d.y);
  float v = 1.0 - 0.16 * dot((vUv - 0.5) * 1.6, (vUv - 0.5) * 1.6);
  gl_FragColor = vec4((c * v + vec3(0.012, 0.012, 0.016)) * power * edge, 1.0);
  #include <colorspace_fragment>
}`;
const BEAM_VERTEX = 'attribute float far; varying float vFar; varying vec3 vAt; varying vec2 vUv; void main() { vFar = far; vAt = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BEAM_FRAGMENT = `
varying float vFar; varying vec3 vAt; varying vec2 vUv; uniform vec3 tint; uniform float power; uniform float time;
void main() {
  float smoke = 0.7 + 0.3 * sin(vAt.x * 5.0 + time * 0.5) * sin(vAt.y * 7.0 - time * 0.37) * sin(vAt.z * 4.0 + time * 0.23);
  vec2 d = 0.5 - abs(vUv - 0.5);
  float soft = smoothstep(0.0, 0.16, d.x) * smoothstep(0.0, 0.2, d.y);
  float k = 0.17 * pow(1.0 - vFar, 1.5) / (0.12 + vFar) * soft * smoke;
  gl_FragColor = vec4(tint * k * power, 1.0);
}`;

const PHOTO_S = 5;
const BLEND_S = 1.1;
const DUST = 90;

const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => { const k = clamp(t, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const c1 = new THREE.Color();
const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;

// From the door, past the window and the desk, to the bed.
const PATH = new THREE.CatmullRomCurve3([[4.75, 1.62, 0.75], [4.2, 1.6, 1.05], [3.1, 1.52, 1.9], [2.1, 1.35, 3.0], SEAT.toArray()].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
const GAZE = new THREE.CatmullRomCurve3([[1.35, 0.9, 3.5], [0.9, 0.95, 2.9], [0.5, 1.05, 1.3], [1.3, 1.2, 0.2], [SCREEN.x, 1.5, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
const PATH_S = 11;
const QUICK_S = 4.6; // to choose a film nobody wants to wait

type Slide = { texture: THREE.Texture; ratio: number; tint: THREE.Color };
const probe = document.createElement('canvas');
probe.width = probe.height = 1;
// The average colour of a picture: it lights the room.
function average(source: CanvasImageSource, tint: THREE.Color) {
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.drawImage(source, 0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  tint.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}
function loadSlide(url: string): Promise<Slide> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      const tint = new THREE.Color('#B9A58E');
      average(image, tint);
      resolve({ texture, ratio: image.naturalWidth / image.naturalHeight, tint });
    };
    image.onerror = reject;
    image.src = url;
  });
}

const loadCover = (title: Title): Promise<Slide> => loadSlide(title.cover).catch(() => {
  const texture = titleCard(title);
  return { texture, ratio: 2 / 3, tint: new THREE.Color('#8A4A5C') };
});

function Stage({ phase, large, video, photos, onSeated, onEnd, title, gaze, quick = false, rich }: Props & { rich: boolean }) {
  const { gl } = useThree();
  const shapes = useMemo(() => ({
    ...buildFurniture(), blanket: buildBlanket(), pillow: buildPillow(), beam: buildBeam(), windows: buildWindowWall(),
    curtains: [buildCurtain(0.12, 1.02, 9), buildCurtain(1.45, 2.75, 12), buildCurtain(3.1, 3.84, 7)],
  }), []);
  const m = useMemo(() => {
    const green = quilt(false); const stitched = quilt(true);
    stitched.colorSpace = THREE.NoColorSpace;
    green.wrapS = green.wrapT = stitched.wrapS = stitched.wrapT = THREE.RepeatWrapping;
    const wave = new THREE.TextureLoader().load('/media/onda.jpg');
    wave.colorSpace = THREE.SRGBColorSpace;
    return {
      wall: matter(new THREE.MeshStandardMaterial({ map: plaster('#EDE5D6'), side: THREE.DoubleSide, ...relief(plasterRelief, 0.55) }), { rim: 0 }),
      front: matter(new THREE.MeshStandardMaterial({ map: plaster('#EDE5D6'), ...relief(plasterRelief, 0.55) }), { rim: 0 }),
      ceiling: matter(new THREE.MeshStandardMaterial({ map: plaster('#E4DDD0'), ...relief(plasterRelief, 0.4) }), { rim: 0 }),
      matte: matter(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, ...relief(skinRelief, 0.18) })),
      prop: matter(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...relief(skinRelief, 0.5) }), { rim: 0.3, sss: 0.25, gloss: true }),
      wood: matter(new THREE.MeshStandardMaterial({ vertexColors: true, ...woodRelief(), normalScale: new THREE.Vector2(0.5, 0.5) })),
      cloth: matter(new THREE.MeshStandardMaterial({ vertexColors: true, ...relief(weaveRelief, 0.8) }), { rim: 0.2 }),
      shiny: matter(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 })),
      blanket: new THREE.MeshPhysicalMaterial({ map: green, bumpMap: stitched, bumpScale: 2.4, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#7FC79C'), side: THREE.DoubleSide }),
      pillow: matter(new THREE.MeshStandardMaterial({ color: '#EFECE6', ...relief(weaveRelief, 0.5) }), { rim: 0.12, sss: 0.3 }),
      curtain: matter(new THREE.MeshStandardMaterial({ color: '#F3E9D3', transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false, emissive: '#5B4A5C', emissiveIntensity: 0.16, ...relief(weaveRelief, 0.6) }), { rim: 0.05, sss: 0.14 }),
      contact: new THREE.MeshBasicMaterial({ map: contactShade(), transparent: true, depthWrite: false }),
      night: new THREE.MeshBasicMaterial({ map: outside() }),
      glass: new THREE.MeshStandardMaterial({ color: '#AEBBC0', roughness: 0.5, emissive: '#5A4B3A', emissiveIntensity: 0.25 }),
      wave: new THREE.MeshStandardMaterial({ map: wave, roughness: 0.6, emissive: '#FFFFFF', emissiveMap: wave, emissiveIntensity: 0.3 }),
      rug: matter(new THREE.MeshStandardMaterial({ map: heartsRug(), ...relief(weaveRelief, 1.4) }), { rim: 0 }),
      lamp: new THREE.MeshBasicMaterial({ color: '#FFE2B0', toneMapped: false }),
      lens: new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }),
      film: new THREE.ShaderMaterial({
        vertexShader: FILM_VERTEX, fragmentShader: FILM_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        uniforms: { a: { value: blank }, b: { value: blank }, ra: { value: 0 }, rb: { value: 0 }, za: { value: 1 }, zb: { value: 1 }, blend: { value: 0 }, power: { value: 0 }, focus: { value: 1 }, video: { value: 0 } },
      }),
      beam: new THREE.ShaderMaterial({ vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { tint: { value: new THREE.Color('#B9A58E') }, power: { value: 0 }, time: { value: 0 } } }),
      dust: new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.011, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
  }, []);
  const floor = useMemo(() => { const map = terrazzo(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(W / 2.4, D / 2.4); return map; }, []);
  const dust = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const at = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i += 1) {
      const t = 0.12 + Math.random() * 0.8;
      v1.set(SCREEN.x + (Math.random() - 0.5) * SCREEN.w, SCREEN.y + (Math.random() - 0.5) * SCREEN.h, 0);
      v2.copy(LENS).lerp(v1, t).toArray(at, i * 3);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
    return geometry;
  }, []);
  useEffect(() => () => {
    Object.values(shapes).flat().forEach((geometry) => geometry.dispose());
    Object.values(m).forEach((material) => { if ('map' in material) material.map?.dispose(); material.dispose(); });
    floor.dispose(); dust.dispose();
  }, [shapes, m, floor, dust]);

  // The room dressed as a film. It changes in the dark: first the lights go down, then the new things are there.
  const wanted = phase === 'theme' && title && LOOKS[title.id] ? title.id : null;
  const [worn, setWorn] = useState(wanted);
  const look = worn ? LOOKS[worn] : null;
  const dress = useMemo(() => (look ? { ...paintView(look.view, look.light), quilt: quiltOf(look.bed) } : null), [look]);
  const plain = useMemo(() => ({ view: m.night.map, quilt: m.blanket.map }), [m]);
  // What polished things reflect: the landscape of the film, or a dark room with a warm lamp.
  const scene = useThree((state) => state.scene);
  const night = useMemo(ambience, []);
  useEffect(() => () => night.dispose(), [night]);
  useEffect(() => {
    const source = dress ? dress.view : night;
    const mirror = source.clone(); mirror.mapping = THREE.EquirectangularReflectionMapping; mirror.wrapS = THREE.ClampToEdgeWrapping; mirror.offset.x = 0; mirror.needsUpdate = true;
    scene.environment = mirror;
    return () => { scene.environment = null; mirror.dispose(); };
  }, [dress, night, scene]);
  const grade = useMemo(() => (look ? gradeOf(look.light, look.bed[0]) : undefined), [look]);
  const wet = !!look && !!dress && isWet(look, dress);
  const ready = useRef(false);
  const drawn = useCallback(() => { ready.current = true; s.current.frames = 0; }, []);
  useEffect(() => () => { ready.current = false; }, [grade]);
  const [poster, setPoster] = useState<Poster | null>(null);
  const dim = useRef(wanted ? 0 : 1);
  const level = useRef(dim.current);
  const lit = useRef(0);
  useEffect(() => {
    if (dress) { dress.quilt.wrapS = dress.quilt.wrapT = THREE.RepeatWrapping; }
    m.night.map = dress?.view ?? plain.view;
    m.blanket.map = dress?.quilt ?? plain.quilt;
    m.blanket.sheenColor.set(look ? look.bed[1] : '#7FC79C');
    m.wall.color.set(look ? look.wall : '#FFFFFF');
    m.ceiling.color.set(look ? look.wall : '#FFFFFF').lerp(v1Tint, look ? 0.35 : 0);
    m.curtain.color.set(look ? look.bed[1] : '#F3E9D3').lerp(c1.set('#F3E9D3'), look ? 0.45 : 0);
    m.rug.color.set(look ? look.bed[1] : '#FFFFFF').lerp(c1.set('#FFFFFF'), look ? 0.4 : 0);
    s.current.frames = 0; // and the shadows with it
    lit.current = 0;
    return () => { dress?.view.dispose(); dress?.water.dispose(); dress?.quilt.dispose(); m.night.map = plain.view; m.blanket.map = plain.quilt; };
  }, [dress, look, plain, m]);
  useEffect(() => {
    if (!worn || !title || title.id !== worn) return;
    let over = false; let mine: THREE.Texture | undefined;
    loadCover(title).then((slide) => { if (over) slide.texture.dispose(); else { mine = slide.texture; setPoster(slide); } });
    return () => { over = true; setPoster(null); mine?.dispose(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worn]);
  // On the projector, the cover of the film under the finger.
  const picked = phase === 'browse' ? title : undefined;
  useEffect(() => {
    if (!picked) return;
    let over = false;
    loadCover(picked).then((slide) => {
      if (over || !live.current) { slide.texture.dispose(); return; }
      cue.current?.texture.dispose();
      cue.current = slide;
    });
    return () => { over = true; };
  }, [picked]);

  // Nothing in the room moves: the shadows are drawn once.
  useEffect(() => { sun.current?.target.updateMatrixWorld(); gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; }, [gl]);

  const lamp = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.PointLight>(null);
  const bounce = useRef<THREE.PointLight>(null);
  const air = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const shaft = useRef({ color: new THREE.Color(), power: 0 });
  const motes = useRef<THREE.Points>(null);
  const s = useRef({ time: 0, frames: 0, seated: false, on: 0, lampLevel: 1, zoom: 0, roll: 0, near: 0, wide: 0, yaw: 0, pitch: 0, next: 0, index: -1, clock: 0, blend: 1, waiting: false, ended: false });
  const deck = useRef<{ current: Slide | null; coming: Slide | null }>({ current: null, coming: null });
  const cue = useRef<Slide | null>(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; const d = deck.current; d.current?.texture.dispose(); d.coming?.texture.dispose(); deck.current = { current: null, coming: null }; cue.current?.texture.dispose(); cue.current = null; }; }, []);

  // The film, when there is one; the photos are what is left without it.
  const reel = useMemo(() => {
    if (!video) return null;
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    return { texture, tint: new THREE.Color('#8D93B8'), sampled: 0 };
  }, [video]);
  useEffect(() => {
    if (!reel || !video) return;
    m.film.uniforms.video.value = 1;
    video.addEventListener('ended', onEnd);
    return () => { video.removeEventListener('ended', onEnd); m.film.uniforms.video.value = 0; m.film.uniforms.a.value = blank; m.film.uniforms.ra.value = 0; reel.texture.dispose(); };
  }, [reel, video, m, onEnd]);

  const fetchNext = () => {
    const c = s.current;
    if (video || !photos || c.waiting || deck.current.coming || c.next >= photos.length) return;
    c.waiting = true;
    loadSlide(photos[c.next]).then(
      (slide) => { c.waiting = false; c.next += 1; if (live.current) deck.current.coming = slide; else slide.texture.dispose(); },
      () => { c.waiting = false; c.next += 1; },
    );
  };
  // Playing again starts from the first picture.
  useEffect(() => {
    if (phase !== 'film') return;
    const c = s.current;
    if (c.ended) { c.ended = false; c.next = 0; c.index = -1; c.clock = 0; }
  }, [phase]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.06);
    const c = s.current;
    const d = deck.current;
    const u = m.film.uniforms;
    c.time += dt;
    if (c.frames < 6) { c.frames += 1; gl.shadowMap.needsUpdate = true; }

    /* the light: the lamp goes out while the projector warms up */
    const film = phase === 'film';
    const browse = phase === 'browse';
    const themed = phase === 'theme';
    const show = film || browse;
    lit.current += dt;
    if (worn !== wanted) { dim.current = Math.max(0, dim.current - dt / 0.7); if (dim.current === 0) setWorn(wanted); }
    else if (lit.current > 0.15 && (!grade || !rich || ready.current)) dim.current = Math.min(1, dim.current + dt / 1.5);
    const room = ease(dim.current);
    level.current = room;
    c.on = show ? c.on + dt : Math.max(0, Math.min(c.on, 1) - dt * 0.8);
    const power = (film ? ease(reel ? (c.on - 0.1) / 0.9 : (c.on - 0.7) / 1.3) : ease(c.on)) * (worn ? 0 : room);
    c.lampLevel += ((film ? 0 : browse ? 0.22 : phase === 'end' ? 0.55 : 1) - c.lampLevel) * (1 - Math.exp(-dt * (film ? 5 : 1.6)));
    const flicker = STILL ? 1 : 1 + 0.02 * Math.sin(c.time * 31) * Math.sin(c.time * 7.7);

    /* the pictures */
    if (film || c.time > 1) fetchNext();
    const playing = film && c.on > 1.6;
    if (playing) c.clock += dt;
    if (d.coming && (c.index < 0 ? playing : c.clock > PHOTO_S && c.blend >= 1)) {
      u.b.value = d.coming.texture; u.rb.value = d.coming.ratio;
      c.blend = 0; c.clock = 0; c.index += 1;
    }
    if (browse && cue.current && !d.coming && c.blend >= 1) { d.coming = cue.current; cue.current = null; u.b.value = d.coming.texture; u.rb.value = d.coming.ratio; c.blend = 0; c.clock = 0; }
    if (c.blend < 1 && d.coming) {
      c.blend = Math.min(1, c.blend + dt / (browse ? 0.45 : BLEND_S));
      if (c.blend >= 1) {
        d.current?.texture.dispose();
        d.current = d.coming; d.coming = null;
        u.a.value = d.current.texture; u.ra.value = d.current.ratio; u.b.value = blank; u.rb.value = 0;
      }
    }
    u.blend.value = d.coming && c.blend < 1 ? ease(c.blend) : 0;
    const drift = (t: number) => (STILL || browse ? 1 : 1 + 0.045 * clamp(t / (PHOTO_S + BLEND_S), 0, 1));
    u.zb.value = drift(c.clock);
    u.za.value = c.blend < 1 ? drift(PHOTO_S + c.clock) : drift(c.clock);
    if (reel && video && video.readyState >= 2) {
      u.a.value = reel.texture; u.ra.value = video.videoWidth / video.videoHeight; u.za.value = 1;
      if (film && c.time - reel.sampled > 0.25) { reel.sampled = c.time; average(video, reel.tint); }
    }
    const last = !reel && photos !== null && c.next >= photos.length && !d.coming && !c.waiting;
    if (film && !c.ended && last && c.clock > PHOTO_S && playing) { c.ended = true; onEnd(); }

    u.power.value = power * flicker * (browse ? 0.68 : 1); // white covers would burn
    u.focus.value += (((film && c.on > (reel ? 1.2 : 2.6)) || (browse && c.on > 0.5) ? 0 : 1) - u.focus.value) * (1 - Math.exp(-dt * 2.2));
    if (reel) c1.copy(reel.tint);
    else if (d.coming && c.blend < 1) c1.copy(d.current?.tint ?? d.coming.tint).lerp(d.coming.tint, ease(c.blend));
    else if (d.current) c1.copy(d.current.tint);
    else c1.set('#8D93B8');
    c1.lerp(v1Tint, 0.25);
    const tint = m.beam.uniforms.tint.value as THREE.Color;
    tint.lerp(c1, 1 - Math.exp(-dt * 4));
    m.beam.uniforms.power.value = power * flicker * (1 - 0.8 * c.zoom);
    // the wall itself gets little of its own light, or it would wash the picture out
    m.front.color.setScalar(1 - 0.94 * power);
    m.beam.uniforms.time.value = c.time;
    m.dust.opacity = power * 0.4 * (1 - 0.85 * c.zoom);
    if (motes.current && !STILL) { motes.current.position.y = Math.sin(c.time * 0.21) * 0.06; motes.current.position.x = Math.sin(c.time * 0.13) * 0.07; }
    // dressed, the light comes from the painted wall
    if (bounce.current) { bounce.current.color.copy(look ? c1.set(look.light).lerp(v1Tint, 0.5) : tint); bounce.current.intensity = look ? room * 2 : power * flicker * 3.4; }
    m.lens.color.copy(tint).multiplyScalar(power * 2.4);
    const lampLevel = c.lampLevel * room;
    m.lamp.color.set('#FFE2B0').multiplyScalar(0.04 + lampLevel);
    m.night.color.setScalar(look ? room * 0.7 : 1);
    if (lamp.current) { lamp.current.intensity = lampLevel * (look ? 3.6 : 7.5); lamp.current.color.set(look ? look.light : '#FFD6A6'); if (look) lamp.current.color.lerp(v1Tint, 0.65); }
    if (glow.current) glow.current.intensity = lampLevel * 0.9;
    if (air.current) { air.current.intensity = 0.16 * room + lampLevel * 0.75; air.current.color.set(look ? look.light : '#FFE9CF'); if (look) air.current.color.lerp(v1Tint, 0.7); }

    // the sun or the moon through the windows, and what it lights in the air
    const sky = look ? room : film ? 0.12 : browse ? 0.3 : 1;
    shaft.current.color.set(look ? look.light : '#9AA6E8');
    shaft.current.power += ((look ? 1.5 : 0.8) * sky - shaft.current.power) * (look ? 1 : 1 - Math.exp(-dt * 2));
    if (sun.current) { sun.current.color.copy(shaft.current.color); if (look) sun.current.color.lerp(v1Tint, 0.5); sun.current.intensity = shaft.current.power * (look ? 1.05 : 1.1); }
    scene.environmentIntensity = look ? room * 0.4 : 0.05 + lampLevel * 0.3;
    if (!STILL) mood.uTime.value += dt;
    mood.uRimTone.value.copy(shaft.current.color).multiplyScalar(look ? room : 0.3 * lampLevel);
    mood.uCaustic.value.set(wet && look ? look.light : '#000000').multiplyScalar(room * 0.45);
    mood.uHaze.value.copy(shaft.current.color).multiplyScalar(look ? room * 0.12 : 0);
    mood.uHazeDensity.value = look ? 0.03 : 0;

    /* the camera: a walk to the bed, then closer and closer to the film */
    const camera = state.camera as THREE.PerspectiveCamera;
    const walk = phase === 'enter' && !STILL ? clamp((c.time - 0.6) / (quick ? QUICK_S : PATH_S), 0, 1) : 1;
    if (phase === 'enter' && walk >= 1 && !c.seated) { c.seated = true; onSeated(); }
    c.zoom += ((film && c.on > (reel ? 1.6 : 3.2) ? 1 : 0) - c.zoom) * (1 - Math.exp(-dt * 1.1));
    c.roll += ((film && large && camera.aspect < 1 ? 1 : 0) - c.roll) * (1 - Math.exp(-dt * 3.2));
    const k = ease(walk);
    PATH.getPoint(k, camera.position);
    GAZE.getPoint(k, v1);
    c.near += ((show && !film ? 1 : 0) - c.near) * (1 - Math.exp(-dt * 1.6));
    c.wide += ((themed ? 1 : 0) - c.wide) * (1 - Math.exp(-dt * 1.6));
    if (camera.aspect > 1) v1.y -= k * 0.42;
    v1.y += c.near * (camera.aspect > 1 ? 0.12 : -0.5) - c.wide * (camera.aspect > 1 ? 0 : 0.28);
    if (gaze?.current) {
      const g = gaze.current;
      c.yaw += ((themed ? g.x : 0) - c.yaw) * (1 - Math.exp(-dt * 7)); c.pitch += ((themed ? g.y : 0) - c.pitch) * (1 - Math.exp(-dt * 7));
      v1.sub(camera.position).applyAxisAngle(UP, c.yaw + (STILL ? 0 : c.wide * 0.05 * Math.sin(c.time * 0.22)));
      v1.y += c.pitch * Math.hypot(v1.x, v1.z);
      v1.add(camera.position);
    }
    if (!STILL) { camera.position.y += Math.sin(c.time * 0.9) * 0.006 * (1 - c.zoom); camera.position.x += Math.sin(c.time * 0.5) * 0.008 * (1 - c.zoom); }
    const zoom = ease(c.zoom);
    v2.set(SCREEN.x, SCREEN.y, SEAT.z);
    camera.position.lerp(v2, zoom * 0.9);
    v2.set(SCREEN.x, SCREEN.y - (camera.aspect < 1 ? 0.12 * (1 - c.roll) : 0), 0);
    v1.lerp(v2, zoom);
    camera.lookAt(v1);
    camera.rotateZ((c.roll * Math.PI) / 2);
    const away = Math.max(0.5, camera.position.z);
    const tall = (half: number) => (Math.atan(half / away) * 360) / Math.PI;
    const wide = Math.min(76 + 8 * c.wide, (Math.atan(Math.tan(0.56) / camera.aspect) * 360) / Math.PI);
    const whole = tall(Math.max(SCREEN.h / 2, SCREEN.w / 2 / camera.aspect) * 1.03);
    const turned = tall(Math.max(SCREEN.w / 2, SCREEN.h / 2 / camera.aspect) * 1.02);
    const fov = THREE.MathUtils.lerp(THREE.MathUtils.lerp(Math.max(52, wide), whole, zoom), turned, c.roll);
    if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  });

  const shade = { castShadow: true, receiveShadow: true };
  return (
    <>
      <hemisphereLight ref={air} args={['#FFE9CF', '#3A2A2C', 0.7]} />
      <directionalLight ref={sun} position={SUN_AT} target-position={SUN_TO} intensity={0} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3.4} shadow-camera-right={3.4} shadow-camera-top={3.4} shadow-camera-bottom={-3.4} shadow-camera-near={0.5} shadow-camera-far={13} shadow-bias={-0.0008} shadow-normalBias={0.02} shadow-radius={5} />
      <pointLight ref={lamp} position={[0.72, 1.75, 3.05]} decay={1.5} color="#FFD6A6" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.004} shadow-normalBias={0.05} shadow-radius={4} />
      <pointLight ref={glow} position={[0.48, 0.84, 3.68]} decay={2} color="#FFC98A" />
      <pointLight ref={bounce} position={[SCREEN.x, SCREEN.y, 0.55]} decay={1.5} intensity={0} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-near={0.1} shadow-bias={-0.004} shadow-normalBias={0.05} shadow-radius={5} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[W / 2, 0, D / 2]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <MeshReflectorMaterial map={floor} color="#C9CDD0" resolution={512} blur={FLOOR_BLUR} mixBlur={0.8} mixStrength={3} mixContrast={1} mirror={0.6} depthScale={0} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[W / 2, H, D / 2]} material={m.ceiling} castShadow receiveShadow><planeGeometry args={[W, D]} /></mesh>
      <mesh position={[W / 2, H / 2, 0]} material={m.front} receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[W / 2, H / 2, D]} rotation={[0, Math.PI, 0]} material={m.wall} castShadow receiveShadow><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[W, H / 2, D / 2]} rotation={[0, -Math.PI / 2, 0]} material={m.wall} receiveShadow><planeGeometry args={[D, H]} /></mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} geometry={shapes.windows} material={m.wall} castShadow receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[W / 2, 0.004, D / 2]} material={m.contact}><planeGeometry args={[W, D]} /></mesh>
      <mesh position={[-11, 2.4, D / 2]} rotation={[0, Math.PI / 2, 0]} material={m.night}><planeGeometry args={[34, 17]} /></mesh>
      {[0.87, 1.555].map((z) => <mesh key={z} position={[W - 0.026, 1.14, z]} rotation={[0, -Math.PI / 2, 0]} material={m.glass}><planeGeometry args={[0.42, 1.7]} /></mesh>)}

      <mesh geometry={shapes.matte} material={m.matte} {...shade} />
      <mesh geometry={shapes.wood} material={m.wood} {...shade} />
      <mesh geometry={shapes.cloth} material={m.cloth} {...shade} />
      <mesh geometry={shapes.shiny} material={m.shiny} {...shade} />
      <mesh geometry={shapes.blanket} material={m.blanket} {...shade} />
      {[1.27, 1.94].map((x) => <mesh key={x} geometry={shapes.pillow} material={m.pillow} position={[x, 0.61, 3.7]} rotation={[0.32, x > 1.6 ? 0.05 : -0.06, 0]} {...shade} />)}
      {shapes.curtains.map((curtain) => <mesh key={curtain.uuid} geometry={curtain} material={m.curtain} />)}
      <mesh position={[BED.x, 1.72, D - 0.012]} rotation={[0, Math.PI, 0]} material={m.wave}><planeGeometry args={[1.05, 0.59]} /></mesh>
      <mesh position={[2.82, 0.008, 2.45]} rotation={[-Math.PI / 2, 0, 0]} material={m.rug} receiveShadow><planeGeometry args={[0.6, 1.15]} /></mesh>
      <mesh position={[0.48, 0.922, 3.747]} rotation={[Math.PI / 2, 0, 0]} material={m.lamp}><planeGeometry args={[0.26, 0.024]} /></mesh>
      <mesh position={[LENS.x, LENS.y, 3.56]} rotation={[0, Math.PI, 0]} material={m.lens}><circleGeometry args={[0.032, 28]} /></mesh>

      <mesh position={[SCREEN.x, SCREEN.y, 0.012]} material={m.film}><planeGeometry args={[SCREEN.w, SCREEN.h]} /></mesh>
      {look && dress && <Decor key={worn} look={look} scenery={dress} poster={poster} solid={m.prop} wood={m.wood} dim={level} />}
      {rich && grade && <Effects grade={grade} bloom={0.24} exposure={1.05} onReady={drawn} />}
      <Shafts light={shaft} />
      <mesh geometry={shapes.beam} material={m.beam} frustumCulled={false} />
      <points ref={motes} geometry={dust} material={m.dust} />
    </>
  );
}
const v1Tint = new THREE.Color('#FFFFFF');
const UP = new THREE.Vector3(0, 1, 0);
const SUN_TO = new THREE.Vector3(1.9, 1.1, 1.9);
const SUN_AT = SUN.clone().normalize().multiplyScalar(7).add(SUN_TO);
const ambience = () => paint(256, 128, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5A4A44'); g.addColorStop(0.5, '#3A2A2C'); g.addColorStop(1, '#15100F');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#FFD9A8'; ctx.fillRect(150, 40, 22, 10); ctx.fillStyle = '#7A86C8'; ctx.fillRect(20, 34, 26, 30); ctx.fillRect(56, 34, 26, 30);
});
// The shadows take the colour of the blanket, the lights that of the film.
function gradeOf(light: string, dark: string) {
  const even = (color: string, k: number) => { const c = new THREE.Color(color); const l = Math.max(0.02, (c.r + c.g + c.b) / 3); return c.multiplyScalar(1 / l).lerp(v1Tint, k); };
  return { low: even(dark, 0.9), high: even(light, 0.9) };
}

// Outside the component: a new array at each render would rebuild the reflection from scratch.
const FLOOR_BLUR: [number, number] = [140, 40];

export default function RoomScene(props: Props) {
  // On a slow phone first the picture gets a little softer, then the glow and the grading go.
  const [tired, setTired] = useState(0);
  return (
    <Canvas shadows dpr={Math.min(window.devicePixelRatio, [2, 1.5, 1.25][tired])} camera={{ fov: 70, near: 0.05, far: 30, position: [4.75, 1.62, 0.75] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
      <color attach="background" args={['#0C0709']} />
      <PerformanceMonitor onDecline={() => setTired((current) => Math.min(current + 1, 2))} />
      <Stage {...props} rich={tired < 2} />
    </Canvas>
  );
}
