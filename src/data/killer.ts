/**
 * Killer Sudoku engine: cage generation over a solved grid, plus a
 * cage-constrained uniqueness check. Killer boards may carry a few given
 * cells (more on easier levels) — the carving pipeline guarantees a unique
 * solution at every level, even when the cages alone would not.
 *
 * Rules (on top of Sudoku):
 * 4. The board is partitioned into cages; the numbers in a cage sum to the
 *    cage's target; a cage may not repeat a number.
 */

import {
  boxOf,
  generateSolution,
  type Grid,
  type SudokuSize,
} from './sudoku';
import type {Bi} from '../i18n';

export type Cage = {
  /** Cells in reading order for stable rendering. */
  cells: [number, number][];
  sum: number;
};

export type KillerLevel = {
  level: number;
  label: Bi;
  /** Cage size range — bigger cages read as wilder regions. */
  minSize: number;
  maxSize: number;
  /** Fraction of cells given as hints (0 = pure cages). */
  givenRatio: number;
};

export const KILLER_LEVELS: KillerLevel[] = [
  {level: 1, label: {zh: '入门', en: 'Easy'}, minSize: 2, maxSize: 3, givenRatio: 0.35},
  {level: 2, label: {zh: '进阶', en: 'Medium'}, minSize: 2, maxSize: 4, givenRatio: 0.18},
  {level: 3, label: {zh: '大师', en: 'Master'}, minSize: 3, maxSize: 5, givenRatio: 0.05},
];

/** Killer sizes: 6×6 for kids, 9×9 classic. */
export const KILLER_SIZES: SudokuSize[] = [
  {n: 6, boxW: 3, boxH: 2, label: {zh: '6×6', en: '6×6'}},
  {n: 9, boxW: 3, boxH: 3, label: {zh: '9×9', en: '9×9'}},
];

export type KillerPuzzle = {
  n: number;
  boxW: number;
  boxH: number;
  solution: Grid;
  board: Grid;
  givenMask: boolean[][];
  cages: Cage[];
  /** cageIndex per cell. */
  cageOf: number[][];
};

/** Partition the solved grid into connected cages of random walk growth. */
function buildCages(
  solution: Grid,
  n: number,
  minSize: number,
  maxSize: number,
): {cages: Cage[]; cageOf: number[][]} {
  const cageOf: number[][] = Array.from({length: n}, () =>
    Array<number>(n).fill(-1),
  );
  const cages: Cage[] = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (cageOf[r][c] !== -1) continue;
      const idx = cages.length;
      const cells: [number, number][] = [[r, c]];
      cageOf[r][c] = idx;
      const target =
        minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
      // Random-walk growth into unassigned orthogonal neighbours.
      while (cells.length < target) {
        const frontiers: [number, number][] = [];
        for (const [cr, cc] of cells) {
          for (const [dr, dc] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && cageOf[nr][nc] === -1) {
              frontiers.push([nr, nc]);
            }
          }
        }
        if (!frontiers.length) break;
        const [nr, nc] = frontiers[Math.floor(Math.random() * frontiers.length)];
        cageOf[nr][nc] = idx;
        cells.push([nr, nc]);
      }
      cages.push({
        cells,
        sum: cells.reduce((s, [cr, cc]) => s + (solution[cr][cc] as number), 0),
      });
    }
  }
  return {cages, cageOf};
}

/**
 * Count solutions of a (partially filled) cage puzzle, stopping at `limit`.
 * Prunes: each cage's running sum must stay reachable and a cage may not
 * repeat a number.
 */
function countCagedSolutions(
  board: Grid,
  n: number,
  boxW: number,
  boxH: number,
  cageOf: number[][],
  cages: Cage[],
  limit = 2,
): number {
  const rowUsed = Array<number>(n).fill(0);
  const colUsed = Array<number>(n).fill(0);
  const boxesPerRow = n / boxW;
  const boxUsed = Array<number>(boxesPerRow * Math.ceil(n / boxH)).fill(0);
  const cageUsed = cages.map(() => 0); // bitmask of numbers used per cage
  const cageLeft = cages.map((cage) => cage.cells.length);
  const cageSumLeft = cages.map((cage) => cage.sum);
  let count = 0;
  let nodes = 0;
  let overflow = false;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = board[r][c];
      if (v === null) continue;
      const bit = 1 << (v - 1);
      const b = boxOf(r, c, boxW, boxH, boxesPerRow);
      const ci = cageOf[r][c];
      if (rowUsed[r] & bit || colUsed[c] & bit || boxUsed[b] & bit || cageUsed[ci] & bit) {
        return 0; // contradictory givens
      }
      rowUsed[r] |= bit;
      colUsed[c] |= bit;
      boxUsed[b] |= bit;
      cageUsed[ci] |= bit;
      cageLeft[ci] -= 1;
      cageSumLeft[ci] -= v;
    }
  }

  function rec(r: number, c: number): void {
    if (count >= limit || nodes > 250000) {
      if (nodes > 250000) overflow = true;
      return;
    }
    if (r === n) {
      count++;
      return;
    }
    ++nodes;
    const nr = c + 1 === n ? r + 1 : r;
    const nc = c + 1 === n ? 0 : c + 1;
    const b = boxOf(r, c, boxW, boxH, boxesPerRow);
    const ci = cageOf[r][c];
    const given = board[r][c] !== null;
    // Cage feasibility BEFORE placing: `placed` cells still to fill in this
    // cage, each contributing 1..n, must be able to reach the sum left.
    const placed = cageLeft[ci];
    const sumLeft = cageSumLeft[ci];
    const infeasible = sumLeft < placed || sumLeft > placed * n;
    const candidates = given
      ? infeasible
        ? []
        : [board[r][c] as number]
      : infeasible
        ? []
        : Array.from({length: n}, (_, i) => i + 1).filter((v) => {
            const bit = 1 << (v - 1);
            return (
              !(rowUsed[r] & bit) &&
              !(colUsed[c] & bit) &&
              !(boxUsed[b] & bit) &&
              !(cageUsed[ci] & bit)
            );
          });

    for (const v of candidates) {
      const bit = 1 << (v - 1);
      rowUsed[r] |= bit;
      colUsed[c] |= bit;
      boxUsed[b] |= bit;
      cageUsed[ci] |= bit;
      cageLeft[ci] -= 1;
      cageSumLeft[ci] -= v;
      rec(nr, nc);
      rowUsed[r] &= ~bit;
      colUsed[c] &= ~bit;
      boxUsed[b] &= ~bit;
      cageUsed[ci] &= ~bit;
      cageLeft[ci] += 1;
      cageSumLeft[ci] += v;
      if (count >= limit || nodes > 250000) return;
    }
  }

  rec(0, 0);
  return overflow ? -1 : count;
}

/** Generate a killer puzzle with a unique solution at the level's hints. */
export function generateKillerPuzzle(
  size: SudokuSize,
  level: KillerLevel,
): KillerPuzzle | null {
  const {n, boxW, boxH} = size;
  const total = n * n;
  const target = Math.max(Math.round(total * level.givenRatio), Math.round(total * 0.04));

  for (let attempt = 0; attempt < 10; attempt++) {
    const solution = generateSolution(n, boxW, boxH);
    if (!solution) continue;
    const {cages, cageOf} = buildCages(solution, n, level.minSize, level.maxSize);

    // Carve givens while the cage-constrained solution stays unique.
    const board: Grid = solution.map((row) => row.slice());
    const positions: [number, number][] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) positions.push([r, c]);
    }
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    let givens = total;
    for (const [r, c] of positions) {
      if (givens <= target) break;
      const saved = board[r][c] as number;
      board[r][c] = null;
      const count = countCagedSolutions(board, n, boxW, boxH, cageOf, cages, 2);
      if (count === 1) givens--;
      else board[r][c] = saved;
    }

    const givenMask = board.map((row) => row.map((v) => v !== null));
    return {n, boxW, boxH, solution, board, givenMask, cages, cageOf};
  }
  return null;
}
