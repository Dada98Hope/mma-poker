// Draws a fighter from the chest up, in Poker Noir's flat style. The less health
// left, the more it shows.
import { NATIONS } from '../data/nations.js';
import { hash } from '../engine/people.js';

const SKIN = ['#EFD3BC', '#E6C2A2', '#DDB18D', '#D09F78', '#C18D65', '#AF7A53', '#9A6744', '#855636', '#71472B', '#5F3A23', '#4D2E1C', '#3C2416'];
const HAIR = ['#17120F', '#2A1C14', '#4A2F1D', '#7A5230', '#B98A4C', '#8E3F20', '#8B8C8E', '#D8B36A', '#E9DDBB', '#55575C', '#B3262B', '#2F6FB5', '#3F8F4F', '#D66BA0'];
const IRIS = ['#16100D', '#3B2414', '#5C4326', '#3F6B4A', '#3A6EA5', '#6F8FA8'];

// Dyed hair starts at 10; brows and beard keep their own colour.
/** Everything about a face you can change, and how many choices there are. */
export const FEATURES = [
  { key: 'skin', name: 'Skin', n: 12 }, { key: 'jaw', name: 'Face', n: 7 },
  { key: 'hair', name: 'Hair', n: 28 }, { key: 'color', name: 'Hair colour', n: HAIR.length },
  { key: 'beard', name: 'Beard', n: 14 }, { key: 'brow', name: 'Eyebrows', n: 8 },
  { key: 'eye', name: 'Eyes', n: 6 }, { key: 'iris', name: 'Eye colour', n: IRIS.length },
  { key: 'nose', name: 'Nose', n: 8 }, { key: 'mouth', name: 'Mouth', n: 6 },
  { key: 'ear', name: 'Ears', n: 4 }, { key: 'mark', name: 'Marks', n: 10 },
  { key: 'ink', name: 'Tattoo', n: 8 }, { key: 'extra', name: 'Extras', n: 7 }
];
const count = key => FEATURES.find(x => x.key === key).n;

const mix = (hex, to, x) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - x) + parseInt(to.slice(i, i + 2), 16) * x).toString(16).padStart(2, '0')).join('');

/** What someone looks like follows from their id and country; the player's look is saved. */
export function lookOf(seed, country, age = 25) {
  const h = s => hash(`${s}:${seed}`), [lo, hi] = NATIONS[country].tone;
  const any = key => Math.floor(h(key) * count(key)), some = (key, chance) => (h(`${key}?`) < chance ? 1 + Math.floor(h(key) * (count(key) - 1)) : 0);
  const skin = lo + Math.round(h('skin') * (hi - lo)), dye = h('dye') < 0.05;
  const natural = skin > 6 ? [0, 0, 1] : skin > 3 ? [0, 0, 1, 1, 2] : lo === 0 && hi <= 4 && ['JP', 'KR'].includes(country) ? [0, 0, 1] : [1, 2, 2, 3, 3, 4, 5, 7];
  // Hair goes with age: some of it greys, some of it leaves.
  const thin = age > 32 && h('thin') < (age - 30) * 0.03;
  return {
    skin, jaw: any('jaw'), hair: thin ? [0, 9, 10][Math.floor(h('hair') * 3)] : any('hair'),
    color: dye ? 8 + [0, 2, 3, 4, 5][Math.floor(h('color') * 5)] : age > 36 && h('grey') < 0.5 ? (h('color') < 0.5 ? 6 : 9) : natural[Math.floor(h('color') * natural.length)],
    beard: age < 19 ? 0 : some('beard', 0.6), brow: any('brow'), eye: any('eye'),
    iris: skin > 3 ? Math.floor(h('iris') * 3) : any('iris'), nose: any('nose'), mouth: any('mouth'), ear: any('ear'),
    mark: some('mark', age < 19 ? 0.2 : 0.45), ink: age < 19 ? 0 : some('ink', 0.3), extra: some('extra', 0.22)
  };
}
/** A face for a new fighter to start from. */
export const randomLook = (country, age) => ({ ...lookOf(`new${Math.random()}`, country, age) });

const JAWS = [
  'M18 27C18 13 46 13 46 27C46.500 37 43 45 38 49C34 52 30 52 26 49C21 45 17.500 37 18 27Z',
  'M17.500 27C17.500 13 46.500 13 46.500 27C46.500 36 46 42 42 47C37 51.500 27 51.500 22 47C18 42 17.500 36 17.500 27Z',
  'M17 28C17 13 47 13 47 28C47 40 41 50 32 50C23 50 17 40 17 28Z',
  'M18 26C18 13 46 13 46 26C46.500 36 42 43 36.500 51C34 53.500 30 53.500 27.500 51C22 43 17.500 36 18 26Z',
  'M17.500 26C17.500 13 46.500 13 46.500 26L46.500 41C45.500 47 40 51 36 51H28C24 51 18.500 47 17.500 41Z',
  'M19 27C19 13 45 13 45 27C45.500 38 43 48 37 52C34 53.500 30 53.500 27 52C21 48 18.500 38 19 27Z',
  'M18.500 26C19 13 45 13 45.500 26C46 32 48 38 46 43C42 51 37 51.500 32 51.500C27 51.500 22 51 18 43C16 38 18 32 18.500 26Z'
];
const CAP = 'M17.500 26C15 7 49 7 46.500 26C45 20 42 18 32 18.500C22 18 19 20 17.500 26Z';
/** Hair in front of the head. */
const hairPath = (n, c) => {
  const line = (d, w = 1.2) => `<path d="${d}" stroke="${mix(c, '#000000', 0.45)}" stroke-width="${w}" stroke-linecap="round"/>`;
  const fill = (d, o = 1) => `<path d="${d}" fill="${c}" ${o < 1 ? `opacity="${o}"` : ''}/>`;
  const dots = (list, r) => `<g fill="${c}">${list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  return [
    () => '', // shaved
    () => fill('M18 26C17 10 47 10 46 26C43 19 39 17.500 32 17.500C25 17.500 21 19 18 26Z', 0.78),
    () => fill(CAP),
    () => fill('M18 25L18.500 6.500C26 3.500 38 3.500 45.500 6.500L46 25C43 18.500 21 18.500 18 25Z'),
    () => fill('M18 25C20 17 44 17 46 25C42 20 22 20 18 25Z'),
    () => fill('M28 20C27 12 28 4 32 2C36 4 37 12 36 20Z') + fill('M18.500 24C19 13 45 13 45.500 24C42 19 22 19 18.500 24Z', 0.35),
    () => fill('M17.500 27C14 8 38 3 47 13C49 18 47 23 46.500 27C45.500 21 42 19 36 18C29 21 21 19 17.500 27Z'),
    () => `<g stroke="${c}" stroke-width="3.200" stroke-linecap="round"><path d="M21 21C22 16 24 13 27 11M26.500 18.500C27.500 14 29 12 31 10M32 18V10M37.500 18.500C36.500 14 35 12 33 10M43 21C42 16 40 13 37 11"/></g>`,
    () => fill('M18 26C17 10 47 10 46 26C44 19 40 17 37 17L32 21L27 17C24 17 20 19 18 26Z', 0.9), // widow's peak
    () => fill('M18 27C16.500 17 20 12 26 11C22 15 21 19 20.500 24ZM46 27C47.500 17 44 12 38 11C42 15 43 19 43.500 24Z') + fill('M26 13C29 11 35 11 38 13C35 14 29 14 26 13Z', 0.5), // receding
    () => fill('M18 30C16.500 24 17.500 20 20 18C20 22 20 25 20 28ZM46 30C47.500 24 46.500 20 44 18C44 22 44 25 44 28Z'), // sides only
    () => fill('M16.500 34C13 10 25 7 32 8C39 7 51 10 47.500 34C46 26 44 20 34 16C27 18 19 22 16.500 34Z'), // long
    () => fill('M18 25C17 11 47 11 46 25C43 18 38 16.500 32 16.500C26 16.500 21 18 18 25Z') + `<ellipse cx="32" cy="8" rx="5" ry="4.500" fill="${c}"/>`, // topknot
    () => fill('M18 25C17 10 47 10 46 25C43 19 39 17.500 32 17.500C25 17.500 21 19 18 25Z') + line('M23 21C23 16 24 14 26 12M27.500 18.500C27.500 15 28.500 13 29.500 11.500M32 18V11M36.500 18.500C36.500 15 35.500 13 34.500 11.500M41 21C41 16 40 14 38 12'), // cornrows
    () => fill('M17.500 25C15 8 49 8 46.500 25C44 19 20 19 17.500 25Z') + `<g stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M18.500 20C16 26 16 34 17 42M45.500 20C48 26 48 34 47 42M22 18C19 22 18 26 18.500 31M42 18C45 22 46 26 45.500 31"/></g>`, // dreadlocks
    () => fill('M17.500 26C15 9 45 5 47 20C47 23 46.800 24 46.500 26C45 20 41 18 27 15C22 17 19 20 17.500 26Z') + line('M27 15C28 11.500 30 10 32 9.500', 1), // side part
    () => fill('M17 30C14 7 50 7 47 30L46 25.500C40 23.500 24 23.500 18 25.500Z'), // bowl
    () => dots([[23, 14.5], [28, 11.5], [33, 10.5], [38, 12], [42, 15], [26, 16.5], [32, 15], [38, 16.5]], 3.6) + fill('M18 25C18 17 22 15 32 15C42 15 46 17 46 25C43 19.500 21 19.500 18 25Z', 0.6), // curly top
    () => fill('M18 25C20 17 44 17 46 25C42 20 22 20 18 25Z'), // tall afro
    () => fill(CAP), // mullet
    () => fill('M17.500 26C16 18 17 12 21 9C24 1 44 2 46 11C47.500 16 47 21 46.500 26C45 20 42 17 38 16.500C30 18 21 17 17.500 26Z') + line('M23 11C29 6 37 6 42 11', 1), // pompadour
    () => fill('M18 26L16 16L21 17L20 8L26 13L28 4L32.500 11L38 4L38.500 13L45 8L43.500 17L48 16L46 26C43 19 39 18 32 18C25 18 21 19 18 26Z'), // spikes
    () => fill('M20 20C18 8 46 8 44 20C41 16 23 16 20 20Z') + fill('M18 27C17.500 22 18.500 19 20 18L44 18C45.500 19 46.500 22 46 27C44 21 20 21 18 27Z', 0.35) + line('M26 17C26 13 27 11 29 10M32 16.500V10M38 17C38 13 37 11 35 10', 0.9), // undercut
    () => `<g stroke="${c}" stroke-width="3.400" stroke-linecap="round"><path d="M20 21L18 14M24.500 18.500L23 9.500M29.500 17.500L29 7M34.500 17.500L35 7M39.500 18.500L41 9.500M44 21L46 14"/></g>` + fill('M18 25C18 15 46 15 46 25C42 19 22 19 18 25Z'), // twists
    () => fill('M18 26C17 10 47 10 46 26C43 19 39 17.500 32 17.500C25 17.500 21 19 18 26Z', 0.9) + line('M21 18C26 14.500 38 14.500 43 18M23 15C28 12 36 12 41 15', 0.8), // waves
    () => fill('M17.500 26C15 7 49 7 46.500 26L45.500 22L42 23.500L39 21.500L35.500 23.500L32 21.500L28.500 23.500L25 21.500L22 23.500L18.500 22Z'), // fringe
    () => fill('M18 25C17 11 47 11 46 25C43 18 38 16.500 32 16.500C26 16.500 21 18 18 25Z') + line('M24 17C27 13 30 12 32 12M40 17C37 13 34 12 32 12', 0.9), // tied back
    () => fill('M17 30C14 9 28 7 32 11C36 7 50 9 47 30C45.500 23 41 19 32 13.500C23 19 18.500 23 17 30Z') // curtains
  ][n]();
};
/** Hair behind the head and neck. */
const hairBack = (n, c) => ({
  4: `<g fill="${c}"><circle cx="21" cy="17" r="6.500"/><circle cx="28" cy="12.500" r="7"/><circle cx="36" cy="12.500" r="7"/><circle cx="43" cy="17" r="6.500"/><path d="M18 25C20 17 44 17 46 25V16H18Z"/></g>`,
  11: `<path d="M16 22C12 36 13 46 15 54H49C51 46 52 36 48 22Z" fill="${mix(c, '#000000', 0.2)}"/>`,
  14: `<path d="M17 24C14 36 14 44 15 51H49C50 44 50 36 47 24Z" fill="${mix(c, '#000000', 0.25)}"/>`,
  18: `<ellipse cx="32" cy="17" rx="19" ry="15" fill="${c}"/>`,
  19: `<path d="M17 28C14 40 16 48 19 53H45C48 48 50 40 47 28Z" fill="${mix(c, '#000000', 0.2)}"/>`,
  26: `<circle cx="45" cy="13" r="5" fill="${c}"/>`
}[n] || '');

const LIPS = '#7A3B35';
const beardPath = (n, c) => {
  const f = (d, o = 1) => `<path d="${d}" fill="${c}" ${o < 1 ? `opacity="${o}"` : ''}/>`;
  const tache = f('M25.500 39.500C28 37.500 36 37.500 38.500 39.500L38 41C35 39.800 29 39.800 26 41Z');
  return [
    () => '',
    () => f('M19 36C20 46 26 51 32 51C38 51 44 46 45 36C41 41 38 40 32 40C26 40 23 41 19 36Z', 0.32),
    () => tache,
    () => f('M26 39.500C28 37.500 36 37.500 38 39.500L38.500 46C36 51.500 28 51.500 25.500 46Z') + `<path d="M28.500 42H35.500V44H28.500Z" fill="${LIPS}"/>`,
    () => f('M18 32C18.500 47 25 53 32 53C39 53 45.500 47 46 32C43 39 39 37.500 32 37.500C25 37.500 21 39 18 32Z') + `<path d="M28 41.500H36V43.500H28Z" fill="${LIPS}"/>`,
    () => f('M30.500 45.500H33.500L32.800 48.500H31.200Z'), // soul patch
    () => f('M18.300 30C18.500 44 25 52.500 32 52.500C39 52.500 45.500 44 45.700 30L43.500 34C42.500 44 38 49.500 32 49.500C26 49.500 21.500 44 20.500 34Z'), // chin strap
    () => f('M24.500 47V40C27 37.500 37 37.500 39.500 40V47C38.300 47.500 37.500 47 37.500 46V41.300C35 40.300 29 40.300 26.500 41.300V46C26.500 47 25.700 47.500 24.500 47Z'), // horseshoe
    () => f('M18.300 30L21 31C21 37 23 41 26.500 43C23 45 20 42 19 38ZM45.700 30L43 31C43 37 41 41 37.500 43C41 45 44 42 45 38Z'), // sideburns
    () => f('M28 46C30 45 34 45 36 46L35 51.500C33 53 31 53 29 51.500Z'), // chin only
    () => f('M18 32C18 48 24 58 32 60C40 58 46 48 46 32C43 39 39 37.500 32 37.500C25 37.500 21 39 18 32Z') + `<path d="M28 41.500H36V43.500H28Z" fill="${LIPS}"/>`, // long
    () => f('M23 41.500C24.500 37 30 36.500 32 38.500C34 36.500 39.500 37 41 41.500C38 42.500 34 42 32 40.500C30 42 26 42.500 23 41.500Z'), // walrus
    () => tache + f('M26 46C29 48 35 48 38 46L36 51C34 52.500 30 52.500 28 51ZM31 45H33V48H31Z'), // anchor
    () => f('M18.500 33C19 46 25 51.500 32 51.500C39 51.500 45 46 45.500 33C42 40 38 38.500 32 38.500C26 38.500 22 40 18.500 33Z', 0.58) + `<path d="M28 42H36V43.800H28Z" fill="${LIPS}"/>` // thick stubble
  ][n]();
};
const HIDES_MOUTH = new Set([3, 4, 10, 13]);
const BROWS = [
  ['M20.500 27.500L29 28M43.500 27.500L35 28', 2.2], ['M20.500 26.500L29 28.700M43.500 26.500L35 28.700', 2.2], ['M20.500 27.500Q25 25 29 27.500M43.500 27.500Q39 25 35 27.500', 2.2],
  ['M20 27.300L29.500 27.800M44 27.300L34.500 27.800', 3.4], ['M21 27Q25 25.500 29 27.300M43 27Q39 25.500 35 27.300', 1.3], ['M20.500 27.500L43.500 27.500', 2.2],
  ['M20.500 28L23 27M25 26.500L29 28M43.500 27.500L35 28', 2.2], ['M20.500 28.500Q23 25 29 27M43.500 28.500Q41 25 35 27', 2.8]
];
const NOSES = [
  'M32 31V37M30 37.500H34', 'M31 31L30 37L34.500 37.500', 'M32 31L33 36.500M29 37.500Q32 39 35 37.500', 'M31.500 30.500L33.500 33L31.500 36.500M29.500 37.800H34.500',
  'M28.500 37.500Q30 36 32 38Q34 36 35.500 37.500M32 32V35', 'M30.500 31V36.500M33.500 31V36.500M29 37.800Q32 39.200 35 37.800', 'M32 32V36M30.500 37Q32 38 33.500 37', 'M32.500 30.500L30 35L30.500 37.800H34.500'
];
const MOUTHS = ['M28 43Q32 44.200 36 43', 'M27.500 43.500H36.500', 'M28 44Q32 42.200 36 44', 'M28 43Q33 45 37 42', 'M29 43.200Q32 44 35 43.200', 'M27 42.500Q32 46 37 42.500'];
const markOf = (n, skin) => {
  const line = mix(skin, '#FFFFFF', 0.42), dark = mix(skin, '#1A0D0A', 0.4), scar = d => `<path d="${d}" stroke="${line}" stroke-width="1.100" stroke-linecap="round"/>`;
  return [
    '', `<g fill="${dark}" opacity=".55">${[[23, 35], [25.5, 36.2], [21.8, 37], [38.5, 36], [41, 35], [42.2, 37], [30.5, 34.5], [33.8, 34.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6"/>`).join('')}</g>`,
    `<circle cx="38.500" cy="40.500" r=".9" fill="${dark}"/>`, scar('M21.500 34L25.500 40'), scar('M39 22.500L41.500 29.500'), `<path d="M32 47.500V50" stroke="${dark}" stroke-width="1.100" stroke-linecap="round"/>`,
    '<path d="M28.500 33.500L35.500 35" stroke="#E9DCC3" stroke-width="2.600" stroke-linecap="round"/>', `<path d="M26 22.500Q32 21.500 38 22.500M27 24.700Q32 24 37 24.700M20.500 33.500L22 34.500M43.500 33.500L42 34.500" stroke="${dark}" stroke-width=".9" stroke-linecap="round" opacity=".7"/>`,
    scar('M35 40.500L36 45.500'), `<path d="M24.500 41Q24 43 25 44.500M39.500 41Q40 43 39 44.500" stroke="${dark}" stroke-width="1" stroke-linecap="round" opacity=".8"/>`
  ][n];
};
const inkOf = (n, skin) => {
  const c = mix(skin, '#10202E', skin === SKIN[11] || skin === SKIN[10] ? 0.75 : 0.68), a = `stroke="${c}" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"`;
  return ['', `<path d="M28 53.500L28.800 55.300L30.700 55.500L29.300 56.800L29.700 58.700L28 57.700L26.300 58.700L26.700 56.800L25.300 55.500L27.200 55.300Z" fill="${c}"/>`,
    `<path d="M25 56Q26.500 53.500 28 56T31 56T34 56T37 56T39.500 55" ${a}/>`, `<path d="M24 60Q28 54 27 51M27 60Q31 56 30 52M40 60Q36 54 37 51M37 60Q33 56 34 52" ${a}/>`,
    `<path d="M20.800 34.500Q19.900 36 20.800 36.500Q21.700 36 20.800 34.500Z" fill="${c}"/>`, `<path d="M22 58Q26 54 32 58Q38 54 42 58L39 59.500Q35 57.500 32 61Q29 57.500 25 59.500Z" fill="${c}"/>`,
    `<path d="M27 53V59M25 55H29" ${a} stroke-width="1.500"/>`, `<path d="M35 53L38 55.500L35 58L38 60M39 52.500V60" ${a}/>`][n];
};

/**
 * @param {object} l look
 * @param {{side?: 'red'|'blue', guard?: boolean, health?: number}} o `guard` puts an amateur's headguard on
 */
export function face(l, { side = 'red', guard = false, health = 100 } = {}) {
  l = { eye: 0, iris: 0, mouth: 0, ear: 0, mark: 0, ink: 0, extra: 0, ...l };
  const skin = SKIN[l.skin], dark = mix(skin, '#1A0D0A', 0.28), hair = HAIR[l.color], own = HAIR[l.color > 9 ? 1 : l.color], kit = side === 'red' ? '#C8322F' : '#2F66CC', kitDark = side === 'red' ? '#8E1F1E' : '#1E4793';
  const hurt = health <= 20 ? 4 : health <= 40 ? 3 : health <= 60 ? 2 : health <= 80 ? 1 : 0;
  const bruise = '#7B2E4E', blood = '#B3151B';
  const [rx, ry, tilt, lid] = [[3.5, 2.2, 0, 0], [3.4, 1.6, 0, 29], [3.7, 2.6, 0, 0], [3.7, 1.8, 9, 0], [3.5, 1.9, -8, 28.6], [3.1, 2, 0, 28]][l.eye];
  const eye = (x, shut) => (shut
    ? `<ellipse cx="${x}" cy="31" rx="5.500" ry="4.200" fill="${mix(skin, bruise, 0.62)}"/><path d="M${x - 4} 31.500Q${x} 33 ${x + 4} 31.500" stroke="#1B0B10" stroke-width="1.400" stroke-linecap="round" fill="none"/>`
    : `<ellipse cx="${x}" cy="31" rx="${rx}" ry="${hurt >= 2 ? Math.min(ry, 1.7) : ry}" fill="#F3EEE8" ${tilt ? `transform="rotate(${x < 32 ? tilt : -tilt} ${x} 31)"` : ''}/><circle cx="${x}" cy="31" r="1.700" fill="${IRIS[l.iris]}"/>${l.iris > 1 ? `<circle cx="${x}" cy="31" r=".8" fill="#16100D"/>` : ''}${lid ? `<path d="M${x - 3.6} 30.200Q${x} ${lid} ${x + 3.6} 30.200" stroke="${dark}" stroke-width="1.300" stroke-linecap="round"/>` : ''}`);
  const [brow, thick] = BROWS[l.brow], nose = NOSES[l.nose], [ex, ey] = [[3, 4.5], [4, 5.4], [2.6, 3.8], [3.5, 4]][l.ear];
  return `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect width="64" height="64" fill="${side === 'red' ? '#241315' : '#121A2B'}"/>${guard ? '' : hairBack(l.hair, hair)}
    <path d="M6 64C8 53 20 50 26 48H38C44 50 56 53 58 64Z" fill="${skin}"/><path d="M26 45H38V51C36 54 28 54 26 51Z" fill="${dark}"/>
    ${inkOf(l.ink === 4 ? 0 : l.ink, skin)}${l.extra === 4 || l.extra === 5 ? `<path d="M23.500 51C25 59 39 59 40.500 51" stroke="${l.extra === 4 ? '#F0C04A' : '#C9CDD6'}" stroke-width="1.500" stroke-dasharray="1.600 .7"/>` : ''}
    <ellipse cx="17.500" cy="31" rx="${ex}" ry="${ey}" fill="${dark}"/><ellipse cx="46.500" cy="31" rx="${ex}" ry="${ey}" fill="${dark}"/>${l.ear === 3 ? `<g fill="${skin}"><circle cx="16.500" cy="29.500" r="1.400"/><circle cx="47.500" cy="30.500" r="1.500"/></g>` : ''}
    ${!guard && (l.extra === 2 || l.extra === 3) ? `<circle cx="16.800" cy="36" r="1.300" fill="#E5B94B"/>${l.extra === 3 ? '<circle cx="47.200" cy="36" r="1.300" fill="#E5B94B"/>' : ''}` : ''}
    <path d="${JAWS[l.jaw]}" fill="${skin}"/>
    ${hurt >= 1 ? `<ellipse cx="41" cy="37" rx="4.500" ry="3" fill="${bruise}" opacity="${0.18 + hurt * 0.09}"/>` : ''}${hurt >= 3 ? `<ellipse cx="22.500" cy="38" rx="4" ry="3" fill="${bruise}" opacity=".42"/>` : ''}
    ${guard ? '' : hairPath(l.hair, hair)}${!guard && l.extra === 1 ? `<path d="M17.700 24.500C21 20 43 20 46.300 24.500L46.300 21C43 16.500 21 16.500 17.700 21Z" fill="${kit}"/>` : ''}${!guard && l.extra === 6 ? `<path d="M17.300 24.500C15 7 49 7 46.700 24.500C43 19.500 21 19.500 17.300 24.500Z" fill="${kit}"/><path d="M46 22L52 26L49.500 27.500L51 31L45.800 25Z" fill="${kitDark}"/>` : ''}
    ${beardPath(l.beard, own)}${markOf(l.mark, skin)}${l.ink === 4 ? inkOf(4, skin) : ''}
    ${hurt === 2 ? `<ellipse cx="39" cy="33" rx="5.500" ry="3.400" fill="${bruise}" opacity=".45"/>` : ''}
    ${eye(25, hurt >= 4)}${eye(39, hurt >= 3)}
    <path d="${brow}" stroke="${mix(own, '#000000', 0.2)}" stroke-width="${thick}" stroke-linecap="round"/><path d="${nose}" stroke="${dark}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>
    ${!HIDES_MOUTH.has(l.beard) ? `<path d="${hurt >= 3 ? 'M28 43.500Q32 41.500 36 43.500' : MOUTHS[l.mouth]}" stroke="${mix(LIPS, skin, 0.15)}" stroke-width="2" stroke-linecap="round"/>` : ''}
    ${hurt >= 2 ? `<path d="M21.500 25.500L26 24" stroke="${blood}" stroke-width="1.600" stroke-linecap="round"/>` : ''}
    ${hurt >= 3 ? `<path d="M22 26C20.500 30 21 34 20.500 38" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/><path d="M33.500 38.500V41.500" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/>` : ''}
    ${hurt >= 4 ? `<path d="M36 44C37 47 36.500 49 37 51" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/>` : ''}
    ${guard ? `<path d="M15 34C12 6 52 6 49 34L48.500 42C46 41 44.500 38 44.500 34L45 25C42 21.500 22 21.500 19 25L19.500 34C19.500 38 18 41 15.500 42Z" fill="${kit}"/><path d="M26 13H38" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/><path d="M19 25C22 21.500 42 21.500 45 25" stroke="${kitDark}" stroke-width="1.600"/>` : ''}
    ${[3, 43].map(x => `<g fill="${skin}" stroke="${dark}" stroke-width=".9">${[0, 4.400, 8.800, 13.200].map((d, i) => `<rect x="${x + d}" y="${i % 3 ? 48.500 : 49.500}" width="4.600" height="9" rx="2.200"/>`).join('')}</g><path d="M${x - 0.8} 56Q${x - 0.8} 53.500 ${x + 2} 53.300H${x + 16}Q${x + 18.800} 53.500 ${x + 18.800} 56L${x + 18} 66H${x}Z" fill="${kit}" stroke="${kitDark}" stroke-width="1.200"/><path d="M${x + 4.500} 53.800V57M${x + 9} 53.800V57M${x + 13.500} 53.800V57" stroke="${kitDark}" stroke-width=".9"/>`).join('')}<path d="M5 62.500H19M45 62.500H59" stroke="#fff" stroke-width="1.600" opacity=".7"/></svg>`;
}
