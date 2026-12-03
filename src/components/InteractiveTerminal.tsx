import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal as TerminalIcon, Compass } from 'lucide-react';
import { BLOG_POSTS, PROFILE, TIMELINE } from '../data/blogData';

interface HistoryEntry {
  cmd: string;
  output: string[];
}

const INITIAL_HISTORY: HistoryEntry[] = [
  {
    cmd: 'whoami',
    output: [
      `User: ${PROFILE.name} (${PROFILE.title})`,
      `GitHub: ${PROFILE.githubUrl}`,
      '输入 "help" 查看所有可用指令。',
    ],
  },
];

export function InteractiveTerminal() {
  const [history, setHistory] = useState<HistoryEntry[]>(INITIAL_HISTORY);
  const [input, setInput] = useState('');
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const runCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;

    if (cmd === 'clear') {
      setHistory([]);
      return;
    }

    let output: string[] = [];
    switch (cmd) {
      case 'help':
        output = [
          '可用命令列表:',
          '  whoami    - 查看博主简介',
          '  skills    - 查看核心技术栈',
          '  posts     - 列出最新博客文章',
          '  contact   - 获取联系方式',
          '  orbit     - 天体轨道遥测图',
          '  quantum   - 量子态随机坍缩观测',
          '  supernova - 触发超新星脉冲记录',
          '  matrix    - 解锁隐藏宇宙彩蛋',
          '  clear     - 清空终端记录',
        ];
        break;
      case 'whoami':
        output = [`${PROFILE.name} — ${PROFILE.bio}`];
        break;
      case 'skills':
        output = [
          'Frontend : React, TypeScript, Tailwind CSS, Framer Motion',
          'Graphics : Three.js, WebGL2, GLSL Shaders, Canvas 2D',
          'Backend  : Node.js, Python, AI Agents, GitHub Actions',
        ];
        break;
      case 'posts':
        output = BLOG_POSTS.map((p, i) => `  [${i + 1}] ${p.title} (${p.date})`);
        break;
      case 'contact':
        output = [`Email: ${PROFILE.email}`, `GitHub: ${PROFILE.githubUrl}`];
        break;
      case 'matrix':
        output = [
          '01011010 01101100 01101101 01100100 01100010',
          '✨ Wake up, Neo... The Cosmic Starfield has you.',
        ];
        break;
      case 'orbit':
        output = [
          '      .  *    .   ✦',
          '   .   (  ☀️  )   .   Keplerian Telemetry',
          '      `  *  \'   e = 0.0167 | v = 29.78 km/s',
          '  🚀 Voyager-Z1: Stable Heliocentric Orbit',
        ];
        break;
      case 'quantum': {
        const collapsed = Math.random() > 0.5 ? '|0⟩ (Spin ↑)' : '|1⟩ (Spin ↓)';
        output = [
          'Initializing superposition: |ψ⟩ = (|0⟩ + |1⟩) / √2',
          `Observer measurement complete -> Collapsed to ${collapsed}`,
        ];
        break;
      }
      case 'supernova':
        output = [
          '        \\   |   /',
          '      --  💥  --   Type Ia Supernova Detected!',
          '        /   |   \\',
          'Shockwave expanding at 12,400 km/s · Luminosity: 5×10⁹ L☉',
        ];
        break;
      default:
        output = [`未找到命令 "${cmd}"，请输入 "help" 查看帮助。`];
    }

    setHistory((prev) => [...prev, { cmd: rawCmd, output }]);
    setTimeout(() => {
      if (bodyRef.current) {
        bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
      }
    }, 20);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput('');
  };

  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid gap-8 sm:gap-10 lg:grid-cols-12">
        {/* Left: Timeline */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-xs tracking-widest text-indigo-400 uppercase">
              <Compass className="h-3.5 w-3.5" />
              Journey &amp; Milestones
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              星际航行<span className="text-indigo-400">时间线</span>
            </h2>
          </div>

          <div className="relative space-y-6 border-l border-white/15 pl-6">
            {TIMELINE.map((item, idx) => (
              <motion.div
                key={item.year}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className="relative"
              >
                <span className="absolute -left-[31px] top-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-indigo-400 shadow-[0_0_12px_#818cf8]">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400/60 opacity-75" />
                </span>
                <span className="font-mono text-xs font-semibold text-cyan-300">{item.year}</span>
                <h3 className="mt-1 font-display text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right: Interactive Terminal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5 }}
          className="glass-panel flex flex-col overflow-hidden rounded-3xl border border-white/15 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-400/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <TerminalIcon className="h-3.5 w-3.5 text-cyan-400" />
              <span className="truncate">zlmdb@cosmic-shell:~</span>
            </div>
            <div className="flex gap-1.5">
              {['help', 'orbit', 'quantum', 'matrix'].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => runCommand(quick)}
                  className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  {quick}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={bodyRef}
            className="h-64 overflow-y-auto bg-black/50 p-4 font-mono text-xs leading-relaxed text-slate-200 sm:h-72 sm:p-5"
          >
            {history.map((entry, idx) => (
              <div key={idx} className="mb-3 space-y-1">
                <div className="flex items-center gap-2 text-cyan-300">
                  <span className="text-emerald-400">➜</span>
                  <span>~</span>
                  <span className="text-white">{entry.cmd}</span>
                </div>
                {entry.output.map((line, lIdx) => (
                  <p key={lIdx} className="pl-5 text-slate-300/90 whitespace-pre-wrap break-words">
                    {line}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-black/65 px-4 py-3 font-mono text-base sm:px-5 sm:text-xs"
          >
            <span className="text-emerald-400">➜</span>
            <span className="text-cyan-300">~</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入命令 (help, skills, matrix)..."
              className="w-full bg-transparent text-base text-white placeholder-slate-500 focus:outline-none sm:text-xs"
            />
          </form>
        </motion.div>
      </div>
    </section>
  );
}
