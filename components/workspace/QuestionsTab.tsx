'use client';

import { useState } from 'react';
import { ClipboardCopy, Plus, Trash2 } from 'lucide-react';
import { formatClientQuestionsPlainText } from '@/lib/utils/exporters';
import {
  KICKOFF_PILLARS,
  PILLAR_LABELS,
  type ClientQuestion,
  type KickoffPillar,
  type QuestionTone,
} from '@/lib/types/brief';

interface QuestionsTabProps {
  questions: ClientQuestion[];
  tone: QuestionTone;
  onUpdateQuestion: (id: string, question: string) => void;
  onDeleteQuestion: (id: string) => void;
  onAddQuestion: (pillar: KickoffPillar, question: string) => void;
  onCopyText: (text: string) => void;
}

export function QuestionsTab({
  questions,
  tone,
  onUpdateQuestion,
  onDeleteQuestion,
  onAddQuestion,
  onCopyText,
}: QuestionsTabProps) {
  const [mode, setMode] = useState<'top5' | 'full'>('top5');
  const [adding, setAdding] = useState(false);
  const [newPillar, setNewPillar] = useState<KickoffPillar>('Deadline');
  const [newQuestion, setNewQuestion] = useState('');

  const top5List = questions.filter((q) => q.priority === 'top5').slice(0, 5);
  const visibleQuestions =
    mode === 'top5'
      ? top5List.length > 0
        ? top5List
        : questions.slice(0, 5)
      : questions;

  const previewText = formatClientQuestionsPlainText(questions, tone, mode);

  return (
    <div className="space-y-4">
      {/* Mode Toggle & Add */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-hairline bg-surface p-3">
        <div className="flex border border-hairline bg-canvas p-0.5">
          <button
            type="button"
            onClick={() => setMode('top5')}
            className={`px-3 py-1 font-mono text-[10px] font-medium uppercase ${
              mode === 'top5'
                ? 'bg-strong text-surface'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Top 5 Blocking Questions
          </button>
          <button
            type="button"
            onClick={() => setMode('full')}
            className={`px-3 py-1 font-mono text-[10px] font-medium uppercase ${
              mode === 'full'
                ? 'bg-strong text-surface'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Full Audit Questions ({questions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="flex items-center gap-1 border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-[10px] font-medium text-ink-primary hover:border-strong"
        >
          <Plus className="h-3 w-3" />
          Add Custom Question
        </button>
      </div>

      {adding && (
        <div className="space-y-2.5 border border-strong bg-surface p-3.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-ink-muted uppercase">
              Linked Pillar
            </span>
            <select
              value={newPillar}
              onChange={(e) => setNewPillar(e.target.value as KickoffPillar)}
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
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Write a clear, closed-ended question for the client..."
            className="h-9 w-full border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-strong"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!newQuestion.trim()) return;
                onAddQuestion(newPillar, newQuestion.trim());
                setNewQuestion('');
                setAdding(false);
              }}
              className="border border-strong bg-strong px-3 py-1 font-mono text-[10px] font-semibold text-surface uppercase"
            >
              Save Question
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="border border-hairline bg-canvas px-3 py-1 font-mono text-[10px] text-ink-secondary uppercase"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Numbered Question List */}
      <div className="space-y-2">
        {visibleQuestions.map((q, idx) => (
          <div
            key={q.id}
            className="flex items-start gap-3 border border-hairline bg-surface p-3"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-strong bg-canvas font-mono text-[11px] font-bold text-ink-primary">
              {idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <span className="border border-hairline bg-subtle px-1.5 py-0.5 font-mono text-[9px] font-semibold text-ink-primary uppercase">
                  {PILLAR_LABELS[q.linked_pillar]}
                </span>
                <span className="font-mono text-[9px] text-ink-muted uppercase">
                  {q.priority === 'top5' ? 'BLOCKING' : 'EXTENDED'}
                </span>
              </div>
              <input
                type="text"
                value={q.question}
                onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                aria-label={`Edit question ${idx + 1}`}
                className="w-full border border-transparent bg-transparent px-1 py-0.5 text-[13px] text-ink-primary hover:border-hairline focus:border-strong focus:bg-canvas"
              />
            </div>
            <button
              type="button"
              onClick={() => onDeleteQuestion(q.id)}
              className="p-1 text-ink-muted hover:text-missing-ink"
              aria-label={`Delete question ${idx + 1}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Live Plain-Text Preview Box */}
      <div className="border border-strong bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
          <div>
            <p className="font-mono text-[10px] font-semibold tracking-[0.1em] text-ink-primary uppercase">
              Ready-to-Send Preview · Tone: {tone}
            </p>
            <p className="text-[11px] text-ink-muted">
              Clean plain text formatted for WhatsApp, Slack, or Email.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCopyText(previewText)}
            className="flex items-center gap-1.5 border border-strong bg-strong px-3 py-1.5 font-mono text-[11px] font-semibold text-surface uppercase hover:opacity-90"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy for WhatsApp / Slack / Email
          </button>
        </div>

        <pre className="mt-3 whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-ink-primary">
          {previewText}
        </pre>
      </div>
    </div>
  );
}
