'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pause, Play } from 'lucide-react';
import type { MotionTier } from '@/lib/types/brief';

interface AsciiMotionStageProps {
  motionTier: MotionTier;
  onOpenWorkspace: () => void;
}

const COLS = 92;
const ROWS = 34;
const ASCII_RAMP = ' .:-=+*%@';
const TOTAL_PHASES = 12;

function getPhaseCallout(phase: number): string {
  if (phase <= 4) {
    return 'Vague client request received — 6 kickoff pillars missing';
  }
  if (phase <= 8) {
    return 'Deterministic verifier isolating exact verbatim quotes';
  }
  return 'Grounded brief compiled — 0 unverified assumptions';
}

function renderPhaseToAscii(
  offCtx: CanvasRenderingContext2D,
  phaseIndex: number, // 0..11
  subTick: number
): string {
  const w = COLS;
  const h = ROWS;
  const t = (phaseIndex + subTick * 0.25) / TOTAL_PHASES;

  offCtx.fillStyle = '#000000';
  offCtx.fillRect(0, 0, w, h);

  // Phases 01-04: Chaotic noise wave & scattered fragments
  if (phaseIndex < 4) {
    const intensity = 1 - phaseIndex * 0.1;
    offCtx.strokeStyle = `rgba(255,255,255,${(0.75 * intensity + 0.2).toFixed(2)})`;
    offCtx.lineWidth = 1.4;
    for (let wave = 0; wave < 4; wave++) {
      offCtx.beginPath();
      for (let x = 0; x < w; x += 2) {
        const y =
          h * 0.5 +
          Math.sin(x * 0.16 + wave * 1.4 + t * 14) * (6 + wave * 2.2) +
          Math.cos(x * 0.31 - t * 11 + wave) * 3.5;
        if (x === 0) offCtx.moveTo(x, y);
        else offCtx.lineTo(x, y);
      }
      offCtx.stroke();
    }
    // Scattered drifting glyph blocks representing messy messages
    offCtx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 24; i++) {
      const fx = (Math.sin(i * 12.98 + t * 9.5) * 0.5 + 0.5) * (w - 8) + 2;
      const fy = (Math.cos(i * 7.31 + t * 6.2) * 0.5 + 0.5) * (h - 6) + 2;
      offCtx.fillRect(fx, fy, (i % 4) + 2, 1.5);
    }
  } else if (phaseIndex < 8) {
    // Phases 05-08: High-contrast vertical scanning caliper beam locking onto anchors
    const scanProgress = (phaseIndex - 4 + subTick * 0.2) / 4;
    const beamX = Math.floor(8 + scanProgress * (w - 16));

    // Faint resolving grid behind beam
    offCtx.strokeStyle = 'rgba(255,255,255,0.34)';
    offCtx.lineWidth = 1;
    for (let gx = 10; gx < w - 6; gx += 12) {
      offCtx.beginPath();
      offCtx.moveTo(gx, 4);
      offCtx.lineTo(gx, h - 4);
      offCtx.stroke();
    }
    for (let gy = 5; gy < h - 3; gy += 6) {
      offCtx.beginPath();
      offCtx.moveTo(8, gy);
      offCtx.lineTo(w - 8, gy);
      offCtx.stroke();
    }

    // Bright anchor points locked left of the beam
    offCtx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let gx = 10; gx < beamX; gx += 12) {
      for (let gy = 5; gy < h - 3; gy += 6) {
        offCtx.fillRect(gx - 1.5, gy - 1.2, 3, 2.4);
      }
    }

    // Scanning caliper beam
    offCtx.fillStyle = 'rgba(255,255,255,1)';
    offCtx.fillRect(beamX - 1, 1, 3, h - 2);
    offCtx.fillStyle = 'rgba(255,255,255,0.42)';
    offCtx.fillRect(beamX - 5, 2, 11, h - 4);

    // Subtle remaining chaos right of beam
    offCtx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 14; i++) {
      const rx = beamX + 4 + ((i * 19 + subTick * 3) % Math.max(8, w - beamX - 8));
      const ry = ((i * 11 + phaseIndex * 5) % (h - 6)) + 3;
      offCtx.fillRect(rx, ry, 3, 1.5);
    }
  } else {
    // Phases 09-12: Rotating 3D wireframe isometric 6-pillar architectural grid cube
    const rotY = ((phaseIndex - 8) * 0.42) + subTick * 0.08 + 0.55;
    const rotX = 0.48 + Math.sin(t * Math.PI * 2) * 0.12;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = 13.5;

    const project = (x: number, y: number, z: number): [number, number] => {
      const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
      const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
      const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
      const persp = 3.6 / (3.6 + z2 * 0.45);
      return [cx + x1 * scale * persp * 1.65, cy + y2 * scale * persp * 0.85];
    };

    const vertices: Array<[number, number, number]> = [
      [-1, -1, -1],
      [1, -1, -1],
      [1, 1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ];
    const edges: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const projVerts = vertices.map(([vx, vy, vz]) => project(vx, vy, vz));
    offCtx.strokeStyle = 'rgba(255,255,255,0.95)';
    offCtx.lineWidth = 1.6;
    for (const [a, b] of edges) {
      offCtx.beginPath();
      offCtx.moveTo(projVerts[a][0], projVerts[a][1]);
      offCtx.lineTo(projVerts[b][0], projVerts[b][1]);
      offCtx.stroke();
    }

    // Internal 6-pillar vertical struts
    offCtx.strokeStyle = 'rgba(255,255,255,0.6)';
    offCtx.lineWidth = 1;
    const pillars: Array<[number, number]> = [
      [-0.5, -0.5], [0, -0.5], [0.5, -0.5],
      [-0.5, 0.5], [0, 0.5], [0.5, 0.5],
    ];
    for (const [px, pz] of pillars) {
      const top = project(px, -1, pz);
      const bot = project(px, 1, pz);
      offCtx.beginPath();
      offCtx.moveTo(top[0], top[1]);
      offCtx.lineTo(bot[0], bot[1]);
      offCtx.stroke();
    }

    // Bright vertex anchor dots
    offCtx.fillStyle = 'rgba(255,255,255,1)';
    for (const [px, py] of projVerts) {
      offCtx.fillRect(px - 1.5, py - 1.2, 3, 2.4);
    }
  }

  const data = offCtx.getImageData(0, 0, w, h).data;
  const lines: string[] = [];
  const lastIdx = ASCII_RAMP.length - 1;
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const charIdx = Math.min(lastIdx, Math.floor(lum * lastIdx));
      row += ASCII_RAMP[charIdx];
    }
    lines.push(row);
  }
  return lines.join('\n');
}

export default function AsciiMotionStage({
  motionTier,
  onOpenWorkspace,
}: AsciiMotionStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const offCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const [phase, setPhase] = useState(3); // 1..12
  const [playing, setPlaying] = useState(motionTier !== 'reduced');
  const [isScrubbing, setIsScrubbing] = useState(false);

  const drawFrame = useCallback((phaseOneBased: number, subTick: number) => {
    if (!offCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = COLS;
      c.height = ROWS;
      offCanvasRef.current = c;
      offCtxRef.current = c.getContext('2d', { willReadFrequently: true });
    }
    const ctx = offCtxRef.current;
    const pre = preRef.current;
    if (!ctx || !pre) return;
    pre.textContent = renderPhaseToAscii(ctx, Math.max(0, Math.min(11, phaseOneBased - 1)), subTick);
  }, []);

  useEffect(() => {
    drawFrame(phase, 0);
  }, [drawFrame, phase]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || motionTier === 'reduced' || !playing || isScrubbing) return;

    let isVisible = true;
    let rafId = 0;
    let lastDraw = 0;
    let subTick = 0;
    let currentPhase = phase;

    const obs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(stage);

    const frameInterval = 1000 / 24; // 24fps procedural sampling

    const tick = (now: number) => {
      if (isVisible && now - lastDraw >= frameInterval) {
        lastDraw = now;
        subTick += 1;
        drawFrame(currentPhase, subTick);
        if (subTick >= 10) {
          subTick = 0;
          currentPhase = (currentPhase % TOTAL_PHASES) + 1;
          setPhase(currentPhase);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
    };
    // Intentionally omit `phase` so React updates don't tear down the 24fps loop mid-cycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionTier, playing, isScrubbing, drawFrame]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (motionTier === 'reduced') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
    const nextPhase = Math.floor(ratio * TOTAL_PHASES) + 1;
    setIsScrubbing(true);
    setPhase(nextPhase);
    drawFrame(nextPhase, 0);
  };

  const handleMouseLeave = () => {
    setIsScrubbing(false);
  };

  const formattedPhase = `${String(phase).padStart(2, '0')}/${TOTAL_PHASES}`;

  return (
    <section
      id="act-ascii"
      className="bg-canvas text-ink-primary py-20 md:py-24 px-6 md:px-10"
      data-testid="ascii-stage-section"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Classic double-rule editorial masthead */}
        <div
          className="border-t-2 border-b border-strong py-2.5 flex flex-wrap items-center justify-between gap-4"
        >
          <span className="font-mono text-xs uppercase tracking-widest text-ink-primary font-semibold">
            BRIEF-READY SPECIFICATION
          </span>
          <span className="font-mono text-xs uppercase tracking-wider text-ink-secondary tabular-nums">
            GROUNDED SCOPING · LIVE ENGINE
          </span>
        </div>

        {/* Centerpiece dark charcoal viewport */}
        <div
          ref={stageRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative bg-viewport text-ink-on-dark border border-strong p-5 md:p-8 min-h-[460px] flex flex-col justify-between overflow-hidden cursor-ew-resize"
        >
          {/* Top overlay title & frame counter */}
          <div className="flex flex-wrap items-start justify-between gap-4 z-10">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted block mb-1">
                [02 / 05] CHAOS-TO-STRUCTURE
              </span>
              <h2 className="font-display font-bold uppercase text-3xl md:text-5xl tracking-[-0.03em] leading-[0.95] text-ink-on-dark">
                EVERY GAP EXPOSED
              </h2>
            </div>

            <div className="text-right">
              <span
                className="font-mono text-sm md:text-base text-ink-on-dark font-semibold tabular-nums block"
                data-testid="ascii-frame-counter"
              >
                {formattedPhase}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted">
                {isScrubbing ? 'MANUAL SCRUB' : playing ? '24FPS LIVE' : 'PAUSED'}
              </span>
            </div>
          </div>

          {/* Live ASCII Canvas */}
          <div className="my-4 flex items-center justify-center overflow-x-auto">
            <pre
              ref={preRef}
              className="font-mono text-[7px] sm:text-[9px] md:text-[11px] leading-[1.05] tracking-[0.04em] select-none whitespace-pre"
              style={{ color: 'rgb(234, 226, 214)' }}
              aria-label="Procedural 12-phase ASCII visualization of vague client requests resolving into a 6-pillar wireframe cube"
            />
          </div>

          {/* Pinned synchronized editorial callout */}
          <div className="flex flex-col items-center z-10 -mt-2 mb-4 pointer-events-none">
            <div className="w-1.5 h-1.5 rounded-full bg-canvas" />
            <div className="w-px h-6 bg-canvas/70" />
            <div className="bg-canvas text-ink-primary border border-strong px-4 py-1.5 text-center max-w-md">
              <span
                className="font-mono text-xs text-ink-primary"
                data-testid="ascii-callout-label"
              >
                {getPhaseCallout(phase)}
              </span>
            </div>
          </div>

          {/* Bottom controls & 12-step phase strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border-dark z-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border-dark text-ink-on-dark hover:border-ink-on-dark font-mono text-[11px] uppercase tracking-wider cursor-pointer transition-colors dark-focus"
              >
                {playing ? (
                  <>
                    <Pause className="w-3 h-3" strokeWidth={1.5} />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" strokeWidth={1.5} />
                    <span>Play</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1" role="group" aria-label="ASCII animation phase selector">
                {Array.from({ length: TOTAL_PHASES }, (_, idx) => {
                  const p = idx + 1;
                  const active = p === phase;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setPhase(p);
                        drawFrame(p, 0);
                      }}
                      aria-label={`Jump to phase ${p}`}
                      aria-pressed={active}
                      className={`h-2.5 transition-all cursor-pointer dark-focus ${
                        active
                          ? 'w-5 bg-canvas'
                          : 'w-2 bg-border-dark hover:bg-ink-on-dark-muted'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted">
              HOVER ACROSS FRAME TO SCRUB
            </span>
          </div>
        </div>

        {/* Editorial footer row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
          <p className="font-mono text-xs md:text-[13px] leading-relaxed text-ink-secondary max-w-2xl text-pretty">
            One vague line like &apos;build a modern website quickly&apos; triggers weeks of unpaid rework. Brief-Ready quotes every fact and exposes every gap before line one of code.
          </p>

          <Link
            href="/app"
            onClick={(e) => {
              e.preventDefault();
              onOpenWorkspace();
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-strong text-canvas font-sans text-xs font-semibold uppercase tracking-wider hover:bg-ink-secondary transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Live Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </section>
  );
}
