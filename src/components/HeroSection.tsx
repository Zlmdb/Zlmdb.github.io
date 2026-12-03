import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, Code2, Cpu, Globe, Rocket, Terminal } from 'lucide-react';
import { PROFILE } from '../data/blogData';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*';

function useCyberScramble(phrases: string[], intervalMs = 3400) {
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState(phrases[0]);

  useEffect(() => {
    const cycle = setInterval(() => {
      setIndex((prev) => (prev + 1) % phrases.length);
    }, intervalMs);
    return () => clearInterval(cycle);
  }, [phrases.length, intervalMs]);

  useEffect(() => {
    const target = phrases[index];
    let frame = 0;
    const totalFrames = 18;
    const timer = setInterval(() => {
      frame++;
      const progress = frame / totalFrames;
      const scrambled = target
        .split('')
        .map((char, i) => {
          if (char === ' ') return ' ';
          if (i < target.length * progress) return char;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(scrambled);
      if (frame >= totalFrames) {
        setDisplay(target);
        clearInterval(timer);
      }
    }, 30);

    return () => clearInterval(timer);
  }, [index, phrases]);

  return display;
}

interface HeroSectionProps {
  reducedMotion?: boolean;
}

export function HeroSection({ reducedMotion = false }: HeroSectionProps) {
  const scrambledRole = useCyberScramble(PROFILE.roles);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 16,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <section
      id="hero"
      className="relative mx-auto flex min-h-[100dvh] max-w-6xl flex-col justify-center px-4 pt-24 pb-12 sm:px-6 sm:pt-28 sm:pb-16"
    >
      <div className="grid items-center gap-8 sm:gap-12 lg:grid-cols-12">
        {/* Left: Intro & Animated Typography */}
        <div className="min-w-0 space-y-6 rounded-3xl border border-white/[0.07] bg-[#040712]/65 p-5 shadow-2xl backdrop-blur-md sm:space-y-7 sm:p-8 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-4 py-1.5 text-xs font-medium text-cyan-300 shadow-[0_0_25px_rgba(34,211,238,0.18)]"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            </span>
            <span>欢迎来到我的数字宇宙 · Available for Collabs</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Hi, I&apos;m{' '}
              <span className="animate-gradient-flow bg-gradient-to-r from-cyan-300 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
                {PROFILE.handle}
              </span>
            </h1>

            <div className="mt-4 flex items-center gap-2 font-mono text-base text-cyan-300/90 sm:text-xl">
              <Terminal className="h-5 w-5 shrink-0 text-indigo-400" />
              <span className="tracking-wide">&gt; {scrambledRole}</span>
              <span className="inline-block h-5 w-2 animate-pulse bg-cyan-400" />
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-xl text-base leading-relaxed text-slate-300/90 sm:text-lg"
          >
            {PROFILE.bio}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <a
              href="#blog"
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_30px_rgba(56,189,248,0.4)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_45px_rgba(99,102,241,0.6)]"
            >
              <Rocket className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span>探索技术文章</span>
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>

            <a
              href="#about"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition-all duration-300 hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
            >
              <Code2 className="h-4 w-4 text-cyan-400" />
              <span>打开极客终端</span>
            </a>
          </motion.div>
        </div>

        {/* Right: 3D Holographic Perspective Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.2 }}
          className="min-w-0 lg:col-span-5"
          style={{ perspective: 1100 }}
        >
          <div
            ref={cardRef}
            onMouseMove={handleCardMove}
            onMouseLeave={resetTilt}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 160ms ease-out',
            }}
            className={`glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-8 ${
              reducedMotion ? '' : 'animate-float-slow'
            }`}
          >
            {/* Ambient Quantum Orbital Rings (top-right subtle celestial backdrop) */}
            <div
              className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 opacity-45 sm:h-56 sm:w-56"
              aria-hidden="true"
            >
              <div
                className={`absolute inset-0 rounded-full border border-cyan-400/25 ${
                  reducedMotion ? 'motion-paused' : 'animate-orbit-slow'
                }`}
                style={{ transform: 'rotateX(64deg) rotateY(22deg)' }}
              >
                <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
              </div>
              <div
                className={`absolute inset-3 rounded-full border border-purple-400/25 ${
                  reducedMotion ? 'motion-paused' : 'animate-orbit-reverse'
                }`}
                style={{ transform: 'rotateX(68deg) rotateY(-34deg)' }}
              >
                <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-purple-400 shadow-[0_0_10px_#a855f7]" />
              </div>
            </div>

            {/* Specular sheen following cursor */}
            <div
              className="pointer-events-none absolute inset-0 rounded-3xl opacity-70 transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(56,189,248,0.22), transparent 55%)`,
              }}
            />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                    {/* Bohr / Quantum Orbital Rings around Avatar */}
                    <span
                      className={`pointer-events-none absolute -inset-2 rounded-full border border-cyan-400/40 ${
                        reducedMotion ? 'motion-paused' : 'animate-orbit-slow'
                      }`}
                      style={{ transform: 'rotateX(65deg) rotateZ(20deg)' }}
                    >
                      <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
                    </span>
                    <span
                      className={`pointer-events-none absolute -inset-2 rounded-full border border-indigo-400/35 ${
                        reducedMotion ? 'motion-paused' : 'animate-orbit-reverse'
                      }`}
                      style={{ transform: 'rotateX(65deg) rotateZ(-45deg)' }}
                    >
                      <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-indigo-300 shadow-[0_0_8px_#818cf8]" />
                    </span>
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-purple-500 p-[2px] shadow-[0_0_25px_rgba(129,140,248,0.45)]">
                      <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#060914] font-display text-xl font-bold text-white">
                        Z
                      </div>
                    </div>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">{PROFILE.name}</h2>
                    <p className="font-mono text-xs text-cyan-300/80">@{PROFILE.handle}</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                  ONLINE
                </span>
              </div>

              {/* Mini Code Telemetry */}
              <div className="rounded-2xl border border-white/10 bg-black/45 p-4 font-mono text-xs leading-relaxed text-slate-300">
                <div className="mb-2 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 text-[10px] text-slate-500">cosmic-profile.ts</span>
                </div>
                <p>
                  <span className="text-purple-400">const</span>{' '}
                  <span className="text-cyan-300">explorer</span> = {'{'}
                </p>
                <p className="pl-4">
                  focus: <span className="text-amber-300">&apos;WebGL &amp; AI UI&apos;</span>,
                </p>
                <p className="pl-4">
                  fpsTarget: <span className="text-emerald-300">60</span>,
                </p>
                <p className="pl-4">
                  curiosity: <span className="text-cyan-300">Infinity</span>,
                </p>
                <p className="pl-4">
                  quantumState: <span className="text-indigo-300">&apos;|0⟩ + |1⟩&apos;</span>,
                </p>
                <p>{'};'}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5 text-slate-300">
                  <Cpu className="h-4 w-4 text-cyan-400" />
                  <span>Shader &amp; 3D</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5 text-slate-300">
                  <Globe className="h-4 w-4 text-purple-400" />
                  <span>GitHub Pages</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Scroll Down Indicator */}
      <motion.a
        href="#tech"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="mx-auto mt-14 flex flex-col items-center gap-2 text-xs text-slate-400 transition hover:text-cyan-300"
      >
        <span className="font-mono tracking-widest uppercase">Scroll to explore</span>
        <span className="flex h-8 w-5 justify-center rounded-full border border-white/20 p-1">
          <motion.span
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className="h-1.5 w-1.5 rounded-full bg-cyan-400"
          />
        </span>
      </motion.a>
    </section>
  );
}
