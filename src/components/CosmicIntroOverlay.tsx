import { useEffect, useRef, useState } from 'react';

interface CosmicIntroOverlayProps {
  reducedMotion: boolean;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

export function CosmicIntroOverlay({ reducedMotion }: CosmicIntroOverlayProps) {
  const [done, setDone] = useState(() => reducedMotion);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      setDone(true);
      return;
    }
    if (done) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Phase durations (seconds)
    const APPROACH_DUR = 1.55; // Fast -> Slow into center
    const ORBIT_DUR = 2.35; // Entangled binary-star rotation (3 revolutions)
    const EXIT_DUR = 1.35; // Shoot left & right off screen
    const TOTAL_DUR = APPROACH_DUR + ORBIT_DUR + EXIT_DUR;

    const trailA: TrailPoint[] = [];
    const trailB: TrailPoint[] = [];
    const particles: DustParticle[] = [];

    let elapsed = 0;
    let prevTime = performance.now();
    let rafId = 0;

    const spawnDust = (x: number, y: number, vx: number, vy: number, isCyan: boolean, count: number) => {
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 40;
        const speedScale = 0.15 + Math.random() * 0.28;
        particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: -vx * speedScale + spread,
          vy: -vy * speedScale + (Math.random() - 0.5) * 40,
          size: 1.5 + Math.random() * 3.8,
          alpha: 0.75 + Math.random() * 0.25,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.55,
          color: isCyan
            ? Math.random() > 0.35
              ? '#67e8f9'
              : '#e0f2fe'
            : Math.random() > 0.35
              ? '#fbbf24'
              : '#c084fc',
        });
      }
      if (particles.length > 260) {
        particles.splice(0, particles.length - 260);
      }
    };

    const drawCometTrail = (
      trail: TrailPoint[],
      baseColor: string,
      glowColor: string,
      maxWidth: number
    ) => {
      if (trail.length < 2) return;
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const ratio = i / trail.length;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = baseColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 18 * ratio;
        ctx.globalAlpha = Math.pow(ratio, 1.8) * 0.72;
        ctx.lineWidth = Math.max(1.5, maxWidth * Math.pow(ratio, 1.5));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawPlanetComet = (
      x: number,
      y: number,
      r: number,
      palette: {
        core: string;
        mid: string;
        edge: string;
        aura: string;
        ring: string;
      }
    ) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Outer cosmic corona
      const auraGrad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.1);
      auraGrad.addColorStop(0, palette.aura);
      auraGrad.addColorStop(0.45, palette.edge);
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Luminous planetary sphere
      const sphereGrad = ctx.createRadialGradient(
        x - r * 0.28,
        y - r * 0.28,
        r * 0.1,
        x,
        y,
        r
      );
      sphereGrad.addColorStop(0, '#ffffff');
      sphereGrad.addColorStop(0.32, palette.core);
      sphereGrad.addColorStop(0.75, palette.mid);
      sphereGrad.addColorStop(1, palette.edge);

      ctx.shadowColor = palette.core;
      ctx.shadowBlur = r * 0.9;
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle atmospheric rim ring
      ctx.shadowBlur = 0;
      ctx.strokeStyle = palette.ring;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - prevTime) / 1000);
      prevTime = now;
      elapsed += dt;

      if (elapsed >= TOTAL_DUR) {
        setDone(true);
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);
      const planetR = Math.max(24, Math.min(58, minDim * 0.052));
      const orbitR = Math.max(48, Math.min(135, minDim * 0.115));

      let ax = cx;
      let ay = cy;
      let bx = cx;
      let by = cy;
      let backdropAlpha = 0.84;
      let centerEnergy = 0;

      if (elapsed < APPROACH_DUR) {
        // Phase 1: Top-left & Bottom-right -> Fast then Slow into center orbit entry
        const t = elapsed / APPROACH_DUR;
        const eased = 1 - Math.pow(1 - t, 3.2); // Fast start, smooth deceleration

        const startAx = -planetR * 3.2;
        const startAy = -planetR * 3.2;
        const targetAx = cx - orbitR;
        const targetAy = cy;

        const startBx = width + planetR * 3.2;
        const startBy = height + planetR * 3.2;
        const targetBx = cx + orbitR;
        const targetBy = cy;

        // Slight sweeping curve for cinematic entry
        const arcOffset = Math.sin(t * Math.PI) * minDim * 0.08;
        ax = startAx + (targetAx - startAx) * eased + arcOffset * 0.4;
        ay = startAy + (targetAy - startAy) * eased - arcOffset;

        bx = startBx + (targetBx - startBx) * eased - arcOffset * 0.4;
        by = startBy + (targetBy - startBy) * eased + arcOffset;
      } else if (elapsed < APPROACH_DUR + ORBIT_DUR) {
        // Phase 2: Entangled Binary Orbit (3 full revolutions)
        const t = (elapsed - APPROACH_DUR) / ORBIT_DUR;
        const angle = t * Math.PI * 2 * 3; // 3 full turns
        const pulseR = orbitR * (1 - 0.18 * Math.sin(t * Math.PI));

        ax = cx + Math.cos(Math.PI + angle) * pulseR;
        ay = cy + Math.sin(Math.PI + angle) * pulseR;

        bx = cx + Math.cos(angle) * pulseR;
        by = cy + Math.sin(angle) * pulseR;

        centerEnergy = Math.sin(t * Math.PI);
      } else {
        // Phase 3: Accelerate Left & Right off screen while revealing page
        const t = (elapsed - APPROACH_DUR - ORBIT_DUR) / EXIT_DUR;
        const accel = Math.pow(t, 2.2);

        const exitDist = width * 0.65 + planetR * 5;
        ax = cx - orbitR - exitDist * accel;
        ay = cy - Math.sin(t * Math.PI * 0.5) * minDim * 0.04;

        bx = cx + orbitR + exitDist * accel;
        by = cy + Math.sin(t * Math.PI * 0.5) * minDim * 0.04;

        backdropAlpha = 0.84 * Math.max(0, 1 - t * 1.15);
      }

      // Track comet velocity for particle shedding
      const prevA = trailA[trailA.length - 1];
      const prevB = trailB[trailB.length - 1];
      const vAx = prevA ? (ax - prevA.x) / Math.max(0.008, dt) : 200;
      const vAy = prevA ? (ay - prevA.y) / Math.max(0.008, dt) : 200;
      const vBx = prevB ? (bx - prevB.x) / Math.max(0.008, dt) : -200;
      const vBy = prevB ? (by - prevB.y) / Math.max(0.008, dt) : -200;

      trailA.push({ x: ax, y: ay, age: 0 });
      trailB.push({ x: bx, y: by, age: 0 });

      const maxTrailLen = width < 640 ? 24 : 36;
      if (trailA.length > maxTrailLen) trailA.shift();
      if (trailB.length > maxTrailLen) trailB.shift();

      spawnDust(ax, ay, vAx, vAy, true, width < 640 ? 2 : 4);
      spawnDust(bx, by, vBx, vBy, false, width < 640 ? 2 : 4);

      // Clear & Draw Backdrop
      ctx.clearRect(0, 0, width, height);
      if (backdropAlpha > 0.01) {
        ctx.fillStyle = `rgba(2, 3, 8, ${backdropAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Central Quantum/Gravitational Resonance Ring during Phase 2
      if (centerEnergy > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ringR = orbitR * (1.35 + centerEnergy * 0.45);
        const ringGrad = ctx.createRadialGradient(cx, cy, orbitR * 0.3, cx, cy, ringR * 1.4);
        ringGrad.addColorStop(0, `rgba(129, 140, 248, ${(centerEnergy * 0.25).toFixed(3)})`);
        ringGrad.addColorStop(0.6, `rgba(34, 211, 238, ${(centerEnergy * 0.12).toFixed(3)})`);
        ringGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Comet Tails
      drawCometTrail(trailA, '#38bdf8', '#22d3ee', planetR * 1.35);
      drawCometTrail(trailB, '#fb923c', '#f59e0b', planetR * 1.35);

      // Update & Draw Stardust Particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const fade = (1 - p.life / p.maxLife) * p.alpha;
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - p.life / p.maxLife * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Draw Both Grand Comet Planets
      drawPlanetComet(ax, ay, planetR, {
        core: '#67e8f9',
        mid: '#0ea5e9',
        edge: 'rgba(56, 189, 248, 0.25)',
        aura: 'rgba(34, 211, 238, 0.55)',
        ring: 'rgba(165, 243, 252, 0.45)',
      });

      drawPlanetComet(bx, by, planetR, {
        core: '#fde047',
        mid: '#f97316',
        edge: 'rgba(168, 85, 247, 0.28)',
        aura: 'rgba(251, 146, 60, 0.55)',
        ring: 'rgba(254, 240, 138, 0.45)',
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [done, reducedMotion]);

  if (done) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      <button
        type="button"
        onClick={() => setDone(true)}
        className="pointer-events-auto fixed right-5 bottom-5 rounded-full border border-white/15 bg-black/50 px-3.5 py-1.5 font-mono text-xs text-slate-300 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-white"
      >
        跳过开场
      </button>
    </div>
  );
}
