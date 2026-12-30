// Between fights: your week, the phone, the rankings and the people around you.
import { app } from '../app.js';
import {
  CUPS, JOB_PAY, LIVING, PRO_AGE, STAFF, acceptCall, age, beltsOf, canDo, canTurnPro, condition, cupsAhead, dateText, declineCall, enterCup, foeCondition, foeOf, goalOf, hire, isFightWeek, layoffOf, openBout,
  movedOf, rankOf, reignsOf, retire, scoutReport, sign, spendWeek, turnPro, wages, yearOf
} from '../career/career.js';
import { bestOf, statsOf } from '../career/legacy.js';
import { ROPES, STOP, TAP, GRAPPLER_TAP, STRIKER, HANDS, AMATEUR_HANDS, KNOCKDOWN, limitFor, restFor } from '../engine/bout.js';
import { HOME_SHARE, LADDER, LAYOFF, ME, ORGS, TITLES, ageOf, byId, expected, finishes, fullName, fullRecord, ladder, onTheWayOut, orgName, orgShort, placeOf, placeWord, recordText } from '../career/world.js';
import { KIND_NOTE, artOf } from '../data/arts.js';
import { POWER_NOTE, divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { filmHtml, openFighter, openGoats, openHistory, openGreats } from './books.js';
import { openSaves } from './saves.js';
import { $, ICON, belt, beltPics, beltRow, brief, cash, endText, esc, faceBox, flag, formDots, moved, plural, ringName, toast } from './dom.js';
import { openChangelog } from './changelog.js';
import { openSettings } from './settings.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { sfx } from './sfx.js';

let go = {}; // { fight, start, fresh }
const c = () => app.career;
export const initGym = handlers => { go = handlers; };

/* ------------------------------------------------------------------ screen */

export function openGym() {
  $('start').hidden = $('ring').hidden = true;
  $('gym').hidden = false;
  draw();
  $('gym').querySelector('.scroll').scrollTop = 0;
}

const meter = (name, at, col) => `<div class="meter"><span>${name} <b class="tabular">${Math.round(at)}</b></span><i style="--at:${at};--c:${col}"></i></div>`;
const act = (id, name, sub, cls = '') => `<button class="act ${cls}" data-do="${id}" ${canDo(c(), id) ? '' : 'disabled'}><b>${name}</b><span>${sub}</span></button>`;

function draw() {
  const top = $('gym').querySelector('.scroll')?.scrollTop || 0;
  const { me } = c(), rank = rankOf(c()), belts = beltsOf(c());
  const status = c().retired ? 'Retired' : c().pro ? `<span class="nowrap">${orgShort(c().world, me.org)} ${rank ? `#${rank} ${moved(movedOf(c(), me.org, ME, rank))}` : 'champion'}</span>` : 'Amateur';
  $('gym').innerHTML = `<div class="scroll">
    <div class="topbar"><button class="out" data-do="menu">${ICON.back}Main menu</button><button class="icon-btn" data-do="settings" aria-label="Settings">${ICON.settings}</button></div>
    <header class="me">${faceBox(me, c().week, 'm', { health: 100 - c().fatigue * 0.3, guard: false })}
      <div class="about"><h2>${esc(fullName(me))}</h2><p>${me.nick ? `“${esc(me.nick)}” · ` : ''}${status}</p><p>${fullRecord(me)} · age ${age(c())}</p></div>
      <div class="money"><b class="tabular">${brief(c().money)}</b><span>${c().pro || wages(c()) ? `−${cash(wages(c()) + (c().pro ? LIVING : 0))}/wk` : 'Money'}</span></div></header>
    ${beltRow(belts)}
    ${pathBox()}
    ${c().retired ? retiredBox() : `${mainBox()}${weekBox()}`}
    <nav class="nav">${[['ranks', ICON.stats, 'Rankings'], ['goats', ICON.crown, 'GOATs'], ['history', ICON.book, 'History'], ['record', ICON.trophy, 'Record'], ['team', ICON.people, 'Team'], ['more', ICON.menu, 'More']].map(([d, i, n]) => `<button class="btn" data-do="${d}">${i}${n}</button>`).join('')}</nav>
    ${c().world.news.length ? `<p class="news-line">${esc(c().world.news[0].text)}</p>` : ''}
  </div>`;
  $('gym').querySelector('.scroll').scrollTop = top;
}

/** The way up, and what it takes from here. */
function pathBox() {
  const { me, retired } = c(), w = c().world, now = retired ? -1 : ['am', ...LADDER].indexOf(me.org), been = new Set(c().path.map(p => p.org)), won = new Set(reignsOf(c()).map(r => r.t));
  const step = (org, i) => `<li class="${i === now ? 'now' : i < now || been.has(org) || (!i && c().pro) ? 'done' : ''}" ${i === now ? 'aria-current="step"' : ''}>${won.has(org) ? belt(org) : '<i></i>'}<b>${org === 'am' ? 'Amateur' : esc(orgShort(w, org))}</b></li>`;
  return `<section class="path"><ol>${['am', ...LADDER].map(step).join('')}</ol>${retired ? '' : `<p>${esc(goalOf(c()))}</p>`}</section>`;
}

/** The next organization is on the phone. */
function callBox() {
  const { invite, me } = c();
  if (!invite) return '';
  const name = invite.org.toUpperCase(), belt = beltsOf(c()).length;
  return `<section class="card-box gold"><h3><b>The ${name} is calling</b>${plural(Math.max(1, invite.until - c().week), 'week')} to decide</h3>
    <p class="hint">${invite.org === 'ufc' ? 'They offer you one fight against a man near the bottom of the rankings. Win and impress, and you stay. Lose, and you’re back in the WFA.' : 'Better fighters from all over the world, bigger purses, and a new start near the bottom of the rankings.'}${belt ? ` You’d leave the ${esc(orgShort(c().world, me.org))} belt behind.` : ''}</p>
    <button class="btn primary" data-do="accept">Sign with the ${name}</button><button class="btn" data-do="decline">Not yet</button></section>`;
}

function mainBox() {
  if (c().fight) return fightBox();
  const off = layoffOf(c());
  const cups = cupsAhead(c());
  return `${callBox()}${canTurnPro(c()) ? `<section class="card-box gold"><h3><b>You’re old enough to turn professional</b></h3><p class="hint">The ${esc(orgName(c().world, 'nat'))} has a place for you. Longer rounds, real money, no headguard, and no way back to the amateurs.</p><button class="btn primary" data-do="pro">Turn professional</button></section>` : ''}
    ${cups.map(k => `<section class="card-box ${k.open ? 'gold' : ''}"><h3><b>${k.name}</b>in ${plural(k.weeks, 'week')}</h3><p class="hint">${k.open ? 'Three bouts, a week apart. Lose one and you’re out.' : `${k.need}.`}</p>${k.open && off <= k.weeks ? `<button class="btn" data-do="cup" data-v="${k.id}">Enter</button>` : ''}</section>`).join('')}
    <section class="card-box"><h3><b>Fight offers</b>${off > 1 ? `<span ${c().week < c().banned ? 'class="down"' : ''}>Lay-off: ${plural(off, 'week')}</span>` : `new in ${plural(Math.max(1, c().offersUntil - c().week), 'week')}`}</h3>
    <div>${c().offers.map((o, i) => offerRow(o, i)).join('')}</div></section>`;
}

/** Where a man stands in his organization, to put before his record. */
const placeIn = f => placeWord(placeOf(c().world, f.org, f.id));
const rankText = f => (f.pro ? `<b class="place tabular">${placeIn(f)}</b> ` : '');

function offerRow(o, i) {
  const f = byId(c().world, o.foe);
  return `<button class="offer" data-do="offer" data-v="${i}">${faceBox(f, c().week, 's')}<div><b>${esc(fullName(f))}</b><span>${rankText(f)}${recordText(f)} ${formDots(f.form)}</span><span>${o.rounds} rounds · ${o.weeks} wk</span>${f.pro ? `<span class="${o.titles.length ? `title ${o.titles[0]}` : o.eliminator || o.short ? 'title ufc' : 'kind'}">${beltPics(o.titles)}${o.titles.length || o.eliminator || o.short ? o.event : o.why}</span>` : ''}</div><div class="pay">${o.purse ? `<b class="tabular">${brief(o.purse)}</b>` : ''}<span>${oddsWord(f)}</span></div></button>`;
}

function oddsWord(f) {
  const e = expected(c().me.pts, f.pts);
  return e > 0.6 ? 'Favourite' : e > 0.44 ? 'Even' : e > 0.3 ? 'Underdog' : 'Long shot';
}

const conditionFacts = () => {
  const q = condition(c()), rest = restFor(c().fight.rounds);
  return `<div class="facts"><div><b class="tabular ${q.health < 98 ? 'down' : ''}">${q.health}</b><span>Health at the start</span></div><div><b class="tabular">${rest[0] + q.corner}–${rest[1] + q.corner}</b><span>Back each rest</span></div><div><b>${c().scouted[c().fight.foe] || 0}/4</b><span>Scouted</span></div></div>`;
};

function fightBox() {
  const { fight } = c(), f = foeOf(c()), left = fight.week - c().week, all = Math.max(1, fight.weeks);
  return `<section class="card-box hot"><h3><b>${beltPics(fight.titles)}${fight.event}</b>${left > 0 ? `${plural(left, 'week')} to go` : 'Fight night'}</h3>
    <button class="vs" data-do="foe">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${rankText(f)}${recordText(f)} · ${artOf(f.art).name} · age ${ageOf(f, c().week)}</span><span>${fight.rounds} rounds · ${esc(fight.venue)}${fight.purse ? ` · ${brief(fight.purse)}` : ''}</span></div></button>
    ${left > 0 ? `<div class="weeks" role="img" aria-label="${plural(left, 'week')} left">${Array.from({ length: all }, (_, i) => `<i class="${i < all - left ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    ${conditionFacts()}
    ${isFightWeek(c()) ? '<button class="btn primary" data-do="walk">Walk to the cage</button>' : ''}</section>`;
}

function weekBox() {
  if (isFightWeek(c())) return '';
  const { stamina, sharp, fatigue, fight } = c();
  const seen = fight ? c().scouted[fight.foe] || 0 : 0;
  return `<section class="card-box"><h3><b>${dateText(c().week)}</b>one action a week</h3>
    <div class="meters">${meter('Stamina', stamina, 'var(--good)')}${meter('Sharpness', sharp, 'var(--blue)')}${meter('Fatigue', fatigue, fatigue > 40 ? 'var(--bad)' : 'var(--text-2)')}</div>
    <div class="acts">${act('road', 'Conditioning', 'Stamina: more health each rest')}${act('spar', 'Sparring', c().week < c().banned ? `Doctor’s orders: not for ${plural(c().banned - c().week, 'week')}` : 'Sharpness: more health at the start')}
      ${act('film', 'Study film', fight ? (seen >= 4 ? 'You know all there is' : `Learn how ${esc(foeOf(c()).last)} plays`) : 'Needs a signed fight')}${act('rest', 'Rest', 'Less fatigue')}
      ${act('work', 'Work a job', `Earn ${cash(JOB_PAY)}`, 'wide')}</div></section>`;
}

function retiredBox() {
  const { me, medals, earned } = c(), reigns = reignsOf(c()), best = bestOf(me), top = reigns.some(r => r.t === 'ufc');
  return `<section class="card-box gold"><h3><b>${top ? 'A UFC champion' : reigns.length ? 'A champion' : 'A good career'}</b></h3>
    <div class="facts"><div><b>${recordText(me)}</b><span>${me.ko} KO, ${me.sub} sub</span></div><div><b>${best ? `${orgShort(c().world, best[0])} ${placeWord(best[1])}` : '–'}</b><span>Best ranking</span></div><div><b>${brief(earned)}</b><span>Earned</span></div>
    <div><b>${reigns.length}</b><span>Titles won</span></div><div><b>${reigns.reduce((n, r) => n + r.def, 0)}</b><span>Defences</span></div><div><b>${medals.length}</b><span>Medals</span></div></div>
    <button class="btn" data-do="goats">Your place among the greatest</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn primary" data-do="again">Start a new career</button></section>`;
}

/* ----------------------------------------------------------------- actions */

const ACT = {
  offer: v => openOffer(Number(v)),
  foe: () => openFighter(c().fight.foe),
  cup: v => { if (enterCup(c(), v)) { app.save(); toast('You’re in the draw'); draw(); } },
  pro: () => openSheet({
    title: 'Turn professional?',
    render: () => `<p>You leave the amateurs with ${fullRecord(c().me)}${c().medals.length ? ` and ${plural(c().medals.length, 'medal')}` : ''}. You join the ${esc(orgName(c().world, 'nat'))} near the bottom, at 0–0. Medals bring a signing bonus and a slightly better place.</p><p class="muted">Living costs ${cash(LIVING)} a week from now on.</p><button class="btn primary" data-do="yes">Sign the papers</button><button class="btn" data-close>Not yet</button>`,
    on: { yes: () => { const bonus = turnPro(c()); app.save(); closeSheet(); sfx.bell(3); toast(`Professional. Signing bonus ${cash(bonus)}`); draw(); } }
  }),
  accept: () => { const { org } = c().invite; if (!acceptCall(c())) return; app.save(); sfx.bell(3); draw(); toast(org === 'ufc' ? 'Welcome to the UFC. Now show them.' : 'Welcome to the WFA. You start near the bottom.', 4000); },
  decline: () => { declineCall(c()); app.save(); draw(); toast('They’ll call again if you keep winning'); },
  walk: () => { openBout(c()); app.save(); go.fight(true); },
  goats: openGoats, greats: openGreats, history: openHistory, ranks: openRanks, record: openRecord, team: openTeam, more: openMore, settings: () => openSettings(), menu: () => go.start(),
  again: () => go.fresh()
};
for (const id of ['road', 'spar', 'film', 'rest', 'work']) ACT[id] = () => {
  const out = spendWeek(c(), id);
  if (!out.length) return;
  app.save();
  sfx.tick();
  draw();
  toast(out.join(' · '));
};

export function bindGym() {
  $('gym').addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) ACT[b.dataset.do]?.(b.dataset.v);
  });
}

/* ------------------------------------------------------------------ sheets */

const upper = s => s[0].toUpperCase() + s.slice(1);

function openOffer(i) {
  const o = c().offers[i], f = byId(c().world, o.foe), camp = foeCondition(f, o.short), art = artOf(f.art);
  const early = o.weeks < layoffOf(c()), mine = rankOf(c()), his = f.pro ? placeOf(c().world, f.org, f.id) : null;
  const stake = !f.pro ? '' : o.titles.length ? (mine === 0 ? 'Win and you keep the belt. Lose and he takes it.' : 'Win and the belt is yours.') : o.eliminator ? 'Lose and it’s back in the queue.' : his < mine ? `Win and you take his place at #${his}. Lose and you drop.` : `Win and you keep #${mine}, or gain one. Lose and he takes your place.`;
  openSheet({
    title: o.event,
    render: () => `<div class="vs">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${NATIONS[f.country].name} · age ${ageOf(f, c().week)}</span><span>${fullRecord(f)}</span><span>${rankText(f)}${art.name} ${formDots(f.form)}</span></div></div>
      <div class="facts"><div><b>${o.rounds}</b><span>Rounds</span></div><div><b>${plural(o.weeks, 'week')}</b><span>To prepare</span></div><div><b>${o.purse ? brief(o.purse) : 'None'}</b><span>${o.purse ? 'Purse, twice if you win' : 'Purse'}</span></div></div>
      ${o.why ? `<div class="message ${o.titles.length ? 'gold' : ''}">${o.titles.length ? beltPics(o.titles) : ''}<b>${esc(o.why)}.</b> ${stake}</div>` : ''}
      <div class="list"><div>${esc(o.venue)}</div><div>${{ Favourite: 'You’d be the favourite', Even: 'An even fight', Underdog: 'You’d be the underdog', 'Long shot': 'Almost nobody gives you a chance' }[oddsWord(f)]}. He’ll start with about ${camp.health} health.</div><div class="muted">${KIND_NOTE[art.kind]}</div></div>
      ${filmHtml(f, c().scouted[f.id] || 0)}
      <button class="btn primary pinned" data-do="sign" ${early ? 'disabled' : ''}>${early ? `You can fight again in ${plural(layoffOf(c()), 'week')}` : 'Sign the fight'}</button>`,
    on: { sign: () => { if (!sign(c(), o)) return; app.save(); closeSheet(); sfx.bell(); draw(); $('gym').querySelector('.scroll').scrollTop = 0; } }
  });
}

/* The rankings of all three organizations, what just happened in them, and who came and went. */
let org = null;
const why = x => (x.title ? `<em class="${org}">${x.vacant ? 'Vacant title' : x.won ? 'New champion' : 'Title defence'}</em>` : x.eliminator ? '<em class="ufc">Contender fight</em>' : '');
export function openRanks(at = null) {
  const w = c().world;
  org = at || org || (c().pro ? c().me.org : 'nat');
  openSheet({
    title: divisionOf(c().division).name, full: true,
    render: () => {
      const all = ladder(w, org, c().me), o = w.orgs[org], top = o.champ ? 0 : 1, home = all.filter(f => f.country === w.country).length;
      const row = (f, i) => {
        const place = i + top, note = o.next === f.id ? '<em class="ufc">Next title shot</em>' : !place ? `<em class="${org}">Champion</em>` : onTheWayOut(w, f) || (f.run === -2 && org !== 'nat') ? '<span class="down">Fighting for his job</span>' : !f.n ? 'New here' : f.nick ? `“${esc(f.nick)}”` : artOf(f.art).name;
        return `<button class="table-row ${f.id === ME ? 'you' : ''}" data-do="foe" data-v="${f.id}"><b class="tabular">${place ? place : belt(org)}${moved(movedOf(c(), org, f.id, place))}</b><span>${flag(f.country)} ${esc(fullName(f))}<small>${note} · ${ageOf(f, c().week)}</small></span><span class="tabular">${recordText(f)}<small>${formDots(f.form) || `${finishes(f)} early`}</small></span></button>`;
      };
      const line = x => `<button class="table-row bout" data-do="foe" data-v="${x.a}"><span><b>${esc(x.names[0])}</b> <span class="muted">${placeWord(x.at[0])}</span> ${x.method === 'Draw' ? 'and' : 'beat'} <b>${esc(x.names[1])}</b> <span class="muted">${placeWord(x.at[1])}</span><small>${why(x) ? `${why(x)} · ` : ''}${dateText(x.week)}</small></span><span class="muted">${endText(x)}</span></button>`;
      return `<div class="seg">${LADDER.map(k => `<button data-do="org" data-v="${k}" aria-pressed="${k === org}">${belt(k)}<br>${esc(orgShort(w, k))}</button>`).join('')}</div>
        <p class="hint">${esc(orgName(w, org))} · ${all.length} fighters${org === 'nat' ? `, ${home} from ${NATIONS[w.country].name}` : ''}. Arrows show moves in the last four weeks.</p>
        ${o.champ ? '' : '<div class="message">The belt is vacant. The two best men will fight for it.</div>'}
        <div>${all.map(row).join('')}</div>
        <div class="group"><h3>Latest fights</h3><div>${w.recent[org].map(line).join('') || '<p class="hint">None yet.</p>'}</div></div>
        <div class="group"><h3>Coming and going</h3><div class="list">${w.moves[org].map(m => `<div>${flag(m.country)} ${esc(m.name)}, <span class="muted">${esc(m.how)} · ${dateText(m.week)}</span></div>`).join('') || '<div class="muted">Nobody lately.</div>'}</div></div>`;
    },
    on: { org: v => { org = v; refreshSheet(true); }, foe: v => openFighter(v, () => openRanks(org)) }
  });
}

function openRecord() {
  const { history, medals, me, amateur, earned } = c(), reigns = reignsOf(c()), w = c().world;
  openSheet({
    title: 'Record',
    render: () => `<div class="facts"><div><b>${recordText(me)}</b><span>${c().pro ? 'Professional' : 'Amateur'}</span></div><div><b>${me.ko} / ${me.sub}</b><span>KO / submissions</span></div><div><b>${amateur ? recordText(amateur) : brief(earned)}</b><span>${amateur ? 'As an amateur' : 'Earned'}</span></div></div>
      ${reigns.length ? `<div class="group"><h3>Titles</h3><div class="list">${reigns.map(r => `<div>${belt(r.t)}${esc(orgShort(w, r.t))} champion, ${yearOf(r.from)}${r.to === null ? ' to today' : yearOf(r.to) !== yearOf(r.from) ? ` to ${yearOf(r.to)}` : ''} <span class="muted">${plural(r.def, 'defence')}</span></div>`).join('')}</div></div>` : ''}
      ${c().path.length ? `<div class="group"><h3>The way here</h3><div class="list">${c().path.map((p, i, all) => `<div>${i && LADDER.indexOf(p.org) < LADDER.indexOf(all[i - 1].org) ? 'Back to the' : i ? 'Signed by the' : 'Turned professional with the'} ${esc(orgName(w, p.org))} <span class="muted">${dateText(p.week)}</span></div>`).join('')}</div></div>` : ''}
      ${medals.length ? `<div class="group"><h3>Medals</h3><div class="list">${medals.map(m => `<div>${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[m.medal]} ${CUPS[m.cup].name}, ${yearOf(m.year * 52)}</div>`).join('')}</div></div>` : ''}
      <div class="group"><h3>Fights</h3><div>${history.map(h => `<button class="table-row" data-do="foe" data-v="${h.foe}"><b class="${h.result}">${h.result}</b><span>${flag(h.country)} ${esc(h.name)}<small>${beltPics(h.titles)}${h.pro ? `${esc(orgShort(w, h.org))} · ` : ''}${h.event}<br>${h.hold ? `${h.hold} · ` : ''}${dateText(h.week)}</small></span><span>${h.method === 'Decision' ? h.totals.join('–') : endText(h)}</span></button>`).join('') || '<p class="hint">No fights yet.</p>'}</div></div>`,
    on: { foe: v => openFighter(v, openRecord) }
  });
}

function openTeam() {
  openSheet({
    title: 'Your team',
    render: () => `<p class="hint">Wages go out every week. You have ${cash(c().money)}; hiring needs four weeks’ pay in hand.</p><div>${Object.entries(STAFF).map(([k, s]) => {
      const at = c().staff[k];
      return `<div class="staff"><b>${s.name}</b><span class="tabular">${at ? `${cash(s.wage[at])}/wk` : ''}</span><p>${s.what(at || 1)}${at ? '' : ' to start with'}</p><div class="seg">${s.wage.map((w, i) => `<button data-do="hire" data-v="${k}:${i}" aria-pressed="${i === at}" ${i > at && c().money < w * 4 ? 'disabled' : ''}>${i ? `${brief(w)}/wk` : 'Nobody'}</button>`).join('')}</div></div>`;
    }).join('')}</div>`,
    on: { hire: v => { const [k, n] = v.split(':'); if (hire(c(), k, Number(n))) { app.save(); refreshSheet(); draw(); } } }
  });
}

const RULES = `<div class="list">
  <div><b>Your chips are your health.</b> You start around 100, and it only goes down: lose a hand and you lose what you put in, win one and only he is hurt.</div>
  <div><b>A round is ${HANDS} hands,</b> ${AMATEUR_HANDS} for amateurs. Fights go three rounds, title fights five, and so do contender fights in the UFC. Whoever does more damage wins the round 10–9.</div>
  <div><b>One hand can only cost so much:</b> ${limitFor(3)} health in a three-round fight, ${limitFor(5)} over five.</div>
  <div><b>Knockdown:</b> lose ${KNOCKDOWN} or more in one hand and you go down, which costs another point if you lose the round. There is no count here. Go down with ${STOP} health left or less, and the referee stops it.</div>
  <div><b>Submission:</b> lose a showdown to a straight or better with ${TAP} health left or less, and you tap.</div>
  <div><b>Strikers</b> need ${STRIKER.knockdown} for a knockdown, and the referee steps in at ${STRIKER.stop}. <b>Grapplers</b> get the tap at ${GRAPPLER_TAP}. Both go for you and for him.</div>
  <div><b>Don’t back off all night.</b> Fold before the flop twice in a row and you’re against the cage: it costs ${ROPES.slice(1).join(', then ')} extra health each time, until you play a hand. Your corner also gives you less back.</div>
  <div><b>Between rounds</b> each corner gives back ${restFor(3).join(' to ')} health, ${restFor(5).join(' to ')} in a five-rounder, plus stamina and cutman, and more if you’re badly hurt. Never above what you started with.</div>
  <div><b>After the last round</b> the points decide. If they’re level, whoever did more damage wins.</div>
  <div><b>Heavier men hit harder:</b> bigger blinds, more finishes.</div>
  <div><b>Rankings:</b> beat a man above you and you take his place. Beat one below and you’ve defended yours. Losing costs places, more so when you were finished or keep losing.</div>
  <div><b>Title shots</b> go to whoever wins a number one contender fight in the top five, or to the first in the rankings on a run of wins. The champion waits half a year for you.</div>
  <div><b>The way up:</b> amateur at 16, your national league from ${PRO_AGE} (about ${Math.round(HOME_SHARE * 100)}% of it from your country), then the WFA, then the UFC. The WFA calls men who win in the national league. The UFC wants a WFA champion who has defended his belt; now and then it takes a contender on a long run.</div>
  <div><b>Your first UFC fight is a trial.</b> A finish or a clear decision gets you a contract. A close one gets you a second chance.</div>
  <div><b>Three defeats in a row</b> in the WFA or UFC and you’re released, one step down.</div>
  <div><b>Everyone rests after a fight:</b> at least ${LAYOFF.bout} weeks, ${LAYOFF.tapped} after a submission, ${LAYOFF.stopped} after being stopped. You can sign your next fight and train for it in the meantime. A champion who stays away for more than a year is stripped.</div></div>`;
export const openRules = () => openSheet({ title: 'The rules', render: () => RULES });

function openMore() {
  openSheet({
    title: 'More',
    render: () => `<button class="btn" data-do="settings">Settings</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn" data-do="saves">Saved game: move to another device</button><button class="btn" data-do="rules">The rules</button><button class="btn" data-do="news">What’s new</button>
      ${c().pro && !c().retired && !c().fight ? '<button class="btn" data-do="retire">Retire from fighting</button>' : ''}
      <button class="btn danger" data-do="erase">Delete this career</button>`,
    on: {
      settings: () => openSettings({ back: openMore }), news: openChangelog, rules: openRules, saves: openSaves, greats: openGreats,
      retire: () => confirm('Retire?', `You finish with ${fullRecord(c().me)}. There’s no comeback.`, 'Retire', () => { retire(c()); app.save(); draw(); }),
      erase: () => confirm('Delete this career?', c().retired && app.greats.some(g => g.id === c().id) ? `The world he fought in will be gone. ${fullName(c().me)} stays among your greatest fighters.` : `${fullName(c().me)} and everything he has done will be gone. Only retired fighters are kept among your greatest.`, 'Delete', () => { app.erase(); go.start(); })
    }
  });
}

export function confirm(title, text, yes, fn) {
  openSheet({ title, render: () => `<p>${esc(text)}</p><button class="btn primary" data-close>Go back</button><button class="btn danger" data-do="yes">${yes}</button>`, on: { yes: () => { closeSheet(); fn(); } } });
}
