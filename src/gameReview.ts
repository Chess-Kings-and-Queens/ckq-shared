import type {
  GameAnalysisRecord,
  GameAnalysisReview,
  GameAnalysisSummary,
  StudentColor,
} from './types/gameAnalysis';

// The game review's rules and copy, shared by the website and the app (mobile-catch-up-3 S1.5).
// Backend counts are displayed as sent (ADR frontend-005); nothing here computes a result.

/** While a game's analysis is preparing, a screen that shows it re-reads this often (game-analysis-phase1 W5). */
export const PREPARING_REFRESH_MS = 15000;

/** One game-review question's moment: the move that was the mistake and whose it was (backend `questions[]` `playedSan`, `side`). */
export interface GameMoment {
  playedSan: string;
  side: 'own' | 'opponent';
  kind?: 'tactical' | 'strategic';
}

const MOMENT_EYEBROW: Record<GameMoment['side'], string> = {
  own: 'You made this mistake',
  opponent: 'Your opponent made this mistake',
};

/** The game moment card's eyebrow: whose mistake it was, or "Strategic moment". */
export function gameMomentEyebrow(moment: GameMoment): string {
  return moment.kind === 'strategic' ? 'Strategic moment' : MOMENT_EYEBROW[moment.side];
}

const STRATEGIC_HEADING = 'Strategic moments';
const STRATEGIC_TEXT = 'In these positions the game was level, and a quieter move would have kept more. Find the better move.';

export const STRATEGIC_REVIEW_INTRO = { heading: STRATEGIC_HEADING, text: STRATEGIC_TEXT };

/** How many of the record's questions are in the tactical round. */
export function gameReviewTacticalCount(record: GameAnalysisRecord): number {
  return record.questions.filter((q) => q.kind === 'tactical').length;
}

/** The first intro card's heading and text for a record. */
export function gameReviewIntro(record: GameAnalysisRecord): { heading: string; text: string } {
  const n = gameReviewTacticalCount(record);
  if (n === 0) return { heading: STRATEGIC_HEADING, text: STRATEGIC_TEXT };
  const heading = n === 1 ? 'Find the better move' : 'Find the better moves';
  if (record.questionSide === 'opponent') {
    return {
      heading,
      text: `You didn't make any big mistakes in this game. Your opponent did, ${n === 1 ? '1 time' : `${n} times`}. Find what they should have played.`,
    };
  }
  if (record.questionSide === 'both') {
    return {
      heading,
      text: `Your game has ${n} key moments to review. Some are your moves and some are your opponent's. In each one, a better move was available. Take your time and find it.`,
    };
  }
  return {
    heading,
    text: `Your game has ${n === 1 ? '1 key moment' : `${n} key moments`} to review. In each one, a better move was available. Take your time and find it.`,
  };
}

export type GameReviewRound = 'tactical' | 'strategic-intro' | 'strategic';

/** The round a review opens on, from how many questions are already done. */
export function gameReviewStartRound(record: GameAnalysisRecord): GameReviewRound {
  const tacticalCount = gameReviewTacticalCount(record);
  return record.positionsCompleted < tacticalCount
    ? 'tactical'
    : tacticalCount > 0 && record.positionsCompleted === tacticalCount
      ? 'strategic-intro'
      : 'strategic';
}

/** The backend counts question indexes over every question (tactical first); each board counts its own from 0. */
export function gameReviewRoundOffset(round: GameReviewRound, tacticalCount: number): number {
  return round === 'tactical' ? 0 : tacticalCount;
}

/** Maps the backend's next-question index (over every question) to the round's own board index; null stays null. */
export function gameReviewBoardTarget(round: GameReviewRound, to: number | null, tacticalCount: number): number | null {
  if (to === null) return null;
  if (round === 'tactical') return to >= tacticalCount ? null : to;
  return to - tacticalCount;
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The review's subtitle, over the backend's counts only. */
export function gameReviewSummaryText(summary: GameAnalysisReview['summary']): string {
  const base = `${plural(summary.moments, 'key moment')}: ${summary.firstTry} found first try, ${summary.laterTry} on a later try, ${plural(summary.shown, 'answer')} shown`;
  return summary.strategic > 0 ? `${base} · ${plural(summary.strategic, 'strategic moment')}` : base;
}

export const GAME_REVIEW_COPY = {
  title: 'Game review',
  notReady: "This game's analysis is not ready yet.",
  noMoments: 'No key moments found in this game. Well played!',
  openGame: 'Open the game',
  start: 'Start review',
  continue: 'Continue',
  close: 'Close',
  sideTitle: 'Which side did you play?',
  sideLabel: 'I played',
  sidePrepare: 'Prepare',
  sides: [
    { value: 'white', label: 'White' },
    { value: 'black', label: 'Black' },
  ] as const satisfies readonly { value: StudentColor; label: string }[],
  prepareFailed: "Couldn't prepare this analysis. Please try again.",
} as const;

export interface GameReviewButtonState {
  kind: 'no-moments' | 'prepare' | 'preparing' | 'analyze' | 'done' | 'failed';
  label: string;
}

/** The student's review button for a library row: what it is and what it says. */
export function gameReviewButton(summary: GameAnalysisSummary): GameReviewButtonState {
  if (summary.status === 'ready' && summary.completed && summary.questionCount === 0) {
    return { kind: 'no-moments', label: 'No key moments' };
  }
  if (summary.status === 'none') return { kind: 'prepare', label: 'Prepare analysis' };
  if (summary.status === 'preparing') return { kind: 'preparing', label: 'Preparing analysis…' };
  if (summary.status === 'ready' && !summary.completed) {
    return {
      kind: 'analyze',
      label: summary.questionsDone > 0 ? `Analyze (${summary.questionsDone}/${summary.questionCount})` : 'Analyze',
    };
  }
  if (summary.status === 'ready') return { kind: 'done', label: 'Analysis done' };
  return { kind: 'failed', label: 'Analysis failed — Try again' };
}
