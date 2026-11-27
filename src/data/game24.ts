/**
 * "24 game" engine: draw four numbers 1..9 that CAN make 24 with + − × ÷,
 * and merge helpers for the calculator-style play (pick two numbers and an
 * operation; they fuse into the result).
 */

export type Fraction = {num: number; den: number};

function frac(n: number, d: number): Fraction {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(Math.abs(n), d) || 1;
  return {num: n / g, den: d / g};
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function add(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function sub(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mul(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

function div(a: Fraction, b: Fraction): Fraction | null {
  if (b.num === 0) return null;
  return frac(a.num * b.den, a.den * b.num);
}

export type Op = '+' | '−' | '×' | '÷';

function apply(a: Fraction, op: Op, b: Fraction): Fraction | null {
  switch (op) {
    case '+':
      return add(a, b);
    case '−':
      return sub(a, b);
    case '×':
      return mul(a, b);
    case '÷':
      return div(a, b);
  }
}

/**
 * Brute-force solver: can these numbers make `target` (24)? Recursively
 * combine any pair with any operation until one number remains.
 */
export function solvable(nums: number[], target = 24): boolean {
  const fr: Fraction[] = nums.map((x) => frac(x, 1));

  function rec(list: Fraction[]): boolean {
    if (list.length === 1) {
      return list[0].num === target * list[0].den;
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const rest = list.filter((_, k) => k !== i && k !== j);
        for (const op of ['+', '−', '×', '÷'] as Op[]) {
          const r = apply(list[i], op, list[j]);
          if (!r) continue;
          if (rec([...rest, r])) return true;
        }
      }
    }
    return false;
  }

  return rec(fr);
}

/** Draw four numbers 1..9 that are guaranteed solvable. */
export function drawRound(): number[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const nums = Array.from({length: 4}, () => 1 + Math.floor(Math.random() * 9));
    if (solvable(nums)) return nums;
  }
  return [1, 2, 3, 4]; // 1×2×3×4 = 24, always works
}

/** The result of merging a and b with op (null on ÷0). */
export function merge(
  a: Fraction,
  op: Op,
  b: Fraction,
): {value: Fraction; ok: boolean} {
  const r = apply(a, op, b);
  return r ? {value: r, ok: true} : {value: frac(0, 1), ok: false};
}

/** Is a fraction exactly 24? */
export function isTwentyFour(f: Fraction): boolean {
  return f.num === 24 * f.den;
}
