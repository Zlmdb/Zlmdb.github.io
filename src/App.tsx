import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { CosmicBackground } from './components/CosmicBackground';
import { CosmicIntroOverlay } from './components/CosmicIntroOverlay';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TechMarquee } from './components/TechMarquee';
import { CosmicDivider } from './components/CosmicDivider';
import { BlogSection } from './components/BlogSection';
import { ProjectsBento } from './components/ProjectsBento';
import { CosmicLabSection } from './components/CosmicLabSection';
import { InteractiveTerminal } from './components/InteractiveTerminal';
import { ArticleModal } from './components/ArticleModal';
import { CommandPalette } from './components/CommandPalette';
import { BlogPost, PROFILE } from './data/blogData';

export default function App() {
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [pureSpace, setPureSpace] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-100">
      {/* First-Load Grand Dual-Comet Intro Overlay */}
      <CosmicIntroOverlay reducedMotion={reducedMotion} />

      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500"
      />

      {/* Three.js WebGL Cosmic Starfield & Comet Background */}
      <CosmicBackground reducedMotion={reducedMotion} />

      <Navbar
        reducedMotion={reducedMotion}
        pureSpace={pureSpace}
        onToggleMotion={() => setReducedMotion((prev) => !prev)}
        onTogglePureSpace={() => setPureSpace((prev) => !prev)}
        onOpenCommandPalette={() => setCmdOpen(true)}
      />

      <main
        className={`relative z-10 transition-all duration-500 ${
          pureSpace ? 'pointer-events-none opacity-0 scale-[0.98]' : 'opacity-100 scale-100'
        }`}
      >
        <HeroSection reducedMotion={reducedMotion} />
        <TechMarquee />
        <CosmicDivider reducedMotion={reducedMotion} label="Quantum Interference" />
        <BlogSection onSelectPost={setActivePost} />
        <ProjectsBento />
        <CosmicDivider reducedMotion={reducedMotion} label="Celestial Mechanics" />
        <CosmicLabSection reducedMotion={reducedMotion} />
        <InteractiveTerminal />
      </main>

      <footer
        className={`relative z-10 border-t border-white/10 bg-black/40 py-10 text-center backdrop-blur-md transition-opacity duration-500 ${
          pureSpace ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-display text-sm font-medium text-slate-300">
            Crafted with <span className="text-cyan-400">Three.js</span> &amp;{' '}
            <span className="text-purple-400">Framer Motion</span> by {PROFILE.handle}
          </p>
          <p className="mt-2 font-mono text-xs text-slate-500">
            © {new Date().getFullYear()} {PROFILE.handle} · Hosted on GitHub Pages
          </p>
        </div>
      </footer>

      <ArticleModal post={activePost} onClose={() => setActivePost(null)} />
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onSelectPost={setActivePost}
        onToggleMotion={() => setReducedMotion((prev) => !prev)}
      />
    </div>
  );
}
