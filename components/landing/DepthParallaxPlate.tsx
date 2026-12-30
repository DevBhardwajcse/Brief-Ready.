'use client';

import { useEffect, useRef, useState } from 'react';
import type { MotionTier } from '@/lib/types/brief';

interface DepthParallaxPlateProps {
  motionTier: MotionTier;
}

const BUCKETS = [
  {
    index: '01',
    title: 'CONFIRMED VERBATIM',
    desc: 'Every stated requirement locked to exact character offsets inside the original client message.',
    toneClass: 'bg-confirmed-bg text-confirmed-ink border-confirmed-border',
  },
  {
    index: '02',
    title: 'UNCLEAR WORDING',
    desc: 'Subjective traps like "modern", "quickly", and "simple" flagged with concrete scope-creep risk.',
    toneClass: 'bg-unclear-bg text-unclear-ink border-unclear-border',
  },
  {
    index: '03',
    title: 'MISSING 6 PILLARS',
    desc: 'Automated gap audit across Pages, Features, Context, Ownership, Deadline, and Definition of Done.',
    toneClass: 'bg-missing-bg text-missing-ink border-missing-border',
  },
  {
    index: '04',
    title: 'REFUSED ASSUMPTIONS',
    desc: 'Explicit guard listing everything the system refused to invent behind your back.',
    toneClass: 'bg-dark-elevated text-ink-on-dark border-border-dark',
  },
] as const;

function drawSpecificationCanvases(): {
  albedo: HTMLCanvasElement;
  depth: HTMLCanvasElement;
} {
  const W = 760;
  const H = 560;

  const albedo = document.createElement('canvas');
  albedo.width = W;
  albedo.height = H;
  const a = albedo.getContext('2d')!;

  const depth = document.createElement('canvas');
  depth.width = W;
  depth.height = H;
  const d = depth.getContext('2d')!;

  // Base archival paper (depth 35)
  a.fillStyle = '#F4F1EA';
  a.fillRect(0, 0, W, H);
  d.fillStyle = 'rgb(35,35,35)';
  d.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  a.strokeStyle = '#E2DDD1';
  a.lineWidth = 1;
  for (let x = 40; x < W; x += 40) {
    a.beginPath();
    a.moveTo(x, 0);
    a.lineTo(x, H);
    a.stroke();
  }
  for (let y = 40; y < H; y += 40) {
    a.beginPath();
    a.moveTo(0, y);
    a.lineTo(W, y);
    a.stroke();
  }

  // Primary document frame (depth 125)
  a.fillStyle = '#FBF9F5';
  a.fillRect(46, 44, 668, 472);
  a.strokeStyle = '#141311';
  a.lineWidth = 1.5;
  a.strokeRect(46, 44, 668, 472);
  d.fillStyle = 'rgb(125,125,125)';
  d.fillRect(46, 44, 668, 472);

  // Header metadata bar
  a.fillStyle = '#EAE5DA';
  a.fillRect(46, 44, 668, 52);
  a.strokeStyle = '#D4CEC2';
  a.lineWidth = 1;
  a.beginPath();
  a.moveTo(46, 96);
  a.lineTo(714, 96);
  a.stroke();

  a.fillStyle = '#141311';
  a.font = '600 13px monospace';
  a.fillText('SPECIFICATION PLATE · REF-042', 68, 76);

  // Elevated Readiness Stamp (depth 245)
  a.fillStyle = '#E6F0EA';
  a.fillRect(496, 56, 198, 28);
  a.strokeStyle = '#1B5E3A';
  a.lineWidth = 1;
  a.strokeRect(496, 56, 198, 28);
  a.fillStyle = '#1B5E3A';
  a.font = '600 11px monospace';
  a.fillText('100% VERIFIED QUOTE', 514, 74);
  d.fillStyle = 'rgb(245,245,245)';
  d.fillRect(496, 56, 198, 28);

  // 6-pillar telemetry strip (depth 180)
  const pillars = ['PAGES', 'FEATURES', 'CONTEXT', 'OWNER', 'DEADLINE', 'DOD'];
  const states = ['#1B5E3A', '#1B5E3A', '#9A5B13', '#9E2A2B', '#9E2A2B', '#9E2A2B'];
  const bgs = ['#E6F0EA', '#E6F0EA', '#F7EFE2', '#F8E8E8', '#F8E8E8', '#F8E8E8'];
  for (let i = 0; i < 6; i++) {
    const px = 68 + i * 105;
    a.fillStyle = bgs[i];
    a.fillRect(px, 118, 97, 46);
    a.strokeStyle = states[i];
    a.strokeRect(px, 118, 97, 46);
    a.fillStyle = '#57534E';
    a.font = '600 9px monospace';
    a.fillText(pillars[i], px + 8, 134);
    a.fillStyle = states[i];
    a.font = '600 10px monospace';
    a.fillText(i < 2 ? 'CONFIRMED' : i === 2 ? 'PARTIAL' : 'MISSING', px + 8, 152);
    d.fillStyle = i < 2 ? 'rgb(235,235,235)' : 'rgb(190,190,190)';
    d.fillRect(px, 118, 97, 46);
  }

  // Elevated Verbatim Quote Card (depth 245)
  a.fillStyle = '#F4F1EA';
  a.fillRect(68, 192, 624, 118);
  a.strokeStyle = '#1B5E3A';
  a.lineWidth = 1.5;
  a.strokeRect(68, 192, 624, 118);
  d.fillStyle = 'rgb(245,245,245)';
  d.fillRect(68, 192, 624, 118);

  a.fillStyle = '#57534E';
  a.font = '600 10px monospace';
  a.fillText('SOURCE TRANSCRIPT · OFFSET 041–128', 88, 218);
  a.fillStyle = '#141311';
  a.font = '400 15px monospace';
  a.fillText('"Build a 2-page portfolio website with', 88, 250);
  a.fillText(' Home and Contact pages."', 88, 274);

  // Highlight underline
  a.fillStyle = '#E6F0EA';
  a.fillRect(88, 282, 232, 6);
  a.fillStyle = '#1B5E3A';
  a.fillRect(88, 288, 232, 2);

  // Two side-by-side semantic plates (depth 220)
  // Ambiguity Ochre
  a.fillStyle = '#F7EFE2';
  a.fillRect(68, 332, 300, 102);
  a.strokeStyle = '#9A5B13';
  a.lineWidth = 1;
  a.strokeRect(68, 332, 300, 102);
  a.fillStyle = '#9A5B13';
  a.font = '600 10px monospace';
  a.fillText('UNCLEAR WORDING · FLAGGED', 86, 358);
  a.fillStyle = '#141311';
  a.font = '500 13px sans-serif';
  a.fillText('"modern & clean" — subjective risk', 86, 386);
  a.fillStyle = '#57534E';
  a.font = '400 12px sans-serif';
  a.fillText('Requires 2 visual reference links.', 86, 408);
  d.fillStyle = 'rgb(225,225,225)';
  d.fillRect(68, 332, 300, 102);

  // Blocking Crimson
  a.fillStyle = '#F8E8E8';
  a.fillRect(392, 332, 300, 102);
  a.strokeStyle = '#9E2A2B';
  a.lineWidth = 1;
  a.strokeRect(392, 332, 300, 102);
  a.fillStyle = '#9E2A2B';
  a.font = '600 10px monospace';
  a.fillText('BLOCKING · MISSING DEADLINE', 410, 358);
  a.fillStyle = '#141311';
  a.font = '500 13px sans-serif';
  a.fillText('No target launch date specified', 410, 386);
  a.fillStyle = '#57534E';
  a.font = '400 12px sans-serif';
  a.fillText('Excluded from readiness points.', 410, 408);
  d.fillStyle = 'rgb(245,245,245)';
  d.fillRect(392, 332, 300, 102);

  // Bottom Readiness Meter (depth 230)
  a.fillStyle = '#EAE5DA';
  a.fillRect(68, 456, 624, 36);
  a.fillStyle = '#9E2A2B';
  a.fillRect(68, 456, 118, 36);
  a.fillStyle = '#F4F1EA';
  a.font = '600 11px monospace';
  a.fillText('READINESS 18%', 80, 479);
  a.fillStyle = '#141311';
  a.font = '600 11px monospace';
  a.fillText('DO NOT CODE YET · 0 HALLUCINATIONS', 206, 479);
  d.fillStyle = 'rgb(235,235,235)';
  d.fillRect(68, 456, 624, 36);

  return { albedo, depth };
}

export default function DepthParallaxPlate({ motionTier }: DepthParallaxPlateProps) {
  const plateWrapRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const [inspectDepth, setInspectDepth] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [activeBucket, setActiveBucket] = useState<string | null>(null);
  const useCssFallback = motionTier === 'balanced' || webglFailed;

  const inspectDepthRef = useRef(inspectDepth);
  useEffect(() => {
    inspectDepthRef.current = inspectDepth;
  }, [inspectDepth]);

  useEffect(() => {
    if (motionTier === 'balanced') return;
    const wrap = plateWrapRef.current;
    const canvas = glCanvasRef.current;
    if (!wrap || !canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      powerPreference: 'default',
    });

    if (!gl) {
      const t = window.setTimeout(() => setWebglFailed(true), 0);
      return () => window.clearTimeout(t);
    }

    const { albedo, depth } = drawSpecificationCanvases();

    const vertSrc = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uAlbedo;
      uniform sampler2D uDepth;
      uniform vec2 uMouse;
      uniform float uShowDepth;
      void main() {
        float dVal = texture2D(uDepth, vUv).r;
        vec2 displacedUv = clamp(vUv + uMouse * (dVal - 0.5) * 0.042, 0.002, 0.998);
        vec3 col = texture2D(uAlbedo, displacedUv).rgb;
        float dShifted = texture2D(uDepth, displacedUv).r;
        vec3 depthGray = vec3(dShifted);
        vec3 outCol = mix(col, depthGray, uShowDepth);
        gl_FragColor = vec4(outCol, 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      const t = window.setTimeout(() => setWebglFailed(true), 0);
      return () => window.clearTimeout(t);
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const t = window.setTimeout(() => setWebglFailed(true), 0);
      return () => window.clearTimeout(t);
    }

    gl.useProgram(prog);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const makeTex = (srcCanvas: HTMLCanvasElement, unit: number) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
      return tex;
    };

    const texAlbedo = makeTex(albedo, 0);
    const texDepth = makeTex(depth, 1);

    gl.uniform1i(gl.getUniformLocation(prog, 'uAlbedo'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'uDepth'), 1);
    const uMouseLoc = gl.getUniformLocation(prog, 'uMouse');
    const uShowDepthLoc = gl.getUniformLocation(prog, 'uShowDepth');

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let depthBlend = inspectDepthRef.current ? 1 : 0;
    let isVisible = true;
    let rafId = 0;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(r.width * dpr));
      canvas.height = Math.max(240, Math.floor(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(wrap);

    const visObs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    visObs.observe(wrap);

    const handleMove = (e: PointerEvent) => {
      if (motionTier === 'reduced') return;
      const r = wrap.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      targetY = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    wrap.addEventListener('pointermove', handleMove);
    wrap.addEventListener('pointerleave', handleLeave);

    const draw = () => {
      if (isVisible) {
        curX += (targetX - curX) * 0.08;
        curY += (targetY - curY) * 0.08;
        const desiredDepth = inspectDepthRef.current ? 1 : 0;
        depthBlend += (desiredDepth - depthBlend) * 0.14;

        gl.uniform2f(uMouseLoc, curX, curY);
        gl.uniform1f(uShowDepthLoc, depthBlend);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        if (motionTier !== 'reduced') {
          const rotY = curX * 5.5;
          const rotX = -curY * 5.5;
          wrap.style.transform = `perspective(1200px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      visObs.disconnect();
      wrap.removeEventListener('pointermove', handleMove);
      wrap.removeEventListener('pointerleave', handleLeave);
      gl.deleteTexture(texAlbedo);
      gl.deleteTexture(texDepth);
      gl.deleteBuffer(quad);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [motionTier]);

  return (
    <section
      id="act-proof"
      className="bg-cinema text-ink-on-dark py-20 md:py-28 px-6 md:px-10 border-t border-border-dark"
      data-testid="depth-parallax-section"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left 40% (5 cols): 4 Grounded Buckets */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="pb-6 border-b border-border-dark">
            <span className="font-mono text-xs uppercase tracking-wider text-ink-on-dark-muted">
              [03 / 05] VERIFICATION ARCHITECTURE
            </span>
            <h2 className="font-display font-bold uppercase text-3xl md:text-5xl tracking-[-0.03em] leading-[0.95] text-ink-on-dark mt-2">
              THE 4 GROUNDED BUCKETS
            </h2>
          </div>

          <div className="divide-y divide-border-dark border-b border-border-dark">
            {BUCKETS.map((bucket) => {
              const isSelected = activeBucket === bucket.index;
              return (
                <button
                  key={bucket.index}
                  type="button"
                  onMouseEnter={() => setActiveBucket(bucket.index)}
                  onMouseLeave={() => setActiveBucket(null)}
                  onClick={() => setActiveBucket(isSelected ? null : bucket.index)}
                  className={`w-full text-left py-5 flex items-start gap-4 transition-colors cursor-pointer dark-focus ${
                    isSelected ? 'bg-dark-elevated/60 px-2 -mx-2' : ''
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-8 h-7 font-mono text-xs font-semibold border shrink-0 tabular-nums ${bucket.toneClass}`}
                  >
                    {bucket.index}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display font-bold uppercase text-base md:text-lg tracking-tight text-ink-on-dark">
                      {bucket.title}
                    </h3>
                    <p className="font-sans text-sm leading-relaxed text-ink-on-dark-muted">
                      {bucket.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 60% (7 cols): Procedural WebGL Depth Parallax Plate */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted">
              {useCssFallback ? 'CSS 3D MULTI-PLANE FALLBACK' : 'WEBGL PROCEDURAL HEIGHTMAP PARALLAX'}
            </span>
            <button
              type="button"
              onClick={() => setInspectDepth((prev) => !prev)}
              data-testid="toggle-depth-map"
              className={`px-3 py-1.5 border font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer dark-focus ${
                inspectDepth
                  ? 'bg-canvas text-ink-primary border-canvas'
                  : 'bg-viewport text-ink-on-dark border-border-dark hover:border-ink-on-dark'
              }`}
            >
              {inspectDepth ? '[MODE: INSPECT DEPTH MAP]' : '[MODE: 3D RELIEF]'}
            </button>
          </div>

          <div className="depth-plate-wrap">
            <div
              ref={plateWrapRef}
              className={`relative border border-border-dark bg-viewport aspect-[760/560] w-full overflow-hidden will-change-transform ${
                useCssFallback && motionTier !== 'reduced' ? 'animate-breathing-tilt' : ''
              }`}
            >
              {!useCssFallback ? (
                <canvas
                  ref={glCanvasRef}
                  className="w-full h-full block"
                  data-testid="depth-webgl-canvas"
                  aria-label="Interactive 3D depth-map specification plate showing verified quotes, ambiguities, and readiness score"
                />
              ) : (
                <div className="depth-plate-stack w-full h-full p-5 md:p-8 bg-canvas text-ink-primary flex flex-col justify-between">
                  <div className="depth-z-1 flex items-center justify-between border-b border-hairline pb-3">
                    <span className="font-mono text-xs uppercase font-semibold">SPEC PLATE · REF-042</span>
                    <span className="font-mono text-[11px] px-2 py-0.5 bg-confirmed-bg text-confirmed-ink border border-confirmed-border">
                      100% VERIFIED
                    </span>
                  </div>
                  <div className="depth-z-2 bg-surface border border-confirmed-ink p-4 my-3">
                    <p className="font-mono text-xs text-ink-primary">
                      &quot;Build a 2-page portfolio website with Home and Contact pages.&quot;
                    </p>
                  </div>
                  <div className="depth-z-3 grid grid-cols-2 gap-3">
                    <div className="bg-unclear-bg border border-unclear-border p-3">
                      <span className="font-mono text-[10px] text-unclear-ink block">UNCLEAR</span>
                      <span className="font-sans text-xs text-ink-primary">&quot;modern &amp; clean&quot;</span>
                    </div>
                    <div className="bg-missing-bg border border-missing-border p-3">
                      <span className="font-mono text-[10px] text-missing-ink block">BLOCKING</span>
                      <span className="font-sans text-xs text-ink-primary">No deadline date</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-on-dark-muted">
            <span>ZERO EXTERNAL IMAGES · PROCEDURAL CANVAS</span>
            <span className="tabular-nums">0 HALLUCINATIONS</span>
          </div>
        </div>
      </div>
    </section>
  );
}
