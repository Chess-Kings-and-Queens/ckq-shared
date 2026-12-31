import type { ReviewPosition } from './homework';
import type { BoardAnswerFields } from '../puzzleOutcome';

// Game-side analysis types (game-analysis-phase1-plan D15, rev 3).
// Validated against backend-2.0 src/services/gameAnalysis.service.js (`toView`, `getAnalysis`, `submitAnswer`)
// and src/utils/errors.js (`GameAnalysisError`).

export type StudentColor = 'white' | 'black';

export type GameAnalysisStatus = 'off' | 'none' | 'preparing' | 'ready' | 'failed';

/** The row summary on GET /student-games/timeline (library rows of a listed student; null otherwise). */
export interface GameAnalysisSummary {
  status: Exclude<GameAnalysisStatus, 'off'>;
  completed: boolean;
  questionCount: number;
  questionsDone: number;
}

export interface GameAnalysisQuestion {
  /** The full sentence; the page reads question, side and playedSan instead. Removed by the backend in a follow-up. */
  prompt: string;
  /** The question under the game moment card (game-review-question-card D5). */
  question: string;
  /** Whose move was the mistake. */
  side: 'own' | 'opponent';
  /** The question position as a one-move PGN (FEN tags + the engine's best first move). */
  pgn: string;
  attemptNumber: number;
  attemptsAllowed: number;
  done: boolean;
  solved: boolean;
  revealed: boolean;
  playedSan: string;
  /** Which round the question belongs to (strategic-moments-stage2 D9). */
  kind: 'tactical' | 'strategic';
  /** Only once the question is done. */
  bestLineSan?: string[];
}

/** The finished review (game-review-results-plan D3, D4): one homework-review position per key moment, and the backend's counts. */
export interface GameAnalysisReview {
  positions: ReviewPosition[];
  summary: { moments: number; firstTry: number; laterTry: number; shown: number; strategic: number };
}

/** A game that has an analysis record. A coach gets `questions: []`. */
export interface GameAnalysisRecord {
  gameId: string;
  status: 'preparing' | 'ready' | 'failed';
  studentColor: StudentColor;
  /** Whose mistakes the questions are: the student's, the opponent's, or `both` mixed in game order. */
  questionSide: 'own' | 'opponent' | 'both' | null;
  noMoments: boolean;
  completed: boolean;
  engineLocked: boolean;
  positionsCompleted: number;
  questions: GameAnalysisQuestion[];
  questionCount: number;
  review: GameAnalysisReview | null;
}

/** A game with no record: `off` = the student is not on the list, `none` = on the list, not prepared yet. Never locked. */
export type GameAnalysisAbsent =
  | { status: 'off'; engineLocked: false }
  | { status: 'none'; engineLocked: false };

export type GameAnalysisView = GameAnalysisRecord | GameAnalysisAbsent;

/** The answer to one question (POST /game-review/:gameId/answers). */
export type GameAnalysisAnswerResult = BoardAnswerFields & { attemptNumber: number; completed: boolean };

/** The typed `reason` on a game review failure (backend `GameAnalysisError`). */
export type GameAnalysisErrorReason =
  | 'STUDENT_COLOR_REQUIRED'
  | 'ANALYSIS_EXISTS'
  | 'GAME_REVIEW_OFF'
  | 'ANALYSIS_NOT_READY'
  | 'QUESTION_ORDER';
