// Lives whole careers with fights decided by a coin that you load, to see whether the way up feels right.
//   node tools/careers.js [careers per setting]
import { acceptCall, age, canTurnPro, closeBout, createCareer, cupsAhead, enterCup, isFightWeek, openBout, rankOf, reignsOf, sign, spendWeek, turnPro } from '../public/js/career/career.js';
import { orgShort } from '../public/js/career/world.js';

const METHODS = ['KO', 'TKO', 'Submission', 'Decision', 'Decision', 'Decision'];
export function live(chance, { until = 40, verbose = false } = {}) {
  const c = createCareer({ first: 'Jan', last: 'Test', nick: '', country: 'CZ', division: 'welter', look: {}, art: 'bjj' }), log = { calls: 0, down: 0, trial: [], fights: { nat: 0, wfa: 0, ufc: 0 }, at: {} };
  let i = 0;
  while (!c.retired && age(c) < until) {
    c.money = Math.max(c.money, 1000);
    if (isFightWeek(c)) {
      const { fight } = c, t = openBout(c), pro = c.pro, won = Math.random() < chance - (fight.titles.length && c.me.org === 'ufc' ? 0.08 : 0), method = METHODS[Math.floor(Math.random() * 6)], gap = 1 + Math.floor(Math.random() * 3), before = rankOf(c);
      t.outcome = { winner: won ? 0 : 1, method, round: method === 'Decision' ? t.rounds : 1, hand: 1, totals: won ? [30, 30 - gap] : [30 - gap, 30] };
      const out = closeBout(c);
      if (pro) log.fights[out.org]++;
      if (out.trial) log.trial.push(out.trial);
      if (out.down) log.down++;
      if (verbose && pro) console.log(`${age(c)} ${orgShort(c.world, out.org).padEnd(4)} #${before} ${out.result} ${fight.event.padEnd(28)} ${out.method.padEnd(10)} -> ${out.rank === 0 ? 'C' : `#${out.rank}`} ${out.won.length ? 'BELT' : ''} ${out.lost.length ? 'LOST BELT' : ''} ${out.next || ''} ${out.trial || ''} ${out.down ? `DOWN ${out.down}` : ''} ${out.invite ? `CALL ${out.invite}` : ''} $${fight.purse}`);
      continue;
    }
    if (canTurnPro(c)) turnPro(c);
    if (c.invite && !c.fight) { const { org } = c.invite; acceptCall(c); log.at[org] ??= age(c); log.calls++; }
    const cup = cupsAhead(c).find(k => k.open);
    if (cup && !c.fight) enterCup(c, cup.id);
    if (!c.fight && c.offers.length) sign(c, c.offers.find(o => o.titles.length) || c.offers.find(o => o.eliminator) || c.offers[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * c.offers.length)]);
    spendWeek(c, ['road', 'spar', 'rest'][i++ % 3]);
  }
  return { c, log };
}

if (process.argv[1].endsWith('careers.js')) {
  const n = Number(process.argv[2]) || 8;
  if (process.argv[3]) live(Number(process.argv[3]), { verbose: true });
  else for (const chance of [0.5, 0.65, 0.8, 0.95]) {
    const all = Array.from({ length: n }, () => live(chance)), part = f => `${all.filter(f).length}/${n}`, mean = a => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '–');
    const champ = org => part(x => reignsOf(x.c).some(r => r.t === org)), sum = org => mean(all.map(x => x.log.fights[org]));
    console.log(`wins ${chance * 100}%: WFA ${part(x => x.log.at.wfa)} at ${mean(all.map(x => x.log.at.wfa).filter(Boolean))}, UFC ${part(x => x.log.at.ufc)} at ${mean(all.map(x => x.log.at.ufc).filter(Boolean))}; champion nat ${champ('nat')} wfa ${champ('wfa')} ufc ${champ('ufc')}; UFC defences ${mean(all.map(x => reignsOf(x.c).filter(r => r.t === 'ufc').reduce((s, r) => s + r.def, 0)))}; sent down ${mean(all.map(x => x.log.down))}; fights ${sum('nat')}/${sum('wfa')}/${sum('ufc')}; earned $${Math.round(mean(all.map(x => x.c.earned)) / 1000)}k; trials ${all.flatMap(x => x.log.trial).join(' ')}`);
  }
}
