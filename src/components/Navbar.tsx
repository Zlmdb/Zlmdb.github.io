import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Command, Pause, Play, Github, Eye, EyeOff, Menu, X, Search } from 'lucide-react';
import { PROFILE } from '../data/blogData';

interface NavbarProps {
  reducedMotion: boolean;
  pureSpace: boolean;
  onToggleMotion: () => void;
  onTogglePureSpace: () => void;
  onOpenCommandPalette: () => void;
}

const NAV_ITEMS = [
  { id: 'hero', label: '首页' },
  { id: 'blog', label: '文章' },
  { id: 'projects', label: '项目' },
  { id: 'lab', label: '实验室' },
  { id: 'about', label: '终端 & 关于' },
];

export function Navbar({
  reducedMotion,
  pureSpace,
  onToggleMotion,
  onTogglePureSpace,
  onOpenCommandPalette,
}: NavbarProps) {
  const [activeId, setActiveId] = useState('hero');
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      const offsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Infinity };
        return { id: item.id, top: Math.abs(el.getBoundingClientRect().top - 120) };
      });
      offsets.sort((a, b) => a.top - b.top);
      if (offsets[0]) setActiveId(offsets[0].id);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="fixed top-3 left-0 right-0 z-40 flex flex-col items-center px-3 sm:top-4 sm:px-4"
    >
      <nav
        className={`flex w-full max-w-5xl items-center justify-between rounded-full px-3 py-2 transition-all duration-300 sm:px-4 sm:py-2.5 ${
          scrolled
            ? 'glass-panel border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.65)]'
            : 'border border-white/5 bg-black/25 backdrop-blur-md'
        }`}
      >
        <a href="#hero" className="group flex items-center gap-2.5 pl-1">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.5)] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white">
            {PROFILE.handle}
            <span className="text-cyan-400">.dev</span>
          </span>
        </a>

        <div className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-full border border-cyan-400/25 bg-white/10 shadow-[0_0_16px_rgba(56,189,248,0.2)]"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white sm:hidden"
            aria-label="搜索"
          >
            <Search className="h-3.5 w-3.5 text-cyan-400" />
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white sm:flex"
            title="打开命令面板 (Ctrl+K)"
          >
            <Command className="h-3.5 w-3.5 text-cyan-400" />
            <span>搜索</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onTogglePureSpace}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs transition sm:px-3 ${
              pureSpace
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40 hover:bg-white/10 hover:text-white'
            }`}
            title={pureSpace ? '恢复博客内容' : '隐藏文字，全屏欣赏宇宙背景动画'}
          >
            {pureSpace ? (
              <>
                <Eye className="h-3.5 w-3.5 text-cyan-300" />
                <span className="hidden sm:inline">恢复页面</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">纯净星空</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMotion}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-indigo-400/40 hover:bg-white/10 hover:text-white sm:px-3"
            title={reducedMotion ? '恢复宇宙动效' : '切换为节能静态模式'}
          >
            {reducedMotion ? (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">开启动效</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden sm:inline">星海运行中</span>
              </>
            )}
          </button>

          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:border-white/30 hover:bg-white/15 hover:text-white sm:flex"
            aria-label="GitHub"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white md:hidden"
            aria-label="展开导航菜单"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="glass-panel mt-2 flex w-full max-w-5xl flex-col gap-1 rounded-2xl p-2.5 md:hidden"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    setActiveId(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border border-cyan-400/25 bg-cyan-500/15 text-cyan-200'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Github className="h-4 w-4" />
              <span>GitHub 主页</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
