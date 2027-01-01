export type ScoreTone = 'success' | 'warning' | 'danger';

export function scoreTone(pct: number): ScoreTone {
  if (pct >= 80) return 'success';
  if (pct >= 50) return 'warning';
  return 'danger';
}

const SCORE_HEX: Record<ScoreTone, string> = { success: '#2e7d32', warning: '#f57f17', danger: '#c62828' };

export function scoreColor(pct: number): string {
  return SCORE_HEX[scoreTone(pct)];
}

/** A duration in seconds as "N mins M sec", rounded to the whole second. Fractional input is allowed. */
export function formatTime(seconds: number | null): string {
  if (!seconds) return "—";
  // Round the whole duration first: rounding the leftover seconds alone turns 839.8 into "13 mins 60 sec".
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s} sec`;
  return s === 0 ? `${m} mins` : `${m} mins ${s} sec`;
}
