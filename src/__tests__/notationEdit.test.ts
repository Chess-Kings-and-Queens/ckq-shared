import {
  NOTATION_EDITS,
  NOTATION_EDIT_LABELS,
  CLEAR_MOVE_ANNOTATIONS_LABEL,
  applyNotationEdit,
  commentMenuLabel,
  moveCommentCount,
  moveCommentTitle,
  moveSymbolName,
  notationEditsFor,
} from '../notationEdit';
import { parsePgnTree, treeToPgn, type MoveNode } from '../moveTree';

const parse = (pgn: string): MoveNode => {
  const root = parsePgnTree(pgn);
  if (!root) throw new Error('fixture PGN did not parse');
  return root;
};

/** Follow SANs down the tree, picking the child with each SAN. */
const at = (root: MoveNode, ...sans: string[]): MoveNode => {
  let cur = root;
  for (const san of sans) {
    const next = cur.children.find((c) => c.san === san);
    if (!next) throw new Error(`no ${san} under ${cur.san || 'root'}`);
    cur = next;
  }
  return cur;
};

const GAME = '1. e4 e5 (1... c5 2. Nf3 (2. Nc3 Nc6) 2... d6) 2. Nf3 Nc6 *';

describe('NOTATION_EDIT_LABELS', () => {
  test('are the four literal strings, in menu order', () => {
    expect(NOTATION_EDITS).toEqual(['promote', 'deletePrevious', 'deleteRemaining', 'deleteVariation']);
    expect(NOTATION_EDIT_LABELS).toEqual({
      promote: 'Promote to main line',
      deletePrevious: 'Delete previous moves',
      deleteRemaining: 'Delete remaining moves',
      deleteVariation: 'Delete variation',
    });
  });
});

describe('notationEditsFor', () => {
  test('root gets none', () => {
    expect(notationEditsFor(parse(GAME))).toEqual([]);
  });
  test('first main-line move has no deletePrevious', () => {
    expect(notationEditsFor(at(parse(GAME), 'e4'))).toEqual(['deleteRemaining']);
  });
  test('last move has no deleteRemaining', () => {
    expect(notationEditsFor(at(parse(GAME), 'e4', 'e5', 'Nf3', 'Nc6'))).toEqual(['deletePrevious']);
  });
  test('a main-line move has no promote or deleteVariation', () => {
    const edits = notationEditsFor(at(parse(GAME), 'e4', 'e5'));
    expect(edits).not.toContain('promote');
    expect(edits).not.toContain('deleteVariation');
  });
  test('a move two levels deep in a variation gets all four, in order', () => {
    expect(notationEditsFor(at(parse(GAME), 'e4', 'c5', 'Nf3'))).toEqual([
      'promote',
      'deletePrevious',
      'deleteRemaining',
      'deleteVariation',
    ]);
  });
});

describe('applyNotationEdit promote', () => {
  test('a variation becomes children[0]; text shows the swap; cursor unchanged', () => {
    const root = parse(GAME);
    const e4 = at(root, 'e4');
    const c5 = at(root, 'e4', 'c5');
    const r = applyNotationEdit('promote', root, e4, c5);
    expect(r).toEqual({ root, cursor: e4, changed: true });
    expect(e4.children[0]).toBe(c5);
    expect(treeToPgn(root)).toContain('1. e4 c5');
  });
  test('a nested variation promotes at its nearest branch point', () => {
    const root = parse(GAME);
    const nc3 = at(root, 'e4', 'c5', 'Nc3');
    const c5 = at(root, 'e4', 'c5');
    const r = applyNotationEdit('promote', root, root, nc3);
    expect(r.changed).toBe(true);
    expect(c5.children[0]).toBe(nc3);
    expect(at(root, 'e4').children[0].san).toBe('e5');
  });
  test('a main-line node is not changed', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    expect(applyNotationEdit('promote', root, root, e5)).toEqual({ root, cursor: root, changed: false });
  });
});

describe('applyNotationEdit deleteRemaining', () => {
  test('a cursor below the node moves to it', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    const tip = at(root, 'e4', 'e5', 'Nf3', 'Nc6');
    const r = applyNotationEdit('deleteRemaining', root, tip, e5);
    expect(r.changed).toBe(true);
    expect(r.cursor).toBe(e5);
    expect(e5.children).toEqual([]);
  });
  test('a cursor elsewhere stays', () => {
    const root = parse(GAME);
    const e4 = at(root, 'e4');
    const c5 = at(root, 'e4', 'c5');
    const r = applyNotationEdit('deleteRemaining', root, c5, at(root, 'e4', 'e5'));
    expect(r.cursor).toBe(c5);
    expect(e4.children).toContain(c5);
  });
  test('a leaf is not changed', () => {
    const root = parse(GAME);
    const leaf = at(root, 'e4', 'e5', 'Nf3', 'Nc6');
    expect(applyNotationEdit('deleteRemaining', root, root, leaf)).toEqual({ root, cursor: root, changed: false });
  });
});

describe('applyNotationEdit deleteVariation', () => {
  test('a cursor inside the variation moves to the branch point', () => {
    const root = parse(GAME);
    const e4 = at(root, 'e4');
    const inside = at(root, 'e4', 'c5', 'Nf3');
    const r = applyNotationEdit('deleteVariation', root, inside, at(root, 'e4', 'c5'));
    expect(r.changed).toBe(true);
    expect(r.cursor).toBe(e4);
    expect(e4.children.map((c) => c.san)).toEqual(['e5']);
  });
  test('a cursor outside stays', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    const r = applyNotationEdit('deleteVariation', root, e5, at(root, 'e4', 'c5'));
    expect(r.cursor).toBe(e5);
    expect(r.changed).toBe(true);
  });
  test('from a move deep in the variation the whole variation goes', () => {
    const root = parse(GAME);
    const e4 = at(root, 'e4');
    const deep = at(root, 'e4', 'c5', 'Nf3', 'd6');
    const r = applyNotationEdit('deleteVariation', root, root, deep);
    expect(r.changed).toBe(true);
    expect(e4.children.map((c) => c.san)).toEqual(['e5']);
  });
  test('a main-line node is not changed', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    expect(applyNotationEdit('deleteVariation', root, root, e5)).toEqual({ root, cursor: root, changed: false });
  });
});

describe('applyNotationEdit deletePrevious', () => {
  const nodesOf = (n: MoveNode): MoveNode[] => [n, ...n.children.flatMap(nodesOf)];

  test('new root has the node FEN, depths restart at 1, sibling lines are gone', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    const r = applyNotationEdit('deletePrevious', root, root, e5);
    expect(r.changed).toBe(true);
    expect(r.root).not.toBe(root);
    expect(r.root.fen).toBe(e5.fen);
    expect(r.root.parent).toBeNull();
    expect(r.root.children.map((c) => c.san)).toEqual(['Nf3']);
    expect(r.root.children[0].depth).toBe(1);
    expect(r.root.children[0].children[0].depth).toBe(2);
    for (const n of nodesOf(r.root)) if (n.parent) expect(n.depth).toBe(n.parent.depth + 1);
    expect(nodesOf(r.root).some((n) => n.san === 'c5')).toBe(false);
  });
  test('a cursor at or above the node becomes the new root', () => {
    const root = parse(GAME);
    const e5 = at(root, 'e4', 'e5');
    const r = applyNotationEdit('deletePrevious', root, e5, e5);
    expect(r.cursor).toBe(r.root);
    const root2 = parse(GAME);
    const r2 = applyNotationEdit('deletePrevious', root2, at(root2, 'e4'), at(root2, 'e4', 'e5'));
    expect(r2.cursor).toBe(r2.root);
  });
  test('a cursor below the node is kept', () => {
    const root = parse(GAME);
    const tip = at(root, 'e4', 'e5', 'Nf3', 'Nc6');
    const r = applyNotationEdit('deletePrevious', root, tip, at(root, 'e4', 'e5'));
    expect(r.cursor).toBe(tip);
  });
  test('the root is not changed', () => {
    const root = parse(GAME);
    expect(applyNotationEdit('deletePrevious', root, root, root)).toEqual({ root, cursor: root, changed: false });
  });
  test('the result round-trips through parsePgnTree', () => {
    const root = parse(GAME);
    const r = applyNotationEdit('deletePrevious', root, root, at(root, 'e4', 'e5'));
    const again = parsePgnTree(treeToPgn(r.root));
    expect(again).not.toBeNull();
    expect(again?.fen).toBe(r.root.fen);
    expect(again?.children[0].san).toBe('Nf3');
  });
});

describe('annotation words', () => {
  test('moveSymbolName', () => {
    expect([1, 2, 3, 4, 5, 6].map(moveSymbolName)).toEqual([
      'good move',
      'mistake',
      'brilliant move',
      'blunder',
      'interesting move',
      'dubious move',
    ]);
    expect(moveSymbolName(7)).toBeNull();
    expect(moveSymbolName(0)).toBeNull();
  });
  test('commentMenuLabel', () => {
    const root = parse('1. e4 { hello } e5 *');
    expect(commentMenuLabel(at(root, 'e4'))).toBe('Edit comment…');
    expect(commentMenuLabel(at(root, 'e4', 'e5'))).toBe('Add comment after move…');
  });
  test('moveCommentTitle and the clear label', () => {
    expect(moveCommentTitle('12. Nf3')).toBe('Comment after 12. Nf3');
    expect(CLEAR_MOVE_ANNOTATIONS_LABEL).toBe('Delete annotations on this move');
  });
  test('moveCommentCount', () => {
    expect(moveCommentCount('')).toEqual({ length: 0, tooLong: false, text: '0 / 500' });
    expect(moveCommentCount('a'.repeat(500))).toEqual({ length: 500, tooLong: false, text: '500 / 500' });
    expect(moveCommentCount('a'.repeat(501))).toEqual({
      length: 501,
      tooLong: true,
      text: 'Comment must be 500 characters or fewer (501)',
    });
    expect(moveCommentCount('a\nb').text).toBe('3 / 500');
  });
});
