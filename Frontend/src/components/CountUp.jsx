import { useEffect, useRef, useState } from 'react';
import { motionOff } from '../lib/motion.js';

const DURATION = 900;

/** A number that counts up to its value, and on to the next one when it changes. The full number keeps the room free, and is what screen readers read. */
export default function CountUp({ value, format = String }) {
  const [shown, setShown] = useState(() => (motionOff() ? value : 0));
  const from = useRef(shown);
  useEffect(() => {
    const start = from.current;
    if (start === value) return undefined;
    const began = performance.now();
    let frame;
    const step = (now) => {
      const part = motionOff() ? 1 : Math.min(Math.max(now - began, 0) / DURATION, 1);
      from.current = part === 1 ? value : Math.round(start + (value - start) * (1 - (1 - part) ** 3));
      setShown(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  if (shown === value) return format(value);
  return (
    <span className="inline-grid">
      <span className="opacity-0 col-start-1 row-start-1">{format(value)}</span>
      <span aria-hidden="true" className="col-start-1 row-start-1">{format(shown)}</span>
    </span>
  );
}
