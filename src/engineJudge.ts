/**
 * The engine move judge's verdicts (ADR backend-023) and what a verdict is worth.
 * The backend's judge (backend-2.0 utils/moveJudge.js) produces them; every consumer
 * reads names, credit and wording from here.
 * The exported constants are frozen (D23): `readonly` protects TypeScript callers only.
 */
export const JUDGE_VERDICTS = Object.freeze(['exact', 'better', 'equivalent', 'acceptable', 'wrong', 'illegal'] as const);
export type JudgeVerdict = (typeof JUDGE_VERDICTS)[number];

/** The verdicts that earn points (ADR backend-023); `SOLVING_VERDICTS` below are the ones that finish a puzzle. Frozen: JS consumers (backend, liveboard server) cannot change it at runtime (D23). */
export const CREDITED_VERDICTS: readonly JudgeVerdict[] = Object.freeze<JudgeVerdict[]>(['exact', 'better', 'equivalent', 'acceptable']);

export function isCreditedVerdict(verdict: string | null | undefined): verdict is JudgeVerdict {
  return verdict != null && (CREDITED_VERDICTS as readonly string[]).includes(verdict);
}

/** The verdicts that solve a puzzle. `acceptable` keeps points but the student tries again (ADR backend-023). */
export const SOLVING_VERDICTS: readonly JudgeVerdict[] = Object.freeze<JudgeVerdict[]>(['exact', 'better', 'equivalent']);

export function isSolvingVerdict(verdict: string | null | undefined): verdict is JudgeVerdict {
  return verdict != null && (SOLVING_VERDICTS as readonly string[]).includes(verdict);
}

/**
 * Attempts a position allows: `maxAttempts`, plus one when the last of them was acceptable. Once per position.
 * `verdicts` holds each stored attempt's judge verdict in order, null when it was not judged.
 */
export function attemptsAllowedFor(verdicts: readonly (string | null | undefined)[], maxAttempts: number): number {
  return verdicts[maxAttempts - 1] === 'acceptable' ? maxAttempts + 1 : maxAttempts;
}

/** What the student sees for a credited alternative. `exact` has no message (it is the answer). */
export const JUDGE_VERDICT_MESSAGES: Readonly<Partial<Record<JudgeVerdict, string>>> = Object.freeze({
  better: 'Even better than the given solution!',
  equivalent: 'Alternate solution, equally good!',
  acceptable: 'Acceptable, but you can find better',
});

/** The judge outcome the homework move response carries. */
export interface HomeworkJudgeOutcome {
  verdict: JudgeVerdict;
  /** true when the move solved the position; an acceptable move is false */
  credited: boolean;
}
