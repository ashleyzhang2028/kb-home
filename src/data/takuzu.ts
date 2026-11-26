/**
 * Takuzu (Binary / Binairo) puzzle engine:
 * random solution generation, unique-solution puzzle carving, and rule checks.
 *
 * Rules:
 * 1. In every row and column, ⭕ and ❌ appear equally often.
 * 2. No three identical symbols in a row or column.
 * 3. No two rows and no two columns are identical.
 */

export type Sym = 'O' | 'X';

export type TakuzuSize = {
  rows: number;
  cols: number;
  label: {zh: string; en: string};
};

export type TakuzuLevel = {
  level: number;
  label: {zh: string; en: string};
  /** Fraction of cells given as hints (higher = easier). */
  givenRatio: number;
};

export const TAKUZU_SIZES: TakuzuSize[] = [
  {rows: 6, cols: 6, label: {zh: '6×6', en: '6×6'}},
  {rows: 8, cols: 6, label: {zh: '8×6', en: '8×6'}},
  {rows: 10, cols: 8, label: {zh: '10×8', en: '10×8'}},
];

export const TAKUZU_LEVELS: TakuzuLevel[] = [
  {level: 1, label: {zh: '入门', en: 'Easy'}, givenRatio: 0.5},
  {level: 2, label: {zh: '进阶', en: 'Medium'}, givenRatio: 0.32},
  {level: 3, label: {zh: '大师', en: 'Master'}, givenRatio: 0.12},
];

export type Grid = (Sym | null)[][];

const rand = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1));

/** No three identical consecutive symbols, and at most half of each symbol. */
function lineValid(line: (Sym | null)[], half: number): boolean {
  let o = 0;
  let x = 0;
  for (let i = 0; i < line.length; i++) {
    const v = line[i];
    if (!v) continue;
    if (v === 'O') o++;
    else x++;
    if (o > half || x > half) return false;
    if (i >= 2 && line[i - 1] === v && line[i - 2] === v) return false;
  }
  return true;
}

function linesEqual(
  a: (Sym | null)[],
  b: (Sym | null)[],
): boolean {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === null || b[i] === null) return false;
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Count solutions of a puzzle, stopping at `limit` (used for the
 * unique-solution guarantee during carving). Returns 0..limit.
 */
export function countSolutions(
  puzzle: Grid,
  rows: number,
  cols: number,
  limit = 2,
): number {
  const g: Grid = puzzle.map((row) => row.slice());
  const halfR = cols / 2;
  const halfC = rows / 2;
  let count = 0;

  function rec(r: number, c: number): void {
    if (count >= limit) return;
    if (r === rows) {
      count++;
      return;
    }
    const nr = c + 1 === cols ? r + 1 : r;
    const nc = c + 1 === cols ? 0 : c + 1;
    const given = puzzle[r][c] !== null;
    const vals: Sym[] = given ? [g[r][c] as Sym] : ['O', 'X'];

    for (const v of vals) {
      g[r][c] = v;
      const row = g[r];
      const col = g.map((row2) => row2[c]);
      if (!lineValid(row, halfR) || !lineValid(col, halfC)) {
        g[r][c] = puzzle[r][c];
        continue;
      }
      if (c + 1 === cols) {
        // Row completed: no identical completed rows.
        let dup = false;
        for (let rr = 0; rr < rows; rr++) {
          if (rr !== r && rowsEqual(g, rr, r, cols)) {
            dup = true;
            break;
          }
        }
        // On the final row every column completes: no identical columns.
        if (!dup && r + 1 === rows) {
          for (let c1 = 0; c1 < cols && !dup; c1++) {
            for (let c2 = c1 + 1; c2 < cols; c2++) {
              let same = true;
              for (let rr = 0; rr < rows; rr++) {
                if (g[rr][c1] !== g[rr][c2]) {
                  same = false;
                  break;
                }
              }
              if (same) {
                dup = true;
                break;
              }
            }
          }
        }
        if (!dup) rec(nr, nc);
      } else {
        rec(nr, nc);
      }
      g[r][c] = puzzle[r][c];
      if (count >= limit) return;
    }
  }

  rec(0, 0);
  return count;
}

/** Generate one complete valid Takuzu grid via randomized backtracking. */
function generateSolution(rows: number, cols: number): Grid | null {
  const halfR = cols / 2;
  const halfC = rows / 2;
  const g: Grid = Array.from({length: rows}, () =>
    Array<Sym | null>(cols).fill(null),
  );
  let nodes = 0;

  function rec(r: number, c: number): boolean {
    if (++nodes > 40000) return false;
    if (r === rows) return true;
    const nr = c + 1 === cols ? r + 1 : r;
    const nc = c + 1 === cols ? 0 : c + 1;
    const first = Math.random() < 0.5 ? 'O' : 'X';
    const vals: Sym[] = first === 'O' ? ['O', 'X'] : ['X', 'O'];

    for (const v of vals) {
      g[r][c] = v;
      const row = g[r];
      const col = g.map((row2) => row2[c]);
      if (!lineValid(row, halfR) || !lineValid(col, halfC)) {
        g[r][c] = null;
        continue;
      }
      if (c + 1 === cols) {
        let dup = false;
        // No identical completed rows.
        for (let rr = 0; rr < rows; rr++) {
          if (rr !== r && rowsEqual(g, rr, r, cols)) {
            dup = true;
            break;
          }
        }
        // On the final row every column completes: no identical columns.
        if (!dup && r + 1 === rows) {
          for (let c1 = 0; c1 < cols && !dup; c1++) {
            for (let c2 = c1 + 1; c2 < cols; c2++) {
              let same = true;
              for (let rr = 0; rr < rows; rr++) {
                if (g[rr][c1] !== g[rr][c2]) {
                  same = false;
                  break;
                }
              }
              if (same) {
                dup = true;
                break;
              }
            }
          }
        }
        if (dup) {
          g[r][c] = null;
          continue;
        }
      }
      if (rec(nr, nc)) return true;
      g[r][c] = null;
    }
    return false;
  }

  return rec(0, 0) ? g : null;
}

export type TakuzuPuzzle = {
  rows: number;
  cols: number;
  /** The unique solution. */
  solution: Grid;
  /** The playable board: givens filled, the rest null. */
  board: Grid;
  /** true = given hint cell (locked). */
  givenMask: boolean[][];
};

/**
 * Generate a random puzzle: build a full solution, then remove cells
 * (keeping the solution unique) down to the level's given count — higher
 * levels start with fewer hints, on every board size.
 */
export function generatePuzzle(
  size: TakuzuSize,
  level: TakuzuLevel,
): TakuzuPuzzle {
  const {rows, cols} = size;
  const total = rows * cols;
  const target = Math.max(Math.round(total * level.givenRatio), 8);

  for (let attempt = 0; attempt < 6; attempt++) {
    const solution = generateSolution(rows, cols);
    if (!solution) continue;

    const board: Grid = solution.map((row) => row.slice());
    const givenMask: boolean[][] = Array.from({length: rows}, () =>
      Array<boolean>(cols).fill(false),
    );

    const positions: [number, number][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) positions.push([r, c]);
    }
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    let givens = total;
    for (const [r, c] of positions) {
      if (givens <= target) break;
      const saved = board[r][c] as Sym;
      board[r][c] = null;
      if (countSolutions(board, rows, cols, 2) === 1) givens--;
      else board[r][c] = saved;
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        givenMask[r][c] = board[r][c] !== null;
      }
    }

    return {rows, cols, solution, board, givenMask};
  }

  // Extremely unlikely fallback: hand out the full grid as givens.
  const solution = generateSolution(rows, cols) as Sym[][];
  const board: Grid = solution.map((row) => row.slice());
  const givenMask: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(true),
  );
  return {rows, cols, solution, board, givenMask};
}

export type TakuzuCheck = {
  /** Every cell is filled. */
  complete: boolean;
  /** true = the whole board passes all rules. */
  ok: boolean;
  badRows: boolean[];
  badCols: boolean[];
};

/** Validate a board against all Takuzu rules (for the submit button). */
export function checkBoard(
  board: Grid,
  rows: number,
  cols: number,
): TakuzuCheck {
  const halfR = cols / 2;
  const halfC = rows / 2;
  const badRows = Array<boolean>(rows).fill(false);
  const badCols = Array<boolean>(cols).fill(false);
  let complete = true;

  for (let r = 0; r < rows; r++) {
    let o = 0;
    let x = 0;
    let filled = 0;
    for (let c = 0; c < cols; c++) {
      const v = board[r][c];
      if (!v) {
        complete = false;
        continue;
      }
      filled++;
      if (v === 'O') o++;
      else x++;
      if (c >= 2 && board[r][c - 1] === v && board[r][c - 2] === v) {
        badRows[r] = true;
      }
    }
    if (filled === cols && o !== x) badRows[r] = true;
  }

  for (let c = 0; c < cols; c++) {
    let o = 0;
    let x = 0;
    let filled = 0;
    for (let r = 0; r < rows; r++) {
      const v = board[r][c];
      if (!v) {
        complete = false;
        continue;
      }
      filled++;
      if (v === 'O') o++;
      else x++;
      if (r >= 2 && board[r - 1][c] === v && board[r - 2][c] === v) {
        badCols[c] = true;
      }
    }
    if (filled === rows && o !== x) badCols[c] = true;
  }

  for (let a = 0; a < rows; a++) {
    if (badRows[a]) continue;
    for (let b = a + 1; b < rows; b++) {
      if (rowsEqual(board, a, b, cols)) {
        badRows[a] = true;
        badRows[b] = true;
      }
    }
  }
  for (let a = 0; a < cols; a++) {
    for (let b = a + 1; b < cols; b++) {
      if (colsEqual(board, a, b, rows)) {
        badCols[a] = true;
        badCols[b] = true;
      }
    }
  }

  const ok = complete && !badRows.some(Boolean) && !badCols.some(Boolean);
  return {complete, ok, badRows, badCols};
}

function rowsEqual(
  g: Grid,
  a: number,
  b: number,
  cols: number,
): boolean {
  for (let c = 0; c < cols; c++) {
    if (g[a][c] === null || g[b][c] === null) return false;
    if (g[a][c] !== g[b][c]) return false;
  }
  return true;
}

function colsEqual(
  g: Grid,
  a: number,
  b: number,
  rows: number,
): boolean {
  for (let r = 0; r < rows; r++) {
    if (g[r][a] === null || g[r][b] === null) return false;
    if (g[r][a] !== g[r][b]) return false;
  }
  return true;
}
