'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useMotionProfile } from './hooks/useMotionProfile';
import LandingNav from './LandingNav';
import ParticlePortraitHero from './ParticlePortraitHero';
import LiquidTransitionBand from './LiquidTransitionBand';
import AsciiMotionStage from './AsciiMotionStage';
import DepthParallaxPlate from './DepthParallaxPlate';
import VenomCtaSection from './VenomCtaSection';

export default function LandingPage() {
  const router = useRouter();
  const { tier, manualReduced, toggleReduced } = useMotionProfile();

  // Navigating to /app completely unmounts LandingPage and cancels every RAF/Observer/WebGL context.
  const handleOpenWorkspace = () => {
    router.push('/app');
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-cinema">
      <LandingNav
        motionTier={tier}
        manualReduced={manualReduced}
        onToggleMotion={toggleReduced}
        onOpenWorkspace={handleOpenWorkspace}
      />

      <main>
        {/* ACT 1 — Interactive Particle Portrait Hero */}
        <ParticlePortraitHero motionTier={tier} />

        {/* Transition 1 -> 2: Liquid Distortion Melter (Obsidian -> Archival Paper) */}
        <LiquidTransitionBand
          fromColor="rgb(12, 11, 10)"
          toColor="rgb(244, 241, 234)"
          motionTier={tier}
        />

        {/* ACT 2 — Frame-by-Frame ASCII Animation Editorial Stage */}
        <AsciiMotionStage motionTier={tier} onOpenWorkspace={handleOpenWorkspace} />

        {/* Transition 2 -> 3: Liquid Distortion Melter (Archival Paper -> Obsidian) */}
        <LiquidTransitionBand
          fromColor="rgb(244, 241, 234)"
          toColor="rgb(12, 11, 10)"
          motionTier={tier}
          flip
        />

        {/* ACT 3 — 3D Depth-Map Parallax Specification Plate */}
        <DepthParallaxPlate motionTier={tier} />

        {/* ACT 4 — Venom Action Stage & Interactive Tracking Session */}
        <VenomCtaSection motionTier={tier} onOpenWorkspace={handleOpenWorkspace} />
      </main>

      {/* ACT 5 — Minimal Editorial Footer */}
      <footer className="bg-canvas text-ink-primary border-t border-hairline px-6 md:px-10 py-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-mono text-xs uppercase tracking-widest font-semibold text-ink-primary">
            BRIEF-READY
          </span>
          <span className="font-mono text-[11px] md:text-xs text-ink-secondary text-center">
            Stateless Proxy · Reversible Local PII Scrub · Deterministic Quote Verifier
          </span>
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-ink-primary hover:underline whitespace-nowrap"
          >
            <span>Enter Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </footer>
    </div>
  );
}
