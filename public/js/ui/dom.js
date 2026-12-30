import { RANK_STR, SUIT_SYM } from '../engine/cards.js';
import { TITLES, ageOf, fullName } from '../career/world.js';
import { face, lookOf } from './face.js';

export const $ = id => document.getElementById(id);
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ENT[c]);

/** Set innerHTML only when it changed, so untouched elements keep their animations. */
export function setHTML(el, html) {
  if (el._html === html) return;
  el._html = html;
  el.innerHTML = html;
}

export const flag = cc => String.fromCodePoint(...[...cc].map(c => 0x1F1A5 + c.charCodeAt(0)));
export const cash = n => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const brief = n => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '')}M` : n >= 1e4 ? `$${Math.round(n / 1000)}k` : cash(n));
/** Places gained or lost in the rankings. */
export const moved = n => (n === 'new' ? '<small class="move">New</small>' : n ? `<small class="move ${n > 0 ? 'up' : 'down'}" role="img" aria-label="${n > 0 ? 'up' : 'down'} ${Math.abs(n)}">${n > 0 ? '▲' : '▼'}${Math.abs(n)}</small>` : '');
export const signed = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const chipCard = c => `<span class="chip-card s-${c.s}">${RANK_STR[c.r]}${SUIT_SYM[c.s]}</span>`;

/** A fighter's picture. The player always has a saved look; everyone else's follows from who they are. */
export const faceOf = (f, week, o = {}) => face(f.look || lookOf(f.id, f.country, ageOf(f, week)), { side: f.look ? 'red' : 'blue', guard: !f.pro, ...o });
export const faceBox = (f, week, size, o) => `<div class="face ${size} ${f.look ? 'red' : 'blue'}">${faceOf(f, week, o)}</div>`;
export const ringName = f => (f.nick ? `${f.first} “${f.nick}” ${f.last}` : fullName(f));

// Each belt has its own leather, metal and plate, so you can tell them apart at a glance.
const BELT = {
  nat: ['#1F7A4C', '#125233', '#D08A4E', '#8A5226', '<circle cx="24" cy="10" r="8" fill="M" stroke="E"/><path d="M24 4.800l1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.700-3.100 1.700.7-3.500-2.600-2.400 3.500-.4z" fill="E"/>', '<circle cx="11" cy="10" r="2.600" fill="M"/><circle cx="37" cy="10" r="2.600" fill="M"/>'],
  wfa: ['#2C5FC4', '#1B3E85', '#D5DBE6', '#1B3E85', '<path d="M14 2.500h20v9c0 4-5 6.500-10 8-5-1.500-10-4-10-8z" fill="M" stroke="E"/><text x="24" y="12" text-anchor="middle" font-size="5.6" font-weight="900" fill="E">WFA</text>', '<path d="M8.500 6.500h4v7h-4zM35.500 6.500h4v7h-4z" fill="M"/>'],
  ufc: ['#17181D', '#5B5F6B', '#F0C552', '#7A5209', '<path d="M19.800 .8h8.400l6 5.500v7.400l-6 5.500h-8.400l-6-5.500V6.300z" fill="M" stroke="E"/><path d="M20.500 2.600h7l5 4.500v5.800l-5 4.500h-7l-5-4.500V7.100z" fill="none" stroke="E" stroke-width=".5"/><text x="24" y="12" text-anchor="middle" font-size="5.8" font-weight="900" fill="E">UFC</text>', '<path d="M5.500 7.500h6v5h-6zM36.500 7.500h6v5h-6z" fill="M"/><circle cx="8.500" cy="10" r="1.300" fill="#D8322E"/><circle cx="39.500" cy="10" r="1.300" fill="#D8322E"/>']
};
export const belt = (t, cls = '') => {
  const [strap, seam, metal, edge, plate, studs] = BELT[t], paint = s => s.replaceAll('"M"', `"${metal}"`).replaceAll('"E"', `"${edge}"`);
  return `<svg class="belt-pic ${cls}" viewBox="0 0 48 20" role="img" aria-label="${TITLES[t]} belt"><path d="M1.500 6.500Q24 1.500 46.500 6.500V13.500Q24 18.500 1.500 13.500Z" fill="${strap}" stroke="${seam}"/>${paint(studs)}${paint(plate)}</svg>`;
};
export const beltPics = list => list.map(t => belt(t)).join('');
/** The belts someone holds now, with their names. */
export const beltRow = list => (list.length ? `<div class="belts">${list.map(t => `<span class="belt ${t}">${belt(t)}${TITLES[t]} champion</span>`).join('')}</div>` : '');
/** The last five results as coloured dots, latest on the right. */
export const formDots = form => (form ? `<span class="form" role="img" aria-label="Last fights: ${[...form].map(x => ({ W: 'won', L: 'lost', D: 'draw' }[x])).join(', ')}">${[...form].map(x => `<i class="${x}"></i>`).join('')}</span>` : '');
/** How a bout ended, short enough for a narrow column. */
export const endText = x => ({ KO: `KO ${x.round}`, TKO: `TKO ${x.round}`, Submission: `Sub ${x.round}`, Draw: 'Draw', Decision: 'Dec' }[x.method]);

let timer;
export function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  if (!el.showPopover) return;
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
  clearTimeout(timer);
  timer = setTimeout(() => el.hidePopover(), ms);
}

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), back: svg('<path d="M15 5l-7 7 7 7"/>'), next: svg('<path d="M9 5l7 7-7 7"/>'),
  book: svg('<path d="M5 5a2 2 0 012-2h12v15H7a2 2 0 00-2 2zM5 20a2 2 0 002 1h12v-3M9 7.500h6"/>'), crown: svg('<path d="M4 18h16M4.500 15L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8z"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.500 8.500a5 5 0 010 7M19 6a8.500 8.500 0 010 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.500l5 5M22 9.500l-5 5"/>'),
  skip: svg('<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>'), stats: svg('<path d="M5 20v-8M12 20V4M19 20v-11"/>'),
  settings: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'),
  people: svg('<circle cx="9" cy="8" r="3.400"/><path d="M3 20c0-4 2.500-6.500 6-6.500s6 2.500 6 6.500M16 5.200a3.200 3.200 0 010 5.800M18 14.200c2 .9 3 2.900 3 5.800"/>'),
  trophy: svg('<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>')
};
