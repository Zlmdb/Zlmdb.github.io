import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { STATS, TECH_STACK_ROW_1, TECH_STACK_ROW_2 } from '../data/blogData';

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 1200;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      start = Math.round(value * eased);
      setCount(start);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [inView, value]);

  return (
    <span ref={ref} className="font-display text-3xl font-bold text-white sm:text-4xl">
      {count.toLocaleString()}
      <span className="text-cyan-400">{suffix}</span>
    </span>
  );
}

export function TechMarquee() {
  return (
    <section id="tech" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Stats Row */}
      <div className="mb-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {STATS.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: idx * 0.08 }}
            className="glass-panel rounded-2xl p-5 text-center transition-transform duration-300 hover:-translate-y-1"
          >
            <AnimatedCounter value={stat.value} suffix={stat.suffix} />
            <p className="mt-1.5 text-xs font-medium tracking-wide text-slate-400">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Dual-direction Tech Stack Marquee */}
      <div className="marquee-container relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] py-6 backdrop-blur-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#03040a] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#03040a] to-transparent" />

        <div className="mb-4 flex w-max animate-marquee-left gap-3">
          {[...TECH_STACK_ROW_1, ...TECH_STACK_ROW_1].map((tech, idx) => (
            <span
              key={`r1-${idx}`}
              className={`inline-flex items-center rounded-full border bg-white/[0.04] px-4 py-1.5 font-mono text-xs font-medium shadow-sm transition hover:scale-105 hover:bg-white/10 ${tech.color}`}
            >
              {tech.name}
            </span>
          ))}
        </div>

        <div className="flex w-max animate-marquee-right gap-3">
          {[...TECH_STACK_ROW_2, ...TECH_STACK_ROW_2].map((tech, idx) => (
            <span
              key={`r2-${idx}`}
              className={`inline-flex items-center rounded-full border bg-white/[0.04] px-4 py-1.5 font-mono text-xs font-medium shadow-sm transition hover:scale-105 hover:bg-white/10 ${tech.color}`}
            >
              {tech.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
