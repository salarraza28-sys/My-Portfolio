import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import {
  DUST_FRAG,
  DUST_VERT,
  HERO_POINTS_FRAG,
  HERO_POINTS_VERT,
  PORTRAIT_FRAG,
  PORTRAIT_VERT,
  VEIL_FRAG,
  getGlowTexture,
  measureWord,
  sampleWord,
} from './shaders';
import { CanvasErrorBoundary, supportsWebGL } from './WebGLFallback';

interface PointerState {
  x: number;
  y: number;
  active: boolean;
}

function HeroScene({
  pointerRef,
  reducedMotion,
  theme,
}: {
  pointerRef: React.MutableRefObject<PointerState>;
  reducedMotion: boolean;
  theme: 'light' | 'dark';
}) {
  const { size, camera, gl } = useThree();
  const isMobile = size.width < 768;

  const portraitTex = useTexture('/character.png.png');
  useEffect(() => {
    portraitTex.colorSpace = THREE.SRGBColorSpace;
    portraitTex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  }, [portraitTex, gl]);

  const [wordGeo, setWordGeo] = useState<THREE.BufferGeometry | null>(null);

  const portraitRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const textGroupRef = useRef<THREE.Group>(null);
  const introTimerRef = useRef(reducedMotion ? 5.0 : 0);
  const smoothMouse = useRef({ x: 0, y: 0 });
  const localMouse = useMemo(() => new THREE.Vector2(99, 99), []);

  // Build particle geometry for "SALAR RAZA"
  useEffect(() => {
    let alive = true;
    const font = '800 180px "Inter Tight", "Inter", sans-serif';
    const timeout = new Promise<void>((r) => setTimeout(r, 1400));
    const fontLoad = document.fonts
      ? Promise.race([document.fonts.load(font), timeout])
      : Promise.resolve();

    let createdGeo: THREE.BufferGeometry | null = null;

    fontLoad.then(() => {
      if (!alive) return;
      const count = isMobile ? 6500 : 15000;
      const word = 'SALAR RAZA';
      const norm = measureWord(word, font);
      const target = sampleWord(word, count, norm, font);
      const randomPos = new Float32Array(count * 3);
      const randAttr = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 0.5 + Math.random() * 1.25;
        randomPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r * 1.4;
        randomPos[i * 3 + 1] = Math.cos(phi) * r * 0.65;
        randomPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
        randAttr[i] = Math.random();
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(target.slice(), 3));
      geo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
      geo.setAttribute('aRandom', new THREE.BufferAttribute(randomPos, 3));
      geo.setAttribute('aRand', new THREE.BufferAttribute(randAttr, 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
      createdGeo = geo;
      setWordGeo(geo);
    });

    return () => {
      alive = false;
      createdGeo?.dispose();
    };
  }, [isMobile]);

  // Ambient dust geometry
  const dustGeo = useMemo(() => {
    const count = isMobile ? 220 : 520;
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = -1 - Math.random() * 10;
      rnd[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    return geo;
  }, [isMobile]);

  const pointsMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HERO_POINTS_VERT,
        fragmentShader: HERO_POINTS_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uAssemble: { value: reducedMotion ? 1 : 0 },
          uTime: { value: 0 },
          uSize: { value: isMobile ? 2.5 : 2.2 },
          uPR: { value: 1 },
          uMouse: { value: new THREE.Vector2(99, 99) },
          uOpacity: { value: 0.42 },
          uColor: { value: new THREE.Color('#cbd5e1') },
        },
      }),
    [isMobile, reducedMotion]
  );

  const portraitMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PORTRAIT_VERT,
        fragmentShader: PORTRAIT_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTex: { value: portraitTex },
          uProgress: { value: reducedMotion ? 1 : 0 },
          uTime: { value: 0 },
          uLightMode: { value: theme === 'light' ? 1 : 0 },
        },
      }),
    [portraitTex, reducedMotion]
  );

  const dustMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DUST_VERT,
        fragmentShader: DUST_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uPR: { value: 1 },
          uColor: { value: new THREE.Color('#2563eb') },
        },
      }),
    []
  );

  const veils = useMemo(
    () =>
      [0.0, 3.7].map(
        (seed) =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: {
              uTime: { value: 0 },
              uAmount: { value: 0.24 },
              uSeed: { value: seed },
              uLightMode: { value: theme === 'light' ? 1 : 0 },
            },
            vertexShader: PORTRAIT_VERT,
            fragmentShader: VEIL_FRAG,
          })
      ),
    []
  );

  useEffect(() => {
    const isLight = theme === 'light';
    pointsMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    pointsMat.uniforms.uColor.value.set(isLight ? '#1d4ed8' : '#cbd5e1');
    pointsMat.uniforms.uOpacity.value = isLight ? 0.55 : 0.42;
    pointsMat.needsUpdate = true;

    dustMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    dustMat.uniforms.uColor.value.set(isLight ? '#64748b' : '#dce6fa');
    dustMat.needsUpdate = true;

    portraitMat.uniforms.uLightMode.value = isLight ? 1 : 0;
    veils.forEach((v) => {
      v.uniforms.uLightMode.value = isLight ? 1 : 0;
    });
  }, [theme, pointsMat, dustMat, portraitMat, veils]);

  useEffect(() => {
    return () => {
      dustGeo.dispose();
      pointsMat.dispose();
      portraitMat.dispose();
      dustMat.dispose();
      veils.forEach((m) => m.dispose());
    };
  }, [dustGeo, pointsMat, portraitMat, dustMat, veils]);

  // Responsive layout math at camera z=8
  const layout = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    const perspCam = camera as THREE.PerspectiveCamera;
    const visH = 2 * 8 * Math.tan(THREE.MathUtils.degToRad(perspCam.fov / 2));
    const visW = visH * aspect;

    const portraitH = isMobile
      ? Math.min(0.68 * visH, 1.35 * visW)
      : Math.min(0.96 * visH, 1.05 * visW);
    const portraitW = portraitH; // character.png.png is 1:1 square

    const px = isMobile ? 0 : visW * 0.21;
    const py = isMobile ? visH * 0.14 : -visH * 0.03;

    const wordScale = (isMobile ? 0.72 : 0.44) * visW;
    const wordX = isMobile ? 0 : visW * 0.21;
    const wordY = isMobile ? visH * 0.37 : visH * 0.34;

    return { portraitW, portraitH, px, py, wordScale, wordX, wordY, visW };
  }, [size, camera, isMobile]);

  useFrame((state, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const elapsed = state.clock.elapsedTime;

    if (!reducedMotion) {
      introTimerRef.current = Math.min(6.0, introTimerRef.current + clampedDt);
    }
    const intro = introTimerRef.current;

    // Smooth camera parallax
    const targetX = pointerRef.current.active ? pointerRef.current.x : 0;
    const targetY = pointerRef.current.active ? pointerRef.current.y : 0;
    const damp = 1 - Math.exp(-clampedDt * 3.5);
    smoothMouse.current.x += (targetX - smoothMouse.current.x) * damp;
    smoothMouse.current.y += (targetY - smoothMouse.current.y) * damp;

    if (!reducedMotion) {
      camera.position.x = smoothMouse.current.x * 0.32;
      camera.position.y = -smoothMouse.current.y * 0.18;
      camera.lookAt(0, 0, 0);
    }

    // Particle word assembly
    const assembleProgress = reducedMotion ? 1 : THREE.MathUtils.clamp((intro - 0.15) / 1.8, 0, 1);
    const easedAssemble = 1 - Math.pow(1 - assembleProgress, 3);
    pointsMat.uniforms.uAssemble.value = easedAssemble;
    pointsMat.uniforms.uTime.value = elapsed;
    pointsMat.uniforms.uPR.value = gl.getPixelRatio();

    if (textGroupRef.current) {
      const g = textGroupRef.current;
      if (pointerRef.current.active && !reducedMotion) {
        const perspCam = camera as THREE.PerspectiveCamera;
        const depth = 8 - g.position.z;
        const halfH = depth * Math.tan(THREE.MathUtils.degToRad(perspCam.fov / 2));
        const mx = smoothMouse.current.x * halfH * (size.width / Math.max(1, size.height));
        const my = -smoothMouse.current.y * halfH;
        localMouse.set(
          (mx - g.position.x) / layout.wordScale,
          (my - g.position.y) / layout.wordScale
        );
        pointsMat.uniforms.uMouse.value.copy(localMouse);
      } else {
        pointsMat.uniforms.uMouse.value.set(99, 99);
      }
    }

    // Portrait smoke-condense reveal
    const revealRaw = reducedMotion ? 1 : THREE.MathUtils.clamp((intro - 0.55) / 2.1, 0, 1);
    const revealEased = revealRaw * revealRaw * (3 - 2 * revealRaw);
    portraitMat.uniforms.uProgress.value = revealEased;
    portraitMat.uniforms.uTime.value = elapsed;

    if (portraitRef.current && !reducedMotion) {
      portraitRef.current.position.y = layout.py + Math.sin(elapsed * 0.65) * 0.035;
    }

    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.22 * revealEased;
    }

    dustMat.uniforms.uTime.value = elapsed;
    dustMat.uniforms.uPR.value = gl.getPixelRatio();

    veils.forEach((v, idx) => {
      v.uniforms.uTime.value = elapsed * (idx ? 0.85 : 1);
      v.uniforms.uAmount.value = (idx ? 0.16 : 0.24) * (0.55 + 0.45 * revealEased);
    });
  });

  return (
    <>
      <points geometry={dustGeo} material={dustMat} frustumCulled={false} />

      <group
        ref={textGroupRef}
        position={[layout.wordX, layout.wordY, -2.4]}
        scale={layout.wordScale}
      >
        {wordGeo && <points geometry={wordGeo} material={pointsMat} frustumCulled={false} />}
      </group>

      <mesh
        ref={haloRef}
        position={[layout.px, layout.py + layout.portraitH * 0.08, -0.5]}
        renderOrder={2}
      >
        <planeGeometry args={[layout.portraitW * 1.45, layout.portraitH * 1.2]} />
        <meshBasicMaterial
          map={getGlowTexture()}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh
        material={veils[1]}
        position={[layout.px, layout.py - layout.portraitH * 0.16, -0.7]}
        renderOrder={3}
      >
        <planeGeometry args={[layout.portraitW * 1.4, layout.portraitH * 1.2]} />
      </mesh>

      <mesh
        ref={portraitRef}
        material={portraitMat}
        position={[layout.px, layout.py, 0]}
        renderOrder={4}
      >
        <planeGeometry args={[layout.portraitW, layout.portraitH]} />
      </mesh>

      <mesh
        material={veils[0]}
        position={[layout.px, layout.py - layout.portraitH * 0.22, 0.35]}
        renderOrder={5}
      >
        <planeGeometry args={[layout.portraitW * 1.35, layout.portraitH * 1.1]} />
      </mesh>
    </>
  );
}

function HeroFallback() {
  return (
    <div className="hero-fallback" aria-hidden="true">
      <div className="hero-fallback-glow" />
      <img
        src="/images/profile-photo.jpg"
        alt="Salar Raza"
        className="hero-fallback-portrait"
      />
    </div>
  );
}

export const Hero3DCanvas: React.FC<{ theme?: 'light' | 'dark' }> = ({
  theme = 'light',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<PointerState>({ x: 0, y: 0, active: false });
  const [inView, setInView] = useState(true);
  const [webglSupported] = useState(() => supportsWebGL());
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.active = true;
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!webglSupported) {
    return (
      <div ref={containerRef} className="hero-canvas-layer">
        <HeroFallback />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="hero-canvas-layer" aria-hidden="true">
      <CanvasErrorBoundary fallback={<HeroFallback />}>
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
          camera={{ fov: 42, near: 0.1, far: 60, position: [0, 0, 8] }}
        >
          <Suspense fallback={null}>
            <HeroScene pointerRef={pointerRef} reducedMotion={reducedMotion} theme={theme} />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
};
