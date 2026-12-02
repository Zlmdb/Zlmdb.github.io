import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '../data/blogData';

interface BlogSectionProps {
  onSelectPost: (post: BlogPost) => void;
}

const CATEGORIES = ['全部', 'WebGL & 3D', '创意编程', 'AI 工程', '前端架构'] as const;

export function BlogSection({ onSelectPost }: BlogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('全部');

  const filteredPosts =
    selectedCategory === '全部'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === selectedCategory);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="blog" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-xs tracking-widest text-cyan-400 uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            Featured Articles
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            探索前沿技术与<span className="text-cyan-400">工程思考</span>
          </h2>
        </div>

        {/* Animated Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1.5 backdrop-blur-md">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="blog-category-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 border border-cyan-400/30"
                  />
                )}
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <motion.div layout className="grid gap-6 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {filteredPosts.map((post) => (
            <motion.article
              key={post.id}
              layout
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35 }}
              onMouseMove={handleMouseMove}
              onClick={() => onSelectPost(post)}
              className="spotlight-card glass-panel group cursor-pointer rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/35"
            >
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-br ${post.gradient} opacity-40 blur-2xl transition-opacity duration-300 group-hover:opacity-75`}
              />

              <div className="relative z-10 flex h-full flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] text-cyan-300">
                      {post.category}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {post.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {post.readTime}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-display text-xl font-bold leading-snug text-white transition-colors group-hover:text-cyan-300">
                    {post.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-300/85">{post.excerpt}</p>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 transition-transform duration-300 group-hover:translate-x-1">
                    阅读全文
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
