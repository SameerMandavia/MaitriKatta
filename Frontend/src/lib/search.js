/** Ways to write one sound in the names of Indian dishes: "panir" for "paneer", "biriyani", "tika", "gulab jamoon". */
const SOUNDS = [
  [/ee|ea|ii|y/g, 'i'],
  [/oo|ou/g, 'u'],
  [/aa/g, 'a'],
  [/ph/g, 'f'],
  [/([bdgkt])h/g, '$1'],
  [/ck|q/g, 'k'],
  [/w/g, 'v'],
  [/z/g, 'j'],
  [/(.)\1+/g, '$1'],
];
const FUZZY_FROM = 4; // shorter words have too many neighbours

const wordsOf = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
const sound = (word) => SOUNDS.reduce((text, [pattern, to]) => text.replace(pattern, to), word);

/** Whether one letter added, left out or changed, or two swapped, turns `a` into `b`. */
function nearlySame(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** `word` may be only the start of `other`, as people see results while they type. */
function soundsLike(word, other) {
  if (other.startsWith(word)) return true;
  if (word.length < FUZZY_FROM || word[0] !== other[0]) return false;
  return [other, ...[-1, 0, 1].map((more) => other.slice(0, word.length + more))].some((part) => nearlySame(word, part));
}

const textOf = (dish) => `${dish.name} ${dish.description ?? ''}`;

/**
 * The dishes, as a Set, with every word of `search` in their name or description. When there is none, `guessed` is true
 * and they are the ones with a name or category that sounds alike.
 */
export function searchDishes(dishes, search) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const exact = dishes.filter((dish) => words.every((word) => textOf(dish).toLowerCase().includes(word)));
  if (exact.length > 0) return { dishes: new Set(exact), guessed: false };
  const sounds = wordsOf(search).map(sound);
  const alike = ({ name, category }) => {
    const others = wordsOf(`${name} ${category?.name ?? ''}`).map(sound);
    return sounds.length > 0 && sounds.every((word) => others.some((other) => soundsLike(word, other)));
  };
  return { dishes: new Set(dishes.filter(alike)), guessed: true };
}
