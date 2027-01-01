// The shapes that stand along the lower edge, for `Ground`: each draws one with its foot at (x, y), `w` wide and `h` high,
// as the data of a path. All of them run clockwise, because where two paths cross the other way round there is a hole.
const DEPTH = 90; // how far they go down behind the hills

const bar = (x, top, foot, width) => `M${x - width / 2} ${foot}V${top}h${width}V${foot}Z`;
const ball = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 0 1 ${r * 2} 0a${r} ${r} 0 0 1 ${-r * 2} 0Z`;

export const house = (x, y, w, h) =>
  `M${x - w / 2} ${y + DEPTH}V${y - h * 0.4}H${x - w * 0.58}L${x} ${y - h * 0.85}L${x + w * 0.58} ${y - h * 0.4}H${x + w / 2}V${y + DEPTH}Z`;

/** A tower with an onion dome. */
export const dome = (x, y, w, h) =>
  `M${x - w / 2} ${y + DEPTH}V${y}C${x - w * 0.78} ${y - h * 0.42} ${x - w * 0.16} ${y - h * 0.62} ${x} ${y - h}C${x + w * 0.16} ${y - h * 0.62} ${x + w * 0.78} ${y - h * 0.42} ${x + w / 2} ${y}V${y + DEPTH}Z` +
  bar(x, y - h - w * 0.3, y - h + 6, 3) + ball(x, y - h - w * 0.1, w * 0.05);

/** A temple tower with its flag. */
export const temple = (x, y, w, h) =>
  `M${x - w / 2} ${y + DEPTH}V${y}C${x - w * 0.46} ${y - h * 0.5} ${x - w * 0.2} ${y - h * 0.85} ${x - w * 0.1} ${y - h}H${x + w * 0.1}C${x + w * 0.2} ${y - h * 0.85} ${x + w * 0.46} ${y - h * 0.5} ${x + w / 2} ${y}V${y + DEPTH}Z` +
  ball(x, y - h - w * 0.05, w * 0.1) + bar(x, y - h - w * 0.5, y - h, 2) + `M${x} ${y - h - w * 0.5}l${w * 0.3} ${w * 0.09}l${-w * 0.3} ${w * 0.1}Z`;

export const pine = (x, y, w, h) =>
  `M${x} ${y - h * 1.5}L${x + w * 0.3} ${y - h * 0.9}H${x + w * 0.15}L${x + w * 0.45} ${y - h * 0.35}H${x + w * 0.2}L${x + w * 0.6} ${y + 20}H${x - w * 0.6}L${x - w * 0.2} ${y - h * 0.35}H${x - w * 0.45}L${x - w * 0.15} ${y - h * 0.9}H${x - w * 0.3}Z`;

export const mountain = (x, y, w, h) =>
  `M${x - w * 2} ${y + DEPTH}L${x - w * 0.5} ${y - h * 0.8}L${x - w * 0.2} ${y - h * 0.6}L${x + w * 0.2} ${y - h * 1.5}L${x + w * 2.2} ${y + DEPTH}Z`;

export const highRise = (x, y, w, h) =>
  `M${x - w * 0.6} ${y + DEPTH}V${y - h}H${x - w * 0.1}V${y - h * 1.5}H${x + w * 0.35}V${y - h * 0.6}H${x + w * 0.7}V${y + DEPTH}Z` + bar(x + w * 0.12, y - h * 1.9, y - h * 1.5, 2);

/** Turns the point (px, py) by `angle` degrees and moves it to (x, y). */
const turned = (x, y, angle) => {
  const cos = Math.cos((angle * Math.PI) / 180);
  const sin = Math.sin((angle * Math.PI) / 180);
  return (px, py) => `${(x + px * cos - py * sin).toFixed(1)} ${(y + px * sin + py * cos).toFixed(1)}`;
};

export const palm = (x, y, width, height) => {
  const w = width * 0.62;
  const h = height * 0.5;
  const top = y - h * 1.6;
  const trunk = `M${x - 4} ${y + DEPTH}Q${x + w * 0.25} ${y - h * 0.6} ${x + w * 0.1} ${top}h6Q${x + w * 0.38} ${y - h * 0.6} ${x + 8} ${y + DEPTH}Z`;
  const leaves = [-172, -140, -100, -60, -20, 12, 168].map((angle) => {
    const at = turned(x + w * 0.13, top, angle);
    return `M${at(0, 0)}Q${at(w * 0.53, -w * 0.3)} ${at(w * 1.05, w * 0.1)}Q${at(w * 0.53, -w * 0.06)} ${at(0, 0)}Z`;
  });
  return trunk + leaves.join('');
};

/** Ears of wheat that fan out from one foot. */
export const wheat = (x, y, w, h) =>
  [-2, -1, 0, 1, 2].map((n) => {
    const at = turned(x + n * w * 0.4, y + 30, n * 7);
    const grains = [0, 1, 2, 3, 4].map((i) => {
      const side = i % 2 ? 1 : -1;
      const top = -h * 1.1 + i * 8;
      return `M${at(side * 1, top + 9)}Q${at(side * 1 - 4, top)} ${at(side * 5, top - 7)}Q${at(side * 5 + 5, top + 3)} ${at(side * 1, top + 9)}Z`;
    });
    return `M${at(-1, 0)}L${at(-1, -h * 1.1)}L${at(1, -h * 1.1)}L${at(1, 0)}Z${grains.join('')}`;
  }).join('');
