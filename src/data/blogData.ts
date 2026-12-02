export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  category: 'WebGL & 3D' | '前端架构' | 'AI 工程' | '创意编程';
  date: string;
  readTime: string;
  tags: string[];
  gradient: string;
  content: {
    heading?: string;
    paragraphs: string[];
    code?: {
      lang: string;
      snippet: string;
    };
  }[];
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  stars: string;
  status: 'Active' | 'Experimental' | 'Open Source';
  span: 'wide' | 'normal';
  accent: string;
  url: string;
}

export const PROFILE = {
  handle: 'Zlmdb',
  name: 'Zlmdb',
  title: 'Creative Frontend & AI Engineer',
  roles: [
    'Creative Frontend Architect',
    'WebGL & Shader Explorer',
    'AI-Native Product Builder',
    'Open Source Enthusiast',
  ],
  bio: '热衷于将 WebGL 图形渲染、丝滑微交互与 AI 工程结合，在数字宇宙中构建兼具美感与性能的 Web 体验。',
  location: 'Earth · Orbiting Cyberspace',
  githubUrl: 'https://github.com/Zlmdb',
  email: 'marvindak@163.com',
};

export const STATS = [
  { label: '技术专栏文章', value: 42, suffix: '+' },
  { label: '开源项目星标', value: 1280, suffix: '+' },
  { label: 'WebGL 着色器实验', value: 36, suffix: '' },
  { label: '年度代码提交', value: 1840, suffix: '+' },
];

export const TECH_STACK_ROW_1 = [
  { name: 'React 19', color: 'text-cyan-300 border-cyan-500/30' },
  { name: 'TypeScript', color: 'text-blue-300 border-blue-500/30' },
  { name: 'Three.js / WebGL', color: 'text-indigo-300 border-indigo-500/30' },
  { name: 'GLSL Shaders', color: 'text-purple-300 border-purple-500/30' },
  { name: 'Tailwind CSS', color: 'text-sky-300 border-sky-500/30' },
  { name: 'Framer Motion', color: 'text-pink-300 border-pink-500/30' },
  { name: 'Next.js', color: 'text-slate-200 border-slate-500/30' },
  { name: 'Vite', color: 'text-amber-300 border-amber-500/30' },
];

export const TECH_STACK_ROW_2 = [
  { name: 'Node.js', color: 'text-emerald-300 border-emerald-500/30' },
  { name: 'Python / FastAPI', color: 'text-teal-300 border-teal-500/30' },
  { name: 'LLM Agents', color: 'text-violet-300 border-violet-500/30' },
  { name: 'WebGPU', color: 'text-cyan-300 border-cyan-500/30' },
  { name: 'Rust / Wasm', color: 'text-orange-300 border-orange-500/30' },
  { name: 'Docker', color: 'text-sky-300 border-sky-500/30' },
  { name: 'GitHub Actions', color: 'text-indigo-300 border-indigo-500/30' },
  { name: 'Canvas 2D', color: 'text-fuchsia-300 border-fuchsia-500/30' },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'webgl-cosmic-starfield',
    title: '用 Three.js 与自定义 GLSL Shader 打造 60fps 宇宙星海背景',
    excerpt:
      '深入解析如何通过自定义顶点/片元着色器、加法混合、流星尾迹采样以及硬件分级策略，实现电影级深空背景动效。',
    category: 'WebGL & 3D',
    date: '2026-11-28',
    readTime: '8 min',
    tags: ['Three.js', 'GLSL', '性能优化'],
    gradient: 'from-cyan-500/20 via-indigo-500/15 to-purple-500/20',
    content: [
      {
        heading: '为什么选择自定义 ShaderMaterial？',
        paragraphs: [
          '在构建数千颗带闪烁与色彩衰减的 3D 星辰时，如果使用传统的 DOM 或独立 Mesh 对象，GPU Draw Call 会迅速飙升。将所有星星合并为单个 THREE.Points 几何体，并把闪烁相位（aPhase）、角速度（aSpeed）作为顶点属性传入 GLSL，可以实现单次 Draw Call 渲染 3000+ 颗星辰。',
        ],
        code: {
          lang: 'glsl',
          snippet: `// 片元着色器：高斯核 + 柔和光晕
float dist = length(gl_PointCoord - vec2(0.5));
if (dist > 0.5) discard;
float core = exp(-dist * 7.5);
float halo = exp(-dist * 3.2) * 0.45;
gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0) * vAlpha);`,
        },
      },
      {
        heading: '流星尾迹与视差相机',
        paragraphs: [
          '彗星尾迹通过多段顶点缓冲（tailSegments）记录历史时间窗口内的轨迹位置，并结合顶点颜色的幂次衰减实现自然拖尾；同时利用线性插值（lerp）平滑追踪鼠标坐标，让整个星海具备真实的 3D 空间纵深感。',
        ],
      },
    ],
  },
  {
    id: 'framer-motion-microinteractions',
    title: '现代 Web 动效设计：从弹簧物理到布局共享动画',
    excerpt:
      '好的动画不是炫技，而是引导注意力的空间语言。本文总结了 layoutId、聚光灯追踪与 3D 透视卡片的工程实践。',
    category: '创意编程',
    date: '2026-11-15',
    readTime: '6 min',
    tags: ['Framer Motion', 'UX', 'CSS'],
    gradient: 'from-purple-500/20 via-pink-500/15 to-rose-500/20',
    content: [
      {
        heading: '物理弹簧 vs 贝塞尔曲线',
        paragraphs: [
          '传统 CSS cubic-bezier 曲线在用户中途打断动画时容易显得生硬，而基于刚度（stiffness）与阻尼（damping）的弹簧模型可以自然继承当前速度，让导航胶囊切换、模态框弹出拥有接近原生系统的手感。',
        ],
        code: {
          lang: 'tsx',
          snippet: `<motion.span
  layoutId="active-nav-pill"
  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
  className="absolute inset-0 rounded-full bg-white/10"
/>`,
        },
      },
    ],
  },
  {
    id: 'ai-agent-streaming-ui',
    title: 'AI Agent 流式交互界面架构：打字机、工具调用与状态同步',
    excerpt:
      '探讨构建高响应 AI 应用前端的核心挑战：Token 流式渲染防抖、Markdown 增量解析以及多智能体状态可视化。',
    category: 'AI 工程',
    date: '2026-10-29',
    readTime: '10 min',
    tags: ['AI UI', 'Streaming', 'React'],
    gradient: 'from-emerald-500/20 via-cyan-500/15 to-sky-500/20',
    content: [
      {
        heading: '流式渲染的帧率控制',
        paragraphs: [
          '高频 SSE Chunk 到达时如果每次都触发全量 React 重渲染，长对话下很容易掉帧。通过 requestAnimationFrame 合并缓冲区的 Token 更新，并配合虚拟列表或分段记忆化（Memoized Blocks），可以稳稳保持 60fps 的流畅滚动体验。',
        ],
      },
    ],
  },
  {
    id: 'vite-github-pages-pipeline',
    title: '零配置部署：Vite + GitHub Actions 自动化发布最佳实践',
    excerpt:
      '告别手动上传 dist 目录，使用官方 actions/deploy-pages 工作流实现每次 push 自动构建与零停机发布。',
    category: '前端架构',
    date: '2026-10-12',
    readTime: '5 min',
    tags: ['Vite', 'CI/CD', 'GitHub Pages'],
    gradient: 'from-amber-500/20 via-orange-500/15 to-red-500/20',
    content: [
      {
        heading: '相对路径 base 与权限配置',
        paragraphs: [
          '在 vite.config.ts 中将 base 设置为 "./"，可以让构建产物同时兼容根域名仓库（username.github.io）与子路径项目仓库，避免资源 404 问题。',
        ],
        code: {
          lang: 'yaml',
          snippet: `permissions:
  contents: read
  pages: write
  id-token: write`,
        },
      },
    ],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'cosmic-starfield-engine',
    title: 'Cosmic Starfield Engine',
    description: '轻量级 Three.js 宇宙星空与彗星尾迹渲染引擎，支持硬件性能自适应与 Shader 热定制。',
    tags: ['Three.js', 'GLSL', 'TypeScript'],
    stars: '486',
    status: 'Open Source',
    span: 'wide',
    accent: 'from-cyan-500/25 to-indigo-500/20',
    url: 'https://github.com/Zlmdb',
  },
  {
    id: 'neural-canvas-ui',
    title: 'Neural Canvas UI',
    description: '面向 AI 工作流的暗夜玻璃拟态组件库，内置磁吸按钮、聚光灯卡片与流式终端。',
    tags: ['React', 'Tailwind', 'Motion'],
    stars: '312',
    status: 'Active',
    span: 'normal',
    accent: 'from-purple-500/25 to-pink-500/20',
    url: 'https://github.com/Zlmdb',
  },
  {
    id: 'shader-playground',
    title: 'ShaderLab Studio',
    description: '浏览器端实时 GLSL 片元着色器实验室，支持音频频谱响应与一键导出。',
    tags: ['WebGL2', 'AudioAPI', 'Vite'],
    stars: '264',
    status: 'Experimental',
    span: 'normal',
    accent: 'from-emerald-500/25 to-cyan-500/20',
    url: 'https://github.com/Zlmdb',
  },
  {
    id: 'prompt-cli-deck',
    title: 'PromptDeck CLI',
    description: '开发者终端效率工具，将常用代码重构与架构审查工作流封装为本地快捷键。',
    tags: ['Node.js', 'CLI', 'AI'],
    stars: '218',
    status: 'Open Source',
    span: 'wide',
    accent: 'from-amber-500/25 to-rose-500/20',
    url: 'https://github.com/Zlmdb',
  },
];

export const TIMELINE = [
  {
    year: '2026',
    title: '深耕 AI-Native 前端与 WebGL 视觉体验',
    desc: '探索 Agent 交互范式、流式渲染引擎与 3D 空间网页设计。',
  },
  {
    year: '2025',
    title: '构建个人开源矩阵与设计系统',
    desc: '开源多款 React 动效组件与构建工具链，累计收获 1000+ GitHub Stars。',
  },
  {
    year: '2024',
    title: '全栈架构与创意编程进阶',
    desc: '深入学习 GLSL 着色器语言、WebAssembly 与高并发前端性能优化。',
  },
];
