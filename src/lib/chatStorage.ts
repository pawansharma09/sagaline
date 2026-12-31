export const FREE_DAILY_LIMIT = 99;

const USAGE_KEY = 'sagaline:chat-usage';
const PRO_KEY = 'sagaline:chat-pro';

interface StoredUsage {
  date: string;
  count: number;
}

export function getLocalDateKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function readDailyUsage(): StoredUsage {
  const today = getLocalDateKey();
  if (typeof window === 'undefined') {
    return { date: today, count: 0 };
  }

  try {
    const raw = window.localStorage.getItem(USAGE_KEY);
    if (!raw) return { date: today, count: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredUsage>;
    if (parsed.date !== today || typeof parsed.count !== 'number' || parsed.count < 0) {
      return { date: today, count: 0 };
    }
    return { date: today, count: Math.min(FREE_DAILY_LIMIT, Math.floor(parsed.count)) };
  } catch {
    return { date: today, count: 0 };
  }
}

export function incrementDailyUsage(): number {
  const current = readDailyUsage();
  const nextCount = Math.min(FREE_DAILY_LIMIT, current.count + 1);
  try {
    window.localStorage.setItem(
      USAGE_KEY,
      JSON.stringify({ date: current.date, count: nextCount })
    );
  } catch {
    // Ignore storage quota / privacy restrictions gracefully.
  }
  return nextCount;
}

export function readSavedProCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PRO_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: unknown };
    return typeof parsed.code === 'string' && parsed.code.trim().length > 0
      ? parsed.code.trim()
      : null;
  } catch {
    return null;
  }
}

export function saveProCode(code: string): void {
  try {
    window.localStorage.setItem(
      PRO_KEY,
      JSON.stringify({ code: code.trim(), savedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage restrictions.
  }
}

export function clearProCode(): void {
  try {
    window.localStorage.removeItem(PRO_KEY);
  } catch {
    // Ignore storage restrictions.
  }
}
