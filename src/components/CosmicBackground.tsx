import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CosmicBackgroundProps {
  reducedMotion: boolean;
}

interface QualityPreset {
  particleCount: number;
  starCount: number;
  meteorCount: number;
  maxDpr: number;
  antialias: boolean;
  iconCanvasSize: number;
}

const QUALITY_PRESETS: Record<'high' | 'medium' | 'low', QualityPreset> = {
  high: {
    particleCount: 4800,
    starCount: 2400,
    meteorCount: 3,
    maxDpr: 2,
    antialias: true,
    iconCanvasSize: 512,
  },
  medium: {
    particleCount: 3000,
    starCount: 1400,
    meteorCount: 2,
    maxDpr: 1.5,
    antialias: false,
    iconCanvasSize: 384,
  },
  low: {
    particleCount: 1600,
    starCount: 800,
    meteorCount: 1,
    maxDpr: 1.25,
    antialias: false,
    iconCanvasSize: 256,
  },
};

function detectQualityTier(): 'high' | 'medium' | 'low' {
  if (typeof window === 'undefined') return 'medium';
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile || cores <= 2) return 'low';
  if (cores <= 4) return 'medium';
  return 'high';
}

// Procedural Milky Way Galactic Band Shaders
const MILKY_WAY_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MILKY_WAY_FRAGMENT = `
  varying vec2 vUv;
  uniform float uTime;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float y = (uv.y - 0.5) * 2.0;
    float x = (uv.x - 0.5) * 2.0;

    // Slight galactic tilt & band falloff (moody, rich Milky Way like reference)
    float bandOffset = sin(x * 1.35) * 0.035;
    float dy = abs(y - bandOffset);
    float band = exp(-dy * dy * 34.0);
    float coreGlow = exp(-(x * x * 2.1 + dy * dy * 48.0));

    float n1 = fbm(vec2(uv.x * 4.8 + uTime * 0.0015, uv.y * 8.0));
    float n2 = fbm(vec2(uv.x * 10.5 - 1.7, uv.y * 15.0 + 3.1));
    float dustLane = smoothstep(0.28, 0.72, n2) * exp(-dy * dy * 95.0);

    vec3 spaceBlack = vec3(0.008, 0.010, 0.022);
    vec3 outerNebula = vec3(0.11, 0.13, 0.18);
    vec3 warmCore = vec3(0.42, 0.31, 0.21);
    vec3 brightCenter = vec3(0.68, 0.56, 0.42);

    vec3 col = spaceBlack;
    col += outerNebula * band * (0.28 + 0.72 * n1);
    col += warmCore * coreGlow * (0.32 + 0.68 * n1);
    col += brightCenter * pow(coreGlow, 2.4) * n1 * 0.45;

    // Dark cosmic dust rift through the center of the Milky Way
    col *= (1.0 - dustLane * 0.82);

    // Subtle atmospheric aurora & quantum nebula veil
    float auroraWave = sin(uv.x * 6.5 + uTime * 0.14 + n1 * 2.4) * 0.12;
    float auroraMask = exp(-pow((y - 0.24 - auroraWave) * 3.4, 2.0));
    float auroraCurtain = fbm(vec2(uv.x * 3.5 - uTime * 0.035, uv.y * 5.0 + uTime * 0.02));
    vec3 auroraCyan = vec3(0.06, 0.42, 0.56);
    vec3 auroraViolet = vec3(0.24, 0.16, 0.52);
    vec3 auroraCol = mix(auroraCyan, auroraViolet, smoothstep(0.35, 0.72, uv.x + auroraCurtain * 0.25));
    col += auroraCol * auroraMask * smoothstep(0.32, 0.78, auroraCurtain) * 0.34;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Particle Vertex & Fragment Shaders
const PARTICLE_VERTEX = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;

  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (135.0 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = exp(-d * 9.5);
    float glow = exp(-d * 4.0) * 0.22;
    float alpha = clamp(core + glow, 0.0, 1.0) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

type LogoDrawer = (ctx: CanvasRenderingContext2D, s: number) => void;

const LOGO_DRAWERS: LogoDrawer[] = [
  // 1. Meta Infinity Loop (∞)
  (ctx, s) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const cx = s * 0.5;
    const cy = s * 0.5;
    const rx = s * 0.34;
    const ry = s * 0.22;
    for (let i = 0; i <= 180; i++) {
      const t = (i / 180) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = cx + (rx * Math.cos(t)) / denom * 1.15;
      const y = cy + (ry * Math.sin(t) * Math.cos(t)) / denom * 1.9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  },
  // 2. Anthropic / Claude Slanted Bars (A \)
  (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(s * 0.5, s * 0.5);
    // Left A-shape
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, s * 0.26);
    ctx.lineTo(-s * 0.14, -s * 0.26);
    ctx.lineTo(-s * 0.02, -s * 0.26);
    ctx.lineTo(s * 0.18, s * 0.26);
    ctx.lineTo(s * 0.06, s * 0.26);
    ctx.lineTo(-s * 0.08, -s * 0.10);
    ctx.lineTo(-s * 0.22, s * 0.26);
    ctx.closePath();
    ctx.fill();

    // Right parallel slash
    ctx.beginPath();
    ctx.moveTo(s * 0.08, -s * 0.26);
    ctx.lineTo(s * 0.20, -s * 0.26);
    ctx.lineTo(s * 0.40, s * 0.26);
    ctx.lineTo(s * 0.28, s * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  // 3. Perplexity Geometric Prism
  (ctx, s) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.045;
    ctx.lineJoin = 'round';
    const cx = s * 0.5;
    const cy = s * 0.5;
    const r = s * 0.33;

    // Vertical spine
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Inner box
    ctx.strokeRect(cx - r * 0.68, cy - r * 0.42, r * 1.36, r * 0.84);

    // Top & bottom V-wings
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.68, cy - r * 0.42);
    ctx.lineTo(cx - r * 0.52, cy - r * 0.92);
    ctx.lineTo(cx, cy - r * 0.42);
    ctx.lineTo(cx + r * 0.52, cy - r * 0.92);
    ctx.lineTo(cx + r * 0.68, cy - r * 0.42);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - r * 0.68, cy + r * 0.42);
    ctx.lineTo(cx, cy + r * 0.92);
    ctx.lineTo(cx + r * 0.68, cy + r * 0.42);
    ctx.stroke();
  },
  // 4. OpenAI Hexagonal Blossom
  (ctx, s) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.065;
    const cx = s * 0.5;
    const cy = s * 0.5;
    const offset = s * 0.14;
    const rad = s * 0.19;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(angle) * offset;
      const y = cy + Math.sin(angle) * offset;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  // 5. Gemini 4-Point Sparkle Star
  (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    const cx = s * 0.5;
    const cy = s * 0.5;
    const outer = s * 0.38;
    const inner = s * 0.11;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  },
  // 6. GitHub / Code Brackets (< />)
  (ctx, s) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.085;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cx = s * 0.5;
    const cy = s * 0.5;
    // Left <
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.14, cy - s * 0.22);
    ctx.lineTo(cx - s * 0.34, cy);
    ctx.lineTo(cx - s * 0.14, cy + s * 0.22);
    ctx.stroke();
    // Right >
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.14, cy - s * 0.22);
    ctx.lineTo(cx + s * 0.34, cy);
    ctx.lineTo(cx + s * 0.14, cy + s * 0.22);
    ctx.stroke();
    // Slash /
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.06, cy - s * 0.26);
    ctx.lineTo(cx - s * 0.06, cy + s * 0.26);
    ctx.stroke();
  },
];

function sampleLogoPoints(
  drawer: LogoDrawer,
  canvasSize: number,
  count: number,
  worldScale = 24
): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext('2d');
  const out = new Float32Array(count * 3);

  if (!ctx) return out;

  ctx.clearRect(0, 0, canvasSize, canvasSize);
  drawer(ctx, canvasSize);

  const imgData = ctx.getImageData(0, 0, canvasSize, canvasSize).data;
  const filledCoords: number[] = [];

  for (let y = 0; y < canvasSize; y += 2) {
    for (let x = 0; x < canvasSize; x += 2) {
      const alpha = imgData[(y * canvasSize + x) * 4 + 3];
      if (alpha > 90) {
        filledCoords.push(x, y);
      }
    }
  }

  const numPixels = filledCoords.length / 2;
  if (numPixels === 0) return out;

  for (let i = 0; i < count; i++) {
    const pick = Math.floor(Math.random() * numPixels);
    const px = filledCoords[pick * 2];
    const py = filledCoords[pick * 2 + 1];

    out[i * 3] = ((px / canvasSize) - 0.5) * worldScale + (Math.random() - 0.5) * 0.18;
    out[i * 3 + 1] = (0.5 - (py / canvasSize)) * worldScale + (Math.random() - 0.5) * 0.18;
    out[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
  }

  return out;
}

export function CosmicBackground({ reducedMotion }: CosmicBackgroundProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const quality = QUALITY_PRESETS[detectQualityTier()];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: quality.antialias,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setClearColor('#020308', 1);
    const dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    const canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const initialAspect =
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    const getResponsiveCameraZ = (aspect: number) =>
      aspect < 1 ? Math.min(72, 38 / Math.max(0.5, aspect)) : 38;

    const camera = new THREE.PerspectiveCamera(52, initialAspect, 0.1, 300);
    let baseCameraZ = getResponsiveCameraZ(initialAspect);
    camera.position.set(0, 0, baseCameraZ);

    // 1. Milky Way Backdrop Plane
    const milkyGeo = new THREE.PlaneGeometry(160, 90);
    const milkyMat = new THREE.ShaderMaterial({
      vertexShader: MILKY_WAY_VERTEX,
      fragmentShader: MILKY_WAY_FRAGMENT,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
    });
    const milkyPlane = new THREE.Mesh(milkyGeo, milkyMat);
    milkyPlane.position.set(0, 0, -45);
    scene.add(milkyPlane);

    // 2. Deep Space Background Twinkling Stars
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(quality.starCount * 3);
    const starCol = new Float32Array(quality.starCount * 3);
    const starSize = new Float32Array(quality.starCount);
    const starAlpha = new Float32Array(quality.starCount);

    for (let i = 0; i < quality.starCount; i++) {
      // Concentrate 45% of pinpoint stars along the Milky Way band, 55% across deep space
      const inBand = i < quality.starCount * 0.45;
      starPos[i * 3] = (Math.random() - 0.5) * 120;
      starPos[i * 3 + 1] = inBand
        ? (Math.random() + Math.random() - 1) * 10
        : (Math.random() - 0.5) * 70;
      starPos[i * 3 + 2] = -38 + Math.random() * 26;

      const tint = Math.random();
      const c =
        tint > 0.85
          ? new THREE.Color('#bae6fd')
          : tint > 0.7
            ? new THREE.Color('#fde68a')
            : new THREE.Color('#f8fafc');
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;

      starSize[i] = inBand ? 0.22 + Math.random() * 0.48 : 0.28 + Math.random() * 0.72;
      starAlpha[i] = 0.25 + Math.random() * 0.6;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aAlpha', new THREE.BufferAttribute(starAlpha, 1));

    const starMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPixelRatio: { value: dpr } },
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // 3. Pre-sample all Company Logo Point Clouds
    const logoClouds = LOGO_DRAWERS.map((drawer) =>
      sampleLogoPoints(drawer, quality.iconCanvasSize, quality.particleCount, 24)
    );

    // 4. Main Morphing Particle System (Sphere -> Tail -> Explosion -> Logo)
    const count = quality.particleCount;
    const pGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);

    // Per-particle sphere offsets & explosion directions
    const sphereOffsets = new Float32Array(count * 3);
    const explodeDirs = new Float32Array(count * 3);
    const tailFactor = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Fibonacci-like 3D sphere distribution
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 1.65 * Math.cbrt(Math.random());

      const sx = r * Math.sin(phi) * Math.cos(theta);
      const sy = r * Math.sin(phi) * Math.sin(theta);
      const sz = r * Math.cos(phi);

      sphereOffsets[i * 3] = sx;
      sphereOffsets[i * 3 + 1] = sy;
      sphereOffsets[i * 3 + 2] = sz;

      // Explosion outward vector
      const er = 10 + Math.random() * 14;
      explodeDirs[i * 3] = Math.sin(phi) * Math.cos(theta) * er * 1.4;
      explodeDirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * er * 0.95;
      explodeDirs[i * 3 + 2] = Math.cos(phi) * er * 0.6;

      // 28% of particles form the trailing comet tail during travel
      tailFactor[i] = i % 10 < 3 ? 0.25 + Math.random() * 0.85 : 0;

      positions[i * 3] = sx - 16;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;

      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.96;
      colors[i * 3 + 2] = 0.88;

      sizes[i] = 0.36 + Math.random() * 0.55;
      alphas[i] = 0.55;
    }

    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const pMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPixelRatio: { value: dpr } },
    });

    const morphPoints = new THREE.Points(pGeo, pMat);
    scene.add(morphPoints);

    // 5. Shooting Stars / Meteors System (adaptive to viewport aspect)
    const meteorCount = quality.meteorCount;
    const meteorGeo = new THREE.BufferGeometry();
    const meteorPositions = new Float32Array(meteorCount * 2 * 3);
    const meteorColors = new Float32Array(meteorCount * 2 * 3);
    meteorGeo.setAttribute('position', new THREE.BufferAttribute(meteorPositions, 3));
    meteorGeo.setAttribute('color', new THREE.BufferAttribute(meteorColors, 3));

    const meteorMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const meteorLines = new THREE.LineSegments(meteorGeo, meteorMat);
    scene.add(meteorLines);

    interface MeteorState {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      cooldown: number;
      length: number;
    }

    const meteors: MeteorState[] = Array.from({ length: meteorCount }, (_, idx) => ({
      x: 0,
      y: 0,
      z: -16,
      vx: -18,
      vy: -10,
      life: 0,
      maxLife: 1.1,
      cooldown: 1.2 + idx * 2.4 + Math.random() * 2.0,
      length: 0.22,
    }));

    const spawnMeteor = (m: MeteorState, aspect: number) => {
      const halfH = Math.tan(THREE.MathUtils.degToRad(52 * 0.5)) * (baseCameraZ + 16);
      const halfW = halfH * Math.max(0.55, aspect);
      const fromLeft = Math.random() > 0.6;
      m.x = fromLeft ? -halfW * (0.2 + Math.random() * 0.7) : halfW * (0.1 + Math.random() * 0.9);
      m.y = halfH * (0.35 + Math.random() * 0.55);
      m.z = -18 + Math.random() * 6;
      const speed = 22 + Math.random() * 14;
      const angle = fromLeft ? -0.45 - Math.random() * 0.35 : -Math.PI + 0.45 + Math.random() * 0.35;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.life = 0;
      m.maxLife = 0.75 + Math.random() * 0.55;
      m.length = 0.16 + Math.random() * 0.14;
      m.cooldown = 0;
    };

    // Cycle State Machine matching c2.mp4
    // travel (5.0s) -> explode (0.9s) -> morph (3.4s) -> gather (1.1s)
    const TRAVEL_DUR = 5.0;
    const EXPLODE_DUR = 0.9;
    const MORPH_DUR = 3.4;
    const GATHER_DUR = 1.1;
    const CYCLE_DUR = TRAVEL_DUR + EXPLODE_DUR + MORPH_DUR + GATHER_DUR;

    let logoIndex = 0;
    let cycleTime = 0;
    let sphereStartX = -15;
    let sphereTargetX = 11;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      baseCameraZ = getResponsiveCameraZ(aspect);
      camera.aspect = aspect;
      camera.position.z = baseCameraZ;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const delta = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (!reducedMotionRef.current) {
        elapsed += delta;
        cycleTime += delta;
        milkyMat.uniforms.uTime.value = elapsed;

        if (cycleTime >= CYCLE_DUR) {
          cycleTime -= CYCLE_DUR;
          logoIndex = (logoIndex + 1) % logoClouds.length;
          sphereStartX = sphereTargetX;
          sphereTargetX = sphereStartX > 0 ? -12 - Math.random() * 4 : 10 + Math.random() * 5;
        }

        const currentLogo = logoClouds[logoIndex];

        // Smooth camera parallax
        pointer.x += (pointer.tx - pointer.x) * 0.04;
        pointer.y += (pointer.ty - pointer.y) * 0.04;
        camera.position.x = pointer.x * 1.8;
        camera.position.y = pointer.y * 1.1;
        camera.lookAt(0, 0, 0);

        const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
        const colAttr = pGeo.attributes.aColor as THREE.BufferAttribute;
        const alphaAttr = pGeo.attributes.aAlpha as THREE.BufferAttribute;

        const dir = Math.sign(sphereTargetX - sphereStartX) || 1;
        const cosR = Math.cos(elapsed * 1.4);
        const sinR = Math.sin(elapsed * 1.4);

        if (cycleTime < TRAVEL_DUR) {
          // Phase 1: Glowing Sphere glides across Milky Way with particle tail
          const t = cycleTime / TRAVEL_DUR;
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const cx = sphereStartX + (sphereTargetX - sphereStartX) * eased;
          const cy = Math.sin(t * Math.PI * 2) * 0.6;

          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const ox = sphereOffsets[i3];
            const oy = sphereOffsets[i3 + 1];
            const oz = sphereOffsets[i3 + 2];

            // Rotate sphere
            const rx = ox * cosR - oz * sinR;
            const rz = ox * sinR + oz * cosR;

            const tail = tailFactor[i];
            if (tail > 0) {
              const lag = tail * (5.5 + Math.sin(elapsed * 3 + i) * 1.2);
              positions[i3] = cx + rx - dir * lag;
              positions[i3 + 1] = cy + oy + Math.sin(i + elapsed * 2) * 0.35 * tail;
              positions[i3 + 2] = rz;

              // Warm golden-amber tail
              colors[i3] = 0.88;
              colors[i3 + 1] = 0.66 - tail * 0.25;
              colors[i3 + 2] = 0.30;
              alphas[i] = Math.max(0.05, 0.42 * (1 - tail * 0.78));
            } else {
              positions[i3] = cx + rx;
              positions[i3 + 1] = cy + oy;
              positions[i3 + 2] = rz;

              colors[i3] = 0.96;
              colors[i3 + 1] = 0.95;
              colors[i3 + 2] = 0.92;
              alphas[i] = 0.38;
            }
          }
        } else if (cycleTime < TRAVEL_DUR + EXPLODE_DUR) {
          // Phase 2: Radial Golden Explosion
          const t = (cycleTime - TRAVEL_DUR) / EXPLODE_DUR;
          const burst = 1 - Math.pow(1 - t, 3);
          const cx = sphereTargetX;

          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const targetX = cx * 0.35 + explodeDirs[i3] * burst;
            const targetY = explodeDirs[i3 + 1] * burst;
            const targetZ = explodeDirs[i3 + 2] * burst;

            positions[i3] += (targetX - positions[i3]) * 0.16;
            positions[i3 + 1] += (targetY - positions[i3 + 1]) * 0.16;
            positions[i3 + 2] += (targetZ - positions[i3 + 2]) * 0.16;

            // Golden explosion flash
            colors[i3] = 0.98;
            colors[i3 + 1] = 0.78;
            colors[i3 + 2] = 0.38;
            alphas[i] = 0.55 + 0.35 * (1 - t);
          }
        } else if (cycleTime < TRAVEL_DUR + EXPLODE_DUR + MORPH_DUR) {
          // Phase 3: Converge & Hold Company Logo Silhouette
          const t = (cycleTime - TRAVEL_DUR - EXPLODE_DUR) / MORPH_DUR;
          const lerpSpeed = t < 0.35 ? 0.12 : 0.08;

          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const lx = currentLogo[i3] + Math.sin(elapsed * 1.6 + i * 0.05) * 0.04;
            const ly = currentLogo[i3 + 1] + Math.cos(elapsed * 1.4 + i * 0.05) * 0.04;
            const lz = currentLogo[i3 + 2];

            positions[i3] += (lx - positions[i3]) * lerpSpeed;
            positions[i3 + 1] += (ly - positions[i3 + 1]) * lerpSpeed;
            positions[i3 + 2] += (lz - positions[i3 + 2]) * lerpSpeed;

            // Crisp silver-white logo particles
            colors[i3] += (0.88 - colors[i3]) * 0.1;
            colors[i3 + 1] += (0.90 - colors[i3 + 1]) * 0.1;
            colors[i3 + 2] += (0.95 - colors[i3 + 2]) * 0.1;
            alphas[i] += (0.58 - alphas[i]) * 0.1;
          }
        } else {
          // Phase 4: Implode back into Sphere
          const cx = sphereTargetX;
          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const rx = sphereOffsets[i3] * cosR - sphereOffsets[i3 + 2] * sinR;
            const rz = sphereOffsets[i3] * sinR + sphereOffsets[i3 + 2] * cosR;

            positions[i3] += (cx + rx - positions[i3]) * 0.11;
            positions[i3 + 1] += (sphereOffsets[i3 + 1] - positions[i3 + 1]) * 0.11;
            positions[i3 + 2] += (rz - positions[i3 + 2]) * 0.11;

            colors[i3] += (1.0 - colors[i3]) * 0.12;
            colors[i3 + 1] += (0.95 - colors[i3 + 1]) * 0.12;
            colors[i3 + 2] += (0.85 - colors[i3 + 2]) * 0.12;
            alphas[i] += (0.9 - alphas[i]) * 0.12;
          }
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;

        // Update Shooting Stars / Meteors
        const mPosAttr = meteorGeo.attributes.position as THREE.BufferAttribute;
        const mColAttr = meteorGeo.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < meteorCount; i++) {
          const m = meteors[i];
          const base = i * 6;
          if (m.cooldown > 0) {
            m.cooldown -= delta;
            for (let k = 0; k < 6; k++) {
              meteorPositions[base + k] = 0;
              meteorColors[base + k] = 0;
            }
            if (m.cooldown <= 0) {
              spawnMeteor(m, camera.aspect);
            }
            continue;
          }

          m.life += delta;
          if (m.life >= m.maxLife) {
            m.cooldown = 2.2 + Math.random() * 4.5;
            for (let k = 0; k < 6; k++) {
              meteorPositions[base + k] = 0;
              meteorColors[base + k] = 0;
            }
            continue;
          }

          m.x += m.vx * delta;
          m.y += m.vy * delta;
          const progress = m.life / m.maxLife;
          const fade = Math.sin(progress * Math.PI);

          // Head
          meteorPositions[base] = m.x;
          meteorPositions[base + 1] = m.y;
          meteorPositions[base + 2] = m.z;
          // Tail
          meteorPositions[base + 3] = m.x - m.vx * m.length;
          meteorPositions[base + 4] = m.y - m.vy * m.length;
          meteorPositions[base + 5] = m.z;

          // Bright cyan-white head -> dim indigo tail
          meteorColors[base] = 0.78 * fade;
          meteorColors[base + 1] = 0.95 * fade;
          meteorColors[base + 2] = 1.0 * fade;
          meteorColors[base + 3] = 0.08 * fade;
          meteorColors[base + 4] = 0.15 * fade;
          meteorColors[base + 5] = 0.35 * fade;
        }
        mPosAttr.needsUpdate = true;
        mColAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      milkyGeo.dispose();
      milkyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      meteorGeo.dispose();
      meteorMat.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#020308] pointer-events-none" aria-hidden="true">
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  );
}
