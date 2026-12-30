// Synthesised sounds: the table ones from Poker Noir, plus bells, punches and a crowd.
import { app } from '../app.js';

let ctx = null, crowd = null;
function audio() {
  if (!app.cfg.sound) return null;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}
function tone(freq, dur, type = 'sine', vol = 0.05, delay = 0, slideTo = null) {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + delay, osc = c.createOscillator(), g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, freq, q, vol, delay = 0) {
  const c = audio();
  if (!c) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = c.currentTime + delay, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf;
  src.loop = true;
  Object.assign(f, { type: 'bandpass' });
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.12, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}
const ding = at => { tone(1180, 1.3, 'triangle', 0.09, at); tone(1770, 0.9, 'sine', 0.05, at); tone(2950, 0.4, 'sine', 0.02, at); };

export const sfx = {
  deal: () => tone(900, 0.04, 'triangle', 0.04, 0, 340),
  chip: () => { tone(2600, 0.045, 'sine', 0.045); tone(3800, 0.045, 'sine', 0.035, 0.025); },
  check: () => { tone(210, 0.04, 'triangle', 0.07, 0, 95); tone(210, 0.04, 'triangle', 0.07, 0.085, 95); },
  fold: () => tone(220, 0.08, 'sine', 0.04, 0, 105),
  turn: () => tone(640, 0.12, 'sine', 0.045),
  tick: () => tone(980, 0.035, 'square', 0.03),
  allin: () => { tone(320, 0.14, 'sawtooth', 0.045, 0, 660); tone(660, 0.16, 'triangle', 0.045, 0.1); },
  win: () => [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.06)),
  heartbeat: n => { for (let i = 0; i < n; i++) { tone(62, 0.16, 'sine', 0.16, i, 42); tone(56, 0.2, 'sine', 0.12, i + 0.24, 38); } },
  bell: (n = 1) => { for (let i = 0; i < n; i++) ding(i * 0.32); },
  /** @param {number} x how hard, 0 to 1 */
  punch: x => { tone(150 - x * 40, 0.1 + x * 0.12, 'sine', 0.14 + x * 0.16, 0, 40); noise(0.07 + x * 0.06, 900, 0.8, 0.1 + x * 0.16); if (x > 0.3) noise(0.9 + x, 620, 0.6, 0.03 + x * 0.09, 0.08); },
  count: () => tone(196, 0.16, 'square', 0.05),
  cheer: () => { noise(2.8, 700, 0.5, 0.15); noise(2.2, 1500, 0.8, 0.06, 0.2); },
  /** The hall: a low murmur while you're in the ring. */
  crowd(on) {
    if (crowd) { try { crowd.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2); crowd.src.stop(ctx.currentTime + 1); } catch { /* already stopped */ } crowd = null; }
    const c = on && app.cfg.ambience && !document.hidden && audio();
    if (!c) return;
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) d[i] = (b = (b + 0.04 * (Math.random() * 2 - 1)) / 1.02) * 3.2;
    for (let i = 0; i < 4000; i++) d[len - 4000 + i] = d[len - 4000 + i] * (1 - i / 4000) + d[0] * (i / 4000); // no click where it loops
    const src = c.createBufferSource(), f = c.createBiquadFilter(), gain = c.createGain();
    Object.assign(src, { buffer: buf, loop: true });
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 0.6;
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, c.currentTime + 1.5);
    src.connect(f).connect(gain).connect(c.destination);
    src.start();
    crowd = { src, gain };
  }
};
