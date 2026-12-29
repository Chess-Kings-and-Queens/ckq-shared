/**
 * answerOutcomeOf, pickOutcomeOf and boardOutcomeOf map the server's move and pick bodies (homework and workbook send the same fields)
 * to the outcomes the question views read. Literal values; no network.
 */
import type { HomeworkJudgeOutcome, PickOutcomeFields, PositionSubmissionOutcome, QuestionReveal, SubmitHomeworkMoveResult, WorkbookMoveResult } from '../index';
import { answerOutcomeOf, boardOutcomeOf, nextPuzzleLabel, pickOutcomeOf } from '../puzzleOutcome';

const REVEAL: QuestionReveal = { choiceIds: ['b'], squares: ['c2'], move: null, explanation: 'Because.' };

function makeSubmitHomeworkMoveResult(overrides: Partial<SubmitHomeworkMoveResult> = {}): SubmitHomeworkMoveResult {
  return {
    result: { _id: 'result-1', materialResults: [] },
    rushViolation: null,
    positionDone: true,
    attemptsLeft: 0,
    nextPositionIndex: 1,
    judge: null,
    attemptCorrect: true,
    reveal: null,
    ...overrides,
  };
}

function makeWorkbookMoveResult(overrides: Partial<WorkbookMoveResult> = {}): WorkbookMoveResult {
  return { _id: 'result-1', positionDone: true, attemptsLeft: 0, nextPositionIndex: 1, attemptCorrect: true, judge: null, reveal: null, ...overrides };
}

describe('answerOutcomeOf', () => {
  it('maps every field of a saved answer', () => {
    const res: Pick<SubmitHomeworkMoveResult, 'attemptCorrect' | 'positionDone' | 'attemptsLeft' | 'nextPositionIndex' | 'reveal'> = {
      attemptCorrect: false,
      positionDone: false,
      attemptsLeft: 2,
      nextPositionIndex: 4,
      reveal: REVEAL,
    };
    expect(answerOutcomeOf(res)).toEqual({
      kind: 'saved',
      correct: false,
      positionDone: false,
      attemptsLeft: 2,
      next: 4,
      reveal: REVEAL,
    });
  });

  it('keeps a null next position and a null reveal', () => {
    expect(answerOutcomeOf({ attemptCorrect: true, positionDone: true, attemptsLeft: 0, nextPositionIndex: null, reveal: null })).toEqual({
      kind: 'saved',
      correct: true,
      positionDone: true,
      attemptsLeft: 0,
      next: null,
      reveal: null,
    });
  });
});

describe('pickOutcomeOf', () => {
  it('maps every field of a saved pick', () => {
    const res: PickOutcomeFields = {
      pickCorrect: true,
      picks: [{ step: 'square', value: 'c2', isCorrect: true }],
      nextStep: 'square',
      positionDone: true,
      nextPositionIndex: 1,
      reveal: REVEAL,
    };
    expect(pickOutcomeOf(res)).toEqual({
      kind: 'saved',
      pickCorrect: true,
      picks: [{ step: 'square', value: 'c2', isCorrect: true }],
      positionDone: true,
      next: 1,
      reveal: REVEAL,
    });
  });

  it('keeps a wrong pick with a null next position', () => {
    expect(
      pickOutcomeOf({ pickCorrect: false, picks: [], nextStep: null, positionDone: false, nextPositionIndex: null, reveal: null }),
    ).toEqual({ kind: 'saved', pickCorrect: false, picks: [], positionDone: false, next: null, reveal: null });
  });
});

describe('boardOutcomeOf', () => {
  const JUDGE: HomeworkJudgeOutcome = { verdict: 'exact', credited: true };

  it('(a) a done homework answer carries the judge and the reveal', () => {
    const res = makeSubmitHomeworkMoveResult({ positionDone: true, nextPositionIndex: 1, judge: JUDGE, reveal: REVEAL });
    expect(boardOutcomeOf(res, true)).toStrictEqual({ kind: 'move', to: 1, judged: JUDGE, reveal: REVEAL });
  });

  it('(b) the last position moves to null', () => {
    const res = makeSubmitHomeworkMoveResult({ positionDone: true, nextPositionIndex: null });
    expect(boardOutcomeOf(res, true)).toStrictEqual({ kind: 'move', to: null, judged: null, reveal: null });
  });

  it('(c) a wrong preview still moves on when the server says the position is done', () => {
    const res = makeSubmitHomeworkMoveResult({ positionDone: true, nextPositionIndex: 2 });
    expect(boardOutcomeOf(res, false)).toStrictEqual({ kind: 'move', to: 2, judged: null, reveal: null });
  });

  it('(d) a wrong preview on an open position retries, and carries the judge when there is one', () => {
    const open = makeSubmitHomeworkMoveResult({ positionDone: false, nextPositionIndex: 0 });
    expect(boardOutcomeOf(open, false)).toStrictEqual({ kind: 'retry', judged: null });
    expect(boardOutcomeOf({ ...open, judge: JUDGE }, false)).toStrictEqual({ kind: 'retry', judged: JUDGE });
  });

  it('an acceptable move on an open position retries and carries the judge', () => {
    const judge: HomeworkJudgeOutcome = { verdict: 'acceptable', credited: false };
    const open = makeSubmitHomeworkMoveResult({ positionDone: false, nextPositionIndex: 0, attemptCorrect: false, judge });
    expect(boardOutcomeOf(open, false)).toStrictEqual({ kind: 'retry', judged: judge });
  });

  it("(e) a correct preview on an open position moves to the server's index (the remount case)", () => {
    const res = makeSubmitHomeworkMoveResult({ positionDone: false, nextPositionIndex: 0 });
    expect(boardOutcomeOf(res, true)).toStrictEqual({ kind: 'move', to: 0, judged: null, reveal: null });
  });

  it('(f) a workbook answer has no judge and keeps its reveal (puzzle text on)', () => {
    const res = makeWorkbookMoveResult({ reveal: REVEAL });
    expect(boardOutcomeOf(res, true)).toStrictEqual({ kind: 'move', to: 1, judged: null, reveal: REVEAL });
  });

  it('(g) a workbook answer with a null reveal gives a null reveal (puzzle text off)', () => {
    expect(boardOutcomeOf(makeWorkbookMoveResult({ reveal: null }), true)).toStrictEqual({ kind: 'move', to: 1, judged: null, reveal: null });
  });

  it('(h) a curriculum answer has neither judge nor reveal', () => {
    const res: PositionSubmissionOutcome = { positionDone: true, attemptsLeft: 0, nextPositionIndex: 1 };
    expect(boardOutcomeOf(res, true)).toStrictEqual({ kind: 'move', to: 1, judged: null, reveal: null });
  });
});

describe('nextPuzzleLabel', () => {
  it('is "Finish" on the last position and "Next puzzle" otherwise', () => {
    expect(nextPuzzleLabel(true)).toBe('Finish');
    expect(nextPuzzleLabel(false)).toBe('Next puzzle');
  });
});
