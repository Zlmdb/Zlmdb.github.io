import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CosmicBackgroundProps {
  reducedMotion: boolean;
}

interface QualityPreset {
  starCount: number;
  vortexCount: number;
  cometCount: number;
  tailSegments: number;
  maxDpr: number;
  antialias: boolean;
}

const QUALITY_PRESETS: Record<'high' | 'medium' | 'low', QualityPreset> = {
  high: {
    starCount: 2800,
    vortexCount: 1600,
    cometCount: 6,
    tailSegments: 64,
    maxDpr: 2,
    antialias: true,
  },
  medium: {
    starCount: 1600,
    vortexCount: 950,
    cometCount: 4,
    tailSegments: 42,
    maxDpr: 1.5,
    antialias: false,
  },
  low: {
    starCount: 800,
    vortexCount: 450,
    cometCount: 2,
    tailSegments: 24,
    maxDpr: 1.25,
    antialias: false,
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

const STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = uReducedMotion > 0.5
      ? 0.8
      : 0.55 + 0.45 * sin(uTime * aSpeed + aPhase);
    vAlpha = twinkle;

    gl_PointSize = aSize * uPixelRatio * (220.0 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = exp(-dist * 7.5);
    float halo = exp(-dist * 3.2) * 0.45;
    float strength = clamp(core + halo, 0.0, 1.0);

    gl_FragColor = vec4(vColor, strength * vAlpha);
  }
`;

interface Comet {
  line: THREE.Line;
  positions: Float32Array;
  origin: THREE.Vector3;
  velocity: THREE.Vector3;
  age: number;
  lifetime: number;
  delay: number;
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
        alpha: true,
        antialias: quality.antialias,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setClearColor('#03040a', 1);
    const dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#03040a', 0.0085);

    const camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      400
    );
    camera.position.set(0, 0, 48);

    // 1. Deep 3D Starfield
    const palette = [
      new THREE.Color('#f8fafc'), // Starlight white
      new THREE.Color('#38bdf8'), // Sky cyan
      new THREE.Color('#818cf8'), // Electric indigo
      new THREE.Color('#c084fc'), // Nebula violet
      new THREE.Color('#22d3ee'), // Neon cyan
    ];

    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(quality.starCount * 3);
    const starColors = new Float32Array(quality.starCount * 3);
    const starSizes = new Float32Array(quality.starCount);
    const starPhases = new Float32Array(quality.starCount);
    const starSpeeds = new Float32Array(quality.starCount);

    for (let i = 0; i < quality.starCount; i++) {
      const i3 = i * 3;
      const radius = 18 + Math.random() * 140;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i3 + 2] = (Math.random() - 0.5) * 160 - 15;

      const color = palette[Math.floor(Math.random() * palette.length)];
      starColors[i3] = color.r;
      starColors[i3 + 1] = color.g;
      starColors[i3 + 2] = color.b;

      starSizes[i] = 0.9 + Math.random() * 2.8;
      starPhases[i] = Math.random() * Math.PI * 2;
      starSpeeds[i] = 0.8 + Math.random() * 2.4;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(starSpeeds, 1));

    const starMaterial = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uReducedMotion: { value: reducedMotionRef.current ? 1 : 0 },
      },
    });

    const starPoints = new THREE.Points(starGeo, starMaterial);
    scene.add(starPoints);

    // 2. Spiral Cosmic Vortex Particles
    const vortexGeo = new THREE.BufferGeometry();
    const vortexPositions = new Float32Array(quality.vortexCount * 3);
    const vortexColors = new Float32Array(quality.vortexCount * 3);
    const vortexSizes = new Float32Array(quality.vortexCount);
    const vortexPhases = new Float32Array(quality.vortexCount);
    const vortexSpeeds = new Float32Array(quality.vortexCount);

    const arms = 3;
    for (let i = 0; i < quality.vortexCount; i++) {
      const i3 = i * 3;
      const dist = Math.pow(Math.random(), 0.72) * 52 + 4;
      const armAngle = ((i % arms) / arms) * Math.PI * 2;
      const spinAngle = dist * 0.14;
      const scatter = (Math.random() - 0.5) * (2.5 + dist * 0.12);

      vortexPositions[i3] = Math.cos(armAngle + spinAngle) * dist + scatter;
      vortexPositions[i3 + 1] = Math.sin(armAngle + spinAngle) * dist * 0.55 + (Math.random() - 0.5) * 8;
      vortexPositions[i3 + 2] = (Math.random() - 0.5) * 40 - 14;

      const mixFactor = Math.min(1, dist / 52);
      const innerColor = new THREE.Color('#38bdf8');
      const outerColor = new THREE.Color('#a855f7');
      const mixed = innerColor.lerp(outerColor, mixFactor);

      vortexColors[i3] = mixed.r;
      vortexColors[i3 + 1] = mixed.g;
      vortexColors[i3 + 2] = mixed.b;

      vortexSizes[i] = 1.1 + Math.random() * 2.2;
      vortexPhases[i] = Math.random() * Math.PI * 2;
      vortexSpeeds[i] = 1.0 + Math.random() * 1.8;
    }

    vortexGeo.setAttribute('position', new THREE.BufferAttribute(vortexPositions, 3));
    vortexGeo.setAttribute('aColor', new THREE.BufferAttribute(vortexColors, 3));
    vortexGeo.setAttribute('aSize', new THREE.BufferAttribute(vortexSizes, 1));
    vortexGeo.setAttribute('aPhase', new THREE.BufferAttribute(vortexPhases, 1));
    vortexGeo.setAttribute('aSpeed', new THREE.BufferAttribute(vortexSpeeds, 1));

    const vortexMaterial = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uReducedMotion: { value: reducedMotionRef.current ? 1 : 0 },
      },
    });

    const vortexPoints = new THREE.Points(vortexGeo, vortexMaterial);
    vortexPoints.rotation.x = 0.35;
    vortexPoints.rotation.z = -0.2;
    scene.add(vortexPoints);

    // 3. Shooting Stars / Comet Trails
    const comets: Comet[] = [];
    const cometHeadColor = new THREE.Color('#7dd3fc');
    const cometTailColor = new THREE.Color('#6366f1');

    const resetComet = (comet: Comet, initialDelay = 0) => {
      const startX = (Math.random() - 0.2) * 80;
      const startY = 22 + Math.random() * 28;
      const startZ = -10 - Math.random() * 35;

      comet.origin.set(startX, startY, startZ);
      comet.velocity.set(
        -(24 + Math.random() * 22),
        -(16 + Math.random() * 14),
        6 + Math.random() * 8
      );
      comet.age = 0;
      comet.lifetime = 1.3 + Math.random() * 1.1;
      comet.delay = initialDelay;

      for (let s = 0; s < quality.tailSegments; s++) {
        comet.positions[s * 3] = startX;
        comet.positions[s * 3 + 1] = startY;
        comet.positions[s * 3 + 2] = startZ;
      }
      comet.line.geometry.attributes.position.needsUpdate = true;
    };

    for (let i = 0; i < quality.cometCount; i++) {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(quality.tailSegments * 3);
      const colors = new Float32Array(quality.tailSegments * 3);

      for (let s = 0; s < quality.tailSegments; s++) {
        const t = 1 - s / (quality.tailSegments - 1);
        const c = cometTailColor.clone().lerp(cometHeadColor, t);
        const fade = Math.pow(t, 1.8);
        colors[s * 3] = c.r * fade;
        colors[s * 3 + 1] = c.g * fade;
        colors[s * 3 + 2] = c.b * fade;
      }

      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const line = new THREE.Line(geo, mat);
      scene.add(line);

      const comet: Comet = {
        line,
        positions,
        origin: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        age: 0,
        lifetime: 1.8,
        delay: i * 1.1 + Math.random() * 1.5,
      };
      resetComet(comet, comet.delay);
      comets.push(comet);
    }

    // Pointer & Scroll state
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let scrollProgress = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = window.scrollY / maxScroll;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const delta = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const isReduced = reducedMotionRef.current;
      starMaterial.uniforms.uReducedMotion.value = isReduced ? 1 : 0;
      vortexMaterial.uniforms.uReducedMotion.value = isReduced ? 1 : 0;

      if (!isReduced) {
        elapsed += delta;
        starMaterial.uniforms.uTime.value = elapsed;
        vortexMaterial.uniforms.uTime.value = elapsed;

        starPoints.rotation.y = elapsed * 0.015;
        starPoints.rotation.x = elapsed * 0.006;

        vortexPoints.rotation.z = -0.2 + elapsed * 0.045;

        // Smooth camera parallax
        pointer.x += (pointer.targetX - pointer.x) * 0.04;
        pointer.y += (pointer.targetY - pointer.y) * 0.04;

        camera.position.x = pointer.x * 4.2;
        camera.position.y = pointer.y * 2.8 - scrollProgress * 6.5;
        camera.position.z = 48 - scrollProgress * 12;
        camera.lookAt(0, -scrollProgress * 4, -8);

        // Update shooting stars
        for (const comet of comets) {
          if (comet.delay > 0) {
            comet.delay -= delta;
            comet.line.visible = false;
            continue;
          }
          comet.line.visible = true;
          comet.age += delta;
          if (comet.age >= comet.lifetime) {
            resetComet(comet, 1.2 + Math.random() * 3.0);
            continue;
          }

          const tailDuration = 0.24;
          for (let s = 0; s < quality.tailSegments; s++) {
            const sampleTime = Math.max(0, comet.age - (s / quality.tailSegments) * tailDuration);
            comet.positions[s * 3] = comet.origin.x + comet.velocity.x * sampleTime;
            comet.positions[s * 3 + 1] = comet.origin.y + comet.velocity.y * sampleTime;
            comet.positions[s * 3 + 2] = comet.origin.z + comet.velocity.z * sampleTime;
          }
          comet.line.geometry.attributes.position.needsUpdate = true;
        }
      } else {
        for (const comet of comets) {
          comet.line.visible = false;
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);

      starGeo.dispose();
      starMaterial.dispose();
      vortexGeo.dispose();
      vortexMaterial.dispose();
      for (const comet of comets) {
        comet.line.geometry.dispose();
        (comet.line.material as THREE.Material).dispose();
      }
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#03040a]" aria-hidden="true">
      {/* Three.js WebGL Starfield & Vortex Canvas */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Subtle Cosmic Nebula Atmospheric Glows */}
      <div
        className="pointer-events-none absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.45), transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-1/5 h-[480px] w-[480px] rounded-full opacity-20 blur-[140px]"
        style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.45), transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 35%, rgba(3, 4, 10, 0.72) 100%)',
        }}
      />
    </div>
  );
}
