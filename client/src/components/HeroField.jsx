/** A point cloud that settles into four stacked strata: frontend, framework, backend, infrastructure. */
import { useEffect, useRef } from 'react';
import { useMotion } from '../lib/motion.jsx';

const LAYERS = ['Frontend', 'Framework', 'Backend', 'Infrastructure'];

/** Deterministic noise so the drawing is identical on every visit. */
const noise = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function HeroField() {
  const ref = useRef(null);
  const { still } = useMotion();
  const started = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let frame = 0;
    let visible = true;
    let points = [];
    let size = { w: 0, h: 0 };
    let plane = {};

    const layout = () => {
      const { width: w, height: h } = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { w, h };
      const mobile = w < 560;
      const cols = mobile ? 22 : 44;
      const rows = mobile ? 9 : 17;
      plane = { cx: w * (mobile ? 0.4 : 0.42), half: w * (mobile ? 0.34 : 0.36), depth: h * 0.085, top: h * 0.14, step: h * 0.235 };
      points = [];
      LAYERS.forEach((_, layer) => {
        for (let i = 0; i < cols; i += 1) {
          for (let j = 0; j < rows; j += 1) {
            const u = i / (cols - 1);
            const v = j / (rows - 1);
            const n = points.length;
            points.push({
              // isometric diamond
              x: plane.cx + (u - v) * plane.half,
              y: plane.top + layer * plane.step + (u + v - 1) * plane.depth,
              sx: noise(n) * w,
              sy: noise(n + 9999) * h,
              delay: layer * 0.22 + noise(n + 5) * 0.5,
              edge: i === 0 || j === 0 || i === cols - 1 || j === rows - 1,
              phase: noise(n + 77) * Math.PI * 2,
              layer,
            });
          }
        }
      });
    };

    const draw = (time) => {
      const elapsed = still ? 10 : (time - (started.current ??= time)) / 1000;
      ctx.clearRect(0, 0, size.w, size.h);
      const active = still ? -1 : Math.floor(elapsed / 1.8) % LAYERS.length;
      for (const p of points) {
        const t = Math.min(1, Math.max(0, (elapsed - p.delay) / 1.4));
        const e = 1 - (1 - t) ** 3;
        const drift = still ? 0 : Math.sin(elapsed * 1.1 + p.phase) * 0.7;
        const lit = elapsed > 3 && p.layer === active;
        ctx.fillStyle = lit ? '#3A4BFF' : '#1B1D22';
        ctx.globalAlpha = (p.edge ? 0.85 : 0.3) * (0.25 + 0.75 * e) * (lit ? 1.15 : 1);
        const s = p.edge ? 1.7 : 1.3;
        ctx.fillRect(p.sx + (p.x - p.sx) * e, p.sy + (p.y - p.sy) * e + drift, s, s);
      }
      // Connectors and labels appear once the strata have formed.
      const formed = Math.min(1, Math.max(0, elapsed - 2));
      ctx.globalAlpha = formed;
      ctx.font = '600 10px "DM Sans Variable", sans-serif';
      ctx.textBaseline = 'middle';
      LAYERS.forEach((name, layer) => {
        const y = plane.top + layer * plane.step;
        const right = plane.cx + plane.half;
        ctx.strokeStyle = 'rgba(58,75,255,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(right, y);
        ctx.lineTo(right + 14, y);
        if (layer < LAYERS.length - 1) {
          ctx.moveTo(plane.cx, y + plane.depth);
          ctx.lineTo(plane.cx, y + plane.step - plane.depth);
        }
        ctx.stroke();
        ctx.fillStyle = layer === active ? '#3A4BFF' : '#1B1D22';
        ctx.fillText(name.toUpperCase(), right + 20, y);
        if (!still && layer < LAYERS.length - 1 && elapsed > 3) {
          const k = (elapsed * 0.6 + layer * 0.25) % 1;
          ctx.fillStyle = '#3A4BFF';
          ctx.fillRect(plane.cx - 2, y + plane.depth + k * (plane.step - plane.depth * 2) - 2, 4, 4);
        }
      });
      ctx.globalAlpha = 1;
    };

    const loop = (time) => {
      draw(time);
      if (visible && !still) frame = requestAnimationFrame(loop);
    };
    layout();
    frame = requestAnimationFrame(loop);

    const resize = new ResizeObserver(() => { layout(); draw(performance.now()); });
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
    };
  }, [still]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Diagram of a website as four layers: frontend, framework, backend and infrastructure"
      className="block h-[340px] w-full md:h-[520px]"
    />
  );
}
