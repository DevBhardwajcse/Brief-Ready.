'use client';

import { useEffect, useRef } from 'react';

export interface ScrollVelocitySnapshot {
  scrollY: number;
  velocity: number; // smoothed px/frame-like magnitude
}

/**
 * Tracks scroll velocity via requestAnimationFrame with spring damping
 * without triggering React re-renders at 60Hz.
 */
export function useScrollVelocity(
  enabled: boolean,
  onTick?: (snapshot: ScrollVelocitySnapshot) => void
) {
  const velocityRef = useRef(0);
  const scrollYRef = useRef(0);
  const callbackRef = useRef(onTick);

  useEffect(() => {
    callbackRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!enabled) {
      velocityRef.current = 0;
      return;
    }

    let lastY = window.scrollY;
    let smoothed = 0;
    let rafId = 0;
    let active = true;

    const tick = () => {
      if (!active) return;
      const currentY = window.scrollY;
      const rawDelta = Math.abs(currentY - lastY);
      lastY = currentY;
      smoothed += (rawDelta - smoothed) * 0.16;
      if (smoothed < 0.05) smoothed = 0;

      scrollYRef.current = currentY;
      velocityRef.current = smoothed;
      callbackRef.current?.({ scrollY: currentY, velocity: smoothed });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  return { velocityRef, scrollYRef };
}
