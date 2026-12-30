// Plays thousands of fights between the computer fighters and prints how they end.
//   node tools/balance.js [fights per setting]           how fights end by length and weight
//   node tools/balance.js styles [fights per pairing]    who beats whom
import { PERSONALITIES } from '../public/js/data/styles.js';
import { decide } from '../public/js/engine/bot.js';
import { act, corner, createBout, dealStreet, settle, startHand } from '../public/js/engine/bout.js';
import { traitOf } from '../public/js/engine/people.js';

export function playBout(o, brains = []) {
  const t = createBout(o);
  let guard = 0;
  while (!t.outcome && guard++ < 1e5) {
    if (t.phase === 'act') act(t, (brains[t.turn] || ((b, s) => decide(b, s, Math.random, { samples: 90 })))(t, t.turn));
    else if (t.phase === 'deal') dealStreet(t);
    else if (t.phase === 'showdown') settle(t);
    else if (t.phase === 'corner') corner(t);
    else startHand(t);
  }
  return t;
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const TEMPER = ['friendly', 'dry', 'chill', 'nervous', 'dramatic', 'polite'];
export const someone = (style = pick(PERSONALITIES).id) => { const name = `x${Math.random()}`; return { name, trait: traitOf(style, pick(TEMPER), name), kind: Math.random() < 0.5 ? 'strike' : 'grapple' }; };

if (process.argv[1].endsWith('balance.js')) {
  const styles = process.argv[2] === 'styles', n = Number(process.argv[styles ? 3 : 2]) || (styles ? 20 : 200);
  if (styles) {
    const pts = Object.fromEntries(PERSONALITIES.map(p => [p.id, [0, 0]]));
    for (const a of PERSONALITIES) for (const b of PERSONALITIES) if (a.id < b.id) for (let i = 0; i < n; i++) {
      const w = playBout({ fighters: [someone(a.id), someone(b.id)], rounds: 3 }).outcome.winner;
      pts[a.id][1]++; pts[b.id][1]++;
      if (w === 0) pts[a.id][0]++; else if (w === 1) pts[b.id][0]++; else { pts[a.id][0] += 0.5; pts[b.id][0] += 0.5; }
    }
    for (const [id, [w, m]] of Object.entries(pts).sort((x, y) => y[1][0] - x[1][0])) console.log(id.padEnd(11), `${Math.round((w / m) * 100)}%`.padStart(4), ' iq', PERSONALITIES.find(p => p.id === id).iq);
  } else {
    for (const power of ['light', 'middle', 'heavy']) for (const [rounds, amateur] of [[3, true], [3, false], [5, false]]) {
      const how = { KO: 0, TKO: 0, Submission: 0, Decision: 0, Draw: 0 };
      let downs = 0, end = 0, first = 0, hands = 0;
      for (let i = 0; i < n; i++) {
        const corner = Math.round(2 + Math.random() * 5), t = playBout({ fighters: [{ ...someone(), corner }, { ...someone(), corner }], rounds, power, amateur });
        how[t.outcome.method]++;
        hands += t.handNum;
        if (!['Decision', 'Draw'].includes(t.outcome.method)) { end += t.outcome.round; if (t.outcome.round === 1) first++; }
        downs += t.knockdowns[0] + t.knockdowns[1];
      }
      const pc = x => `${Math.round((x / n) * 100)}%`.padStart(4), early = how.KO + how.TKO + how.Submission;
      console.log(`${power.padEnd(6)} ${rounds} rounds${amateur ? ' amateur' : '        '}: early ${pc(early)} (KO ${pc(how.KO)}, TKO ${pc(how.TKO)}, sub ${pc(how.Submission)}), in round one ${pc(first)}, avg round ${(end / early || 0).toFixed(1)}, draw ${pc(how.Draw)}, knockdowns ${(downs / n).toFixed(2)}, hands ${(hands / n).toFixed(0)}`);
    }
  }
}
