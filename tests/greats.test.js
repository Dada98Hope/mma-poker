import test from 'node:test';
import assert from 'node:assert/strict';
import { canTurnPro, closeBout, createCareer, isFightWeek, openBout, refreshOffers, retire, sign, spendWeek, turnPro } from '../public/js/career/career.js';
import { addGreats, biography, isGreat, rankGreats } from '../public/js/career/greats.js';
import { statsOf } from '../public/js/career/legacy.js';
import { crown } from '../public/js/career/world.js';
import { exportCode, inspect } from '../public/js/transfer.js';

function career(fights) {
  const c = createCareer({ first: 'Jan', last: 'Test', nick: '', country: 'CZ', division: 'welter', look: { skin: 1 } });
  while (!canTurnPro(c)) { c.money = 1000; spendWeek(c, 'rest'); }
  turnPro(c);
  for (let i = 0; i < fights; i++) {
    c.money = 1000;
    c.me.free = 0; // no lay-offs here
    refreshOffers(c);
    assert.ok(sign(c, { ...c.offers[0], weeks: 1 }));
    while (!isFightWeek(c)) spendWeek(c, 'rest');
    openBout(c);
    c.bout.outcome = { winner: i % 3 === 2 ? 1 : 0, method: i % 2 ? 'Decision' : 'KO', round: 1, hand: 1, totals: [30, 27] };
    closeBout(c);
  }
  return c;
}

test('a retired fighter keeps his whole career, worth what the GOAT ladder says', () => {
  const c = career(7);
  crown(c.world, 'nat', 'me', c.week);
  spendWeek(c, 'rest');
  retire(c);
  const g = JSON.parse(JSON.stringify(biography(c))), s = statsOf(c, 'me');
  assert.ok(isGreat(g));
  assert.equal(rankGreats([g])[0].pts, s.pts);
  assert.deepEqual([g.stats.w, g.stats.l, g.stats.ko, g.stats.sub, g.place], [s.w, s.l, s.ko, s.sub, s.place]);
  assert.equal(g.bouts.length, 7);
  assert.deepEqual(g.bouts.map(b => b.name), c.history.filter(h => h.pro).map(h => h.name));
  assert.ok(g.reigns.some(r => r.t === 'nat'));
  assert.ok(JSON.stringify(g).length < 20000);
});

test('nobody is listed without a professional fight, or twice', () => {
  const none = career(0);
  retire(none);
  assert.equal(biography(none), null);
  const a = career(1), b = career(4);
  retire(a); retire(b);
  const list = addGreats(addGreats([], [biography(a), null]), [biography(b), biography(a), biography(b)]);
  assert.equal(list.length, 2);
  assert.deepEqual(rankGreats(list).map(g => g.rank), [1, 2]);
  assert.ok(rankGreats(list)[0].pts >= rankGreats(list)[1].pts);
});

test('they travel with a save, and broken ones are left out', async () => {
  const old = career(2);
  retire(old);
  const g = biography(old), now = career(0);
  const got = await inspect(await exportCode(now, [g, { id: 'x' }, { ...g, id: 'y', division: 'nope' }]));
  assert.deepEqual(got.greats, [JSON.parse(JSON.stringify(g))]);
  assert.equal(got.career.greats, undefined);
  assert.deepEqual((await inspect(await exportCode(now))).greats, []);
});
