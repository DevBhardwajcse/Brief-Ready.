'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Crosshair, X } from 'lucide-react';
import VenomButton from './VenomButton';
import type { MotionTier } from '@/lib/types/brief';

interface VenomCtaSectionProps {
  motionTier: MotionTier;
  onOpenWorkspace: () => void;
}

interface BurstDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export default function VenomCtaSection({
  motionTier,
  onOpenWorkspace,
}: VenomCtaSectionProps) {
  const rawId = useId();
  const trackerFilterId = `venom-track-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const [trackingActive, setTrackingActive] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const orbRef = useRef<SVGCircleElement>(null);
  const tentacleRefs = useRef<Array<SVGPathElement | null>>([]);
  const burstRefs = useRef<Array<SVGCircleElement | null>>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !trackingActive || motionTier === 'reduced') return;

    let width = section.clientWidth || 1200;
    let height = section.clientHeight || 640;
    let targetX = width * 0.5;
    let targetY = height * 0.5;
    let orbX = targetX;
    let orbY = targetY;
    let time = 0;
    let rafId = 0;

    const drops: BurstDrop[] = [];
    const maxDrops = 10;

    const onResize = () => {
      width = section.clientWidth || 1200;
      height = section.clientHeight || 640;
    };

    const onPointerMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      targetX = e.clientX - r.left;
      targetY = e.clientY - r.top;
    };

    const onPointerDown = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      for (let i = 0; i < 6; i++) {
        if (drops.length >= maxDrops) drops.shift();
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
        const speed = 4 + Math.random() * 5.5;
        drops.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 6 + Math.random() * 6,
          life: 1,
        });
      }
    };

    window.addEventListener('resize', onResize);
    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerdown', onPointerDown);

    const tick = () => {
      time += 0.08;
      orbX += (targetX - orbX) * 0.14;
      orbY += (targetY - orbY) * 0.14;

      if (orbRef.current) {
        orbRef.current.setAttribute('cx', orbX.toFixed(1));
        orbRef.current.setAttribute('cy', orbY.toFixed(1));
      }

      // 6 writhing symbiote tentacles trailing toward pointer
      for (let i = 0; i < 6; i++) {
        const el = tentacleRefs.current[i];
        if (!el) continue;
        const baseAngle = (Math.PI * 2 * i) / 6 + time * 0.45;
        const reach = 38 + Math.sin(time * 1.4 + i) * 14;
        const tx = orbX + Math.cos(baseAngle) * reach + (targetX - orbX) * 0.42;
        const ty = orbY + Math.sin(baseAngle) * reach + (targetY - orbY) * 0.42;
        const mx = (orbX + tx) * 0.5 + Math.sin(time * 2.1 + i * 1.7) * 18;
        const my = (orbY + ty) * 0.5 + Math.cos(time * 1.9 + i * 1.3) * 18;
        el.setAttribute(
          'd',
          `M ${orbX.toFixed(1)} ${orbY.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`
        );
      }

      // Burst droplets recoil & snap back toward symbiote core
      for (let i = 0; i < maxDrops; i++) {
        const ref = burstRefs.current[i];
        const drop = drops[i];
        if (!ref) continue;
        if (!drop) {
          ref.setAttribute('r', '0');
          continue;
        }
        drop.vx = (drop.vx + (orbX - drop.x) * 0.03) * 0.88;
        drop.vy = (drop.vy + (orbY - drop.y) * 0.03) * 0.88;
        drop.x += drop.vx;
        drop.y += drop.vy;
        drop.life -= 0.018;
        if (drop.life <= 0) {
          ref.setAttribute('r', '0');
        } else {
          ref.setAttribute('cx', drop.x.toFixed(1));
          ref.setAttribute('cy', drop.y.toFixed(1));
          ref.setAttribute('r', (drop.r * drop.life).toFixed(1));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerdown', onPointerDown);
    };
  }, [trackingActive, motionTier]);

  return (
    <section
      id="act-launch"
      ref={sectionRef}
      className={`relative bg-canvas text-ink-primary py-24 md:py-32 px-6 md:px-10 overflow-hidden border-t border-hairline ${
        trackingActive ? 'cursor-none' : ''
      }`}
      data-testid="venom-cta-section"
    >
      {/* Optional interactive Venom tracking symbiote layer when toggled ON */}
      {trackingActive && motionTier !== 'reduced' && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        >
          <defs>
            <filter id={trackerFilterId}>
              <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
          <g filter={`url(#${trackerFilterId})`}>
            <circle ref={orbRef} cx="600" cy="300" r="18" fill="rgb(20, 19, 17)" />
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={`t-${i}`}
                ref={(el) => {
                  tentacleRefs.current[i] = el;
                }}
                d=""
                stroke="rgb(20, 19, 17)"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
              />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <circle
                key={`b-${i}`}
                ref={(el) => {
                  burstRefs.current[i] = el;
                }}
                cx="0"
                cy="0"
                r="0"
                fill="rgb(20, 19, 17)"
              />
            ))}
          </g>
        </svg>
      )}

      <div className="relative z-30 max-w-6xl mx-auto flex flex-col items-center text-center gap-6">
        <span className="font-mono text-xs uppercase tracking-widest text-ink-muted">
          [04 / 05] READY TO AUDIT
        </span>

        <h2 className="font-display font-bold italic uppercase tracking-[-0.04em] leading-[0.88] text-[clamp(3.2rem,10vw,6.25rem)] text-ink-primary">
          START GROUNDED
        </h2>

        <VenomButton
          label="Launch Brief-Ready"
          motionTier={motionTier}
          onClick={onOpenWorkspace}
        />

        {/* Interactive Venom Tracking Session Toggle */}
        {motionTier !== 'reduced' && (
          <div className="flex flex-col items-center gap-2 -mt-6">
            <button
              type="button"
              onClick={() => setTrackingActive((prev) => !prev)}
              data-testid="venom-tracking-toggle"
              aria-pressed={trackingActive}
              className={`inline-flex items-center gap-2 px-4 py-1.5 border font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                trackingActive
                  ? 'bg-strong text-canvas border-strong'
                  : 'bg-subtle text-ink-primary border-hairline hover:border-strong'
              }`}
            >
              {trackingActive ? (
                <>
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Release Venom Tracking</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Awaken Venom Tracking</span>
                </>
              )}
            </button>
            {trackingActive && (
              <span className="font-mono text-[11px] text-ink-secondary uppercase tracking-wider">
                Move cursor or click anywhere in this stage
              </span>
            )}
          </div>
        )}

        <p className="font-sans italic text-base md:text-lg text-ink-secondary max-w-xl leading-relaxed mt-2">
          Zero login walls. Zero OAuth integrations. Client PII scrubbed locally in your browser.
        </p>
      </div>
    </section>
  );
}
