'use client';

import Link from 'next/link';
import type { MotionTier } from '@/lib/types/brief';

interface LandingNavProps {
  motionTier: MotionTier;
  manualReduced: boolean;
  onToggleMotion: () => void;
  onOpenWorkspace: () => void;
}

export default function LandingNav({
  motionTier,
  manualReduced,
  onToggleMotion,
  onOpenWorkspace,
}: LandingNavProps) {
  const isReduced = motionTier === 'reduced' || manualReduced;

  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-max max-w-[95vw]">
      <nav
        aria-label="Landing navigation"
        className="flex items-center gap-4 md:gap-6 px-3.5 md:px-5 py-2 bg-viewport border border-border-dark rounded-full"
      >
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="inline-block w-2 h-2 rounded-full bg-confirmed-ink shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] md:text-xs text-ink-on-dark tracking-wider uppercase whitespace-nowrap">
            BRIEF-READY · 0% HALLUCINATION
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-5 border-l border-border-dark pl-5">
          <a
            href="#act-hero"
            className="font-sans text-xs font-medium text-ink-on-dark-muted hover:text-ink-on-dark transition-colors whitespace-nowrap dark-focus"
          >
            Hero
          </a>
          <a
            href="#act-ascii"
            className="font-sans text-xs font-medium text-ink-on-dark-muted hover:text-ink-on-dark transition-colors whitespace-nowrap dark-focus"
          >
            ASCII Engine
          </a>
          <a
            href="#act-proof"
            className="font-sans text-xs font-medium text-ink-on-dark-muted hover:text-ink-on-dark transition-colors whitespace-nowrap dark-focus"
          >
            3D Proof
          </a>
          <a
            href="#act-launch"
            className="font-sans text-xs font-medium text-ink-on-dark-muted hover:text-ink-on-dark transition-colors whitespace-nowrap dark-focus"
          >
            Launch
          </a>
        </div>

        <div className="flex items-center gap-2 shrink-0 border-l border-border-dark pl-3 md:pl-4">
          <button
            type="button"
            onClick={onToggleMotion}
            className="hidden sm:inline-flex items-center px-2.5 py-1 border border-border-dark text-ink-on-dark-muted hover:text-ink-on-dark hover:border-ink-on-dark-muted font-mono text-[11px] tracking-wide uppercase rounded-full transition-colors whitespace-nowrap cursor-pointer dark-focus"
            aria-pressed={isReduced}
          >
            {isReduced ? 'MOTION: REDUCED' : 'MOTION: ON'}
          </button>

          <Link
            href="/app"
            onClick={(e) => {
              e.preventDefault();
              onOpenWorkspace();
            }}
            className="inline-flex items-center justify-center px-3.5 md:px-4 py-1.5 bg-canvas text-ink-primary font-sans text-xs font-semibold rounded-full hover:bg-subtle transition-colors whitespace-nowrap shrink-0 dark-focus"
          >
            Open Workspace
          </Link>
        </div>
      </nav>
    </header>
  );
}
