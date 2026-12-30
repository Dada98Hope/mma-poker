// The other people in your division: which organization they fight for, who meets whom
// and why, who holds the belts, and who comes and goes. Plain data; the player is ME.
// A world is lived through from the founding of the UFC in 1993 and remembers every
// professional bout and reign in `past`.
import { NATIONS } from '../data/nations.js';
import { PERSONALITIES, TEMPERS } from '../data/styles.js';
import { NICKNAMES, divisionOf } from '../data/divisions.js';
import { ARTS, HOME_ART, artOf } from '../data/arts.js';
import { leagueOf } from '../data/leagues.js';
import { hash, iqOf, traitOf, weighted } from '../engine/people.js';

export const ME = 'me';
export const YEAR = 52;
export const FIRST_YEAR = 2027;
export const AMATEURS = 44;
const weekIn = year => (year - FIRST_YEAR) * YEAR;

/**
 * The organizations, from the first step to the top. `size` is how many fighters the division has; it may
 * run `spare` over when good men arrive. `level` is what those signed from elsewhere are worth in points.
 */
export const ORGS = {
  nat: { name: 'National', size: 24, spare: 2, level: [1000, 1260], from: weekIn(2004), pay: 900 },
  wfa: { name: 'WFA', size: 28, spare: 3, level: [1340, 1540], from: weekIn(1999), pay: 7000 },
  ufc: { name: 'UFC', size: 36, spare: 3, level: [1540, 1740], from: weekIn(1993), pay: 26000 }
};
export const LADDER = ['nat', 'wfa', 'ufc'];
export const TITLES = Object.fromEntries(LADDER.map(k => [k, ORGS[k].name]));
/** How much of a national league comes from its own country. */
export const HOME_SHARE = 0.7;
export const orgName = (w, org) => (org === 'nat' ? leagueOf(w.country).name : ORGS[org].name);
export const orgShort = (w, org) => (org === 'nat' ? leagueOf(w.country).short : ORGS[org].name);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];
const bell = r => r() + r() + r() - 1.5; // roughly −1.5 to 1.5, mostly near 0

export const ageOf = (f, week) => Math.floor((week - f.born) / YEAR);
export const fullName = f => `${f.first} ${f.last}`;
export const recordText = f => `${f.w}–${f.l}${f.d ? `–${f.d}` : ''}`;
/** Wins inside the distance. */
export const finishes = f => (f.ko || 0) + (f.sub || 0);
/** The record with the wins that came early. */
/** Knockouts, stoppages and submissions together: “19 finishes”. */
export const finishText = f => `${finishes(f)} ${finishes(f) === 1 ? 'finish' : 'finishes'}`;
export const fullRecord = f => `${recordText(f)}, ${finishText(f)}`;
export const traitFor = f => traitOf(f.style, f.temper, f.id);
export const kindOf = f => artOf(f.art)?.kind || 'strike';

/**
 * How much of what is in him has come out by now. Some are finished men at 22 and
 * others bloom at 30; some fade at 32 and others hold on to 37.
 */
const growth = (f, years) => {
  const slow = hash(`bloom:${f.id}`), last = 32 + hash(`fade:${f.id}`) * 5;
  return clamp((years - 17.5) / (3.5 + slow * 8), 0.1, 1) * (years > last ? 1 - (years - last) * 0.05 : 1);
};
/** The points his talent deserves at this age. */
const worth = (f, years) => 990 + f.gift * growth(f, years);

/* ----------------------------------------------------------------- the past */

/** Fighters are numbered as they arrive; you are 0. */
export const seqOf = id => (id === ME ? 0 : Number(id.slice(1)));
export const idOf = seq => (seq ? `f${seq}` : ME);
export const METHODS = ['Decision', 'KO', 'TKO', 'Submission', 'Draw'];
export const isEarly = method => method === 'KO' || method === 'TKO' || method === 'Submission';

/**
 * Four numbers a bout: week, winner, loser, and the rest packed into one.
 * `held` is 1 if the winner (or first man, in a draw) came in as champion, 2 if the other did.
 */
export function logFight(w, { week, a, b, method, round, rounds, org, title = false, eliminator = false, held = 0 }) {
  w.past.fights.push(week, seqOf(a), seqOf(b), METHODS.indexOf(method) | LADDER.indexOf(org) << 3 | (title ? 32 : 0) | (eliminator ? 64 : 0) | round << 7 | rounds << 10 | held << 13);
}
/** `title` is the belt at stake, if any. */
export function unpack(code) {
  const org = LADDER[code >> 3 & 3];
  return { method: METHODS[code & 7], org, title: code & 32 ? org : null, eliminator: !!(code & 64), round: code >> 7 & 7, rounds: code >> 10 & 7, held: code >> 13 & 3 };
}

export const openReign = (w, org) => w.past.reigns.findLast(r => r.t === org && r.to === null);
export function vacate(w, org, week) {
  const reign = openReign(w, org), o = w.orgs[org];
  if (reign) reign.to = week;
  o.champ = null;
  o.since = week;
}
export function crown(w, org, id, week) {
  vacate(w, org, week);
  const o = w.orgs[org];
  o.rank = o.rank.filter(x => x !== id);
  o.champ = id;
  o.next = null;
  w.past.reigns.push({ t: org, id, from: week, to: null, def: 0 });
}

/* -------------------------------------------------------------- the rankings */

export const byId = (w, id) => w.list.find(f => f.id === id);
const find = (w, id, me) => (id === ME ? me : byId(w, id));
/** Everyone in an organization: the champion first, then from number 1 down. */
export function ladder(w, org, me = null) {
  const o = w.orgs[org];
  return o ? [...(o.champ ? [o.champ] : []), ...o.rank].map(id => find(w, id, me)).filter(Boolean) : [];
}
/** 0 for the champion, 1 for the first in line, null for somebody who isn't there. */
export function placeOf(w, org, id) {
  const o = w.orgs[org];
  if (!o) return null;
  if (o.champ === id) return 0;
  const at = o.rank.indexOf(id);
  return at < 0 ? null : at + 1;
}
export const placeWord = n => (n === null ? '–' : n ? `#${n}` : 'C');
const sizeOf = (w, org) => w.orgs[org].rank.length + (w.orgs[org].champ ? 1 : 0);

/** The fight one side needs, seen from the rankings. `a` and `b` are places, `me` the one who asks. */
export const fightKind = (mine, his) => (his < mine - 1 ? 'up' : his > mine + 1 ? 'defend' : 'even');

/**
 * What a result does to the rankings. Beat a man above you and you take his place; beat one below and
 * you have defended yours, and creep up. Losing always costs something. Champions change only in title fights.
 */
function rerank(o, { a, b, winner, title, eliminator, early, slump = 0 }) {
  const { rank } = o;
  if (!winner) return;
  const loser = winner === a ? b : a, move = (id, to) => { rank.splice(rank.indexOf(id), 1); rank.splice(clamp(to, 0, rank.length), 0, id); };
  if (title) { // the belt itself has been handed over already
    if (rank.includes(loser)) move(loser, rank.indexOf(loser) + 2);
    else rank.splice(0, 0, loser); // the old champion is next in line, or close
    return;
  }
  const w = rank.indexOf(winner), l = rank.indexOf(loser);
  if (w > l) {
    move(winner, l);
    move(loser, l + 2 + slump + (early ? 1 : 0));
  } else {
    if (l - w <= 6 && w > 0) move(winner, w - 1);
    move(loser, rank.indexOf(loser) + 1 + slump + (early ? 1 : 0));
  }
  if (eliminator) { move(winner, 0); o.next = winner; }
}

/**
 * Book one professional bout for both men, wherever it was fought: records, form, rankings, belt and log.
 * @returns {{won: boolean, lost: string|null}} whether the belt changed hands, and who lost it
 */
export function bookResult(w, a, b, { org, winner = null, method, round, rounds, week, title = false, eliminator = false }) {
  const o = w.orgs[org], early = isEarly(method), places = [a, b].map(f => placeOf(w, org, f.id)), champ = title ? o.champ : null, out = { won: false, lost: null };
  for (const f of [a, b]) {
    const r = !winner ? 'D' : f.id === winner ? 'W' : 'L';
    if (r === 'W') { f.w++; if (method === 'Submission') f.sub++; else if (early) f.ko++; } else if (r === 'L') f.l++; else f.d++;
    f.form = ((f.form || '') + r).slice(-5);
    f.run = r === 'W' ? Math.max(f.run, 0) + 1 : r === 'L' ? Math.min(f.run, 0) - 1 : 0;
    f.n++;
    f.foes = [(f === a ? b : a).id, ...f.foes].slice(0, 3);
  }
  const [first, second] = winner === b.id ? [b, a] : [a, b];
  logFight(w, { week, a: first.id, b: second.id, method, round, rounds, org, title, eliminator, held: !champ ? 0 : champ === first.id ? 1 : 2 });
  if (title && winner && champ !== winner) {
    crown(w, org, winner, week);
    Object.assign(out, { won: true, lost: champ });
  } else if (title) {
    const reign = openReign(w, org);
    if (reign) reign.def++;
  }
  if (title || (winner && second.id === o.next)) o.next = null; // whoever was promised a shot has had his chance, or thrown it away
  rerank(o, { a: a.id, b: b.id, winner, title, eliminator, early, slump: winner ? Math.max(0, -second.run - 1) * 2 : 0 }); // a second defeat in a row costs more, a third more still
  w.recent[org] = [{ week, a: first.id, b: second.id, names: [fullName(first), fullName(second)], at: first === a ? places : [places[1], places[0]], method, round, rounds, title, eliminator, vacant: title && !champ, won: out.won }, ...w.recent[org]].slice(0, 14);
  for (const f of [a, b]) mark(w, org, f);
  return out;
}

/** Remember the highest place a man ever had, organization by organization. */
export function mark(w, org, f) {
  const at = placeOf(w, org, f.id);
  if (at === null || !f.n) return;
  f.best = { ...f.best, [org]: Math.min(at, f.best?.[org] ?? 99) };
}

/* ------------------------------------------------------------ coming and going */

/** Names already in the books, so two men rarely share one. Rebuilt when a career is loaded. */
const names = new WeakMap();
function namesOf(w) {
  if (!names.has(w)) names.set(w, new Set([...w.past.people, ...w.list].map(fullName)));
  return names.get(w);
}

/** Someone new. `country` forces where he is from, `level` how good he is by now, in points. */
export function makeFighter(w, { pro, week, country: from, age, level = null, random }) {
  const country = from || weighted(Object.entries(NATIONS).map(([k, n]) => [k, n.share]), random());
  const nation = NATIONS[country], id = `f${++w.seq}`, taken = namesOf(w);
  let first, last, tries = 0;
  do { first = pick(nation.first, random); last = pick(nation.last, random); } while (taken.has(`${first} ${last}`) && ++tries < 30);
  taken.add(`${first} ${last}`);
  const nicks = new Set(w.list.map(f => f.nick)), free = NICKNAMES.filter(n => !nicks.has(n));
  const years = age ?? 16 + Math.floor(random() * 4), temper = pick(TEMPERS, random).id;
  const art = random() < 0.3 && HOME_ART[country] ? HOME_ART[country] : weighted(ARTS.map(a => [a.id, a.share]), random());
  // Good fighters are good poker players: talent goes with how well their style reads people.
  let style, gift, skill, off = Infinity;
  for (let i = 0; i < (level ? 40 : 1) && off > 0; i++) {
    const s = pick(PERSONALITIES, random).id, q = iqOf(s, id), g = Math.round((q * 0.75 + 0.3 + bell(random) * 0.22) * 1000);
    const at = worth({ id, gift: g }, years), miss = level ? Math.max(level[0] - at, at - level[1], 0) : 0;
    if (miss < off) { off = miss; style = s; gift = g; skill = q; }
  }
  const f = { id, first, last, nick: random() < 0.8 ? pick(free, random) : '', country, city: pick(nation.cities, random), style, temper, art, pro, org: 'am', born: week - years * YEAR - Math.floor(random() * YEAR), w: 0, l: 0, d: 0, ko: 0, sub: 0, gift, form: '', run: 0, n: 0, foes: [], best: {} };
  f.pts = Math.max(pro ? 960 : 930, Math.round(pro ? worth(f, years) : 1000 + (skill - 0.25) * 260 + bell(random) * 70));
  if (pro ? level && level[0] >= 1300 : true) {
    // What he did before he came here: junior tournaments, or fights in other countries' leagues.
    const bouts = Math.round(pro ? 6 + Math.max(0, years - 21) * 1.3 + random() * 5 : 4 + random() * 16);
    f.w = Math.round(bouts * clamp(pro ? 0.76 + random() * 0.2 : 0.5 + (f.pts - 1060) / 500, 0.25, 0.97));
    f.l = bouts - f.w;
    const early = Math.round(f.w * clamp((pro ? 0.6 : 0.3) + bell(random) * 0.18, 0, 0.95));
    f.sub = Math.round(early * clamp((artOf(art).kind === 'grapple' ? 0.62 : 0.2) + bell(random) * 0.12, 0, 1));
    f.ko = early - f.sub;
    if (pro) f.base = [f.w, f.l, f.d, f.ko, f.sub];
  }
  return f;
}

/** Into an organization, at the bottom unless a place is given. */
export function join(w, org, f, { at = Infinity, week }) {
  Object.assign(f, { org, since: week, run: 0, n: 0, pro: true });
  const { rank } = w.orgs[org];
  rank.splice(clamp(at, 0, rank.length), 0, f.id);
}
/** Out of his organization. A champion leaves the belt behind. */
export function part(w, f, week) {
  const o = w.orgs[f.org];
  if (!o) return;
  if (o.champ === f.id) vacate(w, f.org, week);
  if (o.next === f.id) o.next = null;
  o.rank = o.rank.filter(id => id !== f.id);
}
/** Out of the game, or off to somewhere nobody here follows. If he ever fought here for money he enters the books. */
function leave(w, f, week, why) {
  part(w, f, week);
  w.list.splice(w.list.indexOf(f), 1);
  if (f.pro) w.past.people.push({ id: f.id, first: f.first, last: f.last, nick: f.nick, country: f.country, city: f.city, style: f.style, temper: f.temper, art: f.art, born: f.born, best: f.best, end: week, am: f.am, base: f.base, org: f.org, why });
}

export function news(w, week, text, org = null) {
  w.news.unshift({ week, text, org });
  w.news.length = Math.min(w.news.length, 30);
}
/** Arrivals and departures, for the rankings page. */
function moves(w, org, week, f, how) {
  w.moves[org] = [{ week, id: f.id, name: fullName(f), country: f.country, how }, ...w.moves[org]].slice(0, 12);
}

/** Cut: from the UFC back to the WFA, from there home to the national league, or out of sight. */
function release(w, f, { week }) {
  const from = f.org, to = LADDER[LADDER.indexOf(from) - 1], o = w.orgs[to];
  const open = o && sizeOf(w, to) < ORGS[to].size + ORGS[to].spare && ageOf(f, week) < 36 && (to !== 'nat' || f.country === w.country);
  moves(w, from, week, f, open ? `cut, back to the ${orgShort(w, to)}` : 'cut');
  if (f.best[from] <= 5) news(w, week, `The ${orgShort(w, from)} releases ${fullName(f)}.`, from);
  if (!open) return leave(w, f, week, 'cut');
  part(w, f, week);
  join(w, to, f, { at: Math.floor(sizeOf(w, to) * 0.4), week });
  moves(w, to, week, f, `from the ${orgShort(w, from)}`);
}

/** Up a step. Newcomers start near the bottom, whoever they were before. */
function promote(w, f, { week, random }) {
  const from = f.org, to = LADDER[LADDER.indexOf(from) + 1], champ = w.orgs[from].champ === f.id;
  part(w, f, week);
  join(w, to, f, { at: sizeOf(w, to) - (champ ? 4 : 1) - Math.floor(random() * 3), week });
  moves(w, from, week, f, `signed by the ${orgShort(w, to)}`);
  moves(w, to, week, f, champ ? `${orgShort(w, from)} champion` : `from the ${orgShort(w, from)}`);
  if (champ) news(w, week, `${orgShort(w, from)} champion ${fullName(f)} signs with the ${orgShort(w, to)}.`, to);
}

/** Who has earned a call from the next organization: champions who have defended, then contenders on a run. */
function prospects(w, org, week) {
  const o = w.orgs[org];
  if (!o) return [];
  const champ = o.champ !== ME && byId(w, o.champ), top = o.rank.slice(0, 7).map(id => byId(w, id)).filter(Boolean);
  const young = f => ageOf(f, week) < 35;
  return [...(champ && openReign(w, org)?.def >= 1 && young(champ) ? [champ] : []), ...top.filter(f => f.run >= 3 && f.n >= 4 && young(f)), ...top.filter(f => f.run >= 1 && f.n >= 3 && young(f))].filter((f, i, a) => a.indexOf(f) === i);
}

/** Fill up a division that has room. */
function refill(w, org, { week, busy, random }) {
  const { size, level } = ORGS[org];
  while (sizeOf(w, org) < size) {
    if (org === 'nat') {
      const roster = ladder(w, org), home = roster.filter(f => f.country === w.country).length + (w.orgs.nat.rank.includes(ME) || w.orgs.nat.champ === ME ? 1 : 0);
      const local = home < Math.round((sizeOf(w, org) + 1) * HOME_SHARE);
      const boys = w.list.filter(f => f.org === 'am' && !busy.includes(f.id) && ageOf(f, week) >= 18 && (f.country === w.country) === local).sort((x, y) => y.pts - x.pts);
      if (boys.length && random() < 0.75) {
        const f = boys[Math.floor(random() ** 2 * boys.length)];
        const pts = Math.round(1000 + Math.max(0, f.pts - 1000) * 0.6);
        Object.assign(f, { pts, am: fullRecord(f), w: 0, l: 0, d: 0, ko: 0, sub: 0, form: '', foes: [], best: {} });
        join(w, org, f, { week });
        moves(w, org, week, f, 'turns professional');
      } else {
        const foreign = Object.entries(NATIONS).filter(([k]) => k !== w.country).map(([k, n]) => [k, n.share * (n.region === NATIONS[w.country].region ? 5 : 1)]);
        const f = makeFighter(w, { pro: true, week, random, age: 19 + Math.floor(random() * 7), country: local ? w.country : weighted(foreign, random()), level });
        w.list.push(f);
        join(w, org, f, { week, at: sizeOf(w, org) - Math.floor(random() * 5) });
        moves(w, org, week, f, 'new signing');
      }
      continue;
    }
    // Half of them come up from the organization below, the rest from the leagues of other countries.
    const below = prospects(w, LADDER[LADDER.indexOf(org) - 1], week).filter(f => !busy.includes(f.id));
    if (below.length && random() < (org === 'ufc' ? 0.6 : 0.33)) { promote(w, below[0], { week, random }); continue; }
    const f = makeFighter(w, { pro: true, week, random, age: 23 + Math.floor(random() * 8), level });
    w.list.push(f);
    join(w, org, f, { week, at: sizeOf(w, org) - Math.floor(random() * 6) });
    moves(w, org, week, f, 'new signing');
  }
}

/** An organization opens its doors with a full division, the best of it on top. */
function found(w, org, { week, random }) {
  w.orgs[org] = { rank: [], champ: null, next: null, since: week };
  refill(w, org, { week, busy: [], random });
  w.orgs[org].rank.sort((a, b) => byId(w, b).pts - byId(w, a).pts);
  w.moves[org] = [];
}

/** A new world, lived through week by week from the first UFC to today. */
export function createWorld({ country, division = 'welter', random = Math.random }) {
  const from = ORGS.ufc.from, { power } = divisionOf(division);
  const w = { seq: 0, country, list: [], orgs: {}, news: [], recent: { nat: [], wfa: [], ufc: [] }, moves: { nat: [], wfa: [], ufc: [] }, early: { light: 0.44, middle: 0.58, heavy: 0.68 }[power], tap: { light: 0.44, middle: 0.36, heavy: 0.33 }[power], past: { from, people: [], fights: [], reigns: [] } };
  addAmateurs(w, { week: from, random });
  for (let week = from; week <= 0; week++) worldWeek(w, { week, random });
  return w;
}

function addAmateurs(w, { week, random }) {
  const boys = w.list.filter(f => f.org === 'am');
  let home = boys.filter(f => f.country === w.country).length;
  for (let n = boys.length; n < AMATEURS; n++) {
    const local = home < AMATEURS * HOME_SHARE;
    if (local) home++;
    w.list.push(makeFighter(w, { pro: false, week, random, age: 16 + Math.floor(random() * 2), country: local ? w.country : null }));
  }
}

/* -------------------------------------------------------------- matchmaking */

/** Chance that a beats b, from points. */
export const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

/** Whether he has had his rest by a given week. */
export const rested = (f, week) => !(f.free > week);
/** Full weeks off after a bout: longer when stopped by strikes, a little longer after a submission. */
export const LAYOFF = { bout: 6, tapped: 8, stopped: 12 };
/** After a bout nobody fights for a while, you included. Champions usually take 4 to 8 weeks more. */
export function sendHome(f, { week, method = 'Decision', lost = false, champion = false, random = Math.random }) {
  const hurt = lost && (method === 'KO' || method === 'TKO'), tapped = lost && method === 'Submission';
  const extra = hurt ? Math.floor(random() * 4) : champion && random() < 0.8 ? 4 + Math.floor(random() * 5) : 0;
  f.free = week + 1 + (hurt ? LAYOFF.stopped : tapped ? LAYOFF.tapped : f.pro ? LAYOFF.bout : 1) + extra;
}

/** Whether a man near the top deserves to be talked about for the title: he won last time out. */
const inForm = f => f.run >= 1;
/** Number one contender fights are between men this high. */
export const ELIMINATOR = 5;
/** How long the champion waits for you when you have been promised a shot, and how long an empty belt does. */
export const PATIENCE = 26;

/**
 * Who gets the next title fight: whoever won a contender fight, else the highest-ranked man who won his
 * last one. If they are all coming off losses, the best placed after some waiting. `skip` are those who can't.
 */
export function challenger(w, org, { me = null, week, skip = () => false }) {
  const o = w.orgs[org], champ = find(w, o.champ, me), usable = f => f && !skip(f);
  const next = find(w, o.next, me);
  if (next) return usable(next) ? next : null; // his shot is his; the champion waits for him
  const top = o.rank.slice(0, 4).map(id => find(w, id, me)).filter(usable);
  const fresh = f => !champ || champ.foes[0] !== f.id; // no rematch straight away
  return top.find(f => inForm(f) && fresh(f)) || (week - o.since > 20 && (!champ?.free || week - champ.free > 14) && top.find(fresh)) || null;
}

/** An opponent for a man at `at`, from those who are ready: close in the rankings, on a similar run, and someone new. */
function partner(w, org, a, ready, random) {
  const { rank } = w.orgs[org], at = rank.indexOf(a.id);
  let best = null, least = Infinity;
  for (const b of ready) {
    const gap = Math.abs(rank.indexOf(b.id) - at);
    if (b === a || gap > REACH || a.foes.includes(b.id) || b.foes.includes(a.id)) continue;
    const cost = gap + (Math.sign(a.run) !== Math.sign(b.run) && a.n && b.n ? 2.5 : 0) + random() * 2;
    if (cost < least) { least = cost; best = b; }
  }
  return best;
}
/** The furthest apart two men in an ordinary fight can be ranked. */
export const REACH = 7;

/** A week of matchmaking in one organization: the title, the contenders, then everybody else. */
function matchmake(w, org, { week, busy, me, random }) {
  const o = w.orgs[org], ready = f => f && f.id !== ME && !busy.includes(f.id) && rested(f, week);
  const patient = week - Math.max(o.promised || 0, me?.free || 0) < PATIENCE;
  if (o.next === ME && !patient) { o.next = null; if (me) news(w, week, `The ${orgShort(w, org)} is done waiting for ${fullName(me)}.`, org); }
  // 1. The belt. A champion defends about every five months; an empty one goes to the two best men.
  const champ = byId(w, o.champ);
  if (o.champ && ready(champ) && random() < 1 / 6) {
    const foe = challenger(w, org, { week, skip: f => !ready(f) });
    if (foe) simFight(w, champ, foe, { org, week, random, title: true });
  } else if (!o.champ && week - o.since > 3 && random() < 1 / 3) {
    const mine = o.rank.slice(0, 2).includes(ME) && week - o.since < PATIENCE; // they keep a place for you
    const two = o.rank.slice(0, 5).map(id => byId(w, id)).filter(ready).slice(0, 2);
    if (!mine && two.length === 2) simFight(w, ...two, { org, week, random, title: true });
  }
  // 2. Nobody in line? Two of the best meet for it.
  if (o.champ && !o.next && random() < 1 / 8) {
    const two = o.rank.slice(0, ELIMINATOR).map(id => byId(w, id)).filter(f => ready(f) && inForm(f));
    const b = two.length > 1 && two.slice(1).find(f => !f.foes.slice(0, 1).includes(two[0].id));
    if (b) simFight(w, two[0], b, { org, week, random, eliminator: true });
  }
  // 3. The rest of the card. Whoever has waited longest is matched first; the man who is next for the belt sits tight.
  for (let chance = o.rank.length * 0.021; chance > 0; chance--) {
    if (random() > chance) break;
    const pool = o.rank.map(id => byId(w, id)).filter(f => ready(f) && f.id !== o.next).sort((x, y) => (x.free || 0) - (y.free || 0));
    const a = pool[Math.floor(random() ** 2 * Math.min(pool.length, 8))], b = a && partner(w, org, a, pool, random);
    if (b) simFight(w, a, b, { org, week, random });
  }
}

/** A week in the division without you: fights, birthdays, signings and goodbyes. `busy` have a date with you, or an offer. */
export function worldWeek(w, { week, busy = [], me = null, random = Math.random }) {
  for (const org of LADDER) if (!w.orgs[org] && week >= ORGS[org].from) found(w, org, { week, random });
  for (const org of LADDER) if (w.orgs[org]) matchmake(w, org, { week, busy, me, random });
  const boys = w.list.filter(f => f.org === 'am' && !busy.includes(f.id) && rested(f, week));
  for (let i = 0; i < 2 && boys.length > 1; i++) {
    const [a] = boys.splice(Math.floor(random() * boys.length), 1), [b] = boys.splice(Math.floor(random() * boys.length), 1);
    simFight(w, a, b, { week, random });
  }
  if (week % 4 === 0) turnover(w, { week, busy, me, random });
}

/** What he can really do on the night. A gifted youngster is better than his points, so he climbs with a good record. */
const ability = f => (f.pro ? f.pts * 0.4 + (990 + f.gift) * 0.6 : f.pts);
/** Between the others, the better man wins more often than points alone would say. */
const EDGE = 2;
/** Title fights go five rounds, and so do contender fights in the UFC. */
export const roundsFor = (org, { title = false, eliminator = false } = {}) => (title || (eliminator && org === 'ufc') ? 5 : 3);

function simFight(w, a, b, { org = null, week, random, title = false, eliminator = false }) {
  const o = org && w.orgs[org], champ = title ? o.champ : null;
  const ea = expected((ability(a) + (champ === a.id ? 40 : 0)) * EDGE, ability(b) * EDGE); // a champion is a little harder to beat for his own belt
  const rounds = roundsFor(org, { title, eliminator }), drawn = org && random() < 0.008, winner = random() < ea ? a : b, loser = winner === a ? b : a;
  let method = 'Decision';
  if (drawn) method = 'Draw';
  else if (random() < (org ? w.early + (rounds > 3 ? 0.06 : 0) : 0.3)) method = random() < clamp(w.tap + (kindOf(winner) === 'grapple' ? 0.2 : -0.18), 0.05, 0.9) ? 'Submission' : random() < 0.35 ? 'KO' : 'TKO';
  const round = isEarly(method) ? 1 + Math.floor(random() ** 1.25 * rounds) : rounds;
  if (!drawn) {
    const swing = Math.round((title ? 44 : 28) * (1 - (winner === a ? ea : 1 - ea)));
    winner.pts += swing;
    loser.pts = Math.max(900, loser.pts - swing);
  }
  if (org) {
    const { won, lost } = bookResult(w, a, b, { org, winner: drawn ? null : winner.id, method, round, rounds, week, title, eliminator }), belt = `${orgShort(w, org)} title`;
    if (won) news(w, week, lost ? `${fullName(winner)} beats ${fullName(loser)} and takes the ${belt}.` : `${fullName(winner)} beats ${fullName(loser)} for the vacant ${belt}.`, org);
    else if (title && champ) news(w, week, drawn ? `${fullName(a)} and ${fullName(b)} draw. The ${belt} stays where it is.` : `${fullName(winner)} keeps the ${belt} against ${fullName(loser)}.`, org);
    else if (eliminator && !drawn) news(w, week, `${fullName(winner)} beats ${fullName(loser)} and is next for the ${belt}.`, org);
  } else {
    winner.w++; loser.l++;
    if (method === 'Submission') winner.sub++; else if (isEarly(method)) winner.ko++;
  }
  for (const f of [a, b]) sendHome(f, { week, method, lost: !drawn && f === loser, champion: title && o.champ === f.id, random });
}

/** Whether results alone say he has to go: three defeats in a row, four in five near the bottom, or ten national fights without getting anywhere. */
export function onTheWayOut(w, f) {
  const o = w.orgs[f.org];
  if (!o || o.champ === f.id) return false;
  return f.run <= -3 || (f.org === 'nat' && f.n >= 10 && f.l >= f.w && f.run < 0) || (f.n >= 5 && [...f.form].filter(x => x === 'L').length >= 4 && o.rank.indexOf(f.id) > o.rank.length * 0.6);
}

function turnover(w, { week, busy, me, random }) {
  for (const f of w.list.slice()) {
    if (busy.includes(f.id)) continue;
    const age = ageOf(f, week);
    if (f.org === 'am') { if (age >= 22 && random() < 0.12) leave(w, f, week); continue; }
    const org = f.org, belt = w.orgs[org].champ === f.id, pull = (worth(f, age) - f.pts) * 0.07;
    f.pts += Math.round(belt && pull < 0 ? pull / 3 : pull); // results come first, but talent tells in the end; a champion's name fades slower
    // Age gets everyone; losing gets most of them sooner.
    const quit = (age >= 34 ? (age - 33) * 0.018 : 0) + (age >= 31 && f.run <= -2 ? 0.05 : 0);
    if (random() < (belt ? quit * 0.4 : quit)) {
      if (belt || f.best[org] <= 3) news(w, week, `${fullName(f)} retires at ${age}, ${fullRecord(f)}.`, org);
      moves(w, org, week, f, `retires at ${age}`);
      leave(w, f, week, 'retired');
    } else if (onTheWayOut(w, f)) release(w, f, { week });
  }
  for (const org of ['ufc', 'wfa']) { // the best are called up when they are ready, not only when somebody has left
    const up = w.orgs[org] && prospects(w, LADDER[LADDER.indexOf(org) - 1], week).find(f => !busy.includes(f.id));
    if (up && w.orgs[up.org].champ === up.id && sizeOf(w, org) < ORGS[org].size + ORGS[org].spare && random() < 0.1 * openReign(w, up.org).def) promote(w, up, { week, random });
  }
  for (const org of [...LADDER].reverse()) if (w.orgs[org]) {
    const o = w.orgs[org];
    // Too many men: the lowest who has had his chances makes room.
    while (sizeOf(w, org) > ORGS[org].size + ORGS[org].spare - 1) {
      const last = o.rank.map(id => byId(w, id)).findLast(f => f && !busy.includes(f.id) && f.n >= 2 && f.run < 0);
      if (!last) break;
      release(w, last, { week });
    }
    refill(w, org, { week, busy, random });
  }
  // Nobody keeps a place, or a belt, by staying at home.
  for (const org of LADDER) if (w.orgs[org]) {
    const o = w.orgs[org], away = id => { const f = find(w, id, me); return f ? week - Math.max(f.free || 0, f.since || 0) : 0; };
    if (o.champ && away(o.champ) > 70) { news(w, week, `${fullName(find(w, o.champ, me))} is stripped of the ${orgShort(w, org)} title for not defending it.`, org); const id = o.champ; vacate(w, org, week); o.rank.splice(2, 0, id); }
    for (const id of [...o.rank]) if (away(id) > 44 && !busy.includes(id)) { const at = o.rank.indexOf(id); o.rank.splice(at, 1); o.rank.splice(at + 1, 0, id); }
  }
  addAmateurs(w, { week, random });
}
