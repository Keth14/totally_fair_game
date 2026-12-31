// breadth-first search over button presses: proves every level can be finished
const E = require('./levels.js');
const acts = []; for (const l of [0, 1]) for (const r of [0, 1]) for (const j of [0, 1]) if (!(l && r)) acts.push({ l, r, j });
const clone = g => ({ ...g, s: g.s.map(o => ({ ...o })), pops: g.pops.slice(), drops: g.drops.map(o => ({ ...o })) });
const key = g => [g.x / 9 | 0, g.y / 9 | 0, g.vy / 2 | 0, +g.ground, +g.held, +g.fled, +g.flip, g.s.map(o => (o.seen ? 's' : '') + (o.touch / 6 | 0)), g.pops.map(p => Math.min(p, 5)), g.drops.map(d => d.t < 0 ? -1 : d.y / 30 | 0)].join();

for (let n = 0; n < E.LEVELS.length; n++) {
  let q = [E.make(n)], seen = new Set(), won = 0, depth = 0;
  while (q.length && !won && depth < 220) {
    const next = []; depth++;
    for (const g of q) { for (const a of acts) { const h = clone(g); let res; for (let f = 0; f < 5 && !res; f++) res = E.step(h, a); if (res === 'win') { won = h.t; break; } if (res) continue; const k = key(h); if (!seen.has(k)) { seen.add(k); next.push(h); } } if (won) break; }
    q = next.length > 4000 ? next.sort(() => Math.random() - .5).slice(0, 4000) : next;
  }
  // and doing the naive thing (just run right) must not win
  const g = E.make(n); let res; for (let f = 0; f < 600 && !res; f++) res = E.step(g, { r: 1 });
  console.log(n + 1, E.LEVELS[n].title, won ? 'BEATABLE in ' + (won / 60).toFixed(1) + 's' : 'NOT BEATABLE', '| just running:', res);
}
