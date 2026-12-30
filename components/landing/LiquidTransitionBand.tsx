'use client';

import { useEffect, useId, useRef } from 'react';
import type { MotionTier } from '@/lib/types/brief';

interface LiquidTransitionBandProps {
  fromColor: string;
  toColor: string;
  motionTier: MotionTier;
  flip?: boolean;
}

/**
 * Effect 2 — Scroll-velocity-driven SVG liquid distortion section melter.
 * Settles to scale 0 at rest so adjacent typography stays razor-sharp.
 * Falls back cleanly to a geometric clip-path reveal on reduced/balanced touch tiers.
 */
export default function LiquidTransitionBand({
  fromColor,
  toColor,
  motionTier,
  flip = false,
}: LiquidTransitionBandProps) {
  const rawId = useId();
  const filterId = `liquid-melt-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const disp = dispRef.current;
    const pathEl = pathRef.current;
    if (!container || !pathEl) return;

    if (motionTier !== 'high') {
      if (disp) disp.setAttribute('scale', '0');
      pathEl.setAttribute('filter', 'none');
      return;
    }

    let isVisible = false;
    let rafId = 0;
    let lastScrollY = window.scrollY;
    let smoothedVel = 0;
    let phase = 0;
    let filterApplied = false;

    const clearFilter = () => {
      if (filterApplied) {
        if (disp) disp.setAttribute('scale', '0');
        pathEl.removeAttribute('filter');
        filterApplied = false;
      }
    };

    const tick = () => {
      rafId = 0;
      if (!isVisible) {
        lastScrollY = window.scrollY;
        smoothedVel = 0;
        clearFilter();
        return;
      }

      const currentY = window.scrollY;
      const delta = Math.abs(currentY - lastScrollY);
      lastScrollY = currentY;

      smoothedVel += (delta - smoothedVel) * 0.16;
      if (smoothedVel < 0.08) {
        smoothedVel = 0;
        clearFilter();
        return;
      }

      phase += 0.015;
      const scale = Math.min(44, smoothedVel * 1.35);
      if (disp) {
        disp.setAttribute('scale', scale.toFixed(2));
      }
      if (turbRef.current) {
        const freqY = 0.032 + Math.sin(phase) * 0.008;
        turbRef.current.setAttribute('baseFrequency', `0.012 ${freqY.toFixed(4)}`);
      }
      if (!filterApplied) {
        pathEl.setAttribute('filter', `url(#${filterId})`);
        filterApplied = true;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (isVisible && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          lastScrollY = window.scrollY;
        } else {
          smoothedVel = 0;
          clearFilter();
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    observer.observe(container);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [filterId, motionTier]);

  const pathD = flip
    ? 'M0,0 L1440,0 L1440,46 C1180,96 920,16 720,62 C520,104 260,18 0,58 Z'
    : 'M0,0 L1440,0 L1440,56 C1160,12 940,104 700,52 C460,6 220,98 0,44 Z';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[84px] md:h-[112px] overflow-hidden select-none pointer-events-none"
      style={{ backgroundColor: toColor }}
      aria-hidden="true"
    >
      <svg
        className="w-full h-full block"
        viewBox="0 0 1440 112"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id={filterId} x="-10%" y="-35%" width="120%" height="170%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.012 0.038"
              numOctaves="2"
              seed="5"
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <path ref={pathRef} d={pathD} fill={fromColor} />
      </svg>
    </div>
  );
}
