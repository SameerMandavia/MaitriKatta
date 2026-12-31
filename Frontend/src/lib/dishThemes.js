/** Each dish takes the next pair of colours, on the wheel and in the grid alike. */
const THEMES = [
  { bg: '#0f6b4f', ink: '#fff3d6' },
  { bg: '#f7b51d', ink: '#48111b' },
  { bg: '#c9252d', ink: '#fff3d6' },
  { bg: '#f7a3b5', ink: '#5a0c26' },
];

export const dishTheme = (index) => THEMES[index % THEMES.length];
