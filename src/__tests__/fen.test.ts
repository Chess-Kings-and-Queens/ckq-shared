import { canonicalStartFen, fenFields, fenFromFields } from '../fen';
import * as shared from '../index';
import { START_FEN } from '../chessUtils';

describe('fenFields', () => {
  test('start FEN gives six fields', () => {
    expect(fenFields(START_FEN)).toEqual({
      placement: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
      turn: 'w',
      castling: 'KQkq',
      enPassant: '-',
      halfmove: 0,
      fullmove: 1,
    });
  });

  test('a 4-field FEN defaults halfmove 0 and fullmove 1', () => {
    expect(fenFields('8/8/4k3/8/4K3/8/8/8 b - -')).toMatchObject({ turn: 'b', halfmove: 0, fullmove: 1 });
  });

  test.each([
    ['empty string', ''],
    ['undefined', undefined],
    ['a number', 42],
    ['turn field not w/b', 'not a fen at all'],
    ['three tokens', '8/8/8/8/8/8/8/8 w -'],
  ])('null for %s', (_label, value) => {
    expect(fenFields(value)).toBeNull();
  });

  test('placement is returned as written', () => {
    expect(fenFields('x/y w - - 0 1')?.placement).toBe('x/y');
  });

  test('leading and trailing whitespace is trimmed', () => {
    expect(fenFields(`  ${START_FEN}  `)?.turn).toBe('w');
  });
});

describe('fenFromFields', () => {
  test('round-trips the start FEN', () => {
    const f = fenFields(START_FEN);
    expect(f).not.toBeNull();
    expect(fenFromFields(f!)).toBe(START_FEN);
  });
});

describe('canonicalStartFen (pgn-start-position-single-source-plan D1, D2)', () => {
  const PLACEMENT = '8/6R1/8/8/1kp5/8/7r/2K5';

  test('fullmove 0 reads as 1', () => {
    expect(canonicalStartFen(`${PLACEMENT} w - - 0 0`)).toBe(`${PLACEMENT} w - - 0 1`);
  });
  test('a four-field FEN gains 0 1', () => {
    expect(canonicalStartFen(`${PLACEMENT} w - -`)).toBe(`${PLACEMENT} w - - 0 1`);
  });
  test('a canonical FEN returns an equal string', () => {
    expect(canonicalStartFen(START_FEN)).toBe(START_FEN);
  });
  test('extra spaces are collapsed', () => {
    expect(canonicalStartFen(`  ${PLACEMENT}   w  -  -  3  7 `)).toBe(`${PLACEMENT} w - - 3 7`);
  });
  test('a five-field FEN is null (which field is missing is unknowable)', () => {
    expect(canonicalStartFen('rn3r2/pbppq1p1/1p2pN2/8/3P2NP/6P1/PPP1BP1R/R3K1k1 w - 0 10')).toBeNull();
  });
  test('a seven-field FEN is null', () => {
    expect(canonicalStartFen(`${PLACEMENT} w - - 0 1 extra`)).toBeNull();
  });
  test('a turn that is not w or b is null', () => {
    expect(canonicalStartFen(`${PLACEMENT} x - - 0 1`)).toBeNull();
  });
});

describe('package index', () => {
  test.each(['fenFields', 'fenFromFields'])('%s is exported', (name) => {
    expect(typeof (shared as Record<string, unknown>)[name]).toBe('function');
  });
});
