import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Atom, Orbit, RotateCcw, Sparkles, Telescope } from 'lucide-react';

type LabTab = 'gravity' | 'quantum' | 'sky';

interface CosmicLabSectionProps {
  reducedMotion?: boolean;
}

interface OrbitBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

interface EntangledPair {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  age: number;
  maxAge: number;
  spinA: '↑' | '↓';
}

interface SkyStar {
  nx: number;
  ny: number;
  r: number;
  color: string;
  phase: number;
  code: string;
}

const TABS: Array<{ id: LabTab; label: string; shortLabel: string; icon: typeof Orbit; hint: string }> = [
  {
    id: 'gravity',
    label: '天体引力沙盒',
    shortLabel: '引力轨道',
    icon: Orbit,
    hint: '点击或拖拽画布发射新行星，观察开普勒椭圆轨道与引力弹弓效应',
  },
  {
    id: 'quantum',
    label: '量子波函数与纠缠',
    shortLabel: '量子叠加',
    icon: Atom,
    hint: '移动指针作为“观测者”触发波包坍缩，点击发射一对量子纠缠粒子',
  },
  {
    id: 'sky',
    label: '极光天穹与星座',
    shortLabel: '极光星图',
    icon: Telescope,
    hint: '移动指针点亮邻近恒星连线，观测深空极光幕布与星图坐标',
  },
];

const PLANET_COLORS = ['#38bdf8', '#a855f7', '#fbbf24', '#34d399', '#f472b6'];

export function CosmicLabSection({ reducedMotion = false }: CosmicLabSectionProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('gravity');
  const [resetTick, setResetTick] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const activeTabRef = useRef<LabTab>(activeTab);
  activeTabRef.current = activeTab;

  // Shared mutable simulation refs
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const dragStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const bodiesRef = useRef<OrbitBody[]>([]);
  const pairsRef = useRef<EntangledPair[]>([]);
  const skyStarsRef = useRef<SkyStar[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 320;
    let height = container.clientHeight || 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let inView = true;
    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const seedGravityBodies = (w: number, h: number) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);
      const mu = minDim * 22;
      const radii = [0.18, 0.28, 0.39].map((f) => minDim * f);
      bodiesRef.current = radii.map((dist, idx) => {
        const angle = idx * 2.1;
        const speed = Math.sqrt(mu / dist) * (idx === 2 ? 0.88 : 1.02);
        return {
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          vx: -Math.sin(angle) * speed,
          vy: Math.cos(angle) * speed,
          radius: idx === 1 ? 5.5 : 4,
          color: PLANET_COLORS[idx % PLANET_COLORS.length],
          trail: [],
        };
      });
    };

    const seedSkyStars = () => {
      const count = 42;
      const palette = ['#e0f2fe', '#bae6fd', '#fde68a', '#ddd6fe'];
      skyStarsRef.current = Array.from({ length: count }, (_, i) => ({
        nx: 0.06 + Math.random() * 0.88,
        ny: 0.08 + Math.random() * 0.82,
        r: 1.2 + Math.random() * 2.1,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2,
        code: `HD-${1040 + i * 37}`,
      }));
    };

    const resize = () => {
      const prevW = width;
      const prevH = height;
      width = container.clientWidth || 320;
      height = container.clientHeight || 340;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (bodiesRef.current.length === 0 || Math.abs(prevW - width) > 40 || Math.abs(prevH - height) > 40) {
        seedGravityBodies(width, height);
      }
    };

    seedSkyStars();
    resize();
    if (pairsRef.current.length === 0) {
      pairsRef.current.push({
        cx: width * 0.5,
        cy: height * 0.5,
        dx: 68,
        dy: -24,
        age: 0.6,
        maxAge: 6.5,
        spinA: '↑',
      });
    }

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const drawGravity = (dt: number, animate: boolean) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, hOrZero(height));
      const mu = minDim * 22;
      const maxTrail = width < 640 ? 28 : 48;

      // Subtle polar coordinate grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      for (const frac of [0.18, 0.28, 0.39]) {
        ctx.beginPath();
        ctx.arc(cx, cy, minDim * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Central Star Glow
      const starGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      starGlow.addColorStop(0, 'rgba(254, 240, 138, 1)');
      starGlow.addColorStop(0.35, 'rgba(251, 191, 36, 0.55)');
      starGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = starGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      // Drag aim vector
      if (dragStartRef.current.active && pointerRef.current.active) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dragStartRef.current.x, dragStartRef.current.y);
        ctx.lineTo(pointerRef.current.x, pointerRef.current.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update & draw planets
      for (const b of bodiesRef.current) {
        if (animate) {
          const rx = cx - b.x;
          const ry = cy - b.y;
          const distSq = Math.max(260, rx * rx + ry * ry);
          const dist = Math.sqrt(distSq);
          const accel = mu / distSq;
          b.vx += (rx / dist) * accel * dt;
          b.vy += (ry / dist) * accel * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > maxTrail) b.trail.shift();
        }

        if (b.trail.length > 1) {
          for (let i = 1; i < b.trail.length; i++) {
            const alpha = (i / b.trail.length) * 0.55;
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y);
            ctx.lineTo(b.trail[i].x, b.trail[i].y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    const drawQuantum = (dt: number, animate: boolean) => {
      const midY = height * 0.52;
      const hasObserver = pointerRef.current.active;
      const obsX = hasObserver ? pointerRef.current.x : width * 0.5;
      const amp = Math.min(54, height * 0.18);

      // Probability density wave |ψ(x,t)|²
      ctx.beginPath();
      const step = width < 640 ? 4 : 3;
      for (let x = 0; x <= width; x += step) {
        const norm = x / Math.max(1, width);
        const carrier = Math.sin(x * 0.045 - elapsed * 3.2) * Math.cos(x * 0.015 + elapsed * 1.1);
        let envelope = Math.sin(norm * Math.PI);
        if (hasObserver) {
          const distObs = Math.abs(x - obsX);
          const collapse = Math.exp(-(distObs * distObs) / 1400);
          envelope = envelope * 0.2 + collapse * 1.35;
        }
        const y = midY - Math.pow(carrier * envelope, 2) * amp * 1.45 + Math.sin(norm * Math.PI) * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      const waveGrad = ctx.createLinearGradient(0, 0, width, 0);
      waveGrad.addColorStop(0, 'rgba(34, 211, 238, 0.25)');
      waveGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.95)');
      waveGrad.addColorStop(1, 'rgba(168, 85, 247, 0.35)');
      ctx.strokeStyle = waveGrad;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Observer collapsed particle highlight
      if (hasObserver) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(obsX, 24);
        ctx.lineTo(obsX, height - 24);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(obsX, midY - amp * 0.9, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillStyle = 'rgba(165, 243, 252, 0.85)';
        ctx.fillText('ψ collapsed', Math.min(width - 84, Math.max(12, obsX + 10)), midY - amp - 6);
      }

      // Entangled Particle Pairs
      for (let i = pairsRef.current.length - 1; i >= 0; i--) {
        const p = pairsRef.current[i];
        if (animate) {
          p.age += dt;
          if (p.age >= p.maxAge) {
            pairsRef.current.splice(i, 1);
            continue;
          }
        }
        const progress = p.age / p.maxAge;
        const alpha = Math.sin(progress * Math.PI);
        const spread = 24 + progress * Math.min(width * 0.34, 150);
        const ax = p.cx - (p.dx / 70) * spread;
        const ay = p.cy - (p.dy / 70) * spread;
        const bx = p.cx + (p.dx / 70) * spread;
        const by = p.cy + (p.dy / 70) * spread;

        ctx.globalAlpha = Math.max(0.15, alpha);
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.65)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        // Particle A
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(ax, ay, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(p.spinA, ax - 3, ay - 10);

        // Particle B (opposite spin)
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f3e8ff';
        ctx.fillText(p.spinA === '↑' ? '↓' : '↑', bx - 3, by - 10);
        ctx.globalAlpha = 1;
      }

      if (pairsRef.current.length === 0 && animate) {
        pairsRef.current.push({
          cx: width * 0.5,
          cy: height * 0.45,
          dx: 65,
          dy: (Math.random() - 0.5) * 40,
          age: 0,
          maxAge: 6.5,
          spinA: Math.random() > 0.5 ? '↑' : '↓',
        });
      }
    };

    const drawSky = () => {
      // Flowing Aurora Curtain
      for (let layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        const baseY = height * (0.28 + layer * 0.1);
        for (let x = 0; x <= width; x += 8) {
          const y =
            baseY +
            Math.sin(x * 0.012 + elapsed * (0.7 + layer * 0.25) + layer) * 20 +
            Math.cos(x * 0.025 - elapsed * 0.4) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(width, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();

        const auroraGrad = ctx.createLinearGradient(0, 0, 0, baseY + 35);
        auroraGrad.addColorStop(0, 'rgba(3, 4, 10, 0)');
        auroraGrad.addColorStop(
          0.65,
          layer === 0 ? 'rgba(34, 211, 238, 0.14)' : 'rgba(168, 85, 247, 0.12)'
        );
        auroraGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = auroraGrad;
        ctx.fill();
      }

      const stars = skyStarsRef.current.map((s) => ({
        ...s,
        x: s.nx * width,
        y: s.ny * height,
      }));

      const linkRadius = Math.min(125, Math.max(80, width * 0.16));
      const pActive = pointerRef.current.active;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      // Constellation lines near pointer (or subtle auto-constellation at center if idle)
      const refX = pActive ? px : width * 0.5 + Math.cos(elapsed * 0.35) * (width * 0.18);
      const refY = pActive ? py : height * 0.5 + Math.sin(elapsed * 0.45) * (height * 0.14);

      const nearStars = stars.filter((s) => Math.hypot(s.x - refX, s.y - refY) < linkRadius);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.lineWidth = 1;
      for (let i = 0; i < nearStars.length; i++) {
        for (let j = i + 1; j < nearStars.length; j++) {
          if (Math.hypot(nearStars[i].x - nearStars[j].x, nearStars[i].y - nearStars[j].y) < linkRadius * 0.95) {
            ctx.beginPath();
            ctx.moveTo(nearStars[i].x, nearStars[i].y);
            ctx.lineTo(nearStars[j].x, nearStars[j].y);
            ctx.stroke();
          }
        }
      }

      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.2 + s.phase);
        const isNear = nearStars.some((ns) => ns.code === s.code);
        ctx.globalAlpha = isNear ? 1 : twinkle;
        ctx.fillStyle = isNear ? '#38bdf8' : s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, isNear ? s.r * 1.45 : s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (nearStars.length > 0) {
        const anchor = nearStars[0];
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.fillText(anchor.code, Math.min(width - 60, anchor.x + 8), Math.max(16, anchor.y - 8));
      }
    };

    const renderFrame = (dt: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const tab = activeTabRef.current;
      if (tab === 'gravity') drawGravity(dt, animate);
      else if (tab === 'quantum') drawQuantum(dt, animate);
      else drawSky();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      if (inView) {
        const animate = !reducedMotionRef.current;
        if (animate) elapsed += dt;
        renderFrame(dt, animate);
      }
      rafId = requestAnimationFrame(tick);
    };

    renderFrame(0.016, false);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [resetTick]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    pointerRef.current = { x, y, active: true };

    if (activeTab === 'gravity') {
      dragStartRef.current = { x, y, active: true };
    } else if (activeTab === 'quantum') {
      pairsRef.current.push({
        cx: x,
        cy: y,
        dx: 55 + Math.random() * 25,
        dy: (Math.random() - 0.5) * 60,
        age: 0,
        maxAge: 6.5,
        spinA: Math.random() > 0.5 ? '↑' : '↓',
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    pointerRef.current = { x, y, active: true };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTab === 'gravity' && dragStartRef.current.active) {
      const { x, y } = getLocalCoords(e);
      const canvas = canvasRef.current;
      const sx = dragStartRef.current.x;
      const sy = dragStartRef.current.y;
      const dx = x - sx;
      const dy = y - sy;
      dragStartRef.current.active = false;

      if (canvas) {
        const w = canvas.clientWidth || 320;
        const h = canvas.clientHeight || 340;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const dist = Math.max(30, Math.hypot(sx - cx, sy - cy));
        const mu = Math.min(w, h) * 22;

        let vx: number;
        let vy: number;
        if (Math.hypot(dx, dy) > 12) {
          vx = dx * 1.4;
          vy = dy * 1.4;
        } else {
          // Tangential orbital velocity on tap/click
          const speed = Math.sqrt(mu / dist);
          vx = (-(sy - cy) / dist) * speed;
          vy = ((sx - cx) / dist) * speed;
        }

        if (bodiesRef.current.length >= 10) {
          bodiesRef.current.shift();
        }
        bodiesRef.current.push({
          x: sx,
          y: sy,
          vx,
          vy,
          radius: 3.5 + Math.random() * 2.5,
          color: PLANET_COLORS[bodiesRef.current.length % PLANET_COLORS.length],
          trail: [],
        });
      }
    }
  };

  const currentTabMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  return (
    <section id="lab" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-xs tracking-widest text-cyan-400 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Cosmic &amp; Quantum Lab
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            宇宙与量子<span className="text-cyan-400">交互实验室</span>
          </h2>
        </div>

        {/* Responsive Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1.5 backdrop-blur-md">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lab-tab-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 -z-10 rounded-full border border-cyan-400/30 bg-gradient-to-r from-cyan-500/30 to-purple-500/30"
                  />
                )}
                <Icon className="h-3.5 w-3.5 text-cyan-300" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.5 }}
        className="glass-panel relative overflow-hidden rounded-3xl border border-white/15"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3 sm:px-6">
          <p className="font-mono text-xs text-slate-300/90">{currentTabMeta.hint}</p>
          {activeTab === 'gravity' && (
            <button
              type="button"
              onClick={() => {
                bodiesRef.current = [];
                setResetTick((t) => t + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
            >
              <RotateCcw className="h-3 w-3" />
              重置星系
            </button>
          )}
        </div>

        <div ref={containerRef} className="relative h-[300px] w-full sm:h-[380px] lg:h-[420px]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              pointerRef.current.active = false;
              dragStartRef.current.active = false;
            }}
            className="h-full w-full cursor-crosshair touch-pan-y"
          />

          {reducedMotion && (
            <div className="pointer-events-none absolute right-4 bottom-4 rounded-full border border-amber-400/30 bg-black/70 px-3 py-1 font-mono text-[11px] text-amber-200 backdrop-blur-md">
              节能静态模式 · 可在顶部导航栏恢复动效
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}

function hOrZero(h: number) {
  return Math.max(1, h);
}
