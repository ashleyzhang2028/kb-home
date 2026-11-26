import {useMemo, type CSSProperties} from 'react';

/** Brand palette used by the logo mark. */
const CONFETTI_COLORS = ['#3978F6', '#20B98A', '#8CE2CF', '#FFB83F', '#FF805E'];

/** Deterministic pseudo-random confetti pieces (stable across renders). */
const CONFETTI = Array.from({length: 42}, (_, i) => ({
  left: ((i * 61 + 13) % 100) + (i % 7) * 0.7,
  delay: (i % 14) * 0.14,
  duration: 2.4 + ((i * 37) % 12) / 10,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 7 + (i % 5),
}));

/**
 * Full-viewport confetti overlay for earned win moments (a solved Takuzu
 * board). Fixed, non-blocking, aria-hidden; not mounted under reduced
 * motion, and the pieces only animate while the caller keeps it mounted.
 */
export function Celebration() {
  const pieces = useMemo(
    () =>
      CONFETTI.map((p, i) => (
        <span
          key={i}
          className="kuibu-confetti-piece"
          style={{
            left: `${Math.min(98, p.left)}%`,
            background: p.color,
            width: p.size,
            height: p.size * 1.5,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          } as CSSProperties}
        />
      )),
    [],
  );

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  return (
    <div className="kuibu-confetti" aria-hidden="true">
      {pieces}
    </div>
  );
}
