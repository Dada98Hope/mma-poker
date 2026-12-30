// Settings, and the sheet for choosing what the cards look like. From Poker Noir.
import { app } from '../app.js';
import { BACKS, FACES, TINTS } from '../data/decks.js';
import { ICONS } from '../data/icons.js';
import { THEMES } from '../data/themes.js';
import { DECKS, SPEEDS } from '../prefs.js';
import { cardBack, cardFace } from './cardView.js';
import { ICON } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

const plain = THEMES.filter(t => !t.group), ofGroup = g => THEMES.filter(t => t.group === g);
const THEME_GROUPS = [['Theme', plain.filter(t => !t.light)], ['Theme, dark and simple', ofGroup('simple')], ['Theme, light', plain.filter(t => t.light)], ['Theme, holidays', ofGroup('holiday')]];

const TOGGLES = [
  ['sound', 'Sound effects', ''],
  ['ambience', 'Crowd noise', 'The hall murmurs while you’re in the cage'],
  ['autoDeal', 'Deal the next hand automatically', 'Off, it waits for you after every hand'],
  ['shotClock', 'Turn clock', '20 seconds to act, or your hand is folded'],
  ['handBar', 'Hand strength bar', 'From high card on the left to royal flush on the right'],
  ['chat', 'Trash talk', '']
];

const SAMPLE = [{ r: 14, s: 's' }, { r: 13, s: 'h' }, { r: 10, s: 'c' }, { r: 7, s: 'd' }];
const FACE_GROUPS = [['Card face', undefined], ['Card face, fun', 'fun'], ['Card face, luxury', 'luxury']];
const BACK_GROUPS = [['Card back', 'basic'], ['Card back, fun', 'fun'], ['Card back, holidays', 'holiday'], ['Card back, luxury', 'luxury'], ['Card back, pictures', undefined]];
const nameOf = (list, id) => list.find(x => x.id === id).name;

/** @param {{back?: () => void, changed?: () => void}} [opts] `back` opens the sheet this came from */
export function openSettings({ back, changed = () => {} } = {}) {
  const set = patch => { app.set(patch); refreshSheet(); changed(); };
  const self = () => openSettings({ back, changed });
  openSheet({
    title: 'Settings', back,
    render() {
      const c = app.cfg;
      return `${THEME_GROUPS.map(([title, themes]) => `<div class="group"><h3>${title}</h3><div class="choices themes">${themes.map(t => `
        <button class="choice" data-do="theme" data-v="${t.id}" aria-pressed="${c.theme === t.id}"><div class="swatches">${t.dots.map(d => `<i style="background:${d}"></i>`).join('')}</div><b>${t.name}</b></button>`).join('')}</div></div>`).join('')}
      <div class="group"><h3>Cards</h3><button class="card-row" data-do="cards"><span class="looks" aria-hidden="true">${cardFace(SAMPLE[0])}${cardFace(SAMPLE[1])}${cardBack()}</span>
        <span><b>${nameOf(FACES, c.cardFace)}</b><small>Card back: ${nameOf(BACKS, c.cardBack)}</small></span>${ICON.next}</button></div>
      <div class="group"><h3>App icon</h3><button class="card-row" data-do="icons"><span class="looks" aria-hidden="true">${iconPic(c.icon)}</span>
        <span><b>${nameOf(ICONS, c.icon)}</b><small>For your home screen</small></span>${ICON.next}</button></div>
      <div class="group"><h3>Fight speed</h3><div class="seg tight">${SPEEDS.map(s => `<button data-do="speed" data-v="${s}" aria-pressed="${c.speed === s}">${s}×</button>`).join('')}</div></div>
      <div>${TOGGLES.map(([k, name, sub]) => `<button class="toggle" role="switch" data-do="flip" data-v="${k}" aria-checked="${c[k]}"><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`).join('')}</div>`;
    },
    on: { theme: v => set({ theme: v }), speed: v => set({ speed: Number(v) }), flip: k => set({ [k]: !app.cfg[k] }), cards: () => openCards(self, set), icons: () => openIcons(self, set) }
  });
}

const iconPic = id => `<img class="app-icon" src="icons/${id}.svg" alt="">`;
/** Whether this is the copy on the home screen, which can't change its own icon. */
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function openIcons(back, set) {
  const steps = installed()
    ? ['You’re in the home screen app, and a phone never changes an icon it already has. Open the game in your browser, choose the icon there and add it again.']
    : ['Choose one, then add the game to your home screen. On an iPhone: Share, then Add to Home Screen. On Android: the browser menu, then Add to Home screen.', 'An icon that is already there stays as it is. To change it, add the game again. On Android, remove the old one first.'];
  openSheet({
    title: 'App icon', back,
    render: () => `${[['Poker meets MMA', true], ['Simple', undefined]].map(([title, mix]) => `<div class="group"><h3>${title}</h3><div class="picks" style="--cols:3">${ICONS.filter(x => x.mix === mix).map(x => `<button class="pick" data-do="icon" data-v="${x.id}" aria-pressed="${app.cfg.icon === x.id}">${iconPic(x.id)}${x.name}</button>`).join('')}</div></div>`).join('')}
      ${steps.map(s => `<p class="hint">${s}</p>`).join('')}
      <div class="message">On an iPhone the home screen app keeps a career of its own. Before you delete the old app, open More, then “Saved game: move to another device”, and take your career along.</div>
      <button class="btn primary" data-back>Done</button>`,
    on: { icon: v => set({ icon: v }) }
  });
}

function openCards(back, set) {
  const pick = (what, id, on, look, name) => `<button class="pick" data-do="${what}" data-v="${id}" aria-pressed="${on}"><span class="looks" aria-hidden="true">${look}</span>${name}</button>`;
  openSheet({
    title: 'Cards', back,
    render() {
      const c = app.cfg;
      return `<div class="felt-sample" aria-hidden="true">${SAMPLE.map(x => cardFace(x)).join('')}<span class="pair">${cardBack()}${cardBack()}</span></div>
      <div class="group"><h3>Colours</h3><div class="seg">${DECKS.map(([id, name]) => `<button data-do="deckStyle" data-v="${id}" aria-pressed="${c.deckStyle === id}">${name}</button>`).join('')}</div></div>
      ${FACE_GROUPS.map(([title, group]) => `<div class="group"><h3>${title}</h3><div class="picks" style="--cols:3">${FACES.filter(f => f.group === group).map(f => pick('cardFace', f.id, c.cardFace === f.id, cardFace(SAMPLE[1], '', f.id) + cardFace(SAMPLE[3], '', f.id), f.name)).join('')}</div></div>`).join('')}
      ${BACK_GROUPS.map(([title, group]) => `<div class="group"><h3>${title}</h3><div class="picks backs" style="--cols:4">${BACKS.filter(b => b.group === group).map(b => pick('cardBack', b.id, c.cardBack === b.id, cardBack('', b.id), b.name)).join('')}</div></div>${group === 'basic' ? `<div class="group"><h3>Pattern colour: ${nameOf(TINTS, c.backTint)}</h3><div class="tints">${TINTS.map(x => `<button class="${x.id} tint-${x.id}" data-do="backTint" data-v="${x.id}" aria-label="${x.name}" aria-pressed="${c.backTint === x.id}"><i></i></button>`).join('')}</div></div>` : ''}`).join('')}
      <button class="btn primary" data-back>Done</button>`;
    },
    on: Object.fromEntries(['deckStyle', 'cardFace', 'cardBack', 'backTint'].map(k => [k, v => set({ [k]: v })]))
  });
}
