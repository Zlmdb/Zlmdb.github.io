import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, Clock, Copy, X } from 'lucide-react';
import { BlogPost } from '../data/blogData';

interface ArticleModalProps {
  post: BlogPost | null;
  onClose: () => void;
}

export function ArticleModal({ post, onClose }: ArticleModalProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!post) return;
    setProgress(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [post, onClose]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? (el.scrollTop / max) * 100 : 100);
  };

  const handleCopy = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AnimatePresence>
      {post && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15"
          >
            {/* Reading Progress Bar */}
            <div className="h-1 w-full bg-white/5">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-300">
                {post.category}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                aria-label="关闭阅读器"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={scrollRef} onScroll={handleScroll} className="overflow-y-auto p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center gap-4 font-mono text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                  {post.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  {post.readTime}
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                {post.title}
              </h2>

              <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-slate-300">
                {post.excerpt}
              </p>

              <div className="mt-8 space-y-7">
                {post.content.map((block, idx) => (
                  <div key={idx} className="space-y-4">
                    {block.heading && (
                      <h3 className="font-display text-xl font-semibold text-cyan-200">
                        {block.heading}
                      </h3>
                    )}
                    {block.paragraphs.map((p, pIdx) => (
                      <p key={pIdx} className="text-base leading-relaxed text-slate-300">
                        {p}
                      </p>
                    ))}
                    {block.code && (
                      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#050814]">
                        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-xs text-slate-400">
                          <span>{block.code.lang}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(block.code!.snippet, idx)}
                            className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-cyan-300"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="text-emerald-400">已复制</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>复制代码</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-cyan-100">
                          <code>{block.code.snippet}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
