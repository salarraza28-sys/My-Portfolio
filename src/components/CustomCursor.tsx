import React, { useEffect, useRef } from 'react';

export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const isFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;
    if (!isFinePointer) return;

    const target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    const dotPos = { ...target };
    const ringPos = { ...target };
    let visible = false;
    let hoveringInteractive = false;
    let magneticTarget: HTMLElement | null = null;
    let rafId = 0;

    const setInteractiveState = (el: EventTarget | null) => {
      if (!(el instanceof Element)) {
        hoveringInteractive = false;
        magneticTarget = null;
        return;
      }
      const interactive = el.closest(
        'a, button, [role="button"], [data-cursor="interactive"]'
      ) as HTMLElement | null;
      hoveringInteractive = Boolean(interactive);
      magneticTarget = interactive;
    };

    const onPointerMove = (e: PointerEvent) => {
      visible = true;
      target.x = e.clientX;
      target.y = e.clientY;
      setInteractiveState(e.target);
    };

    const onPointerOver = (e: PointerEvent) => {
      setInteractiveState(e.target);
    };

    const onPointerLeave = () => {
      visible = false;
      hoveringInteractive = false;
      magneticTarget = null;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    const tick = () => {
      let aimX = target.x;
      let aimY = target.y;

      // Subtle magnetic attraction toward interactive element center
      if (magneticTarget) {
        const rect = magneticTarget.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        aimX = target.x + (cx - target.x) * 0.22;
        aimY = target.y + (cy - target.y) * 0.22;
      }

      dotPos.x += (aimX - dotPos.x) * 0.48;
      dotPos.y += (aimY - dotPos.y) * 0.48;

      ringPos.x += (aimX - ringPos.x) * 0.16;
      ringPos.y += (aimY - ringPos.y) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${dotPos.x}px, ${dotPos.y}px, 0) translate(-50%, -50%) scale(${hoveringInteractive ? 0.65 : 1})`;
      }

      if (ringRef.current) {
        ringRef.current.style.opacity = visible ? '1' : '0';
        ringRef.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%) scale(${hoveringInteractive ? 1.65 : 1})`;
        ringRef.current.classList.toggle('is-hovering', hoveringInteractive);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
    </>
  );
};
