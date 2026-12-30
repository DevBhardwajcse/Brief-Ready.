'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Loader2, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { scanGenericHallucinations } from '@/lib/utils/hallucinationDiff';
import type { AuditedBriefState, ReadinessResult } from '@/lib/types/brief';

interface GenericCompareTabProps {
  rawText: string;
  followUpText: string;
  audit: AuditedBriefState;
  readiness: ReadinessResult;
  genericText: string | null;
  isLoading: boolean;
  error: string | null;
  onRunCompare: () => void;
}

export function GenericCompareTab({
  rawText,
  followUpText,
  audit,
  readiness,
  genericText,
  isLoading,
  error,
  onRunCompare,
}: GenericCompareTabProps) {
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (!genericText && !isLoading && !error && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      onRunCompare();
    }
  }, [genericText, isLoading, error, onRunCompare]);

  const combinedSource = `${rawText}\n${followUpText}`.trim();

  const diffResult = useMemo(
    () =>
      genericText
        ? scanGenericHallucinations(genericText, combinedSource)
        : null,
    [genericText, combinedSource]
  );

  return (
    <div className="space-y-4">
      {/* Header + Re-run */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-surface px-3.5 py-2.5">
        <div>
          <h3 className="font-display text-sm font-bold tracking-[0.04em] text-ink-primary uppercase">
            Generic AI vs. Brief-Ready
          </h3>
          <p className="text-[11px] text-ink-secondary">
            Side-by-side comparison exposing unconfirmed features a standard AI
            prompt silently invents.
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={onRunCompare}
          className="flex items-center gap-1.5 border border-strong bg-canvas px-3 py-1.5 font-mono text-[10px] font-semibold text-ink-primary uppercase hover:bg-subtle disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          Re-Run Comparison
        </button>
      </div>

      {/* 3-Metric Scoreboard Strip */}
      <div className="grid grid-cols-1 border border-hairline bg-surface sm:grid-cols-3">
        <div className="border-b border-hairline p-3.5 sm:border-b-0 sm:border-r">
          <p className="font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
            Unverified Assumptions Invented
          </p>
          <div className="mt-1.5 flex items-baseline gap-3 font-mono">
            <span className="text-lg font-bold text-missing-ink">
              {diffResult ? diffResult.inventedCount : '—'}
            </span>
            <span className="text-[11px] text-ink-muted">vs</span>
            <span className="text-lg font-bold text-confirmed-ink">0</span>
          </div>
          <p className="mt-0.5 font-mono text-[9px] text-ink-muted uppercase">
            Generic AI vs Brief-Ready
          </p>
        </div>

        <div className="border-b border-hairline p-3.5 sm:border-b-0 sm:border-r">
          <p className="font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
            Missing Kickoff Decisions Exposed
          </p>
          <div className="mt-1.5 flex items-baseline gap-3 font-mono">
            <span className="text-lg font-bold text-missing-ink">0</span>
            <span className="text-[11px] text-ink-muted">vs</span>
            <span className="text-lg font-bold text-confirmed-ink">
              {audit.missingDecisions.length}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[9px] text-ink-muted uppercase">
            Generic AI vs Brief-Ready
          </p>
        </div>

        <div className="p-3.5">
          <p className="font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
            Verbatim Quote Traceability
          </p>
          <div className="mt-1.5 flex items-baseline gap-3 font-mono">
            <span className="text-lg font-bold text-missing-ink">0%</span>
            <span className="text-[11px] text-ink-muted">vs</span>
            <span className="text-lg font-bold text-confirmed-ink">
              {readiness.integrityPercent}%
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[9px] text-ink-muted uppercase">
            Generic AI vs Brief-Ready
          </p>
        </div>
      </div>

      {/* Side-by-Side Columns */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Left: Generic AI Unconstrained Output */}
        <section className="flex flex-col border border-missing-border bg-surface">
          <div className="flex items-center justify-between border-b border-missing-border bg-missing-bg px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.08em] text-missing-ink uppercase">
              <ShieldAlert className="h-3.5 w-3.5" />
              Generic AI Output (Unconstrained)
            </span>
            {diffResult && diffResult.inventedCount > 0 && (
              <span className="font-mono text-[10px] font-semibold text-missing-ink">
                {diffResult.inventedCount} FLAGGED
              </span>
            )}
          </div>

          <div className="flex-1 p-4">
            {isLoading ? (
              <div className="flex items-center gap-2 py-8 font-mono text-xs text-ink-secondary">
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating unconstrained comparison...
              </div>
            ) : error ? (
              <div className="border border-missing-border bg-missing-bg p-3 text-xs text-missing-ink">
                {error}
              </div>
            ) : diffResult ? (
              <div className="whitespace-pre-wrap break-words font-sans text-[12px] leading-[1.7] text-ink-primary">
                {diffResult.segments.map((seg, idx) =>
                  seg.invented ? (
                    <span
                      key={idx}
                      className="inline-flex flex-wrap items-center gap-1 border border-missing-border bg-missing-bg px-1 py-0.5 text-missing-ink"
                    >
                      <span className="font-medium underline decoration-missing-ink">
                        {seg.text}
                      </span>
                      <span className="bg-missing-ink px-1 py-0 font-mono text-[8px] font-bold tracking-[0.06em] text-surface uppercase">
                        INVENTED BY AI
                      </span>
                    </span>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">
                Click &ldquo;Re-Run Comparison&rdquo; to inspect what a standard AI
                writes for this same request.
              </p>
            )}
          </div>
        </section>

        {/* Right: Brief-Ready Grounded Summary */}
        <section className="flex flex-col border border-confirmed-border bg-surface">
          <div className="flex items-center justify-between border-b border-confirmed-border bg-confirmed-bg px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.08em] text-confirmed-ink uppercase">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Brief-Ready Grounded Audit
            </span>
            <span className="font-mono text-[10px] font-semibold text-confirmed-ink">
              {readiness.score}% READY
            </span>
          </div>

          <div className="space-y-4 p-4 text-xs">
            <div>
              <p className="font-mono text-[10px] font-semibold text-confirmed-ink uppercase">
                Confirmed Facts Quoted Verbatim (
                {audit.confirmedRequirements.filter((r) => r.verified).length})
              </p>
              {audit.confirmedRequirements.length === 0 ? (
                <p className="mt-1 text-ink-muted">
                  Refused to invent unconfirmed requirements.
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1.5">
                  {audit.confirmedRequirements.slice(0, 6).map((r) => (
                    <li
                      key={r.id}
                      className="border-l-2 border-confirmed-ink pl-2.5 text-ink-primary"
                    >
                      {r.statement}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold text-unclear-ink uppercase">
                Unclear Phrases Flagged ({audit.unclearWording.length})
              </p>
              {audit.unclearWording.length === 0 ? (
                <p className="mt-1 text-ink-muted">None flagged.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {audit.unclearWording.slice(0, 5).map((u) => (
                    <li
                      key={u.id}
                      className="font-mono text-[11px] text-unclear-ink"
                    >
                      &ldquo;{u.source_quote}&rdquo;
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold text-missing-ink uppercase">
                Missing Kickoff Decisions Exposed (
                {audit.missingDecisions.length})
              </p>
              <ul className="mt-1.5 space-y-1">
                {audit.missingDecisions.slice(0, 6).map((m) => (
                  <li key={m.id} className="text-ink-primary">
                    <span className="font-mono text-[10px] font-semibold uppercase text-missing-ink">
                      [{m.pillar}]
                    </span>{' '}
                    {m.gap_title}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-hairline bg-subtle p-2.5">
              <p className="font-mono text-[10px] font-semibold text-ink-primary uppercase">
                Refused Assumptions ({audit.refusedAssumptions.length})
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary">
                {audit.refusedAssumptions.slice(0, 3).join(' · ')}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
