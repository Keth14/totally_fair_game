// Searches over button presses to prove every level can be finished: node bot-test.js
const E = require('./levels.js');
const acts = []; for (const l of [0, 1]) for (const r of [0, 1]) for (const j of [0, 1]) if (!(l && r)) acts.push({ l, r, j });
const clone = g => ({ ...g, s: g.s.map(o => ({ ...o })), pops: g.pops.slice(), drops: g.drops.map(o => ({ ...o })), saws: g.saws.map(o => ({ ...o })) });
const key = g => [g.x / 8 | 0, g.y / 8 | 0, g.vy / 2 | 0, +g.ground, +g.held, +g.fled, +g.flip, g.s.map(o => (o.seen ? 's' : '') + (o.touch / 6 | 0) + Math.min(o.fall, 9)), g.pops.map(p => p / 5 | 0), g.drops.map(d => d.t < 0 ? -1 : d.y / 30 | 0), g.saws.map(w => w.on ? w.x / 16 | 0 : 'x'), g.chase > -99 ? g.t / 15 | 0 : 0].join();
for (let n = +(process.argv[2] || 0); n < E.LEVELS.length; n++) {
  let q = [E.make(n)], won = 0, max = 0; const seen = new Set();
  for (let depth = 0; q.length && !won && depth < 260; depth++) {
    const next = [];
    for (const g of q) { for (const a of acts) { const h = clone(g); let res; for (let f = 0; f < 5 && !res; f++) res = E.step(h, a); max = Math.max(max, h.x); if (res === 'win') { won = h.t; break; } if (res) continue; const k = key(h); if (!seen.has(k)) { seen.add(k); next.push(h); } } if (won) break; }
    q = next.length > 5000 ? next.sort((a, b) => Math.random() - .5).slice(0, 5000) : next;
  }
  const g = E.make(n); let res; for (let f = 0; f < 600 && !res; f++) res = E.step(g, { r: 1 });
  console.log(n + 1, E.LEVELS[n].title, won ? 'BEATABLE in ' + (won / 60).toFixed(1) + 's' : 'NOT BEATABLE (reached ' + (max | 0) + ')', '| just running:', res);
}
