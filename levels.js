'use strict';
/* Physics and levels. No DOM here, so the same code can be played by the test bot. */
const Engine = (() => {
  const G = 485, W = 960, PW = 26, PH = 34;
  const floor = (x, w, kind = '') => ({ x, y: G, w, h: 60, kind });
  const plat = (x, y, w, kind = '') => ({ x, y, w, h: 16, kind });
  const LEVELS = [
    { title: 'THE WARM-UP', tip: 'TIP: Trust your instincts. Not the game.', flag: 900,
      solids: [floor(0, 350), floor(455, 505)], spikes: [], pops: [{ x: 625, w: 48, at: 545 }], drops: [] },
    { title: 'TRUST ISSUES', tip: 'TIP: The obvious platform is obvious for a reason.', flag: 900,
      solids: [floor(0, 225), plat(285, 410, 90), plat(445, 410, 110, 'decoy'), plat(425, 318, 76), plat(585, 388, 76), floor(735, 225)], spikes: [{ x: 835, w: 32 }], pops: [], drops: [] },
    { title: 'THE FLOOR IS A LIE', tip: 'TIP: Do not stop. Do not think.', flag: 905,
      solids: [floor(0, 190), floor(190, 95, 'crumble'), floor(285, 95, 'crumble'), floor(465, 95, 'crumble'), floor(560, 95, 'crumble'), floor(740, 220)], spikes: [], pops: [{ x: 785, w: 32, at: 745 }], drops: [{ x: 500, at: 420 }] },
    { title: 'PERSONAL SPACE', tip: 'TIP: In the red zone, left is the new right.', flag: 905, reverse: [300, 640],
      solids: [floor(0, 960), plat(440, 400, 80)], spikes: [{ x: 250, w: 32 }, { x: 470, w: 48 }, { x: 690, w: 32 }], pops: [], drops: [{ x: 590, at: 540 }, { x: 830, at: 770 }] },
    { title: 'THE EXIT IS RIGHT THERE', tip: 'TIP: The finish line is emotionally unavailable.', flag: 900, flee: { at: 760, to: 30 },
      solids: [floor(0, 300), floor(390, 570), plat(560, 396, 70, 'ghost')], spikes: [{ x: 470, w: 32 }], pops: [{ x: 180, w: 32, at: 230, back: true }, { x: 665, w: 32, at: 720, back: true }], drops: [] }
  ];
  function make(n) {
    const L = LEVELS[n];
    return { n, L, x: 55, y: G - PH, vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, held: false, face: 1, flip: false, fled: false, flag: L.flag, t: 0,
      s: L.solids.map(() => ({ touch: -1, fall: 0, seen: false })), pops: L.pops.map(() => -1), drops: L.drops.map(() => ({ t: -1, y: -30 })) };
  }
  const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  function step(g, i) { // one 60th of a second; returns 'win', a death message, or nothing
    const L = g.L; g.t++;
    if (L.reverse) { // you stay turned around until you are well clear of the zone, so the edge never jitters
      const c = g.x + PW / 2, [a, b] = L.reverse; if (c > a && c < b) g.flip = true; else if (c < a - 30 || c > b + 30) g.flip = false;
    }
    const dir = (i.r ? 1 : 0) - (i.l ? 1 : 0);
    g.vx = (g.flip ? -dir : dir) * 4.1; if (g.vx) g.face = Math.sign(g.vx);
    if (i.j && !g.held) g.buffer = 7; g.held = i.j;
    g.coyote = g.ground ? 6 : g.coyote - 1;
    if (g.buffer > 0 && g.coyote > 0) { g.vy = -12.8; g.buffer = 0; g.coyote = 0; g.jumped = true; } else g.jumped = false;
    g.buffer--;
    g.vy = Math.min(13, g.vy + .58);
    g.landed = !g.ground; g.ground = false;
    L.solids.forEach((q, k) => { const s = g.s[k]; if (s.touch >= 0) { s.touch++; if (s.touch > (q.kind === 'decoy' ? 7 : 20)) s.fall += 1; } });
    const live = (q, k) => g.s[k].fall === 0 && !(q.kind === 'ghost' && !g.s[k].seen);
    g.x = Math.max(0, Math.min(W - PW, g.x + g.vx));
    L.solids.forEach((q, k) => { if (live(q, k) && hit(g.x, g.y, PW, PH, q.x, q.y, q.w, q.h)) g.x = g.vx > 0 ? q.x - PW : q.x + q.w; });
    const was = g.y; g.y += g.vy;
    L.solids.forEach((q, k) => {
      const s = g.s[k];
      if (q.kind === 'ghost' && !s.seen) { if (g.vy < 0 && was >= q.y + q.h && hit(g.x, g.y, PW, PH, q.x, q.y, q.w, q.h)) { s.seen = true; g.y = q.y + q.h; g.vy = 1; } return; }
      if (!live(q, k) || !hit(g.x, g.y, PW, PH, q.x, q.y, q.w, q.h)) return;
      if (g.vy >= 0) { g.y = q.y - PH; g.vy = 0; g.ground = true; if ((q.kind === 'crumble' || q.kind === 'decoy') && s.touch < 0) s.touch = 0; }
      else { g.y = q.y + q.h; g.vy = 0; }
    });
    g.landed = g.landed && g.ground;
    const cx = g.x + PW / 2;
    if (L.flee && !g.fled && cx > L.flee.at) { g.fled = true; g.flag = L.flee.to; }
    if (L.spikes.some(k => hit(g.x + 4, g.y + 4, PW - 8, PH - 4, k.x + 3, G - 16, k.w - 6, 16))) return 'THE SPIKES WERE NOT DECORATION.';
    for (let k = 0; k < L.pops.length; k++) {
      const q = L.pops[k]; if (g.pops[k] < 0 && (q.back ? g.fled && cx < q.at + 40 : cx > q.at)) g.pops[k] = 0;
      if (g.pops[k] >= 0) { g.pops[k]++; if (g.pops[k] > 4 && hit(g.x + 4, g.y + 4, PW - 8, PH - 4, q.x + 3, G - 15, q.w - 6, 15)) return 'THOSE WEREN’T THERE A SECOND AGO.'; }
    }
    for (let k = 0; k < L.drops.length; k++) {
      const q = L.drops[k], d = g.drops[k]; if (d.t < 0 && cx > q.at) d.t = 0;
      if (d.t >= 0 && d.y < 600) { d.t++; if (d.t > 8) d.y += Math.min(11, (d.t - 8) * .7); if (hit(g.x + 3, g.y + 3, PW - 6, PH - 6, q.x + 6, d.y, 24, 30)) return 'LOOK UP NEXT TIME.'; }
    }
    if (g.y > 570) return 'GRAVITY. VERY REAL.';
    if (hit(g.x, g.y, PW, PH, g.flag, G - 120, 14, 120)) return 'win';
  }
  return { make, step, LEVELS, G, W, PW, PH };
})();
if (typeof module !== 'undefined') module.exports = Engine;
