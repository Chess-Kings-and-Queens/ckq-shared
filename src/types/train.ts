import type { HomeworkJudgeOutcome } from '../engineJudge';
import type {
  PuzzlePlayContent,
  PositionSubmissionOutcome,
  QuestionReveal,
  ReviewPosition,
} from './homework';

// Shapes validated against backend-2.0 src/services/train.service.js (getSummary, startPuzzle, submitMove).

/** One area the student's level can train; every field is the backend's (ADR frontend-005). */
export interface TrainArea {
  id: string;
  name: string;
  line: string;
  solvedCount: number;
  hasNext: boolean;
}

/** Finished-puzzle totals; every number is the backend's (ADR frontend-005). */
export interface TrainTotals {
  doneCount: number;
  solvedCount: number;
  firstTryPct: number;
  /** Seconds. */
  timeSpent: number;
}

export interface TrainSummary {
  areas: TrainArea[];
  /** Null when no puzzle is finished. */
  history: TrainTotals | null;
}

export interface TrainSetTotals extends TrainTotals {
  id: string;
  name: string;
}

/** One finished puzzle: a review position plus its result. `pgnContent` is null when the puzzle was removed. */
export interface TrainHistoryResult extends ReviewPosition {
  resultId: string;
  set: { id: string; name: string };
  completedAt: string;
}

export interface TrainHistory {
  summary: TrainTotals | null;
  sets: TrainSetTotals[];
  results: TrainHistoryResult[];
  page: number;
  totalPages: number;
}

export interface TrainHistoryQuery {
  student: string;
  setId?: string;
  page?: number;
  /** Asks for the page holding this result. */
  resultId?: string;
}

/** The puzzle to play: the play content of one bank puzzle (one game) plus its result row. */
export interface TrainPuzzle extends PuzzlePlayContent {
  resultId: string;
  /** The backend's counter text, "Puzzle N" (ADR frontend-005). */
  counterLabel: string;
  engineJudge: boolean;
}

/** `puzzle` is null when the student has no puzzle left in the area. */
export interface TrainPlay {
  area: { id: string; name: string };
  solvedCount: number;
  puzzle: TrainPuzzle | null;
}

export interface TrainMoveResult extends PositionSubmissionOutcome {
  attemptCorrect: boolean;
  judge: HomeworkJudgeOutcome | null;
  reveal: QuestionReveal | null;
}
