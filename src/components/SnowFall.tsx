import { useEffect, useRef } from 'react';

// Slow snow behind the text of the gift. Still when the phone asks for reduced motion.
export function SnowFall() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 2.1, v: 0.02 + Math.random() * 0.04, p: Math.random() * 6 }));
    let frame = 0;
    let before = performance.now();
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio);
      el.width = el.clientWidth * dpr;
      el.height = el.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - before) / 1000);
      before = now;
      const w = el.clientWidth;
      const h = el.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#F9F4EA';
      for (const f of flakes) {
        f.y = (f.y + f.v * dt * (0.6 + f.r / 2)) % 1.02;
        ctx.globalAlpha = 0.14 + f.r * 0.13;
        ctx.beginPath();
        ctx.arc(f.x * w + Math.sin(now / 1800 + f.p) * 14, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    resize();
    draw(before);
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvas} className="snowfall" aria-hidden="true" />;
}
