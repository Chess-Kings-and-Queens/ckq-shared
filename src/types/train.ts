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
  /** An icon key the backend chose ('crown', 'swords', 'shield'); a client draws its default for a key it does not know. */
  icon: string;
  /** Solved in the level's set this ET week. */
  solvedThisWeek: number;
}

/** Finished-puzzle totals; every number is the backend's (ADR frontend-005). */
export interface TrainTotals {
  doneCount: number;
  solvedCount: number;
  /** Solved ÷ finished, whole percent. */
  solvedPct: number;
  /** Average stored score of the finished puzzles (ADR backend-051), whole percent. */
  accuracyPct: number;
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

// Shapes validated against backend-2.0 src/services/trainActivity.service.js (getTrainActivity).

/** All-time totals of the activity card. The two percents are null when nothing is finished. */
export interface TrainActivityTotals {
  doneCount: number;
  solvedCount: number;
  solvedPct: number | null;
  accuracyPct: number | null;
  daysTrained: number;
  streakDays: number;
}

/** A training set's work on one day. */
export interface TrainActivityDaySet {
  id: string;
  name: string;
  doneCount: number;
  solvedCount: number;
}

/** A day's daily set. No daily set exists yet: the backend always sends null (train-activity-plan D1). */
export interface TrainDailySetDay {
  done: number;
  total: number;
  solved: number;
  tried: number;
  complete: boolean;
}

/** One ET day. Counts and seconds are null on a future day. */
export interface TrainActivityDay {
  /** YYYY-MM-DD, ET. */
  date: string;
  /** "Mon". */
  dayLabel: string;
  /** "Mon, Dec 14". */
  dateLabel: string;
  isToday: boolean;
  isFuture: boolean;
  /** A Train attempt was answered on this day. */
  trained: boolean;
  doneCount: number | null;
  solvedCount: number | null;
  missedCount: number | null;
  /** Seconds of the day's Train attempts. */
  seconds: number | null;
  dailySet: TrainDailySetDay | null;
  /** Only sets with a finished puzzle that day, in the history's set order. */
  sets: TrainActivityDaySet[];
}

export interface TrainActivityWeek {
  /** The week's ET Monday, YYYY-MM-DD. */
  weekStart: string;
  /** "This week", "Last week", or null for an older week. */
  label: string | null;
  /** "Dec 14 – Dec 20, 2026". */
  weekRange: string;
  isCurrentWeek: boolean;
  doneCount: number;
  solvedCount: number;
  daysTrained: number;
  seconds: number;
  /** The student's highest finished count in one day, all time: the scale of every bar. */
  barMax: number;
  hasDailySet: boolean;
  previousWeekStart: string | null;
  nextWeekStart: string | null;
  /** The day shown in the day panel on open. */
  selectedDate: string;
  /** Always 7, Monday first. */
  days: TrainActivityDay[];
}

export interface TrainActivity {
  totals: TrainActivityTotals;
  week: TrainActivityWeek;
}

export interface TrainActivityQuery {
  student: string;
  /** Any day of the wanted week, YYYY-MM-DD. Omitted = the current week. */
  weekStart?: string;
}
