import { addDays } from './indiaDays.js';

const sky = (...stops) => `linear-gradient(${stops.map(([colour, at]) => `${colour} ${at}%`).join(',')},#fff)`;

const TRICOLOUR = sky(['#a93605', 0], ['#c4480b', 30], ['#d4530f', 60], ['#ffb27a', 76], ['#fff', 87], ['#d9f0dc', 94]);

/**
 * The looks of the homepage for festivals, in the order of the year, and after them those for a `season`. Staff choose their
 * days and greeting; `greeting` is used when they give none. `sky` lies behind the top of the page, with white text on its
 * upper two thirds. `band` is its colour where there is room for one only. `glow` shines behind the plate, and `line` is the
 * drawing around it. What is in the sky is in `components/looks`.
 */
export const LOOKS = {
  'new-year': {
    name: 'New Year',
    greeting: 'Happy New Year!',
    sky: sky(['#090f33', 0], ['#1d1f5e', 30], ['#47348c', 60], ['#9a64b8', 75], ['#e9b4cf', 84], ['#fdeef4', 95]),
    band: '#2a2672',
    glow: '#a98be0',
    line: '#ffd98a',
  },
  sankranti: {
    name: 'Makar Sankranti',
    greeting: 'Til-gul ghya, god god bola!',
    sky: sky(['#0f56b0', 0], ['#1b6fca', 35], ['#3187da', 58], ['#7fc1f0', 76], ['#d8f0fd', 92]),
    band: '#1464ba',
    glow: '#8fd0ff',
    line: '#ffe08a',
  },
  republic: {
    name: 'Republic Day',
    greeting: 'Happy Republic Day!',
    sky: TRICOLOUR,
    band: '#c4480b',
    glow: '#ffb070',
    line: '#fff',
  },
  holi: {
    name: 'Holi',
    greeting: 'Happy Holi! Colour first, then food',
    sky: sky(['#5b1a8f', 0], ['#9c1c8c', 28], ['#d12a78', 53], ['#ff6a5e', 71], ['#ffb98f', 84], ['#ffe9dc', 95]),
    band: '#8f1c8c',
    glow: '#ff7ab8',
    line: '#ffe08a',
  },
  eid: {
    name: 'Eid',
    greeting: 'Eid Mubarak!',
    sky: sky(['#042a2b', 0], ['#07473f', 30], ['#0f6e5a', 60], ['#55ad8c', 76], ['#bfe3cd', 86], ['#eefaf2', 95]),
    band: '#07473f',
    glow: '#5fbf95',
    line: '#ffd98a',
  },
  'gudi-padwa': {
    name: 'Gudi Padwa',
    greeting: 'Gudi Padwa chya hardik shubhechha!',
    sky: sky(['#0a4a3c', 0], ['#0f6b50', 30], ['#2f8f5b', 60], ['#a9c05a', 77], ['#f7dc8c', 85], ['#fff3d6', 95]),
    band: '#0f6b50',
    glow: '#b5d06a',
    line: '#ffd98a',
  },
  baisakhi: {
    name: 'Baisakhi',
    greeting: 'Happy Baisakhi!',
    sky: sky(['#0d4f86', 0], ['#1a6a9e', 32], ['#2f86aa', 60], ['#f2c95a', 79], ['#ffe6a3', 88], ['#fff5da', 96]),
    band: '#17669a',
    glow: '#a9dcea',
    line: '#ffe08a',
  },
  independence: {
    name: 'Independence Day',
    greeting: 'Jai Hind! Happy Independence Day',
    sky: TRICOLOUR,
    band: '#c4480b',
    glow: '#ffb070',
    line: '#fff',
  },
  'raksha-bandhan': {
    name: 'Raksha Bandhan',
    greeting: 'Happy Raksha Bandhan!',
    sky: sky(['#5e0f3c', 0], ['#951d52', 30], ['#c93a68', 60], ['#f5869a', 76], ['#ffc4c9', 86], ['#fff0f0', 95]),
    band: '#951d52',
    glow: '#ff9ab0',
    line: '#ffd98a',
  },
  janmashtami: {
    name: 'Janmashtami',
    greeting: 'Jai Shri Krishna! Happy Janmashtami',
    sky: sky(['#0a1550', 0], ['#16307f', 30], ['#2a58ae', 60], ['#6fa9dc', 76], ['#c3e0f5', 86], ['#eff8ff', 95]),
    band: '#16307f',
    glow: '#7fb2f5',
    line: '#ffd98a',
  },
  ganesh: {
    name: 'Ganesh Chaturthi',
    greeting: 'Ganpati Bappa Morya!',
    sky: sky(['#6d0c20', 0], ['#9c1a26', 30], ['#c8352a', 60], ['#f1703a', 75], ['#ffb472', 82], ['#ffe9d2', 94]),
    band: '#9c1a26',
    glow: '#ffa94d',
    line: '#ffd98a',
  },
  onam: {
    name: 'Onam',
    greeting: 'Onam ashamsakal!',
    sky: sky(['#6b1f0e', 0], ['#9c3a12', 30], ['#c85a1a', 60], ['#f2a03e', 76], ['#ffd38c', 86], ['#fff2da', 95]),
    band: '#9c3a12',
    glow: '#ffb45a',
    line: '#ffe08a',
  },
  navratri: {
    name: 'Navratri and Dussehra',
    greeting: 'Happy Navratri! Dance, then dinner',
    sky: sky(['#56083a', 0], ['#960f4b', 30], ['#cf2358', 60], ['#ff6d4a', 75], ['#ffb27d', 83], ['#ffe8d8', 94]),
    band: '#960f4b',
    glow: '#ff8a8a',
    line: '#ffe08a',
  },
  diwali: {
    name: 'Diwali',
    greeting: 'Shubh Deepavali! Sweets for the whole family',
    sky: sky(['#2b0b4e', 0], ['#5c1468', 28], ['#a92468', 54], ['#e2525a', 69], ['#ff9d62', 80], ['#ffe2cf', 93]),
    band: '#7a1a68',
    glow: '#ff9a5a',
    line: '#ffd98a',
  },
  christmas: {
    name: 'Christmas',
    greeting: 'Merry Christmas!',
    sky: sky(['#06302a', 0], ['#0c4d3d', 30], ['#1f7558', 60], ['#7bb89e', 76], ['#cfe8dc', 86], ['#f4fbf8', 95]),
    band: '#0c4d3d',
    glow: '#6fc7a0',
    line: '#ffd98a',
  },
  summer: {
    name: 'Summer',
    greeting: 'Mango season is here',
    sky: sky(['#0b5534', 0], ['#147245', 30], ['#338f48', 60], ['#a8c94a', 77], ['#f5e28a', 85], ['#fffae0', 95]),
    band: '#147245',
    glow: '#b9dc62',
    line: '#ffe08a',
    season: true,
  },
  monsoon: {
    name: 'Rainy season',
    greeting: 'Rain outside, hot samosas inside',
    sky: sky(['#12303d', 0], ['#1b4c5c', 30], ['#2b7080', 60], ['#74aab2', 76], ['#c2dfe1', 86], ['#f0f9f9', 95]),
    band: '#1b4c5c',
    glow: '#8fd0d8',
    line: '#cfeff5',
    season: true,
  },
  winter: {
    name: 'Winter',
    greeting: 'Cold evening, hot dinner',
    sky: sky(['#16264a', 0], ['#2b4674', 30], ['#476c9f', 60], ['#93b2d2', 76], ['#d0dfee', 86], ['#f5f9fd', 95]),
    band: '#2b4674',
    glow: '#9dbde8',
    line: '#ffe3b0',
    season: true,
  },
};

/**
 * First and last day of each, for every year or by year. Most festivals follow the moon, so only the years that are known
 * are in here; after them staff choose the days. Eid can move by a day when the moon is seen.
 */
const DAYS = {
  'new-year': ['12-30', '01-02'],
  sankranti: ['01-13', '01-16'],
  republic: ['01-24', '01-26'],
  holi: { 2027: ['03-20', '03-23'], 2028: ['03-09', '03-12'] },
  eid: { 2027: ['03-09', '03-12'], 2028: ['02-26', '02-29'] },
  'gudi-padwa': { 2027: ['04-05', '04-07'], 2028: ['03-25', '03-27'] },
  baisakhi: ['04-12', '04-14'],
  independence: ['08-14', '08-15'],
  'raksha-bandhan': { 2027: ['08-16', '08-17'], 2028: ['08-03', '08-05'] },
  janmashtami: { 2027: ['08-23', '08-26'], 2028: ['08-11', '08-13'] },
  ganesh: { 2027: ['09-02', '09-14'], 2028: ['08-21', '09-02'] },
  onam: { 2027: ['09-10', '09-12'], 2028: ['08-30', '09-01'] },
  navratri: { 2027: ['09-30', '10-09'], 2028: ['09-19', '09-27'] },
  diwali: { 2027: ['10-26', '10-31'], 2028: ['10-14', '10-19'] },
  christmas: ['12-20', '12-26'],
  summer: ['03-01', '05-31'],
  monsoon: ['06-01', '09-30'],
  winter: ['11-01', '02-28'],
};

/** The next days of a festival as `[from, to]`, from `today` on. Two empty texts when they are not known. */
export function suggestedDays(id, today) {
  const thisYear = Number(today.slice(0, 4));
  for (const year of [thisYear - 1, thisYear, thisYear + 1]) {
    const [from, to] = Array.isArray(DAYS[id]) ? DAYS[id] : (DAYS[id][year] ?? []);
    const last = to && `${to < from ? year + 1 : year}-${to}`; // some go on into the next year
    if (last >= today) return [`${year}-${from}`, last];
  }
  return ['', ''];
}

/** A look as it is shown, with the greeting that staff gave it in `list`, the setting. */
export const lookOf = (list, id) => ({ ...LOOKS[id], id, greeting: list.find(({ look }) => look === id)?.greeting || LOOKS[id].greeting });

/** The look for a day such as "2027-01-26", or null. Where two of them meet, a festival goes before a season, and then the one that began last. */
export function lookOn(list, day) {
  const [entry] = list
    .filter(({ look, on, from, to }) => on && Object.hasOwn(LOOKS, look) && from <= day && day <= to)
    .sort((a, b) => Boolean(LOOKS[a.look].season) - Boolean(LOOKS[b.look].season) || b.from.localeCompare(a.from));
  return entry ? lookOf(list, entry.look) : null;
}

/** When a look shows, in words for staff. */
export function whenShown({ on, from, to }, today) {
  if (!on) return 'Off';
  if (!from || !to) return 'Choose its days';
  if (to < today) return 'Over';
  if (from <= today) return to === today ? 'Shows now, until tonight' : 'Shows now';
  if (from === addDays(today, 1)) return 'Starts tomorrow';
  return `Starts in ${Math.round((Date.parse(from) - Date.parse(today)) / 86_400_000)} days`;
}
