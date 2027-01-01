/** Whether movement drawn by scripts has to be left out. Movement in `index.css` is switched off there. */
export const motionOff = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
