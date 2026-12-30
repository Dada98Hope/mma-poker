import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHANGELOG, VERSION } from '../public/js/data/changelog.js';
import { BACKS, FACES, TINTS } from '../public/js/data/decks.js';
import { ICONS } from '../public/js/data/icons.js';
import { THEMES } from '../public/js/data/themes.js';
import { DEFAULTS, cleanPrefs } from '../public/js/prefs.js';

const file = p => new URL(`../${p}`, import.meta.url), text = p => readFileSync(file(p), 'utf8');

test('settings from an older version carry over, and nonsense falls back', () => {
  assert.deepEqual(cleanPrefs(null), DEFAULTS);
  const old = cleanPrefs({ sound: false, speed: 2.5, deck: '4color', chat: false });
  assert.deepEqual([old.sound, old.speed, old.deckStyle, old.chat, old.theme], [false, 2.5, '4color', false, 'noir']);
  assert.deepEqual(cleanPrefs({ theme: 'nope', cardFace: 7, cardBack: '"><b>', speed: 0, sound: 'yes' }), DEFAULTS);
  const mine = { ...DEFAULTS, theme: 'sakura', cardFace: FACES.at(-1).id, cardBack: BACKS.at(-1).id, backTint: 'teal', speed: 0.3, shotClock: true };
  assert.deepEqual(cleanPrefs(mine), mine);
});

test('every theme, face, back and tint has its styles and picture', () => {
  const themes = text('public/css/themes.css'), cards = text('public/css/cards.css');
  for (const t of THEMES) assert.ok(themes.includes(`[data-theme="${t.id}"]`), t.id);
  for (const f of FACES) if (f.id !== 'classic') assert.ok(cards.includes(`.f-${f.id}`), f.id);
  for (const b of BACKS) if (b.id !== 'theme') assert.ok(cards.includes(`.b-${b.id} `) && existsSync(file(`public/cards/${b.id}.svg`)), b.id);
  for (const x of TINTS) if (x.id !== 'own') assert.ok(cards.includes(`.tint-${x.id} `), x.id);
});

test('the version shown is the one in package.json, newest first', () => {
  assert.equal(JSON.parse(text('package.json')).version, VERSION);
  const n = v => v.split('.').reduce((s, x) => s * 1000 + Number(x), 0);
  assert.deepEqual(CHANGELOG.map(r => r.version), CHANGELOG.map(r => r.version).sort((a, b) => n(b) - n(a)));
  for (const r of CHANGELOG) assert.ok(r.title && r.changes.length && !Number.isNaN(Date.parse(r.date)));
});

test('every app icon has its picture, home screen sizes and manifest', () => {
  assert.equal(new Set(ICONS.map(x => x.id)).size, 19);
  for (const { id } of ICONS) {
    assert.ok(text(`public/icons/${id}.svg`).startsWith('<svg'), id);
    for (const n of [180, 192, 512]) {
      const png = readFileSync(file(`public/icons/${id}-${n}.png`));
      assert.deepEqual([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', n, n], `${id} ${n}`);
    }
    const m = JSON.parse(text(`public/icons/${id}.webmanifest`));
    assert.equal(m.start_url, '../');
    for (const i of m.icons) assert.ok(existsSync(file(`public/icons/${i.src}`)), i.src);
  }
  for (const i of JSON.parse(text('public/manifest.webmanifest')).icons) assert.ok(existsSync(file(`public/${i.src}`)), i.src);
});
