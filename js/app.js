// The save slot and settings. Everything is written after every step, so closing
// the app in the middle of a hand brings you back to the same hand.
// The division's past is big and changes once a week at most, so it has a slot of its own.
import { addGreats, biography, isGreat } from './career/greats.js';
import { THEMES } from './data/themes.js';
import { cleanPrefs } from './prefs.js';

const SAVE = 'mma-poker', PAST = 'mma-poker:past', PREFS = 'mma-poker:prefs', GREATS = 'mma-poker:greats';

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
let warned = false;
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {
    if (!warned) app.onSaveFail();
    warned = true;
  }
}

let written = '';
const stamp = c => `${c.id} ${c.week} ${c.world.past.fights.length} ${c.world.past.people.length} ${c.world.past.reigns.length}`;

function load() {
  const c = read(SAVE);
  if (!c) return null;
  const past = read(PAST);
  if (past?.id === c.id) { c.world.past = past.past; written = stamp(c); }
  return c;
}

const kept = read(GREATS);

export const app = {
  /** Biographies of the fighters you have retired. They stay when a career is deleted or replaced. */
  greats: Array.isArray(kept) ? kept.filter(isGreat) : [],
  career: load(),
  cfg: cleanPrefs(read(PREFS)),
  onSaveFail: () => {},
  keep(more) {
    const next = addGreats(app.greats, more);
    if (next.length === app.greats.length) return;
    app.greats = next;
    write(GREATS, next);
  },
  save() {
    const c = app.career;
    if (c?.retired) app.keep([biography(c)]);
    if (c) c.rev = (c.rev || 0) + 1; // so an old save is never mistaken for a newer one
    if (c && stamp(c) !== written) { write(PAST, { id: c.id, past: c.world.past }); written = stamp(c); }
    write(SAVE, c && { ...c, world: { ...c.world, past: undefined } });
  },
  /** Put another career in this one's place. If it doesn't fit, everything stays as it was. */
  replace(next) {
    const before = [SAVE, PAST].map(k => [k, localStorage.getItem(k)]);
    try {
      localStorage.setItem(PAST, JSON.stringify({ id: next.id, past: next.world.past }));
      localStorage.setItem(SAVE, JSON.stringify({ ...next, world: { ...next.world, past: undefined } }));
    } catch {
      for (const [k, v] of before) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      return false;
    }
    app.career = next;
    written = stamp(next);
    return true;
  },
  set(patch) { Object.assign(app.cfg, patch); write(PREFS, app.cfg); app.applyPrefs(); },
  erase() { app.career = null; written = ''; localStorage.removeItem(SAVE); localStorage.removeItem(PAST); },
  /** Multiplier on every pause. */
  pace: () => 1.1 / app.cfg.speed,
  applyPrefs() {
    const root = document.documentElement, { theme, deckStyle, icon } = app.cfg;
    Object.assign(root.dataset, { theme, tone: THEMES.find(t => t.id === theme).light ? 'light' : 'dark', deck: deckStyle });
    root.style.setProperty('--anim-scale', Math.min(1.5, app.pace())); // slow means longer pauses, not crawling cards
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    // A phone looks at these when the game is added to the home screen, so they always name the icon you chose.
    const links = { icon: `icons/${icon}.svg`, 'apple-touch-icon': `icons/${icon}-180.png`, manifest: icon === 'octagon' ? 'manifest.webmanifest' : `icons/${icon}.webmanifest` };
    for (const [rel, href] of Object.entries(links)) {
      const link = document.querySelector(`link[rel="${rel}"]`);
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    }
  }
};
