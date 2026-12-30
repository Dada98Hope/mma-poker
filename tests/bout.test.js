import test from 'node:test';
import assert from 'node:assert/strict';
import { AMATEUR_HANDS, HANDS, limitFor, act, blindsFor, corner, createBout, dealStreet, legal, restFor, scoreRound, settle, startHand, totals, fightSense, health, roundNet } from '../public/js/engine/bout.js';
import { makeCard } from '../public/js/engine/cards.js';
import { isEarly } from '../public/js/career/world.js';
import { decide } from '../public/js/engine/bot.js';
import { playBout, someone } from '../tools/balance.js';

const two = (o = {}) => createBout({ fighters: [{ name: 'A', isHero: true }, { name: 'B', trait: someone('tag').trait }], rounds: 4, random: () => 0, ...o });
const foldRound = t => { while (t.phase !== 'corner' && !t.outcome) { startHand(t); act(t, { type: 'fold' }); settle(t); } };
const card = s => makeCard({ A: 14, K: 13, Q: 12, J: 11, T: 10 }[s[0]] || Number(s[0]), s[1]);
/** Cards come off the end: button's two, big blind's two, then the board. */
const stacked = (button, big, board) => [...button, ...big, ...board].map(card).reverse();

test('health only goes down, except in the corner, and one hand has a limit', () => {
  for (let i = 0; i < 25; i++) {
    const t = createBout({ fighters: [someone(), someone()], rounds: 3 });
    let was = [100, 100];
    while (!t.outcome) {
      if (t.phase === 'act') act(t, decide(t, t.turn, Math.random, { samples: 25 }));
      else if (t.phase === 'deal') dealStreet(t);
      else if (t.phase === 'showdown') {
        const r = settle(t), now = t.players.map(p => p.stack);
        assert.equal(was[0] - now[0] + was[1] - now[1], r.damage);
        assert.ok(now[0] === was[0] || now[1] === was[1], 'only one is hurt');
        assert.equal(!!r.end, !!t.outcome && !['Decision', 'Draw'].includes(t.outcome.method));
        assert.ok(r.damage <= limitFor(t.rounds));
        was = now;
      } else if (t.phase === 'corner') {
        const got = corner(t);
        was = was.map((h, k) => h + got[k]);
        assert.ok(was.every(h => h <= 100));
      } else startHand(t);
      if (t.phase === 'act' || t.phase === 'deal') assert.deepEqual(t.players.map(p => health(p) + p.totalBet), was);
      assert.ok(t.players.every(p => p.stack >= 0));
    }
  }
});

test('a round is eight hands, six for amateurs, and both fighters get the button equally', () => {
  for (const amateur of [false, true]) {
    const t = two({ amateur }), buttons = [0, 0], n = amateur ? AMATEUR_HANDS : HANDS;
    while (t.phase !== 'corner') { startHand(t); buttons[t.dealer]++; act(t, { type: 'fold' }); settle(t); }
    assert.equal(t.hand, n);
    assert.deepEqual(buttons, [n / 2, n / 2]);
    assert.deepEqual(t.cards, [[10, 10]]);
  }
});

test('whoever loses less health wins the round', () => {
  assert.deepEqual(scoreRound(12, [0, 0]), [10, 9]);
  assert.deepEqual(scoreRound(-1, [0, 0]), [9, 10]);
  assert.deepEqual(scoreRound(-60, [1, 0]), [8, 10]);
  assert.deepEqual(scoreRound(5, [1, 0]), [10, 9]); // got up and won it anyway
  assert.deepEqual(scoreRound(0, [0, 0]), [10, 10]);
});

/** Both put in `to` before the flop and see it through; the button has the first hand. */
const clash = (t, to, hands) => {
  startHand(t, { deck: stacked(...hands) });
  act(t, { type: 'raise', to });
  act(t, { type: 'call' });
  while (t.phase !== 'showdown') { if (t.phase === 'deal') dealStreet(t); else act(t, { type: 'check' }); }
  return settle(t);
};
const ACES = [['As', 'Ah'], ['Ks', 'Kh'], ['2c', '7d', '9s', 'Jc', '3h']], STRAIGHT = [['Qs', 'Th'], ['Ks', 'Kh'], ['2c', '8d', '9s', 'Jc', '3h']];
const duel = (kind, left, o = {}) => { const t = createBout({ fighters: [{ name: 'A', kind }, { name: 'B', kind }], rounds: 3, random: () => 0, ...o }); t.players[t.dealer].stack = left; return t; }; // next hand he is the big blind

test('an all-in from full health is a knockdown, and the next one is a knockout', () => {
  const t = two({ rounds: 3 }), button = 1 - t.dealer, first = clash(t, 100, ACES);
  assert.deepEqual([first.damage, first.down, first.end, t.outcome], [60, true, null, null]);
  assert.equal(t.players[button].stack, 100);
  t.dealer = 1 - button; // the same man has the aces again
  clash(t, 100, ACES);
  assert.deepEqual([t.outcome.method, t.outcome.winner, t.outcome.round], ['KO', button, 1]);
});

test('losing 40 in one hand is a knockdown and costs an extra point, 35 against a striker', () => {
  const t = two(), r = clash(t, 45, ACES), down = t.bbIdx;
  assert.equal(r.down, true);
  foldRound(t);
  assert.equal(t.cards[0][down], 8);
  assert.deepEqual(['strike', 'grapple'].map(kind => clash(duel(kind, 100), 36, ACES).down), [true, false]);
});

test('the referee saves a man who goes down with next to nothing left', () => {
  const end = (kind, left, to) => clash(duel(kind, left), to, ACES).end;
  assert.deepEqual([end('grapple', 55, 40), end('grapple', 56, 40), end('strike', 60, 40), end('strike', 61, 40)], ['TKO', null, 'TKO', null]);
  assert.equal(end('grapple', 30, 20), null, 'a small shot does not end it');
  assert.equal(end('grapple', 20, 20), 'TKO', 'worn down to nothing without one big shot');
});

test('a straight or better is a submission when he has little left, sooner from a grappler', () => {
  const end = (kind, left, hands = STRAIGHT) => clash(duel(kind, left), 20, hands).end;
  assert.deepEqual([end('strike', 35), end('strike', 36), end('grapple', 50), end('grapple', 51), end('grapple', 50, ACES)], ['Submission', null, 'Submission', null, null]);
  const t = duel('grapple', 40, { hold: 'Armbar' });
  clash(t, 20, STRAIGHT);
  assert.deepEqual([t.outcome.hold, t.outcome.winner, t.phase], ['Armbar', t.sbIdx, 'idle']);
});

test('five rounds: less in one hand, more from the corner', () => {
  assert.deepEqual([limitFor(3), limitFor(5)], [60, 50]);
  assert.deepEqual([restFor(3), restFor(5)], [[10, 22], [14, 26]]);
});

test('the corner gives back more when badly hurt, less for backing off, never too much', () => {
  const rest = (stack, ran = 0) => { const t = two({ rounds: 3 }); foldRound(t); t.ran = [0, ran]; t.players[1].stack = stack; return corner(t, () => 0)[1]; };
  assert.deepEqual([rest(40), rest(40, 4), rest(97), rest(100)], [30, 18, 3, 0]);
});

test('backing off again and again puts you on the ropes', () => {
  const t = createBout({ fighters: [{ name: 'A' }, { name: 'B' }], rounds: 4 }), shots = [];
  const until = seat => { // seat folds whenever it can, the other one raises
    while (t.phase === 'act') act(t, t.turn === seat ? { type: 'fold' } : { type: 'raise', to: 6 });
    return settle(t).shot;
  };
  for (let i = 0; i < 5; i++) { startHand(t); shots.push(until(0)); }
  assert.deepEqual(shots, [0, 5, 10, 15, 15]);
  assert.equal(t.players[1].stack, 100);
  t.players[0].stack = 3; // a last shot can finish it
  startHand(t);
  until(0);
  assert.equal(t.outcome.method, 'TKO');
  assert.equal(t.outcome.winner, 1);
});

test('playing a hand gets you off the ropes', () => {
  const t = createBout({ fighters: [{ name: 'A' }, { name: 'B' }], rounds: 4 });
  t.players[0].backing = 3;
  startHand(t);
  while (t.phase !== 'showdown') { if (t.phase === 'deal') dealStreet(t); else act(t, { type: 'call' }); }
  assert.equal(settle(t).shot, 0);
  assert.equal(t.players[0].backing, 0);
});

test('level cards go to whoever did more damage; only a perfectly even fight is a draw', () => {
  const pro = two({ rounds: 1 }), am = two({ rounds: 1, amateur: true });
  foldRound(pro);
  foldRound(am);
  assert.equal(pro.outcome.method, 'Draw');
  assert.equal(am.outcome.winner >= 0, true);
  assert.deepEqual(totals(pro), [10, 10]);
  const t = two({ rounds: 2 });
  t.round = 2; t.cards = [[9, 10]]; t.nets = [-3]; t.took = [0, 30];
  foldRound(t);
  assert.deepEqual([t.outcome.method, t.outcome.winner, t.outcome.totals], ['Decision', 0, [19, 19]]);
});

test('blinds follow the weight class', () => {
  assert.deepEqual([1, 2, 3].map(r => blindsFor('middle', r, 3, false)[1]), [2, 3, 3]);
  assert.deepEqual([1, 2, 3, 4, 5].map(r => blindsFor('middle', r, 5, false)[1]), [2, 2, 3, 3, 3]);
  assert.deepEqual([blindsFor('light', 5, 5, false), blindsFor('heavy', 1, 3, false), blindsFor('heavy', 1, 3, true)], [[1, 2], [1, 3], [1, 2]]);
});

test('behind on the cards in the last round means going for the knockout', () => {
  const t = two();
  t.cards = [[10, 9], [10, 9], [10, 9]];
  t.round = 4;
  startHand(t);
  assert.ok(fightSense(t, 1).chase >= 0.4);
  assert.ok(fightSense(t, 0).protect >= 0.5);
});

test('a bot never uses cards it cannot see', () => {
  const t = two({ random: () => 0.9 });
  startHand(t);
  if (t.turn === 0) act(t, { type: 'call' });
  const seed = () => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
  const a = decide(t, 1, seed());
  t.players[0].hole = [card('2c'), card('3d')].filter(c => !t.players[1].hole.some(h => h.id === c.id));
  while (t.players[0].hole.length < 2) t.players[0].hole.push(card('4h'));
  t.deck.reverse();
  assert.deepEqual(decide(t, 1, seed()), a);
});

test('many fights end before the final horn, and more of them among the heavy men', () => {
  const n = 260, share = power => { let early = 0; for (let i = 0; i < n; i++) if (isEarly(playBout({ fighters: [{ ...someone(), corner: 4 }, { ...someone(), corner: 4 }], rounds: 3, power }).outcome.method)) early++; return early / n; };
  const light = share('light'), heavy = share('heavy');
  assert.ok(light > 0.28 && light < 0.6, `light ${light}`);
  assert.ok(heavy > 0.5 && heavy < 0.85, `heavy ${heavy}`);
});

test('smart fighters beat dull ones more often than not', () => {
  let w = 0;
  const n = 2400, hi = ['tag', 'gto', 'trapper', 'thief'], lo = ['station', 'passive', 'maniac', 'rat'];
  for (let i = 0; i < n; i++) { // they win about 54%, so it takes this many fights to leave little to luck
    const { winner } = playBout({ fighters: [someone(hi[i % 4]), someone(lo[(i >> 2) % 4])], rounds: 3 }).outcome;
    w += winner === 0 ? 1 : winner < 0 ? 0.5 : 0;
  }
  assert.ok(w / n > 0.5, `${w} of ${n}`);
});
