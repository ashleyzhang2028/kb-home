import {useEffect, useRef, useState} from 'react';

/**
 * Motion Prompt #074 reveal trigger: an element fires when its top edge
 * passes above the 85% viewport line (IntersectionObserver), and resets
 * when it leaves the view, so the entrance replays on the way back.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setShown(entry.isIntersecting),
      // Trigger line at 85% of the viewport height.
      {rootMargin: '0px 0px -15% 0px'},
    );
    io.observe(el);
    // Safety net for environments that throttle IntersectionObserver
    // callbacks (hidden tabs, embedded previews): if the element is
    // actually inside the viewport and the observer has not fired, show it.
    const fallback = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.85 && r.bottom > 0) setShown(true);
    }, 800);
    return () => {
      window.clearTimeout(fallback);
      io.disconnect();
    };
  }, []);

  return {ref, shown};
}

/** Class + stagger delay for a #074 reveal element. */
export function revealProps(shown: boolean, delaySeconds = 0) {
  return {
    className: `kuibu-reveal${shown ? ' is-shown' : ''}`,
    style: {animationDelay: `${delaySeconds}s`},
  };
}
