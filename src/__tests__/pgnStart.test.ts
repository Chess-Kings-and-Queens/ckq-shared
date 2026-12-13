import {
  pgnStartPosition,
  pgnStartFen,
  repairPgnStartFen,
  repairPgnTextStartFens,
  PUZZLE_START_ERROR_MESSAGE,
  withoutStartTags,
} from '../pgnStart';
import { START_FEN, splitPgnGames, parsePgnHeader, withPgnTags } from '../chessUtils';
import { checkPgn } from '../pgnCheck';
import { parsePgnTree, treeToPgn } from '../moveTree';
import { applyNotationEdit } from '../notationEdit';

// Real PGN from pgn-start-position-single-source-plan §1 (Week 21.1 Basic Rook Endgame g5, Week 24.1 King Walk g10).
const ROOK_0_0 = '8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 0';
const ROOK_0_1 = '8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 1';
const KING_WALK_5 = 'rn3r2/pbppq1p1/1p2pN2/8/3P2NP/6P1/PPP1BP1R/R3K1k1 w - 0 10';
const NO_KINGS = '8/8/8/8/8/8/2P1P3/8 w - - 0 1';
const SIDE_NOT_TO_MOVE_IN_CHECK = '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1';

const BOM = String.fromCharCode(0xfeff);

const game = (fen: string | null, moves = '1. Rg3 *', opts: { setUp?: boolean } = {}): string => {
  const setUp = opts.setUp === false || fen === null ? '' : '[SetUp "1"]\n';
  const fenTag = fen === null ? '' : `[FEN "${fen}"]\n`;
  return `[Event "Week 21.1"]\n[White "A"]\n[Black "B"]\n${setUp}${fenTag}\n${moves}`;
};

describe('pgnStartPosition (pgn-start-position-single-source-plan D1-D3)', () => {
  test('no FEN tag is the standard start, not from a tag', () => {
    expect(pgnStartPosition(game(null, '1. e4 *'))).toEqual({ ok: true, fen: START_FEN, fromTag: false, legal: true });
  });

  test('a fullmove-0 FEN reads as the canonical FEN and is legal', () => {
    expect(pgnStartPosition(game(ROOK_0_0))).toEqual({ ok: true, fen: ROOK_0_1, fromTag: true, legal: true });
  });

  test('a FEN without SetUp is the start', () => {
    expect(pgnStartPosition(game(ROOK_0_1, '1. Rg3 *', { setUp: false }))).toEqual({ ok: true, fen: ROOK_0_1, fromTag: true, legal: true });
  });

  test.each([
    ['a five-field FEN', KING_WALK_5],
    ['text that is not a FEN', 'not a fen'],
    ['a nine-rank placement', '8/8/8/8/8/8/8/8/8 w - - 0 1'],
  ])('%s is start-fen-unreadable', (_label, fen) => {
    expect(pgnStartPosition(game(fen))).toEqual({ ok: false, fromTag: true, problem: 'start-fen-unreadable' });
  });

  test('a no-king diagram reads but is not legal', () => {
    expect(pgnStartPosition(game(NO_KINGS, '*'))).toEqual({ ok: true, fen: NO_KINGS, fromTag: true, legal: false });
  });

  test('the side not to move in check is not legal', () => {
    const start = pgnStartPosition(game(SIDE_NOT_TO_MOVE_IN_CHECK, '*'));
    expect(start.ok && start.legal).toBe(false);
  });

  test('a FEN tag in a move comment is never the start (tag block only, D1)', () => {
    const comment = '{ [FEN "8/8/8/8/8/8/8/8 w - - 0 1"] }';
    const withHead = game(ROOK_0_1, `1. Rg3 ${comment} *`);
    expect(pgnStartPosition(withHead)).toEqual({ ok: true, fen: ROOK_0_1, fromTag: true, legal: true });
    expect(checkPgn(withHead).usable).toBe(true);
    expect(pgnStartPosition(game(null, `1. e4 ${comment} *`))).toEqual({ ok: true, fen: START_FEN, fromTag: false, legal: true });
  });

  test('two FEN tags in the tag block: the last, as the reader reads it', () => {
    const FIRST = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
    const pgn = `[SetUp "1"]\n[FEN "${FIRST}"]\n[FEN "${ROOK_0_1}"]\n\n1. Rg3 *`;
    const start = pgnStartPosition(pgn);
    expect(start.ok && start.fen).toBe(ROOK_0_1);
    expect(parsePgnTree(pgn)?.fen).toBe(ROOK_0_1);
  });
});

describe('pgnStartFen', () => {
  test('the canonical FEN when legal; null for illegal and unreadable', () => {
    expect(pgnStartFen(game(ROOK_0_0))).toBe(ROOK_0_1);
    expect(pgnStartFen(game(null, '1. e4 *'))).toBe(START_FEN);
    expect(pgnStartFen(game(NO_KINGS, '*'))).toBeNull();
    expect(pgnStartFen(game(KING_WALK_5))).toBeNull();
  });
});

describe('repairPgnStartFen', () => {
  test('0 0 becomes 0 1 and every other byte is equal', () => {
    const before = game(ROOK_0_0);
    const result = repairPgnStartFen(before);
    expect(result.repaired).toBe(true);
    expect(result.pgn).toBe(before.replace(ROOK_0_0, ROOK_0_1));
  });

  test('a missing SetUp is inserted on its own line before the FEN', () => {
    const result = repairPgnStartFen(game(ROOK_0_1, '1. Rg3 *', { setUp: false }));
    expect(result.repaired).toBe(true);
    expect(result.pgn).toBe(game(ROOK_0_1));
  });

  test('[SetUp "0"] becomes "1"', () => {
    const result = repairPgnStartFen(game(ROOK_0_1).replace('[SetUp "1"]', '[SetUp "0"]'));
    expect(result.repaired).toBe(true);
    expect(result.pgn).toBe(game(ROOK_0_1));
  });

  test('one-line tags [SetUp][FEN] are handled inline', () => {
    const result = repairPgnStartFen(`[SetUp "1"][FEN "${ROOK_0_0}"]\n\n1. Rg3 *`);
    expect(result).toEqual({ pgn: `[SetUp "1"][FEN "${ROOK_0_1}"]\n\n1. Rg3 *`, repaired: true });
  });

  test('a FEN-shaped tag inside a move comment is untouched', () => {
    const pgn = game(null, `1. e4 { [FEN "${ROOK_0_0}"] } *`);
    expect(repairPgnStartFen(pgn)).toEqual({ pgn, repaired: false });
  });

  test('a five-field FEN is unchanged and not repaired', () => {
    const pgn = game(KING_WALK_5);
    expect(repairPgnStartFen(pgn)).toEqual({ pgn, repaired: false });
  });

  test('a canonical game with SetUp returns the same reference', () => {
    const pgn = game(ROOK_0_1);
    expect(repairPgnStartFen(pgn).pgn).toBe(pgn);
    expect(repairPgnStartFen(pgn).repaired).toBe(false);
  });
});

describe('repairPgnTextStartFens', () => {
  const ONE = game(null, '1. e4 e5 *');
  const TWO = game(ROOK_0_0);
  const THREE = game(null, '1. d4 d5 *');

  test('game 2 of 3 is repaired, games 1 and 3 and the separators are byte-identical', () => {
    const raw = `${ONE}\n\n${TWO}\n\n${THREE}`;
    const result = repairPgnTextStartFens(raw);
    expect(result.repairedGames).toEqual([2]);
    expect(result.text).toBe(`${ONE}\n\n${TWO.replace(ROOK_0_0, ROOK_0_1)}\n\n${THREE}`);
  });

  test('a BOM and CRLF input keep every byte outside the repaired tag', () => {
    const raw = `${BOM}${[ONE, TWO].join('\n\n')}`.replace(/\n/g, '\r\n');
    const result = repairPgnTextStartFens(raw);
    expect(result.repairedGames).toEqual([2]);
    expect(result.text).toBe(raw.replace(ROOK_0_0, ROOK_0_1));
  });

  test('blank text is returned as is', () => {
    expect(repairPgnTextStartFens('  \n')).toEqual({ text: '  \n', repairedGames: [] });
  });

  test('splitPgnGames returns substrings of its input (the property the repair relies on)', () => {
    const raw = `${BOM}${[ONE, TWO, THREE].join('\r\n\r\n')}`;
    for (const g of splitPgnGames(raw)) expect(raw.includes(g)).toBe(true);
  });
});

describe('PUZZLE_START_ERROR_MESSAGE', () => {
  test('is the coach-facing text', () => {
    expect(PUZZLE_START_ERROR_MESSAGE).toBe("This puzzle can't be shown — ask your coach.");
  });
});

describe('withoutStartTags', () => {
  test('drops FEN and SetUp, keeps the rest, does not mutate its input', () => {
    const input = { White: 'A', FEN: ROOK_0_1, SetUp: '1', Event: 'E' };
    expect(withoutStartTags(input)).toEqual({ White: 'A', Event: 'E' });
    expect(input).toEqual({ White: 'A', FEN: ROOK_0_1, SetUp: '1', Event: 'E' });
  });

  test('a position PGN re-rooted then written with the carried header starts from the new root', () => {
    const pgn = '[White "A"]\n[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]\n\n1... e5 2. Nf3 Nc6 3. Bb5 a6 *';
    const root = parsePgnTree(pgn);
    if (!root) throw new Error('fixture did not parse');
    const nc6 = root.children[0].children[0].children[0];
    const r = applyNotationEdit('deletePrevious', root, root, nc6);
    const out = withPgnTags(treeToPgn(r.root, { comments: true }), withoutStartTags(parsePgnHeader(pgn)));
    const back = parsePgnTree(out);
    expect(back?.fen).toBe(r.root.fen);
    expect(parsePgnHeader(out).White).toBe('A');
  });
});
