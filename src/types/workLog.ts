// ── Domain types ─────────────────────────────────────────────────────────────
//
// Moved verbatim from website2.0's src/app/services/workLog.ts. Pure API contract
// shapes only (no axios/fetch functions — those stay web-specific).

type WorkLogSource = "self" | "lichess" | "chesscom" | "chesskid" | "uscf" | "ckq";
type WorkLogKind = "self" | "auto";
type WorkLogResult = "won" | "draw" | "lost";

export type WorkLogPlatform = "chesscom" | "lichess";

export interface WorkLogPlatformGames {
  gamesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
}

/** One Work Log tool from the backend catalog (`backend-2.0` `src/config/workLogTools.js`). Clients render `label` and never branch on `key` (ADR frontend-010 §3). */
export interface WorkLogTool {
  key: string;
  label: string;
}

/** Response of POST /work-log/sync/:source (synced-practice-by-day D9). */
export interface WorkLogSyncResult {
  source: WorkLogPlatform;
  title: string;
  /** Day rows written by this sync. */
  days: number;
  /** Games in the synced window. */
  gamesPlayed: number;
}

export interface WorkLogEntry {
  _id: string;
  student: string;
  source: WorkLogSource;
  kind: WorkLogKind;
  title: string;
  hours: number;
  occurredAt: string;
  lessonPlanId?: string;
  lessonPlanActivityId?: string;
  tools?: string[];
  resourceUrl?: string;
  result?: WorkLogResult;
  accuracy?: number;
  gamesPlayed?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  rating?: number;
  createdAt: string;
}

export type WorkLogStatus = "goal_reached" | "on_pace" | "behind" | "no_target";

export interface WorkLogActivityProgress {
  activityId: string;
  label: string;
  hoursPerWeek: number;
  loggedHours: number;
  met: boolean;
  /** Tool keys the backend suggests for this activity (from its medium); [] when none. */
  suggestedTools: string[];
}

export interface WorkLogDay {
  /** YYYY-MM-DD, ET */
  date: string;
  /** self + synced */
  hours: number;
  isToday: boolean;
  isFuture: boolean;
  /** "Mon". */
  dayLabel: string;
  /** "Mon, Dec 14". */
  dateLabel: string;
}

export interface WorkLogAggregate {
  totalHours: number;
  perActivity: Record<string, number>;
  streak: number;
  /** ISO start of the window the server used (the ET ISO week when no dates are sent, backend-2.0 workLog.service). */
  weekStart: string;
  /** ISO end of that window. Clients filter entries and label the week from these, never computing bounds. */
  weekEnd: string;
  /** Week game totals per synced platform, from the window's auto rows (backend-2.0 workLog.service, synced-practice-by-day D8). A key is present only when that platform has synced rows in the window. */
  platformGames: Partial<Record<WorkLogPlatform, WorkLogPlatformGames>>;
  weekRange: string;
  isCurrentWeek: boolean;
  selfHours: number;
  syncedHours: number;
  unplannedHours: number;
  entryCounts: { self: number; auto: number };
  targetHours: number | null;
  expectedHours: number | null;
  hoursShort: number | null;
  status: WorkLogStatus;
  activities: WorkLogActivityProgress[];
  focusActivityId: string | null;
  days: WorkLogDay[];
  /** Days of the week with logged hours. */
  activeDays: number;
  /** The week's highest day, in hours: the scale of the day bars. */
  maxDayHours: number;
  /** The tool catalog, in display order. */
  tools: WorkLogTool[];
}

export interface WeeklyHistoryItem {
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  totalHours: number;
  perActivity: Record<string, number>;
  weekRange: string;
  isCurrentWeek: boolean;
  selfHours: number;
  syncedHours: number;
  unplannedHours: number;
  targetHours: number | null;
  metTarget: boolean | null;
}
