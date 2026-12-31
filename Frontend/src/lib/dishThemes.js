import { GREEN, PINK, RED, YELLOW } from './colours.js';

/** Each dish takes the next pair of colours, on the wheel and in the grid alike. */
const THEMES = [GREEN, YELLOW, RED, PINK];

export const dishTheme = (index) => THEMES[index % THEMES.length];
