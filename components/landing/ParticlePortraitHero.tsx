'use client';

import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import type { MotionTier } from '@/lib/types/brief';

interface ParticlePortraitHeroProps {
  motionTier: MotionTier;
}

const STRIDE = 8; // x, y, vx, vy, targetX, targetY, size, baseAlpha

function samplePortraitTargets(maxCount: number, viewportW: number, viewportH: number): Float32Array {
  const off = document.createElement('canvas');
  const size = 260;
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return new Float32Array(0);

  octx.clearRect(0, 0, size, size);
  octx.fillStyle = 'rgba(237, 232, 223, 1)';
  octx.strokeStyle = 'rgba(237, 232, 223, 0.9)';

  // Stylized architectural head-and-shoulders sculptural silhouette
  // Head cranium (softly faceted)
  octx.beginPath();
  octx.ellipse(130, 88, 42, 54, 0, 0, Math.PI * 2);
  octx.fill();

  // Jaw carve & neck
  octx.fillRect(114, 134, 32, 34);

  // Subtle sculpted side-lighting shadow cutout for depth
  octx.globalCompositeOperation = 'destination-out';
  octx.beginPath();
  octx.ellipse(148, 86, 26, 40, 0.12, 0, Math.PI * 2);
  octx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  octx.fill();

  // Architectural eye-line slit
  octx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  octx.fillRect(96, 82, 68, 3);
  octx.globalCompositeOperation = 'source-over';

  // Sculpted shoulders / monolith plinth
  octx.fillStyle = 'rgba(237, 232, 223, 0.95)';
  octx.beginPath();
  octx.moveTo(42, 246);
  octx.lineTo(68, 178);
  octx.quadraticCurveTo(130, 152, 192, 178);
  octx.lineTo(218, 246);
  octx.closePath();
  octx.fill();

  // Cut subtle internal geometric gridlines across plinth
  octx.globalCompositeOperation = 'destination-out';
  octx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  for (let y = 186; y < 246; y += 14) {
    octx.fillRect(42, y, 176, 1.8);
  }
  octx.globalCompositeOperation = 'source-over';

  // Crisp wireframe caliper lines + reticle rings
  octx.strokeStyle = 'rgba(237, 232, 223, 0.72)';
  octx.lineWidth = 1.6;
  octx.beginPath();
  octx.arc(130, 118, 92, 0, Math.PI * 2);
  octx.stroke();

  octx.lineWidth = 1.2;
  octx.beginPath();
  octx.arc(130, 118, 114, -0.5, 0.9);
  octx.stroke();
  octx.beginPath();
  octx.arc(130, 118, 114, Math.PI - 0.5, Math.PI + 0.9);
  octx.stroke();

  // Crosshair calipers
  octx.beginPath();
  octx.moveTo(18, 88);
  octx.lineTo(242, 88);
  octx.moveTo(130, 12);
  octx.lineTo(130, 250);
  octx.stroke();

  // Corner brackets
  octx.lineWidth = 2;
  const br = [
    [22, 22, 1, 1],
    [238, 22, -1, 1],
    [22, 238, 1, -1],
    [238, 238, -1, -1],
  ];
  for (const [bx, by, dx, dy] of br) {
    octx.beginPath();
    octx.moveTo(bx + dx * 18, by);
    octx.lineTo(bx, by);
    octx.lineTo(bx, by + dy * 18);
    octx.stroke();
  }

  const img = octx.getImageData(0, 0, size, size).data;
  const candidates: Array<{ x: number; y: number; alpha: number }> = [];

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const idx = (y * size + x) * 4 + 3;
      const a = img[idx];
      if (a > 90) {
        candidates.push({ x, y, alpha: a / 255 });
      }
    }
  }

  // Deterministic pseudo-random shuffle so selection covers silhouette evenly
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const count = Math.min(maxCount, candidates.length);
  const buffer = new Float32Array(count * STRIDE);

  const portraitScale = Math.min(viewportW * 0.72, viewportH * 0.64, 540);
  const originX = (viewportW - portraitScale) * 0.5;
  const originY = (viewportH - portraitScale) * 0.45;

  for (let i = 0; i < count; i++) {
    const c = candidates[i];
    const tx = originX + (c.x / size) * portraitScale;
    const ty = originY + (c.y / size) * portraitScale;
    const base = i * STRIDE;
    buffer[base + 0] = tx;
    buffer[base + 1] = ty;
    buffer[base + 2] = 0;
    buffer[base + 3] = 0;
    buffer[base + 4] = tx;
    buffer[base + 5] = ty;
    buffer[base + 6] = 1.2 + rand() * 1.1; // size
    buffer[base + 7] = Math.min(1, Math.max(0.32, c.alpha * 0.92)); // baseAlpha
  }

  return buffer;
}

export default function ParticlePortraitHero({ motionTier }: ParticlePortraitHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const watermarkRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxParticles = motionTier === 'high' ? 3200 : 1000;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let buffer: Float32Array<ArrayBufferLike> = new Float32Array(0);
    let particleCount = 0;

    let mouseX = -9999;
    let mouseY = -9999;
    let normMouseX = 0;
    let wmShiftX = 0;
    let isVisible = true;
    let rafId = 0;
    let time = 0;

    const drawStatic = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'rgb(12, 11, 10)';
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < particleCount; i++) {
        const b = i * STRIDE;
        const s = buffer[b + 6];
        const a = buffer[b + 7];
        ctx.fillStyle = `rgba(237, 232, 223, ${a.toFixed(2)})`;
        ctx.fillRect(buffer[b + 4], buffer[b + 5], s, s);
      }
    };

    const rebuild = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(480, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      buffer = samplePortraitTargets(maxParticles, width, height);
      particleCount = Math.floor(buffer.length / STRIDE);
      if (motionTier === 'reduced') {
        drawStatic();
      }
    };

    rebuild();

    const resizeObs = new ResizeObserver(rebuild);
    resizeObs.observe(section);

    const visibilityObs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    visibilityObs.observe(section);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      normMouseX = (mouseX / Math.max(1, width)) * 2 - 1;
    };

    const handlePointerLeave = () => {
      mouseX = -9999;
      mouseY = -9999;
      normMouseX = 0;
    };

    section.addEventListener('pointermove', handlePointerMove);
    section.addEventListener('pointerleave', handlePointerLeave);

    if (motionTier !== 'reduced') {
      const radius = 115;
      const radiusSq = radius * radius;
      const stiffness = 0.045;
      const damping = 0.84;

      const loop = () => {
        if (isVisible) {
          time += 0.018;

          // Subtle opposite X parallax for background display typography (+/- 14px)
          const targetWm = -normMouseX * 14;
          wmShiftX += (targetWm - wmShiftX) * 0.08;
          if (watermarkRef.current) {
            watermarkRef.current.style.transform = `translate3d(${wmShiftX.toFixed(2)}px, 0, 0)`;
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = 'rgb(12, 11, 10)';
          ctx.fillRect(0, 0, width, height);

          for (let i = 0; i < particleCount; i++) {
            const b = i * STRIDE;
            let px = buffer[b + 0];
            let py = buffer[b + 1];
            let vx = buffer[b + 2];
            let vy = buffer[b + 3];
            const tx = buffer[b + 4] + Math.sin(time + i * 0.09) * 1.1;
            const ty = buffer[b + 5] + Math.cos(time * 0.85 + i * 0.07) * 1.1;

            const dx = px - mouseX;
            const dy = py - mouseY;
            const distSq = dx * dx + dy * dy;

            if (distSq < radiusSq && distSq > 0.5) {
              const dist = Math.sqrt(distSq);
              const inv = (radius - dist) / radius;
              const radial = inv * 2.4;
              const swirl = inv * 1.75;
              const nx = dx / dist;
              const ny = dy / dist;
              vx += nx * radial - ny * swirl;
              vy += ny * radial + nx * swirl;
            }

            vx += (tx - px) * stiffness;
            vy += (ty - py) * stiffness;
            vx *= damping;
            vy *= damping;
            px += vx;
            py += vy;

            buffer[b + 0] = px;
            buffer[b + 1] = py;
            buffer[b + 2] = vx;
            buffer[b + 3] = vy;

            const s = buffer[b + 6];
            const a = buffer[b + 7];
            ctx.fillStyle = `rgba(237, 232, 223, ${a.toFixed(2)})`;
            ctx.fillRect(px, py, s, s);
          }
        }
        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      visibilityObs.disconnect();
      section.removeEventListener('pointermove', handlePointerMove);
      section.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [motionTier]);

  const nodeLabel = motionTier === 'high' ? '3,200 NODES' : '1,000 NODES';

  return (
    <section
      id="act-hero"
      ref={sectionRef}
      className="relative min-h-screen bg-cinema text-ink-on-dark flex flex-col justify-between overflow-hidden select-none"
      data-testid="particle-hero-section"
    >
      {/* Monumental background display typography shifting opposite cursor X */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 overflow-hidden"
        aria-hidden="true"
      >
        <p
          ref={watermarkRef}
          className="font-display font-bold uppercase text-center leading-[0.88] tracking-[-0.04em] text-[clamp(3.2rem,11vw,9.5rem)] will-change-transform"
          style={{ color: 'rgb(36, 34, 30)' }}
        >
          NEVER
          <br />
          ASSUME SCOPE
        </p>
      </div>

      {/* Full-bleed interactive particle canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block cursor-crosshair"
        data-testid="particle-portrait-canvas"
        aria-label="Interactive bone-white particle portrait representing grounded scope extraction"
      />

      {/* Top spacer below floating nav */}
      <div className="relative z-10 h-24 px-6 md:px-10 pt-24 flex items-center justify-between pointer-events-none">
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted">
          SCULPTURAL FIELD · {nodeLabel}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted hidden sm:inline">
          {motionTier === 'reduced' ? 'STATIC MODE' : 'MOVE CURSOR TO SWIRL'}
        </span>
      </div>

      {/* Bottom framing copy */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-10 pb-10 pt-6 border-t border-border-dark flex flex-col md:flex-row md:items-end justify-between gap-6 pointer-events-none">
        <p className="font-sans text-base md:text-lg text-ink-on-dark max-w-md leading-relaxed text-pretty">
          Brief-Ready reads between client lines. It quotes what was said, and flags what was never decided.
        </p>
        <a
          href="#act-ascii"
          className="pointer-events-auto inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-on-dark-muted hover:text-ink-on-dark transition-colors tabular-nums dark-focus"
        >
          <span>[01 / 05] SCROLL TO DISSOLVE</span>
          <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
        </a>
      </div>
    </section>
  );
}
