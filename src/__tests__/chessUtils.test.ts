import { ChessGame } from '../chessGame';
import {
  toColor,
  buildQuizPgn,
  formatMoveSequence,
  fenMoveContext,
  parsePgnHeader,
  withPgnTags,
  moveNumberLabel,
  normalisePgnForReading,
  pgnTagBlock,
  rewriteStartTags,
  sanToUci,
  engineMovesFirst,
  START_FEN,
} from '../chessUtils';
import { parsePgnTree } from '../moveTree';

const newGame = (fen?: string): ChessGame => {
  const g = ChessGame.fromFen(fen);
  if (!g) throw new Error('bad fixture FEN');
  return g;
};

describe('START_FEN', () => {
  test('is the standard starting position', () => {
    expect(START_FEN).toBe(newGame().fen);
  });
});

describe('toColor', () => {
  test('returns white at the start of the game', () => {
    expect(toColor(newGame())).toBe('white');
  });

  test('returns black after white plays e4', () => {
    const game = newGame();
    game.play('e4');
    expect(toColor(game)).toBe('black');
  });
});

describe('fenMoveContext', () => {
  test('starting FEN returns white to move at move 1', () => {
    expect(fenMoveContext(START_FEN)).toEqual({ color: 'w', fullMove: 1 });
  });

  test('extracts black-to-move and correct full-move number', () => {
    // After 1.e4 e5 2.Nf3 — it is black's turn, fullmove = 2
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
    expect(fenMoveContext(fen)).toEqual({ color: 'b', fullMove: 2 });
  });

  test('empty string returns defaults', () => {
    expect(fenMoveContext('')).toEqual({ color: 'w', fullMove: 1 });
  });

  test('a 3-token FEN returns defaults (D12)', () => {
    expect(fenMoveContext('8/8/8/8/8/8/8/8 b -')).toEqual({ color: 'w', fullMove: 1 });
  });
});

describe('formatMoveSequence', () => {
  // ── Empty ──────────────────────────────────────────────────────────────────

  test('empty array returns empty string', () => {
    expect(formatMoveSequence([])).toBe('');
  });

  // ── White starts ───────────────────────────────────────────────────────────

  test('white starts: single move', () => {
    expect(formatMoveSequence(['e4'])).toBe('1. e4');
  });

  test('white starts: one full pair', () => {
    expect(formatMoveSequence(['e4', 'e5'])).toBe('1. e4 e5');
  });

  test('white starts: two full pairs', () => {
    expect(formatMoveSequence(['e4', 'e5', 'Nf3', 'Nc6'])).toBe('1. e4 e5 2. Nf3 Nc6');
  });

  test('white starts: odd number of moves (white has last move)', () => {
    expect(formatMoveSequence(['e4', 'e5', 'Nf3'])).toBe('1. e4 e5 2. Nf3');
  });

  test('white starts: custom start move number', () => {
    expect(formatMoveSequence(['Nf3', 'Nc6'], 'w', 5)).toBe('5. Nf3 Nc6');
  });

  // ── Black starts ───────────────────────────────────────────────────────────

  test('black starts: single move uses ellipsis notation', () => {
    expect(formatMoveSequence(['e5'], 'b', 1)).toBe('1... e5');
  });

  test('black starts: black then white — white gets next move number', () => {
    expect(formatMoveSequence(['e5', 'Nf3'], 'b', 1)).toBe('1... e5 2. Nf3');
  });

  test('black starts: three moves — move numbers are correct throughout', () => {
    expect(formatMoveSequence(['e5', 'Nf3', 'Nc6'], 'b', 1)).toBe('1... e5 2. Nf3 Nc6');
  });

  test('black starts: four moves — two full pairs from black', () => {
    expect(formatMoveSequence(['e5', 'Nf3', 'Nc6', 'Bb5'], 'b', 1)).toBe('1... e5 2. Nf3 Nc6 3. Bb5');
  });

  test('black starts: custom start move number', () => {
    expect(formatMoveSequence(['Nc6', 'Bb5'], 'b', 3)).toBe('3... Nc6 4. Bb5');
  });
});

// FEN for position after 1.e4 — it is BLACK's turn (active color = 'b')
const FEN_AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
// FEN for position after 1.e4 e5 — it is WHITE's turn (active color = 'w', fullmove = 2)
const FEN_AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

describe('buildQuizPgn', () => {
  test('returns empty string when no moves given', () => {
    expect(buildQuizPgn(START_FEN, [])).toBe('');
  });

  test('returns empty string when all SANs are invalid', () => {
    expect(buildQuizPgn(START_FEN, ['zz9', 'invalid'])).toBe('');
  });

  // ── White-to-move starting position ─────────────────────────────────────────

  test('white-to-move: single white move — no FEN tag, standard notation', () => {
    const pgn = buildQuizPgn(START_FEN, ['e4']);
    expect(pgn).toBe('1. e4 *');
    // No FEN tag for starting position
    expect(pgn).not.toContain('[FEN');
  });

  test('white-to-move: two moves (white + black) — move numbers correct', () => {
    const pgn = buildQuizPgn(START_FEN, ['e4', 'e5']);
    expect(pgn).toBe('1. e4 e5 *');
  });

  test('white-to-move: four moves — move numbers advance correctly', () => {
    const pgn = buildQuizPgn(START_FEN, ['e4', 'e5', 'Nf3', 'Nc6']);
    expect(pgn).toBe('1. e4 e5 2. Nf3 Nc6 *');
  });

  test('white-to-move from non-start position: includes FEN tag', () => {
    const pgn = buildQuizPgn(FEN_AFTER_E4_E5, ['Nf3']);
    expect(pgn).toContain('[FEN "' + FEN_AFTER_E4_E5 + '"]');
    expect(pgn).toContain('[SetUp "1"]');
    // First move is white's move 2
    expect(pgn).toContain('2. Nf3');
  });

  // ── Black-to-move starting position ─────────────────────────────────────────

  test('black-to-move: single black move — uses ellipsis notation', () => {
    const pgn = buildQuizPgn(FEN_AFTER_E4, ['e5']);
    // Must use "1..." not "1." so pgn-reader assigns turn='b' to first move
    expect(pgn).toContain('1... e5');
    expect(pgn).not.toContain('1. e5'); // NOT white notation
    expect(pgn).toContain('[FEN "' + FEN_AFTER_E4 + '"]');
  });

  test('black-to-move: two moves (black + white) — correct notation', () => {
    const pgn = buildQuizPgn(FEN_AFTER_E4, ['e5', 'Nf3']);
    // Black's first move uses ellipsis, then white gets the next move number
    expect(pgn).toContain('1... e5');
    expect(pgn).toContain('2. Nf3');
    expect(pgn).not.toContain('1. e5');
  });

  test('black-to-move: three moves — move numbers advance correctly', () => {
    const pgn = buildQuizPgn(FEN_AFTER_E4, ['e5', 'Nf3', 'Nc6']);
    expect(pgn).toContain('1... e5 2. Nf3 Nc6');
  });

  // ── playerColor derivation (integration with QuizEvaluator) ─────────────────

  test('white-to-move pgn: pgn-reader assigns turn=w to first move', () => {
    // Verifies the PGN format is correct for QuizEvaluator to set playerColor='w'
    const pgn = buildQuizPgn(START_FEN, ['e4']);
    // "1. e4" — standard white notation, pgn-reader should read turn='w'
    expect(pgn).toMatch(/^1\. e4/);
  });

  test('black-to-move pgn: pgn-reader assigns turn=b to first move', () => {
    // Verifies the PGN format is correct for QuizEvaluator to set playerColor='b'
    const pgn = buildQuizPgn(FEN_AFTER_E4, ['e5']);
    // "1... e5" — ellipsis notation, pgn-reader should read turn='b'
    expect(pgn).toMatch(/1\.\.\. e5/);
  });

  // ── Edge cases ───────────────────────────────────────────────────────────────

  test('stops at first invalid SAN and uses moves up to that point', () => {
    const pgn = buildQuizPgn(START_FEN, ['e4', 'INVALID', 'd4']);
    // Only 'e4' is valid (Chess.js throws on INVALID, stopping the loop)
    expect(pgn).toBe('1. e4 *');
  });

  test('fullmove counter from FEN is used for move numbering', () => {
    // After 1.e4 e5 2.Nf3 Nc6 it's white's turn, fullmove = 3
    const fenMove3 = newGame(FEN_AFTER_E4_E5);
    fenMove3.play('Nf3');
    fenMove3.play('Nc6');
    const fen3 = fenMove3.fen; // fullmove = 2 (after Nc6, next is white's move 2 in this line)
    // Actually FEN_AFTER_E4_E5 has fullmove=2, after Nf3 Nc6 it becomes fullmove=3
    const pgn = buildQuizPgn(fen3, ['Bc4']);
    // Should use the correct move number from FEN, not hardcoded '1.'
    expect(pgn).toMatch(/\d+\. Bc4/);
    expect(pgn).not.toMatch(/^1\. Bc4/); // fullmove should be > 1
  });
});

describe('sanToUci', () => {
  test('converts a plain move', () => {
    expect(sanToUci(START_FEN, 'e4')).toBe('e2e4');
  });

  test('includes the promotion letter', () => {
    expect(sanToUci('8/P6k/8/8/8/8/8/4K3 w - - 0 1', 'a8=Q')).toBe('a7a8q');
  });

  test('returns null for an illegal move', () => {
    expect(sanToUci(START_FEN, 'e5')).toBeNull();
  });

  test('returns null for an invalid FEN', () => {
    expect(sanToUci('not-a-fen', 'e4')).toBeNull();
  });
});

describe('engineMovesFirst', () => {
  test('the engine moves first when the player is black from the start position', () => {
    expect(engineMovesFirst(START_FEN, 'black')).toBe(true);
  });

  test('the player moves first when the player is white from the start position', () => {
    expect(engineMovesFirst(START_FEN, 'white')).toBe(false);
  });

  test('a black-to-move position flips both answers', () => {
    expect(engineMovesFirst(FEN_AFTER_E4, 'white')).toBe(true);
    expect(engineMovesFirst(FEN_AFTER_E4, 'black')).toBe(false);
  });
});

describe('withPgnTags', () => {
  const SETUP_FEN = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 7';

  test('an empty PGN with one tag gives the tag, a blank line and *', () => {
    expect(withPgnTags('', { Event: 'x' })).toBe('[Event "x"]\n\n*');
  });

  test('a stored SAN list with a FEN gets SetUp, FEN, a blank line and the moves', () => {
    expect(withPgnTags('e4 e5', { FEN: SETUP_FEN })).toBe(`[SetUp "1"]\n[FEN "${SETUP_FEN}"]\n\ne4 e5`);
  });

  test('ChessGame.pgn() output for a set-up start keeps its FEN, orders the roster and swaps * for the result', () => {
    const game = ChessGame.replay(SETUP_FEN, ['Kd7', 'e4']).game;
    const out = withPgnTags(game.pgn(), { White: 'A', Black: 'B', Result: '1-0' });
    expect(out).toBe(
      `[White "A"]\n[Black "B"]\n[Result "1-0"]\n[SetUp "1"]\n[FEN "${SETUP_FEN}"]\n\n7... Kd7 8. e4 1-0`,
    );
  });

  test('a given tag overrides the same tag already in the PGN', () => {
    const out = withPgnTags('[Event "old"]\n\n1. e4 *', { Event: 'new' });
    expect(out.match(/Event/g)).toHaveLength(1);
    expect(parsePgnHeader(out).Event).toBe('new');
  });

  test('an unknown tag is written after the roster', () => {
    const out = withPgnTags('1. e4 *', { WhiteElo: '1500', White: 'A' });
    expect(out).toBe('[White "A"]\n[WhiteElo "1500"]\n\n1. e4 *');
  });

  test('parsePgnHeader round-trips every tag', () => {
    const tags = { Event: 'E', Site: 'S', Date: '2026.10.19', Round: '1', White: 'A', Black: 'B', Result: '1-0', WhiteElo: '1500', FEN: SETUP_FEN };
    const parsed = parsePgnHeader(withPgnTags('7... Kd7 8. e4 *', tags));
    expect(parsed).toEqual({ ...tags, SetUp: '1' });
  });
});

describe('normalisePgnForReading (pgn-check-single-source-plan.md D13)', () => {
  const FEN_0_0 = '8/p4p1p/k7/8/8/4K3/P4P1P/8 w - - 0 0';
  const FEN_0_1 = '8/p4p1p/k7/8/8/4K3/P4P1P/8 w - - 0 1';

  test('escaped brackets in a tag value are unescaped; an escaped quote and backslash stay', () => {
    const pgn = '[Black "\\[+0133.10g2b8\\]"]\n[White "say \\"hi\\" \\\\ ok"]\n\n1. e4 *';
    const result = normalisePgnForReading(pgn);
    expect(result.pgn).toBe('[Black "[+0133.10g2b8]"]\n[White "say \\"hi\\" \\\\ ok"]\n\n1. e4 *');
    expect(result.nullVariations).toBe(0);
    expect(result.mainLineNull).toBe(false);
  });

  test('escaped brackets in move text are left alone', () => {
    const pgn = '[Event "x"]\n\n1. e4 { a \\[note\\] } e5 *';
    expect(normalisePgnForReading(pgn).pgn).toBe(pgn);
  });

  test('a FEN with fullmove 0 reads as 1, and the copy gains [SetUp "1"] (pgn-start-position-single-source-plan D2)', () => {
    const result = normalisePgnForReading(`[FEN "${FEN_0_0}"]\n\n1. Kf4 *`);
    expect(result.pgn).toBe(`[SetUp "1"]\n[FEN "${FEN_0_1}"]\n\n1. Kf4 *`);
  });

  test('a five-field FEN tag is left as written', () => {
    const five = '8/p4p1p/k7/8/8/4K3/P4P1P/8 w - 0 10';
    const pgn = `[SetUp "1"]\n[FEN "${five}"]\n\n1. Kf4 *`;
    expect(normalisePgnForReading(pgn).pgn).toBe(pgn);
  });

  test('a FEN sharing a line with SetUp is edited in place', () => {
    const result = normalisePgnForReading(`[SetUp "1"][FEN "${FEN_0_0}"]\n\n1. Kf4 *`);
    expect(result.pgn).toBe(`[SetUp "1"][FEN "${FEN_0_1}"]\n\n1. Kf4 *`);
  });

  test('a four-field FEN gains its halfmove and fullmove', () => {
    const result = normalisePgnForReading('[SetUp "1"]\n[FEN "8/p4p1p/k7/8/8/4K3/P4P1P/8 w - -"]\n\n1. Kf4 *');
    expect(result.pgn).toBe(`[SetUp "1"]\n[FEN "${FEN_0_1}"]\n\n1. Kf4 *`);
  });

  test('a canonical PGN comes back as the same string', () => {
    const pgn = `[SetUp "1"]\n[FEN "${FEN_0_1}"]\n\n1. Kf4 (1. Kd4) *`;
    expect(normalisePgnForReading(pgn).pgn).toBe(pgn);
  });

  test('a FEN tag inside a move-text comment is left alone and the game still reads', () => {
    const pgn = `[Event "x"]\n\n1. e4 { [FEN "${FEN_0_0}"] } e5 *`;
    expect(normalisePgnForReading(pgn).pgn).toBe(pgn);
    expect(parsePgnTree(pgn)).not.toBeNull();
  });

  test('a variation holding Z0 is removed and counted', () => {
    const result = normalisePgnForReading('1. e4 e5 (1... c5 Z0) 2. Nf3 *');
    expect(result).toEqual({ pgn: '1. e4 e5  2. Nf3 *', nullVariations: 1, mainLineNull: false });
  });

  test('a nested variation holding a null move removes only the inner one', () => {
    const result = normalisePgnForReading('1. e4 e5 (1... c5 2. Nf3 (2. c3 Z0) 2... d6) 2. Nf3 *');
    expect(result.pgn).toBe('1. e4 e5 (1... c5 2. Nf3  2... d6) 2. Nf3 *');
    expect(result.nullVariations).toBe(1);
  });

  test('a variation holding -- is removed and counted', () => {
    const result = normalisePgnForReading('1. e4 e5 (1... -- 2. d4) 2. Nf3 *');
    expect(result).toEqual({ pgn: '1. e4 e5  2. Nf3 *', nullVariations: 1, mainLineNull: false });
  });

  test('Z0 and -- inside comments and tag values are untouched and uncounted', () => {
    const pgn = '[White "Z0"]\n[Event "A -- B"]\n\n1. e4 { Z0 -- } e5 ; Z0 -- here\n2. Nf3 *';
    expect(normalisePgnForReading(pgn)).toEqual({ pgn, nullVariations: 0, mainLineNull: false });
  });

  test('a parenthesis inside a comment is not a variation', () => {
    const result = normalisePgnForReading('1. e4 { ( } e5 (1... c5 Z0) 2. Nf3 *');
    expect(result.pgn).toBe('1. e4 { ( } e5  2. Nf3 *');
    expect(result.nullVariations).toBe(1);
  });

  test('a null move in the main line sets mainLineNull and changes nothing', () => {
    const pgn = '1. e4 Z0 2. Nf3 *';
    expect(normalisePgnForReading(pgn)).toEqual({ pgn, nullVariations: 0, mainLineNull: true });
  });
});

describe('moveNumberLabel', () => {
  const BLACK_TO_MOVE_7 = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 7';

  test('start position: white plies are numbered, black only when it opens a line', () => {
    expect(moveNumberLabel(START_FEN, 0, false)).toBe('1.');
    expect(moveNumberLabel(START_FEN, 1, true)).toBe('1...');
    expect(moveNumberLabel(START_FEN, 1, false)).toBe('');
    expect(moveNumberLabel(START_FEN, 2, false)).toBe('2.');
  });

  test('black to move at full-move 7 numbers from 7', () => {
    expect(moveNumberLabel(BLACK_TO_MOVE_7, 0, true)).toBe('7...');
    expect(moveNumberLabel(BLACK_TO_MOVE_7, 1, false)).toBe('8.');
    expect(moveNumberLabel(BLACK_TO_MOVE_7, 2, true)).toBe('8...');
  });

  test('an unreadable start FEN is numbered from 1.', () => {
    expect(moveNumberLabel('garbage', 0, false)).toBe('1.');
  });
});

describe('pgnTagBlock (pgn-start-position-single-source-plan D1)', () => {
  test('is the leading blank and tag lines, LF and CRLF', () => {
    expect(pgnTagBlock('[Event "x"]\n[White "A"]\n\n1. e4 *')).toBe('[Event "x"]\n[White "A"]\n');
    expect(pgnTagBlock('[Event "x"]\r\n\r\n1. e4 *')).toBe('[Event "x"]\r\n\r');
  });

  test('a game with no tags has an empty block', () => {
    expect(pgnTagBlock('1. e4 e5 *')).toBe('');
  });

  test('a FEN tag inside a move comment is not in it', () => {
    expect(pgnTagBlock('[Event "x"]\n\n1. e4 { [FEN "8/8/8/8/8/8/8/8 w - - 0 1"] } *')).not.toContain('FEN');
  });

  test('a one-line SetUp and FEN block is returned whole', () => {
    const block = '[SetUp "1"][FEN "4k3/8/8/8/8/8/8/4K3 w - - 0 1"]';
    expect(pgnTagBlock(`${block}\n\n1. Kd2 *`)).toBe(`${block}\n`);
  });
});

describe('rewriteStartTags (pgn-start-position-single-source-plan D2)', () => {
  const OLD = '4k3/8/8/8/8/8/8/4K3 w - - 0 0';
  const NEW = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

  test('replaces the FEN value in the tag block only', () => {
    expect(rewriteStartTags(`[SetUp "1"]\n[FEN "${OLD}"]\n\n1. Kd2 *`, NEW)).toBe(`[SetUp "1"]\n[FEN "${NEW}"]\n\n1. Kd2 *`);
  });

  test('inserts SetUp on its own line before a FEN that starts a line', () => {
    expect(rewriteStartTags(`[Event "x"]\n[FEN "${OLD}"]\n\n1. Kd2 *`, NEW)).toBe(`[Event "x"]\n[SetUp "1"]\n[FEN "${NEW}"]\n\n1. Kd2 *`);
  });

  test('inserts SetUp inline before a FEN that shares a line', () => {
    expect(rewriteStartTags(`[Event "x"][FEN "${OLD}"]\n\n1. Kd2 *`, NEW)).toBe(`[Event "x"][SetUp "1"][FEN "${NEW}"]\n\n1. Kd2 *`);
  });

  test('corrects [SetUp "0"]', () => {
    expect(rewriteStartTags(`[SetUp "0"]\n[FEN "${OLD}"]\n\n1. Kd2 *`, NEW)).toBe(`[SetUp "1"]\n[FEN "${NEW}"]\n\n1. Kd2 *`);
  });

  test('no FEN tag, or nothing to change, returns the same string', () => {
    const none = '[Event "x"]\n\n1. e4 *';
    expect(rewriteStartTags(none, NEW)).toBe(none);
    const canonical = `[SetUp "1"]\n[FEN "${NEW}"]\n\n1. Kd2 *`;
    expect(rewriteStartTags(canonical, NEW)).toBe(canonical);
  });

  test('a FEN-shaped string in move text is untouched', () => {
    const pgn = `[Event "x"]\n\n1. e4 { [FEN "${OLD}"] } *`;
    expect(rewriteStartTags(pgn, NEW)).toBe(pgn);
  });
});
