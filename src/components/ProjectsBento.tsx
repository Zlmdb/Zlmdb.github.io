import { motion } from 'framer-motion';
import { ExternalLink, FolderGit2, Star } from 'lucide-react';
import { PROJECTS } from '../data/blogData';

export function ProjectsBento() {
  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="projects" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-10">
        <span className="inline-flex items-center gap-2 font-mono text-xs tracking-widest text-purple-400 uppercase">
          <FolderGit2 className="h-3.5 w-3.5" />
          Open Source &amp; Experiments
        </span>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Bento 开源<span className="text-purple-400">作品矩阵</span>
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {PROJECTS.map((project, idx) => (
          <motion.a
            key={project.id}
            href={project.url}
            target="_blank"
            rel="noreferrer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, delay: idx * 0.08 }}
            onMouseMove={handleMouseMove}
            className={`spotlight-card glass-panel group relative flex flex-col justify-between rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-purple-400/35 ${
              project.span === 'wide' ? 'md:col-span-2' : 'md:col-span-1'
            }`}
          >
            <div
              className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br ${project.accent} opacity-40 blur-3xl transition-opacity duration-300 group-hover:opacity-85`}
            />

            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  {project.status}
                </span>
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Star className="h-3.5 w-3.5 text-amber-300" />
                    {project.stars}
                  </span>
                  <ExternalLink className="h-4 w-4 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </div>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-white transition-colors group-hover:text-purple-300">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300/85">
                  {project.description}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-1 font-mono text-[11px] text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.a>
        ))}
      </div>
    </section>
  );
}
