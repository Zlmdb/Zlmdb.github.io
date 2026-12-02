import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Search, Sparkles, Terminal } from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '../data/blogData';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectPost: (post: BlogPost) => void;
  onToggleMotion: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectPost,
  onToggleMotion,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredPosts = BLOG_POSTS.filter(
    (p) =>
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  const jumpTo = (id: string) => {
    onClose();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-xl overflow-hidden rounded-2xl border border-white/15"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-cyan-400" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索文章或执行快捷导航..."
                className="w-full bg-transparent text-base text-white placeholder-slate-500 focus:outline-none sm:text-sm"
              />
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              <div className="px-3 py-1.5 font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                快捷操作
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleMotion();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span>切换宇宙星空背景动效</span>
              </button>
              <button
                type="button"
                onClick={() => jumpTo('about')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/10"
              >
                <Terminal className="h-4 w-4 text-indigo-400" />
                <span>跳转到极客终端</span>
              </button>

              <div className="mt-2 px-3 py-1.5 font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                文章 ({filteredPosts.length})
              </div>
              {filteredPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => {
                    onSelectPost(post);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-white/10"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <BookOpen className="h-4 w-4 shrink-0 text-purple-400" />
                    <span className="truncate">{post.title}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    {post.category}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
