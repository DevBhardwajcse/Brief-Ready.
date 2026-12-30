'use client';

import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import type { DeliverableItem, DeliverableStatus } from '@/lib/types/brief';

interface ChecklistTabProps {
  deliverables: DeliverableItem[];
  onToggleChecked: (id: string) => void;
  onUpdateDeliverable: (
    id: string,
    patch: Partial<Pick<DeliverableItem, 'title' | 'status' | 'definition_of_done'>>
  ) => void;
  onDeleteDeliverable: (id: string) => void;
  onAddDeliverable: (title: string, status: DeliverableStatus, dod: string) => void;
}

type StatusFilter = 'All' | DeliverableStatus;

const FILTERS: StatusFilter[] = [
  'All',
  'Confirmed',
  'Needs Clarification',
  'Blocked on Client',
];

export function ChecklistTab({
  deliverables,
  onToggleChecked,
  onUpdateDeliverable,
  onDeleteDeliverable,
  onAddDeliverable,
}: ChecklistTabProps) {
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStatus, setNewStatus] = useState<DeliverableStatus>('Needs Clarification');
  const [newDod, setNewDod] = useState('');

  const readyCount = deliverables.filter(
    (d) => d.status === 'Confirmed' && d.definition_of_done.trim().length > 0
  ).length;
  const totalCount = deliverables.length;
  const pct = totalCount === 0 ? 0 : Math.round((readyCount / totalCount) * 100);

  const visible =
    filter === 'All'
      ? deliverables
      : deliverables.filter((d) => d.status === filter);

  return (
    <div className="space-y-4">
      {/* Progress Bar Header */}
      <div className="border border-hairline bg-surface p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-ink-primary uppercase">
            {readyCount} / {totalCount} Deliverables Ready ({pct}%)
          </span>
          <button
            type="button"
            onClick={() => setAdding((prev) => !prev)}
            className="flex items-center gap-1 border border-strong bg-strong px-2.5 py-1 font-mono text-[10px] font-semibold text-surface uppercase"
          >
            <Plus className="h-3 w-3" />
            Add Deliverable
          </button>
        </div>
        <div className="mt-2.5 h-2 w-full border border-hairline bg-canvas">
          <div
            className="h-full bg-confirmed-ink transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => {
          const count =
            f === 'All'
              ? deliverables.length
              : deliverables.filter((d) => d.status === f).length;
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`border px-2.5 py-1 font-mono text-[10px] font-medium uppercase ${
                active
                  ? 'border-strong bg-strong text-surface'
                  : 'border-hairline bg-surface text-ink-secondary hover:border-strong hover:text-ink-primary'
              }`}
            >
              {f} ({count})
            </button>
          );
        })}
      </div>

      {adding && (
        <div className="space-y-2.5 border border-strong bg-surface p-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_190px]">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Deliverable title..."
              className="h-9 border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-strong"
            />
            <select
              value={newStatus}
              onChange={(e) =>
                setNewStatus(e.target.value as DeliverableStatus)
              }
              className="h-9 border border-hairline bg-canvas px-2 font-mono text-[11px] text-ink-primary"
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Needs Clarification">Needs Clarification</option>
              <option value="Blocked on Client">Blocked on Client</option>
            </select>
          </div>
          <input
            type="text"
            value={newDod}
            onChange={(e) => setNewDod(e.target.value)}
            placeholder="Definition of Done / measurable acceptance criteria..."
            className="h-9 w-full border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-strong"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!newTitle.trim()) return;
                onAddDeliverable(newTitle.trim(), newStatus, newDod.trim());
                setNewTitle('');
                setNewDod('');
                setAdding(false);
              }}
              className="border border-strong bg-strong px-3 py-1 font-mono text-[10px] font-semibold text-surface uppercase"
            >
              Save Deliverable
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

      {/* Deliverable Rows */}
      {visible.length === 0 ? (
        <div className="border border-hairline bg-surface p-5 text-center text-xs text-ink-muted">
          No deliverables match the selected filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((del) => {
            const missingDod = !del.definition_of_done.trim();
            const statusClass =
              del.status === 'Confirmed'
                ? 'border-confirmed-border bg-confirmed-bg text-confirmed-ink'
                : del.status === 'Blocked on Client'
                  ? 'border-missing-border bg-missing-bg text-missing-ink'
                  : 'border-unclear-border bg-unclear-bg text-unclear-ink';

            return (
              <div
                key={del.id}
                className="border border-hairline bg-surface p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(del.checked)}
                      onChange={() => onToggleChecked(del.id)}
                      aria-label={`Mark ${del.title} complete`}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#1B5E3A]"
                    />
                    <input
                      type="text"
                      value={del.title}
                      onChange={(e) =>
                        onUpdateDeliverable(del.id, { title: e.target.value })
                      }
                      aria-label="Edit deliverable title"
                      className={`w-full border border-transparent bg-transparent px-1 py-0.5 font-display text-sm font-bold text-ink-primary hover:border-hairline focus:border-strong focus:bg-canvas ${
                        del.checked ? 'line-through opacity-60' : ''
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={del.status}
                      onChange={(e) =>
                        onUpdateDeliverable(del.id, {
                          status: e.target.value as DeliverableStatus,
                        })
                      }
                      aria-label="Deliverable status"
                      className={`h-7 border px-2 font-mono text-[10px] font-semibold uppercase ${statusClass}`}
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Needs Clarification">
                        Needs Clarification
                      </option>
                      <option value="Blocked on Client">
                        Blocked on Client
                      </option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteDeliverable(del.id)}
                      className="p-1 text-ink-muted hover:text-missing-ink"
                      aria-label="Delete deliverable"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 pl-6">
                  <label className="mb-1 block font-mono text-[10px] tracking-[0.08em] text-ink-muted uppercase">
                    Definition of Done (Acceptance Criteria)
                  </label>
                  <input
                    type="text"
                    value={del.definition_of_done}
                    onChange={(e) =>
                      onUpdateDeliverable(del.id, {
                        definition_of_done: e.target.value,
                      })
                    }
                    placeholder="Define measurable completion criteria..."
                    className={`h-8 w-full border px-2.5 text-xs text-ink-primary focus:border-strong ${
                      missingDod
                        ? 'border-unclear-border bg-unclear-bg'
                        : 'border-hairline bg-canvas'
                    }`}
                  />
                  {missingDod && (
                    <p className="mt-1 flex items-center gap-1 font-mono text-[10px] text-unclear-ink">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      Missing acceptance criteria — confirm with client
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
