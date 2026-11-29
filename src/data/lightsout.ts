/**
 * Lights Out engine: a solvable-only puzzle. Tapping a cell toggles it and
 * its orthogonal neighbours; the goal is to turn every light off.
 *
 * Generation: from the all-off board, apply a handful of random taps — the
 * result is guaranteed solvable (undoing those taps is a solution).
 */

export type LightsSize = {
  n: number;
  label: {zh: string; en: string};
  /** How many random taps seed the puzzle (≈ difficulty). */
  taps: number;
};

export const LIGHTS_SIZES: LightsSize[] = [
  {n: 3, label: {zh: '3×3', en: '3×3'}, taps: 3},
  {n: 4, label: {zh: '4×4', en: '4×4'}, taps: 5},
  {n: 5, label: {zh: '5×5', en: '5×5'}, taps: 8},
];

export type LightsBoard = boolean[][];

function emptyBoard(n: number): LightsBoard {
  return Array.from({length: n}, () => Array<boolean>(n).fill(false));
}

/** Toggle a cell and its orthogonal neighbours. */
export function tap(board: LightsBoard, r: number, c: number): LightsBoard {
  const n = board.length;
  const next = board.map((row) => row.slice());
  const flip = (rr: number, cc: number) => {
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) next[rr][cc] = !next[rr][cc];
  };
  flip(r, c);
  flip(r - 1, c);
  flip(r + 1, c);
  flip(r, c - 1);
  flip(r, c + 1);
  return next;
}

export function isSolved(board: LightsBoard): boolean {
  return board.every((row) => row.every((v) => !v));
}

export function lightsOn(board: LightsBoard): number {
  return board.reduce((s, row) => s + row.filter(Boolean).length, 0);
}

export type LightsPuzzle = {
  board: LightsBoard;
  /** The taps that seeded the puzzle (a solution is to press them again). */
  seed: {r: number; c: number}[];
};

/** Generate a solvable puzzle: seed taps from the solved (all-off) board. */
export function generatePuzzle(size: LightsSize): LightsPuzzle {
  const {n, taps} = size;
  let board = emptyBoard(n);
  const seed: {r: number; c: number}[] = [];
  const press = (r: number, c: number) => {
    seed.push({r, c});
    board = tap(board, r, c);
  };
  for (let i = 0; i < taps; i++) {
    press(Math.floor(Math.random() * n), Math.floor(Math.random() * n));
  }
  // A tap sequence can cancel out to the solved board — nudge until not.
  while (isSolved(board)) {
    press(Math.floor(Math.random() * n), Math.floor(Math.random() * n));
  }
  return {board, seed};
}
