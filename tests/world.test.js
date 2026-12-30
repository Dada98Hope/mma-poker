import test from 'node:test';
import assert from 'node:assert/strict';
import { ELIMINATOR, HOME_SHARE, LADDER, ORGS, REACH, ageOf, bookResult, byId, challenger, createWorld, ladder, placeOf, unpack, worldWeek } from '../public/js/career/world.js';

const YEARS = 12, w = createWorld({ country: 'CZ', division: 'welter' }), seen = { fights: [], sizes: {}, home: [], moves: { up: 0, down: 0, gone: 0, fresh: 0 } };
for (const org of LADDER) seen.sizes[org] = [];
// Twelve more years, watching every week.
for (let week = 1; week <= YEARS * 52; week++) {
  const was = Object.fromEntries(w.list.map(f => [f.id, f.org])), before = structuredClone(w.orgs), newest = Object.fromEntries(LADDER.map(org => [org, w.recent[org][0]]));
  worldWeek(w, { week });
  for (const org of LADDER) {
    const o = w.orgs[org], all = ladder(w, org), fresh = w.recent[org].slice(0, w.recent[org].indexOf(newest[org]));
    assert.equal(new Set(all).size, o.rank.length + (o.champ ? 1 : 0), 'nobody is listed twice, or missing');
    assert.ok(all.every(f => f.org === org && f.pro));
    if (o.next) assert.ok(o.rank.includes(o.next));
    seen.sizes[org].push(all.length);
    for (const x of fresh) seen.fights.push({ ...x, org, first: x === fresh.at(-1), champ: before[org].champ, next: before[org].next });
  }
  if (week % 13 === 0) seen.home.push(ladder(w, 'nat').filter(f => f.country === 'CZ').length / w.orgs.nat.rank.length);
  for (const f of w.list) if (f.org !== 'am' && was[f.id] !== f.org) {
    if (!was[f.id]) seen.moves.fresh++; else if (LADDER.indexOf(f.org) > LADDER.indexOf(was[f.id])) seen.moves.up++; else seen.moves.down++;
  }
  for (const id of Object.keys(was)) if (was[id] !== 'am' && !byId(w, id)) seen.moves.gone++;
}

test('every organization always has more than 20 fighters, and never far too many', () => {
  for (const org of LADDER) {
    assert.ok(Math.min(...seen.sizes[org]) >= ORGS[org].size - 2 && Math.min(...seen.sizes[org]) >= 20, `${org} fell to ${Math.min(...seen.sizes[org])}`);
    assert.ok(Math.max(...seen.sizes[org]) <= ORGS[org].size + ORGS[org].spare + 4, `${org} grew to ${Math.max(...seen.sizes[org])}`);
  }
});

test('about 70% of the national league are from home', () => {
  const mean = seen.home.reduce((a, b) => a + b, 0) / seen.home.length;
  assert.ok(Math.abs(mean - HOME_SHARE) < 0.09, `${mean}`);
  assert.ok(new Set(ladder(w, 'ufc').map(f => f.country)).size >= 8, 'the UFC is an international affair');
});

test('fighters come, rise, fall and go every year', () => {
  for (const [k, n] of Object.entries(seen.moves)) assert.ok(n / YEARS >= 2, `${k}: ${n} in ${YEARS} years`);
  assert.ok(w.list.filter(f => f.pro).every(f => ageOf(f, YEARS * 52) < 50));
});

test('title fights are for contenders, and contender fights for the top five', () => {
  const titles = seen.fights.filter(x => x.title), eliminators = seen.fights.filter(x => x.eliminator);
  assert.ok(titles.length / YEARS / 3 > 1.5 && titles.length / YEARS / 3 < 5, `${titles.length} title fights`);
  assert.ok(eliminators.length / YEARS / 3 > 0.5);
  for (const x of titles) {
    const places = x.at.slice().sort((a, b) => a - b);
    assert.ok(x.vacant ? places[1] <= 5 : places[0] === 0 && places[1] <= 4, places.join());
    if (x.first && x.next && !x.vacant) assert.ok([x.a, x.b].includes(x.next), 'whoever is next gets the shot');
  }
  for (const x of eliminators) assert.ok(x.at.every(n => n >= 1 && n <= ELIMINATOR));
});

test('ordinary fights are between men close in the rankings, and the champion never risks his belt for nothing', () => {
  const plain = seen.fights.filter(x => !x.title && !x.eliminator);
  for (const x of plain) {
    assert.ok(Math.abs(x.at[0] - x.at[1]) <= REACH, x.at.join());
    assert.ok(!x.at.includes(0));
  }
  assert.ok(plain.reduce((s, x) => s + Math.abs(x.at[0] - x.at[1]), 0) / plain.length < 3, 'usually next-door neighbours');
});

test('beating a man above you takes his place, and losing costs yours', () => {
  const fight = (mine, his, wins, more = {}) => {
    const x = structuredClone(w), { rank } = x.orgs.ufc, a = byId(x, rank[mine - 1]), b = byId(x, rank[his - 1]);
    a.run = b.run = 0;
    x.orgs.ufc.next = null;
    bookResult(x, a, b, { org: 'ufc', winner: wins ? a.id : b.id, method: 'Decision', round: 3, rounds: 3, week: YEARS * 52, ...more });
    return [placeOf(x, 'ufc', a.id), placeOf(x, 'ufc', b.id), x.orgs.ufc.next === a.id];
  };
  assert.deepEqual(fight(10, 6, true), [6, 8, false]);
  assert.deepEqual(fight(6, 9, true), [5, 10, false]);
  assert.deepEqual(fight(10, 6, false), [11, 5, false]);
  assert.deepEqual(fight(4, 2, true, { eliminator: true }), [1, 4, true]);
  assert.ok(fight(6, 9, false)[0] > 6);
});

test('a new champion leaves the old one first in line, and defences are counted', () => {
  const x = structuredClone(w), o = x.orgs.wfa;
  if (!o.champ) { o.champ = o.rank.shift(); x.past.reigns.push({ t: 'wfa', id: o.champ, from: 0, to: null, def: 0 }); }
  const champ = byId(x, o.champ), foe = byId(x, o.rank[0]), args = { org: 'wfa', method: 'KO', round: 1, rounds: 5, week: 9999, title: true }, def = x.past.reigns.findLast(r => r.t === 'wfa').def;
  bookResult(x, champ, foe, { ...args, winner: champ.id });
  assert.equal(x.past.reigns.findLast(r => r.t === 'wfa').def, def + 1);
  assert.deepEqual(bookResult(x, champ, foe, { ...args, winner: foe.id }), { won: true, lost: champ.id });
  assert.deepEqual([o.champ, o.rank[0], x.past.reigns.at(-1).id], [foe.id, champ.id, foe.id]);
  assert.notEqual(challenger(x, 'wfa', { week: 10000 })?.id, champ.id, 'no rematch straight away');
  assert.deepEqual(unpack(x.past.fights.at(-1)), { method: 'KO', org: 'wfa', title: 'wfa', eliminator: false, round: 1, rounds: 5, held: 2 });
});
