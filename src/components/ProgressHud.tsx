import { ArrowDownToLine, CheckCircle2, Clock } from 'lucide-react';
import {
  computeCompletionPercent,
  formatRemainingHours,
  hexToRgba,
} from '../lib/format';
import type { UniverseMeta } from '../types/universe';

interface ProgressHudProps {
  universe: UniverseMeta;
  watchedCount: number;
  totalCount: number;
  remainingMinutes: number;
  hasNextUnwatched: boolean;
  onJumpToNext: () => void;
  essentialOnly: boolean;
  filteredActive: boolean;
}

export function ProgressHud({
  universe,
  watchedCount,
  totalCount,
  remainingMinutes,
  hasNextUnwatched,
  onJumpToNext,
  essentialOnly,
  filteredActive,
}: ProgressHudProps) {
  const percent = computeCompletionPercent(watchedCount, totalCount);
  const isComplete = watchedCount >= totalCount && totalCount > 0;

  return (
    <div className="sticky top-0 z-30 border-b border-white/[0.08] bg-obsidian/[0.92] backdrop-blur-xl">
      <div className="mx-auto flex h-[50px] max-w-5xl flex-nowrap items-center justify-between gap-2 px-3 sm:h-14 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden sm:gap-4">
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: universe.accentColor,
                boxShadow: `0 0 10px ${hexToRgba(universe.accentColor, 0.8)}`,
              }}
              aria-hidden="true"
            />
            <span className="truncate font-display text-sm font-semibold text-ink">
              {universe.name}
            </span>
          </div>

          <span
            className="hidden h-4 w-px shrink-0 bg-white/10 sm:block"
            aria-hidden="true"
          />

          <div className="flex shrink-0 items-center gap-1.5 text-xs sm:gap-2 sm:text-sm">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
              style={{ color: watchedCount > 0 ? universe.accentColor : '#747D94' }}
            />
            <span className="whitespace-nowrap tabular-nums font-semibold text-ink">
              <span className="hidden min-[400px]:inline">Watched </span>
              {watchedCount}/{totalCount}
            </span>
            <span className="hidden rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-secondary md:inline-block">
              {percent}%
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-1 text-xs text-ink-secondary sm:gap-1.5 sm:text-sm">
            <Clock className="h-3 w-3 shrink-0 text-ink-muted sm:h-3.5 sm:w-3.5" />
            <span className="truncate tabular-nums whitespace-nowrap">
              {formatRemainingHours(remainingMinutes)}
            </span>
          </div>

          {(essentialOnly || filteredActive) && (
            <span
              className={`hidden whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium md:inline-block ${
                essentialOnly
                  ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-ink-secondary'
              }`}
            >
              {essentialOnly ? 'Essential only' : 'Filtered view'}
            </span>
          )}
        </div>

        {hasNextUnwatched && !isComplete ? (
          <button
            type="button"
            onClick={onJumpToNext}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.12] bg-white/[0.06] px-3 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.11] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-9"
          >
            <ArrowDownToLine
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: universe.accentColor }}
            />
            <span>Next up</span>
          </button>
        ) : (
          <span
            className="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              color: universe.accentColor,
              backgroundColor: hexToRgba(universe.accentColor, 0.14),
            }}
          >
            Complete
          </span>
        )}
      </div>

      {/* Hairline progress rail along bottom of sticky HUD */}
      <div className="h-[2px] w-full bg-white/[0.05]">
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${percent}%`,
            backgroundColor: universe.accentColor,
            boxShadow: `0 0 10px ${hexToRgba(universe.accentColor, 0.7)}`,
          }}
        />
      </div>
    </div>
  );
}
