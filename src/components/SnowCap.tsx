import { useChristmas } from '../state/christmas';

// Snow resting on the edge of a bar, only while the Christmas dress is on. The bottom line hangs in soft drips.
const SHAPES = {
  player: 'M4 15 C2 8 12 6 22 8 C34 1 58 0 76 6 C92 3 104 8 120 7 C140 0 172 1 190 7 C206 4 222 9 238 7 C258 0 292 -1 312 6 C330 2 350 3 364 7 C378 4 398 6 396 15 C397 21 388 22 384 16 C376 12 366 15 360 17 C354 25 346 24 343 16 C326 12 306 14 292 17 C286 21 280 20 276 16 C250 12 226 15 208 16 C202 27 193 26 190 17 C168 12 146 14 130 16 C124 21 117 20 113 16 C92 12 70 14 56 17 C50 26 42 24 39 16 C30 13 22 14 17 17 C12 22 5 21 4 15 Z',
  dock: 'M0 1 C16 -1 34 3 52 9 C76 13 96 9 122 11 C150 14 174 9 204 11 C236 13 258 9 284 11 C312 13 330 9 350 7 C368 1 386 -1 400 2 L400 15 C388 20 376 15 364 15 C350 22 342 17 330 15 C300 13 276 16 256 15 C246 20 238 18 230 15 C204 13 170 16 150 15 C142 20 132 19 126 15 C100 13 80 16 64 15 C54 22 44 21 38 15 C26 15 12 21 0 15 Z',
};

export function SnowCap({ on }: { on: keyof typeof SHAPES }) {
  const { decor } = useChristmas();
  if (!decor) return null;
  return (
    <svg className={`snow-cap on-${on}`} viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`snow-${on}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor="#FFFFFF" /><stop offset="0.95" stopColor="#DCCBD4" /></linearGradient></defs>
      <path d={SHAPES[on]} fill={`url(#snow-${on})`} />
    </svg>
  );
}
