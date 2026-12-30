import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptCall, age, beltsOf, callChance, canDo, canTurnPro, closeBout, createCareer, cupsAhead, declineCall, enterCup, goalOf, hire, isFightWeek, layoffOf, movedOf, openBout, rankOf, redCorner, refreshOffers, reignsOf, retire, scoutReport, sign, spendWeek, turnPro, verdict, wages } from '../public/js/career/career.js';
import { ELIMINATOR, LADDER, ME, byId, crown, join, ladder, part, placeOf } from '../public/js/career/world.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {}, art: 'bjj' });
/** Decide a bout without playing it. */
const finish = (c, winner, method = 'Decision', totals = winner ? [27, 30] : [30, 27]) => {
  const t = openBout(c);
  t.outcome = { winner, method, round: method === 'Decision' ? t.rounds : 1, hand: 1, totals };
  return closeBout(c, () => 0.3);
};
const camp = c => { let i = 0; assert.ok(c.fight); while (!isFightWeek(c)) { c.money = Math.max(c.money, 1000); spendWeek(c, ['road', 'spar', 'rest'][i++ % 3]); } };
/** A professional, dropped into an organization at a given place in the rankings. */
const pro = (org = 'nat', place = null) => {
  const c = make();
  while (age(c) < 18) spendWeek(c, 'work');
  turnPro(c);
  if (org !== 'nat' || place) { part(c.world, c.me, c.week); join(c.world, org, c.me, { at: place ? place - 1 : Infinity, week: c.week }); refreshOffers(c); }
  return c;
};
const fight = (c, winner, method, totals, offer = c.offers[0]) => { c.me.free = 0; sign(c, { ...offer, weeks: 1 }); assert.ok(c.fight); camp(c); return finish(c, winner, method, totals); };
const plain = c => { const near = placeOf(c.world, c.me.org, ME); return c.offers.find(o => !o.titles.length && !o.eliminator) || { ...c.offers[0], foe: c.world.orgs[c.me.org].rank[near], titles: [], eliminator: false }; };

test('you start at 16 as an amateur with fights on offer', () => {
  const c = make();
  assert.deepEqual([age(c), c.pro, c.offers.length, rankOf(c)], [16, false, 3, null]);
  assert.ok(c.offers.every(o => o.rounds === 3 && o.weeks >= 1 && byId(c.world, o.foe).org === 'am'));
  assert.ok(goalOf(c).includes('Czech Cage League'));
});

test('one action takes one week, and fight week only allows the fight', () => {
  const c = make();
  sign(c, { ...c.offers[2], weeks: 3 });
  camp(c);
  assert.equal(c.week, 3);
  assert.equal(canDo(c, 'road'), false);
  assert.deepEqual(spendWeek(c, 'road'), []);
  finish(c, 0);
  assert.deepEqual([c.week, c.me.w, c.fight], [4, 1, null]);
});

test('championships: win three bouts for gold, and it opens the next one', () => {
  const c = make();
  c.me.w = 3;
  while (!cupsAhead(c).some(k => k.id === 'region')) spendWeek(c, 'road');
  assert.ok(enterCup(c, 'region'));
  for (let i = 0; i < 3; i++) { camp(c); finish(c, 0); }
  assert.deepEqual(c.medals.map(m => m.medal), ['gold']);
  while (!cupsAhead(c).some(k => k.id === 'nation')) spendWeek(c, 'road');
  assert.equal(cupsAhead(c).find(k => k.id === 'nation').open, true);
});

test('at 18 you join the national league near the bottom, medals help a little', () => {
  const c = make(), size = c.world.orgs.nat.rank.length;
  assert.equal(canTurnPro(c), false);
  while (age(c) < 18) spendWeek(c, 'work');
  assert.ok(turnPro(c) >= 1000);
  assert.equal(c.me.org, 'nat');
  assert.ok(rankOf(c) >= size - 2);
  assert.ok(c.offers.length && c.offers.every(o => o.purse > 0 && o.rounds === 3 && byId(c.world, o.foe).org === 'nat'));
});

test('offers make sense: somebody above, somebody below, and nobody from the other end of the table', () => {
  const c = pro('nat', 12);
  let up = 0, down = 0;
  for (let i = 0; i < 40; i++) {
    refreshOffers(c);
    for (const o of c.offers) {
      const at = placeOf(c.world, 'nat', o.foe);
      assert.ok(!o.titles.length && !o.eliminator && at >= 1 && Math.abs(at - 12) <= 9, `#${at}`);
      if (at < 11) { up++; assert.match(o.event, /Moving up|Short notice/); }
      if (at > 13) { down++; assert.equal(o.event, 'Defending your place'); }
    }
  }
  assert.ok(up >= 30 && down >= 30);
});

test('contender fight, title shot, belt, defence', () => {
  const c = pro('wfa', 4), o = c.world.orgs.wfa;
  if (!o.champ) crown(c.world, 'wfa', o.rank.find(id => id !== ME), c.week);
  o.next = null;
  c.me.run = 1;
  for (const id of o.rank.slice(0, ELIMINATOR)) if (id !== ME) byId(c.world, id).run = 1; // nobody up there is on a losing run
  refreshOffers(c);
  const elim = c.offers.find(x => x.eliminator);
  assert.ok(elim && placeOf(c.world, 'wfa', elim.foe) <= ELIMINATOR);
  const out = fight(c, 0, 'Decision', undefined, elim);
  assert.deepEqual([out.next, rankOf(c), o.next], ['title', 1, ME]);
  for (let i = 0; i < 12; i++) { c.money = 1000; spendWeek(c, 'rest'); assert.equal(o.next, ME, 'the champion waits for you'); }
  refreshOffers(c);
  const shot = c.offers.find(x => x.titles.length);
  assert.deepEqual([shot.foe, shot.rounds, shot.titles], [o.champ, 5, ['wfa']]);
  assert.deepEqual(fight(c, 0, 'Submission', undefined, shot).won, ['wfa']);
  assert.deepEqual([beltsOf(c), rankOf(c), reignsOf(c).length], [['wfa'], 0, 1]);
  assert.equal(c.invite, null, 'the UFC wants to see a defence first');
  assert.ok(c.offers.length && c.offers.every(x => x.titles.length && /defence/.test(x.event)));
  assert.equal(fight(c, 0).invite, 'ufc');
  assert.equal(reignsOf(c)[0].def, 1);
});

test('a champion defends against the top five, and only against the promised man if there is one', () => {
  const c = pro('ufc', 3), o = c.world.orgs.ufc;
  crown(c.world, 'ufc', ME, c.week);
  for (let i = 0; i < 150; i++) {
    o.next = i % 3 ? null : o.rank[2];
    refreshOffers(c);
    assert.ok(c.offers.length);
    if (o.next) assert.deepEqual(c.offers.map(x => x.foe), [o.next]);
    for (const x of c.offers) assert.ok(x.titles.length && placeOf(c.world, 'ufc', x.foe) <= ELIMINATOR);
    c.money = 1000;
    if (rankOf(c) !== 0) crown(c.world, 'ufc', ME, c.week);
    if (i % 5 === 0) spendWeek(c, 'rest');
  }
});

test('losing the belt leaves you close to it', () => {
  const c = pro('ufc', 3);
  crown(c.world, 'ufc', ME, c.week);
  refreshOffers(c);
  const { foe } = c.offers[0], out = fight(c, 1);
  assert.deepEqual([out.lost, c.world.orgs.ufc.champ, rankOf(c) <= 2], [['ufc'], foe, true]);
  assert.notEqual(reignsOf(c)[0].to, null);
});

test('the calls: the WFA wants winners, the UFC a champion who has defended', () => {
  const c = pro('nat', 3);
  assert.equal(callChance(c), 0);
  Object.assign(c.me, { run: 4, n: 5 });
  assert.ok(callChance(c) > 0 && callChance(c) < 1);
  crown(c.world, 'nat', ME, c.week);
  assert.ok(callChance(c) >= 0.5);
  c.world.past.reigns.at(-1).def = 1;
  assert.equal(callChance(c), 1);
  c.invite = { org: 'wfa', week: c.week, until: c.week + 8 };
  assert.ok(acceptCall(c));
  assert.deepEqual([c.me.org, c.world.orgs.nat.champ, beltsOf(c).length, c.trial], ['wfa', null, 0, 0]);
  assert.ok(rankOf(c) > c.world.orgs.wfa.rank.length - 7);
  crown(c.world, 'wfa', ME, c.week);
  assert.equal(callChance(c), 0);
  c.world.past.reigns.at(-1).def = 1;
  assert.equal(callChance(c), 1);
});

test('a call can wait, but not for ever', () => {
  const c = pro();
  c.invite = { org: 'wfa', week: c.week, until: c.week + 3 };
  declineCall(c);
  assert.equal(c.invite, null);
  c.invite = { org: 'wfa', week: c.week, until: c.week + 3 };
  for (let i = 0; i < 4; i++) spendWeek(c, 'rest');
  assert.deepEqual([c.invite, c.me.org], [null, 'nat']);
});

const trial = () => { const c = pro('wfa', 5); c.invite = { org: 'ufc', week: c.week, until: c.week + 8 }; acceptCall(c); return c; };
test('the first UFC fight is against one of the lowest-ranked, and you have to impress', () => {
  let c = trial();
  const size = c.world.orgs.ufc.rank.length;
  assert.deepEqual([c.me.org, c.trial, rankOf(c)], ['ufc', 1, size]);
  assert.ok(c.offers.length && c.offers.every(o => placeOf(c.world, 'ufc', o.foe) >= size - 6));
  assert.equal(fight(c, 0, 'KO').trial, 'stay');
  assert.deepEqual([c.me.org, c.trial], ['ufc', 0]);
  c = trial();
  assert.equal(fight(c, 1, 'KO').trial, 'out');
  assert.equal(c.me.org, 'wfa');
  assert.ok(rankOf(c) <= 8, 'back near the top');
  c = trial();
  assert.equal(fight(c, 0, 'Decision', [29, 28]).trial, 'again');
  assert.deepEqual([c.me.org, c.trial], ['ufc', 2]);
  assert.equal(fight(c, 0, 'Decision', [29, 28]).trial, 'stay');
  const say = (result, method, totals, n = 1) => verdict({ result, method, totals, trial: n });
  assert.deepEqual([say('W', 'Decision', [30, 27]), say('L', 'Decision', [28, 29]), say('L', 'Decision', [28, 29], 2), say('L', 'Decision', [27, 30])], ['stay', 'again', 'out', 'out']);
});

test('three defeats in a row and you are sent down, but the national league keeps you', () => {
  const c = pro('ufc', 20);
  for (let i = 0; i < 2; i++) assert.equal(fight(c, 1, undefined, undefined, plain(c)).down, null);
  assert.match(goalOf(c), /One more/);
  assert.equal(fight(c, 1, undefined, undefined, plain(c)).down, 'wfa');
  assert.deepEqual([c.me.org, c.me.run], ['wfa', 0]);
  const n = pro();
  for (let i = 0; i < 5; i++) assert.equal(fight(n, 1, undefined, undefined, plain(n)).down, null);
  assert.equal(n.me.org, 'nat');
  assert.ok(n.offers.length);
});

test('a champion who stays at home is stripped', () => {
  const c = pro('nat', 1);
  crown(c.world, 'nat', ME, c.week);
  let told = false;
  for (let i = 0; i < 90; i++) { c.money = 1000; told ||= spendWeek(c, 'rest').some(x => /stripped/.test(x)); }
  assert.ok(told);
  assert.notEqual(rankOf(c), 0);
});

test('nobody on the offer list is gone, in every organization, for a whole career', () => {
  const c = pro();
  let i = 0;
  while (!c.retired) {
    c.money = 1000;
    if (i++ % 60 === 0) { part(c.world, c.me, c.week); join(c.world, LADDER[(i / 60 | 0) % 3], c.me, { at: Math.random() * 20 | 0, week: c.week }); c.me.run = Math.random() * 4 | 0; refreshOffers(c); }
    spendWeek(c, 'rest');
    if (c.retired) break;
    assert.ok(c.offers.length, `${c.me.org} ${rankOf(c)}`);
    assert.equal(new Set(c.offers.map(o => o.foe)).size, c.offers.length);
    for (const o of c.offers) {
      const f = byId(c.world, o.foe), { champ } = c.world.orgs[c.me.org];
      assert.ok(f.org === c.me.org && o.weeks > 0 && !(f.free > c.week + o.weeks));
      if (o.titles.length) assert.ok(!champ || champ === f.id || champ === ME); else assert.notEqual(champ, f.id);
    }
    for (const org of LADDER) assert.ok(ladder(c.world, org, c.me).length >= 20);
  }
  assert.ok(age(c) >= 45);
  assert.ok(LADDER.every(org => placeOf(c.world, org, ME) === null));
  assert.ok(JSON.stringify({ ...c, world: { ...c.world, past: 0 } }).length < 200000, 'saved after every action, so it stays small');
  assert.ok(JSON.stringify(c.world.past).length < 1400000, 'the past fits in browser storage');
});

test('you rest too: 6 weeks after a decision, 8 after a submission, 12 after being stopped', () => {
  for (const [method, off] of [['Decision', 6], ['Submission', 8], ['TKO', 12]]) {
    const c = pro('nat', 12), out = fight(c, 1, method, undefined, plain(c));
    assert.ok(out.layoff >= off && out.layoff <= off + 3, `${method} ${out.layoff}`);
    assert.equal(layoffOf(c), out.layoff);
    assert.ok(c.offers.every(o => o.weeks >= layoffOf(c)));
    assert.equal(canDo(c, 'spar'), method !== 'TKO');
    assert.equal(sign(c, { ...c.offers[0], weeks: 1 }), false);
    assert.equal(sign(c, c.offers[0]), true); // the lay-off is the camp
  }
});

test('winning doubles the purse, and bigger stages pay more', () => {
  const c = pro('nat', 12), { money } = c, o = plain(c);
  c.me.free = 0;
  sign(c, { ...o, weeks: 1 });
  camp(c);
  const before = c.money;
  finish(c, 0);
  assert.equal(c.money, before + o.purse * 2 - 120);
  assert.ok(money !== null && pro('ufc', 12).offers[0].purse > pro('wfa', 12).offers[0].purse && pro('wfa', 12).offers[0].purse > o.purse);
});

test('the champion or the higher-ranked man has the red corner, and amateurs draw for it', () => {
  const a = make();
  a.fight = { foe: a.world.list[0].id, titles: [] };
  assert.deepEqual([redCorner(a, () => 0.1), redCorner(a, () => 0.9)], [0, 1]);
  const c = pro('ufc', 10), { rank } = c.world.orgs.ufc;
  c.fight = { foe: rank[4], titles: [] };
  assert.equal(redCorner(c), 1);
  c.fight = { foe: rank[14], titles: [] };
  assert.equal(redCorner(c), 0);
  crown(c.world, 'ufc', rank[14], c.week);
  assert.equal(redCorner(c), 1);
});

test('the rankings remember who moved in the last four weeks', () => {
  const c = pro(), { rank } = c.world.orgs.nat, id = rank[5];
  spendWeek(c, 'rest');
  const top = () => (c.world.orgs.nat.champ ? 0 : 1), was = Object.fromEntries(ladder(c.world, 'nat', c.me).map((f, i) => [f.id, i + top()]));
  for (let i = 0; i < 4; i++) spendWeek(c, 'rest');
  assert.equal(c.ranks.length, 5);
  ladder(c.world, 'nat', c.me).forEach((f, i) => assert.equal(movedOf(c, 'nat', f.id, i + top()), f.id in was ? was[f.id] - i - top() : 'new'));
  assert.ok(id);
});

test('staff cost wages and leave when you are broke; film reveals more every time; retiring frees the belt', () => {
  const c = make(), f = byId(c.world, c.offers[0].foe);
  assert.equal(hire(c, 'cutman', 2), false);
  c.money = 300;
  assert.equal(hire(c, 'cutman', 1), true);
  assert.equal(wages(c), 60);
  c.money = 10;
  spendWeek(c, 'rest');
  assert.equal(c.staff.cutman, 0);
  for (let i = 0; i <= 4; i++) assert.equal(scoutReport(f, i).length, i);
  const p = pro('nat', 1);
  crown(p.world, 'nat', ME, p.week);
  retire(p);
  assert.deepEqual([p.retired, p.world.orgs.nat.champ], [true, null]);
});
