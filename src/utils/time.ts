// Small date and time helpers.

/** The current time as an ISO string. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Today's local date as YYYY-MM-DD. */
export function todayDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** A YYYY-MM-DD date in words, such as "12 January 2026". */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Seconds as m:ss. */
export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "3 days ago", "today", or "never" for a last-used time. */
export function timeAgo(isoTime: string | null | undefined): string {
  if (!isoTime) return 'never';
  const days = Math.floor((Date.now() - new Date(isoTime).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 60) return `${days} days ago`;
  return `${Math.round(days / 30)} months ago`;
}
