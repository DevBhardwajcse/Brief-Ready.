'use client';

import { formatClientQuestionsPlainText } from '@/lib/utils/exporters';
import type {
  AuditedBriefState,
  QuestionTone,
  ReadinessResult,
} from '@/lib/types/brief';

interface PrintBriefViewProps {
  audit: AuditedBriefState | null;
  readiness: ReadinessResult | null;
  tone: QuestionTone;
}

export function PrintBriefView({
  audit,
  readiness,
  tone,
}: PrintBriefViewProps) {
  if (!audit || !readiness) return null;

  const questionsText = formatClientQuestionsPlainText(
    audit.clientQuestions,
    tone,
    'full'
  );

  return (
    <div className="print-only mx-auto max-w-3xl bg-surface p-8 font-sans text-ink-primary">
      <div className="print-section border-b-2 border-strong pb-4">
        <p className="font-mono text-[10px] tracking-[0.14em] uppercase">
          Brief-Ready · Grounded Specification Sheet
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold">
          Project Scope Audit
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
          {audit.projectSummary}
        </p>
        <div className="mt-3 flex flex-wrap gap-6 font-mono text-[11px]">
          <span>Readiness: {readiness.score}% ({readiness.label})</span>
          <span>
            Verbatim Integrity: {readiness.verifiedQuotesCount}/
            {readiness.totalQuotesCount} ({readiness.integrityPercent}%)
          </span>
          <span>Confirmed Pillars: {readiness.confirmedPillarsCount}/6</span>
        </div>
      </div>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          6-Pillar Kickoff Status
        </h2>
        <table className="mt-2 w-full border-collapse font-mono text-[11px]">
          <thead>
            <tr className="border-b border-hairline text-left">
              <th className="py-1.5">Pillar</th>
              <th className="py-1.5">Status</th>
              <th className="py-1.5">Verified Facts</th>
              <th className="py-1.5">Blocking Gaps</th>
              <th className="py-1.5 text-right">Points</th>
            </tr>
          </thead>
          <tbody>
            {readiness.pillars.map((p) => (
              <tr key={p.pillar} className="border-b border-hairline">
                <td className="py-1.5">{p.label}</td>
                <td className="py-1.5 uppercase">{p.state}</td>
                <td className="py-1.5">{p.verifiedCount}</td>
                <td className="py-1.5">{p.blockingMissingCount}</td>
                <td className="py-1.5 text-right">{p.points}/15</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          1. Confirmed Requirements ({audit.confirmedRequirements.length})
        </h2>
        <ul className="mt-2 space-y-2 text-xs">
          {audit.confirmedRequirements.map((req) => (
            <li key={req.id} className="border-l-2 border-strong pl-3">
              <p className="font-semibold">
                [{req.pillar}] {req.statement}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-ink-secondary">
                &ldquo;{req.source_quote}&rdquo; (
                {req.manuallyAdded
                  ? 'MANUAL'
                  : req.verified
                    ? 'VERIFIED'
                    : 'UNVERIFIED'}
                )
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          2. Unclear Wording ({audit.unclearWording.length})
        </h2>
        <ul className="mt-2 space-y-2 text-xs">
          {audit.unclearWording.map((amb) => (
            <li key={amb.id} className="border-l-2 border-hairline pl-3">
              <p className="font-mono font-semibold">
                &ldquo;{amb.source_quote}&rdquo;
              </p>
              <p className="text-ink-secondary">Risk: {amb.risk_reason}</p>
              <p>Clarification: {amb.suggested_clarification}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          3. Missing Decisions ({audit.missingDecisions.length})
        </h2>
        <ul className="mt-2 space-y-1.5 text-xs">
          {audit.missingDecisions.map((gap) => (
            <li key={gap.id}>
              <span className="font-mono text-[10px] font-bold uppercase">
                [{gap.severity} · {gap.pillar}]
              </span>{' '}
              {gap.gap_title} — {gap.impact}
            </li>
          ))}
        </ul>
      </section>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          4. Deliverable Checklist ({audit.deliverables.length})
        </h2>
        <ul className="mt-2 space-y-1.5 text-xs">
          {audit.deliverables.map((del) => (
            <li key={del.id}>
              [{del.checked ? 'X' : ' '}] <strong>{del.title}</strong> ({del.status})
              — DoD: {del.definition_of_done || 'Missing acceptance criteria'}
            </li>
          ))}
        </ul>
      </section>

      <section className="print-section mt-6">
        <h2 className="border-b border-strong pb-1 font-mono text-xs font-bold uppercase">
          5. Client Clarification Questions ({tone})
        </h2>
        <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
          {questionsText}
        </pre>
      </section>
    </div>
  );
}
