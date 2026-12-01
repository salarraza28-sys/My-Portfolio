import React, { useEffect, useRef, useState } from 'react';

const FRAME_COUNT = 64;
const LERP_FACTOR = 0.26;
const DEADZONE_RATIO = 0.12; // ~12% screen radius around face center
const BG_COLOR = '#7b0e0f';

/**
 * Shortest-path circular angular interpolation in radians.
 */
function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

export interface GazeTelemetry {
  mode: 'center' | 'tracking';
  frameIndex: number;
  angleDeg: number;
  ready: boolean;
  progress: number;
}

interface CursorCharacterCanvasProps {
  onTelemetry?: (data: GazeTelemetry) => void;
}

export const CursorCharacterCanvas: React.FC<CursorCharacterCanvasProps> = ({
  onTelemetry,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);
  const centerImgRef = useRef<HTMLImageElement | null>(null);
  const readyRef = useRef(false);

  const [loadProgress, setLoadProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);

  // Mutable animation state inside refs for zero-overhead 60fps loop
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const smoothedAngleRef = useRef<number>(-Math.PI / 2);
  const lastDrawnKeyRef = useRef<string>('');
  const telemetryTickRef = useRef<number>(0);

  // Preload all 64 directional WebP frames + center.webp into memory
  useEffect(() => {
    let cancelled = false;
    let loaded = 0;
    const total = FRAME_COUNT + 1;

    const handleAssetLoad = () => {
      if (cancelled) return;
      loaded += 1;
      const pct = Math.round((loaded / total) * 100);
      setLoadProgress(pct);
      if (loaded === total) {
        readyRef.current = true;
        setIsReady(true);
      }
    };

    const centerImg = new Image();
    centerImg.decoding = 'async';
    centerImg.onload = handleAssetLoad;
    centerImg.onerror = handleAssetLoad;
    centerImg.src = `${import.meta.env.BASE_URL}frames/center.webp`;
    centerImgRef.current = centerImg;

    const imgs: HTMLImageElement[] = new Array(FRAME_COUNT);
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = handleAssetLoad;
      img.onerror = handleAssetLoad;
      img.src = `${import.meta.env.BASE_URL}frames/frame_${String(i).padStart(2, '0')}.webp`;
      imgs[i] = img;
    }
    framesRef.current = imgs;

    return () => {
      cancelled = true;
    };
  }, []);

  // Global pointer tracking (mouse + touch)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.active = true;
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  // 60 FPS zero-ghosting canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        lastDrawnKeyRef.current = '';
      }
      return rect;
    };

    const drawSingleFrame = (img: HTMLImageElement, rect: DOMRect) => {
      if (!img.complete || img.naturalWidth === 0) return;

      const cw = canvas.width;
      const ch = canvas.height;

      // Fill seamless background
      ctx.globalAlpha = 1;
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, cw, ch);

      // Object-fit: cover centered, keeping head & shoulders framed cleanly
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = cw / ch;

      let drawW: number;
      let drawH: number;
      if (canvasAspect > imgAspect) {
        drawW = cw;
        drawH = cw / imgAspect;
      } else {
        drawH = ch;
        drawW = ch * imgAspect;
      }

      const drawX = (cw - drawW) * 0.5;
      // Anchor slightly toward top so head never clips on shorter screens
      const drawY = (ch - drawH) * 0.25;

      // Draw EXACTLY ONE crisp frame at 100% opacity — zero alpha blending
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // Keep rect referenced for face-center math
      void rect;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const rect = syncCanvasSize();

      // Face center in viewport coordinates (matches character's eyes in 16:9 frame)
      const faceCenterX = rect.left + rect.width * 0.5;
      const faceCenterY = rect.top + rect.height * 0.36;

      const deadzoneRadius =
        Math.min(window.innerWidth, window.innerHeight) * DEADZONE_RATIO;

      const pointer = pointerRef.current;
      let mode: 'center' | 'tracking' = 'center';
      let frameIndex = -1;
      let angleDeg = 0;

      if (!readyRef.current) {
        // While preloading, display center.webp as soon as it finishes decoding
        const cImg = centerImgRef.current;
        if (cImg && cImg.complete && cImg.naturalWidth > 0) {
          if (lastDrawnKeyRef.current !== 'center-loading') {
            drawSingleFrame(cImg, rect);
            lastDrawnKeyRef.current = 'center-loading';
          }
        } else {
          ctx.fillStyle = BG_COLOR;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      } else {
        const dx = pointer.x - faceCenterX;
        const dy = pointer.y - faceCenterY;
        const dist = Math.hypot(dx, dy);

        if (!pointer.active || dist < deadzoneRadius) {
          mode = 'center';
          const cImg = centerImgRef.current;
          if (cImg && lastDrawnKeyRef.current !== 'center') {
            drawSingleFrame(cImg, rect);
            lastDrawnKeyRef.current = 'center';
          }
        } else {
          mode = 'tracking';
          const targetAngle = Math.atan2(dy, dx);
          // Frame-rate independent lerp normalized around ~0.26 at 60fps
          const normalizedFactor = 1 - Math.pow(1 - LERP_FACTOR, dt / 16.667);
          smoothedAngleRef.current = lerpAngle(
            smoothedAngleRef.current,
            targetAngle,
            normalizedFactor
          );

          const twoPi = Math.PI * 2;
          const normAngle =
            ((smoothedAngleRef.current % twoPi) + twoPi) % twoPi;
          frameIndex =
            Math.round((normAngle / twoPi) * FRAME_COUNT) % FRAME_COUNT;
          angleDeg = Math.round((normAngle * 180) / Math.PI);

          const key = `f-${frameIndex}`;
          if (lastDrawnKeyRef.current !== key) {
            const frameImg = framesRef.current[frameIndex];
            if (frameImg) {
              drawSingleFrame(frameImg, rect);
              lastDrawnKeyRef.current = key;
            }
          }
        }
      }

      // Throttle React telemetry callback to ~15Hz to keep React tree idle
      if (onTelemetry && now - telemetryTickRef.current > 66) {
        telemetryTickRef.current = now;
        onTelemetry({
          mode,
          frameIndex,
          angleDeg,
          ready: readyRef.current,
          progress: readyRef.current ? 100 : loadProgress,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onTelemetry, loadProgress]);

  return (
    <div className="character-stage" aria-hidden="true">
      <canvas ref={canvasRef} className="character-canvas" />
      <div className="character-vignette" />
      {!isReady && (
        <div className="loader-pill" role="status" aria-live="polite">
          <span className="loader-dot" />
          <span>Calibrating optical frames — {loadProgress}%</span>
        </div>
      )}
    </div>
  );
};
