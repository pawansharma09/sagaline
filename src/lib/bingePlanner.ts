import type { EntryType, SortMode, TimelineEntry } from '../types/universe';

export interface BingePlanItem {
  key: string;
  entryId: string;
  title: string;
  type: EntryType;
  essentialTag: TimelineEntry['essentialTag'];
  minutes: number;
  partLabel?: string;
  isExtendedFeature?: boolean;
  isFinalPartOfEntry: boolean;
  releaseYear: number;
}

export interface BingeDay {
  dayNumber: number;
  date: Date;
  totalMinutes: number;
  items: BingePlanItem[];
}

export interface BingePlanResult {
  totalRemainingMinutes: number;
  totalDays: number;
  unwatchedCount: number;
  estimatedFinishDate: Date | null;
  days: BingeDay[];
}

interface BuildPlanOptions {
  entries: TimelineEntry[];
  watchedIds: Set<string>;
  sortMode: SortMode;
  dailyHours: number;
  essentialOnly: boolean;
  startDate?: Date;
}

function addDays(base: Date, days: number): Date {
  const result = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

export function buildBingePlan({
  entries,
  watchedIds,
  sortMode,
  dailyHours,
  essentialOnly,
  startDate = new Date(),
}: BuildPlanOptions): BingePlanResult {
  const dailyMinutes = Math.max(60, Math.round(dailyHours * 60));
  const softCapMinutes = Math.round(dailyMinutes * 1.15);

  const candidates = entries
    .filter((entry) => {
      if (entry.status === 'upcoming') return false;
      if (entry.runtimeMinutes <= 0) return false;
      if (watchedIds.has(entry.id)) return false;
      if (essentialOnly && entry.essentialTag !== 'essential') return false;
      return true;
    })
    .sort((a, b) =>
      sortMode === 'chronological'
        ? a.chronologicalOrder - b.chronologicalOrder
        : a.releaseOrder - b.releaseOrder
    );

  const totalRemainingMinutes = candidates.reduce(
    (sum, entry) => sum + entry.runtimeMinutes,
    0
  );

  if (candidates.length === 0) {
    return {
      totalRemainingMinutes: 0,
      totalDays: 0,
      unwatchedCount: 0,
      estimatedFinishDate: null,
      days: [],
    };
  }

  const days: BingeDay[] = [];
  let currentDay: BingeDay = {
    dayNumber: 1,
    date: addDays(startDate, 0),
    totalMinutes: 0,
    items: [],
  };

  const pushCurrentDay = () => {
    if (currentDay.items.length > 0) {
      days.push(currentDay);
      currentDay = {
        dayNumber: days.length + 1,
        date: addDays(startDate, days.length),
        totalMinutes: 0,
        items: [],
      };
    }
  };

  for (const entry of candidates) {
    // Split multi-episode series that exceed a single day's budget into realistic sessions.
    if (entry.type === 'series' && entry.runtimeMinutes > softCapMinutes) {
      let remaining = entry.runtimeMinutes;
      const estimatedParts = Math.ceil(entry.runtimeMinutes / dailyMinutes);
      let partIndex = 1;

      while (remaining > 0) {
        const availableToday = dailyMinutes - currentDay.totalMinutes;
        if (availableToday < Math.min(45, remaining) && currentDay.items.length > 0) {
          pushCurrentDay();
        }
        const room = Math.max(45, dailyMinutes - currentDay.totalMinutes);
        const chunk = remaining <= Math.round(room * 1.15) ? remaining : room;
        const isLast = chunk >= remaining;
        remaining = Math.max(0, remaining - chunk);

        const actualParts = isLast && partIndex === 1 ? 1 : Math.max(estimatedParts, partIndex);
        currentDay.items.push({
          key: `${entry.id}-p${partIndex}`,
          entryId: entry.id,
          title: entry.title,
          type: entry.type,
          essentialTag: entry.essentialTag,
          minutes: chunk,
          partLabel:
            actualParts > 1 ? `Session ${partIndex}` : undefined,
          isFinalPartOfEntry: isLast,
          releaseYear: entry.releaseYear,
        });
        currentDay.totalMinutes += chunk;
        partIndex += 1;

        if (remaining > 0) {
          pushCurrentDay();
        }
      }
      continue;
    }

    // Films/specials: start a fresh day if adding exceeds the soft cap.
    if (
      currentDay.items.length > 0 &&
      currentDay.totalMinutes + entry.runtimeMinutes > softCapMinutes
    ) {
      pushCurrentDay();
    }

    currentDay.items.push({
      key: entry.id,
      entryId: entry.id,
      title: entry.title,
      type: entry.type,
      essentialTag: entry.essentialTag,
      minutes: entry.runtimeMinutes,
      isExtendedFeature: entry.runtimeMinutes > softCapMinutes,
      isFinalPartOfEntry: true,
      releaseYear: entry.releaseYear,
    });
    currentDay.totalMinutes += entry.runtimeMinutes;

    if (entry.runtimeMinutes > softCapMinutes) {
      pushCurrentDay();
    }
  }

  pushCurrentDay();

  return {
    totalRemainingMinutes,
    totalDays: days.length,
    unwatchedCount: candidates.length,
    estimatedFinishDate: days[days.length - 1]?.date ?? null,
    days,
  };
}
