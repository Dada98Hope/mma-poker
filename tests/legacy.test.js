import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBout, createCareer, isFightWeek, openBout, sign, spendWeek, turnPro, yearOf } from '../public/js/career/career.js';
import { FORMULA, bestOf, boutsOf, countryTable, everyone, goats, ledger, lineage, personOf, recordBook, statsOf, yearbook } from '../public/js/career/legacy.js';
import { LADDER, ME, ORGS, YEAR, crown, createWorld, fullName, isEarly, unpack } from '../public/js/career/world.js';
import { ARTS, HOME_ART } from '../public/js/data/arts.js';
import { leagueOf } from '../public/js/data/leagues.js';
import { NATIONS } from '../public/js/data/nations.js';
import { FEATURES, face, lookOf } from '../public/js/ui/face.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {}, art: 'judo' });
const c = make();

test('the world begins with the first UFC, and the others follow', () => {
  assert.equal(yearOf(c.world.past.from), 1993);
  const first = Object.fromEntries(LADDER.map(org => [org, null])), { fights } = c.world.past;
  for (let i = 0; i < fights.length; i += 4) first[unpack(fights[i + 3]).org] ??= fights[i];
  for (const org of LADDER) assert.ok(first[org] >= ORGS[org].from && first[org] < ORGS[org].from + 30, org);
  const all = everyone(c);
  assert.ok(all.length > 300, `${all.length} professionals`);
  assert.equal(new Set(all.map(f => f.id)).size, all.length);
  assert.notEqual(fullName(goats(c)[0].f), fullName(goats(make())[0].f));
});

test('records are made fight by fight, and the books agree with them', () => {
  const map = ledger(c);
  for (const f of c.world.list.filter(x => x.pro)) {
    const s = map.get(f.id);
    if (s) assert.deepEqual([s.w, s.l, s.d, s.ko, s.sub], [f.w, f.l, f.d, f.ko, f.sub], fullName(f)); else assert.equal(f.n, 0);
  }
  const { fights } = c.world.past;
  for (let i = 4; i < fights.length; i += 4) assert.ok(fights[i] >= fights[i - 4], 'in order');
  const s = goats(c)[0];
  assert.equal(boutsOf(c, s.id).length, s.here);
});

test('everyone has his weeks off: 6 after a fight, 12 after being stopped', () => {
  const w = createWorld({ country: 'SK', division: 'heavy' }), last = {}, off = {}, { fights } = w.past;
  for (let i = 0; i < fights.length; i += 4) for (const id of [fights[i + 1], fights[i + 2]]) {
    if (id in last) assert.ok(fights[i] - last[id] > off[id], `${fights[i] - last[id]} weeks, ${off[id]} off`);
    last[id] = fights[i];
    const { method } = unpack(fights[i + 3]);
    off[id] = id !== fights[i + 2] || !isEarly(method) ? 6 : method === 'Submission' ? 8 : 12;
  }
});

test('reigns follow on from each other, and add up to the title fights', () => {
  for (const t of LADDER) {
    const reigns = lineage(c, t).reverse(), { champ } = c.world.orgs[t];
    assert.ok(reigns.length > 8, `${t}: ${reigns.length}`);
    reigns.forEach((r, i) => {
      assert.ok(personOf(c, r.id));
      if (i) assert.ok(reigns[i - 1].to !== null && reigns[i - 1].to <= r.from);
    });
    if (champ) assert.deepEqual([reigns.at(-1).id, reigns.at(-1).to], [champ, null]); else assert.notEqual(reigns.at(-1).to, null);
  }
});

test('the GOAT ladder adds up its formula', () => {
  const list = goats(c), s = list[0];
  assert.equal(s.pts, Math.round(FORMULA.reduce((n, x) => n + x.of(s) * x.each, 0)));
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].pts >= list[i].pts);
  assert.ok(list.slice(0, 5).every(x => x.ufc.won), 'the very best were UFC champions');
  assert.deepEqual(bestOf({ best: { nat: 0, wfa: 3 } }), ['wfa', 3]);
});

test('record book, yearbooks and nations hold together', () => {
  for (const [name, list] of recordBook(c)) assert.ok(list.length, name);
  let n = 0;
  for (let y = yearOf(c.world.past.from); y <= yearOf(c.week); y++) n += yearbook(c, y).n;
  assert.equal(n, c.world.past.fights.length / 4);
  assert.equal(countryTable(c).reduce((s, x) => s + x.men, 0), ledger(c).size);
});

test('your own fights and titles go into the books', () => {
  const x = make(), go = (winner, title) => {
    x.me.free = 0;
    const o = x.world.orgs.nat, foe = title ? o.champ === ME ? o.rank[0] : o.champ : x.offers.find(k => !k.titles.length)?.foe || o.rank.at(-2);
    sign(x, { foe, weeks: 1, rounds: title ? 5 : 3, purse: 100, venue: 'x', event: 'x', titles: title ? ['nat'] : [] });
    while (!isFightWeek(x)) spendWeek(x, 'rest');
    openBout(x).outcome = { winner, method: 'Submission', hold: 'Armbar', round: 2, hand: 1, totals: [10, 9] };
    closeBout(x);
    return foe;
  };
  while (x.week < 2 * YEAR) spendWeek(x, x.fatigue > 40 ? 'rest' : 'work');
  assert.equal(statsOf(x, ME), undefined);
  turnPro(x);
  const beaten = go(0);
  assert.deepEqual([statsOf(x, ME).w, statsOf(x, ME).sub, boutsOf(x, beaten)[0].foe, boutsOf(x, beaten)[0].result], [1, 1, ME, 'L']);
  if (!x.world.orgs.nat.champ) crown(x.world, 'nat', x.world.orgs.nat.rank[0], x.week);
  const champ = go(0, true), me = statsOf(x, ME);
  assert.deepEqual([me.w, me.nat.won, me.titleW, me.best], [2, 1, 1, ['nat', 0]]);
  assert.equal(lineage(x, 'nat')[1].id, champ);
  const taker = go(1, true); // a defence that failed is no defence
  assert.deepEqual([statsOf(x, ME).nat.def, lineage(x, 'nat').find(r => r.id === ME).to !== null], [0, true]);
  assert.ok(lineage(x, 'nat').some(r => r.id === taker));
});

test('every nation has its own names, towns, halls and league', () => {
  const shorts = new Set();
  for (const [k, n] of Object.entries(NATIONS)) {
    assert.ok(n.first.length >= 70 && n.last.length >= 80 && n.cities.length >= 10, k);
    assert.equal(new Set(n.first).size, n.first.length, k);
    // Only Korea repeats surnames, on purpose: Kim, Lee and Park are that common.
    const twice = [...new Set(n.last.filter((x, i) => n.last.indexOf(x) !== i))].sort();
    assert.deepEqual(twice, k === 'KR' ? ['Choi', 'Jung', 'Kang', 'Kim', 'Lee', 'Park', 'Yoon'] : [], k);
    assert.equal(n.venues.length, 4, k);
    assert.ok([...n.first, ...n.last, ...n.cities, ...n.venues.flat()].every(x => x && !/[_|]/.test(x)), k);
    assert.ok(leagueOf(k).name && leagueOf(k).short.length === 3, k);
    shorts.add(leagueOf(k).short);
  }
  assert.equal(shorts.size, Object.keys(NATIONS).length);
  for (const [k, art] of Object.entries(HOME_ART)) assert.ok(NATIONS[k] && ARTS.some(a => a.id === art), k);
});

test('every choice of every feature draws a face', () => {
  const plain = { skin: 3, hair: 2, color: 2, beard: 0, jaw: 0, brow: 0, nose: 0 };
  for (const x of FEATURES) for (let i = 0; i < x.n; i++) for (const guard of [false, true]) {
    const svg = face({ ...plain, [x.key]: i }, { guard, health: i % 2 ? 100 : 15 });
    assert.ok(!/undefined|NaN/.test(svg), `${x.name} ${i}`);
  }
  for (let i = 0; i < 300; i++) assert.ok(!/undefined|NaN/.test(face(lookOf(`f${i}`, Object.keys(NATIONS)[i % 28], 17 + i % 25))));
});
