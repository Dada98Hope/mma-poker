import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, isFightWeek, openBout, sign, spendWeek } from '../public/js/career/career.js';
import { exportCode, inspect } from '../public/js/transfer.js';

const make = () => createCareer({ first: 'Jan', last: 'Novák', nick: '<b>"Test', country: 'CZ', division: 'welter', look: { skin: 1 } });
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));

test('a career comes through whole, even in the middle of a fight', async () => {
  const c = make();
  c.me.nick = 'Test'; c.rev = 7;
  sign(c, { ...c.offers[0], weeks: 1 });
  while (!isFightWeek(c)) spendWeek(c, 'rest');
  openBout(c);
  const code = await exportCode(c), { career, error } = await inspect(code);
  assert.equal(error, undefined);
  same(career, c);
  assert.ok(code.length < 700000, `${Math.round(code.length / 1024)} KB`);
  console.log(`# save file ${Math.round(code.length / 1024)} KB`);
  same((await inspect(code.replace(/(.{70})/g, '$1\n'))).career, c);
});

test('you can only move forward', async () => {
  const c = make();
  c.rev = 5;
  const code = await exportCode(c);
  assert.equal((await inspect(code, c)).error, 'same');
  assert.equal((await inspect(code, { ...c, rev: 6 })).error, 'older');
  assert.ok((await inspect(code, { ...c, rev: 4 })).career);
  assert.ok((await inspect(code, make())).career, 'another career can be replaced');
});

test('damaged and foreign saves are refused', async () => {
  const c = make(), code = await exportCode(c);
  for (const bad of ['', 'hello', 'PN5:abcd.xyz', code.slice(0, -40), code.replace('MMP1:', 'MMP1:A'), code.slice(0, 500) + code.slice(501)]) assert.equal((await inspect(bad)).error, 'unreadable');
  for (const spoil of [x => { x.world.list[0].country = 'XX'; }, x => { x.week = 'soon'; }, x => { x.offers[0].foe = 'nobody'; }, x => { x.world.past.fights[2] = 'x'; }, x => { x.world.orgs.ufc.rank = []; x.world.orgs.ufc.champ = null; }]) {
    const x = structuredClone(c);
    spoil(x);
    assert.equal((await inspect(await exportCode(x))).error, 'unreadable');
  }
});

test('nothing in a save can become part of the page', async () => {
  const c = make();
  c.offers[0].event = '<img src=x onerror=alert(1)>';
  assert.ok(!/[<>"]/.test((await inspect(await exportCode(c))).career.me.nick));
  assert.ok(!/[<>]/.test((await inspect(await exportCode(c))).career.offers[0].event));
});
