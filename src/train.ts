import { formatTime } from './homeworkUtils';
import type { TrainTotals } from './types/train';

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
    headline: { label: 'First try', pct: totals.firstTryPct, sub: 'right on the first try' },
    tiles: [
      { label: 'Puzzles', value: String(totals.doneCount), sub: 'finished' },
      { label: 'Solved', value: String(totals.solvedCount), sub: 'right in the end' },
      { label: 'Time', value: formatTime(totals.timeSpent) },
    ],
  };
}
