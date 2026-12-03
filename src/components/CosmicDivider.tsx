import { useEffect, useRef } from 'react';

interface CosmicDividerProps {
  reducedMotion?: boolean;
  label?: string;
}

export function CosmicDivider({ reducedMotion = false, label }: CosmicDividerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 320;
    let height = container.clientHeight || 64;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let inView = true;
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();

    const resize = () => {
      width = container.clientWidth || 320;
      height = container.clientHeight || 64;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const midY = height * 0.5;
      const amp = Math.min(14, height * 0.24);
      const step = width < 640 ? 6 : 4;

      // Subtle center baseline
      const baseGrad = ctx.createLinearGradient(0, 0, width, 0);
      baseGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      baseGrad.addColorStop(0.5, 'rgba(129, 140, 248, 0.22)');
      baseGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.strokeStyle = baseGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Wave 1 & Wave 2 (Quantum wave-packet interference)
      const waves = [
        { freq: 0.018, speed: 1.0, offset: 0, color: 'rgba(34, 211, 238, 0.42)' },
        { freq: 0.024, speed: -1.35, offset: 1.4, color: 'rgba(168, 85, 247, 0.36)' },
      ];

      for (const w of waves) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += step) {
          const norm = x / Math.max(1, width);
          const envelope = Math.sin(norm * Math.PI);
          const y =
            midY +
            Math.sin(x * w.freq + phase * w.speed + w.offset) *
              amp *
              envelope *
              (0.65 + 0.35 * Math.cos(x * 0.007 - phase * 0.4));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Constructive interference nodes
      const nodeCount = width < 640 ? 3 : 5;
      for (let i = 1; i <= nodeCount; i++) {
        const nx = (width / (nodeCount + 1)) * i;
        const norm = nx / Math.max(1, width);
        const envelope = Math.sin(norm * Math.PI);
        const ny = midY + Math.sin(nx * 0.018 + phase) * amp * envelope * 0.65;
        ctx.beginPath();
        ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(165, 243, 252, 0.8)';
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (inView) {
        if (!reducedMotionRef.current) {
          phase += dt * 1.6;
        }
        drawFrame();
      }
      rafId = requestAnimationFrame(tick);
    };

    drawFrame();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex h-14 w-full max-w-6xl items-center justify-center px-4 sm:h-20 sm:px-6"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      {label && (
        <span className="pointer-events-none absolute rounded-full border border-white/10 bg-[#03040a]/85 px-3 py-0.5 font-mono text-[10px] tracking-widest text-slate-400 uppercase backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}
