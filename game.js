'use strict';
(() => {
  const $ = id => document.getElementById(id), c = $('game'), x = c.getContext('2d'), stage = c.parentElement;
  const { G, PW, PH, W, LEVELS } = Engine, H = 540;
  const SKY = [['#f3d9b1', '#b9c7b4', '#7f9a86'], ['#e9c3c0', '#a9a0c4', '#6f6a96'], ['#f0b98f', '#b77f86', '#73566f'], ['#c9d3c2', '#8fb0ad', '#587d80'], ['#f4c56f', '#d9806a', '#8a4f66']];
  const keys = {}, parts = [], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let g = Engine.make(0), level = 0, deaths = 0, anger = 0, streak = 0, best = 0, mode = 'menu', wait = 0, shake = 0, cam = 0, vw = 960, acc = 0, last = 0, squash = 0, run = 0, tick = 0, toastT = 0, ac = null, sound = true;
  const graves = {}; let resume = 0, lied = false;
  try { best = +localStorage.getItem('tfg-best') || 0; const s = JSON.parse(localStorage.getItem('tfg-run')) || {}; resume = Math.min(Engine.LEVELS.length - 1, s.level | 0); deaths = s.deaths | 0; anger = Math.min(100, s.anger | 0); } catch (e) {}
  const keep = () => { try { localStorage.setItem('tfg-run', JSON.stringify({ level, deaths, anger })); } catch (e) {} };

  function beep(f, d = .09, type = 'square', to = f, v = .05) {
    if (!sound) return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d);
    a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  const say = t => { $('toast').textContent = t; $('toast').classList.add('show'); toastT = 110; };
  function hud() { $('level').textContent = String(level + 1).padStart(2, '0'); $('deaths').textContent = deaths; $('best').textContent = best; $('rageNum').textContent = anger; $('rageBar').style.width = anger + '%'; }
  function load(n) { level = n; g = Engine.make(n); mode = 'play'; parts.length = 0; $('hint').textContent = g.L.tip; hud(); keep(); }
  function burst(px, py, cols, n, power) { for (let i = 0; i < n; i++) parts.push({ x: px, y: py, vx: (Math.random() - .5) * power, vy: -Math.random() * power + 1, s: 3 + Math.random() * 6, life: 30 + Math.random() * 30, col: cols[i % cols.length] }); }
  const TAUNTS = ['THAT ONE WAS ON PURPOSE, RIGHT?', 'THE GAME SAW THAT.', 'HAVE YOU CONSIDERED GETTING GOOD?', 'WE COULD MAKE IT EASIER. WE WON’T.', 'YOUR THUMBS HAVE RESIGNED.', 'SAME SPOT. BOLD STRATEGY.', 'A PIGEON COULD DO THIS. SLOWLY.', 'PUT THE PHONE DOWN. YOU WON’T.', 'WE’RE NAMING THAT PIT AFTER YOU.', 'SO CLOSE. NOT REALLY.'];
  function die(msg) {
    deaths++; streak = 0; anger = Math.min(100, anger + 9); mode = 'dead'; wait = 30; (graves[level] = graves[level] || []).push([Math.max(10, Math.min(950, g.x + PW / 2)), Math.min(g.y + PH / 2, G - 8)]); if (graves[level].length > 40) graves[level].shift(); shake = reduce ? 0 : 16;
    burst(g.x + PW / 2, Math.min(g.y + PH / 2, H - 20), ['#ff674f', '#ff9a86', '#22221e', '#fff'], 34, 11);
    say(deaths % 3 ? msg : TAUNTS[(deaths / 3 - 1) % TAUNTS.length]); beep(220, .3, 'sawtooth', 50, .08); if (navigator.vibrate) navigator.vibrate(40); hud(); keep();
  }
  function win() {
    mode = 'won'; wait = 70; streak++; if (streak > best) { best = streak; try { localStorage.setItem('tfg-best', best); } catch (e) {} } anger = Math.max(0, anger - 12);
    say('WAIT… THAT ACTUALLY WORKED?'); burst(g.flag + 20, G - 110, ['#c8ff55', '#fff', '#ffd36b'], 50, 9); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .12), i * 90)); hud();
  }
  function panel(html, id, then) { mode = 'menu'; const o = $('overlay'); o.classList.remove('hidden'); o.innerHTML = `<div class="modal">${html}</div>`; $(id).onclick = e => { e.currentTarget.blur(); o.classList.add('hidden'); then(); }; }
  function finale() {
    if (!lied) { panel('<div class="eyebrow">GENUINELY, TRULY, THE END</div><h1>YOU<br>WIN!</h1><p>Flawless. Incredible. We never doubted you.</p><button class="btn" id="claim">CLAIM YOUR PRIZE 🎁</button>', 'claim', () => { lied = true; load(level); say('PRIZE: DO THE LAST ONE AGAIN.'); beep(150, .6, 'sawtooth', 60, .09); }); return; }
    panel(`<div class="eyebrow">CONGRATULATIONS, VICTIM</div><h1>FINE.<br>YOU WON.</h1><p>All ${LEVELS.length} levels, and the last one twice.<br><b>${deaths} deaths.</b> Screenshot it. Nobody will believe you.</p><button class="btn" id="again">SUFFER AGAIN</button>`, 'again', () => { deaths = 0; anger = 0; lied = false; load(0); });
  }

  /* ---------- one tick: 60 a second on every screen ---------- */
  function update() {
    tick++;
    if (mode === 'play') {
      const fled = g.fled, pops = g.pops.filter(p => p >= 0).length;
      const res = Engine.step(g, { l: keys.l, r: keys.r, j: keys.j });
      if (g.jumped) { beep(300, .1, 'square', 620, .035); squash = -.28; }
      if (g.landed) { squash = .3; burst(g.x + PW / 2, g.y + PH, ['#ffffff99'], 6, 3); }
      if (g.fled && !fled) { say('THE EXIT LEFT. CHASE IT.'); beep(700, .35, 'triangle', 200, .08); }
      if (g.pops.filter(p => p >= 0).length > pops) beep(1200, .06, 'square', 900, .03);
      if (g.ground && g.vx) run += .3;
      if (res === 'win') win(); else if (res) die(res);
    } else if (mode === 'dead' && --wait <= 0) { g = Engine.make(level); mode = 'play'; }
    else if (mode === 'won' && --wait <= 0) { if (level === LEVELS.length - 1) finale(); else load(level + 1); }
    squash *= .82; shake *= .86;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += .35; if (--p.life <= 0) parts.splice(i, 1); }
    if (toastT && !--toastT) $('toast').classList.remove('show');
  }

  /* ---------- drawing ---------- */
  const rr = (a, b, w, h, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.fill(); };
  function hills(par, base, amp, col) { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= vw + 20; i += 20) { const wx = i + cam * par; x.lineTo(i, base + Math.sin(wx / 130) * amp + Math.sin(wx / 57) * amp * .4); } x.lineTo(vw, H); x.fill(); }
  function block(q, s) {
    const jit = s.touch > 0 && !s.fall ? Math.sin(s.touch * 2.4) * 2 : 0, dy = s.fall ? s.fall * s.fall * .45 : 0, a = q.x + jit, b = q.y + dy; if (b > H) return;
    const ground = q.h > 20; // traps look exactly like the honest ones, apart from a hairline crack
    rr(a, b, q.w, q.h, ground ? 6 : 8, '#3b3d33'); rr(a, b, q.w, 9, 5, '#c8ff55'); x.fillStyle = '#9ccf3a'; for (let i = a + 6; i < a + q.w - 6; i += 14) x.fillRect(i, b + 9, 6, 4 + (i % 3) * 2);
    x.fillStyle = '#ffffff12'; for (let i = a + 12; i < a + q.w - 14; i += 34) rr(i, b + 22 < b + q.h - 8 ? b + 24 : b + 10, 14, 4, 2, '#ffffff14');
    if (q.kind && q.kind !== 'open') { x.strokeStyle = '#00000066'; x.lineWidth = 1; x.beginPath(); x.moveTo(a + q.w * .5, b + 9); x.lineTo(a + q.w * .45, b + 14); x.lineTo(a + q.w * .52, b + 16); x.stroke(); }
  }
  function spike(a, w, rise) { const n = Math.max(2, Math.round(w / 16)), sw = w / n; for (let i = 0; i < n; i++) { x.fillStyle = '#d9443c'; x.beginPath(); x.moveTo(a + i * sw, G); x.lineTo(a + i * sw + sw / 2, G - 18 * rise); x.lineTo(a + i * sw + sw, G); x.fill(); x.fillStyle = '#ff8d7f'; x.beginPath(); x.moveTo(a + i * sw + 3, G); x.lineTo(a + i * sw + sw / 2, G - 18 * rise); x.lineTo(a + i * sw + sw / 2, G); x.fill(); } }
  function hero() {
    const sx = 1 + squash, sy = 1 - squash, moving = g.ground && g.vx;
    x.save(); x.translate(g.x + PW / 2, g.y + PH); x.scale(sx, sy);
    const step = moving ? Math.sin(run) * 6 : g.ground ? 0 : 3; rr(-10 + step, -6, 8, 7, 3, '#22221e'); rr(2 - step, -6, 8, 7, 3, '#22221e');
    rr(-14, -36, 28, 31, 12, '#ff674f'); rr(-10, -33, 12, 8, 4, '#ff9a86');
    const f = g.face * 3, blink = tick % 190 < 7, up = g.ground ? 0 : Math.max(-2, Math.min(2, g.vy / 4));
    for (const e of [-6, 6]) { if (blink) { x.fillStyle = '#22221e'; x.fillRect(e + f - 4, -23, 8, 2); continue; } x.fillStyle = '#fff'; x.beginPath(); x.arc(e + f, -23, 5.2, 0, 7); x.fill(); x.fillStyle = '#151515'; x.beginPath(); x.arc(e + f + g.face * 1.6, -23 + up, 2.6, 0, 7); x.fill(); }
    x.strokeStyle = '#4a1d16'; x.lineWidth = 2; x.beginPath(); if (g.ground) x.arc(f, -16, 4, .2, 2.9); else x.arc(f, -13, 3, 0, 7); x.stroke(); x.restore();
  }
  function draw() {
    const dpr = c.width / vw, L = g.L, sky = SKY[level % SKY.length];
    cam += (Math.max(0, Math.min(W - vw, g.x - vw * (g.fled ? .55 : .4))) - cam) * .12;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); x.fillStyle = gr; x.fillRect(0, 0, vw, H);
    x.fillStyle = '#ffffff55'; x.beginPath(); x.arc(vw * .78 - cam * .05, 110, 46, 0, 7); x.fill();
    hills(.2, 360, 34, sky[2] + '66'); hills(.45, 420, 22, sky[2] + 'aa');
    x.fillStyle = '#23221c'; x.font = '700 17px "DM Mono", monospace'; x.fillText(L.title, 24, 36);
    x.save(); x.translate(-cam + (Math.random() - .5) * shake, (Math.random() - .5) * shake);
    x.fillStyle = '#23221c14'; x.font = '900 96px "Space Grotesk", sans-serif'; x.fillText('FAIR', 360, 190);
    if (L.reverse) { const [a, b] = L.reverse; x.fillStyle = '#d9443c22'; x.fillRect(a, 0, b - a, G); x.fillStyle = '#8f231e'; x.font = '700 15px "DM Mono", monospace'; x.textAlign = 'center'; x.fillText('CONTROLS: NORMAL*', (a + b) / 2, 80); x.textAlign = 'left'; }
    for (const [gx, gy] of graves[level] || []) { x.strokeStyle = '#23221c40'; x.lineWidth = 3; x.beginPath(); x.moveTo(gx - 6, gy - 6); x.lineTo(gx + 6, gy + 6); x.moveTo(gx + 6, gy - 6); x.lineTo(gx - 6, gy + 6); x.stroke(); }
    L.solids.forEach((q, i) => { if (q.kind !== 'ghost' || g.s[i].seen) block(q, g.s[i]); });
    L.spikes.forEach(s => spike(s.x, s.w, 1)); L.pops.forEach((s, i) => { if (g.pops[i] >= 0) spike(Engine.popX(s, g.pops[i]), s.w, Math.min(1, g.pops[i] / 5)); });
    L.ceil.forEach(q => { x.fillStyle = '#3b3d33'; x.fillRect(q.x - 3, G - 122, q.w + 6, 14); x.fillStyle = '#d9443c'; const n = Math.round(q.w / 14), w = q.w / n; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(q.x + i * w, G - 108); x.lineTo(q.x + i * w + w / 2, G - 86); x.lineTo(q.x + i * w + w, G - 108); x.fill(); } });
    L.drops.forEach((q, i) => { const d = g.drops[i], a = q.x + (d.t >= 0 && d.t <= 8 ? Math.sin(d.t * 3) * 2 : 0); if (d.y > H) return; x.fillStyle = '#4a463c'; x.beginPath(); x.moveTo(a + 4, Math.max(d.y, -4)); x.lineTo(a + 32, Math.max(d.y, -4)); x.lineTo(a + 18, Math.max(d.y, -4) + 36); x.fill(); });
    L.saws.forEach((q, i) => { const w = g.saws[i]; if (!w.on || w.x < -80 || w.x > 1040) return; x.save(); x.translate(w.x, G - 17); x.rotate(tick * .35 * Math.sign(q.v)); x.fillStyle = '#4a463c'; x.beginPath(); for (let k = 0; k < 24; k++) { const r = k % 2 ? 13 : 20, a = k / 24 * Math.PI * 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = '#c9c3b2'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.fillStyle = '#d9443c'; x.fillRect(-2, -7, 4, 14); x.restore(); });
    if (L.chase) { const e = g.chase; x.fillStyle = '#3a1d1a'; x.fillRect(-200, 0, e + 188, H); x.fillStyle = '#d9443c'; for (let y = 0; y < H; y += 26) { x.beginPath(); x.moveTo(e - 12, y); x.lineTo(e + 6 + Math.sin(tick / 5 + y) * 3, y + 13); x.lineTo(e - 12, y + 26); x.fill(); } }
    const flag = (f, pole) => { rr(f, G - 120, 6, 120, 3, pole); x.fillStyle = '#c8ff55'; x.beginPath(); x.moveTo(f + 6, G - 118); for (let i = 0; i <= 44; i += 4) x.lineTo(f + 6 + i, G - 118 + Math.sin(tick / 9 + i / 9) * 3 * i / 44); for (let i = 44; i >= 0; i -= 4) x.lineTo(f + 6 + i, G - 90 + Math.sin(tick / 9 + i / 9) * 3 * i / 44); x.fill(); x.fillStyle = '#28311c'; x.font = '700 13px "DM Mono", monospace'; x.fillText('EXIT', f + 12, G - 99); };
    L.fakes.forEach(f => flag(f, '#4b6040')); flag(g.flag, '#4b6040');
    if (mode !== 'dead') hero();
    for (const p of parts) { x.globalAlpha = Math.min(1, p.life / 20); rr(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s, 2, p.col); } x.globalAlpha = 1;
    x.restore();
  }
  function fit() {
    const cssW = stage.clientWidth, cssH = c.clientHeight; if (!cssW || !cssH) return;
    vw = Math.round(Math.max(540, Math.min(960, H * cssW / cssH))); const k = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(cssW * k); c.height = Math.round(c.width * H / vw);
  }
  new ResizeObserver(fit).observe(c); fit();
  function frame(now) { acc = Math.min(.1, acc + (now - last) / 1000); last = now; while (acc >= 1 / 60) { update(); acc -= 1 / 60; } draw(); requestAnimationFrame(frame); }
  requestAnimationFrame(now => { last = now; frame(now); });

  /* ---------- controls ---------- */
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' };
  addEventListener('keydown', e => { const k = MAP[e.code]; if (k && mode !== 'menu') { e.preventDefault(); keys[k] = true; } });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', () => { keys.l = keys.r = keys.j = false; });
  for (const [id, k] of [['left', 'l'], ['right', 'r'], ['jump', 'j']]) { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; el.setPointerCapture(e.pointerId); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(v => el.addEventListener(v, () => { keys[k] = false; })); el.addEventListener('contextmenu', e => e.preventDefault()); }
  $('sound').onclick = e => { sound = !sound; e.currentTarget.textContent = sound ? 'SOUND ON' : 'SOUND OFF'; e.currentTarget.blur(); };
  if (resume) { $('start').textContent = `CONTINUE FROM LEVEL ${resume + 1} →`; }
  $('start').onclick = e => { e.currentTarget.blur(); $('overlay').classList.add('hidden'); beep(440, .1); load(resume); };
  let dodges = 0; const skip = $('skip'), flee = e => { e.preventDefault(); if (dodges < 6) { skip.style.transform = `translate(${(Math.random() - .5) * 140}px, ${-Math.random() * 30}px)`; dodges++; say(['NO.', 'TOO SLOW.', 'ALMOST.', 'LOL.', 'STOP IT.', 'FINE. PRESS IT.'][dodges - 1]); } else { skip.style.transform = ''; dodges = 0; if (mode === 'play') die('SKIPPED. TO YOUR DEATH.'); } };
  skip.addEventListener('pointerdown', flee); skip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && dodges < 6) flee(e); }); skip.addEventListener('keydown', e => { if (e.key === 'Enter') flee(e); });
  hud();
})();
