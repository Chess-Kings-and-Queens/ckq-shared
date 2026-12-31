import { BOARD_FILES, BOARD_RANKS } from './boardEditor';
import { fenMoveContext, formatMoveSequence } from './chessUtils';
import { pgnStartPosition } from './pgnStart';
import { PIECE_NAMES, fromToLabel, nameMoveLabel } from './puzzleQuestions';
import { puzzleLineProgress } from './puzzleLines';
import { NAME_MOVE_PIECES } from './types/homework';
import type { HomeworkPuzzleLine, NameMovePiece, ReviewPosition, StoredPick } from './types/homework';

// The position review's display rules, shared by the website's HomeworkView and the app's PositionReview
// (mobile-catch-up-3 S1.6). Every value is the backend's; these only choose and word what is shown.

/** The active colour and full-move number of a PGN's [FEN] start (a standard start when it has none). */
function pgnFenStart(pgnContent: string): { color: 'w' | 'b'; fullMove: number } {
  const start = pgnStartPosition(pgnContent);
  return fenMoveContext(start.ok ? start.fen : '');
}

/** The indices a review walks: every position the student attempted. */
export function reviewedIndices(positions: readonly ReviewPosition[]): number[] {
  return positions.map((_, i) => i).filter((i) => positions[i].status !== 'not_attempted');
}

/** Where a position starts: a question FEN (no PGN), its colour to move and its full-move number. */
export function reviewStartContext(position: ReviewPosition): { questionFen: string | null; color: 'w' | 'b'; fullMove: number } {
  const question = position.question ?? null;
  const questionFen = position.pgnContent == null ? question?.fen ?? null : null;
  const { color, fullMove } = questionFen ? fenMoveContext(questionFen) : pgnFenStart(position.pgnContent ?? '');
  return { questionFen, color, fullMove };
}

function formatAnswer(moves: readonly string[], startColor: 'w' | 'b', startFullMove: number): string {
  // Filter out PGN header tags and empty strings from legacy stored data
  const sans = moves.filter((m) => m && !m.startsWith('[') && m !== '*');
  if (sans.length === 0) return '—';
  return formatMoveSequence([...sans], startColor, startFullMove);
}

/** One attempt's moves as text: the arrow's from-to, or the numbered move sequence. */
export function reviewAttemptText(
  moves: readonly string[],
  ctx: { arrow: boolean; color: 'w' | 'b'; fullMove: number },
): string {
  if (ctx.arrow) return fromToLabel(moves[0] ?? '') ?? '—';
  return formatAnswer(moves, ctx.color, ctx.fullMove);
}

/** The counter above the board: "Puzzle g of n · Line l of m" over the server's lines, else "<label> i of n". */
export function reviewCounterText(
  positions: readonly ReviewPosition[],
  lines: readonly HomeworkPuzzleLine[] | null,
  index: number,
  counterLabel = 'Puzzle',
): string {
  const progress = lines ? puzzleLineProgress(lines, index) : null;
  return progress
    ? `Puzzle ${progress.game} of ${progress.gameCount}${progress.lineCount > 1 ? ` · Line ${progress.line} of ${progress.lineCount}` : ''}`
    : `${counterLabel} ${index + 1} of ${positions.length}`;
}

/** One name-the-move pick as text: the value (a piece by name) and a mark. */
export function reviewPickText(pick: StoredPick): string {
  const shown = pick.step === 'piece' ? PIECE_NAMES[pick.value as NameMovePiece] ?? pick.value : pick.value;
  return `${shown} ${pick.isCorrect ? '✓' : '✗'}`;
}

/** The move the student named correctly (piece, file and rank all right), or null. Square picks are ignored. */
export function reviewNamedLabel(picks: readonly StoredPick[]): string | null {
  const naming = picks.filter((pick) => pick.step !== 'square');
  const piece = NAME_MOVE_PIECES.find((p) => naming.some((pick) => pick.step === 'piece' && pick.isCorrect && pick.value === p));
  const file = BOARD_FILES.find((f) => naming.some((pick) => pick.step === 'file' && pick.isCorrect && pick.value === f));
  const rank = BOARD_RANKS.find((r) => naming.some((pick) => pick.step === 'rank' && pick.isCorrect && pick.value === r));
  return piece && file && rank ? nameMoveLabel({ piece, file, rank }) : null;
}

export const REVIEW_COPY = {
  loadFailed: 'Could not load homework review.',
  gone: 'Puzzle content is no longer available for this homework.',
  square: "Click-a-square puzzles have no board review. The homework page shows each one's result.",
  earlierVersion:
    'This homework was updated after you started it. Answers given before the update were to the earlier puzzles, so they may not match the positions shown.',
  correct: 'Correct',
  incorrect: 'Incorrect',
  score: 'Score',
  time: 'Time',
  attemptsHeading: 'Your Attempts',
  noAttempts: 'No attempts',
  answer: 'Answer',
  named: 'Named',
  attempt: (n: number): string => `Attempt ${n}`,
  prev: 'Prev',
  next: 'Next',
} as const;
