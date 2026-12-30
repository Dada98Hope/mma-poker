// The books: careers added up from every bout and reign the division remembers,
// the GOAT ladder and its formula, the record book and the yearbooks.
import { yearOf } from './career.js';
import { FIRST_YEAR, LADDER, ME, YEAR, idOf, isEarly, unpack } from './world.js';

const start = year => (year - FIRST_YEAR) * YEAR;
export const firstYear = c => yearOf(c.world.past.from);

/** Every professional who fought in these organizations, still here or long gone. */
export const everyone = c => [...c.world.past.people.map(p => ({ ...p, past: true, pro: true })), ...c.world.list.filter(f => f.pro), ...(c.pro ? [c.me] : [])];
export const personOf = (c, id) => (id === ME ? c.me : c.world.list.find(f => f.id === id) || everyone(c).find(f => f.id === id));

/** The highest place he ever had, in the best organization he had one: [org, place]. */
export function bestOf(f) {
  const org = [...LADDER].reverse().find(k => f.best?.[k] !== undefined);
  return org ? [org, f.best[org]] : null;
}

let cache = { key: '' };
/** Every career in numbers, by fighter id. */
export function ledger(c) {
  const { past } = c.world, key = `${c.id} ${c.week} ${past.fights.length} ${past.reigns.length} ${past.people.length} ${c.pro}`;
  if (cache.key === key) return cache.map;
  const map = new Map(), crowned = {}, none = () => ({ won: 0, def: 0, n: 0, w: 0 });
  for (const f of everyone(c)) {
    const [w, l, d, ko, sub] = f.base || [0, 0, 0, 0, 0]; // fights in other countries' leagues are only a total
    map.set(f.id, { f, id: f.id, w, l, d, ko, sub, n: w + l + d, here: 0, stopped: 0, rounds: 0, run: 0, streak: 0, start: 0, clean: true, titleW: 0, titleL: 0, champs: 0, champWeeks: 0, longest: 0, longestDef: 0, first: null, last: null, best: bestOf(f), nat: none(), wfa: none(), ufc: none(), champAt: null });
  }
  for (const r of past.reigns) {
    const s = map.get(r.id);
    if (!s) continue;
    s[r.t].won++;
    s[r.t].def += r.def;
    if (r.t !== 'ufc') continue;
    const weeks = (r.to ?? c.week) - r.from;
    s.champWeeks += weeks;
    s.longest = Math.max(s.longest, weeks);
    s.longestDef = Math.max(s.longestDef, r.def);
    s.champAt ??= crowned[r.id] = r.from;
  }
  const { fights } = past;
  for (let i = 0; i < fights.length; i += 4) {
    const week = fights[i], a = map.get(idOf(fights[i + 1])), b = map.get(idOf(fights[i + 2])), x = unpack(fights[i + 3]);
    for (const s of [a, b]) if (s) { s.n++; s.here++; s[x.org].n++; s.rounds += x.round; s.first ??= week; s.last = week; }
    if (x.method === 'Draw') {
      for (const s of [a, b]) if (s) { s.d++; s.run = 0; }
      continue;
    }
    if (a) {
      a.w++;
      a[x.org].w++;
      if (x.method === 'Submission') a.sub++; else if (isEarly(x.method)) a.ko++;
      a.streak = Math.max(a.streak, ++a.run);
      if (a.clean) a.start++;
      if (x.title) a.titleW++;
      if (b && crowned[b.id] <= week) a.champs++;
    }
    if (b) { b.l++; b.run = 0; b.clean = false; if (isEarly(x.method)) b.stopped++; if (x.title) b.titleL++; }
  }
  for (const [id, s] of map) if (!s.here) map.delete(id);
  cache = { key, map };
  return map;
}

/* ------------------------------------------------------------------- the GOAT */

/** What a career is worth: how many of each thing, times what one is worth. */
export const FORMULA = [
  { name: 'Fights', each: 0.5, of: s => s.n },
  { name: 'Wins', each: 2, of: s => s.w },
  { name: 'Finishes', each: 1, of: s => s.ko + s.sub },
  { name: 'Losses', each: -3, of: s => s.l },
  { name: 'Wins in the UFC', each: 3, of: s => s.ufc.w },
  { name: 'Longest winning streak', each: 1, of: s => s.streak },
  { name: 'UFC champions beaten', each: 8, of: s => s.champs },
  { name: 'National titles', each: 6, of: s => s.nat.won },
  { name: 'National defences', each: 2, of: s => s.nat.def },
  { name: 'WFA titles', each: 15, of: s => s.wfa.won },
  { name: 'WFA defences', each: 5, of: s => s.wfa.def },
  { name: 'UFC champion', each: 60, of: s => Math.min(1, s.ufc.won) },
  { name: 'UFC champion again', each: 25, of: s => Math.max(0, s.ufc.won - 1) },
  { name: 'UFC defences', each: 20, of: s => s.ufc.def },
  { name: 'Full years as UFC champion', each: 10, of: s => Math.floor(s.champWeeks / YEAR) },
  { name: 'Belts in all three organizations', each: 25, of: s => (LADDER.every(k => s[k].won) ? 1 : 0) }
];
export const goatPoints = s => Math.max(0, Math.round(FORMULA.reduce((sum, x) => sum + x.of(s) * x.each, 0)));
export const goatRows = s => FORMULA.map(x => ({ name: x.name, n: x.of(s), each: x.each, pts: x.of(s) * x.each })).filter(x => x.n);

/** The greatest first. Everyone's place is his place among all of them. */
export function goats(c) {
  const map = ledger(c);
  if (map.goats) return map.goats;
  const list = [...map.values()].map(s => ({ ...s, pts: goatPoints(s) })).sort((a, b) => b.pts - a.pts || b.w - a.w);
  list.forEach((s, i) => { s.place = i + 1; });
  return (map.goats = list);
}
export const statsOf = (c, id) => goats(c).find(s => s.id === id);

/* ------------------------------------------------------------------ the books */

const bout = (fights, i) => ({ week: fights[i], a: idOf(fights[i + 1]), b: idOf(fights[i + 2]), ...unpack(fights[i + 3]) });

/** One man's bouts, latest first, seen from his corner. */
export function boutsOf(c, id) {
  const { fights } = c.world.past, seq = id === ME ? 0 : Number(id.slice(1)), out = [];
  for (let i = fights.length - 4; i >= 0; i -= 4) if (fights[i + 1] === seq || fights[i + 2] === seq) {
    const x = bout(fights, i), first = x.a === id;
    out.push({ ...x, foe: first ? x.b : x.a, result: x.method === 'Draw' ? 'D' : first ? 'W' : 'L', defence: !!(x.held & (first ? 1 : 2)) });
  }
  return out;
}

/** Every reign with a belt, latest first. */
export const lineage = (c, title) => c.world.past.reigns.filter(r => r.t === title).reverse();

const top = (list, value, n = 5) => list.map(s => ({ s, v: value(s) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n);
const ageAt = (s, week) => (week - s.f.born) / YEAR;

/** The record book: [name, [{ s, v }], how to write v]. */
export function recordBook(c) {
  const all = goats(c), champs = all.filter(s => s.champAt !== null), years = v => v.toFixed(1), early = s => s.ko + s.sub;
  const least = (list, value) => list.map(s => ({ s, v: value(s) })).sort((a, b) => a.v - b.v).slice(0, 5);
  return [
    ['Most UFC title defences', top(all, s => s.ufc.def)],
    ['Most defences in one UFC reign', top(all, s => s.longestDef)],
    ['Most times UFC champion', top(all, s => s.ufc.won)],
    ['Longest UFC reign', top(all, s => s.longest), v => `${years(v / YEAR)} yrs`],
    ['Longest as UFC champion, all reigns', top(all, s => s.champWeeks), v => `${years(v / YEAR)} yrs`],
    ['Youngest UFC champion', least(champs, s => ageAt(s, s.champAt)), v => `age ${Math.floor(v)}`],
    ['Oldest first-time UFC champion', top(champs, s => ageAt(s, s.champAt)), v => `age ${Math.floor(v)}`],
    ['Most wins in the UFC', top(all, s => s.ufc.w)],
    ['Most fights in the UFC', top(all, s => s.ufc.n)],
    ['Most WFA title defences', top(all, s => s.wfa.def)],
    ['Most national title defences', top(all, s => s.nat.def)],
    ['Most wins', top(all, s => s.w)],
    ['Most finishes', top(all, early)],
    ['Most knockouts', top(all, s => s.ko)],
    ['Most submissions', top(all, s => s.sub)],
    ['Best finishing rate, 15 wins or more', top(all.filter(s => s.w >= 15), s => early(s) / s.w), v => `${Math.round(v * 100)}%`],
    ['Best winning rate, 15 fights or more', top(all.filter(s => s.n >= 15), s => s.w / s.n), v => `${Math.round(v * 100)}%`],
    ['Longest winning streak', top(all, s => s.streak)],
    ['Best unbeaten start, wins', top(all, s => (s.f.base ? 0 : s.start))],
    ['Most UFC champions beaten', top(all, s => s.champs)],
    ['Most title fights won', top(all, s => s.titleW)],
    ['Most rounds fought', top(all, s => s.rounds)],
    ['Longest career', top(all, s => (s.last - s.first) / YEAR), v => `${years(v)} yrs`]
  ].filter(([, list]) => list.length);
}

/** One year: champions at the end of it, fighter of the year, title fights, comings and goings. */
export function yearbook(c, year) {
  const from = start(year), to = Math.min(from + YEAR, c.week + 1), { fights, reigns } = c.world.past, map = ledger(c);
  const score = {}, titles = [];
  let n = 0, early = 0, best = null;
  for (let i = 0; i < fights.length; i += 4) {
    if (fights[i] < from) continue;
    if (fights[i] >= to) break;
    const x = bout(fights, i);
    n++;
    if (isEarly(x.method)) early++;
    if (x.title) titles.push(x);
    if (x.method === 'Draw') continue;
    const worth = { nat: 1, wfa: 2, ufc: 5 }[x.org] + (isEarly(x.method) ? 1 : 0) + ({ nat: 1, wfa: 3, ufc: 10 }[x.title] || 0) + (x.eliminator ? 1 : 0);
    const a = (score[x.a] ||= { id: x.a, v: 0, w: 0, l: 0, early: 0 }), b = (score[x.b] ||= { id: x.b, v: 0, w: 0, l: 0, early: 0 });
    a.v += worth; a.w++; if (isEarly(x.method)) a.early++; b.v -= 4; b.l++;
  }
  for (const s of Object.values(score)) if (!best || s.v > best.v) best = s;
  const champs = [...LADDER].reverse().map(t => ({ t, id: reigns.findLast(r => r.t === t && r.from < to && (r.to === null || r.to >= to))?.id })).filter(x => x.id);
  return {
    year, n, early, titles: titles.reverse(), best, champs,
    left: [...map.values()].filter(s => s.f.past && s.f.end >= from && s.f.end < to && (s.ufc.won || s.wfa.won || s.nat.won)).map(s => s.id)
  };
}

/** Countries by UFC champions, then titles, then wins. */
export function countryTable(c) {
  const by = {};
  for (const s of ledger(c).values()) {
    const x = (by[s.f.country] ||= { country: s.f.country, men: 0, w: 0, champs: 0, titles: 0, def: 0 });
    x.men++; x.w += s.ufc.w; x.titles += s.ufc.won; x.def += s.ufc.def;
    if (s.ufc.won) x.champs++;
  }
  return Object.values(by).sort((a, b) => b.champs - a.champs || b.titles - a.titles || b.w - a.w || b.men - a.men);
}
