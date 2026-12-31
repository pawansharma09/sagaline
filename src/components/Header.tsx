import { ArrowLeft, BookmarkCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  onOpenBackup: () => void;
  showBack?: boolean;
  totalWatched?: number;
}

export function Header({
  onOpenBackup,
  showBack = false,
  totalWatched = 0,
}: HeaderProps) {
  return (
    <header className="relative z-20 border-b border-white/[0.07] bg-obsidian/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
          <Link
            to="/"
            className="group flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg pr-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:gap-2.5"
          >
            <BrandMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <span className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
              SagaLine
            </span>
          </Link>

          {showBack && (
            <>
              <span className="hidden h-4 w-px bg-white/10 sm:block" aria-hidden="true" />
              <Link
                to="/"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.09] bg-white/[0.03] px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">All</span>
                <span className="hidden sm:inline">All Universes</span>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenBackup}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.09] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:gap-2 sm:px-3.5"
        >
          <BookmarkCheck className="h-3.5 w-3.5 text-ink-secondary" />
          <span className="hidden sm:inline">Save &amp; Restore</span>
          <span className="sm:hidden">Backup</span>
          {totalWatched > 0 && (
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[11px] tabular-nums text-ink">
              {totalWatched}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
