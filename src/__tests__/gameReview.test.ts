import {
  GAME_REVIEW_COPY,
  PREPARING_REFRESH_MS,
  STRATEGIC_REVIEW_INTRO,
  gameMomentEyebrow,
  gameReviewBoardTarget,
  gameReviewButton,
  gameReviewIntro,
  gameReviewRoundOffset,
  gameReviewStartRound,
  gameReviewSummaryText,
  gameReviewTacticalCount,
} from '../gameReview';
import type { GameAnalysisQuestion, GameAnalysisRecord, GameAnalysisSummary } from '../types/gameAnalysis';

const question = (kind: GameAnalysisQuestion['kind']): GameAnalysisQuestion => ({
  prompt: 'p',
  question: 'What is a better move?',
  side: 'own',
  pgn: '1. e4',
  attemptNumber: 1,
  attemptsAllowed: 3,
  done: false,
  solved: false,
  revealed: false,
  playedSan: 'e4',
  kind,
});

const record = (
  tactical: number,
  strategic: number,
  overrides: Partial<GameAnalysisRecord> = {},
): GameAnalysisRecord => ({
  gameId: 'g-1',
  status: 'ready',
  studentColor: 'white',
  questionSide: 'own',
  noMoments: false,
  completed: false,
  engineLocked: true,
  positionsCompleted: 0,
  questions: [
    ...Array.from({ length: tactical }, () => question('tactical')),
    ...Array.from({ length: strategic }, () => question('strategic')),
  ],
  questionCount: tactical + strategic,
  review: null,
  ...overrides,
});

const summary = (overrides: Partial<GameAnalysisSummary>): GameAnalysisSummary => ({
  status: 'none',
  completed: false,
  questionCount: 0,
  questionsDone: 0,
  ...overrides,
});

describe('gameMomentEyebrow', () => {
  it('names whose mistake it was, or the strategic moment', () => {
    expect(gameMomentEyebrow({ playedSan: 'e4', side: 'own' })).toBe('You made this mistake');
    expect(gameMomentEyebrow({ playedSan: 'e4', side: 'opponent', kind: 'tactical' })).toBe('Your opponent made this mistake');
    expect(gameMomentEyebrow({ playedSan: 'e4', side: 'opponent', kind: 'strategic' })).toBe('Strategic moment');
  });
});

describe('gameReviewIntro', () => {
  it('own mistakes: singular and plural', () => {
    expect(gameReviewIntro(record(3, 0))).toEqual({
      heading: 'Find the better moves',
      text: 'Your game has 3 key moments to review. In each one, a better move was available. Take your time and find it.',
    });
    expect(gameReviewIntro(record(1, 0))).toEqual({
      heading: 'Find the better move',
      text: 'Your game has 1 key moment to review. In each one, a better move was available. Take your time and find it.',
    });
  });

  it('opponent mistakes: singular and plural', () => {
    expect(gameReviewIntro(record(3, 0, { questionSide: 'opponent' })).text).toBe(
      "You didn't make any big mistakes in this game. Your opponent did, 3 times. Find what they should have played.",
    );
    expect(gameReviewIntro(record(1, 0, { questionSide: 'opponent' })).text).toContain('Your opponent did, 1 time.');
  });

  it('both sides', () => {
    expect(gameReviewIntro(record(3, 0, { questionSide: 'both' })).text).toBe(
      "Your game has 3 key moments to review. Some are your moves and some are your opponent's. In each one, a better move was available. Take your time and find it.",
    );
  });

  it('no tactical moments: the strategic intro', () => {
    expect(gameReviewIntro(record(0, 2))).toEqual({ heading: 'Strategic moments', text: STRATEGIC_REVIEW_INTRO.text });
    expect(STRATEGIC_REVIEW_INTRO).toEqual({
      heading: 'Strategic moments',
      text: 'In these positions the game was level, and a quieter move would have kept more. Find the better move.',
    });
  });
});

describe('rounds', () => {
  it('counts the tactical questions', () => {
    expect(gameReviewTacticalCount(record(2, 3))).toBe(2);
  });

  it('starts on the round the completed count reaches', () => {
    expect(gameReviewStartRound(record(2, 2, { positionsCompleted: 1 }))).toBe('tactical');
    expect(gameReviewStartRound(record(2, 2, { positionsCompleted: 2 }))).toBe('strategic-intro');
    expect(gameReviewStartRound(record(2, 2, { positionsCompleted: 3 }))).toBe('strategic');
    expect(gameReviewStartRound(record(0, 2, { positionsCompleted: 0 }))).toBe('strategic');
  });

  it('offsets a strategic board by the tactical count', () => {
    expect(gameReviewRoundOffset('tactical', 3)).toBe(0);
    expect(gameReviewRoundOffset('strategic', 3)).toBe(3);
    expect(gameReviewRoundOffset('strategic-intro', 3)).toBe(3);
  });

  it('remaps the next-question index to the board of the round', () => {
    expect(gameReviewBoardTarget('tactical', 1, 3)).toBe(1);
    expect(gameReviewBoardTarget('tactical', 3, 3)).toBeNull();
    expect(gameReviewBoardTarget('strategic', 4, 3)).toBe(1);
    expect(gameReviewBoardTarget('strategic', null, 3)).toBeNull();
    expect(gameReviewBoardTarget('tactical', null, 3)).toBeNull();
  });
});

describe('gameReviewSummaryText', () => {
  it('reads the backend counts, plural', () => {
    expect(gameReviewSummaryText({ moments: 3, firstTry: 1, laterTry: 1, shown: 1, strategic: 0 })).toBe(
      '3 key moments: 1 found first try, 1 on a later try, 1 answer shown',
    );
    expect(gameReviewSummaryText({ moments: 2, firstTry: 2, laterTry: 0, shown: 0, strategic: 0 })).toBe(
      '2 key moments: 2 found first try, 0 on a later try, 0 answers shown',
    );
  });

  it('singular', () => {
    expect(gameReviewSummaryText({ moments: 1, firstTry: 0, laterTry: 0, shown: 1, strategic: 0 })).toBe(
      '1 key moment: 0 found first try, 0 on a later try, 1 answer shown',
    );
  });

  it('adds the strategic moments', () => {
    expect(gameReviewSummaryText({ moments: 4, firstTry: 3, laterTry: 1, shown: 0, strategic: 2 })).toBe(
      '4 key moments: 3 found first try, 1 on a later try, 0 answers shown · 2 strategic moments',
    );
    expect(gameReviewSummaryText({ moments: 4, firstTry: 3, laterTry: 1, shown: 0, strategic: 1 })).toContain('· 1 strategic moment');
  });
});

describe('gameReviewButton', () => {
  it('has the six states and labels', () => {
    expect(gameReviewButton(summary({ status: 'ready', completed: true }))).toEqual({ kind: 'no-moments', label: 'No key moments' });
    expect(gameReviewButton(summary({ status: 'none' }))).toEqual({ kind: 'prepare', label: 'Prepare analysis' });
    expect(gameReviewButton(summary({ status: 'preparing' }))).toEqual({ kind: 'preparing', label: 'Preparing analysis…' });
    expect(gameReviewButton(summary({ status: 'ready', questionCount: 4 }))).toEqual({ kind: 'analyze', label: 'Analyze' });
    expect(gameReviewButton(summary({ status: 'ready', questionCount: 4, questionsDone: 2 }))).toEqual({ kind: 'analyze', label: 'Analyze (2/4)' });
    expect(gameReviewButton(summary({ status: 'ready', completed: true, questionCount: 4, questionsDone: 4 }))).toEqual({ kind: 'done', label: 'Analysis done' });
    expect(gameReviewButton(summary({ status: 'failed' }))).toEqual({ kind: 'failed', label: 'Analysis failed — Try again' });
  });
});

describe('copy', () => {
  it('holds the literal texts', () => {
    expect(PREPARING_REFRESH_MS).toBe(15000);
    expect(GAME_REVIEW_COPY.title).toBe('Game review');
    expect(GAME_REVIEW_COPY.notReady).toBe("This game's analysis is not ready yet.");
    expect(GAME_REVIEW_COPY.noMoments).toBe('No key moments found in this game. Well played!');
    expect(GAME_REVIEW_COPY.openGame).toBe('Open the game');
    expect(GAME_REVIEW_COPY.start).toBe('Start review');
    expect(GAME_REVIEW_COPY.continue).toBe('Continue');
    expect(GAME_REVIEW_COPY.close).toBe('Close');
    expect(GAME_REVIEW_COPY.sideTitle).toBe('Which side did you play?');
    expect(GAME_REVIEW_COPY.sides).toEqual([
      { value: 'white', label: 'White' },
      { value: 'black', label: 'Black' },
    ]);
    expect(GAME_REVIEW_COPY.sideLabel).toBe('I played');
    expect(GAME_REVIEW_COPY.sidePrepare).toBe('Prepare');
    expect(GAME_REVIEW_COPY.prepareFailed).toBe("Couldn't prepare this analysis. Please try again.");
  });
});
