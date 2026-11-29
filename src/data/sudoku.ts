/**
 * Sudoku engine: random solution generation, unique-solution puzzle carving,
 * and rule checks. Reuses the same pipeline as the Takuzu engine:
 * randomized backtracking → carve cells while the solution stays unique.
 *
 * Rules:
 * 1. Every row contains 1..n exactly once.
 * 2. Every column contains 1..n exactly once.
 * 3. Every box (boxW × boxH) contains 1..n exactly once.
 */

import type {Bi} from '../i18n';

export type SudokuSize = {
  n: 4 | 6 | 9;
  /** Box width / height in cells; boxW * boxH === n. */
  boxW: number;
  boxH: number;
  label: Bi;
};

export type SudokuLevel = {
  level: number;
  label: Bi;
  /** Fraction of cells given as hints (higher = easier). */
  givenRatio: number;
};

export const SUDOKU_SIZES: SudokuSize[] = [
  {n: 4, boxW: 2, boxH: 2, label: {zh: '4×4', en: '4×4'}},
  {n: 6, boxW: 3, boxH: 2, label: {zh: '6×6', en: '6×6'}},
  {n: 9, boxW: 3, boxH: 3, label: {zh: '9×9', en: '9×9'}},
];

export const SUDOKU_LEVELS: SudokuLevel[] = [
  {level: 1, label: {zh: '入门', en: 'Easy'}, givenRatio: 0.6},
  {level: 2, label: {zh: '进阶', en: 'Medium'}, givenRatio: 0.45},
  {level: 3, label: {zh: '大师', en: 'Master'}, givenRatio: 0.22},
];

/**
 * Minimum hint cells so every size stays uniquely solvable at any level.
 * 9×9 can be uniquely solved from as few as 17 givens; the old 26-cell floor
 * made Master indistinguishable from Medium, so it now aims for 17–18.
 */
const MIN_GIVENS: Record<number, number> = {4: 5, 6: 9, 9: 17};

export type Grid = (number | null)[][];

/** The box index of a cell. */
export function boxOf(
  r: number,
  c: number,
  boxW: number,
  boxH: number,
  colsPerBoxRow: number,
): number {
  return Math.floor(r / boxH) * colsPerBoxRow + Math.floor(c / boxW);
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Count solutions of a puzzle, stopping at `limit` (0..limit). Uses
 * minimum-remaining-values ordering so a unique 9×9 is proved quickly and
 * a non-unique board reaches `limit` without a node cap cutting the search
 * short (a cap could report 1 solution for a board with many).
 */
export function countSolutions(
  puzzle: Grid,
  n: number,
  boxW: number,
  boxH: number,
  limit = 2,
): number {
  const full = (1 << n) - 1;
  const rowUsed = Array<number>(n).fill(0);
  const colUsed = Array<number>(n).fill(0);
  const boxesPerRow = n / boxW;
  const boxCount = boxesPerRow * Math.ceil(n / boxH);
  const boxUsed = Array<number>(boxCount).fill(0);
  const grid: Grid = puzzle.map((row) => row.slice());
  const empty: [number, number][] = [];
  let count = 0;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = puzzle[r][c];
      if (v === null) {
        empty.push([r, c]);
        continue;
      }
      const bit = 1 << (v - 1);
      const b = boxOf(r, c, boxW, boxH, boxesPerRow);
      if (rowUsed[r] & bit || colUsed[c] & bit || boxUsed[b] & bit) {
        return 0; // contradictory givens
      }
      rowUsed[r] |= bit;
      colUsed[c] |= bit;
      boxUsed[b] |= bit;
    }
  }

  function rec(): void {
    if (count >= limit) return;
    // Pick the empty cell with the fewest legal digits (MRV).
    let bestR = -1;
    let bestC = -1;
    let bestMask = 0;
    let bestCount = n + 1;
    for (const [r, c] of empty) {
      if (grid[r][c] !== null) continue;
      const b = boxOf(r, c, boxW, boxH, boxesPerRow);
      const mask = full & ~(rowUsed[r] | colUsed[c] | boxUsed[b]);
      if (mask === 0) return; // dead end
      let bits = 0;
      for (let m = mask; m; m &= m - 1) bits++;
      if (bits < bestCount) {
        bestCount = bits;
        bestR = r;
        bestC = c;
        bestMask = mask;
        if (bits === 1) break;
      }
    }
    if (bestR === -1) {
      count++;
      return;
    }
    const b = boxOf(bestR, bestC, boxW, boxH, boxesPerRow);
    for (let v = 1; v <= n; v++) {
      const bit = 1 << (v - 1);
      if (!(bestMask & bit)) continue;
      grid[bestR][bestC] = v;
      rowUsed[bestR] |= bit;
      colUsed[bestC] |= bit;
      boxUsed[b] |= bit;
      rec();
      rowUsed[bestR] &= ~bit;
      colUsed[bestC] &= ~bit;
      boxUsed[b] &= ~bit;
      grid[bestR][bestC] = null;
      if (count >= limit) return;
    }
  }

  rec();
  return count;
}

/** Generate one complete valid Sudoku grid via randomized backtracking. */
export function generateSolution(
  n: number,
  boxW: number,
  boxH: number,
): Grid | null {
  const rowUsed = Array<number>(n).fill(0);
  const colUsed = Array<number>(n).fill(0);
  const boxesPerRow = n / boxW;
  const boxCount = boxesPerRow * Math.ceil(n / boxH);
  const boxUsed = Array<number>(boxCount).fill(0);
  const g: Grid = Array.from({length: n}, () =>
    Array<number | null>(n).fill(null),
  );
  let nodes = 0;

  function rec(r: number, c: number): boolean {
    if (++nodes > 200000) return false;
    if (r === n) return true;
    const nr = c + 1 === n ? r + 1 : r;
    const nc = c + 1 === n ? 0 : c + 1;
    const b = boxOf(r, c, boxW, boxH, boxesPerRow);
    const candidates = shuffle(
      Array.from({length: n}, (_, i) => i + 1).filter(
        (v) => !((rowUsed[r] | colUsed[c] | boxUsed[b]) & (1 << (v - 1))),
      ),
    );
    for (const v of candidates) {
      const bit = 1 << (v - 1);
      rowUsed[r] |= bit;
      colUsed[c] |= bit;
      boxUsed[b] |= bit;
      g[r][c] = v;
      if (rec(nr, nc)) return true;
      g[r][c] = null;
      rowUsed[r] &= ~bit;
      colUsed[c] &= ~bit;
      boxUsed[b] &= ~bit;
    }
    return false;
  }

  return rec(0, 0) ? g : null;
}

export type SudokuPuzzle = {
  n: number;
  boxW: number;
  boxH: number;
  /** The unique solution. */
  solution: Grid;
  /** The playable board: givens filled, the rest null. */
  board: Grid;
  /** true = given hint cell (locked). */
  givenMask: boolean[][];
};

/** One randomized solution + carve pass, stopping at `target` givens. */
function carvePuzzle(size: SudokuSize, target: number): SudokuPuzzle | null {
  const {n, boxW, boxH} = size;
  const total = n * n;
  for (let attempt = 0; attempt < 8; attempt++) {
    const solution = generateSolution(n, boxW, boxH);
    if (!solution) continue;

    const board: Grid = solution.map((row) => row.slice());
    const positions: [number, number][] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) positions.push([r, c]);
    }
    shuffle(positions);

    let givens = total;
    for (const [r, c] of positions) {
      if (givens <= target) break;
      const saved = board[r][c] as number;
      board[r][c] = null;
      if (countSolutions(board, n, boxW, boxH, 2) === 1) givens--;
      else board[r][c] = saved;
    }

    const givenMask = board.map((row) => row.map((v) => v !== null));
    return {n, boxW, boxH, solution, board, givenMask};
  }
  return null;
}

function givensOf(puzzle: SudokuPuzzle): number {
  return puzzle.board.reduce(
    (sum, row) => sum + row.filter((v) => v !== null).length,
    0,
  );
}

/**
 * Generate a random puzzle with a unique solution. Master runs several
 * independent carves and keeps the sparsest: a single greedy pass bottoms
 * out around 23–26 givens, and the extra passes keep Master at the low end.
 */
export function generatePuzzle(size: SudokuSize, level: SudokuLevel): SudokuPuzzle {
  const {n} = size;
  const target = Math.max(
    Math.round(n * n * level.givenRatio),
    MIN_GIVENS[n] ?? 8,
  );
  const runs = level.level >= 3 ? 6 : 1;
  let best: SudokuPuzzle | null = null;
  let bestGivens = Infinity;

  for (let run = 0; run < runs; run++) {
    const candidate = carvePuzzle(size, target);
    if (!candidate) continue;
    const givens = givensOf(candidate);
    if (givens < bestGivens) {
      best = candidate;
      bestGivens = givens;
    }
    if (bestGivens <= target) break;
  }
  if (best) return best;

  // Extremely unlikely fallback: hand out the full grid as givens.
  const {boxW, boxH} = size;
  const solution = generateSolution(n, boxW, boxH) as Grid;
  const board = solution.map((row) => row.slice());
  const givenMask = board.map((row) => row.map(() => true));
  return {n, boxW, boxH, solution, board, givenMask};
}

export type SudokuCheck = {
  complete: boolean;
  ok: boolean;
  badRows: boolean[];
  badCols: boolean[];
  badBoxes: boolean[];
};

/** Validate a board against all Sudoku rules (for the submit button). */
export function checkBoard(
  board: Grid,
  n: number,
  boxW: number,
  boxH: number,
): SudokuCheck {
  const badRows = Array<boolean>(n).fill(false);
  const badCols = Array<boolean>(n).fill(false);
  const boxesPerRow = n / boxW;
  const boxCount = boxesPerRow * Math.ceil(n / boxH);
  const badBoxes = Array<boolean>(boxCount).fill(false);
  let complete = true;

  const scan = (
    get: (i: number, j: number) => number | null,
    outer: number,
    inner: number,
    bad: boolean[],
  ) => {
    const seen = new Set<number>();
    for (let i = 0; i < outer; i++) {
      seen.clear();
      for (let j = 0; j < inner; j++) {
        const v = get(i, j);
        if (v === null) {
          complete = false;
          continue;
        }
        if (seen.has(v)) bad[i] = true;
        seen.add(v);
      }
    }
  };

  scan((i, j) => board[i][j], n, n, badRows);
  scan((i, j) => board[j][i], n, n, badCols);
  for (let b = 0; b < boxCount; b++) {
    const r0 = Math.floor(b / boxesPerRow) * boxH;
    const c0 = (b % boxesPerRow) * boxW;
    const seen = new Set<number>();
    for (let dr = 0; dr < boxH; dr++) {
      for (let dc = 0; dc < boxW; dc++) {
        const v = board[r0 + dr][c0 + dc];
        if (v === null) {
          complete = false;
          continue;
        }
        if (seen.has(v)) badBoxes[b] = true;
        seen.add(v);
      }
    }
  }

  const ok = complete && !badRows.some(Boolean) && !badCols.some(Boolean) && !badBoxes.some(Boolean);
  return {complete, ok, badRows, badCols, badBoxes};
}
