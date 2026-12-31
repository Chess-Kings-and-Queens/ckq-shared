import { withPgnTags } from './chessUtils';
import { treeToPgn } from './moveTree';
import type { MoveNode } from './moveTree';
import type { CreateGameInput } from './types/studentGames';

// A new library game's details, PGN tags and copy, shared by the website and the app (mobile-catch-up-3 S1.7).

export interface GameDetails {
  white: string; black: string; whiteElo: string; blackElo: string;
  event: string; site: string; date: string; round: string;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
}

export const EMPTY_GAME_DETAILS: GameDetails = {
  white: '', black: '', whiteElo: '', blackElo: '', event: '', site: '', date: '', round: '', result: '*',
};

const RESULTS: readonly GameDetails['result'][] = ['1-0', '0-1', '1/2-1/2', '*'];
const PGN_FULL_DATE = /^\d{4}\.\d{2}\.\d{2}$/;
const PGN_UNKNOWN = /^\?+$/;
const tagValue = (v: string | undefined): string => (v && !PGN_UNKNOWN.test(v) ? v : '');

/** A loaded PGN's parsed tags (usePgnLoader's pgnHeader) as dialog values; "?" placeholders read as blank. */
export function detailsFromPgnHeader(header: Record<string, string>): GameDetails {
  const date = header.Date ?? '';
  const elo = (v: string | undefined) => (v && /^\d{1,4}$/.test(v) ? v : '');
  return {
    white: tagValue(header.White),
    black: tagValue(header.Black),
    whiteElo: elo(header.WhiteElo),
    blackElo: elo(header.BlackElo),
    event: tagValue(header.Event),
    site: tagValue(header.Site),
    date: PGN_FULL_DATE.test(date) ? date.replace(/\./g, '-') : (/^[?.]*$/.test(date) ? '' : date),
    round: tagValue(header.Round),
    result: RESULTS.find((r) => r === header.Result) ?? '*',
  };
}

/** Initial values for saving a new library game: the loaded PGN's tags when it has any, else blank with today's date (D11). */
export function newGameDetails(header: Record<string, string>, now: Date = new Date()): GameDetails {
  if (Object.keys(header).length > 0) return detailsFromPgnHeader(header);
  return { ...EMPTY_GAME_DETAILS, date: now.toISOString().slice(0, 10) };
}

export function buildLibraryPgn(root: MoveNode, details: GameDetails): string {
  const fields: [string, string][] = [
    ['Event', details.event],
    ['Site', details.site],
    ['Date', details.date.replace(/-/g, '.')],
    ['Round', details.round],
    ['White', details.white],
    ['Black', details.black],
    ['WhiteElo', details.whiteElo],
    ['BlackElo', details.blackElo],
  ];
  const tags: Record<string, string> = {};
  for (const [key, value] of fields) if (value) tags[key] = value;
  tags.Result = details.result;
  return withPgnTags(treeToPgn(root, { comments: true }), tags);
}

export function detailsPayload(details: GameDetails): Partial<CreateGameInput> {
  return {
    white: details.white,
    black: details.black,
    whiteElo: details.whiteElo ? parseInt(details.whiteElo, 10) : null,
    blackElo: details.blackElo ? parseInt(details.blackElo, 10) : null,
    event: details.event,
    site: details.site,
    date: details.date,
    round: details.round,
    result: details.result,
  };
}

export const ADD_GAME_COPY = {
  title: 'Add Game',
  save: 'Save',
  detailsTitle: 'Game details',
  detailsSave: 'Save game',
  saveFailed: 'Failed to save game',
  importFailed: 'Failed to import games',
  discardTitle: 'Discard this game?',
  discardBody: 'This game has not been saved.',
  discard: 'Discard',
  keepEditing: 'Keep editing',
} as const;

export const GAME_RESULT_OPTIONS: { value: GameDetails['result']; label: string }[] = [
  { value: '1-0', label: '1-0' },
  { value: '1/2-1/2', label: '½-½' },
  { value: '0-1', label: '0-1' },
  { value: '*', label: 'Unfinished' },
];

export type GameDetailField = { key: keyof Omit<GameDetails, 'result'>; label: string } & (
  | { maxLength: number }
  | { min: number; max: number }
);

export const GAME_DETAIL_FIELDS: GameDetailField[] = [
  { key: 'white', label: 'White', maxLength: 100 },
  { key: 'black', label: 'Black', maxLength: 100 },
  { key: 'whiteElo', label: 'White rating', min: 0, max: 4000 },
  { key: 'blackElo', label: 'Black rating', min: 0, max: 4000 },
  { key: 'event', label: 'Event', maxLength: 200 },
  { key: 'date', label: 'Date', maxLength: 20 },
  { key: 'round', label: 'Round', maxLength: 20 },
  { key: 'site', label: 'City / State', maxLength: 200 },
];
