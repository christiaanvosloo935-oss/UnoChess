import type { Army, Effects, Piece, Square } from '@isachess/engine';

type Board = readonly (Piece | null)[];

export interface PieceMove {
  id: string;
  from: Square;
  to: Square;
  hop: boolean; // knight-shaped jump: lift over the pieces in between instead of sliding
}

export interface BoardDiff {
  moves: PieceMove[];
  captured: { piece: Piece; square: Square }[]; // square = where the piece stood
  appeared: { id: string; square: Square }[];
  promoted: { id: string; square: Square }[];
}

const isKnightJump = (a: Square, b: Square): boolean => {
  const dx = Math.abs((a & 7) - (b & 7));
  const dy = Math.abs((a >> 3) - (b >> 3));
  return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
};

const byId = (board: Board): Map<string, { piece: Piece; sq: Square }> => {
  const map = new Map<string, { piece: Piece; sq: Square }>();
  board.forEach((piece, sq) => {
    if (piece) map.set(piece.id, { piece, sq });
  });
  return map;
};

/** What changed between two boards, keyed by piece id, so the UI can animate each piece. */
export function diffBoards(prev: Board, next: Board): BoardDiff {
  const before = byId(prev);
  const after = byId(next);
  const diff: BoardDiff = { moves: [], captured: [], appeared: [], promoted: [] };
  for (const [id, a] of after) {
    const b = before.get(id);
    if (!b) {
      diff.appeared.push({ id, square: a.sq });
      continue;
    }
    if (b.sq !== a.sq) diff.moves.push({ id, from: b.sq, to: a.sq, hop: isKnightJump(b.sq, a.sq) });
    if (b.piece.type !== a.piece.type) diff.promoted.push({ id, square: a.sq });
  }
  for (const [id, b] of before) {
    if (!after.has(id)) diff.captured.push({ piece: b.piece, square: b.sq });
  }
  return diff;
}

/** Pieces that just became frozen or shielded. */
export function newEffects(prev: Effects, next: Effects): { frozen: string[]; shielded: string[] } {
  const had = (list: { pieceId: string }[], id: string) => list.some((e) => e.pieceId === id);
  return {
    frozen: next.frozen.filter((f) => !had(prev.frozen, f.pieceId)).map((f) => f.pieceId),
    shielded: next.shields.filter((s) => !had(prev.shields, s.pieceId)).map((s) => s.pieceId),
  };
}

export interface BoardMeta {
  army: Army;
  turn: number;
}

/** No animation for the first state, when the board turns around (Reverse), or when a new game starts. */
export function shouldAnimate(prev: BoardMeta | null, next: BoardMeta): boolean {
  return prev !== null && prev.army === next.army && next.turn >= prev.turn;
}

/** The skull plays once, when a game that was still running ends with a loser (not a draw, not a page opened on a finished game). */
export function shouldPlaySkull(prevPhase: string | null, next: { kind: string; winner?: string | null }): boolean {
  return prevPhase !== null && prevPhase !== 'over' && next.kind === 'over' && next.winner != null;
}

/** Squares whose contents changed between two boards: where pieces left, arrived, were captured or appeared. */
export function changedSquares(prev: Board, next: Board): Square[] {
  const diff = diffBoards(prev, next);
  const out = new Set<Square>();
  for (const m of diff.moves) {
    out.add(m.from);
    out.add(m.to);
  }
  for (const c of diff.captured) out.add(c.square);
  for (const a of diff.appeared) out.add(a.square);
  for (const p of diff.promoted) out.add(p.square);
  return [...out];
}

export interface BoardSnapshot {
  board: Board;
  turn: number;
  moving: boolean; // a move card was still in progress
}

/**
 * The squares to mark as "last move". A multi-move card keeps adding to the marks until it ends;
 * a new card replaces them; a turn that changed nothing on the board clears them; a new game starts clean.
 * Updates that change nothing at all (such as the opponent reconnecting) keep the marks.
 */
export function nextLastMove(current: Square[], prev: BoardSnapshot | null, next: { board: Board; turn: number }): Square[] {
  if (!prev || next.turn < prev.turn) return [];
  const changed = changedSquares(prev.board, next.board);
  if (changed.length > 0) return prev.moving ? [...new Set([...current, ...changed])] : changed;
  return next.turn !== prev.turn && !prev.moving ? [] : current;
}
