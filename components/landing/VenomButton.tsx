'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { MotionTier } from '@/lib/types/brief';

interface VenomButtonProps {
  label?: string;
  motionTier: MotionTier;
  onClick: () => void;
}

const SVG_W = 640;
const SVG_H = 260;
const CX = SVG_W / 2;
const CY = SVG_H / 2;
const PILL_W = 270;
const PILL_H = 60;
const TENDRIL_COUNT = 5;

interface TendrilState {
  tipX: number;
  tipY: number;
  vx: number;
  vy: number;
  ctrlOffX: number;
  ctrlOffY: number;
  anchorAngle: number;
}

/**
 * Effect 5 — Reusable Venom magnetic obsidian pill button.
 * Uses inline SVG gooey metaball filter + 5 spring-physics Bezier ink tendrils.
 * Label typography is mounted on an UNFILTERED top HTML layer (z-10) so text stays razor-sharp.
 */
export default function VenomButton({
  label = 'Launch Brief-Ready',
  motionTier,
  onClick,
}: VenomButtonProps) {
  const rawId = useId();
  const filterId = `venom-goo-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const wrapRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<SVGRectElement>(null);
  const cursorBlobRef = useRef<SVGCircleElement>(null);
  const btnLayerRef = useRef<HTMLButtonElement>(null);
  const pathRefs = useRef<Array<SVGPathElement | null>>([]);
  const dropRefs = useRef<Array<SVGCircleElement | null>>([]);

  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || motionTier !== 'high') return;

    const tendrils: TendrilState[] = Array.from({ length: TENDRIL_COUNT }, (_, i) => ({
      tipX: CX,
      tipY: CY,
      vx: 0,
      vy: 0,
      ctrlOffX: (i - 2) * 18,
      ctrlOffY: i % 2 === 0 ? -24 : 24,
      anchorAngle: -Math.PI * 0.6 + (i / (TENDRIL_COUNT - 1)) * Math.PI * 1.2,
    }));

    let mouseX = -9999;
    let mouseY = -9999;
    let pillX = 0;
    let pillY = 0;
    let blobR = 0;
    let blobX = CX;
    let blobY = CY;
    let time = 0;
    let rafId = 0;
    let isVisible = true;

    const visObs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    visObs.observe(wrap);

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / Math.max(1, r.width)) * SVG_W;
      mouseY = ((e.clientY - r.top) / Math.max(1, r.height)) * SVG_H;
    };

    const onLeave = () => {
      mouseX = -9999;
      mouseY = -9999;
    };

    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);

    const getAnchorOnPill = (angle: number): [number, number] => {
      const rx = PILL_W * 0.44;
      const ry = PILL_H * 0.42;
      return [CX + pillX + Math.cos(angle) * rx, CY + pillY + Math.sin(angle) * ry];
    };

    const tick = () => {
      if (isVisible) {
        time += 0.055;
        const dx = mouseX - CX;
        const dy = mouseY - CY;
        const dist = Math.hypot(dx, dy);

        const withinReach = dist <= 190;
        const withinSnapOut = dist > 210;
        const withinBlob = dist <= 135;

        // Magnetic pill translation (max 10px)
        const targetPillX = withinReach ? Math.max(-10, Math.min(10, dx * 0.06)) : 0;
        const targetPillY = withinReach ? Math.max(-10, Math.min(10, dy * 0.06)) : 0;
        pillX += (targetPillX - pillX) * 0.14;
        pillY += (targetPillY - pillY) * 0.14;

        if (coreRef.current) {
          coreRef.current.setAttribute('x', (CX - PILL_W / 2 + pillX).toFixed(2));
          coreRef.current.setAttribute('y', (CY - PILL_H / 2 + pillY).toFixed(2));
        }
        if (btnLayerRef.current) {
          btnLayerRef.current.style.transform = `translate3d(${pillX.toFixed(2)}px, ${pillY.toFixed(2)}px, 0)`;
        }

        // Cursor-tracking ink blob inside gooey filter within 135px
        const targetBlobR = withinBlob ? 11 + Math.sin(time * 1.4) * 1.5 : 0;
        blobR += (targetBlobR - blobR) * 0.18;
        if (withinReach) {
          blobX += (mouseX - blobX) * 0.25;
          blobY += (mouseY - blobY) * 0.25;
        } else {
          blobX += (CX - blobX) * 0.15;
          blobY += (CY - blobY) * 0.15;
        }
        if (cursorBlobRef.current) {
          cursorBlobRef.current.setAttribute('cx', blobX.toFixed(1));
          cursorBlobRef.current.setAttribute('cy', blobY.toFixed(1));
          cursorBlobRef.current.setAttribute('r', Math.max(0, blobR).toFixed(1));
        }

        // Update 5 spring-physics cubic-Bezier tendrils
        const pointerAngle = Math.atan2(dy, dx);
        for (let i = 0; i < TENDRIL_COUNT; i++) {
          const st = tendrils[i];
          const spread = (i - 2) * 0.34;
          const dynamicAngle = withinReach
            ? pointerAngle + spread
            : -Math.PI * 0.6 + (i / (TENDRIL_COUNT - 1)) * Math.PI * 1.2;

          st.anchorAngle += (dynamicAngle - st.anchorAngle) * 0.16;
          const [ax, ay] = getAnchorOnPill(st.anchorAngle);

          let tx = ax;
          let ty = ay;
          if (withinReach && !withinSnapOut) {
            const reachFactor = 1 - Math.min(1, dist / 200);
            const jitterX = Math.sin(time * (1.2 + i * 0.22) + i * 1.7) * (10 + reachFactor * 10);
            const jitterY = Math.cos(time * (1.1 + i * 0.19) + i * 2.1) * (10 + reachFactor * 10);
            const tipBlend = i === 2 ? 0.96 : 0.72 + (i % 2) * 0.16;
            tx = ax + (mouseX - ax) * tipBlend + jitterX * (1 - tipBlend * 0.55);
            ty = ay + (mouseY - ay) * tipBlend + jitterY * (1 - tipBlend * 0.55);
          }

          const stiffness = withinReach ? 0.13 : 0.18;
          const damping = withinReach ? 0.76 : 0.68;
          st.vx = (st.vx + (tx - st.tipX) * stiffness) * damping;
          st.vy = (st.vy + (ty - st.tipY) * stiffness) * damping;
          st.tipX += st.vx;
          st.tipY += st.vy;

          const pathEl = pathRefs.current[i];
          const dropEl = dropRefs.current[i];
          const len = Math.hypot(st.tipX - ax, st.tipY - ay);

          if (pathEl) {
            if (len < 4) {
              pathEl.setAttribute('d', `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${ax.toFixed(1)} ${ay.toFixed(1)}`);
              pathEl.setAttribute('stroke-width', '0');
            } else {
              const wave = Math.sin(time * 1.6 + i * 1.35) * Math.min(26, len * 0.3);
              const nx = -(st.tipY - ay) / len;
              const ny = (st.tipX - ax) / len;
              const c1x = ax + (st.tipX - ax) * 0.33 + nx * wave;
              const c1y = ay + (st.tipY - ay) * 0.33 + ny * wave;
              const c2x = ax + (st.tipX - ax) * 0.68 - nx * wave * 0.75;
              const c2y = ay + (st.tipY - ay) * 0.68 - ny * wave * 0.75;

              pathEl.setAttribute(
                'd',
                `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${st.tipX.toFixed(1)} ${st.tipY.toFixed(1)}`
              );
              const sw = Math.max(4, Math.min(13, 15 - len * 0.055));
              pathEl.setAttribute('stroke-width', sw.toFixed(1));
            }
          }

          if (dropEl) {
            const dropRadius = len > 8 ? Math.max(3.5, Math.min(8, len * 0.07)) : 0;
            dropEl.setAttribute('cx', st.tipX.toFixed(1));
            dropEl.setAttribute('cy', st.tipY.toFixed(1));
            dropEl.setAttribute('r', dropRadius.toFixed(1));
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      visObs.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [motionTier]);

  const handleClick = () => {
    setPulsing(true);
    window.setTimeout(() => {
      onClick();
    }, 240);
  };

  return (
    <div
      ref={wrapRef}
      className="relative w-full max-w-[640px] h-[240px] md:h-[260px] flex items-center justify-center select-none"
      data-testid="venom-button-stage"
    >
      {/* Inline SVG metaball ink layer (filtered) */}
      {motionTier === 'high' ? (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          aria-hidden="true"
        >
          <defs>
            <filter id={filterId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
          <g filter={`url(#${filterId})`}>
            <rect
              ref={coreRef}
              x={CX - PILL_W / 2}
              y={CY - PILL_H / 2}
              width={PILL_W}
              height={PILL_H}
              rx={PILL_H / 2}
              fill="rgb(20, 19, 17)"
            />
            {Array.from({ length: TENDRIL_COUNT }, (_, i) => (
              <path
                key={`p-${i}`}
                ref={(el) => {
                  pathRefs.current[i] = el;
                }}
                d=""
                stroke="rgb(20, 19, 17)"
                strokeWidth="0"
                strokeLinecap="round"
                fill="none"
              />
            ))}
            {Array.from({ length: TENDRIL_COUNT }, (_, i) => (
              <circle
                key={`d-${i}`}
                ref={(el) => {
                  dropRefs.current[i] = el;
                }}
                cx={CX}
                cy={CY}
                r="0"
                fill="rgb(20, 19, 17)"
              />
            ))}
            <circle ref={cursorBlobRef} cx={CX} cy={CY} r="0" fill="rgb(20, 19, 17)" />
          </g>
        </svg>
      ) : (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute w-[270px] h-[60px] rounded-full bg-strong transition-transform duration-150 ${
            pulsing ? 'animate-ink-pulse' : ''
          }`}
        />
      )}

      {pulsing && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute w-[270px] h-[60px] rounded-full border-2 border-strong animate-ink-pulse"
        />
      )}

      {/* CRITICAL SHARPNESS RULE: Unfiltered top HTML button text layer */}
      <button
        ref={btnLayerRef}
        type="button"
        onClick={handleClick}
        data-testid="venom-launch-button"
        className="relative z-10 inline-flex items-center justify-center gap-2.5 w-[270px] h-[60px] rounded-full text-canvas font-sans text-sm font-semibold tracking-wide cursor-pointer transition-transform duration-100 active:scale-95 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-strong"
      >
        <span>{label}</span>
        <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
