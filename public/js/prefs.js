// Your settings: what they are out of the box, and which values are allowed.
import { BACKS, FACES, TINTS } from './data/decks.js';
import { ICONS } from './data/icons.js';
import { THEMES } from './data/themes.js';

export const SPEEDS = [0.3, 0.5, 0.7, 1, 1.5, 2.5];
export const DECKS = [['2color', '2 colours'], ['mono', 'Mono'], ['4color', '4 colours']];
export const DEFAULTS = {
  theme: 'noir', icon: 'octagon', deckStyle: '2color', cardFace: 'classic', cardBack: 'theme', backTint: 'own', speed: 1,
  sound: true, ambience: true, chat: true, autoDeal: true, shotClock: false, handBar: true
};

const ids = list => list.map(x => x.id);
const CHOICES = { theme: ids(THEMES), icon: ids(ICONS), deckStyle: DECKS.map(d => d[0]), cardFace: ids(FACES), cardBack: ids(BACKS), backTint: ids(TINTS), speed: SPEEDS };

/** Whatever was stored, as settings the game can use. Anything unknown goes back to its default. */
export function cleanPrefs(raw) {
  const was = raw && typeof raw === 'object' ? { ...raw } : {};
  was.deckStyle ??= was.deck; // its name before there were themes
  return Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, (CHOICES[k] ? CHOICES[k].includes(was[k]) : typeof was[k] === 'boolean') ? was[k] : v]));
}
