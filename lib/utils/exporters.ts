import type {
  AuditedBriefState,
  ClientQuestion,
  QuestionTone,
  ReadinessResult,
} from '../types/brief';

/**
 * Escapes raw HTML/script injection sequences inside exported Markdown text.
 */
export function sanitizeMarkdownText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatClientQuestionsPlainText(
  questions: ClientQuestion[],
  tone: QuestionTone,
  mode: 'top5' | 'full'
): string {
  const active =
    mode === 'top5'
      ? questions.filter((q) => q.priority === 'top5').slice(0, 5)
      : questions;

  const listToUse = active.length > 0 ? active : questions.slice(0, 5);

  const greetingByTone: Record<QuestionTone, string> = {
    'Direct Agency': 'Hi,\n\nBefore we lock scope and start building, please confirm these details:',
    'Friendly Freelancer':
      'Hey! Thanks for sharing the project details.\n\nTo make sure we build exactly what you need without any surprises, could you quickly clarify:',
    'Formal Enterprise':
      'Hello,\n\nThank you for your project brief. Prior to finalizing the statement of work, please confirm the following open decisions:',
  };

  const signOffByTone: Record<QuestionTone, string> = {
    'Direct Agency': 'Once confirmed, we will send the final milestone plan and start.',
    'Friendly Freelancer': 'Once I have these answers, I can share a clear quote and kickoff right away!',
    'Formal Enterprise': 'Upon receipt of these confirmations, we will issue the finalized specification and delivery schedule.',
  };

  if (listToUse.length === 0) {
    return `${greetingByTone[tone]}\n\nNo open clarification questions remain.\n\n${signOffByTone[tone]}`;
  }

  const numbered = listToUse.map((q, idx) => `${idx + 1}. ${q.question}`).join('\n');
  return `${greetingByTone[tone]}\n\n${numbered}\n\n${signOffByTone[tone]}`;
}

export function formatFullBriefMarkdown(
  audit: AuditedBriefState,
  readiness: ReadinessResult,
  tone: QuestionTone
): string {
  const s = sanitizeMarkdownText;
  const lines: string[] = [];

  lines.push(`# Brief-Ready Grounded Project Specification`);
  lines.push('');
  lines.push(`- **Scope Readiness Score:** ${readiness.score}% (${s(readiness.label)})`);
  lines.push(`- **Verbatim Integrity:** ${readiness.verifiedQuotesCount}/${readiness.totalQuotesCount} quotes verified (${readiness.integrityPercent}%)`);
  lines.push(`- **Confirmed Pillars:** ${readiness.confirmedPillarsCount}/6`);
  lines.push(`- **Generated:** ${s(audit.auditedAt)}`);
  lines.push('');

  lines.push(`## Project Summary`);
  lines.push(s(audit.projectSummary));
  lines.push('');

  lines.push(`## 6-Pillar Kickoff Audit`);
  lines.push('| Pillar | Status | Verified Facts | Blocking Gaps | Points |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const pillar of readiness.pillars) {
    lines.push(
      `| ${s(pillar.label)} | ${pillar.state.toUpperCase()} | ${pillar.verifiedCount} | ${pillar.blockingMissingCount} | ${pillar.points}/15 |`
    );
  }
  lines.push('');

  lines.push(`## 1. Confirmed Requirements`);
  if (audit.confirmedRequirements.length === 0) {
    lines.push('_None confirmed verbatim yet._');
  } else {
    for (const req of audit.confirmedRequirements) {
      const badge = req.manuallyAdded
        ? 'MANUAL DECISION'
        : req.verified
          ? 'VERIFIED VERBATIM'
          : 'UNVERIFIED AI INFERENCE';
      lines.push(
        `- **[${s(req.pillar)}] (${badge})** ${s(req.statement)} — Quote (${req.source_message === 'followup' ? 'Client Reply' : 'Msg 1'}): "${s(req.source_quote)}"`
      );
    }
  }
  lines.push('');

  lines.push(`## 2. Unclear Wording (Ambiguity Flags)`);
  if (audit.unclearWording.length === 0) {
    lines.push('_No unresolved ambiguous phrases._');
  } else {
    for (const amb of audit.unclearWording) {
      lines.push(
        `- **"${s(amb.source_quote)}"** (${amb.verified ? 'VERIFIED' : 'UNVERIFIED'}) — Risk: ${s(amb.risk_reason)} | Clarification: ${s(amb.suggested_clarification)}`
      );
    }
  }
  lines.push('');

  lines.push(`## 3. Missing Decisions`);
  if (audit.missingDecisions.length === 0) {
    lines.push('_All kickoff decisions resolved._');
  } else {
    for (const gap of audit.missingDecisions) {
      lines.push(
        `- **[${gap.severity.toUpperCase()} · ${s(gap.pillar)}]** ${s(gap.gap_title)} — ${s(gap.impact)}`
      );
    }
  }
  lines.push('');

  lines.push(`## 4. Refused Assumptions Guard`);
  for (const item of audit.refusedAssumptions) {
    lines.push(`- ${s(item)}`);
  }
  lines.push('');

  lines.push(`## Deliverable Checklist`);
  if (audit.deliverables.length === 0) {
    lines.push('_No deliverables derived yet._');
  } else {
    for (const del of audit.deliverables) {
      const check = del.checked ? 'x' : ' ';
      const dod = del.definition_of_done.trim()
        ? s(del.definition_of_done)
        : 'Missing acceptance criteria — confirm with client';
      lines.push(`- [${check}] **${s(del.title)}** (${s(del.status)}) — DoD: ${dod}`);
    }
  }
  lines.push('');

  lines.push(`## Client Clarification Questions (${s(tone)})`);
  const plainQuestions = formatClientQuestionsPlainText(audit.clientQuestions, tone, 'full');
  lines.push(s(plainQuestions));
  lines.push('');

  return lines.join('\n');
}

export function downloadMarkdownFile(markdown: string, date: Date = new Date()): void {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const filename = `brief-ready-scope-${yyyy}-${mm}-${dd}.md`;

  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
