import type {
  PickOutcomeFields,
  PositionSubmissionOutcome,
  QuestionReveal,
  StoredPick,
  SubmitHomeworkMoveResult,
} from './types/homework';
import type { HomeworkJudgeOutcome } from './engineJudge';
import { positionAdvance } from './homeworkSession';

/** What one answer resolved to for a view: the server's verdict, a redirect, or a failed save. */
export type AnswerOutcome =
  | { kind: 'saved'; correct: boolean; positionDone: boolean; attemptsLeft: number; next: number | null; reveal: QuestionReveal | null }
  | { kind: 'moveTo'; to: number | null }
  | { kind: 'failed' };

/** What one pick resolved to for a view. */
export type PickOutcome =
  | { kind: 'saved'; pickCorrect: boolean; picks: StoredPick[]; positionDone: boolean; next: number | null; reveal: QuestionReveal | null }
  | { kind: 'moveTo'; to: number | null }
  | { kind: 'failed' };

/** The saved outcome of an answer, from the server's move response (homework and workbook send the same fields). */
export const answerOutcomeOf = (res: Pick<SubmitHomeworkMoveResult, 'attemptCorrect' | 'positionDone' | 'attemptsLeft' | 'nextPositionIndex' | 'reveal'>): AnswerOutcome => ({
  kind: 'saved',
  correct: res.attemptCorrect,
  positionDone: res.positionDone,
  attemptsLeft: res.attemptsLeft,
  next: res.nextPositionIndex,
  reveal: res.reveal,
});

/** The saved outcome of a pick, from the server's pick response (homework and workbook). */
export const pickOutcomeOf = (res: PickOutcomeFields): PickOutcome => ({
  kind: 'saved',
  pickCorrect: res.pickCorrect,
  picks: res.picks,
  positionDone: res.positionDone,
  next: res.nextPositionIndex,
  reveal: res.reveal,
});

/**
 * The server's decision after a board answer (homework-position-order-plan D3, D4): try again, move to the position the server
 * names (null = all done), or the save failed. `judged` is the engine judge's outcome (homework-engine-judge-plan D12) and
 * `reveal` is what the done position reveals (a board position's PGN explanation when its material shows puzzle text). Both are
 * required and null when the server sent none, so an outcome built without them does not compile.
 */
export type PositionOutcome =
  | { kind: 'retry'; judged: HomeworkJudgeOutcome | null }
  | { kind: 'move'; to: number | null; judged: HomeworkJudgeOutcome | null; reveal: QuestionReveal | null }
  | { kind: 'failed' };

/** The server fields a board answer's outcome reads: homework sends all of them; workbook sends no judge; curriculum practice sends no judge or reveal. */
export type BoardAnswerFields = PositionSubmissionOutcome & { judge?: HomeworkJudgeOutcome | null; reveal?: QuestionReveal | null };

/**
 * The board's outcome of a saved board answer (homework, workbook, curriculum practice): the server decides retry or move on
 * (`positionAdvance`), and the outcome carries the server's judge verdict and reveal, null when it sent none. The one mapping;
 * each page keeps only its own side effects.
 */
export const boardOutcomeOf = (res: BoardAnswerFields, previewCorrect: boolean): Exclude<PositionOutcome, { kind: 'failed' }> => {
  const judged = res.judge ?? null;
  const advance = positionAdvance(res, previewCorrect);
  return advance.kind === 'retry' ? { kind: 'retry', judged } : { kind: 'move', to: advance.to, judged, reveal: res.reveal ?? null };
};

/** The label of the button that leaves a finished position: "Finish" on the last one. */
export const nextPuzzleLabel = (last: boolean): string => (last ? 'Finish' : 'Next puzzle');
