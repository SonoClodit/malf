// Landscapes painted in code, layer over layer. One canvas covers the wall of the film and what the windows show.
// `flat` layers are light or air and get no volume; `shore` is where water starts; `grass` and `leaf` are the colours of
// what also grows inside the room.
export type Layer = ((ctx: CanvasRenderingContext2D) => void) & { flat?: boolean; shore?: number; grass?: string; leaf?: string };
const tag = (layer: Layer, marks: Partial<Layer>): Layer => Object.assign(layer, marks);
export const VIEW = { w: 1024, h: 580 };
const { w: W, h: H } = VIEW;
const TAU = Math.PI * 2;

const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ellipse = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill(); };
const shape = (ctx: CanvasRenderingContext2D, points: number[][]) => { ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); };

/* Positions go from 0 to 1, from the top left. Sizes are a share of the height. */
export const sky = (...tones: string[]): Layer => tag((ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  tones.forEach((tone, i) => g.addColorStop(i / Math.max(1, tones.length - 1), tone));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}, { flat: true });
export const disc = (x: number, y: number, r: number, color: string, halo = 3): Layer => tag((ctx) => {
  const g = ctx.createRadialGradient(x * W, y * H, r * H * 0.9, x * W, y * H, r * H * halo);
  g.addColorStop(0, color); g.addColorStop(1, `${color}00`);
  ctx.globalAlpha = 0.45; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1; ctx.fillStyle = color; ellipse(ctx, x * W, y * H, r * H);
}, { flat: true });
export const crescent = (x: number, y: number, r: number, color: string): Layer => tag((ctx) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x * W, y * H, r * H, -1.2, 1.9); ctx.arc((x - 0.02) * W, (y - 0.03) * H, r * H * 0.86, 1.65, -0.95, true); ctx.fill();
}, { flat: true });
export const stars = (n = 160, color = '#FFF3D6', low = 0.7): Layer => tag((ctx) => {
  const r = dice(n + 3); ctx.fillStyle = color;
  for (let i = 0; i < n; i += 1) { ctx.globalAlpha = 0.35 + r() * 0.65; ellipse(ctx, r() * W, r() * H * low, 0.7 + r() ** 4 * 2.4); }
  ctx.globalAlpha = 1;
}, { flat: true });
export const clouds = (y: number, color: string, n = 5, size = 0.09, seed = 1): Layer => (ctx) => {
  const r = dice(seed * 77); ctx.fillStyle = color;
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.2 + r() * 0.6) / n) * W; const cy = (y + (r() - 0.5) * 0.14) * H; const s = size * H * (0.7 + r() * 0.8);
    for (let k = 0; k < 7; k += 1) ellipse(ctx, x + (k - 3) * s * 0.62, cy - Math.sin((k / 6) * Math.PI) * s * (0.5 + r() * 0.5), s * (0.45 + 0.5 * Math.sin(((k + 0.6) / 7) * Math.PI)), s * 0.6);
  }
};
export const hills = (y: number, tall: number, color: string, seed = 1): Layer => (ctx) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) { const t = x / W; ctx.lineTo(x, (y - tall * (0.5 * Math.sin(t * 5 + seed * 2.1) + 0.3 * Math.sin(t * 11 + seed * 4.7) + 0.12 * Math.sin(t * 23 + seed))) * H); }
  ctx.lineTo(W, H); ctx.fill();
};
export const peaks = (y: number, tall: number, color: string, snow?: string, seed = 1): Layer => (ctx) => {
  const r = dice(seed * 31);
  for (let i = -1; i < 7; i += 1) {
    const x = ((i + 0.5 + (r() - 0.5) * 0.5) / 6) * W; const h = tall * H * (0.55 + r() * 0.6); const half = h * (0.62 + r() * 0.3);
    ctx.fillStyle = color; shape(ctx, [[x - half, y * H], [x - half * 0.12, y * H - h * 0.92], [x, y * H - h], [x + half, y * H]]);
    if (snow) { ctx.fillStyle = snow; const k = 0.32; shape(ctx, [[x - half * k, y * H - h * (1 - k)], [x, y * H - h], [x + half * k, y * H - h * (1 - k)], [x + half * 0.12, y * H - h * 0.75], [x, y * H - h * 0.64], [x - half * 0.12, y * H - h * 0.76]]); }
  }
  ctx.fillStyle = color; ctx.fillRect(0, y * H - 1, W, H);
};
export const ground = (y: number, color: string): Layer => (ctx) => { ctx.fillStyle = color; ctx.fillRect(0, y * H, W, H); };
export const grass = (y: number, color: string, tall = 0.06, seed = 1): Layer => tag((ctx) => {
  const r = dice(seed * 13); ctx.fillStyle = color; ctx.fillRect(0, y * H, W, H); ctx.strokeStyle = color; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 4) { const h = tall * H * (0.4 + r() * 0.6); ctx.beginPath(); ctx.moveTo(x, y * H + 3); ctx.quadraticCurveTo(x + 2, y * H - h * 0.6, x + (r() - 0.3) * 16, y * H - h); ctx.stroke(); }
}, { grass: color });
export const flowers = (y: number, colors: string[], n = 180, size = 5): Layer => tag((ctx) => {
  const r = dice(n);
  for (let i = 0; i < n; i += 1) {
    const d = r(); const x = r() * W; const at = (y + (1 - y) * d) * H; const s = size * (0.5 + d);
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]; for (let k = 0; k < 5; k += 1) ellipse(ctx, x + Math.cos((k / 5) * TAU) * s * 0.7, at + Math.sin((k / 5) * TAU) * s * 0.5, s * 0.5);
    ctx.fillStyle = '#FFE9A8'; ellipse(ctx, x, at, s * 0.3);
  }
}, { grass: '#4E8A48' });
export const pines = (y: number, color: string, n = 16, size = 0.3, seed = 1): Layer => (ctx) => {
  const r = dice(seed * 19); ctx.fillStyle = color;
  for (let i = 0; i < n; i += 1) { const x = ((i + r()) / n) * W; const h = size * H * (0.6 + r() * 0.6); for (let k = 0; k < 4; k += 1) { const top = y * H - h + k * h * 0.2; shape(ctx, [[x, top], [x - h * (0.1 + k * 0.045), top + h * 0.38], [x + h * (0.1 + k * 0.045), top + h * 0.38]]); } }
  ctx.fillRect(0, y * H - 4, W, H);
};
export const trees = (y: number, leaf: string, trunk: string, n = 6, size = 0.4, seed = 1): Layer => tag((ctx) => {
  const r = dice(seed * 23);
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.15 + r() * 0.7) / n) * W; const h = size * H * (0.75 + r() * 0.45); const base = y * H;
    ctx.fillStyle = trunk; shape(ctx, [[x - h * 0.05, base], [x - h * 0.02, base - h * 0.62], [x + h * 0.02, base - h * 0.62], [x + h * 0.05, base]]);
    ctx.fillStyle = leaf; for (let k = 0; k < 9; k += 1) ellipse(ctx, x + (r() - 0.5) * h * 0.62, base - h * (0.58 + r() * 0.36), h * (0.13 + r() * 0.1));
  }
}, { leaf });
export const acacia = (x: number, y: number, s: number, color: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = u * 0.045;
  for (const d of [-1, 0.15, 1]) { ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X, Y - u * 0.5, X + d * u * 0.42, Y - u * 0.8); ctx.stroke(); }
  ellipse(ctx, X - u * 0.32, Y - u * 0.82, u * 0.42, u * 0.09); ellipse(ctx, X + u * 0.34, Y - u * 0.8, u * 0.46, u * 0.1); ellipse(ctx, X, Y - u * 0.94, u * 0.5, u * 0.1);
};
export const palm = (x: number, y: number, s: number, color: string, lean = 0.2): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; const tx = X + lean * u; const ty = Y - u;
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = u * 0.04; ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + lean * u * 0.2, Y - u * 0.6, tx, ty); ctx.stroke();
  for (let k = 0; k < 8; k += 1) { const a = (k / 7) * Math.PI * 1.25 - Math.PI * 1.125; const ex = tx + Math.cos(a) * u * 0.55; const ey = ty + Math.sin(a) * u * 0.3 + u * 0.2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - u * 0.2, ex, ey); ctx.quadraticCurveTo((tx + ex) / 2, Math.min(ty, ey) - u * 0.03, tx, ty); ctx.fill(); }
};
export const vines = (color: string, n = 40, long = 0.45, seed = 1): Layer => tag((ctx) => {
  const r = dice(seed * 41); ctx.strokeStyle = color; ctx.fillStyle = color;
  for (let i = 0; i < n; i += 1) { const x = r() * W; const edge = 0.35 + Math.abs(x / W - 0.5) * 1.3; const l = long * H * edge * (0.4 + r() * 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + (r() - 0.5) * 30, l * 0.6, x + (r() - 0.5) * 20, l); ctx.stroke(); for (let k = 0; k < l; k += 11) ellipse(ctx, x + Math.sin(k) * 5, k, 4, 7, Math.sin(k)); }
}, { leaf: color, flat: true });
export const foliage = (color: string, seed = 1): Layer => tag((ctx) => {
  const r = dice(seed * 53); ctx.fillStyle = color;
  for (const cx of [0, W]) for (let i = 0; i < 16; i += 1) { const a = r() * TAU; const l = H * (0.18 + r() * 0.24); const y = H * (0.15 + r() * 0.9); ctx.save(); ctx.translate(cx + (cx ? -1 : 1) * r() * 40, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -l * 0.28, l, 0); ctx.quadraticCurveTo(l * 0.5, l * 0.28, 0, 0); ctx.fill(); ctx.restore(); }
}, { leaf: color, flat: true });
export const city = (y: number, color: string, light: string, n = 26, tall = 0.4, seed = 1): Layer => (ctx) => {
  const r = dice(seed * 61);
  for (let i = 0; i < n; i += 1) {
    const bw = (W / n) * (0.8 + r() * 0.7); const x = (i / n) * W; const h = tall * H * (0.35 + r() * 0.75);
    ctx.fillStyle = color; ctx.fillRect(x, y * H - h, bw, h + H); if (r() > 0.75) ctx.fillRect(x + bw / 2 - 1, y * H - h - 26, 2.5, 26);
    ctx.fillStyle = light; for (let wy = y * H - h + 8; wy < Math.min(H, y * H) - 6; wy += 11) for (let wx = x + 5; wx < x + bw - 6; wx += 9) if (r() > 0.55) { ctx.globalAlpha = 0.4 + r() * 0.6; ctx.fillRect(wx, wy, 4, 6); }
    ctx.globalAlpha = 1;
  }
};
export const sea = (y: number, top: string, low: string, glint = '#FFFFFF', at = 0.5): Layer => tag((ctx) => {
  const g = ctx.createLinearGradient(0, y * H, 0, H); g.addColorStop(0, top); g.addColorStop(1, low); ctx.fillStyle = g; ctx.fillRect(0, y * H, W, H);
  const r = dice(7); ctx.fillStyle = glint;
  for (let i = 0; i < 260; i += 1) { const d = r() ** 1.4; const spread = i % 3 ? 0.03 + d * 0.09 : 1; ctx.globalAlpha = (i % 3 ? 0.55 : 0.12) * (1 - d * 0.5); ctx.fillRect((at + (r() - 0.5) * 2 * spread) * W, (y + (1 - y) * d) * H, 8 + d * 34, 1 + d * 2.5); }
  ctx.globalAlpha = 1;
}, { shore: y });
export const castle = (x: number, y: number, s: number, color: string, roof: string, light = '#FFD98A'): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H;
  for (const [dx, tw, th] of [[-0.42, 0.16, 0.5], [0.42, 0.16, 0.55], [-0.24, 0.18, 0.72], [0.25, 0.17, 0.78], [0, 0.24, 1], [-0.1, 0.09, 1.15], [0.12, 0.08, 1.25]]) {
    ctx.fillStyle = color; ctx.fillRect(X + (dx - tw / 2) * u, Y - th * u * 0.75, tw * u, th * u * 0.75);
    ctx.fillStyle = roof; shape(ctx, [[X + (dx - tw * 0.65) * u, Y - th * u * 0.75], [X + dx * u, Y - th * u * 0.75 - tw * u * 1.7], [X + (dx + tw * 0.65) * u, Y - th * u * 0.75]]);
    ctx.fillStyle = light; for (let k = 0; k < 3; k += 1) ctx.fillRect(X + dx * u - u * 0.012, Y - th * u * 0.75 + u * (0.06 + k * 0.13), u * 0.024, u * 0.05);
  }
  ctx.fillStyle = color; ctx.fillRect(X - 0.56 * u, Y - 0.22 * u, 1.12 * u, 0.22 * u); ctx.fillStyle = light; ellipse(ctx, X, Y - 0.05 * u, u * 0.05, u * 0.09);
};
export const temple = (x: number, y: number, s: number, color: string, shade: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = color;
  shape(ctx, [[X - 0.8 * u, Y - 0.72 * u], [X, Y - 1.05 * u], [X + 0.8 * u, Y - 0.72 * u]]); ctx.fillRect(X - 0.78 * u, Y - 0.72 * u, 1.56 * u, 0.09 * u);
  ctx.fillStyle = shade; ctx.fillRect(X - 0.7 * u, Y - 0.63 * u, 1.4 * u, 0.55 * u); ctx.fillStyle = color;
  for (let i = 0; i < 6; i += 1) ctx.fillRect(X + (-0.68 + i * 0.253) * u, Y - 0.63 * u, 0.1 * u, 0.55 * u);
  for (let k = 0; k < 3; k += 1) ctx.fillRect(X - (0.78 + k * 0.07) * u, Y - (0.09 - k * 0.04) * u, (1.56 + k * 0.14) * u, 0.05 * u);
};
export const wall = (y: number, color: string, line: string): Layer => (ctx) => {
  ctx.fillStyle = color; ctx.fillRect(0, y * H, W, H); ctx.strokeStyle = line; ctx.lineWidth = 1.5;
  for (let r = 0, at = y * H; at < H; r += 1, at += 26) { ctx.beginPath(); ctx.moveTo(0, at); ctx.lineTo(W, at); ctx.stroke(); for (let x = (r % 2) * 32; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, at); ctx.lineTo(x, at + 26); ctx.stroke(); } }
  ctx.fillStyle = line; ctx.fillRect(0, y * H - 6, W, 9); for (const x of [0.12, 0.5, 0.88]) ctx.fillRect(x * W - 34, y * H, 68, H);
};
export const eiffel = (x: number, y: number, s: number, color: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = u * 0.03;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X + d * u * 0.3, Y); ctx.quadraticCurveTo(X + d * u * 0.06, Y - u * 0.4, X, Y - u); ctx.stroke(); }
  for (const [h, w2] of [[0.2, 0.2], [0.42, 0.11], [0.75, 0.05]]) ctx.fillRect(X - w2 * u, Y - h * u, w2 * 2 * u, u * 0.03);
  ctx.lineWidth = 1.5; for (let k = 0; k < 18; k += 1) { const h = k / 18; const half = 0.28 * (1 - h) ** 2.2 * u; ctx.beginPath(); ctx.moveTo(X - half, Y - h * u); ctx.lineTo(X + half * 0.8, Y - (h + 0.055) * u); ctx.moveTo(X + half, Y - h * u); ctx.lineTo(X - half * 0.8, Y - (h + 0.055) * u); ctx.stroke(); }
};
export const ship = (x: number, y: number, s: number, hull: string, light: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = hull;
  shape(ctx, [[X - u, Y - 0.16 * u], [X + 1.1 * u, Y - 0.2 * u], [X + 0.98 * u, Y + 0.05 * u], [X - 0.9 * u, Y + 0.05 * u]]);
  ctx.fillStyle = '#E9DFCB'; ctx.fillRect(X - 0.75 * u, Y - 0.29 * u, 1.45 * u, 0.12 * u); ctx.fillRect(X - 0.6 * u, Y - 0.36 * u, 1.1 * u, 0.08 * u);
  for (let i = 0; i < 4; i += 1) { ctx.fillStyle = '#C97B3A'; ctx.fillRect(X + (-0.5 + i * 0.28) * u, Y - 0.62 * u, 0.1 * u, 0.27 * u); ctx.fillStyle = '#17131A'; ctx.fillRect(X + (-0.5 + i * 0.28) * u, Y - 0.66 * u, 0.1 * u, 0.06 * u); }
  ctx.fillStyle = light; for (let k = 0; k < 3; k += 1) for (let i = 0; i < 30; i += 1) ctx.fillRect(X + (-0.72 + i * 0.047) * u, Y - (0.25 - k * 0.07 + (k ? 0.03 : 0)) * u, 2.4, 2.4);
};
export const sails = (x: number, y: number, s: number, hull: string, cloth: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = hull; ctx.beginPath(); ctx.moveTo(X - 0.55 * u, Y - 0.2 * u); ctx.quadraticCurveTo(X, Y + 0.12 * u, X + 0.6 * u, Y - 0.26 * u); ctx.lineTo(X + 0.42 * u, Y + 0.03 * u); ctx.lineTo(X - 0.4 * u, Y + 0.03 * u); ctx.fill();
  for (const [dx, h] of [[-0.3, 0.8], [0.02, 1], [0.32, 0.75]]) { ctx.fillStyle = hull; ctx.fillRect(X + dx * u - 1.5, Y - h * u, 3, h * u); ctx.fillStyle = cloth; for (let k = 0; k < 3; k += 1) { const t = Y - h * u + (0.05 + k * 0.25) * h * u; const half = (0.09 + k * 0.03) * u; ctx.beginPath(); ctx.moveTo(X + dx * u - half, t); ctx.lineTo(X + dx * u + half, t); ctx.quadraticCurveTo(X + dx * u + half * 1.4, t + 0.12 * h * u, X + dx * u + half, t + 0.2 * h * u); ctx.lineTo(X + dx * u - half, t + 0.2 * h * u); ctx.fill(); } }
};
export const lanterns = (n = 60, color = '#FFC46B', low = 0.8): Layer => tag((ctx) => {
  const r = dice(n * 3);
  for (let i = 0; i < n; i += 1) { const x = r() * W; const y = r() * H * low; const s = 3 + r() ** 2 * 13; const g = ctx.createRadialGradient(x, y, 0, x, y, s * 3); g.addColorStop(0, `${color}AA`); g.addColorStop(1, `${color}00`); ctx.fillStyle = g; ctx.fillRect(x - s * 3, y - s * 3, s * 6, s * 6); ctx.fillStyle = color; shape(ctx, [[x - s * 0.55, y - s * 0.7], [x + s * 0.55, y - s * 0.7], [x + s * 0.4, y + s * 0.7], [x - s * 0.4, y + s * 0.7]]); ctx.fillStyle = '#FFF1C9'; ctx.fillRect(x - s * 0.25, y + s * 0.1, s * 0.5, s * 0.45); }
}, { flat: true });
export const fireworks = (colors: string[], n = 7, seed = 3): Layer => tag((ctx) => {
  const r = dice(seed); ctx.lineCap = 'round';
  for (let i = 0; i < n; i += 1) { const x = ((i + 0.2 + r() * 0.6) / n) * W; const y = (0.12 + r() * 0.36) * H; const l = H * (0.09 + r() * 0.13); ctx.strokeStyle = ctx.fillStyle = colors[i % colors.length]; for (let k = 0; k < 34; k += 1) { const a = (k / 34) * TAU; const f = 0.75 + r() * 0.25; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * l * 0.25, y + Math.sin(a) * l * 0.25); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.7, x + Math.cos(a) * l * f, y + Math.sin(a) * l * f + l * 0.1); ctx.stroke(); ellipse(ctx, x + Math.cos(a) * l * f, y + Math.sin(a) * l * f + l * 0.1, 2.4); } }
  ctx.globalAlpha = 1;
}, { flat: true });
export const comet = (x = 0.66, y = 0.22): Layer => tag((ctx) => {
  for (const [c, wide, bend] of [['#7FD6FF', 120, 60], ['#F6A6E0', 70, 20], ['#FFFFFF', 22, 0]] as const) { const g = ctx.createLinearGradient(x * W, y * H, x * W + 520, y * H - 260); g.addColorStop(0, `${c}EE`); g.addColorStop(1, `${c}00`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.quadraticCurveTo(x * W + 240, y * H - 60 + bend, x * W + 520, y * H - 220 - wide + bend); ctx.lineTo(x * W + 540, y * H - 200 + wide + bend); ctx.quadraticCurveTo(x * W + 200, y * H + 10 + bend * 0.4, x * W, y * H); ctx.fill(); }
  ctx.fillStyle = '#FFFFFF'; ellipse(ctx, x * W, y * H, 6);
}, { flat: true });
export const bridge = (y: number, color: string): Layer => (ctx) => {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, y * H); ctx.quadraticCurveTo(W / 2, (y - 0.12) * H, W, y * H); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, (y - 0.08) * H); ctx.quadraticCurveTo(W / 2, (y - 0.2) * H, W, (y - 0.08) * H); ctx.stroke();
  for (let i = 0; i <= 40; i += 1) { const t = i / 40; const at = y - 0.24 * t * (1 - t); ctx.fillRect(t * W - 1.5, (at - 0.08) * H, 3, 0.08 * H); } for (const x of [0.2, 0.8]) ctx.fillRect(x * W - 14, (y - 0.03) * H, 28, H);
};
export const house = (x: number, y: number, s: number, color: string, roof: string, light = '#FFD98A'): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = color; ctx.fillRect(X - 0.5 * u, Y - 0.55 * u, u, 0.55 * u); ctx.fillStyle = roof; shape(ctx, [[X - 0.64 * u, Y - 0.52 * u], [X - 0.3 * u, Y - 0.95 * u], [X + 0.3 * u, Y - 0.95 * u], [X + 0.64 * u, Y - 0.52 * u]]); ctx.fillRect(X + 0.22 * u, Y - 1.08 * u, 0.1 * u, 0.2 * u);
  ctx.fillStyle = light; ctx.fillRect(X - 0.38 * u, Y - 0.42 * u, 0.2 * u, 0.2 * u); ctx.fillRect(X + 0.18 * u, Y - 0.42 * u, 0.2 * u, 0.2 * u); ctx.fillStyle = roof; ctx.fillRect(X - 0.08 * u, Y - 0.32 * u, 0.16 * u, 0.32 * u);
};
export const pagoda = (x: number, y: number, s: number, color: string, roof: string, floors = 4, light = '#FFC766'): Layer => (ctx) => {
  const u = s * H; const X = x * W; const step = u / floors;
  for (let i = 0; i < floors; i += 1) { const half = u * (0.42 - i * 0.06); const b = y * H - i * step; ctx.fillStyle = color; ctx.fillRect(X - half * 0.8, b - step, half * 1.6, step); ctx.fillStyle = light; for (let k = 0; k < 7; k += 1) ctx.fillRect(X - half * 0.68 + k * half * 0.2, b - step * 0.62, half * 0.12, step * 0.42); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(X - half * 1.3, b - step * 0.78); ctx.quadraticCurveTo(X - half * 0.7, b - step * 0.92, X - half * 0.5, b - step * 1.18); ctx.lineTo(X + half * 0.5, b - step * 1.18); ctx.quadraticCurveTo(X + half * 0.7, b - step * 0.92, X + half * 1.3, b - step * 0.78); ctx.fill(); }
};
export const gate = (x: number, y: number, s: number, color: string): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; ctx.fillStyle = color; for (const d of [-1, 1]) ctx.fillRect(X + d * 0.36 * u - 0.04 * u, Y - 0.85 * u, 0.08 * u, 0.85 * u); ctx.fillRect(X - 0.44 * u, Y - 0.68 * u, 0.88 * u, 0.06 * u); ctx.beginPath(); ctx.moveTo(X - 0.6 * u, Y - 1.0 * u); ctx.quadraticCurveTo(X, Y - 0.88 * u, X + 0.6 * u, Y - 1.0 * u); ctx.lineTo(X + 0.55 * u, Y - 0.85 * u); ctx.quadraticCurveTo(X, Y - 0.78 * u, X - 0.55 * u, Y - 0.85 * u); ctx.fill();
};
export const balloons = (x: number, y: number, s: number): Layer => (ctx) => {
  const u = s * H; const X = x * W; const Y = y * H; const r = dice(17); const tones = ['#E8505B', '#F9A826', '#F9ED69', '#4EC5A5', '#5AA9E6', '#B07CD8', '#F78FB3']; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 90; i += 1) { const a = r() * TAU; const l = Math.sqrt(r()) * u * 0.5; const bx = X + Math.cos(a) * l * 0.85; const by = Y - u * 0.8 + Math.sin(a) * l; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(X, Y - u * 0.1); ctx.stroke(); ctx.fillStyle = tones[i % 7]; ellipse(ctx, bx, by, u * 0.06, u * 0.072); }
};
export const petals = (n: number, colors: string[], size = 5): Layer => tag((ctx) => { const r = dice(n * 5); for (let i = 0; i < n; i += 1) { ctx.fillStyle = colors[i % colors.length]; ctx.globalAlpha = 0.5 + r() * 0.5; ellipse(ctx, r() * W, r() * H, size * (0.5 + r()), size * 0.5 * (0.5 + r()), r() * TAU); } ctx.globalAlpha = 1; }, { flat: true });
export const coral = (colors: string[], seed = 1): Layer => tag((ctx) => {
  const r = dice(seed * 71); ctx.lineCap = 'round';
  const branch = (x: number, y: number, a: number, l: number, w: number) => { if (w < 1.5) return; const ex = x + Math.cos(a) * l; const ey = y + Math.sin(a) * l; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); branch(ex, ey, a - 0.25 - r() * 0.3, l * 0.78, w * 0.7); branch(ex, ey, a + 0.25 + r() * 0.3, l * 0.78, w * 0.7); };
  for (let i = 0; i < 9; i += 1) { ctx.strokeStyle = colors[i % colors.length]; branch(((i + r() * 0.8) / 9) * W, H, -Math.PI / 2 + (r() - 0.5) * 0.3, H * (0.07 + r() * 0.05), 13); }
}, { grass: colors[0] });
export const rays = (color: string, x = 0.5): Layer => tag((ctx) => { const r = dice(9); for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.16 + (r() - 0.5) * 0.08; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `${color}55`); g.addColorStop(1, `${color}00`); ctx.fillStyle = g; shape(ctx, [[x * W + a * 90, 0], [x * W + a * 90 + 24, 0], [x * W + a * W * 0.9 + 90, H], [x * W + a * W * 0.9 - 40, H]]); } }, { flat: true });
export const drapes = (color: string, dark: string): Layer => (ctx) => {
  for (const d of [0, 1]) for (let i = 0; i < 9; i += 1) { const x0 = i * 26; const g = ctx.createLinearGradient(x0, 0, x0 + 26, 0); g.addColorStop(0, dark); g.addColorStop(0.5, color); g.addColorStop(1, dark); ctx.save(); if (d) { ctx.translate(W, 0); ctx.scale(-1, 1); } ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 27, 0); ctx.quadraticCurveTo(x0 * 0.6 + 27, H * 0.5, x0 * 0.75 + 27, H); ctx.lineTo(x0 * 0.75, H); ctx.quadraticCurveTo(x0 * 0.6, H * 0.5, x0, 0); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = color; for (let i = 0; i < 8; i += 1) { ctx.beginPath(); ctx.ellipse(((i + 0.5) / 8) * W, 0, W / 15, H * 0.13, 0, 0, Math.PI); ctx.fill(); }
};
export const wheel = (x: number, y: number, r: number, color: string, light: string): Layer => (ctx) => { const X = x * W; const Y = y * H; const R = r * H; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.arc(X, Y, R * 0.86, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X - R * 0.6, Y + R * 1.6); ctx.lineTo(X, Y); ctx.lineTo(X + R * 0.6, Y + R * 1.6); ctx.stroke(); for (let k = 0; k < 16; k += 1) { const a = (k / 16) * TAU; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); ctx.stroke(); ctx.fillStyle = light; ellipse(ctx, X + Math.cos(a) * R, Y + Math.sin(a) * R, 6); } };
export const web = (x: number, y: number, r: number, color: string): Layer => tag((ctx) => { const X = x * W; const Y = y * H; const R = r * H; ctx.strokeStyle = color; ctx.lineWidth = 2; for (let k = 0; k < 14; k += 1) { const a = (k / 14) * TAU; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); ctx.stroke(); for (let l = 1; l < 8; l += 1) { const b = a + TAU / 14; const q = (l / 8) * R; ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); ctx.quadraticCurveTo(X + Math.cos((a + b) / 2) * q * 0.86, Y + Math.sin((a + b) / 2) * q * 0.86, X + Math.cos(b) * q, Y + Math.sin(b) * q); ctx.stroke(); } } }, { flat: true });
export const script = (color: string): Layer => tag((ctx) => { const r = dice(5); ctx.strokeStyle = color; ctx.lineWidth = 1.4; for (let y = 34; y < H; y += 24) for (let x = 20 + r() * 40; x < W - 40;) { const l = 24 + r() * 60; ctx.globalAlpha = 0.12 + r() * 0.3; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < l; k += 5) ctx.lineTo(x + k, y + (r() - 0.5) * 11); ctx.stroke(); x += l + 12; } ctx.globalAlpha = 1; }, { flat: true });
export const panels = (a: string, b: string, n = 12): Layer => (ctx) => { for (let i = 0; i < n; i += 1) { ctx.fillStyle = i % 2 ? a : b; ctx.fillRect((i / n) * W, 0, W / n + 1, H); } };
export const planet = (x: number, y: number, r: number, color: string, ring?: string): Layer => (ctx) => { const X = x * W; const Y = y * H; const R = r * H; const g = ctx.createRadialGradient(X - R * 0.4, Y - R * 0.4, R * 0.1, X, Y, R); g.addColorStop(0, color); g.addColorStop(1, '#05060C'); ctx.fillStyle = g; ellipse(ctx, X, Y, R); if (ring) { ctx.strokeStyle = ring; for (let k = 0; k < 9; k += 1) { ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9 - k * 0.09; ctx.beginPath(); ctx.ellipse(X, Y, R * (1.35 + k * 0.09), R * (0.16 + k * 0.022), -0.18, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; } };
export const glowAt = (x: number, y: number, r: number, color: string): Layer => tag((ctx) => { const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * H); g.addColorStop(0, `${color}CC`); g.addColorStop(1, `${color}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }, { flat: true });
