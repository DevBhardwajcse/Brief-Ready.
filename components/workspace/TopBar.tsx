'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ClipboardCopy,
  Download,
  FileText,
  FolderOpen,
  Printer,
  ShieldCheck,
  ShieldOff,
  ArrowLeft,
  X,
} from 'lucide-react';
import { STRESS_TEST_PRESETS } from '@/lib/data/presets';
import type {
  AuditedBriefState,
  PrivacyMaskReport,
  ReadinessResult,
} from '@/lib/types/brief';

interface TopBarProps {
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  draftCount: number;
  onOpenHistory: () => void;
  piiScrubEnabled: boolean;
  onTogglePiiScrub: () => void;
  privacyReport: PrivacyMaskReport | null;
  audit: AuditedBriefState | null;
  readiness: ReadinessResult | null;
  onCopyQuestions: () => void;
  onCopyFullMarkdown: () => void;
  onDownloadMarkdown: () => void;
  onPrintBrief: () => void;
}

export function TopBar({
  activePresetId,
  onSelectPreset,
  draftCount,
  onOpenHistory,
  piiScrubEnabled,
  onTogglePiiScrub,
  privacyReport,
  audit,
  readiness,
  onCopyQuestions,
  onCopyFullMarkdown,
  onDownloadMarkdown,
  onPrintBrief,
}: TopBarProps) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const privacyRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (privacyRef.current && !privacyRef.current.contains(e.target as Node)) {
        setPrivacyOpen(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPrivacyOpen(false);
        setExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const maskedCount = privacyReport?.totalMasked ?? 0;

  const readinessToneClass =
    !readiness
      ? 'border-hairline bg-subtle text-ink-secondary'
      : readiness.band === 'ready'
        ? 'border-confirmed-border bg-confirmed-bg text-confirmed-ink'
        : readiness.band === 'partial'
          ? 'border-unclear-border bg-unclear-bg text-unclear-ink'
          : 'border-missing-border bg-missing-bg text-missing-ink';

  const readinessShortText = !readiness
    ? 'READINESS —'
    : `READINESS ${readiness.score}% · ${
        readiness.band === 'ready'
          ? 'BUILD-READY'
          : readiness.band === 'partial'
            ? 'PARTIAL'
            : 'HIGH RISK'
      }`;

  return (
    <header className="no-print relative z-30 flex min-h-[52px] w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-hairline bg-surface px-3 py-2 sm:px-4 lg:h-[56px] lg:flex-nowrap lg:py-0">
      {/* Left: Brand / Back to Overview */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Link
          href="/"
          className="group flex items-center gap-1.5 text-ink-primary transition-opacity hover:opacity-75"
          title="Back to Overview"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:-translate-x-0.5" />
          <span className="font-display text-xs font-bold tracking-[0.14em] uppercase sm:text-sm">
            Brief-Ready
          </span>
        </Link>
        <span className="hidden border-l border-hairline pl-3 font-mono text-[10px] tracking-[0.12em] text-ink-muted uppercase sm:inline">
          Grounded Scoping
        </span>
      </div>

      {/* Center: Preset Loader, Drafts, Privacy Shield */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="preset-loader">
          Load Test Case
        </label>
        <select
          id="preset-loader"
          value={activePresetId ?? ''}
          onChange={(e) => {
            if (e.target.value) onSelectPreset(e.target.value);
          }}
          className="h-8 border border-hairline bg-canvas px-2.5 font-mono text-[11px] text-ink-primary focus:border-strong"
        >
          <option value="">Load Test Case...</option>
          {STRESS_TEST_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.shortLabel}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onOpenHistory}
          className="flex h-8 items-center gap-1.5 border border-hairline bg-canvas px-2.5 font-mono text-[11px] text-ink-primary hover:border-strong"
        >
          <FolderOpen className="h-3.5 w-3.5 text-ink-secondary" />
          <span>Drafts ({draftCount})</span>
        </button>

        {/* Privacy Shield Pill + Proof Popover */}
        <div ref={privacyRef} className="relative">
          <button
            type="button"
            onClick={() => setPrivacyOpen((prev) => !prev)}
            className={`flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[11px] tracking-[0.04em] ${
              piiScrubEnabled
                ? 'border-confirmed-border bg-confirmed-bg text-confirmed-ink hover:border-confirmed-ink'
                : 'border-unclear-border bg-unclear-bg text-unclear-ink hover:border-unclear-ink'
            }`}
            aria-expanded={privacyOpen}
          >
            {piiScrubEnabled ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldOff className="h-3.5 w-3.5" />
            )}
            <span>
              {piiScrubEnabled
                ? `PII SCRUB: ON · ${maskedCount} MASKED`
                : 'PII SCRUB: OFF'}
            </span>
          </button>

          {privacyOpen && (
            <div
              role="dialog"
              aria-label="Privacy Proof Inspector"
              className="fixed left-4 right-4 top-[60px] z-50 border border-strong bg-surface p-4 text-ink-primary sm:absolute sm:left-0 sm:right-auto sm:top-[calc(100%+6px)] sm:w-[420px]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-hairline pb-2.5">
                <div>
                  <h3 className="font-display text-xs font-bold tracking-[0.08em] uppercase">
                    Privacy Proof Inspector
                  </h3>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Local pre-flight redaction before leaving your browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(false)}
                  className="p-1 text-ink-muted hover:text-ink-primary"
                  aria-label="Close Privacy Inspector"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border border-hairline bg-canvas px-3 py-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-ink-primary">
                    Local Privacy Scrubber
                  </p>
                  <p className="text-[11px] text-ink-secondary">
                    Replaces secrets, URLs, emails, phones, and budgets locally.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onTogglePiiScrub}
                  className={`ml-3 shrink-0 border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase ${
                    piiScrubEnabled
                      ? 'border-confirmed-ink bg-confirmed-bg text-confirmed-ink'
                      : 'border-missing-ink bg-missing-bg text-missing-ink'
                  }`}
                >
                  {piiScrubEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="mt-3 border border-confirmed-border bg-confirmed-bg px-3 py-2 text-[11px] text-confirmed-ink">
                Zero Server Retention: API requests are stateless with{' '}
                <span className="font-mono">store: false</span>. Token maps remain
                only in browser memory and are never saved to localStorage.
              </div>

              {privacyReport && privacyReport.entries.length > 0 ? (
                <div className="mt-3">
                  <p className="font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
                    Masked Tokens ({privacyReport.totalMasked})
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {privacyReport.entries.slice(0, 12).map((entry) => (
                      <span
                        key={entry.token}
                        className="border border-hairline bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-primary"
                      >
                        {entry.token}
                      </span>
                    ))}
                    {privacyReport.entries.length > 12 && (
                      <span className="font-mono text-[10px] text-ink-muted">
                        +{privacyReport.entries.length - 12} more
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-[11px] text-ink-muted">
                  No sensitive tokens detected in the current draft.
                </p>
              )}

              <div className="mt-3">
                <p className="font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
                  Exact Sanitized Payload Sent to /api/audit
                </p>
                <pre className="mt-1.5 max-h-40 overflow-auto border border-hairline bg-canvas p-2.5 font-mono text-[10px] leading-relaxed text-ink-primary whitespace-pre-wrap break-words">
                  {audit?.sanitizedPayloadPreview
                    ? JSON.stringify(audit.sanitizedPayloadPreview, null, 2)
                    : privacyReport
                      ? JSON.stringify(
                          {
                            rawText: privacyReport.scrubbedInitial,
                            ...(privacyReport.scrubbedFollowUp
                              ? { followUpText: privacyReport.scrubbedFollowUp }
                              : {}),
                          },
                          null,
                          2
                        )
                      : 'Run an audit or load a message to inspect the exact scrubbed payload.'}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Readiness Indicator, Copy Questions, Export Brief */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex h-8 items-center border px-2.5 font-mono text-[11px] font-semibold tracking-[0.06em] ${readinessToneClass}`}
          title={readiness?.label ?? 'Run an audit to compute deterministic readiness'}
        >
          {readinessShortText}
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          disabled={!audit}
          className="flex h-8 items-center gap-1.5 border border-hairline bg-canvas px-2.5 font-mono text-[11px] text-ink-primary hover:border-strong disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ClipboardCopy className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Copy Questions</span>
        </button>

        <div ref={exportRef} className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((prev) => !prev)}
            disabled={!audit}
            className="flex h-8 items-center gap-1.5 border border-strong bg-strong px-2.5 font-mono text-[11px] font-medium text-surface hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            aria-expanded={exportOpen}
          >
            <span>Export Brief</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {exportOpen && (
            <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-56 border border-strong bg-surface py-1">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onCopyFullMarkdown();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-[11px] text-ink-primary hover:bg-subtle"
              >
                <FileText className="h-3.5 w-3.5 text-ink-secondary" />
                Copy Full Brief (Markdown)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onDownloadMarkdown();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left font-mono text-[11px] text-ink-primary hover:bg-subtle"
              >
                <Download className="h-3.5 w-3.5 text-ink-secondary" />
                Download .md File
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onPrintBrief();
                }}
                className="flex w-full items-center gap-2 border-t border-hairline px-3 py-2 text-left font-mono text-[11px] text-ink-primary hover:bg-subtle"
              >
                <Printer className="h-3.5 w-3.5 text-ink-secondary" />
                Print / Save Clean PDF
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
