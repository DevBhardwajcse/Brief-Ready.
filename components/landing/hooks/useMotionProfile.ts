'use client';

import { useEffect, useState } from 'react';
import type { MotionTier } from '@/lib/types/brief';

export interface MotionProfile {
  tier: MotionTier;
  isTouch: boolean;
  isSmallScreen: boolean;
  manualReduced: boolean;
  systemReduced: boolean;
  toggleReduced: () => void;
}

export function useMotionProfile(): MotionProfile {
  const [systemReduced, setSystemReduced] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [lowCores, setLowCores] = useState(false);
  const [manualReduced, setManualReduced] = useState(false);

  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');

    const sync = () => {
      setSystemReduced(reducedQuery.matches);
      setIsTouch(coarseQuery.matches);
      setIsSmallScreen(window.innerWidth < 768);
      const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
      setLowCores(cores <= 4);
    };

    sync();
    reducedQuery.addEventListener('change', sync);
    coarseQuery.addEventListener('change', sync);
    window.addEventListener('resize', sync);

    return () => {
      reducedQuery.removeEventListener('change', sync);
      coarseQuery.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  const tier: MotionTier =
    manualReduced || systemReduced
      ? 'reduced'
      : isTouch || isSmallScreen || lowCores
        ? 'balanced'
        : 'high';

  return {
    tier,
    isTouch,
    isSmallScreen,
    manualReduced,
    systemReduced,
    toggleReduced: () => setManualReduced((prev) => !prev),
  };
}
