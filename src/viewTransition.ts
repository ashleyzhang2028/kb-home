/**
 * View Transition helper for whole-page state swaps (theme mode, UI
 * language): crossfades through document.startViewTransition when the
 * browser supports it and the user has not asked for reduced motion;
 * otherwise the update applies immediately as before.
 */
export function withViewTransition(update: () => void) {
  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => unknown;
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof doc.startViewTransition === 'function' && !reduce) {
    doc.startViewTransition(update);
  } else {
    update();
  }
}
