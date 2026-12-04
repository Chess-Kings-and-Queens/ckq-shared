// The one PGN acceptance check and tag repair in the platform (docs/plans/pgn-check-single-source-plan.md).
// Reads through `parsePgnTree`/`parsePgnHeader`, writes tags through `withPgnTags`.
// The start position comes from `pgnStartPosition`; entry points accept a PGN through `acceptPgn`/`acceptPgnText` (pgn-start-position-single-source-plan).

import { START_FEN, normalisePgnForReading, parsePgnHeader, splitPgnGames, withPgnTags } from './chessUtils';
import { mainLine, parsePgnTree } from './moveTree';
import { pgnStartPosition, repairPgnStartFen, repairPgnTextStartFens } from './pgnStart';

export const PGN_ISSUE_CODES = [
  'unreadable', 'no-moves', 'rating-in-name', 'missing-player', 'missing-result', 'position-only', 'null-move',
  'start-fen-unreadable', 'start-fen-illegal',
] as const;
export type PgnIssueCode = typeof PGN_ISSUE_CODES[number];
export type PgnIssueSeverity = 'blocking' | 'fixable' | 'advisory';
export interface PgnIssue { code: PgnIssueCode; severity: PgnIssueSeverity; side?: 'white' | 'black'; }
export interface PgnCheck { usable: boolean; plies: number; issues: PgnIssue[]; }
export interface PgnRepair { code: 'rating-in-name'; side: 'white' | 'black'; before: string; name: string; elo: number; }
export type PgnBlockingCode = 'unreadable' | 'no-moves' | 'start-fen-unreadable' | 'start-fen-illegal';
export const PGN_ISSUE_MESSAGES: Readonly<Record<PgnBlockingCode, string>> = {
  unreadable: 'PGN could not be read',
  'no-moves': 'PGN has no moves',
  'start-fen-unreadable': 'Start position (FEN) could not be read',
  'start-fen-illegal': 'Start position (FEN) is not a legal position',
};

const RESULTS = ['1-0', '0-1', '1/2-1/2', '*'];
const SIDES = ['white', 'black'] as const;
const RATING_NAME = /^(\d{3,4})\s+(\S.*)$/;

/** The rating-in-name pattern alone: a leading 100-3000 number, whitespace, then a name. */
export function splitRatingFromName(value: string): { name: string; elo: number } | null {
  const m = RATING_NAME.exec(value.trim());
  if (!m) return null;
  const elo = Number(m[1]);
  if (elo < 100 || elo > 3000) return null;
  return { name: m[2], elo };
}

function ratingInName(value: string | undefined, elo: string | undefined): { name: string; elo: number } | null {
  if (value === undefined) return null;
  if (elo !== undefined && elo !== '' && elo !== '?' && elo !== '0') return null;
  return splitRatingFromName(value);
}

function sideTags(tags: Record<string, string>, side: 'white' | 'black'): { name: string | undefined; elo: string | undefined } {
  return side === 'white' ? { name: tags.White, elo: tags.WhiteElo } : { name: tags.Black, elo: tags.BlackElo };
}

/**
 * Check one game: blocking issues make it unusable, the rest are tag quality. A game with no moves
 * is `no-moves`, unless `positions: 'allow'` and the reader set up a position (a lesson diagram,
 * a pasted position): then it is the advisory `position-only`. A variation left out of the read
 * because it holds a null move is the advisory `null-move`.
 */
export function checkPgn(pgn: string, opts: { positions?: 'allow' | 'reject' } = {}): PgnCheck {
  const start = pgnStartPosition(pgn);
  if (!start.ok) return { usable: false, plies: 0, issues: [{ code: start.problem, severity: 'blocking' }] };
  const root = parsePgnTree(pgn);
  if (root === null) return { usable: false, plies: 0, issues: [{ code: 'unreadable', severity: 'blocking' }] };
  const issues: PgnIssue[] = [];
  const plies = mainLine(root).length;
  if (plies > 0 && !start.legal) issues.push({ code: 'start-fen-illegal', severity: 'blocking' });
  if (plies === 0) {
    if (opts.positions === 'allow' && root.fen !== START_FEN) issues.push({ code: 'position-only', severity: 'advisory' });
    else issues.push({ code: 'no-moves', severity: 'blocking' });
  }
  if (normalisePgnForReading(pgn).nullVariations > 0) issues.push({ code: 'null-move', severity: 'advisory' });
  const tags = parsePgnHeader(pgn);
  for (const side of SIDES) {
    const { name, elo } = sideTags(tags, side);
    if (ratingInName(name, elo)) issues.push({ code: 'rating-in-name', severity: 'fixable', side });
    else if (name === undefined || name.trim() === '' || name.trim() === '?') {
      issues.push({ code: 'missing-player', severity: 'advisory', side });
    }
  }
  if (tags.Result === undefined || !RESULTS.includes(tags.Result)) {
    issues.push({ code: 'missing-result', severity: 'advisory' });
  }
  return { usable: !issues.some((i) => i.severity === 'blocking'), plies, issues };
}

/** Check a text that may hold several games; blank text holds none. */
export function checkPgnText(raw: string, opts: { positions?: 'allow' | 'reject' } = {}): { games: number; checks: PgnCheck[] } {
  if (!raw.trim()) return { games: 0, checks: [] };
  const checks = splitPgnGames(raw).map((game) => checkPgn(game, opts));
  return { games: checks.length, checks };
}

/** The one acceptance step for a PGN game (pgn-start-position-single-source-plan D4): start FEN repaired, then checked. Store or load the returned `pgn`. */
export function acceptPgn(pgn: string, opts: { positions?: 'allow' | 'reject' } = {}): { pgn: string; check: PgnCheck } {
  const repaired = repairPgnStartFen(pgn).pgn;
  return { pgn: repaired, check: checkPgn(repaired, opts) };
}

/** `acceptPgn` for a text that may hold several games; the returned `text` keeps every byte outside a repaired tag block. */
export function acceptPgnText(raw: string, opts: { positions?: 'allow' | 'reject' } = {}): { text: string; games: number; checks: PgnCheck[] } {
  const { text } = repairPgnTextStartFens(raw);
  return { text, ...checkPgnText(text, opts) };
}

/** The message of the first blocking issue, prefixed `Game N: ` (1-based) when `numbered`; null when none. */
export function firstBlockingMessage(checks: PgnCheck[], numbered: boolean): string | null {
  for (let i = 0; i < checks.length; i++) {
    const blocking = checks[i].issues.find((issue) => issue.severity === 'blocking');
    if (blocking && blocking.code in PGN_ISSUE_MESSAGES) {
      const message = PGN_ISSUE_MESSAGES[blocking.code as PgnBlockingCode];
      return numbered ? `Game ${i + 1}: ${message}` : message;
    }
  }
  return null;
}

/** Move a rating typed into a player name onto the Elo tag. Moves and comments are untouched; a no-op returns the same string. */
export function repairPgnTags(pgn: string): { pgn: string; repairs: PgnRepair[] } {
  const tags = parsePgnHeader(pgn);
  const collected: Record<string, string> = {};
  const repairs: PgnRepair[] = [];
  for (const side of SIDES) {
    const { name, elo } = sideTags(tags, side);
    const split = ratingInName(name, elo);
    if (!split || name === undefined) continue;
    const key = side === 'white' ? 'White' : 'Black';
    collected[key] = split.name;
    collected[`${key}Elo`] = String(split.elo);
    repairs.push({ code: 'rating-in-name', side, before: name, name: split.name, elo: split.elo });
  }
  if (repairs.length === 0) return { pgn, repairs };
  return { pgn: withPgnTags(pgn, collected), repairs };
}

/** Repair every game of a multi-game text; the input itself when no game needs a repair. */
export function repairPgnText(raw: string): { text: string; repairs: { game: number; repair: PgnRepair }[] } {
  if (!raw.trim()) return { text: raw, repairs: [] };
  const repairs: { game: number; repair: PgnRepair }[] = [];
  const games = splitPgnGames(raw).map((game, i) => {
    const fixed = repairPgnTags(game);
    for (const repair of fixed.repairs) repairs.push({ game: i + 1, repair });
    return fixed.pgn;
  });
  if (repairs.length === 0) return { text: raw, repairs };
  return { text: games.join('\n\n'), repairs };
}
