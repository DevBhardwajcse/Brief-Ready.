'use client';

import { useState } from 'react';
import { Trash2, X, AlertTriangle } from 'lucide-react';
import type { SavedDraft } from '@/lib/types/brief';

interface HistoryDrawerProps {
  open: boolean;
  drafts: SavedDraft[];
  activeDraftId: string;
  onClose: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (draftId: string) => void;
  onPurgeAll: () => void;
}

export function HistoryDrawer({
  open,
  drafts,
  activeDraftId,
  onClose,
  onLoadDraft,
  onDeleteDraft,
  onPurgeAll,
}: HistoryDrawerProps) {
  const [confirmPurge, setConfirmPurge] = useState(false);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop without blur */}
      <button
        type="button"
        aria-label="Close Drafts Drawer"
        onClick={onClose}
        className="h-full flex-1 bg-strong/40"
      />

      <aside
        role="dialog"
        aria-label="Saved Local Drafts"
        className="flex h-full w-full max-w-md flex-col border-l border-strong bg-surface text-ink-primary"
      >
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div>
            <h2 className="font-display text-sm font-bold tracking-[0.08em] uppercase">
              Saved Drafts ({drafts.length}/10)
            </h2>
            <p className="font-mono text-[10px] text-ink-muted">
              Stored locally in browser (brief_ready_v1)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-ink-muted hover:text-ink-primary"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {drafts.length === 0 ? (
            <div className="border border-hairline bg-canvas p-6 text-center">
              <p className="font-mono text-xs text-ink-secondary">
                No saved drafts yet.
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                Audited briefs and edits save automatically on this device.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {drafts.map((draft) => {
                const isCurrent = draft.id === activeDraftId;
                const badgeClass =
                  draft.riskBand === 'ready'
                    ? 'border-confirmed-border bg-confirmed-bg text-confirmed-ink'
                    : draft.riskBand === 'partial'
                      ? 'border-unclear-border bg-unclear-bg text-unclear-ink'
                      : draft.riskBand === 'high'
                        ? 'border-missing-border bg-missing-bg text-missing-ink'
                        : 'border-hairline bg-subtle text-ink-secondary';

                return (
                  <div
                    key={draft.id}
                    className={`border p-3 ${
                      isCurrent
                        ? 'border-strong bg-canvas'
                        : 'border-hairline bg-surface'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-bold text-ink-primary">
                          {draft.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                          {new Date(draft.updatedAt).toLocaleString()} · {draft.projectType}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${badgeClass}`}
                      >
                        {draft.readinessScore !== null
                          ? `${draft.readinessScore}%`
                          : 'DRAFT'}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-[11px] text-ink-secondary">
                      {draft.rawText || 'Empty draft'}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadDraft(draft);
                          onClose();
                        }}
                        className="border border-strong bg-strong px-3 py-1 font-mono text-[10px] font-semibold text-surface uppercase hover:opacity-90"
                      >
                        {isCurrent ? 'Active' : 'Load Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(draft.id)}
                        className="flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-missing-ink"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-hairline bg-canvas p-4">
          {!confirmPurge ? (
            <button
              type="button"
              onClick={() => setConfirmPurge(true)}
              className="flex w-full items-center justify-center gap-1.5 border border-missing-border bg-missing-bg px-3 py-2 font-mono text-[11px] font-semibold text-missing-ink hover:border-missing-ink"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Purge All Local Data
            </button>
          ) : (
            <div className="border border-missing-ink bg-missing-bg p-3">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-missing-ink">
                <AlertTriangle className="h-3.5 w-3.5" />
                Delete all {drafts.length} saved drafts permanently?
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onPurgeAll();
                    setConfirmPurge(false);
                    onClose();
                  }}
                  className="flex-1 border border-missing-ink bg-missing-ink px-2 py-1.5 font-mono text-[10px] font-semibold text-surface uppercase"
                >
                  Confirm Purge
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmPurge(false)}
                  className="flex-1 border border-hairline bg-surface px-2 py-1.5 font-mono text-[10px] text-ink-primary uppercase"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
