import { useEffect, useRef, useState } from 'react';

interface CosmicIntroOverlayProps {
  reducedMotion: boolean;
}

interface SphereParticle {
  ox: number;
  oy: number;
  oz: number;
  size: number;
  tone: number; // 0..1 grayscale/ash variation
  tailBias: number; // >0 means part of trailing dust tail
  phase: number;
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
  tone: string;
}

function createCometParticles(count: number): SphereParticle[] {
  const list: SphereParticle[] = [];
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = Math.cbrt(Math.random());

    list.push({
      ox: r * Math.sin(phi) * Math.cos(theta),
      oy: r * Math.sin(phi) * Math.sin(theta),
      oz: r * Math.cos(phi),
      size: 1.2 + Math.random() * 2.8,
      tone: Math.random(),
      tailBias: i % 10 < 3 ? 0.25 + Math.random() * 0.95 : 0,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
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
    const APPROACH_DUR = 1.65; // Fast -> Slow into center, shrinking from 1.65x to 1.0x
    const ORBIT_DUR = 2.4; // Entangled rotation (3 revolutions) at fixed 1.0x size
    const EXIT_DUR = 1.35; // Shoot left & right off screen at fixed 1.0x size
    const TOTAL_DUR = APPROACH_DUR + ORBIT_DUR + EXIT_DUR;

    const particleCount = width < 640 ? 220 : 380;
    const cometParticlesA = createCometParticles(particleCount);
    const cometParticlesB = createCometParticles(particleCount);

    const trailA: Array<{ x: number; y: number }> = [];
    const trailB: Array<{ x: number; y: number }> = [];
    const dust: DustParticle[] = [];

    let elapsed = 0;
    let prevTime = performance.now();
    let rafId = 0;

    // Realistic muted cosmic dust tones (charcoal, slate-grey, silver-white, faint warm ash)
    const DUST_TONES = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', '#b8ab96'];

    const spawnDust = (x: number, y: number, vx: number, vy: number, r: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const speedScale = 0.12 + Math.random() * 0.24;
        dust.push({
          x: x + (Math.random() - 0.5) * r * 0.55,
          y: y + (Math.random() - 0.5) * r * 0.55,
          vx: -vx * speedScale + (Math.random() - 0.5) * 32,
          vy: -vy * speedScale + (Math.random() - 0.5) * 32,
          size: 1.2 + Math.random() * 2.8,
          alpha: 0.35 + Math.random() * 0.4,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.65,
          tone: DUST_TONES[Math.floor(Math.random() * DUST_TONES.length)],
        });
      }
      if (dust.length > 320) {
        dust.splice(0, dust.length - 320);
      }
    };

    const drawTailRibbon = (trail: Array<{ x: number; y: number }>, r: number) => {
      if (trail.length < 2) return;
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const ratio = i / trail.length;
        ctx.save();
        ctx.strokeStyle = ratio > 0.65 ? '#cbd5e1' : '#64748b';
        ctx.globalAlpha = Math.pow(ratio, 2.1) * 0.22;
        ctx.lineWidth = Math.max(2, r * 1.15 * Math.pow(ratio, 1.6));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawParticleComet = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      r: number,
      particles: SphereParticle[],
      rotOffset: number,
      warmTint: boolean
    ) => {
      const speed = Math.max(1, Math.hypot(vx, vy));
      const dirX = vx / speed;
      const dirY = vy / speed;
      const cosR = Math.cos(elapsed * 1.45 + rotOffset);
      const sinR = Math.sin(elapsed * 1.45 + rotOffset);

      // Subtle dark-grey / silver atmospheric body & soft rim halo
      const haloGrad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.85);
      haloGrad.addColorStop(0, 'rgba(226, 232, 240, 0.20)');
      haloGrad.addColorStop(0.45, 'rgba(100, 116, 139, 0.14)');
      haloGrad.addColorStop(0.75, 'rgba(30, 41, 59, 0.08)');
      haloGrad.addColorStop(1, 'rgba(2, 3, 8, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Solid dark-charcoal/slate planetary core silhouette for realistic depth
      const coreGrad = ctx.createRadialGradient(
        x - r * 0.25,
        y - r * 0.25,
        r * 0.08,
        x,
        y,
        r * 0.92
      );
      coreGrad.addColorStop(0, warmTint ? 'rgba(203, 198, 188, 0.45)' : 'rgba(203, 213, 225, 0.45)');
      coreGrad.addColorStop(0.55, 'rgba(71, 85, 105, 0.38)');
      coreGrad.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      // 3D Rotating Particle Sphere + Trailing Particle Tail (matching CosmicBackground.tsx)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const rx = (p.ox * cosR - p.oz * sinR) * r;
        const ry = p.oy * r;
        const rz = p.ox * sinR + p.oz * cosR;

        let px = x + rx;
        let py = y + ry;
        let alpha = 0.25 + ((rz / r + 1) * 0.5) * 0.5;

        if (p.tailBias > 0) {
          const lag = p.tailBias * r * (1.8 + Math.sin(elapsed * 3 + p.phase) * 0.35);
          const jitter = Math.sin(p.phase + elapsed * 2.4) * r * 0.14 * p.tailBias;
          px -= dirX * lag - dirY * jitter;
          py -= dirY * lag + dirX * jitter;
          alpha = Math.max(0.05, 0.42 * (1 - p.tailBias * 0.72));

          // Muted warm-ash / silver-grey tail particles
          ctx.fillStyle =
            p.tone > 0.5
              ? `rgba(184, 170, 148, ${alpha.toFixed(3)})`
              : `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
        } else {
          // Depth-shaded monochrome / silver-charcoal sphere particles
          const depth = (rz / r + 1) * 0.5; // 0 (back) -> 1 (front)
          const lum = Math.round(90 + depth * 145);
          const warmOffset = warmTint ? 6 : -4;
          ctx.fillStyle = `rgba(${Math.min(245, lum + warmOffset)}, ${lum}, ${Math.min(
            245,
            lum - warmOffset
          )}, ${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.size * (r / 70 > 0.6 ? Math.min(1.4, r / 75) : 0.75), 0, Math.PI * 2);
        ctx.fill();
      }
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

      // 2x larger base radius than before
      const baseR = Math.max(48, Math.min(114, minDim * 0.104));
      const orbitR = Math.max(76, Math.min(185, minDim * 0.17));

      let currentR = baseR;
      let ax = cx;
      let ay = cy;
      let bx = cx;
      let by = cy;
      let backdropAlpha = 0.82;

      if (elapsed < APPROACH_DUR) {
        // Phase 1: Top-left & Bottom-right -> Fast then Slow into center
        // Starts larger (1.65x) and shrinks smoothly to 1.0x upon meeting
        const t = elapsed / APPROACH_DUR;
        const eased = 1 - Math.pow(1 - t, 3.2);
        currentR = baseR * (1.65 - 0.65 * eased);

        const startAx = -currentR * 2.2;
        const startAy = -currentR * 2.2;
        const targetAx = cx - orbitR;
        const targetAy = cy;

        const startBx = width + currentR * 2.2;
        const startBy = height + currentR * 2.2;
        const targetBx = cx + orbitR;
        const targetBy = cy;

        const arcOffset = Math.sin(t * Math.PI) * minDim * 0.08;
        ax = startAx + (targetAx - startAx) * eased + arcOffset * 0.4;
        ay = startAy + (targetAy - startAy) * eased - arcOffset;

        bx = startBx + (targetBx - startBx) * eased - arcOffset * 0.4;
        by = startBy + (targetBy - startBy) * eased + arcOffset;
      } else if (elapsed < APPROACH_DUR + ORBIT_DUR) {
        // Phase 2: Entangled Binary Orbit (3 revolutions) at FIXED size (baseR)
        currentR = baseR;
        const t = (elapsed - APPROACH_DUR) / ORBIT_DUR;
        const angle = t * Math.PI * 2 * 3;
        const pulseR = orbitR * (1 - 0.14 * Math.sin(t * Math.PI));

        ax = cx + Math.cos(Math.PI + angle) * pulseR;
        ay = cy + Math.sin(Math.PI + angle) * pulseR;

        bx = cx + Math.cos(angle) * pulseR;
        by = cy + Math.sin(angle) * pulseR;
      } else {
        // Phase 3: Exit Left & Right off screen at FIXED size (baseR)
        currentR = baseR;
        const t = (elapsed - APPROACH_DUR - ORBIT_DUR) / EXIT_DUR;
        const accel = Math.pow(t, 2.2);

        const exitDist = width * 0.68 + baseR * 4.5;
        ax = cx - orbitR - exitDist * accel;
        ay = cy - Math.sin(t * Math.PI * 0.5) * minDim * 0.03;

        bx = cx + orbitR + exitDist * accel;
        by = cy + Math.sin(t * Math.PI * 0.5) * minDim * 0.03;

        backdropAlpha = 0.82 * Math.max(0, 1 - t * 1.15);
      }

      const prevA = trailA[trailA.length - 1];
      const prevB = trailB[trailB.length - 1];
      const vAx = prevA ? (ax - prevA.x) / Math.max(0.008, dt) : 220;
      const vAy = prevA ? (ay - prevA.y) / Math.max(0.008, dt) : 220;
      const vBx = prevB ? (bx - prevB.x) / Math.max(0.008, dt) : -220;
      const vBy = prevB ? (by - prevB.y) / Math.max(0.008, dt) : -220;

      trailA.push({ x: ax, y: ay });
      trailB.push({ x: bx, y: by });

      const maxTrailLen = width < 640 ? 22 : 34;
      if (trailA.length > maxTrailLen) trailA.shift();
      if (trailB.length > maxTrailLen) trailB.shift();

      spawnDust(ax, ay, vAx, vAy, currentR, width < 640 ? 2 : 4);
      spawnDust(bx, by, vBx, vBy, currentR, width < 640 ? 2 : 4);

      ctx.clearRect(0, 0, width, height);
      if (backdropAlpha > 0.01) {
        ctx.fillStyle = `rgba(2, 3, 8, ${backdropAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft smoky comet tail ribbons
      drawTailRibbon(trailA, currentR);
      drawTailRibbon(trailB, currentR);

      // Update & draw cosmic dust particles
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const fade = (1 - p.life / p.maxLife) * p.alpha;
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.tone;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - (p.life / p.maxLife) * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw both realistic charcoal/silver-grey particle-sphere comets
      drawParticleComet(ax, ay, vAx, vAy, currentR, cometParticlesA, 0, false);
      drawParticleComet(bx, by, vBx, vBy, currentR, cometParticlesB, Math.PI * 0.7, true);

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
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" />
      <button
        type="button"
        onClick={() => setDone(true)}
        className="pointer-events-auto fixed right-5 bottom-5 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 font-mono text-xs text-slate-300 backdrop-blur-md transition hover:border-slate-400/50 hover:text-white"
      >
        跳过开场
      </button>
    </div>
  );
}
