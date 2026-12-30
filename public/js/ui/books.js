// The history of the division: the GOAT ladder, the title lineages, the record
// book, the yearbooks, and one page for everyone who ever fought here.
import { app } from '../app.js';
import { CUPS, age, beltsOf, dateText, scoutReport, yearOf } from '../career/career.js';
import { rankGreats } from '../career/greats.js';
import { divisionOf } from '../data/divisions.js';
import { FORMULA, boutsOf, countryTable, everyone, firstYear, goatRows, goats, ledger, lineage, personOf, recordBook, statsOf, yearbook } from '../career/legacy.js';
import { LADDER, ME, TITLES, YEAR, ageOf, finishText, finishes, fullName, fullRecord, orgName, orgShort, placeOf, placeWord, recordText } from '../career/world.js';
import { artOf } from '../data/arts.js';
import { NATIONS } from '../data/nations.js';
import { hash, holdFor, styleOf, temperOf } from '../engine/people.js';
import { belt as beltPic, beltRow, brief, endText, formDots, esc, faceBox, flag, plural, toast } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

const c = () => app.career;
const many = n => n.toLocaleString('en-US');
const name = f => (f.first ? fullName(f) : f.last);
const span = (a, b) => (yearOf(a) === yearOf(b) ? `${yearOf(a)}` : `${yearOf(a)}–${yearOf(b)}`);
const recordOf = fullRecord;
/** For the narrow column on the right: finishes under the record. */
const recordCol = s => `${recordText(s)}<small>${finishText(s)}</small>`;
const amateurCell = text => { return [text.split(', ')[0], 'As an amateur']; };
const seg = (id, at, list) => `<div class="seg tight">${list.map(([k, n]) => `<button data-do="${id}" data-v="${k}" aria-pressed="${k === at}">${n}</button>`).join('')}</div>`;
const row = (id, lead, f, small, right, cls = '') => `<button class="table-row ${id === ME ? 'you' : ''} ${cls}" data-do="who" data-v="${id}"><b class="tabular">${lead}</b><span>${flag(f.country)} ${esc(name(f))}<small>${small}</small></span><span class="tabular">${right}</span></button>`;
const nobody = id => ({ first: '', last: 'Unknown', country: c().me.country, id });
const who = id => ledger(c()).get(id)?.f || personOf(c(), id) || nobody(id);

/** Belts won, each with how often. */
const beltLine = s => [...LADDER].reverse().filter(t => s[t].won).map(t => `<span class="won">${beltPic(t)}${s[t].won}×</span>`).join(' ');
/** National leagues differ by country, and yours is the one these books are about. */
const league = org => esc(orgShort(c().world, org));
const bestText = b => (b ? `${b[0] === 'nat' ? 'Nat.' : b[0].toUpperCase()} ${placeWord(b[1])}` : '–');

export const filmHtml = (f, level) => {
  const got = scoutReport(f, level);
  return `<div class="film stack">${got.map(x => `<div><b>${x.title}</b>${x.text ? `<p>${esc(x.text)}</p>` : `<div class="facts">${x.stats.map(([k, v]) => `<div><b class="tabular">${v}</b><span>${k}</span></div>`).join('')}</div>`}</div>`).join('')}</div>
    ${level < 4 ? `<p class="hint">${level ? 'Study more film to learn the rest.' : 'You know nothing about how he plays. Study film once the fight is signed.'}</p>` : ''}`;
};

/* --------------------------------------------------------------- one fighter */

const facts = list => `<div class="facts">${list.map(([v, n]) => `<div><b class="tabular">${v}</b><span>${n}</span></div>`).join('')}</div>`;
const statFacts = (s, amateur, place = 'All time') => facts([[`#${s.place}`, place], [s.pts, 'GOAT points'], [bestText(s.best), 'Best ranking'],
  [`${Math.round(s.w / s.n * 100)}%`, 'Fights won'], [s.w ? `${Math.round((s.ko + s.sub) / s.w * 100)}%` : '–', 'Wins by finish'], [s.stopped, 'Times finished'],
  [s.streak, 'Best streak'], [`${s.titleW}–${s.titleL}`, 'Title fights'], [s.champs, 'UFC champs beaten'],
  [many(s.rounds), 'Rounds fought'], [s.first === null ? '–' : span(s.first, s.last), 'Years'], amateurCell(amateur || '–')]);
const reignList = reigns => (reigns.length ? `<div class="group"><h3>Titles</h3><div class="list">${reigns.map(r => `<div>${beltPic(r.t)}${TITLES[r.t]} champion, ${r.to === null ? `${yearOf(r.from)} to today` : span(r.from, r.to)} <span class="muted">· ${plural(r.def, 'defence')}</span></div>`).join('')}</div></div>` : '');
const pointList = s => `<div class="group"><h3>GOAT points<span>${s.pts}</span></h3>${sums(goatRows(s))}</div>`;
const boutCells = (x, foe, hold) => `<b class="${x.result}">${x.result}</b><span>${foe}<small>${x.title ? `${beltPic(x.title)}<em class="${x.title}">${TITLES[x.title]} title${x.defence ? ' defence' : ''}</em>` : `${TITLES[x.org]}${x.eliminator ? ', contender fight' : ''}`}${hold ? ` · ${hold}` : ''} · ${dateText(x.week)}</small></span><span class="muted">${endText(x)}</span>`;

export function openFighter(id, back = null) {
  const f = personOf(c(), id);
  if (!f) return toast('Nobody kept his papers');
  const s = statsOf(c(), id), me = id === ME, belts = f.past ? [] : beltsOf(c(), id), at = f.past ? f.end : c().week;
  const met = me ? [] : c().history.filter(h => h.foe === id), bouts = f.pro ? boutsOf(c(), id) : [], reigns = c().world.past.reigns.filter(r => r.id === id);
  let all = false;
  const boutRow = x => `<button class="table-row" data-do="who" data-v="${x.foe}">${boutCells(x, esc(name(who(x.foe))), x.method === 'Submission' ? holdFor(x.week, id, x.foe) : '')}</button>`;
  openSheet({
    title: name(f), back,
    render: () => `<div class="vs">${faceBox(f, at, 'm', { guard: !f.pro })}<div><b>${f.nick ? `“${esc(f.nick)}”` : esc(f.last)}</b><span>${flag(f.country)} ${esc(f.city || NATIONS[f.country].name)} · ${f.past ? `born ${yearOf(f.born)}` : `age ${me ? age(c()) : ageOf(f, c().week)}`}</span><span>${recordOf(s || f)}</span><span>${artOf(f.art).name}${f.past ? ` · ${f.why === 'cut' ? 'released' : 'retired'} ${yearOf(f.end)}` : c().retired && me ? ' · retired' : f.pro ? ` · ${league(f.org)} ${placeWord(placeOf(c().world, f.org, id))}` : ' · amateur'} ${formDots(f.form)}</span></div></div>
      ${beltRow(belts)}
      ${met.length ? `<div class="message">You’ve met ${met.length === 1 ? 'once' : `${met.length} times`}: ${met.map(h => `<span class="${{ W: 'up', L: 'down', D: '' }[h.result]}">${{ W: 'won', L: 'lost', D: 'drew' }[h.result]}</span>`).join(', ')}</div>` : ''}
      ${s ? statFacts(s, f.am || (me && c().amateur ? fullRecord(c().amateur) : '')) : ''}
      ${reignList(reigns)}
      ${me ? '' : f.past ? (f.style ? `<div class="film stack"><div><b>${styleOf(f.style).name}</b><p>${esc(styleOf(f.style).desc)} ${temperOf(f.temper).name} by nature.</p></div></div>` : '') : filmHtml(f, c().scouted[id] || 0)}
      ${s ? pointList(s) : ''}
      ${bouts.length ? `<div class="group"><h3>Fights<span>${bouts.length}</span></h3><div>${bouts.slice(0, all ? undefined : 15).map(boutRow).join('')}</div>${!all && bouts.length > 15 ? `<button class="btn" data-do="all">Show all ${bouts.length}</button>` : ''}${f.base ? '<p class="hint">${recordText({ w: f.base[0], l: f.base[1], d: f.base[2] })} before he came here, in the leagues of other countries.</p>' : ''}</div>` : ''}`,
    on: { all: () => { all = true; refreshSheet(); }, who: v => openFighter(v, () => openFighter(id, back)) }
  });
}

const each = n => `${n < 0 ? '−' : ''}${Math.abs(n)}`;
const sums = rows => `<div class="sums tabular">${rows.map(x => `<span>${x.name}</span><span>${x.n} × ${each(x.each)}</span><b>${each(Math.round(x.pts * 10) / 10)}</b>`).join('')}</div>`;

/* ----------------------------------------------------------------- the GOATs */

const openFormula = back => openSheet({
  title: 'How the points work', back,
  render: () => `<p>Every professional career is added up the same way, yours included.</p><div class="sums two-col tabular">${FORMULA.map(x => `<span>${x.name}</span><b>${x.each > 0 ? '+' : ''}${each(x.each)}</b>`).join('')}</div><p class="hint">Points for each one. Amateur fights don’t count.</p>`
});

let ladder = 'all';
export function openGoats() {
  const line = s => row(s.id, s.place, s.f, `${span(s.first ?? c().week, s.last ?? c().week)} · ${recordOf(s)}${beltLine(s) ? `<br>${beltLine(s)}` : ''}`, s.pts);
  openSheet({
    title: 'Greatest of all time', full: true,
    render: () => {
      const all = goats(c()), list = ladder === 'all' ? all : all.filter(s => !s.f.past && !(s.id === ME && c().retired)), me = list.findIndex(s => s.id === ME);
      const podium = list.slice(0, 3);
      return `${seg('ladder', ladder, [['all', 'All time'], ['now', 'Still fighting']])}
        <div class="podium">${podium.map(s => `<button data-do="who" data-v="${s.id}">${faceBox(s.f, s.f.past ? Math.round((s.first + s.last) / 2) : c().week, 'm', { guard: false })}<b>${esc(s.f.last)}</b><span class="tabular">${s.pts} pts</span></button>`).join('')}</div>
        <button class="btn" data-do="formula">How the points work</button>
        ${me < 0 ? `<p class="hint">${c().pro ? 'You join the ladder with your first professional fight.' : 'Amateur fights don’t count. You join the ladder with your first professional fight.'}</p>` : ''}
        <div>${list.slice(0, 100).map(line).join('')}${me >= 100 ? `<p class="news-line">···</p>${list.slice(me - 1, me + 2).map(line).join('')}` : ''}</div>`;
    },
    on: {
      ladder: v => { ladder = v; refreshSheet(); }, who: v => openFighter(v, openGoats),
      formula: () => openFormula(openGoats)
    }
  });
}

/* --------------------------------------------------------------- the history */

let tab = 'titles', belt = 'ufc', query = '';
const lasted = r => { const weeks = (r.to ?? c().week) - r.from; return weeks >= YEAR ? `${(weeks / YEAR).toFixed(1)} yrs` : `${weeks} wk`; };

const TABS = {
  titles: () => {
    const reigns = lineage(c(), belt);
    return `${seg('belt', belt, [...LADDER].reverse().map(t => [t, `${beltPic(t)}<br>${league(t)}`]))}
      <p class="hint">${esc(orgName(c().world, belt))}: ${plural(reigns.length, 'reign')}, ${new Set(reigns.map(r => r.id)).size} champions.</p>
      <div>${reigns.map((r, i) => row(r.id, reigns.length - i, who(r.id), `${r.to === null ? `${yearOf(r.from)} to today` : span(r.from, r.to)} · ${plural(r.def, 'defence')}`, lasted(r))).join('')}</div>`;
  },
  records: () => recordBook(c()).map(([title, list, write = String]) => `<div class="group"><h3>${title}</h3><div>${list.map((x, i) => row(x.s.id, i + 1, x.s.f, `${span(x.s.first ?? 0, x.s.last ?? 0)} · ${recordOf(x.s)}`, write(x.v))).join('')}</div></div>`).join(''),
  years: () => `<div>${years().map(y => { const top = y.champs.find(x => x.t === 'ufc'); return `<button class="table-row year" data-do="year" data-v="${y.year}"><b class="tabular">${y.year}</b><span>${top ? `${flag(who(top.id).country)} ${esc(name(who(top.id)))}` : 'No UFC champion'}<small>${y.best ? `Fighter of the year: ${esc(name(who(y.best.id)))}` : 'A new year'}</small></span><span class="muted tabular">${y.n}</span></button>`; }).join('')}</div>`,
  nations: () => `<p class="hint">UFC champions, UFC titles won, and professionals so far.</p><div>${countryTable(c()).map((x, i) => `<div class="table-row nation"><b class="tabular">${i + 1}</b><span>${flag(x.country)} ${NATIONS[x.country].name}<small>${plural(x.titles, 'UFC title')} · ${plural(x.def, 'defence')} · ${many(x.w)} UFC wins</small></span><span class="tabular">${plural(x.champs, 'champion')}<small>${x.men} fighters</small></span></div>`).join('')}</div>`,
  people: () => `<input class="field" type="search" data-in="query" placeholder="Name, nickname or country" aria-label="Search fighters" value="${esc(query)}"><div id="found">${found()}</div>`
};

function years() {
  const map = ledger(c());
  if (!map.years) {
    map.years = [];
    for (let y = yearOf(c().week); y >= firstYear(c()); y--) map.years.push(yearbook(c(), y));
  }
  return map.years;
}

function found() {
  const q = query.trim().toLowerCase(), all = goats(c());
  const hits = q ? all.filter(s => `${name(s.f)} ${s.f.nick} ${NATIONS[s.f.country].name}`.toLowerCase().includes(q)) : all;
  return `<p class="hint">${plural(hits.length, 'fighter')}${hits.length > 60 ? ', the best 60 shown' : ''}</p>${hits.slice(0, 60).map(s => row(s.id, s.place, s.f, `${span(s.first ?? 0, s.last ?? 0)}${s.f.nick ? ` · “${esc(s.f.nick)}”` : ''}`, recordCol(s))).join('')}`;
}

export function openHistory() {
  const { past } = c().world;
  openSheet({
    title: 'History', full: true,
    render: () => `<div class="facts"><div><b>${firstYear(c())}</b><span>Founded</span></div><div><b class="tabular">${many(past.fights.length / 4)}</b><span>Fights</span></div><div><b class="tabular">${many(everyone(c()).length)}</b><span>Professionals</span></div></div>
      ${seg('tab', tab, [['titles', 'Titles'], ['records', 'Records'], ['years', 'Years'], ['nations', 'Nations'], ['people', 'People']])}
      ${TABS[tab]()}`,
    on: {
      tab: v => { tab = v; refreshSheet(true); }, belt: v => { belt = v; refreshSheet(); },
      who: v => openFighter(v, openHistory), year: v => openYear(Number(v), openHistory)
    },
    input: { query: v => { query = v; document.getElementById('found').innerHTML = found(); } }
  });
}

/** Where a title fight was held follows from the fight itself, so it needn't be saved. Yours are in your own record. */
function whereAt(x) {
  if (x.a === ME || x.b === ME) return '';
  const h = k => hash(`${k}:${x.week}${x.a}${x.b}`), n = NATIONS[who(x.held === 2 ? x.b : x.a).country], halls = n.venues[{ nat: 1, wfa: 2, ufc: 3 }[x.org]];
  return ` · ${n.cities[Math.floor(h('city') * n.cities.length)]}, ${halls[Math.floor(h('hall') * halls.length)]}`;
}

export function openYear(year, back) {
  const y = years().find(x => x.year === year), rank = { ufc: 0, wfa: 1, nat: 2 };
  const again = () => openYear(year, back);
  const how = x => ({ Decision: 'by decision', KO: `KO ${x.round}`, TKO: `TKO ${x.round}`, Submission: `${holdFor(x.week, x.a, x.b).toLowerCase()} ${x.round}`, Draw: 'draw' })[x.method];
  openSheet({
    title: String(year), back, full: true,
    render: () => `<div class="facts"><div><b>${y.n}</b><span>Fights</span></div><div><b>${y.n ? Math.round(y.early / y.n * 100) : 0}%</b><span>Ended early</span></div><div><b>${y.titles.length}</b><span>Title fights</span></div></div>
      ${y.best ? `<div class="group"><h3>Fighter of the year</h3><button class="vs" data-do="who" data-v="${y.best.id}">${faceBox(who(y.best.id), (year - yearOf(0)) * YEAR, 'm', { guard: false })}<div><b>${esc(name(who(y.best.id)))}</b><span>${flag(who(y.best.id).country)} ${plural(y.best.w, 'win')}, ${y.best.l === 1 ? '1 loss' : `${y.best.l} losses`}, ${y.best.early} early</span></div></button></div>` : ''}
      <div class="group"><h3>${year === yearOf(c().week) ? 'Champions now' : 'Champions at the end of the year'}</h3><div>${y.champs.map(x => row(x.id, beltPic(x.t), who(x.id), `${esc(orgName(c().world, x.t))} champion`, '')).join('') || '<p class="hint">No champions yet.</p>'}</div></div>
      ${y.titles.length ? `<div class="group"><h3>Title fights</h3><div class="list">${[...y.titles].sort((a, b) => rank[a.title] - rank[b.title]).map(x => `<div><b>${esc(name(who(x.a)))}</b> ${x.method === 'Draw' ? 'and' : 'beat'} <b>${esc(name(who(x.b)))}</b>, ${how(x)}<br><span class="muted">${beltPic(x.title)}${TITLES[x.title]}${x.method === 'Draw' || x.held === 1 ? ', kept' : ', new champion'}${whereAt(x)}</span></div>`).join('')}</div></div>` : ''}
      ${y.left.length ? `<div class="group"><h3>Champions who retired</h3><div>${y.left.map(id => { const s = statsOf(c(), id); return row(id, `#${s.place}`, s.f, beltLine(s), recordCol(s)); }).join('')}</div></div>` : ''}`,
    on: { who: v => openFighter(v, again) }
  });
}

/* ----------------------------------------------------- the fighters you were */

export function openGreats() {
  const list = rankGreats(app.greats), face = (g, size) => faceBox(g.me, Math.round((g.stats.first + g.stats.last) / 2), size, { guard: false });
  const total = key => list.reduce((n, g) => n + key(g.stats), 0);
  openSheet({
    title: 'Your greatest fighters', full: true,
    render: () => (list.length ? `${facts([[list.length, 'Retired'], [`${total(s => s.w)}–${total(s => s.l)}${total(s => s.d) ? `–${total(s => s.d)}` : ''}`, `Together, ${total(finishes)} finishes`], [total(s => s.ufc.won), 'UFC titles']])}
      <div class="podium">${list.slice(0, 3).map(g => `<button data-do="great" data-v="${g.rank}">${face(g, 'm')}<b>${esc(g.me.last)}</b><span class="tabular">${g.pts} pts</span></button>`).join('')}</div>
      <button class="btn" data-do="formula">How the points work</button>
      <div>${list.map(g => `<button class="table-row" data-do="great" data-v="${g.rank}"><b class="tabular">${g.rank}</b><span>${flag(g.me.country)} ${esc(fullName(g.me))}<small>${span(g.stats.first, g.stats.last)} · ${recordOf(g.stats)}<br>${divisionOf(g.division).name}${beltLine(g.stats) ? `<br>${beltLine(g.stats)}` : ''}</small></span><span class="tabular">${g.pts}</span></button>`).join('')}</div>`
      : '<p>Nobody here yet. When a fighter of yours retires, he gets his place in this table, with his record, titles and every fight.</p><p class="hint">He stays here when you start a new career. He needs at least one professional fight.</p>'),
    on: { great: v => openGreat(list[v - 1]), formula: () => openFormula(openGreats) }
  });
}

function openGreat(g) {
  const { me, bouts } = g, s = { ...g.stats, pts: g.pts, place: g.place };
  let all = false;
  openSheet({
    title: fullName(me), back: openGreats,
    render: () => `<div class="vs">${faceBox(me, g.week, 'm', { guard: false })}<div><b>${me.nick ? `“${esc(me.nick)}”` : esc(me.last)}</b><span>${flag(me.country)} ${NATIONS[me.country].name} · ${divisionOf(g.division).name}</span><span>${recordOf(s)} · retired at ${g.age}</span></div></div>
      ${statFacts(s, g.amateur ? fullRecord(g.amateur) : '', `All time, of ${many(g.of)}`)}
      ${facts([[`#${g.rank}`, 'Among yours'], [brief(g.earned), 'Earned'], [g.medals.length, 'Medals']])}
      ${reignList(g.reigns)}
      ${g.medals.length ? `<div class="group"><h3>Medals</h3><div class="list">${g.medals.map(m => `<div>${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[m.medal]} ${CUPS[m.cup]?.name || ''}, ${yearOf(m.year * YEAR)}</div>`).join('')}</div></div>` : ''}
      ${pointList(s)}
      <div class="group"><h3>Fights<span>${bouts.length}</span></h3><div>${bouts.slice(0, all ? undefined : 15).map(x => `<div class="table-row">${boutCells(x, `${flag(x.country)} ${esc(x.name)}`, x.hold)}</div>`).join('')}</div>${!all && bouts.length > 15 ? `<button class="btn" data-do="all">Show all ${bouts.length}</button>` : ''}</div>`,
    on: { all: () => { all = true; refreshSheet(); } }
  });
}
