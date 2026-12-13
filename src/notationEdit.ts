import { createRoot, cleanMoveComment, MOVE_COMMENT_MAX_LENGTH, type MoveNode, type MoveSymbolNag } from './moveTree';

/** The structural notation edits, in menu order. */
export const NOTATION_EDITS = ['promote', 'deletePrevious', 'deleteRemaining', 'deleteVariation'] as const;
export type NotationEdit = (typeof NOTATION_EDITS)[number];

/** The one copy of the menu labels (website menu and app sheet). */
export const NOTATION_EDIT_LABELS: Record<NotationEdit, string> = {
  promote: 'Promote to main line',
  deletePrevious: 'Delete previous moves',
  deleteRemaining: 'Delete remaining moves',
  deleteVariation: 'Delete variation',
};

/** True when every node from `node` up to the root is its parent's first child. */
export function isMainLineNode(node: MoveNode): boolean {
  let cur: MoveNode | null = node;
  while (cur && cur.parent) {
    if (cur.parent.children[0] !== cur) return false;
    cur = cur.parent;
  }
  return true;
}

/** The edits that apply to `node`, in NOTATION_EDITS order; empty for the root. */
export function notationEditsFor(node: MoveNode): NotationEdit[] {
  if (node.parent === null) return [];
  const main = isMainLineNode(node);
  const out: NotationEdit[] = [];
  if (!main) out.push('promote');
  if (node.parent.parent !== null) out.push('deletePrevious');
  if (node.children.length > 0) out.push('deleteRemaining');
  if (!main) out.push('deleteVariation');
  return out;
}

export interface NotationEditResult {
  /** The tree's root after the edit: a new root after `deletePrevious`, else the one passed in. */
  root: MoveNode;
  /** The node the cursor is on after the edit. */
  cursor: MoveNode;
  /** False when the edit did not apply; `root` and `cursor` are then the ones passed in. */
  changed: boolean;
}

/** True when walking `a.parent` upward from `a` reaches `b` (true when `a === b`). */
function isBelow(a: MoveNode, b: MoveNode): boolean {
  let probe: MoveNode | null = a;
  while (probe && probe !== b) probe = probe.parent;
  return probe === b;
}

/** Apply one edit to the tree in place. `cursor` is the node the board is on. */
export function applyNotationEdit(edit: NotationEdit, root: MoveNode, cursor: MoveNode, node: MoveNode): NotationEditResult {
  const unchanged: NotationEditResult = { root, cursor, changed: false };
  switch (edit) {
    case 'promote': {
      let cur: MoveNode = node;
      while (cur.parent) {
        const parent: MoveNode = cur.parent;
        const idx = parent.children.indexOf(cur);
        if (idx > 0) {
          const first = parent.children[0];
          parent.children[0] = cur;
          parent.children[idx] = first;
          return { root, cursor, changed: true };
        }
        cur = parent;
      }
      return unchanged;
    }
    case 'deleteRemaining': {
      if (node.children.length === 0) return unchanged;
      const next = isBelow(cursor, node) && cursor !== node ? node : cursor;
      node.children = [];
      return { root, cursor: next, changed: true };
    }
    case 'deleteVariation': {
      let cur: MoveNode = node;
      while (cur.parent && cur.parent.children[0] === cur) cur = cur.parent;
      const branchPoint = cur.parent;
      if (!branchPoint) return unchanged;
      const next = isBelow(cursor, cur) ? branchPoint : cursor;
      branchPoint.children = branchPoint.children.filter((c) => c !== cur);
      return { root, cursor: next, changed: true };
    }
    case 'deletePrevious': {
      if (node.parent === null) return unchanged;
      const wasAtOrBelow = isBelow(cursor, node);
      const newRoot = createRoot(node.fen);
      const reparent = (n: MoveNode, parent: MoveNode, depth: number): void => {
        n.parent = parent;
        n.depth = depth;
        n.children.forEach((c) => reparent(c, n, depth + 1));
      };
      node.children.forEach((c) => reparent(c, newRoot, 1));
      newRoot.children = node.children;
      return { root: newRoot, cursor: wasAtOrBelow && cursor !== node ? cursor : newRoot, changed: true };
    }
  }
}

const SYMBOL_NAMES: Record<MoveSymbolNag, string> = {
  1: 'good move',
  2: 'mistake',
  3: 'brilliant move',
  4: 'blunder',
  5: 'interesting move',
  6: 'dubious move',
};

/** The name of a move symbol, for screen readers and button labels; null for any other code. */
export function moveSymbolName(code: number): string | null {
  return (SYMBOL_NAMES as Record<number, string | undefined>)[code] ?? null;
}

/** The comment item's label for this move. */
export function commentMenuLabel(node: MoveNode): string {
  return node.comment ? 'Edit comment…' : 'Add comment after move…';
}

/** The comment editor's title. */
export function moveCommentTitle(moveLabel: string): string {
  return `Comment after ${moveLabel}`;
}

export const CLEAR_MOVE_ANNOTATIONS_LABEL = 'Delete annotations on this move';

export interface MoveCommentCount { length: number; tooLong: boolean; text: string }

/** The counter under the comment box, on the cleaned text. */
export function moveCommentCount(raw: string): MoveCommentCount {
  const length = cleanMoveComment(raw).length;
  const tooLong = length > MOVE_COMMENT_MAX_LENGTH;
  const text = tooLong
    ? `Comment must be ${MOVE_COMMENT_MAX_LENGTH} characters or fewer (${length})`
    : `${length} / ${MOVE_COMMENT_MAX_LENGTH}`;
  return { length, tooLong, text };
}
