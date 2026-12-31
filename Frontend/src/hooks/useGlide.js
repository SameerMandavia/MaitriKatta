import { useLayoutEffect, useRef } from 'react';

/** When a `data-glide` element inside `ref` changes place, it glides there instead of jumping. */
export function useGlide(ref) {
  const places = useRef(new Map());
  useLayoutEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const now = new Map();
    for (const element of ref.current?.querySelectorAll('[data-glide]') ?? []) {
      const key = element.dataset.glide;
      // Unlike getBoundingClientRect, these ignore a glide that is still running
      const { offsetLeft: x, offsetTop: y } = element;
      now.set(key, { x, y });
      const old = places.current.get(key);
      if (still || !element.animate || !old || Math.hypot(old.x - x, old.y - y) < 4) continue;
      const turn = Math.abs(old.x - x) > 40 ? -4 : 0;
      element.animate(
        [{ transform: `translate(${old.x - x}px, ${old.y - y}px) rotate(${turn}deg)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }],
        { duration: 650, easing: 'cubic-bezier(0.3, 1.2, 0.45, 1)' },
      );
    }
    places.current = now;
  });
}
