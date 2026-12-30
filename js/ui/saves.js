// The saved career, and moving it to another device.
import { app } from '../app.js';
import { age, dateText } from '../career/career.js';
import { fullName, fullRecord } from '../career/world.js';
import { exportCode, inspect } from '../transfer.js';
import { esc, toast } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

const PROBLEM = {
  unreadable: 'That isn’t a MMA-Poker save, or part of it is missing.',
  older: 'That save is older than your career here. You can only move forward.',
  same: 'That is the save you already have here.'
};

export function openSaves() {
  let msg = '', open = false;
  async function load(text) {
    if (!text.trim()) return toast('Paste a code first');
    const found = await inspect(text, app.career);
    if (found.error) { msg = PROBLEM[found.error]; return refreshSheet(); }
    if (app.career) confirmLoad(found); else use(found);
  }
  openSheet({
    title: app.career ? 'Saved game' : 'Load a save',
    render: () => `${app.career ? `<p class="muted">The game saves by itself on this device after every action.</p>
      <div class="group"><h3>Move to another device</h3><p class="muted">Save a file here, then load it on the other device. It holds everything: your career, the whole history, your retired fighters, even a fight in progress.</p>
        <button class="btn primary" data-do="file">Save as a file</button><button class="btn" data-do="copy">Copy as a code</button></div>` : '<p class="muted">On your other device, open Saved game in the main menu and save a file.</p>'}
      <div class="group"><h3>Load a save</h3>${msg ? `<div class="message down" role="alert">${msg}</div>` : ''}
        <div class="row"><button class="btn" data-do="pick">Open a file</button><button class="btn" data-do="paste" aria-expanded="${open}">Paste a code</button></div>
        <input type="file" id="save-file" accept=".txt,text/plain" hidden>
        ${open ? '<textarea class="field" id="save-code" rows="3" aria-label="Save code" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea><button class="btn primary" data-do="load">Load this code</button>' : ''}</div>`,
    on: {
      file: async () => {
        const file = new File([await exportCode(app.career, app.greats)], `mma-poker-${app.career.me.last.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'save'}.txt`, { type: 'text/plain' });
        // Phones get the share sheet (AirDrop, messages, files); computers download.
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
          try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10e3);
        toast('Save file downloaded');
      },
      copy: async () => {
        const code = await exportCode(app.career, app.greats);
        try { await navigator.clipboard.writeText(code); toast('Code copied'); } catch {
          open = true;
          refreshSheet();
          const box = document.getElementById('save-code');
          box.value = code;
          box.select();
          toast('Select the code and copy it');
        }
      },
      pick: () => {
        const input = document.getElementById('save-file');
        input.onchange = async () => { if (input.files[0]) load((await input.files[0].text()).slice(0, 8e6)); };
        input.click();
      },
      paste: () => { open = !open; msg = ''; refreshSheet(); if (open) document.getElementById('save-code').focus(); },
      load: () => load(document.getElementById('save-code').value)
    }
  });
}

function confirmLoad(found) {
  const { career } = found;
  const col = (title, c) => `<div class="message"><span class="muted">${title}</span><br>${esc(fullName(c.me))}<br><span class="tabular">${fullRecord(c.me)}<br>Age ${age(c)}</span><br><span class="muted">${dateText(c.week)}</span></div>`;
  openSheet({
    title: 'Replace your career?',
    render: () => `<div class="two">${col('On this device', app.career)}${col('In the save', career)}</div>
      <p>There’s only one career on a device, so the one here will be gone. This can’t be undone. Fighters you have already retired stay.</p>
      <button class="btn danger" data-do="yes">Overwrite and load</button><button class="btn" data-do="no">Cancel</button>`,
    on: { yes: () => use(found), no: openSaves }
  });
}

function use({ career, greats }) {
  if (app.replace(career)) { app.keep(greats); location.reload(); } // starts clean, in the ring if that's where you were
  else toast('This browser won’t store the save. Your career here is untouched.', 5000);
}
