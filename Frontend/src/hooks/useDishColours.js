import { useEffect } from 'react';

/** Colours everything with the `dish-colours` class, including the navigation, while the caller is on screen. */
export function useDishColours({ bg, ink }) {
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty('--dish-bg', bg);
    style.setProperty('--dish-ink', ink);
    return () => {
      style.removeProperty('--dish-bg');
      style.removeProperty('--dish-ink');
    };
  }, [bg, ink]);
}
