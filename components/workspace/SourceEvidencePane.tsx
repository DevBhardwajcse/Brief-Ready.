'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { findPresetById } from '@/lib/data/presets';
import type {
  AuditedBriefState,
  LeftPaneMode,
  ProjectType,
  QuestionTone,
  SourceMessage,
} from '@/lib/types/brief';

const MAX_CHARS = 12000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

interface HighlightSpan {
  start: number;
  end: number;
  kind: 'confirmed' | 'unclear';
  itemId: string;
  label: string;
}

interface SourceEvidencePaneProps {
  rawText: string;
  onChangeRawText: (text: string) => void;
  followUpText: string;
  onChangeFollowUpText: (text: string) => void;
  projectType: ProjectType;
  onChangeProjectType: (type: ProjectType) => void;
  tone: QuestionTone;
  onChangeTone: (tone: QuestionTone) => void;
  deepAudit: boolean;
  onChangeDeepAudit: (enabled: boolean) => void;
  leftPaneMode: LeftPaneMode;
  onChangeLeftPaneMode: (mode: LeftPaneMode) => void;
  audit: AuditedBriefState | null;
  activePresetId: string | null;
  isAuditing: boolean;
  auditElapsedSec: number;
  errorMessage: string | null;
  onDismissError: () => void;
  onRunAudit: (isReAudit: boolean) => void;
  activeHighlightId: string | null;
  onSelectEvidenceSpan: (itemId: string, kind: 'confirmed' | 'unclear') => void;
  onClearDraft: () => void;
  onToast: (msg: string) => void;
  followUpOpen: boolean;
  onToggleFollowUp: () => void;
}

function renderHighlightedSegments(
  sourceText: string,
  sourceKind: SourceMessage,
  audit: AuditedBriefState | null,
  activeHighlightId: string | null,
  onSelectEvidenceSpan: (itemId: string, kind: 'confirmed' | 'unclear') => void
) {
  if (!sourceText) return null;
  if (!audit) return sourceText;

  const rawSpans: HighlightSpan[] = [];

  for (const req of audit.confirmedRequirements) {
    if (
      req.verified &&
      req.matchedSource === sourceKind &&
      req.matchStart !== null &&
      req.matchEnd !== null &&
      req.matchEnd > req.matchStart &&
      req.matchEnd <= sourceText.length
    ) {
      rawSpans.push({
        start: req.matchStart,
        end: req.matchEnd,
        kind: 'confirmed',
        itemId: req.id,
        label: `Confirmed: ${req.statement}`,
      });
    }
  }

  for (const amb of audit.unclearWording) {
    if (
      amb.verified &&
      amb.matchedSource === sourceKind &&
      amb.matchStart !== null &&
      amb.matchEnd !== null &&
      amb.matchEnd > amb.matchStart &&
      amb.matchEnd <= sourceText.length
    ) {
      rawSpans.push({
        start: amb.matchStart,
        end: amb.matchEnd,
        kind: 'unclear',
        itemId: amb.id,
        label: `Unclear wording: ${amb.risk_reason}`,
      });
    }
  }

  if (rawSpans.length === 0) return sourceText;

  // Deterministic non-overlapping sort: active first, then earliest start, then longest
  rawSpans.sort((a, b) => {
    const aActive = a.itemId === activeHighlightId ? -1 : 0;
    const bActive = b.itemId === activeHighlightId ? -1 : 0;
    if (aActive !== bActive && a.start < b.end && b.start < a.end) {
      return aActive - bActive;
    }
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  const accepted: HighlightSpan[] = [];
  for (const span of rawSpans) {
    const overlaps = accepted.some(
      (existing) => span.start < existing.end && existing.start < span.end
    );
    if (!overlaps) accepted.push(span);
  }
  accepted.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const span of accepted) {
    if (span.start > cursor) {
      nodes.push(sourceText.slice(cursor, span.start));
    }
    const isActive = span.itemId === activeHighlightId;
    nodes.push(
      <mark
        key={`${sourceKind}-${span.itemId}-${span.start}`}
        data-evidence-id={span.itemId}
        role="button"
        tabIndex={0}
        title={span.label}
        onClick={() => onSelectEvidenceSpan(span.itemId, span.kind)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectEvidenceSpan(span.itemId, span.kind);
          }
        }}
        className={`${
          span.kind === 'confirmed'
            ? 'evidence-mark-confirmed'
            : 'evidence-mark-unclear'
        } ${isActive ? 'evidence-mark-active' : ''}`}
      >
        {sourceText.slice(span.start, span.end)}
      </mark>
    );
    cursor = span.end;
  }

  if (cursor < sourceText.length) {
    nodes.push(sourceText.slice(cursor));
  }

  return nodes;
}

export function SourceEvidencePane({
  rawText,
  onChangeRawText,
  followUpText,
  onChangeFollowUpText,
  projectType,
  onChangeProjectType,
  tone,
  onChangeTone,
  deepAudit,
  onChangeDeepAudit,
  leftPaneMode,
  onChangeLeftPaneMode,
  audit,
  activePresetId,
  isAuditing,
  auditElapsedSec,
  errorMessage,
  onDismissError,
  onRunAudit,
  activeHighlightId,
  onSelectEvidenceSpan,
  onClearDraft,
  onToast,
  followUpOpen,
  onToggleFollowUp,
}: SourceEvidencePaneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isExtractingImage, setIsExtractingImage] = useState(false);
  const [paneFocused, setPaneFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const evidenceContainerRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLElement>(null);

  const activePreset = useMemo(
    () => findPresetById(activePresetId),
    [activePresetId]
  );

  // Scroll highlighted evidence span into center when activeHighlightId changes
  useEffect(() => {
    if (leftPaneMode !== 'evidence' || !activeHighlightId) return;
    const container = evidenceContainerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(
      `[data-evidence-id="${activeHighlightId}"]`
    );
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeHighlightId, leftPaneMode]);

  async function processImageFile(file: File) {
    if (!ALLOWED_MIME.has(file.type)) {
      onToast('Only PNG, JPEG, or WEBP chat screenshots are supported.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      onToast('Image exceeds the 4 MB upload limit.');
      return;
    }

    setIsExtractingImage(true);
    try {
      const base64DataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const base64Payload = base64DataUrl.includes(',')
        ? base64DataUrl.split(',')[1]
        : base64DataUrl;

      const res = await fetch('/api/extract-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Payload,
          mimeType: file.type,
        }),
      });

      const data = (await res.json()) as {
        extractedText?: string;
        error?: string;
      };

      if (!res.ok || !data.extractedText) {
        onToast(data.error ?? 'Could not extract text from the screenshot.');
        return;
      }

      const appended = rawText.trim()
        ? `${rawText.trim()}\n\n${data.extractedText.trim()}`
        : data.extractedText.trim();
      onChangeRawText(appended.slice(0, MAX_CHARS));
      onChangeLeftPaneMode('edit');
      onToast('Screenshot transcribed verbatim. Inspect before auditing.');
    } catch {
      onToast('Screenshot extraction failed. Please try again or paste text.');
    } finally {
      setIsExtractingImage(false);
    }
  }

  // Global paste listener for chat screenshots when this pane is focused/hovered
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      if (!paneFocused) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void processImageFile(file);
            break;
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  const canAudit = rawText.trim().length >= 10 && rawText.length <= MAX_CHARS && !isAuditing;
  const canReAudit =
    rawText.trim().length >= 10 &&
    followUpText.trim().length >= 5 &&
    !isAuditing;

  return (
    <aside
      ref={paneRef}
      tabIndex={-1}
      onFocus={() => setPaneFocused(true)}
      onMouseEnter={() => setPaneFocused(true)}
      onMouseLeave={() => setPaneFocused(false)}
      className="no-print flex w-full shrink-0 flex-col border-b border-hairline bg-canvas lg:w-[38%] lg:border-b-0 lg:border-r lg:overflow-y-auto"
    >
      {/* Pane Header & Mode Toggle */}
      <div className="flex items-center justify-between gap-2 border-b border-hairline bg-surface px-4 py-2.5">
        <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-ink-secondary uppercase">
          Source &amp; Evidence
        </span>
        <div className="flex border border-hairline bg-canvas p-0.5">
          <button
            type="button"
            onClick={() => onChangeLeftPaneMode('edit')}
            className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase ${
              leftPaneMode === 'edit'
                ? 'bg-strong text-surface'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Edit Raw Input
          </button>
          <button
            type="button"
            onClick={() => onChangeLeftPaneMode('evidence')}
            className={`px-2.5 py-1 font-mono text-[10px] font-medium uppercase ${
              leftPaneMode === 'evidence'
                ? 'bg-strong text-surface'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Evidence Inspector
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 border border-missing-border bg-missing-bg p-3 text-xs text-missing-ink"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="font-mono text-[10px] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {leftPaneMode === 'edit' ? (
          <>
            <div className="flex items-center justify-between">
              <label
                htmlFor="raw-client-request"
                className="font-mono text-[10px] font-semibold tracking-[0.1em] text-ink-primary uppercase"
              >
                Raw Client Request
              </label>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                  {rawText.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                </span>
                {rawText.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearDraft}
                    className="flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-missing-ink"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="raw-client-request"
              value={rawText}
              onChange={(e) => onChangeRawText(e.target.value.slice(0, MAX_CHARS))}
              placeholder="Paste raw email, WhatsApp/Slack messages, or meeting notes verbatim. Brief-Ready quotes the client word for word and flags anything unclear or missing."
              rows={9}
              className="min-h-[190px] w-full resize-y border border-hairline bg-surface p-3 font-sans text-[13px] leading-relaxed text-ink-primary placeholder:text-ink-muted focus:border-strong"
            />

            {/* Zero-OAuth Screenshot Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void processImageFile(file);
              }}
              className={`flex items-center justify-between gap-3 border border-dashed px-3 py-2.5 transition-colors ${
                isDragging
                  ? 'border-strong bg-subtle'
                  : 'border-hairline bg-surface'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {isExtractingImage ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-primary" />
                ) : (
                  <ImageIcon className="h-4 w-4 shrink-0 text-ink-muted" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] font-medium text-ink-primary uppercase">
                    {isExtractingImage
                      ? 'Transcribing Screenshot Verbatim...'
                      : 'Drop or Paste Chat Screenshot'}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    PNG / JPEG / WEBP · Max 4 MB · Inserts text for inspection
                  </p>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processImageFile(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={isExtractingImage}
                onClick={() => fileInputRef.current?.click()}
                className="flex shrink-0 items-center gap-1 border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-[10px] text-ink-primary hover:border-strong disabled:opacity-50"
              >
                <Upload className="h-3 w-3" />
                Browse Image
              </button>
            </div>
          </>
        ) : (
          <div
            ref={evidenceContainerRef}
            className="flex flex-1 flex-col gap-3 overflow-y-auto border border-hairline bg-surface p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2">
              <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-ink-secondary uppercase">
                Message 1 · Client Original
              </span>
              <div className="flex items-center gap-3 font-mono text-[10px]">
                <span className="flex items-center gap-1 text-confirmed-ink">
                  <span className="inline-block h-2 w-2 bg-confirmed-bg border border-confirmed-ink" />
                  Confirmed
                </span>
                <span className="flex items-center gap-1 text-unclear-ink">
                  <span className="inline-block h-2 w-2 bg-unclear-bg border border-dashed border-unclear-ink" />
                  Unclear
                </span>
              </div>
            </div>

            {rawText.trim() ? (
              <div className="whitespace-pre-wrap break-words font-sans text-[13px] leading-[1.7] text-ink-primary">
                {renderHighlightedSegments(
                  rawText,
                  'initial',
                  audit,
                  activeHighlightId,
                  onSelectEvidenceSpan
                )}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">
                Switch to Edit Raw Input and paste a client message to begin.
              </p>
            )}

            {followUpText.trim() && (
              <div className="mt-2 border-t border-hairline pt-3">
                <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.1em] text-ink-secondary uppercase">
                  Message 2 · Client Follow-Up Reply
                </p>
                <div className="whitespace-pre-wrap break-words font-sans text-[13px] leading-[1.7] text-ink-primary">
                  {renderHighlightedSegments(
                    followUpText,
                    'followup',
                    audit,
                    activeHighlightId,
                    onSelectEvidenceSpan
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Controls Grid */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label
              htmlFor="project-type-select"
              className="mb-1 block font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase"
            >
              Project Type
            </label>
            <select
              id="project-type-select"
              value={projectType}
              onChange={(e) => onChangeProjectType(e.target.value as ProjectType)}
              className="h-9 w-full border border-hairline bg-surface px-2.5 font-mono text-[11px] text-ink-primary focus:border-strong"
            >
              <option value="General">General</option>
              <option value="Web App">Web App</option>
              <option value="Marketing Website">Marketing Website</option>
              <option value="Mobile App">Mobile App</option>
              <option value="Design / Branding">Design / Branding</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="question-tone-select"
              className="mb-1 block font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase"
            >
              Question Tone
            </label>
            <select
              id="question-tone-select"
              value={tone}
              onChange={(e) => onChangeTone(e.target.value as QuestionTone)}
              className="h-9 w-full border border-hairline bg-surface px-2.5 font-mono text-[11px] text-ink-primary focus:border-strong"
            >
              <option value="Direct Agency">Direct Agency</option>
              <option value="Friendly Freelancer">Friendly Freelancer</option>
              <option value="Formal Enterprise">Formal Enterprise</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between border border-hairline bg-surface px-3 py-2">
          <div>
            <span className="font-mono text-[11px] font-medium text-ink-primary">
              Deep Audit Mode
            </span>
            <p className="text-[11px] text-ink-muted">
              Higher reasoning effort for conflicting multi-message threads.
            </p>
          </div>
          <input
            type="checkbox"
            checked={deepAudit}
            onChange={(e) => onChangeDeepAudit(e.target.checked)}
            className="h-4 w-4 accent-[#141311]"
          />
        </label>

        {/* Primary Audit Action */}
        <button
          type="button"
          disabled={!canAudit}
          onClick={() => onRunAudit(false)}
          className="flex h-11 w-full items-center justify-center gap-2 border border-strong bg-strong px-4 font-display text-xs font-bold tracking-[0.12em] text-surface uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isAuditing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="font-mono tabular-nums">
                AUDITING... {auditElapsedSec.toFixed(1)}s
              </span>
            </>
          ) : (
            <span>Audit and Ground Scope</span>
          )}
        </button>

        {/* Collapsible Client Follow-Up Reply Drawer */}
        <div className="border border-hairline bg-surface">
          <button
            type="button"
            onClick={onToggleFollowUp}
            className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-subtle"
            aria-expanded={followUpOpen}
          >
            <span className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-ink-primary uppercase">
              <MessageSquarePlus className="h-3.5 w-3.5 text-ink-secondary" />
              Paste Client Follow-Up Reply
            </span>
            {followUpOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-ink-muted" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
            )}
          </button>

          {followUpOpen && (
            <div className="space-y-2.5 border-t border-hairline p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-ink-secondary">
                  Add the client&apos;s answers to measure scope delta.
                </p>
                {activePreset?.sampleFollowUp && (
                  <button
                    type="button"
                    onClick={() => onChangeFollowUpText(activePreset.sampleFollowUp)}
                    className="shrink-0 border border-hairline bg-canvas px-2 py-1 font-mono text-[10px] text-ink-primary hover:border-strong"
                  >
                    Load Sample Reply
                  </button>
                )}
              </div>

              <textarea
                value={followUpText}
                onChange={(e) =>
                  onChangeFollowUpText(e.target.value.slice(0, MAX_CHARS))
                }
                placeholder="Paste the client's reply answering your clarification questions..."
                rows={4}
                className="w-full resize-y border border-hairline bg-canvas p-2.5 font-sans text-[12px] leading-relaxed text-ink-primary placeholder:text-ink-muted focus:border-strong"
              />

              <button
                type="button"
                disabled={!canReAudit}
                onClick={() => onRunAudit(true)}
                className="flex h-9 w-full items-center justify-center gap-2 border border-strong bg-canvas font-mono text-[11px] font-semibold text-ink-primary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
                Re-Audit with Client Reply
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
