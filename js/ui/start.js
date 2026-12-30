// The title screen and the form for a new fighter.
import { app } from '../app.js';
import { age, createCareer, yearOf } from '../career/career.js';
import { firstYear } from '../career/legacy.js';
import { fullName, fullRecord } from '../career/world.js';
import { VERSION } from '../data/changelog.js';
import { DIVISIONS, POWER_NOTE, divisionOf } from '../data/divisions.js';
import { ARTS, KIND_NOTE, artOf } from '../data/arts.js';
import { leagueOf } from '../data/leagues.js';
import { NATIONS } from '../data/nations.js';
import { FEATURES, face, randomLook } from './face.js';
import { $, ICON, esc, faceBox, flag, toast } from './dom.js';
import { openChangelog } from './changelog.js';
import { confirm, openGym, openRules } from './gym.js';
import { openRing } from './ring.js';
import { openSettings } from './settings.js';
import { openGreats } from './books.js';
import { openSaves } from './saves.js';
import { sfx } from './sfx.js';

let draft = null;

export function openStart() {
  $('gym').hidden = $('ring').hidden = true;
  $('start').hidden = false;
  $('start').innerHTML = `<div class="scroll"><div class="brand"><h1>MMA-Poker</h1><p>Your chips are your health. Start at sixteen, fight your way to the UFC, and keep the belt.</p></div>
    ${app.career ? resume(app.career) : ''}<button class="btn ${app.career ? '' : 'primary'}" data-do="new">New career</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn" data-do="saves">${app.career ? 'Saved game' : 'Load a save'}</button>
    <div class="two"><button class="btn" data-do="settings">Settings</button><button class="btn" data-do="rules">The rules</button></div>
    <button class="version tabular" data-do="changelog">Version ${VERSION} · What’s new</button></div>`;
}

const resume = c => `<button class="resume" data-do="continue">${faceBox(c.me, c.week, 'm')}<span><small>${c.bout ? 'Back to the fight' : c.retired ? 'Look back on' : 'Continue career'}</small><b>${esc(fullName(c.me))}</b><small class="tabular">${fullRecord(c.me)} · ${c.retired ? 'retired' : `age ${age(c)}`} · ${yearOf(c.week)}</small></span>${ICON.next}</button>`;

/** Into the saved career: the cage if a fight is on, else the gym. */
export const resumeCareer = () => (app.career.bout ? openRing() : openGym());

/** Nothing is replaced until the new fighter walks into the gym. */
function startOver() {
  const c = app.career;
  if (!c || c.retired) return openForm();
  confirm('Start a new career?', `There’s only one career on a device. ${fullName(c.me)} and everything he has done will be gone once your new fighter enters the gym. Save him as a file first if you want to keep him.`, 'New career', openForm);
}

export function openForm() {
  $('gym').hidden = $('ring').hidden = true;
  $('start').hidden = false;
  const region = navigator.language.split('-')[1]?.toUpperCase(), lang = { cs: 'CZ', sk: 'SK', de: 'DE', fr: 'FR', pl: 'PL', es: 'ES', it: 'IT', uk: 'UA', ja: 'JP' }[navigator.language.slice(0, 2)];
  const country = NATIONS[region] ? region : lang || 'GB';
  draft = { first: '', last: '', nick: '', country, division: 'welter', art: ARTS[Math.floor(Math.random() * ARTS.length)].id, look: randomLook(country, 16) };
  const opts = (list, at) => list.map(([v, n]) => `<option value="${v}" ${v === at ? 'selected' : ''}>${n}</option>`).join('');
  $('start').innerHTML = `<form class="scroll" id="new-form" autocomplete="off"><h1 class="verdict" style="margin:4px 0">New fighter</h1>
    <div class="looks"><div class="face l red" id="my-face"></div><div class="stack"><p class="hint">Millions of faces. Roll one, or change it piece by piece below.</p><button class="btn" type="button" data-do="roll">Another face</button></div></div>
    <details class="editor"><summary>Change the face</summary><div id="features"></div></details>
    <div class="two"><label class="labelled">First name<input class="field" name="first" maxlength="14" required autocapitalize="words"></label><label class="labelled">Last name<input class="field" name="last" maxlength="16" required autocapitalize="words"></label></div>
    <label class="labelled">Nickname (optional)<input class="field" name="nick" maxlength="16" autocapitalize="words"></label>
    <label class="labelled">Country<select class="field" name="country">${opts(Object.entries(NATIONS).map(([k, n]) => [k, `${flag(k)} ${esc(n.name)}`]).sort((a, b) => (NATIONS[a[0]].name < NATIONS[b[0]].name ? -1 : 1)), country)}</select></label>
    <p class="hint" id="league-note"></p>
    <label class="labelled">Weight class<select class="field" name="division">${opts(DIVISIONS.map(d => [d.id, `${d.name}, ${d.limit}`]), 'welter')}</select></label>
    <p class="hint" id="power-note"></p>
    <label class="labelled">Background<select class="field" name="art">${opts(ARTS.map(a => [a.id, `${a.name}, ${a.kind === 'strike' ? 'striker' : 'grappler'}`]), draft.art)}</select></label>
    <p class="hint" id="art-note"></p>
    <button class="btn primary">Go to the gym</button><button class="btn" type="button" data-do="back">Back</button></form>`;
  drawFace();
}

function drawFace() {
  $('my-face').innerHTML = face(draft.look, { side: 'red' });
  $('features').innerHTML = FEATURES.map(x => `<div class="feature"><button class="icon-btn" type="button" data-do="turn" data-v="${x.key}:-1" aria-label="${x.name}: previous">${ICON.back}</button><span>${x.name}<small class="tabular">${draft.look[x.key] + 1} of ${x.n}</small></span><button class="icon-btn" type="button" data-do="turn" data-v="${x.key}:1" aria-label="${x.name}: next">${ICON.next}</button></div>`).join('');
  $('power-note').textContent = `As a professional: ${POWER_NOTE[divisionOf(draft.division).power]}`;
  $('art-note').textContent = KIND_NOTE[artOf(draft.art).kind];
  $('league-note').textContent = `You’ll turn professional with the ${leagueOf(draft.country).name}.`;
}

const DO = {
  new: startOver, continue: resumeCareer, settings: () => openSettings(), changelog: openChangelog, rules: openRules, saves: openSaves, greats: openGreats, back: openStart,
  roll: () => { draft.look = randomLook(draft.country, 16); drawFace(); },
  turn: v => { const [key, by] = v.split(':'), { n } = FEATURES.find(x => x.key === key); draft.look[key] = (draft.look[key] + Number(by) + n) % n; drawFace(); }
};

export function bindStart() {
  $('start').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset.v); });
  $('start').addEventListener('input', e => { if (e.target.name) { draft[e.target.name] = e.target.value; drawFace(); } });
  $('start').addEventListener('submit', e => {
    e.preventDefault();
    const clean = s => s.trim().replace(/\s+/g, ' ');
    const d = { ...draft, first: clean(draft.first), last: clean(draft.last), nick: clean(draft.nick) };
    if (!d.first || !d.last) return;
    app.career = createCareer(d);
    app.save();
    sfx.bell(3);
    openGym();
    toast(`The UFC goes back to ${firstYear(app.career)}. Now it’s your turn.`, 4000);
  });
}
