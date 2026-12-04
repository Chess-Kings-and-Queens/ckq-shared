import {
  checkPgn,
  checkPgnText,
  acceptPgn,
  acceptPgnText,
  firstBlockingMessage,
  repairPgnTags,
  repairPgnText,
  splitRatingFromName,
  PGN_ISSUE_CODES,
  PGN_ISSUE_MESSAGES,
} from '../pgnCheck';
import { parsePgnHeader } from '../chessUtils';

const MOVES = '1. e4 { [%eval 0.2] [%clk 1:00:00] } e5 { [%eval 0.1] [%clk 0:59:58] } 2. Nf3 Nc6 1-0';

const CLEAN = `[Event "Club"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

${MOVES}`;

const RATED = `[Event "Round 4"]
[White "1849 Nico Alvarado-Yoshida"]
[Black "1872 Aileen Lou"]
[Result "1-0"]

${MOVES}`;

const codes = (pgn: string): string[] => checkPgn(pgn).issues.map((i) => i.code);

describe('checkPgn', () => {
  test('a clean game is usable with its ply count and no issues', () => {
    const result = checkPgn(CLEAN);
    expect(result.usable).toBe(true);
    expect(result.plies).toBe(4);
    expect(result.issues).toEqual([]);
  });

  test.each(['not a game', '[White "x"]\n\n1. e4 e5 2. Nf3 Qxf7 *', '1. e4 e5 2. Nf3 Qxf7 *'])(
    'an unreadable game reports only unreadable: %s',
    (pgn) => {
      expect(checkPgn(pgn)).toEqual({
        usable: false,
        plies: 0,
        issues: [{ code: 'unreadable', severity: 'blocking' }],
      });
    },
  );

  test('tags with no moves are no-moves and unusable', () => {
    const result = checkPgn('[White "Alice"]\n[Black "Bob"]\n[Result "*"]\n\n*');
    expect(result.usable).toBe(false);
    expect(result.plies).toBe(0);
    expect(result.issues).toEqual([{ code: 'no-moves', severity: 'blocking' }]);
  });

  test('a rating in the name with no Elo tag is rating-in-name for that side', () => {
    const result = checkPgn('[White "1849 Nico Alvarado-Yoshida"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0');
    expect(result.usable).toBe(true);
    expect(result.issues).toEqual([{ code: 'rating-in-name', severity: 'fixable', side: 'white' }]);
  });

  test('a rating in the name with an Elo tag set is not a repair issue', () => {
    const pgn = '[White "1849 Nico"]\n[WhiteElo "1849"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0';
    expect(codes(pgn)).toEqual([]);
  });

  test.each(['""', '"?"', '"0"'])('an empty-like Elo tag %s still allows the repair issue', (elo) => {
    const pgn = `[White "1849 Nico"]\n[WhiteElo ${elo}]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0`;
    expect(codes(pgn)).toEqual(['rating-in-name']);
  });

  test.each(['1849', '99 Name', '3500 Name'])('the name %s is not matched', (name) => {
    const pgn = `[White "${name}"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0`;
    expect(codes(pgn)).not.toContain('rating-in-name');
  });

  test('an empty or ? player is missing-player for that side', () => {
    const result = checkPgn('[White ""]\n[Black "?"]\n[Result "1-0"]\n\n1. e4 e5 1-0');
    expect(result.issues).toEqual([
      { code: 'missing-player', severity: 'advisory', side: 'white' },
      { code: 'missing-player', severity: 'advisory', side: 'black' },
    ]);
    expect(result.usable).toBe(true);
  });

  test.each([
    ['no Result tag', '[White "A"]\n[Black "B"]\n\n1. e4 e5 1-0'],
    ['an invalid Result tag', '[White "A"]\n[Black "B"]\n[Result "2-0"]\n\n1. e4 e5 1-0'],
  ])('%s is missing-result', (_label, pgn) => {
    expect(checkPgn(pgn).issues).toEqual([{ code: 'missing-result', severity: 'advisory' }]);
  });
});

describe('checkPgnText', () => {
  test.each(['', '   \n '])('blank text %j holds no games', (raw) => {
    expect(checkPgnText(raw)).toEqual({ games: 0, checks: [] });
  });

  test('three games where the second is unreadable', () => {
    const bad = '[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Qxf7 *';
    const result = checkPgnText([CLEAN, bad, CLEAN].join('\n\n'));
    expect(result.games).toBe(3);
    expect(result.checks.map((c) => c.usable)).toEqual([true, false, true]);
  });
});

describe('firstBlockingMessage', () => {
  const ok = checkPgn(CLEAN);
  const unreadable = checkPgn('not a game');
  const noMoves = checkPgn('[White "A"]\n\n*');

  test('unnumbered gives the plain message', () => {
    expect(firstBlockingMessage([ok, unreadable], false)).toBe(PGN_ISSUE_MESSAGES.unreadable);
    expect(firstBlockingMessage([noMoves], false)).toBe('PGN has no moves');
  });

  test('numbered prefixes the 1-based game number', () => {
    expect(firstBlockingMessage([ok, unreadable], true)).toBe('Game 2: PGN could not be read');
  });

  test('null when nothing blocks', () => {
    expect(firstBlockingMessage([ok, ok], true)).toBeNull();
    expect(firstBlockingMessage([], false)).toBeNull();
  });
});

describe('repairPgnTags', () => {
  test('repairs both sides, adds Elo tags and leaves moves and comments byte-identical', () => {
    const result = repairPgnTags(RATED);
    const tags = parsePgnHeader(result.pgn);
    expect(tags.White).toBe('Nico Alvarado-Yoshida');
    expect(tags.WhiteElo).toBe('1849');
    expect(tags.Black).toBe('Aileen Lou');
    expect(tags.BlackElo).toBe('1872');
    expect(tags.Event).toBe('Round 4');
    expect(result.pgn.endsWith(MOVES)).toBe(true);
    expect(result.repairs).toEqual([
      { code: 'rating-in-name', side: 'white', before: '1849 Nico Alvarado-Yoshida', name: 'Nico Alvarado-Yoshida', elo: 1849 },
      { code: 'rating-in-name', side: 'black', before: '1872 Aileen Lou', name: 'Aileen Lou', elo: 1872 },
    ]);
    expect(checkPgn(result.pgn).issues).toEqual([]);
  });

  test('a no-op returns the same string reference', () => {
    const result = repairPgnTags(CLEAN);
    expect(result.pgn).toBe(CLEAN);
    expect(result.repairs).toEqual([]);
  });
});

describe('repairPgnText', () => {
  test('a no-op returns the input reference', () => {
    const raw = `${CLEAN}\n\n${CLEAN}`;
    const result = repairPgnText(raw);
    expect(result.text).toBe(raw);
    expect(result.repairs).toEqual([]);
  });

  test('one game repaired of three, the others unchanged', () => {
    const result = repairPgnText([CLEAN, RATED, CLEAN].join('\n\n'));
    expect(result.repairs.map((r) => r.game)).toEqual([2, 2]);
    expect(result.text.endsWith(MOVES)).toBe(true);
    const games = checkPgnText(result.text);
    expect(games.games).toBe(3);
    expect(games.checks.every((c) => c.issues.length === 0)).toBe(true);
    expect(result.text.startsWith(CLEAN)).toBe(true);
    expect(result.text.endsWith(CLEAN)).toBe(true);
  });
});

describe('splitRatingFromName', () => {
  test('matches a rating followed by a name', () => {
    expect(splitRatingFromName('1849 Nico Alvarado-Yoshida')).toEqual({ name: 'Nico Alvarado-Yoshida', elo: 1849 });
  });

  test.each(['99 Name', '3500 Name', '3001 Name'])('%s is out of range', (value) => {
    expect(splitRatingFromName(value)).toBeNull();
  });

  test.each(['1849', '1849 ', 'Nico'])('%j has no name after a rating', (value) => {
    expect(splitRatingFromName(value)).toBeNull();
  });
});

describe('checkPgn — positions and null moves (pgn-check-single-source-plan.md D14)', () => {
  const TAGS = '[White "A"]\n[Black "B"]\n[Result "*"]';
  const SETUP = '[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/8/R3K3 w - - 0 1"]';
  const FEN_ONLY = `${TAGS}\n${SETUP}\n\n*`;

  test('a position with no moves is no-moves by default', () => {
    expect(checkPgn(FEN_ONLY)).toEqual({ usable: false, plies: 0, issues: [{ code: 'no-moves', severity: 'blocking' }] });
  });

  test('a position with no moves is an advisory position-only when positions are allowed', () => {
    expect(checkPgn(FEN_ONLY, { positions: 'allow' })).toEqual({
      usable: true,
      plies: 0,
      issues: [{ code: 'position-only', severity: 'advisory' }],
    });
    expect(checkPgn(FEN_ONLY, { positions: 'reject' }).usable).toBe(false);
  });

  test.each([
    ['no FEN', `${TAGS}\n\n*`],
  ])('allowing positions does not excuse %s', (_label, pgn) => {
    expect(checkPgn(pgn, { positions: 'allow' }).issues).toEqual([{ code: 'no-moves', severity: 'blocking' }]);
  });

  test('allowing positions does not excuse a FEN that is not a FEN: start-fen-unreadable', () => {
    expect(checkPgn(`${TAGS}\n[SetUp "1"]\n[FEN "not a fen"]\n\n*`, { positions: 'allow' }).issues).toEqual([
      { code: 'start-fen-unreadable', severity: 'blocking' },
    ]);
  });

  test('a FEN with no SetUp tag is the start: position-only, usable', () => {
    const result = checkPgn(`${TAGS}\n[FEN "4k3/8/8/8/8/8/8/R3K3 w - - 0 1"]\n\n*`, { positions: 'allow' });
    expect(result.usable).toBe(true);
    expect(result.issues).toEqual([{ code: 'position-only', severity: 'advisory' }]);
  });

  test('a null move in the main line is unreadable only', () => {
    expect(checkPgn(`${TAGS}\n\n1. e4 Z0 2. Nf3 *`, { positions: 'allow' })).toEqual({
      usable: false,
      plies: 0,
      issues: [{ code: 'unreadable', severity: 'blocking' }],
    });
  });

  test('a null move in a variation is an advisory null-move and the game stays usable', () => {
    const result = checkPgn(`${TAGS}\n\n1. e4 e5 (1... c5 Z0) 2. Nf3 *`);
    expect(result).toEqual({ usable: true, plies: 3, issues: [{ code: 'null-move', severity: 'advisory' }] });
  });

  test('checkPgnText passes the option to every game', () => {
    expect(checkPgnText(FEN_ONLY).checks[0].usable).toBe(false);
    expect(checkPgnText(FEN_ONLY, { positions: 'allow' }).checks[0].usable).toBe(true);
  });
});

describe('PGN_ISSUE_CODES', () => {
  test('lists the nine codes', () => {
    expect([...PGN_ISSUE_CODES]).toEqual([
      'unreadable', 'no-moves', 'rating-in-name', 'missing-player', 'missing-result', 'position-only', 'null-move',
      'start-fen-unreadable', 'start-fen-illegal',
    ]);
  });
});

describe('checkPgn — the start position (pgn-start-position-single-source-plan D2, D3)', () => {
  const TAGS = '[White "A"]\n[Black "B"]\n[Result "*"]';
  const withFen = (fen: string, moves: string, setUp = true): string => `${TAGS}\n${setUp ? '[SetUp "1"]\n' : ''}[FEN "${fen}"]\n\n${moves}`;
  const ROOK_0_0 = '8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 0';

  test('a garbage FEN with a move is start-fen-unreadable', () => {
    expect(checkPgn(withFen('not a fen', '1. e4 *')).issues).toEqual([{ code: 'start-fen-unreadable', severity: 'blocking' }]);
  });

  test('a no-king FEN with a move is start-fen-illegal', () => {
    const result = checkPgn(withFen('8/8/8/8/8/8/4P3/8 w - - 0 1', '1. e4 *'));
    expect(result.usable).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain('start-fen-illegal');
  });

  test('a two-king FEN with a move is start-fen-illegal', () => {
    const result = checkPgn(withFen('4k3/8/8/8/8/8/8/3KK3 w - - 0 1', '1. Kd2 *'));
    expect(result.usable).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain('start-fen-illegal');
  });

  test('a FEN with no SetUp is the start: 1. e4 is not playable from it', () => {
    const result = checkPgn(withFen('8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 1', '1. e4 *', false));
    expect(result.usable).toBe(false);
    expect(result.issues.map((i) => i.code)).toEqual(['unreadable']);
  });

  test('a game with a 0 0 FEN is still usable', () => {
    expect(checkPgn(withFen(ROOK_0_0, '1. Rg3 *')).usable).toBe(true);
  });

  test('a no-king diagram under allow is usable and position-only', () => {
    const result = checkPgn(withFen('8/8/8/8/8/8/4P3/8 w - - 0 1', '*'), { positions: 'allow' });
    expect(result.usable).toBe(true);
    expect(result.issues.map((i) => i.code)).toContain('position-only');
  });
});

describe('firstBlockingMessage — start position codes', () => {
  test.each([
    ['start-fen-unreadable', 'Start position (FEN) could not be read'],
    ['start-fen-illegal', 'Start position (FEN) is not a legal position'],
  ] as const)('%s', (code, message) => {
    const check = { usable: false, plies: 0, issues: [{ code, severity: 'blocking' as const }] };
    expect(PGN_ISSUE_MESSAGES[code]).toBe(message);
    expect(firstBlockingMessage([check], false)).toBe(message);
    expect(firstBlockingMessage([{ usable: true, plies: 2, issues: [] }, check], true)).toBe(`Game 2: ${message}`);
  });
});

describe('acceptPgn and acceptPgnText (pgn-start-position-single-source-plan D4)', () => {
  const TAGS = '[White "A"]\n[Black "B"]\n[Result "*"]';
  const BAD = `${TAGS}\n[FEN "8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 0"]\n\n1. Rg3 *`;
  const FIXED = `${TAGS}\n[SetUp "1"]\n[FEN "8/6R1/8/8/1kp5/8/7r/2K5 w - - 0 1"]\n\n1. Rg3 *`;

  test('acceptPgn returns the repaired PGN and its check', () => {
    const { pgn, check } = acceptPgn(BAD);
    expect(pgn).toBe(FIXED);
    expect(check).toEqual(checkPgn(FIXED));
    expect(check.usable).toBe(true);
  });

  test('acceptPgn returns a clean game as the same string', () => {
    expect(acceptPgn(CLEAN).pgn).toBe(CLEAN);
  });

  test('acceptPgnText repairs the one bad game of three and reports games and checks', () => {
    const raw = [CLEAN, BAD, CLEAN].join('\n\n');
    const result = acceptPgnText(raw);
    expect(result.text).toBe([CLEAN, FIXED, CLEAN].join('\n\n'));
    expect(result.games).toBe(3);
    expect(result.checks).toHaveLength(3);
    expect(result.checks.every((c) => c.usable)).toBe(true);
  });
});
