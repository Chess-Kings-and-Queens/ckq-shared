import { parsePgnHeader } from '../chessUtils';
import { buildTreeFromPgn, clearAllAnnotations, parsePgnTree, treeToPgn } from '../moveTree';
import {
  ADD_GAME_COPY,
  EMPTY_GAME_DETAILS,
  GAME_DETAIL_FIELDS,
  GAME_RESULT_OPTIONS,
  LIBRARY_SAVE_COPY,
  buildLibraryPgn,
  detailsFromGame,
  detailsFromPgnHeader,
  detailsPayload,
  librarySaveStatus,
  librarySaveStatusText,
  moveTextKey,
  newGameDetails,
  storedMoveTextKey,
} from '../libraryGame';
import type { GameDetails } from '../libraryGame';
import type { StudentGame } from '../types/studentGames';

const GAME: StudentGame = {
  _id: 'game-1',
  student: 'student-1',
  white: 'Alice',
  black: 'Bob',
  whiteElo: null,
  blackElo: null,
  event: 'Club Championship',
  site: '',
  date: '2026.08.15',
  round: '1',
  result: '*',
  pgn: '1. e4 e5 2. Nf3 Nc6 *',
  startFen: null,
  moveCount: 4,
  title: 'Alice vs Bob',
  notes: '',
  tags: [],
  source: 'manual',
  createdAt: '2026-08-15T12:00:00.000Z',
  updatedAt: '2026-08-15T12:00:00.000Z',
};

const DETAILS: GameDetails = { ...EMPTY_GAME_DETAILS, white: 'Alice', black: 'Bob', date: '2024-05-01', result: '1-0' };

describe('buildLibraryPgn', () => {
  it('keeps comments, clocks and move symbols', () => {
    const root = buildTreeFromPgn('1. e4! { good [%clk 0:10:00] } e5 *');
    const pgn = buildLibraryPgn(root, DETAILS);
    expect(pgn).toContain('$1');
    expect(pgn).toContain('good');
    expect(pgn).toContain('[%clk 0:10:00]');
  });

  it('keeps a variation: the output parses back to a tree that has it', () => {
    const root = buildTreeFromPgn('1. e4 (1. d4 d5) e5 2. Nf3');
    const pgn = buildLibraryPgn(root, DETAILS);

    const parsed = parsePgnTree(pgn);
    expect(parsed).not.toBeNull();
    expect(parsed?.children).toHaveLength(2);
    expect(parsed?.children.map((c) => c.san)).toEqual(['e4', 'd4']);
    expect(pgn).toContain('(1. d4 d5)');
  });

  it('writes tags for non-empty fields only and always the Result', () => {
    const pgn = buildLibraryPgn(buildTreeFromPgn('1. e4 e5'), DETAILS);
    const header = parsePgnHeader(pgn);
    expect(header).toMatchObject({ White: 'Alice', Black: 'Bob', Result: '1-0' });
    expect(header.Event).toBeUndefined();
    expect(header.WhiteElo).toBeUndefined();
  });

  it('ends the move text with the same token as Result', () => {
    const drawn = buildLibraryPgn(buildTreeFromPgn('1. e4 e5'), { ...DETAILS, result: '1/2-1/2' });
    expect(drawn.trimEnd().endsWith('1/2-1/2')).toBe(true);
    const open = buildLibraryPgn(buildTreeFromPgn('1. e4 e5'), { ...DETAILS, result: '*' });
    expect(open.trimEnd().endsWith('*')).toBe(true);
    expect(parsePgnHeader(open).Result).toBe('*');
  });

  it('writes a set-up position as FEN and SetUp tags', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 7';
    const root = buildTreeFromPgn(`[FEN "${fen}"]\n[SetUp "1"]\n\n7... Kd7 8. e4`);
    const header = parsePgnHeader(buildLibraryPgn(root, DETAILS));
    expect(header).toMatchObject({ FEN: fen, SetUp: '1' });
  });

  it('writes the Date tag in PGN form', () => {
    const pgn = buildLibraryPgn(buildTreeFromPgn('1. e4'), DETAILS);
    expect(parsePgnHeader(pgn).Date).toBe('2024.05.01');
  });
});

describe('detailsPayload', () => {
  it('maps an empty rating to null and a typed one to a number', () => {
    const payload = detailsPayload({ ...DETAILS, whiteElo: '', blackElo: '1500' });
    expect(payload.whiteElo).toBeNull();
    expect(payload.blackElo).toBe(1500);
    expect(payload).toMatchObject({ white: 'Alice', black: 'Bob', date: '2024-05-01', result: '1-0' });
  });
});

describe('detailsFromPgnHeader', () => {
  it('reads the full set of tags', () => {
    expect(detailsFromPgnHeader({
      White: 'Alice', Black: 'Bob', WhiteElo: '1500', BlackElo: '1450', Event: 'Club', Site: 'Online',
      Date: '2026.03.10', Round: '2', Result: '1-0',
    })).toEqual({
      white: 'Alice', black: 'Bob', whiteElo: '1500', blackElo: '1450', event: 'Club', site: 'Online',
      date: '2026-03-10', round: '2', result: '1-0',
    });
  });

  it('reads ? placeholders and an unknown date as blank, and * as unfinished', () => {
    expect(detailsFromPgnHeader({
      White: '?', Black: '??', Event: '?', Site: '?', Round: '?', Date: '????.??.??', Result: '*',
    })).toEqual(EMPTY_GAME_DETAILS);
  });

  it('keeps a partial date as written', () => {
    expect(detailsFromPgnHeader({ Date: '2024.??.??' }).date).toBe('2024.??.??');
  });

  it('reads a non-numeric Elo as blank', () => {
    const details = detailsFromPgnHeader({ WhiteElo: 'unrated', BlackElo: '?' });
    expect(details.whiteElo).toBe('');
    expect(details.blackElo).toBe('');
  });
});

describe('newGameDetails', () => {
  const NOW = new Date('2026-03-10T12:00:00Z');

  it("is blank with today's date when the PGN has no tags", () => {
    expect(newGameDetails({}, NOW)).toEqual({ ...EMPTY_GAME_DETAILS, date: '2026-03-10' });
  });

  it('takes the tags and adds no date when the PGN has any tag', () => {
    const details = newGameDetails({ White: 'Alice' }, NOW);
    expect(details.white).toBe('Alice');
    expect(details.date).toBe('');
  });
});

describe('copy and form definitions', () => {
  it('holds the literal texts', () => {
    expect(ADD_GAME_COPY).toEqual({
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
    });
  });

  it('lists the result options in the website order', () => {
    expect(GAME_RESULT_OPTIONS).toEqual([
      { value: '1-0', label: '1-0' },
      { value: '1/2-1/2', label: '½-½' },
      { value: '0-1', label: '0-1' },
      { value: '*', label: 'Unfinished' },
    ]);
  });

  it('lists the detail fields with their labels and limits', () => {
    expect(GAME_DETAIL_FIELDS).toEqual([
      { key: 'white', label: 'White', maxLength: 100 },
      { key: 'black', label: 'Black', maxLength: 100 },
      { key: 'whiteElo', label: 'White rating', min: 0, max: 4000 },
      { key: 'blackElo', label: 'Black rating', min: 0, max: 4000 },
      { key: 'event', label: 'Event', maxLength: 200 },
      { key: 'date', label: 'Date', maxLength: 20 },
      { key: 'round', label: 'Round', maxLength: 20 },
      { key: 'site', label: 'City / State', maxLength: 200 },
    ]);
  });
});

describe('moveTextKey / storedMoveTextKey', () => {
  it('the stored key equals the tree key for a PGN with comments and tags', () => {
    const pgn = '[White "A"]\n[Black "B"]\n\n1. e4 {best by test} e5 2. Nf3 $1 Nc6 *';
    expect(storedMoveTextKey(pgn)).toBe(moveTextKey(buildTreeFromPgn(pgn)));
    expect(storedMoveTextKey(pgn)).toBe(treeToPgn(buildTreeFromPgn(pgn), { comments: true }));
    expect(storedMoveTextKey(pgn)).toContain('{ best by test }');
    expect(storedMoveTextKey(pgn)).toContain('$1');
  });

  it('a freshly loaded annotated game is clean, and clearing its annotations changes the key', () => {
    const pgn = '1. e4! { best [%clk 0:10:00] } e5 *';
    const root = buildTreeFromPgn(pgn);
    expect(storedMoveTextKey(pgn)).toBe(moveTextKey(root));
    clearAllAnnotations(root);
    expect(moveTextKey(root)).not.toBe(storedMoveTextKey(pgn));
  });
});

describe('detailsFromGame', () => {
  it('maps a null rating to an empty string and an unknown result to *', () => {
    const details = detailsFromGame({ ...GAME, whiteElo: null, blackElo: 1450, result: 'weird' });
    expect(details.whiteElo).toBe('');
    expect(details.blackElo).toBe('1450');
    expect(details.result).toBe('*');
  });

  it('turns a full PGN date into a date-input value and leaves a partial one as stored', () => {
    expect(detailsFromGame({ ...GAME, date: '2024.05.01' }).date).toBe('2024-05-01');
    expect(detailsFromGame({ ...GAME, date: '2024.??.??' }).date).toBe('2024.??.??');
  });
});

describe('librarySaveStatus', () => {
  it('is saving while a save is in flight, even with an error or changes', () => {
    expect(librarySaveStatus({ saving: true, errorMessage: 'x', dirty: true })).toBe('saving');
  });

  it('is error when there is a message and no save in flight', () => {
    expect(librarySaveStatus({ saving: false, errorMessage: 'x', dirty: true })).toBe('error');
  });

  it('is dirty with changes and no error', () => {
    expect(librarySaveStatus({ saving: false, errorMessage: null, dirty: true })).toBe('dirty');
  });

  it('is saved when clean', () => {
    expect(librarySaveStatus({ saving: false, errorMessage: null, dirty: false })).toBe('saved');
  });
});

describe('librarySaveStatusText', () => {
  it('reads the shared copy for each state and the message for an error', () => {
    expect(librarySaveStatusText('saved', null)).toBe('All changes saved');
    expect(librarySaveStatusText('dirty', null)).toBe('Unsaved changes');
    expect(librarySaveStatusText('saving', null)).toBe('Saving…');
    expect(librarySaveStatusText('error', 'Nope')).toBe('Nope');
    expect(librarySaveStatusText('error', null)).toBe('');
  });

  it('holds the literal save and leave texts', () => {
    expect(LIBRARY_SAVE_COPY).toEqual({
      saved: 'All changes saved',
      dirty: 'Unsaved changes',
      saving: 'Saving…',
      editDetails: 'Edit details',
      saveChanges: 'Save changes',
      savedButton: 'Saved',
      saveFailed: "Couldn't save this game. Please try again.",
      leaveTitle: 'You have unsaved changes',
      leaveBody: 'Save your changes to this game before you leave?',
      keepEditing: 'Keep editing',
      leaveWithoutSaving: 'Leave without saving',
      saveAndLeave: 'Save and leave',
    });
  });
});
