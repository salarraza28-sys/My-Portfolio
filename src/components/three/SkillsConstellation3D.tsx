import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ALL_SKILLS, SKILL_GROUPS } from '../../data/portfolioData';
import { CanvasErrorBoundary, supportsWebGL } from './WebGLFallback';

const RADIUS = 3.6;

interface ConstellationSceneProps {
  activeGroupId: string | null;
  labelRefs: React.MutableRefObject<Array<HTMLSpanElement | null>>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  theme: 'light' | 'dark';
}

function ConstellationScene({
  activeGroupId,
  labelRefs,
  pointerRef,
  reducedMotion,
  theme,
}: ConstellationSceneProps) {
  const { size, gl } = useThree();
  const spinRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const coreRef = useRef<THREE.Group>(null);
  const solidRef = useRef<THREE.Mesh>(null);
  const lastGroupRef = useRef<string | null>('__init__');

  const { pts, edges, lineGeo } = useMemo(() => {
    const n = ALL_SKILLS.length;
    const points = ALL_SKILLS.map((_, i) => {
      const y = 1 - (i / Math.max(1, n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = Math.PI * (3 - Math.sqrt(5)) * i;
      const jitter = 0.86 + ((i * 17) % 10) * 0.025;
      return new THREE.Vector3(
        Math.cos(theta) * r * RADIUS * jitter,
        y * RADIUS * jitter,
        Math.sin(theta) * r * RADIUS * jitter
      );
    });

    const seen = new Set<string>();
    const edgeList: Array<[number, number]> = [];
    points.forEach((p, i) => {
      const nearest = points
        .map((q, j) => [j, p.distanceToSquared(q)] as const)
        .filter(([j]) => j !== i)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 3);

      nearest.forEach(([j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          edgeList.push([i, j]);
        }
      });
    });

    const pos = new Float32Array(edgeList.length * 6);
    edgeList.forEach(([a, b], idx) => {
      pos.set(
        [points[a].x, points[a].y, points[a].z, points[b].x, points[b].y, points[b].z],
        idx * 6
      );
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { pts: points, edges: edgeList, lineGeo: geo };
  }, []);

  const hiGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(ALL_SKILLS.length * 12), 3)
    );
    geo.setDrawRange(0, 0);
    return geo;
  }, []);

  const pulseData = useMemo(() => {
    const count = 34;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const list = Array.from({ length: count }, () => ({
      edgeIdx: Math.floor(Math.random() * edges.length),
      t: Math.random(),
      speed: 0.24 + Math.random() * 0.42,
    }));
    return { geo, list };
  }, [edges.length]);

  const pulseMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: theme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending,
        uniforms: {
          uPR: { value: 1 },
          uColor: { value: new THREE.Color(theme === 'light' ? '#2563eb' : '#bfe0ff') },
        },
        vertexShader: `
          uniform float uPR;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = 5.5 * uPR * (10.0 / max(1.0, -mv.z));
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d));
          }
        `,
      }),
    []
  );

  useEffect(() => {
    const isLight = theme === 'light';
    pulseMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    pulseMat.uniforms.uColor.value.set(isLight ? '#2563eb' : '#bfe0ff');
    pulseMat.needsUpdate = true;
  }, [theme, pulseMat]);

  useEffect(() => {
    return () => {
      lineGeo.dispose();
      hiGeo.dispose();
      pulseData.geo.dispose();
      pulseMat.dispose();
    };
  }, [lineGeo, hiGeo, pulseData, pulseMat]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const projVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    const spin = spinRef.current;
    if (!spin) return;

    if (!reducedMotion) {
      spin.rotation.y += clampedDt * 0.11;
      spin.rotation.x = THREE.MathUtils.lerp(spin.rotation.x, pointerRef.current.y * 0.28, 0.05);
      spin.rotation.z = THREE.MathUtils.lerp(spin.rotation.z, -pointerRef.current.x * 0.16, 0.05);
    }

    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.26;
      coreRef.current.rotation.x = t * 0.15;
      coreRef.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.035);
    }
    if (solidRef.current) {
      solidRef.current.rotation.y = -t * 0.42;
    }

    if (nodesRef.current) {
      pts.forEach((p, i) => {
        const isHighlighted = activeGroupId !== null && ALL_SKILLS[i].groupId === activeGroupId;
        dummy.position.copy(p);
        dummy.scale.setScalar(isHighlighted ? 2.0 : activeGroupId ? 0.72 : 1.05);
        dummy.updateMatrix();
        nodesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      nodesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lastGroupRef.current !== activeGroupId) {
      lastGroupRef.current = activeGroupId;
      const arr = hiGeo.attributes.position.array as Float32Array;
      let k = 0;
      if (activeGroupId) {
        const indices = ALL_SKILLS.map((s, i) => (s.groupId === activeGroupId ? i : -1)).filter(
          (i) => i >= 0
        );
        for (let a = 0; a < indices.length; a++) {
          const P = pts[indices[a]];
          const Q = pts[indices[(a + 1) % indices.length]];
          arr.set([P.x, P.y, P.z, Q.x, Q.y, Q.z], k * 6);
          k++;
          arr.set([P.x, P.y, P.z, 0, 0, 0], k * 6);
          k++;
        }
      }
      hiGeo.attributes.position.needsUpdate = true;
      hiGeo.setDrawRange(0, k * 2);
    }

    const pulseArr = pulseData.geo.attributes.position.array as Float32Array;
    pulseData.list.forEach((pl, i) => {
      if (!reducedMotion) {
        pl.t += clampedDt * pl.speed;
        if (pl.t > 1) {
          pl.t = 0;
          pl.edgeIdx = Math.floor(Math.random() * edges.length);
        }
      }
      const [a, b] = edges[pl.edgeIdx];
      projVec.lerpVectors(pts[a], pts[b], pl.t);
      pulseArr[i * 3] = projVec.x;
      pulseArr[i * 3 + 1] = projVec.y;
      pulseArr[i * 3 + 2] = projVec.z;
    });
    pulseData.geo.attributes.position.needsUpdate = true;
    pulseMat.uniforms.uPR.value = gl.getPixelRatio();

    // Project 3D node positions onto 2D HTML label overlay
    const w = size.width;
    const h = size.height;
    pts.forEach((p, i) => {
      const el = labelRefs.current[i];
      if (!el) return;
      projVec.copy(p).applyMatrix4(spin.matrixWorld);
      const dist = projVec.distanceTo(state.camera.position);
      projVec.project(state.camera);

      if (projVec.z > 1) {
        el.style.opacity = '0';
        return;
      }

      const rawX = (projVec.x * 0.5 + 0.5) * w;
      const rawY = (-projVec.y * 0.5 + 0.5) * h;
      const padX = w < 520 ? 58 : 70;
      const padY = 26;
      const x = THREE.MathUtils.clamp(rawX, padX, Math.max(padX, w - padX));
      const y = THREE.MathUtils.clamp(rawY, padY, Math.max(padY, h - padY));
      const depth = THREE.MathUtils.clamp((13.8 - dist) / 6.2, 0, 1);
      const isHighlighted = activeGroupId !== null && ALL_SKILLS[i].groupId === activeGroupId;
      const opacity = activeGroupId
        ? isHighlighted
          ? 1
          : 0.16
        : 0.28 + depth * 0.72;
      const scale = 0.78 + depth * 0.34 + (isHighlighted ? 0.16 : 0);

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -140%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.classList.toggle('is-active', isHighlighted);
    });
  });

  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 4, 6]} intensity={28} distance={18} color="#f8fafc" />
      <pointLight position={[-4, -3, -3]} intensity={16} distance={14} color="#94a3b8" />

      <group ref={spinRef}>
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial
            color={theme === 'light' ? '#64748b' : '#94a3b8'}
            transparent
            opacity={theme === 'light' ? 0.28 : 0.18}
            depthWrite={false}
          />
        </lineSegments>

        <lineSegments geometry={hiGeo}>
          <lineBasicMaterial
            color={theme === 'light' ? '#2563eb' : '#e2e8f0'}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </lineSegments>

        <instancedMesh ref={nodesRef} args={[undefined, undefined, ALL_SKILLS.length]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshBasicMaterial color={theme === 'light' ? '#1d4ed8' : '#e2e8f0'} />
        </instancedMesh>

        <points geometry={pulseData.geo} material={pulseMat} frustumCulled={false} />

        <group ref={coreRef}>
          <lineSegments>
            <edgesGeometry args={[new THREE.IcosahedronGeometry(1.05, 1)]} />
            <lineBasicMaterial
              color={theme === 'light' ? '#3b82f6' : '#cbd5e1'}
              transparent
              opacity={0.42}
            />
          </lineSegments>
        </group>

        <mesh ref={solidRef}>
          <icosahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial
            color={theme === 'light' ? '#e2e8f0' : '#111318'}
            metalness={theme === 'light' ? 0.35 : 0.92}
            roughness={0.22}
            clearcoat={1}
            flatShading
          />
        </mesh>
      </group>
    </>
  );
}

interface SkillsConstellation3DProps {
  activeGroupId: string | null;
  theme?: 'light' | 'dark';
}

export const SkillsConstellation3D: React.FC<SkillsConstellation3DProps> = ({
  activeGroupId,
  theme = 'light',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [inView, setInView] = useState(false);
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
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
  };

  const fallbackGrid = (
    <div className="skills-fallback-grid">
      {SKILL_GROUPS.map((group) => {
        const isActive = activeGroupId === null || activeGroupId === group.id;
        return (
          <div
            key={group.id}
            className={`skills-fallback-card ${isActive ? 'is-highlighted' : 'is-dimmed'}`}
          >
            <div className="skills-fallback-title">{group.label}</div>
            <div className="skills-fallback-tags">
              {group.skills.map((skill) => (
                <span key={skill} className="tech-badge">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (!webglSupported) {
    return fallbackGrid;
  }

  return (
    <div
      ref={containerRef}
      className="constellation-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerRef.current.x = 0;
        pointerRef.current.y = 0;
      }}
    >
      <CanvasErrorBoundary fallback={fallbackGrid}>
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
          camera={{
            fov: 44,
            near: 0.1,
            far: 40,
            position: [0, 0, typeof window !== 'undefined' && window.innerWidth < 768 ? 12.2 : 10.6],
          }}
        >
          <ConstellationScene
            activeGroupId={activeGroupId}
            labelRefs={labelRefs}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
            theme={theme}
          />
        </Canvas>

        <div className="constellation-labels" aria-hidden="true">
          {ALL_SKILLS.map((skill, index) => (
            <span
              key={skill.name}
              ref={(el) => {
                labelRefs.current[index] = el;
              }}
              className="constellation-label"
            >
              {skill.name}
            </span>
          ))}
        </div>
      </CanvasErrorBoundary>
    </div>
  );
};
