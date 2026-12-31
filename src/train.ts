import { formatTime } from './homeworkUtils';
import type { TrainActivityDay, TrainActivityTotals, TrainActivityWeek, TrainTotals } from './types/train';

// Train's copy and stat tiles, shared by the website and the app (mobile-catch-up-3 S1.6b).
// Every number is the backend's (ADR frontend-005); these only word it.

export const TRAIN_COPY = {
  title: 'Train',
  lead: 'Areas to work on as long as you like. Not homework.',
  workLog: 'Counts toward your Work Log and streak',
  areasHeading: 'Training areas',
  areasLead: "Work on these any time, as long as you like. New areas show up here as they're added for your level.",
  historyHeading: 'Your training',
  historyTitle: 'Training history',
  allSets: 'All',
  seeHistory: 'See history',
  activityTitle: { student: 'Your training', other: 'Training' },
  activityLoadFailed: "We couldn't load the training activity.",
  weekEmpty: 'Each day of training fills in here.',
  dayNone: 'No training this day.',
  dayFuture: 'Still to come.',
  todayEmpty: { student: 'Nothing yet today. Your first puzzle starts the chart.', other: 'No training yet today.' },
  todayPrefix: 'Today',
  legendSolved: 'Solved',
  legendMissed: 'Missed',
  go: 'Train →',
  empty: {
    title: 'No training here yet',
    body: 'Training for your level will show up here when it is ready.',
  },
  toMissions: 'Go to Missions',
  toHomework: 'Go to Homework',
  historyEmpty: {
    title: 'No training yet',
    body: 'Puzzles finished in Train show up here.',
  },
  allSolved: 'You solved every puzzle here.',
  loadFailed: 'Could not load this training puzzle.',
  back: 'Back to Train',
  resultGone: 'This puzzle is no longer available.',
} as const;

export const trainSolvedText = (n: number): string => `${n} solved`;

/** A student's training totals as the headline and tiles every client shows. */
export function trainStatTiles(totals: TrainTotals): {
  headline: { label: string; pct: number; sub: string };
  tiles: { label: string; value: string; sub?: string }[];
} {
  return {
    headline: { label: 'Accuracy', pct: totals.accuracyPct, sub: 'lower with each extra try' },
    tiles: [
      { label: 'Puzzles', value: String(totals.doneCount), sub: 'finished' },
      { label: 'Solved', value: `${totals.solvedPct}%`, sub: `${totals.solvedCount} of ${totals.doneCount}` },
      { label: 'Time', value: formatTime(totals.timeSpent) },
    ],
  };
}

/** "13 this week · 84 solved" on an area card. */
export const trainAreaCountText = (area: { solvedThisWeek: number; solvedCount: number }): string =>
  `${area.solvedThisWeek} this week · ${trainSolvedText(area.solvedCount)}`;

/** The activity card's tiles, in order. A null percent leaves its tile out. */
export function trainActivityTiles(totals: TrainActivityTotals): { key: string; label: string; value: string }[] {
  const tiles: { key: string; label: string; value: string | null }[] = [
    { key: 'done', label: 'Puzzles done', value: String(totals.doneCount) },
    { key: 'solved', label: 'Solved', value: totals.solvedPct === null ? null : `${totals.solvedPct}%` },
    { key: 'accuracy', label: 'Accuracy', value: totals.accuracyPct === null ? null : `${totals.accuracyPct}%` },
    { key: 'days', label: 'Days trained', value: String(totals.daysTrained) },
    { key: 'streak', label: 'Day streak', value: String(totals.streakDays) },
  ];
  return tiles.filter((t): t is { key: string; label: string; value: string } => t.value !== null);
}

const dayWord = (n: number): string => (n === 1 ? 'day' : 'days');

/** "35 done · 30 solved · 4 days · 49 mins", or the empty-week line. */
export function trainWeekSummaryText(week: Pick<TrainActivityWeek, 'doneCount' | 'solvedCount' | 'daysTrained' | 'seconds'>): string {
  if (week.daysTrained === 0) return TRAIN_COPY.weekEmpty;
  return `${week.doneCount} done · ${week.solvedCount} solved · ${week.daysTrained} ${dayWord(week.daysTrained)} · ${formatTime(week.seconds)}`;
}

/** The day panel's title: "Today · Fri, Dec 18" or "Mon, Dec 14". */
export const trainDayTitleText = (day: Pick<TrainActivityDay, 'isToday' | 'dateLabel'>): string =>
  (day.isToday ? `${TRAIN_COPY.todayPrefix} · ${day.dateLabel}` : day.dateLabel);

/** The day panel's line. `viewer` picks the wording of an empty today. */
export function trainDaySummaryText(day: TrainActivityDay, viewer: 'student' | 'other'): string {
  if (day.isFuture) return TRAIN_COPY.dayFuture;
  if (!day.trained) return day.isToday ? TRAIN_COPY.todayEmpty[viewer] : TRAIN_COPY.dayNone;
  return `${day.doneCount} done · ${day.solvedCount} solved · ${formatTime(day.seconds)}`;
}

/** "6 done · 5 solved" on a day's set row. */
export const trainDaySetText = (set: { doneCount: number; solvedCount: number }): string =>
  `${set.doneCount} done · ${set.solvedCount} solved`;

/** A day's spoken label. */
export function trainDayAriaLabel(day: TrainActivityDay): string {
  if (day.isFuture) return `${day.dateLabel}: still to come`;
  if (!day.trained) return `${day.dateLabel}: no training`;
  return `${day.dateLabel}: ${day.doneCount} done, ${day.solvedCount} solved`;
}
