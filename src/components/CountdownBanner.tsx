import { CalendarClock, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatUpcomingDate, hexToRgba } from '../lib/format';
import type { UniverseMeta } from '../types/universe';

interface CountdownBannerProps {
  universe: UniverseMeta;
}

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  released: boolean;
}

function getCountdownParts(isoDate: string): CountdownParts | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0).getTime();
  const diff = target - Date.now();

  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', released: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    released: false,
  };
}

export function CountdownBanner({ universe }: CountdownBannerProps) {
  const [countdown, setCountdown] = useState<CountdownParts | null>(() =>
    universe.nextReleaseDate ? getCountdownParts(universe.nextReleaseDate) : null
  );

  useEffect(() => {
    if (!universe.nextReleaseDate) {
      setCountdown(null);
      return;
    }

    const update = () => {
      setCountdown(getCountdownParts(universe.nextReleaseDate!));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [universe.nextReleaseDate]);

  if (!universe.nextReleaseTitle) return null;

  const segments = countdown
    ? [
        { label: 'Days', value: countdown.days },
        { label: 'Hrs', value: countdown.hours },
        { label: 'Min', value: countdown.minutes },
        { label: 'Sec', value: countdown.seconds },
      ]
    : [];

  return (
    <div
      className="mt-6 flex flex-col gap-3 rounded-2xl border px-4 py-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5"
      style={{
        borderColor: hexToRgba(universe.accentColor, 0.28),
        background: `linear-gradient(120deg, ${hexToRgba(universe.accentColor, 0.12)}, rgba(16,18,24,0.82))`,
      }}
      role="region"
      aria-label="Next release countdown"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: hexToRgba(universe.accentColor, 0.18),
            color: universe.accentColor,
          }}
        >
          {countdown?.released ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <CalendarClock className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            {countdown?.released ? 'Now Released' : 'Next Major Release'}
          </p>
          <p className="font-display text-sm font-bold leading-snug text-ink sm:truncate sm:text-base">
            {universe.nextReleaseTitle}
            <span className="mt-0.5 block font-sans text-xs font-normal text-ink-secondary sm:ml-2 sm:mt-0 sm:inline">
              {formatUpcomingDate(universe.nextReleaseDate)}
            </span>
          </p>
        </div>
      </div>

      {countdown && !countdown.released ? (
        <div
          className="grid w-full grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-1 sm:flex sm:w-auto sm:shrink-0 sm:gap-2"
          aria-live="off"
          aria-label={`${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds remaining`}
        >
          {segments.map((segment, idx) => (
            <div
              key={segment.label}
              className="contents sm:flex sm:items-center sm:gap-2"
            >
              <div className="flex min-w-0 flex-col items-center rounded-xl border border-white/10 bg-obsidian/70 px-1.5 py-1.5 sm:min-w-[52px] sm:px-2">
                <span className="font-display text-base font-bold leading-none tabular-nums text-ink sm:text-lg">
                  {segment.value}
                </span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
                  {segment.label}
                </span>
              </div>
              {idx < segments.length - 1 && (
                <span
                  className="text-center font-display text-sm font-bold text-ink-muted"
                  aria-hidden="true"
                >
                  :
                </span>
              )}
            </div>
          ))}
        </div>
      ) : countdown?.released ? (
        <span
          className="inline-flex w-fit items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-obsidian"
          style={{ backgroundColor: universe.accentColor }}
        >
          Out Now
        </span>
      ) : (
        <span className="inline-flex w-fit items-center rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1 text-xs font-medium text-ink-secondary">
          Date TBA
        </span>
      )}
    </div>
  );
}
