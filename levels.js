'use strict';
/* Physics and levels. No DOM here, so the same code can be played by the test bot. */
const Engine = (() => {
  const G = 485, W = 960, PW = 26, PH = 34;
  const floor = (x, w, kind = '', at = 0) => ({ x, y: G, w, h: 60, kind, at });
  const plat = (x, y, w, kind = '') => ({ x, y, w, h: 16, kind });
  const pop = (x, w, at, o = {}) => Object.assign({ x, w, at }, o);
  const run = { speed: 0 };
  const LEVELS = [
    { title: 'THE WARM-UP', ceil: [{ x: 150, w: 70 }, { x: 700, w: 50 }], tip: 'TIP: Trust your instincts. Not the game.', flag: 900,
      solids: [floor(0, 350), floor(455, 355), floor(810, 60, 'open', 778), floor(870, 90)], pops: [pop(625, 48, 545)] },
    { title: 'TRUST ISSUES', tip: 'TIP: The obvious platform is obvious for a reason.', flag: 900,
      solids: [floor(0, 225), plat(285, 410, 90), plat(445, 410, 110, 'decoy'), plat(425, 318, 76), plat(585, 388, 76), floor(735, 225)], spikes: [{ x: 835, w: 32 }] },
    { title: 'FREE EXIT, NO CATCH', tip: 'TIP: Two exits. How generous.', flag: 905, fakes: [330],
      solids: [floor(0, 600), floor(690, 270)], pops: [pop(440, 32, 372), pop(780, 32, 700)] },
    { title: 'THE FLOOR IS A LIE', ceil: [{ x: 90, w: 60 }, { x: 845, w: 45 }], tip: 'TIP: Do not stop. Do not think.', flag: 905,
      solids: [floor(0, 190), floor(190, 95, 'crumble'), floor(285, 95, 'crumble'), floor(465, 95, 'crumble'), floor(560, 95, 'crumble'), floor(740, 220)], pops: [pop(785, 32, 745)], drops: [{ x: 500, at: 420 }] },
    { title: 'SAW YOU COMING', ceil: [{ x: 470, w: 70 }, { x: 730, w: 50 }], tip: 'TIP: Round things roll. Sharp round things also roll.', flag: 905,
      solids: [floor(0, 960)], saws: [{ x: 620, v: -4.2, at: 130 }, { x: 990, v: -5.5, at: 360 }, { x: -30, v: 7, at: 640 }], pops: [pop(845, 32, 780), pop(240, 32, 185)] },
    { title: 'PERSONAL SPACE', tip: 'TIP: In the red zone, left is the new right.', flag: 905, reverse: [300, 640],
      solids: [floor(0, 960), plat(440, 400, 80)], spikes: [{ x: 250, w: 32 }, { x: 470, w: 48 }, { x: 690, w: 32 }], drops: [{ x: 590, at: 540 }, { x: 830, at: 770 }] },
    { title: 'MIND THE BONK', tip: 'TIP: Nothing is there. Jump right into it.', flag: 905,
      solids: [floor(0, 280), plat(285, 372, 44, 'ghost'), floor(400, 190), plat(588, 362, 44, 'ghost'), floor(700, 260)], pops: [pop(510, 32, 430), pop(800, 32, 745)] },
    { title: 'THE SPIKES HAVE LEGS', ceil: [{ x: 140, w: 60 }, { x: 830, w: 60 }], tip: 'TIP: Where you are going to land is where they are going.', flag: 905,
      solids: [floor(0, 960)], pops: [pop(330, 32, 235, { slide: 64 }), pop(560, 32, 480, { slide: -48 }), pop(720, 32, 640, { slide: 56 })] },
    { title: 'TRAPDOOR DEPARTMENT', ceil: [{ x: 110, w: 70 }, { x: 840, w: 45 }], tip: 'TIP: The floor has opinions about you.', flag: 905,
      solids: [floor(0, 250), floor(250, 70, 'open', 232), floor(320, 180), floor(500, 70, 'open', 484), floor(570, 140), floor(710, 70, 'open', 694), floor(780, 180)], drops: [{ x: 385, at: 340 }, { x: 640, at: 590 }] },
    { title: 'THE EXIT IS RIGHT THERE', tip: 'TIP: The finish line is emotionally unavailable.', flag: 900, flee: [{ at: 760, to: 30 }],
      solids: [floor(0, 300), floor(390, 570), plat(560, 396, 70, 'ghost')], spikes: [{ x: 470, w: 32 }], pops: [pop(180, 32, 230, { back: true }), pop(665, 32, 720, { back: true })] },
    { title: 'KEEP MOVING', tip: 'TIP: Something behind you would like a hug.', flag: 910, chase: { speed: 3.3, from: -120 },
      solids: [floor(0, 250), floor(335, 165), floor(590, 130), floor(805, 155)], pops: [pop(430, 32, 360), pop(660, 24, 600)], drops: [{ x: 850, at: 815 }] },
    { title: 'THE FINAL INSULT', tip: 'TIP: There is no tip. You know what you did.', flag: 880, fakes: [560], flee: [{ at: 820, to: 40 }],
      solids: [floor(0, 190), floor(285, 175), floor(460, 60, 'open', 440), floor(520, 440)], reverse: [640, 760],
      pops: [pop(390, 24, 320, { back: false }), pop(690, 32, 600)], saws: [{ x: 990, v: -5, at: 40, back: true }], drops: [{ x: 230, at: 300 }] }
  ];
  function make(n) {
    const L = Object.assign({ spikes: [], pops: [], drops: [], saws: [], fakes: [], flee: [], ceil: [] }, LEVELS[n]);
    return { n, L, x: 55, y: G - PH, vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, held: false, face: 1, flip: false, fled: false, chase: L.chase ? L.chase.from : -999, saws: L.saws.map(q => ({ x: q.x, on: false })), flag: L.flag, t: 0,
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
    L.solids.forEach((q, k) => { const s = g.s[k]; if (s.touch >= 0 && q.kind !== 'open') { s.touch++; if (s.touch > (q.kind === 'decoy' ? 7 : 20)) s.fall += 1; } });
    L.solids.forEach((q, k) => { if (q.kind === 'open' && g.x + PW / 2 > q.at && !g.s[k].fall) g.s[k].fall = 1; else if (g.s[k].fall && q.kind === 'open') g.s[k].fall++; });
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
    if (!g.fled && L.flee.length && cx > L.flee[0].at) { g.fled = true; g.flag = L.flee[0].to; }
    for (const f of L.fakes) if (hit(g.x, g.y, PW, PH, f, G - 120, 14, 120)) return 'THAT EXIT WAS A PAINTING.';
    if (L.chase) { g.chase += L.chase.speed; if (g.x < g.chase) return 'IT CAUGHT UP.'; }
    for (let k = 0; k < L.saws.length; k++) { const q = L.saws[k], w = g.saws[k]; if (!w.on && (q.back ? g.fled && cx < 700 : cx > q.at)) w.on = true; if (w.on && w.x > -80 && w.x < 1040) { w.x += q.v; if (hit(g.x + 3, g.y + 3, PW - 6, PH - 6, w.x - 14, G - 30, 28, 30)) return 'ROUND. SHARP. PERSONAL.'; } }
    if (L.spikes.some(k => hit(g.x + 4, g.y + 4, PW - 8, PH - 4, k.x + 3, G - 16, k.w - 6, 16))) return 'THE SPIKES WERE NOT DECORATION.';
    for (let k = 0; k < L.pops.length; k++) {
      const q = L.pops[k]; const px = q.x + (q.slide && g.pops[k] > 8 ? Math.sign(q.slide) * Math.min(Math.abs(q.slide), (g.pops[k] - 8) * 4) : 0); if (g.pops[k] < 0 && (q.back ? g.fled && cx < q.at + 40 : cx > q.at)) g.pops[k] = 0;
      if (g.pops[k] >= 0) { g.pops[k] = Math.min(60, g.pops[k] + 1); if (g.pops[k] > 4 && hit(g.x + 4, g.y + 4, PW - 8, PH - 4, px + 3, G - 15, q.w - 6, 15)) return 'THOSE WEREN’T THERE A SECOND AGO.'; }
    }
    for (let k = 0; k < L.drops.length; k++) {
      const q = L.drops[k], d = g.drops[k]; if (d.t < 0 && cx > q.at) d.t = 0;
      if (d.t >= 0 && d.y < 600) { d.t++; if (d.t > 8) d.y += Math.min(11, (d.t - 8) * .7); if (hit(g.x + 3, g.y + 3, PW - 6, PH - 6, q.x + 6, d.y, 24, 30)) return 'LOOK UP NEXT TIME.'; }
    }
    for (const q of L.ceil) if (hit(g.x + 4, g.y + 3, PW - 8, PH - 6, q.x, G - 108, q.w, 22)) return 'MIND YOUR HEAD.';
    if (g.y > 570) return 'GRAVITY. VERY REAL.';
    if (hit(g.x, g.y, PW, PH, g.flag, G - 120, 14, 120)) return 'win';
  }
  return { make, step, popX: (q, age) => q.x + (q.slide && age > 8 ? Math.sign(q.slide) * Math.min(Math.abs(q.slide), (age - 8) * 4) : 0), LEVELS, G, W, PW, PH };
})();
if (typeof module !== 'undefined') module.exports = Engine;
