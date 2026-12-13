// The one rule for the position a PGN game starts from (pgn-start-position-single-source-plan D1–D3).
import { START_FEN, parsePgnHeader, pgnTagBlock, rewriteStartTags, splitPgnGames } from './chessUtils';
import { canonicalStartFen, fenFields } from './fen';
import { placementToMap, validatePosition } from './boardEditor';

export type PgnStartPosition =
  | { ok: true; fen: string; fromTag: boolean; legal: boolean }
  | { ok: false; fromTag: true; problem: 'start-fen-unreadable' };

export const PUZZLE_START_ERROR_MESSAGE = "This puzzle can't be shown — ask your coach.";

/** No [FEN] tag in the tag block: the standard start. A tag there is the start whenever present (D2): it needs 4 or 6 fields and a readable placement. `legal` is `validatePosition`. Move text and comments are never read for it (D1). */
export function pgnStartPosition(pgn: string): PgnStartPosition {
  const tags = parsePgnHeader(pgnTagBlock(pgn));
  const tag = tags.FEN === undefined ? '' : tags.FEN.trim();
  if (tag === '') return { ok: true, fen: START_FEN, fromTag: false, legal: true };
  const fen = canonicalStartFen(tag);
  const fields = fen === null ? null : fenFields(fen);
  if (fen === null || fields === null || placementToMap(fields.placement) === null) {
    return { ok: false, fromTag: true, problem: 'start-fen-unreadable' };
  }
  return { ok: true, fen, fromTag: true, legal: validatePosition(fen).ok };
}

/** The start a board can play from: the canonical FEN when it reads and is legal, else null. */
export function pgnStartFen(pgn: string): string | null {
  const start = pgnStartPosition(pgn);
  return start.ok && start.legal ? start.fen : null;
}

/** D2 for one game: canonical FEN and [SetUp "1"]. Applied only when the result reads; a no-op returns the same string. */
export function repairPgnStartFen(pgn: string): { pgn: string; repaired: boolean } {
  const tags = parsePgnHeader(pgnTagBlock(pgn));
  if (tags.FEN === undefined) return { pgn, repaired: false };
  const canonical = canonicalStartFen(tags.FEN);
  if (canonical === null) return { pgn, repaired: false };
  const out = rewriteStartTags(pgn, canonical);
  if (out === pgn || !pgnStartPosition(out).ok) return { pgn, repaired: false };
  return { pgn: out, repaired: true };
}

/** D2 for a text of several games: each game repaired in place; every byte outside a repaired tag block is kept. Game numbers are 1-based. */
export function repairPgnTextStartFens(raw: string): { text: string; repairedGames: number[] } {
  if (!raw.trim()) return { text: raw, repairedGames: [] };
  let text = raw;
  let cursor = 0;
  const repairedGames: number[] = [];
  splitPgnGames(raw).forEach((game, i) => {
    const at = text.indexOf(game, cursor);
    if (at < 0) return; // splitPgnGames returns substrings of its input (pinned in pgnStart.test.ts)
    const { pgn, repaired } = repairPgnStartFen(game);
    if (repaired) {
      text = text.slice(0, at) + pgn + text.slice(at + game.length);
      repairedGames.push(i + 1);
    }
    cursor = at + (repaired ? pgn.length : game.length);
  });
  return { text, repairedGames };
}

/** `tags` without the start-position tags. A writer that builds the PGN from a tree passes carried tags
 *  through this, so the start always comes from the tree (`treeToPgn`), never from an older header. */
export function withoutStartTags(tags: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(tags).filter(([key]) => key !== 'FEN' && key !== 'SetUp'));
}
