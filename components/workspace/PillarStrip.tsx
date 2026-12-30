'use client';

import type { KickoffPillar, PillarStatus } from '@/lib/types/brief';

interface PillarStripProps {
  pillars: PillarStatus[];
  selectedPillar: KickoffPillar | null;
  onSelectPillar: (pillar: KickoffPillar | null) => void;
}

export function PillarStrip({
  pillars,
  selectedPillar,
  onSelectPillar,
}: PillarStripProps) {
  return (
    <div className="border border-hairline bg-surface">
      <div className="flex items-center justify-between border-b border-hairline px-3 py-1.5">
        <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-ink-secondary uppercase">
          6 Kickoff Pillars
        </span>
        {selectedPillar ? (
          <button
            type="button"
            onClick={() => onSelectPillar(null)}
            className="font-mono text-[10px] text-ink-primary underline underline-offset-2 hover:opacity-70"
          >
            Clear filter ({selectedPillar})
          </button>
        ) : (
          <span className="font-mono text-[10px] text-ink-muted">
            Click a pillar to filter audit buckets
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {pillars.map((pillar, idx) => {
          const isSelected = selectedPillar === pillar.pillar;
          const stateStyle =
            pillar.state === 'confirmed'
              ? 'bg-confirmed-bg text-confirmed-ink'
              : pillar.state === 'partial'
                ? 'bg-unclear-bg text-unclear-ink'
                : 'bg-missing-bg text-missing-ink';

          const badgeText =
            pillar.state === 'confirmed'
              ? 'CONFIRMED'
              : pillar.state === 'partial'
                ? 'PARTIAL'
                : 'MISSING';

          return (
            <button
              key={pillar.pillar}
              type="button"
              onClick={() =>
                onSelectPillar(isSelected ? null : pillar.pillar)
              }
              className={`flex min-w-0 flex-col items-start gap-1.5 px-2.5 py-2.5 text-left transition-colors ${
                idx < 4 ? 'border-b border-hairline lg:border-b-0' : idx === 4 ? 'border-b border-hairline sm:border-b-0' : ''
              } ${
                idx % 2 === 0 ? 'border-r border-hairline' : 'sm:border-r sm:border-hairline lg:border-r lg:border-hairline'
              } ${
                idx === 2 ? 'sm:border-r-0 lg:border-r lg:border-hairline' : ''
              } ${
                idx === 5 ? 'border-r-0 sm:border-r-0 lg:border-r-0' : ''
              } ${
                isSelected
                  ? 'bg-strong text-surface'
                  : 'bg-surface text-ink-primary hover:bg-subtle'
              }`}
              aria-pressed={isSelected}
            >
              <span
                className={`w-full font-mono text-[9.5px] font-semibold leading-tight tracking-[0.04em] uppercase ${
                  isSelected ? 'text-surface' : 'text-ink-primary'
                }`}
              >
                {pillar.pillar === 'DefinitionOfDone' ? 'Def. of Done' : pillar.label}
              </span>
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className={`px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.08em] uppercase ${
                    isSelected
                      ? 'border border-surface text-surface'
                      : stateStyle
                  }`}
                >
                  {badgeText}
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isSelected ? 'text-surface/80' : 'text-ink-muted'
                  }`}
                >
                  {pillar.points}pt
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
