import {
  REVIEW_COPY,
  reviewAttemptText,
  reviewCounterText,
  reviewNamedLabel,
  reviewPickText,
  reviewStartContext,
  reviewedIndices,
} from '../positionReview';
import type { HomeworkPuzzleLine, ReviewPosition, StoredPick } from '../types/homework';

const position = (overrides: Partial<ReviewPosition> = {}): ReviewPosition => ({
  index: 0,
  pgnContent: '[White "Hw 1"]\n\n1. e4 *',
  attempts: [],
  status: 'incorrect',
  score: 0,
  timeSpent: 14,
  question: null,
  prompt: null,
  reveal: null,
  picks: [],
  clicks: null,
  ...overrides,
});

describe('reviewedIndices', () => {
  it('skips not_attempted positions', () => {
    const positions = [
      position({ status: 'incorrect' }),
      position({ status: 'correct' }),
      position({ status: 'not_attempted' }),
      position({ status: 'incorrect' }),
    ];
    expect(reviewedIndices(positions)).toEqual([0, 1, 3]);
  });

  it('is empty when nothing was attempted', () => {
    expect(reviewedIndices([position({ status: 'not_attempted' })])).toEqual([]);
  });
});

describe('reviewStartContext', () => {
  const FEN = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 7';

  it('takes a question FEN when the position has no PGN', () => {
    const ctx = reviewStartContext(
      position({
        pgnContent: null,
        question: { id: 'q1', prompt: 'p', fen: FEN, choices: [], squareCount: null },
      }),
    );
    expect(ctx).toEqual({ questionFen: FEN, color: 'b', fullMove: 7 });
  });

  it('reads the start of a PGN with a FEN tag', () => {
    const ctx = reviewStartContext(position({ pgnContent: `[FEN "${FEN}"]\n[SetUp "1"]\n\n7... Kd7 *` }));
    expect(ctx).toEqual({ questionFen: null, color: 'b', fullMove: 7 });
  });

  it('is white on move 1 for a plain PGN', () => {
    expect(reviewStartContext(position())).toEqual({ questionFen: null, color: 'w', fullMove: 1 });
  });

  it('ignores the question FEN when the position has a PGN', () => {
    const ctx = reviewStartContext(
      position({ question: { id: 'q1', prompt: 'p', fen: FEN, choices: [], squareCount: null } }),
    );
    expect(ctx.questionFen).toBeNull();
  });
});

describe('reviewAttemptText', () => {
  const white = { arrow: false, color: 'w' as const, fullMove: 1 };

  it('numbers the moves', () => {
    expect(reviewAttemptText(['e4', 'e5'], white)).toBe('1. e4 e5');
  });

  it('filters legacy header tags and the star token', () => {
    expect(reviewAttemptText(['[White "x"]', '', 'e4', '*'], white)).toBe('1. e4');
  });

  it('is a dash when there are no moves', () => {
    expect(reviewAttemptText([], white)).toBe('—');
    expect(reviewAttemptText(['*'], white)).toBe('—');
  });

  it('numbers from the start colour and move', () => {
    expect(reviewAttemptText(['Kd7', 'e4'], { arrow: false, color: 'b', fullMove: 7 })).toBe('7... Kd7 8. e4');
  });

  it('reads an arrow attempt as from-to', () => {
    expect(reviewAttemptText(['e2e4'], { ...white, arrow: true })).toBe('e2–e4');
    expect(reviewAttemptText([], { ...white, arrow: true })).toBe('—');
  });
});

describe('reviewCounterText', () => {
  const positions = [position(), position({ index: 1 }), position({ index: 2 }), position({ index: 3 })];

  it('words a plain counter with the default label', () => {
    expect(reviewCounterText(positions, null, 0)).toBe('Puzzle 1 of 4');
    expect(reviewCounterText(positions, null, 3)).toBe('Puzzle 4 of 4');
  });

  it('words a plain counter with the given label', () => {
    expect(reviewCounterText(positions, null, 1, 'Key moment')).toBe('Key moment 2 of 4');
  });

  it('words the lines counter, with the line only when a game has several', () => {
    const lines: HomeworkPuzzleLine[] = [
      { game: 0, branchMove: null, branchFen: null, branchSan: null },
      { game: 0, branchMove: 'e7e5', branchFen: null, branchSan: 'e5' },
      { game: 0, branchMove: 'c7c5', branchFen: null, branchSan: 'c5' },
      { game: 1, branchMove: null, branchFen: null, branchSan: null },
    ];
    expect(reviewCounterText(positions, lines, 1)).toBe('Puzzle 1 of 2 · Line 2 of 3');
    expect(reviewCounterText(positions, lines, 3)).toBe('Puzzle 2 of 2');
  });

  it('falls back to the plain counter past the lines', () => {
    const lines: HomeworkPuzzleLine[] = [{ game: 0, branchMove: null, branchFen: null, branchSan: null }];
    expect(reviewCounterText(positions, lines, 2, 'Puzzle')).toBe('Puzzle 3 of 4');
  });
});

describe('picks', () => {
  const picks: StoredPick[] = [
    { step: 'piece', value: 'N', isCorrect: true },
    { step: 'file', value: 'f', isCorrect: true },
    { step: 'rank', value: '3', isCorrect: true },
  ];

  it('words one pick with its mark and names a piece', () => {
    expect(reviewPickText({ step: 'piece', value: 'N', isCorrect: true })).toBe('Knight ✓');
    expect(reviewPickText({ step: 'file', value: 'g', isCorrect: false })).toBe('g ✗');
  });

  it('labels the move once piece, file and rank are all right', () => {
    expect(reviewNamedLabel(picks)).toBe('Nf3 · Knight to f3');
  });

  it('is null when a part is wrong or missing, and square picks are ignored', () => {
    expect(reviewNamedLabel([picks[0], picks[1]])).toBeNull();
    expect(reviewNamedLabel([picks[0], picks[1], { step: 'rank', value: '3', isCorrect: false }])).toBeNull();
    expect(reviewNamedLabel([{ step: 'square', value: 'e4', isCorrect: true }])).toBeNull();
  });
});

describe('REVIEW_COPY', () => {
  it('holds the literal texts', () => {
    expect(REVIEW_COPY.loadFailed).toBe('Could not load homework review.');
    expect(REVIEW_COPY.gone).toBe('Puzzle content is no longer available for this homework.');
    expect(REVIEW_COPY.square).toBe("Click-a-square puzzles have no board review. The homework page shows each one's result.");
    expect(REVIEW_COPY.earlierVersion).toBe(
      'This homework was updated after you started it. Answers given before the update were to the earlier puzzles, so they may not match the positions shown.',
    );
    expect(REVIEW_COPY.correct).toBe('Correct');
    expect(REVIEW_COPY.incorrect).toBe('Incorrect');
    expect(REVIEW_COPY.score).toBe('Score');
    expect(REVIEW_COPY.time).toBe('Time');
    expect(REVIEW_COPY.attemptsHeading).toBe('Your Attempts');
    expect(REVIEW_COPY.noAttempts).toBe('No attempts');
    expect(REVIEW_COPY.answer).toBe('Answer');
    expect(REVIEW_COPY.named).toBe('Named');
    expect(REVIEW_COPY.attempt(2)).toBe('Attempt 2');
    expect(REVIEW_COPY.prev).toBe('Prev');
    expect(REVIEW_COPY.next).toBe('Next');
  });
});
