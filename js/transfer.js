// Moving a career to another device: one sealed, compressed line of text, as a
// file or a code. No DOM here. A save is checked before anything is replaced.
import { isGreat } from './career/greats.js';
import { goats } from './career/legacy.js';
import { LADDER, byId, ladder } from './career/world.js';
import { NATIONS } from './data/nations.js';
import { divisionOf } from './data/divisions.js';
import { artOf } from './data/arts.js';
import { styleOf, temperOf } from './engine/people.js';

const PREFIX = 'MMP1:', LIMIT = 40e6;

function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromB64 = s => Uint8Array.from(atob(s), x => x.charCodeAt(0));

async function pipe(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > LIMIT) throw new Error('too big');
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** Catches missing pieces and typing mistakes. It is no lock: whoever wants to cheat himself can. */
function seal(s) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); a = Math.imul(a ^ x, 0x01000193); b = Math.imul(b ^ x, 0x5bd1e995) + i | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

// The fight log column by column, weeks as steps: it packs to about half the size.
const packLog = f => [0, 1, 2, 3].map(k => { const out = []; for (let i = k; i < f.length; i += 4) out.push(k ? f[i] : f[i] - (f[i - 4] ?? 0)); return out; });
function unpackLog(cols) {
  const out = [];
  let week = 0;
  if (cols.length !== 4 || cols.some(x => x.length !== cols[0].length)) throw new Error('log');
  for (let i = 0; i < cols[0].length; i++) {
    const row = [week += cols[0][i], cols[1][i], cols[2][i], cols[3][i]];
    if (!row.every(Number.isInteger)) throw new Error('log');
    out.push(...row);
  }
  return out;
}

/** `greats` are the fighters you retired before this one; they travel along. */
export async function exportCode(c, greats = []) {
  const { past } = c.world, slim = { ...c, greats, world: { ...c.world, past: { ...past, fights: packLog(past.fights) } } };
  const body = toB64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream('deflate-raw')));
  return `${PREFIX}${body}.${seal(body)}`;
}

/** Text from a file is only ever text: nothing in it can become part of the page. */
function plain(v) {
  if (typeof v === 'string') return v.replace(/[<>]/g, '').replaceAll('"', '”');
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [k, plain(x)]));
  return v;
}

function check(c) {
  const ok = x => { if (!x) throw new Error('save'); };
  ok(c?.v === 1 && typeof c.id === 'string' && Number.isInteger(c.week) && c.week >= 0 && divisionOf(c.division) && c.me?.id === 'me' && c.me.look && NATIONS[c.me.country]);
  for (const k of ['offers', 'medals', 'history', 'path']) ok(Array.isArray(c[k]));
  ok(c.world.list.every(f => NATIONS[f.country] && styleOf(f.style) && temperOf(f.temper) && artOf(f.art)));
  ok(c.world.past.people.every(f => NATIONS[f.country]));
  ok([...c.offers, ...(c.fight ? [c.fight] : [])].every(o => byId(c.world, o.foe)));
  ok(LADDER.every(org => c.world.orgs[org] && ladder(c.world, org, c.me).length > 1) && goats(c).length);
}

/**
 * Read a code or file without changing anything. `now` is the career on this device, if any.
 * @returns {Promise<{error: 'unreadable'|'older'|'same'} | {career: object, greats: object[]}>}
 */
export async function inspect(text, now = null) {
  try {
    const m = /^MMP1:([A-Za-z0-9+/=]+)\.(\w+)$/.exec(text.replace(/\s+/g, ''));
    if (!m || seal(m[1]) !== m[2]) return { error: 'unreadable' };
    const { greats, ...c } = plain(JSON.parse(new TextDecoder().decode(await pipe(fromB64(m[1]), new DecompressionStream('deflate-raw')))));
    c.world.past.fights = unpackLog(c.world.past.fights);
    check(c);
    if (now?.id === c.id) {
      if ((c.rev || 0) < (now.rev || 0)) return { error: 'older' };
      if ((c.rev || 0) === (now.rev || 0)) return { error: 'same' };
    }
    return { career: c, greats: Array.isArray(greats) ? greats.filter(isGreat) : [] };
  } catch { return { error: 'unreadable' }; }
}
