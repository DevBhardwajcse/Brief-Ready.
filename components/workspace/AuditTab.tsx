'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Plus,
  Quote,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { PillarStrip } from './PillarStrip';
import {
  KICKOFF_PILLARS,
  PILLAR_LABELS,
  type AuditedBriefState,
  type KickoffPillar,
  type ReadinessResult,
  type ScopeDelta,
} from '@/lib/types/brief';

interface AuditTabProps {
  audit: AuditedBriefState;
  readiness: ReadinessResult;
  scopeDelta: ScopeDelta | null;
  selectedPillar: KickoffPillar | null;
  onSelectPillar: (pillar: KickoffPillar | null) => void;
  activeHighlightId: string | null;
  onJumpToEvidence: (itemId: string) => void;
  onUpdateConfirmedStatement: (id: string, statement: string) => void;
  onDeleteConfirmed: (id: string) => void;
  onAddConfirmed: (pillar: KickoffPillar, statement: string) => void;
  onPromoteAmbiguity: (id: string, pillar: KickoffPillar, clarifiedStatement: string) => void;
  onDismissAmbiguity: (id: string) => void;
  onRecordMissingDecision: (id: string, decisionText: string) => void;
}

export function AuditTab({
  audit,
  readiness,
  scopeDelta,
  selectedPillar,
  onSelectPillar,
  activeHighlightId,
  onJumpToEvidence,
  onUpdateConfirmedStatement,
  onDeleteConfirmed,
  onAddConfirmed,
  onPromoteAmbiguity,
  onDismissAmbiguity,
  onRecordMissingDecision,
}: AuditTabProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [addingReq, setAddingReq] = useState(false);
  const [newReqPillar, setNewReqPillar] = useState<KickoffPillar>('Features');
  const [newReqText, setNewReqText] = useState('');

  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [promotePillar, setPromotePillar] = useState<KickoffPillar>('Features');
  const [promoteText, setPromoteText] = useState('');

  const [recordingGapId, setRecordingGapId] = useState<string | null>(null);
  const [recordText, setRecordText] = useState('');

  // Scroll right-pane card into view when left-pane evidence span is clicked
  useEffect(() => {
    if (!activeHighlightId || !containerRef.current) return;
    const card = containerRef.current.querySelector<HTMLElement>(
      `[data-audit-card-id="${activeHighlightId}"]`
    );
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeHighlightId]);

  const filteredConfirmed = selectedPillar
    ? audit.confirmedRequirements.filter((r) => r.pillar === selectedPillar)
    : audit.confirmedRequirements;

  const filteredMissing = selectedPillar
    ? audit.missingDecisions.filter((m) => m.pillar === selectedPillar)
    : audit.missingDecisions;

  const unverifiedCount =
    audit.confirmedRequirements.filter((r) => !r.verified && !r.manuallyAdded)
      .length + audit.unclearWording.filter((u) => !u.verified).length;

  return (
    <div ref={containerRef} className="space-y-5">
      {/* Grounding Integrity Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-surface px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-ink-primary uppercase">
            VERBATIM INTEGRITY: {readiness.verifiedQuotesCount}/
            {readiness.totalQuotesCount} QUOTES VERIFIED (
            {readiness.integrityPercent}%)
          </span>
          {unverifiedCount > 0 && (
            <span className="border border-missing-border bg-missing-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-missing-ink uppercase">
              {unverifiedCount} UNVERIFIED EXCLUDED
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
          {audit.deepAuditUsed && (
            <span className="border border-hairline bg-subtle px-1.5 py-0.5 text-ink-primary uppercase">
              Deep Audit
            </span>
          )}
          {typeof audit.latencyMs === 'number' && (
            <span className="tabular-nums">
              {(audit.latencyMs / 1000).toFixed(1)}s
            </span>
          )}
          <span>{readiness.confirmedPillarsCount}/6 Pillars Confirmed</span>
        </div>
      </div>

      {/* Scope Delta Banner after Follow-Up Re-Audit */}
      {scopeDelta && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-confirmed-border bg-confirmed-bg px-3.5 py-2.5 text-confirmed-ink">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] uppercase">
            SCOPE IMPROVED: {scopeDelta.previousScore}% -&gt;{' '}
            {scopeDelta.newScore}% (
            {scopeDelta.delta >= 0 ? `+${scopeDelta.delta}%` : `${scopeDelta.delta}%`}
            ) · {scopeDelta.pillarsResolved} PILLAR
            {scopeDelta.pillarsResolved === 1 ? '' : 'S'} RESOLVED
          </span>
          <span className="font-mono text-[10px]">
            {scopeDelta.previousConfirmedPillars} -&gt;{' '}
            {scopeDelta.newConfirmedPillars} confirmed
          </span>
        </div>
      )}

      {/* Executive Summary */}
      <div className="border border-hairline bg-surface p-3.5">
        <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
          Grounded Summary
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-primary">
          {audit.projectSummary}
        </p>
      </div>

      {/* 6 Kickoff Pillars Strip */}
      <PillarStrip
        pillars={readiness.pillars}
        selectedPillar={selectedPillar}
        onSelectPillar={onSelectPillar}
      />

      {/* Bucket 1: Confirmed Requirements */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-confirmed-border pb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-confirmed-ink" />
            <h3 className="font-display text-sm font-bold tracking-[0.04em] text-ink-primary uppercase">
              1. Confirmed Requirements ({filteredConfirmed.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setAddingReq((prev) => !prev);
              setNewReqPillar(selectedPillar ?? 'Features');
            }}
            className="flex items-center gap-1 border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] font-medium text-ink-primary hover:border-strong"
          >
            <Plus className="h-3 w-3" />
            Add Confirmed Requirement
          </button>
        </div>

        {addingReq && (
          <div className="border border-strong bg-surface p-3 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="new-req-pillar"
                className="font-mono text-[10px] text-ink-muted uppercase"
              >
                Pillar
              </label>
              <select
                id="new-req-pillar"
                value={newReqPillar}
                onChange={(e) => setNewReqPillar(e.target.value as KickoffPillar)}
                className="h-8 border border-hairline bg-canvas px-2 font-mono text-[11px] text-ink-primary"
              >
                {KICKOFF_PILLARS.map((p) => (
                  <option key={p} value={p}>
                    {PILLAR_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={newReqText}
              onChange={(e) => setNewReqText(e.target.value)}
              placeholder="Write the confirmed requirement statement..."
              className="h-9 w-full border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-strong"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!newReqText.trim()) return;
                  onAddConfirmed(newReqPillar, newReqText.trim());
                  setNewReqText('');
                  setAddingReq(false);
                }}
                className="border border-strong bg-strong px-3 py-1 font-mono text-[10px] font-semibold text-surface uppercase"
              >
                Save Requirement
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingReq(false);
                  setNewReqText('');
                }}
                className="border border-hairline bg-canvas px-3 py-1 font-mono text-[10px] text-ink-secondary uppercase"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {filteredConfirmed.length === 0 ? (
          <div className="border border-hairline bg-surface p-4 text-xs text-ink-muted">
            No verified requirements confirmed yet
            {selectedPillar ? ` for ${PILLAR_LABELS[selectedPillar]}` : ''}.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredConfirmed.map((req) => {
              const isActive = activeHighlightId === req.id;
              const isUnverified = !req.verified && !req.manuallyAdded;

              return (
                <article
                  key={req.id}
                  data-audit-card-id={req.id}
                  className={`border p-3 transition-colors ${
                    isActive
                      ? 'border-strong bg-confirmed-bg'
                      : isUnverified
                        ? 'border-missing-border bg-missing-bg'
                        : 'border-hairline bg-surface'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-primary uppercase">
                        {PILLAR_LABELS[req.pillar]}
                      </span>
                      <span className="border border-hairline bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary uppercase">
                        {req.source_message === 'followup'
                          ? 'CLIENT REPLY'
                          : 'MSG 1'}
                      </span>
                      {req.manuallyAdded ? (
                        <span className="border border-confirmed-border bg-confirmed-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-confirmed-ink uppercase">
                          MANUAL
                        </span>
                      ) : req.verified ? (
                        <span className="border border-confirmed-border bg-confirmed-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-confirmed-ink uppercase">
                          VERIFIED
                        </span>
                      ) : (
                        <span className="border border-missing-ink bg-missing-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-missing-ink uppercase">
                          UNVERIFIED INFERENCE — EXCLUDED FROM SCORE
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteConfirmed(req.id)}
                      className="p-1 text-ink-muted hover:text-missing-ink"
                      aria-label="Delete confirmed requirement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={req.statement}
                    onChange={(e) =>
                      onUpdateConfirmedStatement(req.id, e.target.value)
                    }
                    aria-label="Edit confirmed requirement statement"
                    className="mt-2 w-full border border-transparent bg-transparent px-1 py-0.5 text-[13px] font-medium text-ink-primary hover:border-hairline focus:border-strong focus:bg-canvas"
                  />

                  {req.source_quote && (
                    <button
                      type="button"
                      disabled={!req.verified}
                      onClick={() => onJumpToEvidence(req.id)}
                      className={`mt-2 flex max-w-full items-start gap-1.5 border px-2 py-1 text-left font-mono text-[11px] ${
                        req.verified
                          ? 'border-confirmed-border bg-confirmed-bg text-confirmed-ink hover:border-confirmed-ink'
                          : 'border-missing-border bg-missing-bg text-missing-ink cursor-default'
                      }`}
                    >
                      <Quote className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className="break-words">&ldquo;{req.source_quote}&rdquo;</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bucket 2: Unclear Wording */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 border-b border-unclear-border pb-2">
          <AlertTriangle className="h-4 w-4 text-unclear-ink" />
          <h3 className="font-display text-sm font-bold tracking-[0.04em] text-ink-primary uppercase">
            2. Unclear Wording ({audit.unclearWording.length})
          </h3>
        </div>

        {audit.unclearWording.length === 0 ? (
          <div className="border border-hairline bg-surface p-4 text-xs text-ink-muted">
            No unresolved vague phrases detected.
          </div>
        ) : (
          <div className="space-y-2">
            {audit.unclearWording.map((amb) => {
              const isActive = activeHighlightId === amb.id;
              const isPromoting = promotingId === amb.id;

              return (
                <article
                  key={amb.id}
                  data-audit-card-id={amb.id}
                  className={`border p-3 ${
                    isActive
                      ? 'border-strong bg-unclear-bg'
                      : 'border-unclear-border bg-surface'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <button
                      type="button"
                      disabled={!amb.verified}
                      onClick={() => onJumpToEvidence(amb.id)}
                      className={`flex max-w-full items-start gap-1.5 border px-2 py-1 text-left font-mono text-[11px] ${
                        amb.verified
                          ? 'border-unclear-border bg-unclear-bg text-unclear-ink hover:border-unclear-ink'
                          : 'border-missing-border bg-missing-bg text-missing-ink cursor-default'
                      }`}
                    >
                      <Quote className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className="break-words">&ldquo;{amb.source_quote}&rdquo;</span>
                    </button>

                    <span
                      className={`border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        amb.verified
                          ? 'border-unclear-border bg-unclear-bg text-unclear-ink'
                          : 'border-missing-border bg-missing-bg text-missing-ink'
                      }`}
                    >
                      {amb.verified ? 'VERIFIED' : 'UNVERIFIED'}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-ink-primary">
                    <span className="font-mono text-[10px] font-semibold text-unclear-ink uppercase">
                      Scope-Creep Risk:{' '}
                    </span>
                    {amb.risk_reason}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted uppercase">
                      Clarify:{' '}
                    </span>
                    {amb.suggested_clarification}
                  </p>

                  {isPromoting ? (
                    <div className="mt-3 space-y-2 border-t border-hairline pt-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] text-ink-muted uppercase">
                          Assign Pillar:
                        </span>
                        <select
                          value={promotePillar}
                          onChange={(e) =>
                            setPromotePillar(e.target.value as KickoffPillar)
                          }
                          className="h-7 border border-hairline bg-canvas px-2 font-mono text-[10px] text-ink-primary"
                        >
                          {KICKOFF_PILLARS.map((p) => (
                            <option key={p} value={p}>
                              {PILLAR_LABELS[p]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={promoteText}
                        onChange={(e) => setPromoteText(e.target.value)}
                        placeholder="Write the agreed measurable requirement..."
                        className="h-8 w-full border border-hairline bg-canvas px-2.5 text-xs text-ink-primary focus:border-strong"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!promoteText.trim()) return;
                            onPromoteAmbiguity(
                              amb.id,
                              promotePillar,
                              promoteText.trim()
                            );
                            setPromotingId(null);
                            setPromoteText('');
                          }}
                          className="flex items-center gap-1 border border-confirmed-ink bg-confirmed-bg px-2.5 py-1 font-mono text-[10px] font-semibold text-confirmed-ink uppercase"
                        >
                          <Check className="h-3 w-3" />
                          Confirm &amp; Promote
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPromotingId(null);
                            setPromoteText('');
                          }}
                          className="border border-hairline bg-canvas px-2.5 py-1 font-mono text-[10px] text-ink-secondary uppercase"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPromotingId(amb.id);
                          setPromotePillar(selectedPillar ?? 'Features');
                          setPromoteText('');
                        }}
                        className="border border-strong bg-canvas px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-primary uppercase hover:bg-subtle"
                      >
                        Resolve and Promote to Confirmed
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissAmbiguity(amb.id)}
                        className="flex items-center gap-1 px-2 py-1 font-mono text-[10px] text-ink-muted hover:text-ink-primary"
                      >
                        <X className="h-3 w-3" />
                        Dismiss
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bucket 3: Missing Decisions */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 border-b border-missing-border pb-2">
          <ShieldAlert className="h-4 w-4 text-missing-ink" />
          <h3 className="font-display text-sm font-bold tracking-[0.04em] text-ink-primary uppercase">
            3. Missing Decisions ({filteredMissing.length})
          </h3>
        </div>

        {filteredMissing.length === 0 ? (
          <div className="border border-confirmed-border bg-confirmed-bg p-4 text-xs text-confirmed-ink">
            All kickoff decisions are accounted for
            {selectedPillar ? ` in ${PILLAR_LABELS[selectedPillar]}` : ''}.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMissing.map((gap) => {
              const isRecording = recordingGapId === gap.id;
              return (
                <article
                  key={gap.id}
                  className="border border-hairline bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        gap.severity === 'blocking'
                          ? 'border-missing-ink bg-missing-bg text-missing-ink'
                          : 'border-unclear-border bg-unclear-bg text-unclear-ink'
                      }`}
                    >
                      {gap.severity}
                    </span>
                    <span className="border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-primary uppercase">
                      {PILLAR_LABELS[gap.pillar]}
                    </span>
                  </div>

                  <h4 className="mt-2 font-display text-[13px] font-bold text-ink-primary">
                    {gap.gap_title}
                  </h4>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {gap.impact}
                  </p>

                  {isRecording ? (
                    <div className="mt-3 space-y-2 border-t border-hairline pt-2.5">
                      <input
                        type="text"
                        value={recordText}
                        onChange={(e) => setRecordText(e.target.value)}
                        placeholder={`Record the client's decision for ${PILLAR_LABELS[gap.pillar]}...`}
                        className="h-8 w-full border border-hairline bg-canvas px-2.5 text-xs text-ink-primary focus:border-strong"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!recordText.trim()) return;
                            onRecordMissingDecision(gap.id, recordText.trim());
                            setRecordingGapId(null);
                            setRecordText('');
                          }}
                          className="border border-strong bg-strong px-2.5 py-1 font-mono text-[10px] font-semibold text-surface uppercase"
                        >
                          Save Decision
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRecordingGapId(null);
                            setRecordText('');
                          }}
                          className="border border-hairline bg-canvas px-2.5 py-1 font-mono text-[10px] text-ink-secondary uppercase"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRecordingGapId(gap.id);
                        setRecordText('');
                      }}
                      className="mt-2.5 border border-strong bg-canvas px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-primary uppercase hover:bg-subtle"
                    >
                      Record Decision
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bucket 4: Refused Assumptions Guard */}
      <section className="border border-hairline bg-subtle p-4">
        <h3 className="font-mono text-[11px] font-bold tracking-[0.1em] text-ink-primary uppercase">
          ANTI-HALLUCINATION GUARD — ITEMS INTENTIONALLY EXCLUDED FROM SCOPE
        </h3>
        <p className="mt-1 text-xs text-ink-secondary">
          Common assumptions Brief-Ready refused to invent because the client did
          not explicitly request them.
        </p>
        <ul className="mt-3 space-y-1.5">
          {audit.refusedAssumptions.map((item, idx) => (
            <li
              key={`${idx}-${item.slice(0, 16)}`}
              className="flex items-start gap-2 text-xs text-ink-primary"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-ink-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
