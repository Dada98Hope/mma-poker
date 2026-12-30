// Your career, one action a week. No DOM and no storage here: a career is a plain
// object, these functions change it, and the UI saves it afterwards.
//
// The way up: amateur at 16, your national league from 18, a call from the WFA once you
// stand out there, and a call from the UFC once you have ruled the WFA. The first fight
// in the UFC is a trial. Three defeats in a row send you back down a step.
import { divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { createBout } from '../engine/bout.js';
import { holdFor } from '../engine/people.js';
import { ELIMINATOR, FIRST_YEAR, LADDER, ME, ORGS, YEAR, ageOf, bookResult, byId, challenger, createWorld, expected, fightKind, fullName, isEarly, join, kindOf, ladder, news, openReign, orgName, orgShort, part, placeOf, rested, roundsFor, sendHome, traitFor, worldWeek } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];

export { FIRST_YEAR };
export const START_AGE = 16, PRO_AGE = 18, LAST_AGE = 45;
export const JOB_PAY = 260, LIVING = 120;

/** Amateur championships, the same weeks every year. You need to win three bouts, a week apart. */
export const CUPS = {
  region: { name: 'Regional Championships', week: 14, boost: 0, need: 'Win 3 amateur bouts first', bonus: 500 },
  nation: { name: 'National Championships', week: 28, boost: 40, need: 'Needs a medal at this year’s Regionals', bonus: 2500 },
  world: { name: 'World Amateur MMA Championships', week: 42, boost: 90, need: 'Needs a medal at this year’s Nationals', bonus: 12000 }
};
export const MEDALS = ['gold', 'silver', 'bronze'];
const CUP_ROUNDS = ['Quarter-final', 'Semi-final', 'Final'];

export const STAFF = {
  cutman: { name: 'Cutman', what: n => `+${n * 2} health at every rest between rounds`, wage: [0, 60, 350, 1800] },
  coach: { name: 'Head coach', what: n => `Conditioning and sparring work ${n * 20}% better`, wage: [0, 60, 300, 1500] },
  scout: { name: 'Film analyst', what: n => `Every film session tells you ${n} more`, wage: [0, 50, 280] }
};

export const TRAINING = {
  road: { name: 'Conditioning', gain: 'Stamina', why: 'Stamina decides how much health you get back between rounds.' },
  spar: { name: 'Sparring', gain: 'Sharpness', why: 'Sharpness decides how much health you start the fight with.' },
  film: { name: 'Study film', gain: 'Scouting', why: 'Learn how your opponent plays: style, temper, numbers, then how to beat him.' },
  rest: { name: 'Rest', gain: 'Fatigue', why: 'Walk in tired and you start with less health.' },
  work: { name: 'Work a job', gain: 'Money', why: 'Pays the bills until fighting does.' }
};

/* ----------------------------------------------------------------- creation */

export function createCareer({ first, last, nick, country, division, look, art = 'box', random = Math.random }) {
  const c = {
    v: 1, id: globalThis.crypto.randomUUID(), week: 0, division, pro: false, retired: false,
    me: { id: ME, first, last, nick, country, look, art, org: 'am', born: -START_AGE * YEAR, pro: false, pts: 1000, w: 0, l: 0, d: 0, ko: 0, sub: 0, form: '', run: 0, n: 0, foes: [], best: {} },
    amateur: null, money: 200, earned: 0, stamina: 30, sharp: 40, fatigue: 0,
    staff: { cutman: 0, coach: 0, scout: 0 }, scouted: {}, met: {}, banned: 0,
    tend: { hands: 0, vpip: 0, pfr: 0, aggActs: 0, callActs: 0 },
    offers: [], fight: null, cup: null, medals: [], history: [], path: [], invite: null, trial: 0,
    world: createWorld({ country, division, random }), bout: null
  };
  refreshOffers(c, random);
  return c;
}

/* ------------------------------------------------------------------ queries */

export const age = c => ageOf(c.me, c.week);
export const yearOf = week => FIRST_YEAR + Math.floor(week / YEAR);
export const weekOf = week => ((week % YEAR) + YEAR) % YEAR + 1;
export const dateText = week => `Week ${weekOf(week)}, ${yearOf(week)}`;
export const canTurnPro = c => !c.pro && !c.retired && !c.fight && age(c) >= PRO_AGE;
/** Your place in your organization: 0 with the belt, 1 for the first in line, null for amateurs. */
export const rankOf = c => (c.pro ? placeOf(c.world, c.me.org, ME) : null);
/** Weeks the arrows in the rankings look back. */
export const MOVE_WEEKS = 4;
const standings = c => Object.fromEntries(LADDER.map(org => [org, ladder(c.world, org, c.me).map(f => f.id)]));
/** Places gained (+) or lost (−) lately by the man now at `place`; 'new' if he wasn't there, 0 if nobody kept track. */
export function movedOf(c, org, id, place) {
  const old = c.ranks?.[0]?.[org];
  if (!old) return 0;
  const was = old.indexOf(id), top = c.ranks[0].champs?.includes(org) ? 0 : 1; // the list starts at 1 when nobody has the belt
  return was < 0 ? 'new' : was + top - place;
}
const snapshot = c => ({ ...standings(c), champs: LADDER.filter(org => c.world.orgs[org].champ) });
export const beltsOf = (c, id = ME) => LADDER.filter(k => c.world.orgs[k].champ === id);
/** Your title reigns, oldest first. */
export const reignsOf = c => c.world.past.reigns.filter(r => r.id === ME);
export const topStamina = c => clamp(100 - Math.max(0, age(c) - 33) * 6, 40, 100);
export const wages = c => Object.entries(STAFF).reduce((s, [k, v]) => s + v.wage[c.staff[k]], 0);
export const foeOf = c => c.fight && byId(c.world, c.fight.foe);
export const isFightWeek = c => !!c.fight && c.week >= c.fight.week;
/** Professional wins since the last defeat, in the organization you're in. */
export const winStreak = c => Math.max(0, c.me.run);

/** What your condition is worth on the night. */
export function condition(c) {
  const sharp = Math.round((c.sharp - 50) / 5), tired = Math.round(Math.max(0, c.fatigue - 40) / 3), stamina = Math.floor(c.stamina / 14), cutman = c.staff.cutman * 2;
  return { sharp, tired, health: 100 + sharp - tired, stamina, cutman, corner: stamina + cutman };
}

/** Opponents have camps too, better ones the higher you go. */
export function foeCondition(f, short = false) {
  const level = f.pro ? clamp((f.pts - 950) / 1050, 0, 1) : clamp((f.pts - 950) / 700, 0, 0.5);
  return { health: Math.round(97 + level * 11) - (short ? 4 : 0), corner: Math.round(1 + level * 8) - (short ? 2 : 0), level };
}

/* ------------------------------------------------------------- what's next */

/** What the next organization wants to see. */
export const CALL = { fights: 5, streak: 4, rank: 3, wfaStreak: 6, wfaRank: 2 };

/** Your chance of a call after the win you just had, 0 to 1. */
export function callChance(c) {
  const { org, run, n } = c.me, place = rankOf(c);
  if (!c.pro || org === 'ufc') return 0;
  const def = place === 0 ? openReign(c.world, org)?.def || 0 : 0;
  if (org === 'nat') return place === 0 ? (def ? 1 : 0.5) : place <= CALL.rank && run >= CALL.streak && n >= CALL.fights ? 0.4 : 0;
  return place === 0 ? (def ? 1 : 0) : place <= CALL.wfaRank && run >= CALL.wfaStreak ? 0.25 : 0; // the UFC wants a champion who has defended, and makes exceptions
}

/** One line on where you stand and what it takes from here. */
export function goalOf(c) {
  const { org, run } = c.me, place = rankOf(c), w = c.world;
  if (c.retired) return '';
  if (!c.pro) return age(c) < PRO_AGE ? `Win amateur fights and medals. At ${PRO_AGE} the ${orgName(w, 'nat')} will have you.` : `You’re old enough for the ${orgName(w, 'nat')}.`;
  if (c.trial) return 'This is your trial. Win and impress, with a finish or a clear decision, and you stay. Lose and it’s back to the WFA.';
  if (c.invite) return `The ${c.invite.org.toUpperCase()} wants you. The answer is yours.`;
  if (run === -2 && org !== 'nat') return `Two defeats in a row. One more and the ${orgShort(w, org)} lets you go.`;
  const def = place === 0 ? openReign(w, org)?.def || 0 : 0, next = w.orgs[org].next === ME;
  if (org === 'ufc') return place === 0 ? `You’re the UFC champion, with ${def || 'no'} ${def === 1 ? 'defence' : 'defences'}. See how long you can keep it.` : next ? 'You’re next for the UFC title.' : place <= ELIMINATOR ? 'You’re a contender. Win a number one contender fight and the title shot is yours.' : 'Climb the rankings. Contender fights start in the top five.';
  if (place === 0) return org === 'nat' ? (def ? 'The WFA will call after your next win.' : 'You’re the national champion. Defend it and the WFA will call, if it hasn’t yet.') : def ? 'You’ve defended the WFA belt. The UFC will call after your next win.' : 'You’re the WFA champion. Defend the belt once and the UFC will call.';
  if (next) return `You’re next for the ${orgShort(w, org)} title.`;
  return org === 'nat' ? `Reach the top ${CALL.rank} on a run of ${CALL.streak} wins, or win the belt, and the WFA may call.` : 'Win the WFA belt and defend it once, and the UFC will call.';
}

/** Another organization is on the phone. */
function call(c, random) {
  if (c.invite || c.retired || random() >= callChance(c)) return null;
  const org = LADDER[LADDER.indexOf(c.me.org) + 1];
  c.invite = { org, week: c.week, until: c.week + 8 };
  news(c.world, c.week, `The ${org.toUpperCase()} wants ${fullName(c.me)}.`, org);
  return org;
}

/** Up you go. A belt stays behind. */
export function acceptCall(c, random = Math.random) {
  if (!c.invite || c.fight || c.retired) return false;
  const { org } = c.invite, w = c.world, from = c.me.org, champ = w.orgs[from].champ === ME;
  c.invite = null;
  moveTo(c, org, w.orgs[org].rank.length - (org === 'wfa' ? (champ ? 5 : 2) : 0));
  c.trial = org === 'ufc' ? 1 : 0;
  news(w, c.week, `${fullName(c.me)} ${champ ? `gives up the ${orgShort(w, from)} belt and ` : ''}signs with the ${org.toUpperCase()}.`, org);
  refreshOffers(c, random);
  return true;
}
/** Not yet. They call again after another good win. */
export function declineCall(c) { c.invite = null; }

function moveTo(c, org, at) {
  part(c.world, c.me, c.week);
  join(c.world, org, c.me, { at, week: c.week });
  c.path.push({ org, week: c.week });
}

/** Let go: a step down, somewhere in the middle, with everything to prove again. */
function sendDown(c) {
  const to = LADDER[LADDER.indexOf(c.me.org) - 1], from = c.me.org;
  moveTo(c, to, Math.floor(c.world.orgs[to].rank.length * (c.trial ? 0.15 : 0.3)));
  c.trial = 0;
  c.invite = null;
  news(c.world, c.week, `The ${orgShort(c.world, from)} releases ${fullName(c.me)}.`, from);
  return to;
}

/* ------------------------------------------------------------------- offers */

const nice = n => { const unit = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.round(n / unit) * unit; };
const TITLE_PAY = { nat: 2, wfa: 2.5, ufc: 4 };

/** What you get for showing up. Winning doubles it. The higher both of you stand, the better. */
export function purseFor(c, foe, { title = false, eliminator = false } = {}) {
  const { org } = c.me, size = ORGS[org].size, high = id => 1 - clamp((placeOf(c.world, org, id) ?? size) / size, 0, 1);
  const star = title && placeOf(c.world, org, ME) === 0 ? 1 + Math.min(6, openReign(c.world, org)?.def || 0) * 0.2 : 1; // champions who keep winning sell tickets
  return nice(ORGS[org].pay * divisionOf(c.division).pay * (0.8 + 2.2 * (high(ME) * 0.6 + high(foe.id) * 0.4) ** 1.6) * (title ? TITLE_PAY[org] : eliminator ? 1.4 : 1) * star);
}
/** Extra for ending it early on a big stage. */
const BONUS = { nat: 0, wfa: 8000, ufc: 50000 };

function venue(c, foe, r, title = false) {
  const nation = NATIONS[c.pro && c.me.org !== 'nat' && r() > 0.35 ? pick([foe.country, foe.country, 'US'], r) : c.me.country];
  const size = !c.pro ? 0 : { nat: title ? 2 : 1, wfa: 2, ufc: title ? 3 : r() < 0.5 ? 3 : 2 }[c.me.org];
  return `${pick(nation.cities, r)}, ${pick(nation.venues[size], r)}`;
}

/** Weeks until you may fight again. You can sign for a later date before that. */
export const layoffOf = c => Math.max(0, (c.me.free || 0) - c.week);

/** An amateur near `target` points who you haven't just fought. */
function amateurNear(c, target, r, skip, by) {
  const recent = new Set(c.history.slice(0, 3).map(h => h.foe));
  const near = c.world.list.filter(f => f.org === 'am' && !skip.has(f.id) && !recent.has(f.id) && rested(f, by)).sort((a, b) => Math.abs(a.pts - target) - Math.abs(b.pts - target)).slice(0, 5);
  const f = pick(near, r);
  skip.add(f.id);
  return f;
}

const REASON = {
  up: (c, at) => `#${at} is there to take`,
  defend: c => `Defending your #${rankOf(c)}`,
  even: () => 'Keep your place, or gain one'
};

/** The phone rings: a new set of fights to choose from. Each is good for three weeks. */
export function refreshOffers(c, random = Math.random) {
  const r = random, offers = [];
  c.offersUntil = c.week + 3;
  c.offers = offers;
  if (c.retired) return;
  if (!c.pro) {
    const skip = new Set();
    for (const [shift, camp] of [[-45, 1 + Math.floor(r() * 2)], [10, 2 + Math.floor(r() * 3)], [70, 3 + Math.floor(r() * 3)]]) {
      const weeks = Math.max(camp, layoffOf(c)), foe = amateurNear(c, c.me.pts + shift, r, skip, c.week + weeks);
      offers.push({ foe: foe.id, rounds: 3, weeks, purse: 0, venue: venue(c, foe, r), event: 'Amateur fight night', why: '', titles: [] });
    }
    return;
  }
  const w = c.world, { org } = c.me, o = w.orgs[org], size = o.rank.length, place = rankOf(c), at = place - 1;
  const free = f => Math.max((f.free || 0) - c.week, layoffOf(c));
  const add = (foe, { title = false, eliminator = false, short = false, event, why }) => {
    if (!foe || offers.some(x => x.foe === foe.id)) return false;
    const rounds = roundsFor(org, { title, eliminator });
    const weeks = Math.max(free(foe), short ? 1 + Math.floor(r() * 2) : (title ? 7 : rounds + 1) + Math.floor(r() * 5));
    offers.push({ foe: foe.id, rounds, weeks, short, eliminator, purse: nice(purseFor(c, foe, { title, eliminator }) * (short ? 1.5 : 1)), venue: venue(c, foe, r, title), event, why, titles: title ? [org] : [] });
    return true;
  };
  const name = orgShort(w, org);

  if (place === 0) { // Champions defend: against whoever won his shot, and only him. Otherwise the top five, those in form first.
    const first = challenger(w, org, { me: c.me, week: c.week });
    if (first && first.id === o.next) { add(first, { title: true, event: `${name} title defence`, why: 'The number one contender' }); return; }
    const top = o.rank.slice(0, ELIMINATOR).map(id => byId(w, id)).filter(f => f !== first && f.id !== c.me.foes[0]), inForm = top.filter(f => f.run >= 0);
    add(first, { title: true, event: `${name} title defence`, why: 'The challenger in the best position' });
    for (const f of (inForm.length || first ? inForm : top).slice(0, first ? 2 : 3)) add(f, { title: true, event: `${name} title defence`, why: `#${placeOf(w, org, f.id)} wants your belt` });
    return;
  }

  // The belt: yours to fight for if you are next, or if it's empty and you're one of the two best.
  const promised = challenger(w, org, { me: c.me, week: c.week }), champ = byId(w, o.champ), run = c.me.run;
  if (!c.trial) {
    if (champ && (o.next === ME || (place === 1 && run >= 2 && promised === c.me))) {
      add(champ, { title: true, event: `${name} title fight`, why: 'Your shot at the champion' });
      o.next = ME;
      o.promised ??= c.week;
    } else if (!o.champ && place <= 2) add(byId(w, o.rank[place === 1 ? 1 : 0]), { title: true, event: `${name} title fight`, why: 'The belt is vacant: the two best fight for it' });
    // A contender fight, when nobody is in line yet.
    if (champ && !o.next && place <= ELIMINATOR && run >= 1) {
      const rival = o.rank.slice(0, ELIMINATOR).map(id => byId(w, id)).find(f => f && f.id !== c.me.foes[0] && f.run >= 0);
      add(rival, { eliminator: true, event: 'Number one contender fight', why: 'The winner gets the next title shot' });
    }
  }

  // Everybody else: somebody above you, somebody close, somebody below who wants your place.
  const near = (from, to) => {
    const pool = o.rank.slice(clamp(from, 0, size), clamp(to + 1, 0, size)).map(id => byId(w, id)).filter(f => f && f.id !== o.next && !c.me.foes.slice(0, 2).includes(f.id) && !offers.some(x => x.foe === f.id));
    return pool.filter(f => free(f) <= 9)[Math.floor(r() * pool.filter(f => free(f) <= 9).length)] || pick(pool, r);
  };
  const plain = (foe, extra = {}) => {
    if (!foe) return;
    const his = placeOf(w, org, foe.id), kind = fightKind(place, his);
    add(foe, { event: c.trial ? `UFC ${c.trial > 1 ? 'second chance' : 'debut'}` : kind === 'up' ? 'Moving up' : kind === 'defend' ? 'Defending your place' : 'Ranking fight', why: REASON[kind](c, his), ...extra });
  };
  if (c.trial) { // one of the lowest-ranked: this is what the chance looks like
    for (let i = 0; i < 2; i++) plain(near(size - 6, size - 1), { why: 'Win and impress to stay' });
    if (!offers.length) plain(near(0, size));
    return;
  }
  const reach = 2 + clamp(run, 0, 4); // on a run you get bigger names
  plain(near(at - reach, at - 2));
  plain(near(at - 1, at + 1));
  plain(near(at + 2, at + 5));
  if (at > 2 && r() < 0.2 && layoffOf(c) < 3) { // somebody pulled out
    const foe = near(at - reach - 4, at - 2);
    if (foe && free(foe) <= 3) plain(foe, { short: true, event: 'Short notice', why: `#${placeOf(w, org, foe.id)} needs an opponent, now` });
  }
  if (!offers.length) plain(near(at - 8, at + 8) || o.rank.map(id => byId(w, id)).find(f => f && f.id !== o.next));
  offers.length = Math.min(offers.length, 4);
}

/** Whether an offer still holds: he is still around, and the belt is where it was. */
function stands(c, { foe, titles, eliminator, weeks }) {
  const f = byId(c.world, foe), o = c.world.orgs[c.me.org];
  if (!f || f.org !== c.me.org || !rested(f, c.week + weeks)) return false;
  if (!c.pro) return true;
  if (titles.length) return [foe, ME].includes(o.champ) || (!o.champ && rankOf(c) <= 2);
  return o.champ !== foe && !(eliminator && o.next && o.next !== ME);
}

/** Championships you could enter in the coming weeks, and why not if you can't. */
export function cupsAhead(c) {
  if (c.pro) return [];
  const year = Math.floor(c.week / YEAR), now = c.week % YEAR;
  const medal = id => c.medals.some(m => m.cup === id && m.year === year);
  return Object.entries(CUPS).filter(([, k]) => k.week - now > 0 && k.week - now <= 10).map(([id, k]) => ({
    id, ...k, weeks: k.week - now, open: id === 'region' ? c.me.w >= 3 : id === 'nation' ? medal('region') : medal('nation')
  }));
}

export function sign(c, offer) {
  if (c.fight || offer.weeks < layoffOf(c)) return false;
  c.fight = { ...offer, week: c.week + offer.weeks, signed: c.week };
  c.offers = [];
  return true;
}

export function enterCup(c, id, random = Math.random) {
  const k = cupsAhead(c).find(x => x.id === id);
  if (!k?.open || c.fight || k.weeks < layoffOf(c)) return false;
  c.cup = { id, round: 0, met: [] };
  cupBout(c, k.weeks, random);
  c.offers = [];
  return true;
}

function cupBout(c, weeks, random) {
  const { id, round, met } = c.cup, k = CUPS[id];
  // The draw gets harder: stronger field at bigger championships, stronger men in later rounds.
  const foe = amateurNear(c, Math.max(1000, c.me.pts - 40) + k.boost + round * 45, random, new Set(met), c.week + weeks);
  met.push(foe.id);
  const city = pick(NATIONS[id === 'world' ? pick(Object.keys(NATIONS), random) : c.me.country].cities, random);
  c.cup.city ||= city;
  c.fight = { foe: foe.id, rounds: 3, weeks, week: c.week + weeks, signed: c.week, purse: 0, venue: c.cup.city, event: `${k.name}, ${CUP_ROUNDS[round].toLowerCase()}`, why: '', titles: [], cup: id };
}

/* -------------------------------------------------------------- week by week */

export const canDo = (c, action) => {
  if (c.retired || isFightWeek(c)) return false;
  if (action === 'film') return !!c.fight && (c.scouted[c.fight.foe] || 0) < 4;
  if (action === 'spar') return c.week >= c.banned;
  return true;
};

/** One week, one action. Returns lines describing what came of it. */
export function spendWeek(c, action, random = Math.random) {
  if (!canDo(c, action)) return [];
  const out = [], before = { stamina: c.stamina, sharp: c.sharp, fatigue: c.fatigue };
  const better = 1 + c.staff.coach * 0.2;
  // The fitter you are, the harder it is to improve; and tired men learn little.
  const gain = (base, at, top) => Math.max(0, base * better * (1 - at / (top * 1.12)) * (c.fatigue > 70 ? 0.4 : c.fatigue > 45 ? 0.75 : 1) * (0.85 + random() * 0.3));
  c.stamina -= 1.5;
  c.sharp -= 2.5;
  c.fatigue -= 6;
  if (action === 'road') { c.stamina += gain(19, c.stamina, topStamina(c)); c.fatigue += 17; }
  if (action === 'spar') { c.sharp += gain(23, c.sharp, 100); c.fatigue += 21; }
  if (action === 'rest') c.fatigue -= 32;
  if (action === 'work') { c.money += JOB_PAY; c.fatigue += 12; out.push(`Earned $${JOB_PAY}`); }
  if (action === 'film') {
    c.scouted[c.fight.foe] = Math.min(4, (c.scouted[c.fight.foe] || 0) + 1 + c.staff.scout);
    out.push(`You know more about ${foeOf(c).last}`);
  }
  c.stamina = clamp(c.stamina, 0, topStamina(c));
  c.sharp = clamp(c.sharp, 0, 100);
  c.fatigue = clamp(c.fatigue, 0, 100);
  for (const [k, name] of [['stamina', 'Stamina'], ['sharp', 'Sharpness'], ['fatigue', 'Fatigue']]) {
    const d = Math.round(c[k]) - Math.round(before[k]);
    if (d) out.push(`${name} ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
  }
  passWeek(c, random, out);
  if (!out.length) out.push('A quiet week'); // an empty list means the week never happened
  return out;
}

function passWeek(c, random, out = []) {
  c.money -= wages(c) + (c.pro ? LIVING : 0);
  if (c.money < 0) {
    // Nobody works for nothing.
    for (const k of Object.keys(STAFF)) if (c.staff[k]) { c.staff[k] = 0; out.push(`Your ${STAFF[k].name.toLowerCase()} left: you couldn’t pay`); }
    c.money = Math.max(c.money, -500);
  }
  c.week++;
  // Whoever is on your offer list waits for your answer, and so does the champion you're promised.
  const w = c.world, busy = c.fight ? [c.fight.foe] : c.offers.map(o => o.foe), belt = c.pro && beltsOf(c)[0];
  c.ranks ||= [snapshot(c)];
  worldWeek(w, { week: c.week, busy, me: c.pro ? c.me : null, random });
  if (belt && !beltsOf(c).length) out.push('You were stripped of the title for not defending it');
  c.ranks.push(snapshot(c));
  c.ranks = c.ranks.slice(-MOVE_WEEKS - 1); // this week's and the four before it
  if (c.invite && c.week > c.invite.until) { out.push(`The ${c.invite.org.toUpperCase()} stopped waiting for your answer`); c.invite = null; }
  if (age(c) >= LAST_AGE && !c.fight) return retire(c);
  // The phone rings off: he retired, was released or lost the belt you were offered.
  c.offers = c.offers.filter(o => stands(c, o));
  if (!c.fight && (c.week >= c.offersUntil || !c.offers.length)) refreshOffers(c, random);
}

export function hire(c, k, level) {
  if (level < 0 || level >= STAFF[k].wage.length || (level > c.staff[k] && c.money < STAFF[k].wage[level] * 4)) return false;
  c.staff[k] = level;
  return true;
}

/** Out of the amateurs and into the national league, near the bottom. */
export function turnPro(c, random = Math.random) {
  if (!canTurnPro(c)) return 0;
  const worth = { gold: 3, silver: 2, bronze: 1 };
  const bonus = c.medals.reduce((s, m) => s + CUPS[m.cup].bonus * worth[m.medal] / 3, 1000);
  c.amateur = { w: c.me.w, l: c.me.l, d: 0, ko: c.me.ko, sub: c.me.sub };
  // A good amateur career lets you skip the very first rungs.
  c.me.pts = Math.round(1020 + clamp((c.me.pts - 1000) * 0.4, 0, 100) + Math.min(80, c.medals.length * 14));
  Object.assign(c.me, { pro: true, w: 0, l: 0, d: 0, ko: 0, sub: 0, form: '', foes: [] });
  c.pro = true;
  c.money += Math.round(bonus);
  const { rank } = c.world.orgs.nat;
  join(c.world, 'nat', c.me, { at: rank.length - Math.min(6, c.medals.length * 2), week: c.week });
  c.path.push({ org: 'nat', week: c.week });
  c.ranks = null;
  news(c.world, c.week, `${fullName(c.me)} turns professional with the ${orgName(c.world, 'nat')}.`, 'nat');
  refreshOffers(c, random);
  return Math.round(bonus);
}

export function retire(c) {
  c.retired = true;
  c.offers = [];
  c.fight = c.cup = c.bout = c.invite = null;
  if (c.pro) part(c.world, c.me, c.week);
  news(c.world, c.week, `${fullName(c.me)} retires at ${age(c)}.`);
}

/* -------------------------------------------------------------- fight night */

/**
 * Who gets the red corner: 0 you, 1 him. It goes to the champion when his belt is on the line,
 * otherwise to the higher-ranked man. Amateurs have no ranking, so theirs is drawn.
 */
export function redCorner(c, random = Math.random) {
  if (!c.pro) return random() < 0.5 ? 0 : 1;
  return rankOf(c) < placeOf(c.world, c.me.org, c.fight.foe) ? 0 : 1;
}

/** The walk to the cage: turn both camps into a bout. */
export function openBout(c, random = Math.random) {
  const f = foeOf(c), mine = condition(c), his = foeCondition(f, c.fight.short || (c.fight.weeks <= 1 && !c.fight.cup));
  const trait = traitFor(f);
  // Better opponents have watched your fights beforehand.
  const studied = Math.round((c.met[f.id] || 0) + (c.pro ? his.level * trait.iq * 45 : 0));
  c.bout = createBout({
    fighters: [
      { name: c.me.last, isHero: true, health: mine.health, corner: mine.corner, kind: kindOf(c.me) },
      { name: f.last, ref: f.id, trait, health: his.health, corner: his.corner, met: studied, kind: kindOf(f) }
    ],
    rounds: c.fight.rounds, power: divisionOf(c.division).power, amateur: !c.pro, history: { ...c.tend }, hold: holdFor(c.week, ME, f.id), random
  });
  c.bout.red = redCorner(c, random);
  return c.bout;
}

/** What the UFC makes of your trial: 'stay', 'again' or 'out'. */
export function verdict({ result, method, totals: [mine, his], trial }) {
  if (result === 'W') return isEarly(method) || mine - his >= 2 || trial > 1 ? 'stay' : 'again';
  return !isEarly(method) && his - mine <= 1 && trial < 2 ? 'again' : 'out';
}

/** Book the result, hand over belts and medals, and go back to the gym. Returns the summary for the result screen. */
export function closeBout(c, random = Math.random) {
  const t = c.bout, f = foeOf(c), { fight, me, world: w } = c, o = t.outcome, { org } = me, title = fight.titles.length > 0;
  const result = o.winner === 0 ? 'W' : o.winner === 1 ? 'L' : 'D', early = isEarly(o.method);
  const out = { result, method: o.method, hold: o.hold, towel: o.towel, round: o.round, rounds: t.rounds, totals: o.totals, purse: fight.purse, bonus: 0, foe: fullName(f), foeId: f.id, org, won: [], lost: [], medal: null, next: null, invite: null, down: null, trial: null, ptsBefore: me.pts, rankBefore: rankOf(c) };

  // Points, with a little extra for a finish.
  const e = expected(me.pts, f.pts), got = result === 'W' ? 1 : result === 'D' ? 0.5 : 0;
  const d = Math.round((c.pro ? 70 : 44) * (got - e) * (early && result === 'W' ? 1.2 : 1));
  me.pts = Math.max(950, me.pts + d);
  f.pts = Math.max(900, f.pts - Math.round(d * 0.5));

  if (c.pro) {
    if (result === 'W') { out.winPay = fight.purse; if (early && BONUS[org] && random() < (o.round === 1 ? 0.6 : 0.35)) out.bonus = BONUS[org]; }
    const pay = fight.purse + (out.winPay || 0) + out.bonus;
    c.money += pay;
    c.earned += pay;
    const mine = w.orgs[org].champ === ME;
    bookResult(w, me, f, { org, winner: result === 'W' ? ME : result === 'L' ? f.id : null, method: o.method, round: o.round, rounds: t.rounds, week: c.week, title, eliminator: !!fight.eliminator });
    w.orgs[org].promised = null;
    if (title && result === 'W' && !mine) out.won.push(org);
    if (title && result === 'L' && mine) out.lost.push(org);
    out.next = w.orgs[org].next === ME ? 'title' : null;
    const belt = `${orgShort(w, org)} title`;
    if (out.won.length) news(w, c.week, `${fullName(me)} wins the ${belt}!`, org);
    else if (out.lost.length) news(w, c.week, `${fullName(f)} takes the ${belt} from ${fullName(me)}.`, org);
    else if (title && mine) news(w, c.week, `${fullName(me)} keeps the ${belt}.`, org);
  } else if (result === 'W') { me.w++; f.l++; if (o.method === 'Submission') me.sub++; else if (early) me.ko++; } else { me.l++; f.w++; if (o.method === 'Submission') f.sub++; else if (early) f.ko++; }

  sendHome(f, { week: c.week, method: o.method, lost: result === 'W', champion: beltsOf(c, f.id).length > 0, random });
  sendHome(me, { week: c.week, method: o.method, lost: result === 'L', champion: beltsOf(c).length > 0, random });
  if (me.free > c.week + 2) out.layoff = me.free - c.week - 1;

  c.history.unshift({ week: c.week, foe: f.id, name: fullName(f), country: f.country, result, method: o.method, hold: o.hold, round: o.round, rounds: t.rounds, totals: o.totals, event: fight.event, purse: fight.purse, pro: c.pro, org, titles: fight.titles });
  for (const k of Object.keys(c.tend)) c.tend[k] += t.read[k];
  c.met[f.id] = (c.met[f.id] || 0) + t.handNum;
  c.fatigue = clamp(c.fatigue + 14 + t.round * 5, 0, 100);
  c.sharp = clamp(c.sharp - 4, 0, 100);
  if (result === 'L' && early && o.method !== 'Submission') { c.banned = c.week + 5; out.banned = 4; }
  c.fight = c.bout = null;

  if (c.cup) {
    const { id, round } = c.cup, year = Math.floor(c.week / YEAR);
    if (result === 'W' && round < 2) {
      c.cup.round++;
      cupBout(c, 1, random);
      out.cupNext = CUP_ROUNDS[round + 1];
      // A cup week leaves time to recover and nothing else.
      c.fatigue = Math.max(0, c.fatigue - 24);
    } else {
      out.medal = result === 'W' ? 'gold' : round === 2 ? 'silver' : round === 1 ? 'bronze' : null;
      if (out.medal) c.medals.push({ cup: id, year, medal: out.medal });
      out.cup = CUPS[id].name;
      c.cup = null;
    }
  }
  if (c.pro) {
    out.pts = me.pts;
    out.rank = rankOf(c);
    if (c.trial) {
      out.trial = verdict({ result, method: o.method, totals: o.totals, trial: c.trial });
      if (out.trial === 'stay') { c.trial = 0; news(w, c.week, `${fullName(me)} earns a UFC contract.`, 'ufc'); } else if (out.trial === 'again') c.trial++; else out.down = sendDown(c);
    } else if (me.run <= -3 && org !== 'nat') out.down = sendDown(c);
    else if (result === 'W') out.invite = call(c, random);
  }
  passWeek(c, random);
  if (!c.fight && !c.retired) refreshOffers(c, random);
  out.pts ??= me.pts;
  return out;
}

/* ----------------------------------------------------------------- scouting */

const share = v => `${Math.round(v * 100)}%`;
const TILT = { spew: 'throws wild when hurt', call: 'won’t back off when hurt', scared: 'goes into his shell when hurt' };

/** What the film shows, one entry per level already watched. */
export function scoutReport(f, level) {
  const tr = traitFor(f), out = [];
  if (level >= 1) out.push({ title: tr.name, text: tr.desc });
  if (level >= 2) out.push({ title: 'Temper', text: `${tr.temper[0].toUpperCase()}${tr.temper.slice(1)}, and ${TILT[tr.onTilt]}. ${tr.tiltSens > 1 ? 'Easy to rattle.' : tr.tiltSens < 0.35 ? 'Almost impossible to rattle.' : 'Takes a few good shots to rattle.'}` });
  if (level >= 3) out.push({ title: 'Numbers', stats: [['Tight', share(tr.tight)], ['Aggressive', share(tr.agg)], ['Bluffs', share(tr.bluff)], ['Calls', share(tr.call)], ['Traps', share(tr.slow)], ['Fight IQ', share(tr.iq)]] });
  if (level >= 4) out.push({ title: 'How to beat him', text: gamePlan(tr).join(' ') });
  return out;
}

export function gamePlan(tr) {
  const p = [];
  if (tr.quirk === 'cbet') p.push('He bets every flop after raising. Call once and he often gives up.');
  if (tr.quirk === 'steal') p.push('He raises almost anything from the button. Raise him back.');
  if (tr.quirk === 'limptrap') p.push('Careful when he just calls before the flop: it can be a big pair.');
  if (tr.quirk === 'checkraise') p.push('His check is bait. Don’t bet thin into it.');
  if (tr.quirk === 'river') p.push('Expect a bomb on the river. Decide on the turn if you can take it.');
  if (tr.quirk === 'front') p.push('Get ahead early: he shrinks when he is losing.');
  if (tr.quirk === 'scared') p.push('Big bets frighten him off almost anything.');
  if (tr.quirk === 'defend') p.push('He never gives up his big blind. Raise it with real hands only.');
  if (tr.call > 0.62) p.push('He won’t fold. Bet good hands big and never bluff.');
  else if (tr.call < 0.38) p.push('He lets go under pressure. Bluff him.');
  if (tr.bluff > 0.3) p.push('Plenty of his bets are air: call him down with a decent pair.');
  else if (tr.bluff < 0.12) p.push('He almost never bluffs. When he bets big, get out of the way.');
  if (tr.slow > 0.42) p.push('Beware when he goes quiet with action behind.');
  if (tr.tight > 0.56) p.push('He waits for hands, so take the small pots.');
  if (tr.iq > 0.82) p.push('He adjusts to you. Change your rhythm.');
  if (!p.length) p.push('No glaring hole. Fight your own fight and win the small exchanges.');
  return p.slice(0, 3);
}
