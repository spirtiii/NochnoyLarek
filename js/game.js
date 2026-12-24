// Ночной ларёк: игровая логика
const $ = s => document.querySelector(s), app = $('#app'), cvs = $('#cv'), ctx = cvs.getContext('2d');
const ui = { hud: $('#hud'), desk: $('#desk'), screen: $('#screen'), sheet: $('#sheet'), bubble: $('#bubble'), bname: $('#bname'), btext: $('#btext'), pat: $('#patience u'), radio: $('#radio'), hint: $('#hint'), fx: $('#fxlayer') };
const pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const buzz = p => { try { M.vib !== false && navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const FAST = /[?&]bot/.test(location.search);

// ---------- сохранение ----------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
let M = Object.assign({ seen: [], endings: [], hints: {}, best: 0, gate: 0, mute: false }, store.get('larek.meta') || {});
let S = store.get('larek.save');
const saveM = () => store.set('larek.meta', M), saveS = () => store.set('larek.save', S);
const newGame = endless => ({ v: 1, night: 0, money: endless ? 25 : 4, up: {}, fl: {}, con: 50, debt: 0, strikes: 0, bruise: 0, used: [], kills: 0, sold: 0, cheated: 0, endless: !!endless, place: 0 });

const placeIdx = () => S.endless ? S.place : S.night, era = () => Math.min(4, placeIdx() / 3 | 0), diff = () => S.endless ? S.night + 4 : S.night;
const rub = u => { const v = Math.round(u * MONEYK[era()] / (era() === 0 ? 10 : 1)) * (era() === 0 ? 10 : 1); return String(v).replace(/\B(?=(\d{3})+$)/g, ' ') + (era() < 3 ? ' р.' : ' ₽'); };
const price = k => GOODS[k][1] * (1 + .15 * (S.up.goods || 0));
const planOf = () => Math.round(17 + diff() * 2.7) + S.debt;

// ---------- время ----------
let T = 0, gen = 0, paused = false, sleepers = [];
const ABORT = { abort: 1 }, DEAD = { dead: 1 };
const wait = s => new Promise((y, n) => sleepers.push({ t: T + s, y, n }));
const tween = (d, f) => new Promise((y, n) => { const t0 = T; sleepers.push({ t: T + d, y: () => { f(1); y(); }, n, f: () => f(clamp((T - t0) / d, 0, 1)) }); });
function abortAll() { gen++; const q = sleepers; sleepers = []; q.forEach(s => s.n(ABORT)); if (guest && guest.rej) guest.rej(ABORT); if (fight && fight.rej) fight.rej(ABORT); guest = null; fight = null; person = null; aiming = false; mirrorT = 0; lampT = 0; punch = null; deskPanel = ''; tapWait = null; }

// ---------- холст ----------
let W = 540, H = 640, K = 1, bg = null, frame = null, shake = 0, parts = [], floats = [];
let person = null, guest = null, fight = null, aiming = false, lampT = 0, mirrorT = 0, aim = { x: 270, y: 300 }, gun = { ammo: 2, rel: 0, flash: 0, kick: 0, pump: 0 }, punch = null, scene = 'title', night = null;
const mkLayer = f => { const c = mkCanvas(Math.ceil(W * K), Math.ceil(H * K)), g = c.getContext('2d'); g.scale(K, K); f(g); return c; };
function resize() {
  const r = cvs.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(window.devicePixelRatio || 1, 2);
  K = r.width * dpr / 540; H = r.height / r.width * 540; cvs.width = Math.round(r.width * dpr); cvs.height = Math.round(r.height * dpr); bg = frame = null; if (person) person.key = '';
}
const bgScale = () => Math.max(1, H / 640), bgY = () => H >= 640 ? 0 : (H - 640) * .72;
function layers(pi, e) {
  if (!bg || bg.pi !== pi) { bg = mkLayer(g => { const s = bgScale(); g.translate(270, bgY()); g.scale(s, s); g.translate(-270, 0); PLACES[pi].draw(g); }); bg.pi = pi; }
  if (!frame || frame.e !== e) { frame = mkLayer(g => paintFrame(g, e, H)); frame.e = e; }
}

// ---------- персонаж у окна ----------
const PS = () => clamp((H - 40) / 640, .72, 1);
class Person {
  constructor(look, name, tells) { this.L = parseLook(look, name); this.name = name; this.x = -330; this.talk = 0; this.blinkT = 2; this.tells = tells || []; if (this.tells.includes('eyes')) this.L.slit = 1; if (this.tells.includes('fingers')) this.L.fingers = 6; if (this.tells.includes('smile')) { this.L.wide = 1; } this.cv = mkCanvas(1, 1); this.sh = mkCanvas(1, 1); this.key = ''; this.look = 0; this.bob = 0; this.fear = 0; }
  render(lamp) {
    const blink = this.blinkT < .12, tk = Math.round(this.talk * 4) / 4, lk = Math.round(this.look * 2) / 2, lp = lamp > .3 ? 1 : 0, key = [blink, tk, lk, lp, this.fear, K].join();
    if (key === this.key) return; this.key = key;
    const w = Math.ceil(480 * K), h = Math.ceil(600 * K); if (this.cv.width !== w) { this.cv.width = this.sh.width = w; this.cv.height = this.sh.height = h; }
    let g = this.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(K, 0, 0, K, 240 * K, 240 * K);
    drawPerson(g, this.L, { blink, talk: tk, lookX: lk, lamp: lp, angry: this.fear < 0 });
    g = this.sh.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(this.cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0520'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }
  draw(c, lamp, hasShadow, breath) {
    this.render(lamp); const q = PS(), y = H - 30 - 276 * q + Math.sin(T * 1.7) * 2 + this.bob, x = 270 + this.x, light = ERAS[era()].light;
    const g = c.createRadialGradient(x + 26, y + 20, 30, x + 26, y + 20, 300); g.addColorStop(0, light + (lamp > .3 ? 'ee' : '8a')); g.addColorStop(.55, light + (lamp > .3 ? '88' : '3a')); g.addColorStop(1, light + '00'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (hasShadow) { c.save(); c.globalAlpha = lamp > .3 ? .72 : .46; c.translate(x + 74, y + 4); c.scale(1.08 * q, 1.08 * q); c.drawImage(this.sh, -240, -240, 480, 600); c.restore(); }
    c.drawImage(this.cv, x - 240 * q, y - 240 * q, 480 * q, 600 * q);
    if (breath && Math.abs(this.x) < 40) { const k = (T % 2.6) / 2.6; if (k < .62) for (let i = 0; i < 5; i++) { const q = clamp(k * 1.7 - i * .06, 0, 1); if (q > 0) el(c, x - 14 - q * 86 - i * 5, y + 52 - q * 46 + i * 4, 9 + q * 27, 8 + q * 20, `rgba(240,246,255,${.5 * (1 - q)})`); } }
  }
  hand(c) { if (this.L.b !== 'robot') drawHand(c, this.L, 270 + this.x - (this.L.kid ? 84 : 106) * PS(), H - 128, this.L.fingers); }
}
async function enter(p, side = -1) { person = p; p.x = side * 420; SND.play('bell', .5); await tween(.75, k => { p.x = side * 420 * Math.pow(1 - k, 2.2); p.bob = Math.abs(Math.sin(k * 14)) * -9 * (1 - k); }); }
async function leave(side = 1, sp = .6) { const p = person; if (!p) return; ui.bubble.hidden = true; const x0 = p.x; await tween(sp, k => { p.x = x0 + side * 440 * k * k; p.bob = Math.abs(Math.sin(k * 13)) * -8; }); if (person === p) person = null; }

// ---------- речь ----------
let typing = null;
function say(name, text, o = {}) {
  ui.bubble.hidden = false; ui.bname.textContent = name; const wi = $('#bwant'), wc = guest && guest.c && person && !fight ? guest.c : null; wi.hidden = !(o.pat && wc); if (o.pat && wc) { wi.src = icon(wc.want); wi.alt = 'Хочет: ' + GOODS[wc.want][0]; } ui.btext.textContent = ''; $('#patience').style.visibility = o.pat ? 'visible' : 'hidden';
  const pitch = o.pitch || (person ? (person.L.kid ? 420 : person.L.fem ? 300 : 165) * (.85 + (hashStr(name) % 100) / 300) : 160);
  return new Promise((y, n) => { typing = { text, i: 0, t: T, y, n, pitch, mon: o.mon, g: gen }; });
}
function endTyping() { if (!typing) return; ui.btext.textContent = typing.text; const q = typing; typing = null; if (person) person.talk = 0; q.y(); }
let skipTap = null;
const readPause = text => new Promise((y, n) => { const d = clamp(.9 + text.length * .028, 1.4, 4.2); const s = { t: T + d, y: () => { skipTap = null; y(); }, n }; sleepers.push(s); skipTap = () => { s.t = 0; }; });
async function speak(name, text, o) { await say(name, text, o); await readPause(text); }

// ---------- эффекты ----------
const burst = (x, y, n, col, v = 260, r = 7) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, r: r * (.4 + Math.random()), col: Array.isArray(col) ? pick(col) : col, l: .5 + Math.random() * .5, t: 0 }); } };
const floatTxt = (s, x, y, col = '#ffd23f', size = 30) => floats.push({ s, x, y, col, size, t: 0 });
const hurtFx = () => { ui.fx.classList.remove('hurt'); void ui.fx.offsetWidth; ui.fx.classList.add('hurt'); shake = 22; buzz([60, 30, 90]); };

// ---------- отрисовка кадра ----------
function draw() {
  const c = ctx; c.setTransform(K, 0, 0, K, 0, 0); if (scene === 'off') return;
  if (scene === 'title') { drawTitle(c); return; }
  const pi = placeIdx(), e = era(); layers(pi, e);
  c.save(); if (shake > .3) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  c.drawImage(bg, 0, 0, W, H); c.save(); { const s = bgScale(); c.translate(270, bgY()); c.scale(s, s); c.translate(-270, 0); PLACES[pi].dyn(c, T); } c.restore();
  const lamp = Math.max(lampT > 0 ? 1 : 0, (S.up.lamp || 0) > 1 ? .5 : 0), cold = PLACES[pi].cold;
  if (person) { const t = person.tells; if (person.holo) { c.save(); c.globalAlpha = .72 + Math.sin(T * 23) * .12; } person.draw(c, lamp, !t.includes('shadow') && !person.holo, cold && !person.nobreath && !t.includes('breath')); if (person.holo) { c.restore(); c.fillStyle = 'rgba(120,220,255,.10)'; for (let y = (T * 40) % 9; y < H; y += 9) c.fillRect(0, y, W, 3); } }
  if (fight) fight.mons.slice().sort((a, b) => a.z - b.z).forEach(m => drawMon(c, m));
  c.drawImage(frame, 0, 0, W, H);
  if (person && !fight) person.hand(c);
  if (mirrorT > 0) drawMirror(c);
  if (punch) drawPunch(c);
  for (const p of parts) { c.globalAlpha = clamp(1 - p.t / p.l, 0, 1); el(c, p.x, p.y, p.r, p.r, p.col, 2.5); } c.globalAlpha = 1;
  if (aiming || fight) drawAim(c);
  for (const f of floats) { c.globalAlpha = clamp(2 - f.t * 1.6, 0, 1); c.save(); c.font = `${f.size}px russo`; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(f.s, f.x, f.y - f.t * 70); c.fillStyle = f.col; c.fillText(f.s, f.x, f.y - f.t * 70); c.restore(); } c.globalAlpha = 1;
  c.restore();
}
function drawMirror(c) {
  const k = Math.min(1, mirrorT * 3, (3 - mirrorT) * 3), x = 415, y = H - 150 + (1 - k) * 260;
  c.save(); c.translate(x, y); c.rotate(.12); shape(c, p => p.roundRect(-14, 90, 28, 90, 10), '#7a5236'); shape(c, p => p.ellipse(0, 0, 88, 104, 0, 0, 7), '#c9a24a');
  c.beginPath(); c.ellipse(0, 0, 74, 90, 0, 0, 7); c.save(); c.clip(); c.drawImage(bg, -230, -240, 460, 460 * H / W); c.fillStyle = 'rgba(190,220,240,.25)'; c.fillRect(-90, -110, 180, 220);
  if (person) { if (guest && guest.c.kind === 'g') { const g = c.createRadialGradient(0, 0, 2, 0, 0, 60 + Math.sin(T * 5) * 8); g.addColorStop(0, '#fffbe0'); g.addColorStop(.3, '#ffd23f'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.fillRect(-90, -110, 180, 220); } else if (!person.nomirror) { c.scale(-.52, .52); c.drawImage(person.cv, -240, -230, 480, 600); } }
  c.restore(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); cur2(c); c.restore();
}
const cur2 = c => { c.beginPath(); c.moveTo(-50, -30); c.quadraticCurveTo(-46, -62, -20, -74); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke(); };
const monPos = m => { const z = m.z, s = lerp(.24, .98, Math.pow(z, 1.5)); return { x: lerp(270, m.x, .45 + z * .55) + Math.sin(T * 3 + m.id) * 9 * z, y: lerp(H * .52, H - 300, z), s }; };
function drawMon(c, m) {
  if (m.hide > 0) return; const p = monPos(m); el(c, p.x, p.y + 330 * p.s, 130 * p.s, 22 * p.s, 'rgba(0,0,0,.4)');
  c.save(); c.translate(p.x, p.y + (m.dead ? m.dead * 260 * p.s : 0)); c.scale(p.s, p.s); if (m.dead) { c.rotate(m.dead * 1.1 * m.side); c.globalAlpha = 1 - m.dead; } if (m.hit > 0) c.translate((Math.random() - .5) * 22, 0);
  if (MON[m.k].glitch && Math.random() < .12 * MON[m.k].glitch) c.translate((Math.random() - .5) * 70, 0);
  drawMonster(c, m.k, { t: T + m.id, att: m.att }); if (m.hit > 0) { c.globalCompositeOperation = 'lighter'; el(c, 0, 0, 90, 100, `rgba(255,240,200,${m.hit * 3})`); } c.restore();
  if (!m.dead && m.hp < m.max) { const w = 90 * p.s + 24; bx(c, p.x - w / 2, p.y - 118 * p.s - 14, w, 9, '#17131f', 0, 4); bx(c, p.x - w / 2 + 1.5, p.y - 118 * p.s - 12.5, (w - 3) * Math.max(0, m.hp / m.max), 6, '#ff4a5a', 0, 3); }
}
function drawAim(c) {
  const e = era(), gx = lerp(270, aim.x, .42), gy = H - 178 + gun.kick * 50 + (gun.rel > 0 ? 90 : 0);
  c.save(); c.translate(gx, gy); c.rotate(clamp((aim.x - gx) / 620, -.35, .35) + (gun.rel > 0 ? .28 : 0)); c.scale(1.22, 1.22); drawGun(c, e, { flash: gun.flash, pump: gun.pump, ammo: gun.ammo }); c.restore();
  if (gun.rel <= 0) { const r = 40 * GUNS[e].rad * (1 + .15 * (S.up.spread || 0)), k = gun.kick * 26, col = e === 4 ? '#7ce7ff' : '#fff'; c.save(); c.translate(aim.x, aim.y); for (const [w, q] of [[7, INK], [3.4, col]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r + k, 0, 7); for (const a of [0, 1.571, 3.142, 4.712]) { c.moveTo(Math.cos(a) * (r + k - 8), Math.sin(a) * (r + k - 8)); c.lineTo(Math.cos(a) * (r + k + 13), Math.sin(a) * (r + k + 13)); } c.stroke(); } el(c, 0, 0, 3.6, 3.6, '#ff4a5a'); c.restore(); }
}
function drawPunch(c) {
  const p = punch, k = p.k, s = lerp(.25, 1.5, k * k), x = lerp(270 + p.side * 60, 270 + p.side * 118, k), y = lerp(H * .62, H * .55, k);
  if (p.wait) { c.fillStyle = 'rgba(214,38,59,.22)'; c.fillRect(p.side < 0 ? 0 : 270, 0, 270, H); txt(c, p.side < 0 ? 'СЛЕВА!' : 'СПРАВА!', 270 + p.side * 130, H * .27, 40, '#fff', 'russo'); }
  c.save(); c.translate(x, y); c.rotate(p.side * .2); c.scale(s, s); const col = era() === 4 ? '#c9d0dd' : '#e8b48f';
  shape(c, q => q.roundRect(-46, 40, 92, 240, 26), era() === 0 ? '#b3203a' : era() === 4 ? '#8e949e' : '#26222d'); shape(c, q => q.roundRect(-72, -62, 144, 122, 40), col); for (let i = 0; i < 4; i++) shape(c, q => q.roundRect(-68 + i * 34, -74, 34, 66, 15), col, { line: 4 }); shape(c, q => q.roundRect(-66, 8, 92, 34, 16), col, { line: 4 }); if (era() < 4) { bx(c, -30, -20, 26, 15, '#f0c24a', 4, 4); } c.restore();
}

// ---------- титульная картинка ----------
let titleP = null;
function drawTitle(c) {
  const e = titleP ? titleP.e : 0, pi = titleP ? titleP.pi : 0;
  if (!titleP) { const mk = (l, n, t) => { const L = parseLook(l, n); return { L, t }; }; titleP = { e: 0, pi: 0, q: [mk('gm hat=platok w=coat/222', 'a'), mk('m w=crimson x=chain,gold m=grin big', 'b'), mk('m thin hat=top w=suit/26222d s=pale', 'c', 1), mk('m hat=space w=astro', 'd')] }; }
  if (!bg || bg.pi !== 't') { bg = mkLayer(g => {
    const s = bgScale(); g.save(); g.translate(270, 0); g.scale(s, s); g.translate(-270, 0); PLACES[0].draw(g); g.restore();
    const y = H * .47; g.save(); g.translate(270, y); const E = ERAS[0];
    const gl = g.createRadialGradient(0, 40, 20, 0, 40, 330); gl.addColorStop(0, 'rgba(255,206,122,.75)'); gl.addColorStop(1, 'rgba(255,206,122,0)'); g.fillStyle = gl; g.fillRect(-280, -300, 560, 640);
    shape(g, p => p.roundRect(-196, -128, 392, 304, 8), E.wall, { shade: .3 }); for (let x = -176; x < 190; x += 28) ln(g, [x, 66, x, 172], 2.5, 'rgba(0,0,0,.25)');
    shape(g, p => { p.moveTo(-222, -128); p.lineTo(222, -128); p.lineTo(198, -176); p.lineTo(-198, -176); p.closePath(); }, '#8c2f39'); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,240,210,.85)'; g.beginPath(); g.moveTo(-222 + i * 55.5, -128); g.lineTo(-194 + i * 55.5, -128); g.lineTo(-173 + i * 49.5, -176); g.lineTo(-198 + i * 49.5, -176); g.fill(); }
    bx(g, -168, -104, 336, 158, '#ffdf9a', 7, 5); ['vodka', 'beer', 'soda', 'milk', 'cigs', 'choco', 'tape', 'gum'].forEach((k, i) => { g.save(); g.translate(-160 + i * 40.5, -100 + (i % 2) * 4); g.scale(.4, .4); ICON[k](g); g.restore(); }); bx(g, -168, -60, 336, 7, '#8a6238', 3); for (const x of [-84, 0, 84]) ln(g, [x, -104, x, 54], 5, '#5f655f');
    shape(g, p => p.roundRect(-206, 50, 412, 20, 4), E.sill); bx(g, 120, 84, 58, 92, '#234f45', 5, 3); el(g, 132, 130, 4, 4, '#d8c9a0', 2); g.save(); g.translate(-84, 118); g.rotate(-.04); bx(g, -72, -20, 144, 40, '#d9c39a', 4, 2); txt(g, 'ушёл за хлебом', 0, 1, 23, '#8c2f39', 'neucha'); g.restore();
    const lad = parseLook('boy hat=ushanka w=puffer/3f6fc4 x=freckles', 'x'); g.save(); g.beginPath(); g.rect(-164, -56, 328, 104); g.clip(); g.translate(0, -8); g.scale(.36, .36); drawPerson(g, lad, {}); g.restore();
    g.restore();
  }); bg.pi = 't'; }
  c.drawImage(bg, 0, 0, W, H); const y = H * .47;
  titleP.q.forEach((q, i) => { const x = 52 + i * 146 + Math.sin(T * .8 + i * 2) * 3, py = y + 176; c.save(); c.translate(x, py); c.scale(.42, .42); if (!q.t) { c.save(); c.globalAlpha = .4; el(c, 74, 190, 150, 30, '#0a0520'); c.restore(); } drawPerson(c, q.L, { blink: (T + i) % 3.7 < .12, lookX: Math.sin(T * .5 + i) }); c.restore(); });
  c.save(); PLACES[0].dyn && snow(c, T); c.restore();
  c.save(); const f = flick(T, .6); c.shadowColor = '#ff5a4a'; c.shadowBlur = 26 * f; txt(c, 'НОЧНОЙ', 270, H * .085 + 8, 62, f > .5 ? '#ffe9d0' : '#a08a80', 'russo'); txt(c, 'ЛАРЁК', 270, H * .085 + 74, 84, f > .5 ? '#ff5a4a' : '#7a2a28', 'russo'); c.restore();
}

// ---------- иконки кнопок ----------
const TI = {
  lamp: c => { shape(c, p => { p.moveTo(14, 38); p.lineTo(58, 38); p.lineTo(58, 62); p.lineTo(14, 62); p.closePath(); }, '#c9343f', { line: 5 }); shape(c, p => { p.moveTo(58, 38); p.lineTo(80, 26); p.lineTo(80, 74); p.lineTo(58, 62); p.closePath(); }, '#ffd23f', { line: 5 }); for (const [a, b, d] of [[86, 30, 98], [88, 50, 100], [86, 70, 98]]) ln(c, [a, b, d, b + (b - 50) * .3], 5, '#ffd23f'); },
  mirror: c => { shape(c, p => p.roundRect(42, 64, 16, 32, 6), '#a9743f', { line: 5 }); shape(c, p => p.ellipse(50, 38, 30, 33, 0, 0, 7), '#c9a24a', { line: 5 }); el(c, 50, 38, 20, 24, '#bfe0ee', 4); cur(c, [38, 34, 40, 22, 50, 20], 5, '#fff'); },
  money: c => { shape(c, p => p.roundRect(8, 26, 84, 50, 5), '#8fc79a', { line: 5 }); el(c, 50, 51, 15, 17, '#dff0dc', 4); txt(c, 'Р', 50, 52, 24, '#23362c'); },
  phone: c => { shape(c, p => p.roundRect(28, 8, 44, 84, 9), '#20242f', { line: 5 }); bx(c, 35, 18, 30, 58, '#7ce7ff', 0, 3); ln(c, [40, 46, 48, 54, 60, 36], 6, '#12a877'); },
  doc: c => { shape(c, p => p.roundRect(20, 10, 60, 80, 6), '#8c2f39', { line: 5 }); el(c, 50, 40, 15, 15, '#e3b23c', 4); bx(c, 32, 64, 36, 7, '#e3b23c'); },
  ask: c => { shape(c, p => { p.moveTo(12, 18); p.lineTo(88, 18); p.lineTo(88, 66); p.lineTo(48, 66); p.lineTo(28, 88); p.lineTo(30, 66); p.lineTo(12, 66); p.closePath(); }, '#fffdf6', { line: 5 }); txt(c, '?', 50, 44, 42, INK); },
  book: c => { shape(c, p => p.roundRect(20, 10, 62, 80, 5), '#3f6b5a', { line: 5 }); bx(c, 34, 24, 38, 18, '#f6ecc9', 4); for (const y of [20, 36, 52, 68, 82]) ln(c, [14, y, 26, y], 5, '#c9ced6'); },
  shutter: c => { bx(c, 12, 14, 76, 72, '#5f6b7d', 6, 4); for (const y of [30, 44, 58, 72]) ln(c, [16, y, 84, y], 4, INK); },
  cat: c => { shape(c, p => { p.moveTo(18, 84); p.quadraticCurveTo(12, 44, 22, 14); p.lineTo(40, 32); p.lineTo(60, 32); p.lineTo(78, 14); p.quadraticCurveTo(88, 44, 82, 84); p.closePath(); }, '#d98a3a', { line: 5 }); for (const x of [36, 64]) el(c, x, 52, 7, 8, '#c9f06a', 3); for (const x of [36, 64]) el(c, x, 52, 2, 6, INK); shape(c, p => { p.moveTo(45, 62); p.lineTo(55, 62); p.lineTo(50, 69); p.closePath(); }, '#e0607a', { line: 3 }); for (const s of [-1, 1]) { ln(c, [50 + s * 14, 66, 50 + s * 40, 62], 2.5); ln(c, [50 + s * 14, 70, 50 + s * 40, 74], 2.5); } },
  grille: c => { bx(c, 12, 12, 76, 76, '#ffdf9a', 6, 4); for (const x of [30, 50, 70]) ln(c, [x, 12, x, 88], 8, '#5f655f'); for (const y of [36, 62]) ln(c, [12, y, 88, y], 7, '#5f655f'); },
  heart: c => shape(c, p => { p.moveTo(50, 86); p.bezierCurveTo(-10, 48, 14, 6, 50, 32); p.bezierCurveTo(86, 6, 110, 48, 50, 86); }, '#e0364a', { line: 6 }),
  rel: c => { for (const x of [22, 44, 66]) { shape(c, p => p.roundRect(x - 9, 18, 18, 66, 4), '#d6263b', { line: 5, dx: 5 }); bx(c, x - 9, 62, 18, 22, '#e3b23c', 5); } }, dmg: c => { c.save(); c.translate(50, 16); c.scale(.33, .33); drawGun(c, 1); c.restore(); }, spread: c => { el(c, 50, 50, 34, 34, null, 13); el(c, 50, 50, 34, 34, null, 6, '#ffd23f'); for (const a of [0, 1.57, 3.14, 4.71]) ln(c, [50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24, 50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46], 6, '#ffd23f'); el(c, 50, 50, 5, 5, '#ff4a5a'); },
  goods: c => { c.save(); c.scale(.66, .66); c.translate(4, 38); ICON.vodka(c); c.translate(46, 6); ICON.choco(c); c.restore(); }, charm: c => { ICON.tape(c); }, detector: c => { shape(c, p => p.roundRect(14, 44, 72, 42, 8), '#3a3f4c', { line: 5 }); bx(c, 26, 10, 48, 40, '#8fc79a', 5); bx(c, 24, 58, 52, 9, '#b58aff'); }, heal: c => { shape(c, p => p.roundRect(12, 24, 76, 58, 9), '#f4f1ee', { line: 5 }); bx(c, 43, 34, 14, 38, '#d6263b'); bx(c, 31, 46, 38, 14, '#d6263b'); },
};
TI.hp = TI.heart;
const imgs = {}; const icon = (k, set = ICON) => imgs[k + (set === TI ? '!' : '')] ||= (() => { const c = mkCanvas(150, 150), g = c.getContext('2d'); g.scale(1.5, 1.5); set[k](g); return c.toDataURL(); })();
const HEART = f => `<svg viewBox="0 0 24 24"><path d="M12 21C-2 12 3 2 12 7.5 21 2 26 12 12 21Z" fill="${f ? '#ff4a5a' : '#3a2f58'}" stroke="#0c0918" stroke-width="2"/></svg>`;

// ---------- интерфейс ----------
function setEra() { app.className = 'era' + era(); }
function hud() {
  const n = night; if (!n) return; const p = clamp(n.i / Math.max(1, n.list.length), 0, 1), m = 22 * 60 + p * 8 * 60, h = (m / 60 | 0) % 24;
  $('#clock').textContent = String(h).padStart(2, '0') + ':' + String(m % 60 | 0).padStart(2, '0'); $('#nightno').textContent = S.endless ? 'Ночь ' + (S.night + 1) : ERAS[era()].y + ', ночь ' + (S.night % 3 + 1);
  const pl = planOf(); $('#planfill').style.width = clamp(n.earned / pl * 100, 0, 100) + '%'; $('.planbar').classList.toggle('full', n.earned >= pl); $('#plantext').textContent = `Касса ${rub(n.earned).replace(/ [р₽].*$/, '')} из ${rub(pl)}`;
  $('#hearts').innerHTML = Array.from({ length: n.hpMax }, (_, i) => HEART(i < n.hp)).join('');
}
let sel = null, deskPanel = '';
const setPanel = h => { deskPanel = h; desk(); };
function desk() {
  const d = ui.desk; if (scene !== 'night') { d.hidden = true; return; } const was = d.hidden; d.hidden = false; const plain = !fight && !aiming && !deskPanel; if (!plain && !was) d.style.minHeight = d.offsetHeight + 'px'; else d.style.minHeight = '';
  if (fight) { deskFight(); if (was) resize(); return; }
  if (deskPanel) { d.innerHTML = deskPanel; return; }
  if (aiming) { d.innerHTML = `<div class="fight"><p>Ткни в покупателя, чтобы выстрелить. Уверен, что это не человек?</p><button class="big dark" data-act="lower">Опустить ствол</button></div>`; if (was) resize(); return; }
  const c = guest && guest.c, on = c && guest.open, e = era(), dis = on ? '' : 'disabled';
  const free = c && c.free, adult = c && GOODS[c.want][2] && e > 0;
  const tool = (a, ic, l, ok, extra = '', cls = '') => `<button class="tool ${cls}" data-act="${a}" ${ok ? '' : 'disabled'}><img src="${icon(ic, TI)}" alt=""><span>${l}</span>${extra}</button>`;
  const mir = TELL_UNLOCK('mirror');
  d.innerHTML = `<div class="tools">${tool('ask', 'ask', 'Спросить', on && !guest.asked)}${tool('lamp', 'lamp', 'Лампа', on, '', lampT > 0 ? 'on' : '')}${tool('mirror', 'mirror', 'Зеркало', on && mir && night.mirrors > 0, mir ? `<em>${night.mirrors}</em>` : '')}${tool('money', e > 2 ? 'phone' : 'money', e > 2 ? 'Перевод' : 'Деньги', on && !free)}${tool('doc', 'doc', 'Паспорт', on && adult)}${tool('book', 'book', 'Тетрадь', true)}</div>
  <div class="shelf">${ERAGOODS[e].map(k => `<button class="good ${sel === k ? 'sel' : ''}" data-good="${k}" aria-label="${GOODS[k][0]}"><img src="${icon(k)}" alt=""><span>${rub(price(k))}</span></button>`).join('')}</div>
  ${sel && on ? free ? `<div class="acts"><button class="big" data-act="sell">Отдать даром<small>${GOODS[sel][0]}</small></button><button class="big dark" data-act="unsel">Передумал</button></div>` : `<div class="acts three"><button class="big" data-act="sell">Продать<small>${rub(price(sel))}</small></button><button class="big dark" data-act="cheat">Обсчитать<small>${rub(price(sel) * 1.4)}</small></button><button class="big dark" data-act="unsel" aria-label="Убрать товар">×</button></div>` : `<div class="acts"><button class="big dark" data-act="refuse" ${dis}>Послать<small>закрыть окно</small></button><button class="big hot" data-act="gun" ${dis}>Дробовик<small>если не человек</small></button></div>`}`;
  if (was) resize();
}
function deskFight() {
  const G = GUNS[era()]; ui.desk.innerHTML = `<div class="fight"><p id="ftext">${fight.text}</p><div class="shells" id="shells"></div><div class="reload"><i id="relbar"></i></div><button class="big hot" data-act="reload">Зарядить<small>${G.n}</small></button></div>`; shells();
}
const shells = () => { const s = $('#shells'); if (s) s.innerHTML = Array.from({ length: GUNS[era()].mag }, (_, i) => `<i class="${i < gun.ammo ? '' : 'e'}"></i>`).join(''); };
const TELL_UNLOCK = k => { const n = S.endless ? 14 : S.night; return TELL_ORDER.indexOf(k) <= n; };
function hint(id, text, force) { if (!force && M.hints[id]) return; M.hints[id] = 1; saveM(); ui.hint.textContent = text; ui.hint.hidden = false; hintT = T + clamp(text.length * .075, 5, 9); }
let hintT = 0;
const screen = (html, cls = '') => { ui.screen.innerHTML = html; ui.screen.className = 'on ' + cls; ui.screen.scrollTop = 0; };
const noScreen = () => { ui.screen.className = ''; ui.screen.innerHTML = ''; };
let tapWait = null; const btn = () => new Promise((y, n) => { tapWait = { y, n }; });
async function ask(html) { screen(html); const g = gen, r = await btn(); if (g !== gen) throw ABORT; SND.play('click', .8); return r; }

// ---------- листы: тетрадь, деньги, паспорт ----------
function openSheet(html) { ui.sheet.innerHTML = `<div class="in"><div class="body">${html}</div><button class="big close" style="background:#ffb52e;color:#1a1020" data-act="closesheet">Понятно</button></div>`; ui.sheet.hidden = false; }
function openBook() {
  SND.play('page'); const n = S.endless ? 14 : S.night, known = TELL_ORDER.filter(TELL_UNLOCK);
  openSheet(`<div class="note"><h3>Как узнать нечисть</h3>${known.map((k, i) => `<p><b class="${i === n ? 'new' : ''}">${TELLS[k][0]}.</b> ${TELLS[k][1]}</p>`).join('')}<p>Хватит одной приметы.</p>${S.endless ? '' : `<h3 class="pg">Страница ${n + 1}</h3><p>${PAGES[n]}</p>`}</div>`);
}
function faceTo(cv, L, o = {}) { const r = cv.getBoundingClientRect(), k = 2; cv.width = Math.max(60, r.width) * k; cv.height = Math.max(60, r.height) * k; const g = cv.getContext('2d'); g.translate(cv.width / 2, cv.height * .5); const s = cv.width / 210; g.scale(s, s); o.skull ? (g.scale(1.5, 1.5), PROP.skull(g)) : drawPerson(g, L, o); }
function openMoney() {
  const c = guest.c, e = era(), y = ERAS[e].y, dead = person.tells.includes('money'), fk = c.fake; SND.play(e > 2 ? 'tap' : 'notes', .8);
  const sum = rub(price(c.want));
  if (e > 2) openSheet(`<div class="phone ${fk ? 'fake' : ''}"><div class="ok"></div><p>${dead ? 'Перевод с того света' : fk ? 'Перивод выполнен (честно)' : 'Перевод выполнен'}</p><h3>${sum}</h3><p>${dead ? '31 ноября 1893, 25:61' : fk ? 'Картинка сохранена в галерею' : '24 декабря ' + y + ', 0' + (1 + (hashStr(c.name) % 5)) + ':' + (10 + hashStr(c.name) % 49)}<br>Отправитель: ${dead ? 'покойный' : c.name.split(',')[0]}</p></div><p class="cap">${dead ? 'Дата не бывает такой. Это не человек.' : fk ? 'Галочка нарисована. Денег нет.' : 'С деньгами порядок.'}</p>`);
  else {
    openSheet(`<div class="bill ${fk ? 'fake' : dead ? 'dead' : ''}"><canvas id="bf"></canvas><div><h3>${sum}</h3><p>${fk ? 'БИЛЕТ БАНКА ПРИКОЛОВ<br>Поделка карается аплодисментами' : dead ? 'БИЛЕТ В ОДИН КОНЕЦ<br>Обмену не подлежит. Никто не подлежит' : 'БИЛЕТ БАНКА<br>Подделка преследуется по закону'}</p><p class="yr">${dead ? (hashStr(c.name) % 2 ? 1793 : 2093) : fk ? 'год: примерно' : y - (hashStr(c.name) % 3 && e ? 3 : 0)}</p></div></div><p class="cap">${dead ? 'С портрета смотрит череп, год чужой. Это не человек.' : fk ? 'Фальшивка. Жулик, но живой.' : 'Настоящая. С деньгами порядок.'}</p>`);
    faceTo($('#bf'), parseLook(fk ? 'm n=clown h=wild c=red s=white m=grin' : 'gp bd=must w=suit/3f5a4d x=medal', 'bill'), { skull: dead });
  }
}
function openDoc() {
  const c = guest.c, y = ERAS[era()].y, h = hashStr(c.name), by = c.age ? y - c.age : c.kind === 'h' ? y - 22 - h % 34 : null; SND.play('paper');
  openSheet(`<div class="pass"><div><canvas id="df"></canvas><p>${c.kind === 'h' ? c.name.split(',')[0] : 'Чернила расплылись'}<br><br>Год рождения:<br><b style="font:400 30px/1.1 russo">${by || 'не разобрать'}</b><br><br>Сейчас ${y}</p></div></div><p class="cap">${c.age ? `Выходит, ${c.age}. Восемнадцати нет.` : by ? `Выходит, ${y - by}. Можно.` : 'Страницы слиплись. Пахнет сырой землёй.'}</p>`);
  faceTo($('#df'), person.L);
}

// ---------- действия у окна ----------
function act(a) {
  if (a === 'pause') return pauseMenu(); if (a === 'book') return openBook();
  if (a === 'closesheet') { ui.sheet.hidden = true; ui.sheet.innerHTML = ''; SND.play('click', .6); return; }
  if (a === 'reload') return reload(true); if (a === 'lower') { aiming = false; person.fear = 0; desk(); SND.play('gclose', .7); if (guest) { guest.open = true; say(guest.c.name, guest.c.hi, { pat: 1, mon: guest.c.kind === 'm' }); desk(); } return; }
  if (!guest || !guest.open) return; const c = guest.c;
  if (a === 'ask') { guest.asked = true; desk(); SND.play('click'); say(c.name, c.ask, { pat: 1, mon: c.kind === 'm' }); guest.pat = Math.min(1, guest.pat + .12); }
  if (a === 'lamp') { lampT = 3.2; SND.play('lamp'); desk(); }
  if (a === 'mirror') { mirrorT = 3; night.mirrors--; SND.play('glass'); desk(); }
  if (a === 'money') openMoney(); if (a === 'doc') openDoc();
  if (a === 'unsel') { sel = null; SND.play('slide', .6); desk(); }
  if (a === 'sell' || a === 'cheat') { if (sel !== c.want) { SND.play('err'); person.fear = -1; guest.pat -= .22; say(c.name, pick(GEN.wrong), { pat: 1 }); sel = null; desk(); setTimeout(() => { if (person) person.fear = 0; }, 900); return; } close({ t: a }); }
  if (a === 'refuse') close({ t: 'refuse' });
  if (a === 'gun') { aiming = true; guest.open = false; aim = { x: 270, y: H * .33 }; gun.ammo = GUNS[era()].mag; gun.rel = 0; sel = null; person.fear = 1; SND.play(era() < 2 ? 'gclose' : 'gpump'); buzz(40); desk(); say(c.name, c.kid ? '…' : c.kind === 'h' ? pick(GEN.aimHuman) : pick(GEN.aimMon), { mon: c.kind === 'm' }); }
}
function close(r) { if (!guest) return; const q = guest; q.open = false; endTyping(); q.y(r); }

function earn(u, x = 270, y = H - 150) { night.earned = Math.max(0, night.earned + u); floatTxt((u > 0 ? '+' : '−') + rub(Math.abs(u)), x, y, u > 0 ? '#ffd23f' : '#ff6a6a'); hud(); }
const con = v => { S.con = clamp(S.con + v, 0, 100); };
function damage(n = 1) { night.bites = (night.bites || 0) + 1; hurtFx(); SND.play('hurt'); if (night.grille > 0) { night.grille--; floatTxt('Решётка держит!', 270, H * .4, '#c9ced6', 32); SND.play('impact'); return; } night.hp -= n; floatTxt('−' + n, 270, H * .42, '#ff4a5a', 58); hud(); if (night.hp <= 0) { SND.play('pdie'); throw DEAD; } }

// Один покупатель от входа до выхода
async function serve(c) {
  const p = new Person(c.look, c.name, c.tells); p.nomirror = c.kind === 'm'; p.nobreath = c.kind === 'g'; if (c.kind === 'g') p.tells = ['shadow'];
  sel = null; lampT = (S.up.lamp || 0) > 0 ? 2.2 : 0; if (!M.seen.includes(c.key)) { M.seen.push(c.key); } S.used.push(c.key);
  await enter(p, Math.random() < .5 ? -1 : 1);
  if (c.kind === 'm' && (S.up.cat || 0) && Math.random() < [0, .6, .95][S.up.cat]) { SND.hiss(); floatTxt('Барсик: ШШШ!', 270, H - 70, '#ffb35a', 34); await wait(.3); }
  const mon = c.kind === 'm'; const res = new Promise((y, n) => { guest = { c, open: true, asked: false, pat: 1, y, rej: n, life: (S.night === 0 && !S.endless ? 90 : 48) * (1 + .3 * (S.up.charm || 0)) }; });
  say(c.name, c.hi, { pat: 1, mon }); desk();
  if (S.night === 0 && !S.endless) { hint('sell', 'Читай, чего хочет. Тапни товар на полке и жми «Продать».'); if (night.i === 2) hint('lamp', 'Какой-то он не такой. Нажми «Лампа» и глянь на стену: тень есть?'); }
  if (c.fake) hint('fake', 'Проверяй деньги. Кнопка слева от паспорта.'); if (c.age && era() === 1) hint('age', 'Молодой покупатель берёт взрослое? Глянь паспорт.'); if (c.free) hint('free', 'Денег у него нет. Можно отдать даром. Люди такое помнят.');
  const r = await res; const val = price(c.want); lampT = 0; mirrorT = 0; ui.hint.hidden = true;
  try { await outcome(c, r, val, p); } finally { guest = null; }
}
async function outcome(c, r, val, p) {
  const mon = c.kind === 'm', o = { mon };
  if (r.t === 'shot') {
    if (mon) { await reveal(c, .62, 2); earn(5); con(1); return; }
    if (c.kind === 'g') { SND.play('thunder'); burst(270, H * .5, 26, ['#fff3b0', '#ffd23f']); person = null; ui.bubble.hidden = true; con(-12); floatTxt('Это был добрый дух', 270, H * .4, '#ff8a94', 30); await wait(1.6); damage(1); await wait(.8); return; }
    p.fear = 1; con(-14); night.shotH++; ui.bubble.hidden = true; burst(270, H * .3, 16, ['#6b5140', '#d8c9a0', '#3a2e2a'], 340); await leave(pick([-1, 1]), .35); say('Радио «Ночь»', pick(GEN.shotHuman), { pitch: 200 }); await wait(3.2); ui.bubble.hidden = true;
    const f = S.fl.petrov ? 3 : 7; earn(-f); floatTxt(S.fl.petrov ? 'Петров: «Я ослеп»' : 'Штраф от ментов', 270, H * .5, '#ff8a94', 28); SND.play('ring1', .7); await wait(1.5); return;
  }
  if (r.t === 'sell' || r.t === 'cheat') {
    sel = null; desk(); S.sold++;
    if (mon) { SND.play('coins'); await speak(c.name, c.ok, o); await reveal(c, .86, 0, true); return; }
    if (c.kind === 'g') { SND.play('good'); con(6); await speak(c.name, c.ok); burst(270, H * .5, 30, ['#fff3b0', '#ffd23f', '#fff']); person = null; ui.bubble.hidden = true; earn(8); if (night.hp < night.hpMax) { night.hp++; hud(); } if (c.set) S.fl[c.set] = 1; await wait(.9); return; }
    if (c.free) { con(8); if (c.set) S.fl[c.set] = 1; earn(-val * .5); SND.play('good'); await speak(c.name, c.ok); await leave(); return; }
    if (c.fake) { SND.play('denied'); earn(-val); floatTxt('Фальшивка!', 270, H * .45, '#ff8a94', 34); await speak(c.name, c.ok); await leave(); return; }
    let v = val; if (r.t === 'cheat') { if (Math.random() < .24) { SND.play('err'); p.fear = -1; con(-2); await speak(c.name, pick(GEN.cheatSeen)); if (Math.random() < .5) { SND.play('impact'); burst(270, H * .45, 10, '#a34a44'); floatTxt('Кирпич!', 270, H * .4, '#ff8a94', 40); await leave(1, .4); damage(1); } else await leave(1, .4); return; } v = val * 1.4; con(-3); S.cheated++; }
    if (c.tip) v += 3; SND.play('register', .8); SND.play('coins', .6, 1, .15); earn(v); if (c.set) S.fl[c.set] = 1; if (c.age) { con(-8); night.minor++; } else if (c.id === 'kolyan0') con(-8); else con(.6);
    await speak(c.name, c.ok); await leave(); return;
  }
  // послал или не дождались
  if (r.t === 'refuse') SND.play('shutter', .8); if (c.setno && r.t === 'refuse') S.fl[c.setno] = 1;
  await speak(c.name, r.t === 'slow' ? pick(GEN.slow) + ' ' + c.no : c.no, o);
  if (r.t === 'refuse') { if (mon) { earn(1.5); floatTxt('Не впустил', 270, H * .5, '#9fe0b0', 26); } else if (c.fake || c.age || c.id === 'kolyan0') { con(5); floatTxt('Правильно', 270, H * .5, '#9fe0b0', 28); } else if (c.kind === 'g') con(-5); else con(-1.5); }
  await leave(pick([-1, 1]));
}

// ---------- нечисть ----------
let monId = 0;
const mkMon = (k, z, x) => { const m = MON[k], hp = m.hp * (1 + diff() * .09) * (1 - .06 * (S.pity || 0)); return { k, id: ++monId, z, x: x ?? 110 + Math.random() * 320, hp, max: hp, sp: m.sp * (1 + diff() * .03) * (1 - .085 * (S.pity || 0)), att: 0, hit: 0, hide: 0, dead: 0, side: Math.random() < .5 ? -1 : 1, cd: 1 + Math.random() * 2, w: 0 }; };
async function reveal(c, z, dmg, bite) {
  const k = c.mk || pick(ERAMON[era()]); SND.play('riser', .8); shake = 10; ui.bubble.hidden = true; await wait(.35); const x = 270; person = null; SND.any('growl', 8, 1, .85); burst(x, H * .5, 22, ['#5b8a45', '#2a1b3a', '#8c1f2f']); shake = 20; buzz(120);
  const m = mkMon(k, z, x); m.hp -= dmg; if (dmg) m.hit = .3; const list = [m]; const extra = diff() > 9 ? 2 : diff() > 4 ? 1 : 0; const q = Array.from({ length: extra }, (_, i) => ({ k: pick(ERAMON[era()]), t: 2 + i * 2 })); if (m.hp <= 0) m.hp = .4;
  if (bite) { m.att = 1; damage(1); m.z = .7; m.att = 0; }
  await battle(list, q, MON[k].n + '. Целься в голову!');
}
async function assault() {
  SND.play('static'); ui.radio.textContent = '03:00. Радио замолчало. Кто-то скребётся.'; ui.radio.hidden = false; await wait(2.4); ui.radio.hidden = true; SND.play('thunder', .8); shake = 12;
  const n = Math.min(9, 3 + Math.round(diff() / 2.4)), gap = Math.max(1.05, 2.5 - diff() * .1); hint('fight', 'Тапай по нечисти. В голову больнее. Кончились патроны, жми «Зарядить».');
  await battle([], Array.from({ length: n }, (_, i) => ({ k: pick(ERAMON[era()]), t: i * gap })), 'Налёт! Не подпускай к окну');
  earn(3); floatTxt('Отбились!', 270, H * .4, '#9fe0b0', 44); SND.play('good'); await wait(1.2);
}
function battle(mons, queue, text) {
  return new Promise((y, n) => { gun.ammo = GUNS[era()].mag; gun.rel = 0; fight = { mons, queue, t: 0, y, rej: n, text }; aim = { x: 270, y: H * .4 }; SND.fight(true); desk(); }).finally(() => { fight = null; SND.fight(false); if (scene === 'night') desk(); });
}
function stepFight(dt) {
  const f = fight; f.t += dt; while (f.queue.length && f.queue[0].t <= f.t && f.mons.filter(m => !m.dead).length < 4) { const q = f.queue.shift(); f.mons.push(mkMon(q.k, .02)); SND.any('growl', 8, .8); }
  if (f.queue.length && !f.mons.some(m => !m.dead)) f.queue.forEach((q, i) => q.t = Math.min(q.t, f.t + i * 1.2));
  for (const m of f.mons) {
    if (m.dead) { m.dead = Math.min(1, m.dead + dt * 2.2); continue; } const M0 = MON[m.k]; m.hit = Math.max(0, m.hit - dt); m.cd -= dt;
    if (M0.blink) { if (m.hide > 0) m.hide -= dt; else if (m.cd < 0) { m.hide = .55; m.cd = 2.4; m.x = 90 + Math.random() * 360; SND.play('glitch', .5); } }
    if (M0.dodge && m.cd < 0) { m.cd = 1.1 + Math.random() * 1.6; m.tx = clamp(m.x + (Math.random() < .5 ? -1 : 1) * 130, 80, 460); } if (m.tx) { m.x += (m.tx - m.x) * dt * 6; }
    const frozen = M0.stop && Math.hypot(monPos(m).x - aim.x, monPos(m).y - aim.y) < 95;
    if (m.w > 0) { m.w += dt; m.att = Math.min(1, m.w / .75); if (m.w > .8) { m.w = 0; m.att = 0; m.z = .52; SND.play('bite'); damage(1); } }
    else if (m.z >= 1) { m.w = .01; SND.any('growl', 8, 1, 1.15); } else if (!(m.hit > 0)) m.z = Math.min(1, m.z + dt * m.sp * .27 * (frozen ? .25 : 1));
  }
  if (gun.rel > 0) { gun.rel -= dt; const b = $('#relbar'), full = relTime(); if (b) b.style.width = clamp(100 - gun.rel / full * 100, 0, 100) + '%'; if (gun.rel <= 0) { gun.ammo = GUNS[era()].mag; SND.play(era() < 2 ? 'gclose' : 'gpump'); shells(); if (b) b.style.width = '0%'; } }
  if (!f.queue.length && f.mons.every(m => m.dead >= 1)) f.y();
}
const relTime = () => GUNS[era()].rel * (1 - .16 * (S.up.rel || 0));
function reload(manual) { if (!fight || gun.rel > 0 || gun.ammo >= GUNS[era()].mag) return; gun.rel = relTime(); SND.play(era() < 2 ? 'gopen' : 'gpump'); SND.play('gload', 1, 1, relTime() * .5); }
function shoot(x, y) {
  aim = { x, y }; const e = era(), G = GUNS[e];
  if (aiming) { const c = guest.c; if (Math.abs(x - 270) > 170 || y < H * .15) { return; } if (c.kid) { SND.play('err'); say('Ты сам себе', GEN.aimKid, { pitch: 210 }); aiming = false; person.fear = 0; guest.open = true; desk(); return; } aiming = false; fireFx(); close({ t: 'shot' }); desk(); return; }
  if (!fight || gun.rel > 0) return; if (gun.ammo <= 0) { SND.play('latch'); reload(); return; }
  gun.ammo--; shells(); fireFx(); const rad = 40 * G.rad * (1 + .15 * (S.up.spread || 0)), dmg = G.dmg * (1 + .25 * (S.up.dmg || 0)); let hits = 0;
  for (const m of fight.mons.filter(m => !m.dead && m.hide <= 0).sort((a, b) => b.z - a.z)) {
    const p = monPos(m), head = Math.hypot(x - p.x, y - p.y) < 74 * p.s + rad * .5, body = Math.abs(x - p.x) < 135 * p.s + rad * .25 && y > p.y && y < p.y + 340 * p.s; if (!head && !body) continue;
    const d = (head ? 2 : 1) * dmg * (hits ? .5 : 1); m.hp -= d; m.hit = .22; m.z = Math.max(.03, m.z - (head ? .13 : .07)); if (m.w > 0) { m.w = 0; m.att = 0; } burst(p.x, p.y + (head ? 0 : 60 * p.s), 9, ['#5b8a45', '#7fb05a', '#2f5a2a'], 240, 8); if (head) floatTxt('В табло!', p.x, p.y - 60, '#ffd23f', 26); hits++;
    if (m.hp <= 0) { m.dead = .01; S.kills++; night.kills++; earn(2, p.x, p.y); SND.any('mdie', 6); SND.play('splat', .7); burst(p.x, p.y + 30, 24, ['#5b8a45', '#8fc760', '#2f5a2a', '#8c1f2f'], 360, 11); } else SND.any('mpain', 3, .9);
  }
  if (gun.ammo <= 0) reload();
}
function fireFx() { gun.flash = 1; gun.kick = 1; gun.pump = 1; shake = Math.max(shake, 15); buzz(45); SND.play(era() < 2 ? 'shot1' : 'shot2', 1, .94 + Math.random() * .1); }

// ---------- босс ----------
async function bossScene() {
  const e = era(), B = BOSS[e], n = placeIdx(), pl = planOf(), ok = night.earned >= pl; hud(); SND.play('doorbell');
  await ask(`<div class="panel solid" style="justify-content:center"><h2>Ночь кончилась</h2><div class="stats"><span>Касса</span><b>${rub(night.earned)}</b><span>План Гены${S.debt ? ' с долгом' : ''}</span><b>${rub(pl)}</b><span>${ok ? 'Сверх плана, это твоё' : 'Не хватает'}</span><b class="${ok ? 'g' : 'r'}">${rub(Math.abs(night.earned - pl))}</b><span>Нечисти пристрелено</span><b>${night.kills}</b>${night.shotH ? `<span>Стрелял по людям</span><b class="r">${night.shotH}</b>` : ''}${night.minor ? `<span>Продал детям</span><b class="r">${night.minor}</b>` : ''}</div><p class="sub">${ok ? 'Идёт Гена. Можно не сжиматься.' : 'Идёт Гена. Сожмись.'}</p><button class="big" data-r="1">Открыть Гене</button></div>`);
  noScreen(); setPanel(`<div class="fight"><p style="font-size:18px">${B.n}</p><p>${ok ? 'Касса сошлась. Можно дышать.' : e === 0 ? 'Держи витрину. Тебя он не тронет, а ларёк тронет.' : 'Прикрывайся. Тапай по той стороне окна, откуда летит.'}</p></div>`); const p = new Person(B.look, B.n, []); p.holo = B.holo; if (B.holo) p.nobreath = 1; await enter(p, 1); if (S.night % 3 === 0 && !S.endless) await speak(B.n, B.intro, { pitch: 120 });
  if (night.minor && Math.random() < .6) { const f = S.fl.petrov ? 2 : 6; night.earned -= f; await speak('Петров', S.fl.petrov ? 'Ты детям курево продавал. Я это не видел. Но с тебя чуть-чуть за невидение.' : 'Проверочка! Кто тут несовершеннолетним отпускал? Штраф, родной.', { pitch: 150 }); hud(); }
  if (night.earned >= pl) { SND.play('praise'); p.L.mouth = 'grin'; p.key = ''; burst(270, H * .3, 40, ['#ffd23f', '#ff5a4a', '#7ce7ff', '#fff'], 420); await speak(B.n, BOSS_LINES[n].ok, { pitch: 120 }); S.money += night.earned - pl + 2; S.debt = 0; S.strikes = Math.max(0, S.strikes - 1); S.bruise = 0; S.good = (S.good || 0) + 1; await leave(); setPanel(''); return true; }
  SND.play('bad'); p.fear = -1; p.L.mouth = 'frown'; p.key = ''; await speak(B.n, BOSS_LINES[n].bad, { pitch: 105 }); ui.bubble.hidden = true; hint('punch', 'Бьёт слева, тапай слева. Бьёт справа, тапай справа.', true); await wait(1.4);
  let miss = 0; const cnt = 3 + (S.strikes > 0 ? 1 : 0); for (let i = 0; i < cnt; i++) { await wait(.35 + Math.random() * .5); punch = { side: Math.random() < .5 ? -1 : 1, k: 0, wait: true, ok: false }; SND.play('whoosh', .9); const d = Math.max(.55, .95 - S.night * .02 - i * .05), q = punch; await tween(d, k => { q.k = k; }); if (q.ok) { SND.play('impact', .7); floatTxt('Блок!', 270 + q.side * 90, H * .5, '#9fe0b0', 44); shake = 6; } else { miss++; SND.play(e ? 'punch' : 'impact'); SND.play(e ? 'oof' : 'glass', .8, 1, .05); hurtFx(); floatTxt(pick(e ? ['Хрясь!', 'Бдыщ!', 'На, сука!', 'В печень!'] : ['Витрина!', 'Полка!', 'Бдыщ!', 'Минус стекло!']), 270 + q.side * 70, H * .45, '#ff4a5a', 48); burst(270 + q.side * 60, H * .5, 14, ['#ffd23f', '#fff'], 330); } punch = null; }
  ui.hint.hidden = true; await wait(.5); S.strikes++; S.bruise = era() === 0 ? 0 : Math.min(3, miss); if (era() === 0) S.money = Math.max(0, S.money - miss * 2); S.debt = Math.round(clamp((pl - night.earned) * .4, 1, 10));
  await speak(B.n, miss === 0 ? 'Увернулся, гад. Даже обидно. Должок всё равно за тобой.' : S.strikes >= 3 ? 'Всё. Моё терпение ушло за хлебом. Вместе с твоим батей.' : era() === 0 ? 'Витрину сам починишь. Батя твой так же начинал. С должком.' : 'Отдышись. Завтра принесёшь с должком. Зубы оставь, пригодятся улыбаться клиентам.', { pitch: 110 }); await leave(1); setPanel(''); return false;
}

// ---------- ночь ----------
function buildNight() {
  const e = era(), k = S.night % 3, n = S.night, en = S.endless; if (en && CLIENTS.filter(c => c.era === e && !S.used.includes(c.key)).length < 12) S.used = S.used.filter(x => !x.startsWith(e + ':'));
  const cnt = en ? 8 : n === 0 ? 7 : n < 3 ? 8 : 9, isArc = c => c.n !== undefined;
  const pool = CLIENTS.filter(c => c.era === e && !isArc(c) && !S.used.includes(c.key)).map(c => [c, (M.seen.includes(c.key) ? 1 : 0) + Math.random() * .6]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const arcs = en ? [] : CLIENTS.filter(c => c.era === e && c.n === k && (!c.need || S.fl[c.need])), take = (f, q) => { const r = []; for (let i = 0; i < pool.length && r.length < q; i++) if (f(pool[i])) { r.push(pool[i]); pool.splice(i--, 1); } return r; };
  const ms = take(c => c.kind === 'm', en ? 3 : n === 0 ? 1 : 2), gs = k === 1 || (en && Math.random() < .3) ? take(c => c.kind === 'g', 1) : [], sp = n > 0 ? take(c => c.fake || c.age, 1) : [], hs = take(c => c.kind === 'h' && !c.fake && !c.age, Math.max(0, cnt - arcs.length - ms.length - gs.length - sp.length));
  let list; if (n === 0 && !en) { const z = arcs.find(c => c.id === 'zina0'), kol = arcs.find(c => c.id === 'kolyan0'); list = [z, hs[0], ms[0], kol, ...hs.slice(1)]; } else { list = shuffle([...arcs, ...ms, ...gs, ...sp, ...hs]); const mi = list.findIndex(c => c.kind === 'm'); if (mi === 0) list.push(list.shift()); const z = list.findIndex(c => c.id === 'zina4'); if (z >= 0) list.push(list.splice(z, 1)[0]); }
  const cold = PLACES[placeIdx()].cold, un = TELL_ORDER.filter(t => t !== 'mirror' && TELL_UNLOCK(t) && (t !== 'breath' || cold)), fresh = TELL_ORDER[n]; let first = true;
  list = list.map(c => { c = { ...c, tells: [] }; if (c.kind === 'm') { const q = shuffle(un.slice()); if (first && un.includes(fresh)) { q.splice(q.indexOf(fresh), 1); q.unshift(fresh); first = false; } c.tells = q.slice(0, diff() < 8 && Math.random() < .55 ? 2 : 1); if (parseLook(c.look, c.name).e && 0) return c; if (/e=hollow|x=\S*shades/.test(c.look)) c.look = c.look.replace(/e=hollow/, '').replace(/,?shades/, ''); if (/mask/.test(c.look) && c.tells.includes('smile')) c.tells = ['shadow']; } return c; });
  return list;
}
async function runNight() {
  const e = era(), P = PLACES[placeIdx()]; setEra(); scene = 'night'; bg = frame = null; person = null; parts = []; floats = [];
  const hpMax = 4 + (S.up.hp || 0); night = { list: buildNight(), i: 0, earned: 0, hp: Math.max(2, hpMax - S.bruise), hpMax, grille: S.up.grille || 0, mirrors: 3 + (S.up.mirror || 0), kills: 0, shotH: 0, minor: 0 }; saveS(); saveM();
  ui.hud.hidden = true; ui.desk.hidden = true; resize();
  if (!S.endless && S.night % 3 === 0) { SND.music(e); const [y, t] = ERA_INTRO[e]; await ask(`<div class="panel intro"><div class="year">${y}</div><p class="story">${t}</p><button class="big" data-r="1">${S.night ? 'Дальше' : 'Сесть за прилавок'}</button></div>`); SND.play('page'); } else SND.music(e);
  SND.ambience(P.amb); const nt = S.endless ? null : TELL_ORDER[S.night];
  await ask(`<div class="panel intro"><div class="pad"></div><h2>${P.n}</h2><p class="sub">${S.endless ? `Ночь ${S.night + 1}. Год ${ERAS[e].y}` : `${ERAS[e].y} год, ночь ${S.night % 3 + 1} из 3`}. План Гены: ${rub(planOf())}${S.debt ? `, из них долг ${rub(S.debt)}` : ''}</p>${nt ? `<div class="rule"><b>Из батиной тетрадки: ${TELLS[nt][0].toLowerCase()}</b>${TELLS[nt][1]}</div>` : S.endless ? '' : `<div class="rule"><b>Из батиной тетрадки</b>${PAGES[S.night]}</div>`}${S.night % 3 === 0 && !S.endless ? `<p class="sub">Ствол: ${GUNS[e].n}. ${GUNS[e].d}</p>` : ''}<button class="big" data-r="1">Открыть окно</button></div>`);
  noScreen(); ui.hud.hidden = false; hud(); desk(); resize(); SND.play('shutter'); await wait(.8);
  const mid = Math.floor(night.list.length / 2);
  for (night.i = 0; night.i < night.list.length; night.i++) {
    hud(); if (night.i === mid && (S.night > 0 || S.endless)) await assault();
    if (night.i && night.i !== mid && Math.random() < .55) { ui.radio.textContent = pick(RADIO[e].filter(x => x !== ui.radio.textContent)); ui.radio.hidden = false; SND.play('radio', .35); await wait(3); ui.radio.hidden = true; } else await wait(.5);
    await serve(night.list[night.i]);
  }
  if (S.night === 0 && !S.endless) await assault();
  hud(); await wait(.6); const ok = await bossScene();
  if (S.strikes >= 3) { S.strikes = 0; S.debt = 0; const s0 = S.endless ? 0 : S.night - S.night % 3; if (S.endless) { return endEndless('Гена закрыл ларёк. Вместе с тобой.'); } await ask(`<div class="panel solid" style="justify-content:center"><h2>Гена закрыл ларёк</h2><p class="story">Три пустые кассы. Гена долго искал слова. Нашёл биту.\n\nТы очнулся в начале ${ERAS[e].y} года. Бывает. Хлеба никто не принёс.</p><button class="big" data-r="1">Начать ${ERAS[e].y} заново</button></div>`); S.night = s0; S.used = S.used.filter(k => !k.startsWith(e + ':')); S.money = Math.max(S.money, 8); S.bruise = 0; saveS(); return; }
  S.pity = 0; if (!S.endless && S.night === 14) { return finale(); }
  if (!S.endless) await eventScreen(EVENTS[S.night]);
  S.night++; if (S.endless) { M.best = Math.max(M.best, S.night); saveM(); let q; do q = Math.random() * 15 | 0; while (q === S.place); S.place = q; } saveS(); await shop();
}
async function play() {
  const g = ++gen; paused = false; SND.init();
  while (g === gen) {
    const snap = JSON.stringify(S);
    try { await runNight(); if (scene === 'title') return; } catch (x) {
      if (x === ABORT) return; if (x !== DEAD) { console.error(x); throw x; }
      sleepers = []; person = null; guest = null; fight = null; aiming = false; deskPanel = ''; punch = null; ui.bubble.hidden = true; ui.desk.hidden = true; ui.radio.hidden = ui.hint.hidden = true; SND.fight(false); S = JSON.parse(snap); S.pity = Math.min(7, (S.pity || 0) + 1); saveS();
      if (S.endless) { endEndless('Тебя сожрали. Без хлеба, всухомятку.'); return; }
      try { await ask(`<div class="panel solid" style="justify-content:center"><h2>${era() ? 'Тебя сожрали' : 'Утащили'}</h2><p class="story">${!era() ? pick(['Ты проснулся под прилавком. Приснится же. Только одного тапка почему-то нет.', 'Очнулся на ступеньке. Баба Зина сказала: «Я их тапком отогнала. Не благодари, дармоед».']) : pick(['Говорят, ты был жестковат, но с характером.', 'Последнее, что ты услышал: «Соли бы». Соли в ларьке не было.', 'Гена вычел тебя из твоей же зарплаты.', 'Баба Зина сказала: «Я ж говорила». Она правда говорила.'])}\n\nНочь начнётся заново. Деньги и улучшения на месте.</p><button class="big hot" data-r="1">Ещё раз, сука</button><button class="big dark" data-r="menu">В меню</button></div>`).then(r => { if (r === 'menu') { toTitle(); throw ABORT; } }); } catch (q) { return; }
    }
  }
}

// ---------- день ----------
async function eventScreen(E) {
  SND.stopAmb(); SND.play('page'); const os = E.o.filter(o => !o[1].need || S.fl[o[1].need]); ui.hud.hidden = true; ui.desk.hidden = true;
  const r = +await ask(`<div class="panel solid"><div class="pad"></div><h2>${E.t}</h2><p class="story">${E.d}</p><p class="sub">У тебя ${rub(S.money)}</p><div class="choice">${os.map((o, i) => { const lack = (o[1].m || 0) < 0 && S.money + o[1].m < 0 && o[1].m < Math.max(...os.map(q => q[1].m || 0)); return `<button class="big" data-r="${i}" ${lack ? 'disabled' : ''}>${o[0]}${o[1].m ? `<small>${o[1].m > 0 ? '+' : '−'}${rub(Math.abs(o[1].m))}</small>` : ''}</button>`; }).join('')}</div></div>`);
  const [, x, t] = os[r]; if (x.m) { S.money = Math.max(0, S.money + x.m); SND.play('coins'); } if (x.c) con(x.c); if (x.f) S.fl[x.f] = 1; if (x.nf) delete S.fl[x.nf]; if (x.h) S.bruise = clamp(S.bruise - x.h, 0, 3); if (x.up) S.up[x.up] = Math.min(UP[x.up].max, (S.up[x.up] || 0) + 1);
  await ask(`<div class="panel solid"><div class="pad"></div><h2>${E.t}</h2><p class="story">${t}</p>${x.up ? `<p class="sub">Получено: ${UP[x.up].n[era()]}</p>` : ''}<button class="big" data-r="1">Дальше</button></div>`);
}
const same = s => [s, s, s, s, s];
const UP = {
  cat: { n: same('Барсик'), d: 'Шипит на нечисть. На налоговую тоже, но молча.', c: 9, max: 2 },
  lamp: { n: ['Лампа поярче', 'Галогенка', 'Диодная лампа', 'Кольцевая лампа', 'Умный свет'], d: 'Включается сама, когда кто-то подошёл. На втором уровне светит всегда.', c: 7, max: 2 },
  grille: { n: ['Решётка', 'Решётка толще', 'Роллета', 'Экран от капель', 'Силовое стекло'], d: 'Держит один укус за ночь на каждый уровень.', c: 9, max: 3 },
  hp: { n: ['Батин свитер', 'Кожанка', 'Бронежилет', 'Защитный костюм', 'Экзоскелет б/у'], d: 'Плюс одно здоровье.', c: 11, max: 2 },
  rel: { n: ['Патронташ', 'Патронташ', 'Быстрый магазин', 'Быстрый магазин', 'Автодоводчик'], d: 'Перезарядка быстрее.', c: 8, max: 3 },
  dmg: { n: ['Дробь крупнее', 'Картечь', 'Картечь «Жесть»', 'Серебряная дробь', 'Обновление «Боль»'], d: 'Больнее на четверть.', c: 10, max: 3 },
  spread: { n: same('Широкий ствол'), d: 'Проще попасть. Особенно с похмелья.', c: 8, max: 2 },
  goods: { n: ['Импорт', 'Евроремонт полки', 'Товар «премиум»', 'Крафтовые наклейки', 'Динамические цены'], d: 'Всё то же самое, но на 15% дороже.', c: 10, max: 3 },
  charm: { n: ['Магнитола', 'Музыкальный центр', 'Колонка', 'Приятный голос', 'Голос нейросети'], d: 'Клиенты ждут дольше и меньше орут.', c: 6, max: 2 },
  mirror: { n: same('Второе зеркальце'), d: 'Плюс один взгляд в зеркало за ночь.', c: 6, max: 2 },
};
const upCost = k => Math.round(UP[k].c * (1 + .75 * (S.up[k] || 0)) * (1 + .1 * diff() / 2));
const conText = () => S.con >= 80 ? 'Совесть чистая. Подозрительно.' : S.con >= 55 ? 'Совесть чистая, местами.' : S.con >= 35 ? 'На совести пятна. Не отстирываются.' : 'Совесть вышла за хлебом.';
async function shop() {
  scene = 'off'; ui.hud.hidden = true; ui.desk.hidden = true; SND.stopAmb(); setEra(); let top = 0;
  for (; ;) {
    const e = era(), html = `<div class="panel solid"><div class="wallet"><h2>День. Готовимся</h2><b>${rub(S.money)}</b></div><p class="sub">${conText()}${S.bruise ? ` Синяков: ${S.bruise}, здоровья ночью меньше.` : ''}${S.strikes ? ` Гена недоволен: ${S.strikes} из 3.` : ''}</p><div class="ups">${S.bruise ? `<button class="up ${S.money >= 4 ? '' : 'no'}" data-r="heal"><img src="${icon('heal', TI)}" alt=""><span><b>Зелёнка и сон</b><span>Убирает синяки после Гены.</span></span><i class="pr" style="font-style:normal">${rub(4)}</i></button>` : ''}${Object.keys(UP).map(k => { const u = UP[k], l = S.up[k] || 0, m = l >= u.max, c = upCost(k); return `<button class="up ${m ? 'max' : S.money >= c ? '' : 'no'}" data-r="${k}" ${m ? 'disabled' : ''}><img src="${icon(k, TI)}" alt=""><span><b>${u.n[e]} <i class="lv" style="font-style:normal">${'■'.repeat(l)}${'□'.repeat(u.max - l)}</i></b><span>${u.d}</span></span><i class="pr" style="font-style:normal">${m ? 'Есть' : rub(c)}</i></button>`; }).join('')}</div><div class="pad"></div><button class="big" data-r="go">${S.endless ? 'Следующая ночь' : S.night % 3 === 0 ? 'Прожить несколько лет' : 'Открыть ларёк'}</button><button class="big dark" data-r="menu">Сохранить и выйти</button></div>`;
    screen(html); ui.screen.scrollTop = top; const g = gen, r = await btn(); if (g !== gen) throw ABORT; top = ui.screen.scrollTop;
    if (r === 'go') { SND.play('click'); noScreen(); return; } if (r === 'menu') { saveS(); toTitle(); throw ABORT; }
    if (r === 'heal') { if (S.money >= 4) { S.money -= 4; S.bruise = 0; SND.play('good'); } else SND.play('err'); } else { const c = upCost(r); if (S.money >= c) { S.money -= c; S.up[r] = (S.up[r] || 0) + 1; SND.play(r === 'cat' ? 'good' : r === 'rel' || r === 'dmg' || r === 'spread' ? 'gpump' : 'register'); } else SND.play('err'); } saveS();
  }
}

// ---------- финал ----------
async function finale() {
  ui.hud.hidden = true; setPanel('<div class="fight"><p>Ночь кончилась. Можно закрываться.</p></div>'); SND.music(null); await wait(1.2); SND.play('deep'); ui.radio.textContent = '06:00. Снег перестал. За ларьком тихо скрипнула дверь.'; ui.radio.hidden = false; await wait(4); ui.radio.hidden = true;
  const p = new Person('m w=coat/5d6b4d hat=ushanka bd=stubble m=smile p=loaf e=tired', 'Батя', ['shadow', 'breath']); p.nomirror = 1; await enter(p, -1); const B = { pitch: 135 };
  await speak('Батя', 'Здорово, сын. Извини, очередь была.', B); await speak('Батя', 'Тридцать три года стоял. Ну ты и вымахал. На меня похож. Только злее.', B);
  if (S.fl.pager) await speak('Батя', 'Сообщение-то получил? Значит, не зря я в тот пейджер орал.', B); if (S.fl.tape) await speak('Батя', 'Кассету не продал. А я боялся, что продашь. Я б продал.', B);
  lampT = 99; SND.play('lamp'); await speak('Батя', 'Светишь? Правильно светишь. Тени нет, я знаю. Я и сам уже не уверен, сын. Но хлеб настоящий.', B); await speak('Батя', 'Решай. Ты тут хозяин.', B);
  const os = [['bread', 'Дать ему хлеба', 'Просто так. Как дают своим'], ['orphan', 'Поднять дробовик', 'По тетрадке он не человек'], ['shut', 'Закрыть окно', 'И больше никогда не открывать'], ['swap', 'Встать у двери вместо него', '«Посиди за меня пять минут»']]; if (S.fl.valera_final) os.unshift(['valera', 'Позвонить Валере', 'Он обещал помочь. С девяносто третьего года']);
  setPanel(`<div class="choice fin">${os.map(o => `<button class="big" data-r="${o[0]}">${o[1]}<small>${o[2]}</small></button>`).join('')}</div>`); let r = await btn(); setPanel('<div class="fight"></div>'); SND.play('click'); lampT = 0;
  if (r === 'orphan') { aiming = true; await wait(1); aiming = false; fireFx(); person = null; ui.bubble.hidden = true; await wait(2.2); } else if (r === 'shut') { SND.play('shutter'); await leave(-1, 1.6); } else SND.play('good'); if (r === 'bread' && S.con < 35) r = 'stranger';
  person = null; deskPanel = ''; ui.bubble.hidden = true; if (!M.endings.includes(r)) M.endings.push(r); saveM(); const E = ENDINGS[r], st = S; S = null; store.set('larek.save', null); S = st; SND.play(r === 'bread' || r === 'valera' ? 'praise' : 'deep');
  await ask(`<div class="panel solid"><div class="pad"></div><h2>${E[0]}</h2><p class="story">${E[1]}</p><div class="stats"><span>Продано</span><b>${S.sold}</b><span>Обсчитано</span><b>${S.cheated}</b><span>Нечисти пристрелено</span><b>${S.kills}</b><span>Концовок открыто</span><b>${M.endings.length} из 6</b></div><p class="sub">Открыта бесконечная ночь. И в новой игре придут другие клиенты.</p><button class="big" data-r="1">В меню</button></div>`); S = null; toTitle();
}
async function endEndless(t) { const n = S.night; M.best = Math.max(M.best, n); saveM(); S = null; store.set('larek.save', null); gen++; screen(`<div class="panel solid" style="justify-content:center"><h2>${t}</h2><p class="story">Продержался ночей: ${n}. Рекорд: ${M.best}.</p><button class="big" data-r="1">В меню</button></div>`); await btn(); toTitle(); }

// ---------- меню ----------
function toTitle() {
  abortAll(); scene = 'title'; bg = frame = null; paused = false; night = null; ui.hud.hidden = ui.desk.hidden = ui.bubble.hidden = ui.radio.hidden = ui.hint.hidden = true; ui.sheet.hidden = true; app.className = 'era0'; resize(); SND.music(0); SND.ambience('wind'); titleScreen();
}
async function titleScreen() {
  const g = gen; if (!M.gate) { screen(`<div class="panel solid gate"><h1>18+</h1><p>Тут матерятся, стреляют, обсчитывают бабушек и жрут людей. Всё выдумано, включая совесть.</p><p>Тебе есть восемнадцать?</p><button class="big" data-r="y">Есть</button><button class="big dark" data-r="n">Нет</button><p class="sm">Играть лучше со звуком</p></div>`); const r = await btn(); if (g !== gen) return; if (r === 'n') { screen(`<div class="panel solid gate"><h2>Молодец, что честно</h2><p>Иди спать. Ларёк подождёт. Он всех ждёт.</p></div>`); return; } M.gate = 1; saveM(); SND.init(); setTimeout(() => { SND.music(0); SND.ambience('wind'); }, 250); }
  for (; ;) {
    const cont = S && S.v === 1; screen(`<div class="panel title"><div class="menu">${cont ? `<button class="big" data-r="cont">Продолжить<small>${S.endless ? 'Бесконечная ночь ' + (S.night + 1) : ERAS[Math.min(4, S.night / 3 | 0)].y + ' год, ночь ' + (S.night % 3 + 1)}</small></button>` : ''}<button class="big ${cont ? 'dark' : ''}" data-r="new">Новая игра</button>${M.endings.length ? `<button class="big dark" data-r="endless">Бесконечная ночь<small>Рекорд: ${M.best}</small></button>` : ''}<div class="row3"><button class="big dark" data-r="ends">Концовки</button><button class="big dark" data-r="mute">Звук: ${M.mute ? 'нет' : 'есть'}</button><button class="big dark" data-r="about">Об игре</button></div></div></div>`);
    const r = await btn(); if (g !== gen) return; SND.init(); SND.mute(M.mute); SND.play('click');
    if (r === 'cont') { noScreen(); play(); return; }
    if (r === 'new' || r === 'endless') { if (cont) { screen(`<div class="panel solid" style="justify-content:center"><h2>Начать заново?</h2><p class="story">Старый ларёк сгорит вместе с сохранением.</p><button class="big hot" data-r="y">Пусть горит</button><button class="big dark" data-r="n">Не надо</button></div>`); const q = await btn(); if (g !== gen) return; if (q !== 'y') continue; } S = newGame(r === 'endless'); if (S.endless) S.place = Math.random() * 15 | 0; saveS(); noScreen(); play(); return; }
    if (r === 'mute') { M.mute = !M.mute; saveM(); SND.mute(M.mute); }
    if (r === 'ends') { screen(`<div class="panel solid"><h2>Концовки: ${M.endings.length} из 6</h2><div class="endlist">${Object.keys(ENDINGS).map(k => M.endings.includes(k) ? `<div><b>${ENDINGS[k][0]}</b></div>` : `<div class="lock"><b>???</b><span>${{ bread: 'Своим не продают', orphan: 'Сделай по тетрадке', shut: 'Просто уйди', swap: 'Пять минут, не больше', valera: 'Добро, сделанное в 1993-м', stranger: 'Хлеб есть, а совести нет' }[k]}</span></div>`).join('')}</div><p class="sub">Клиентов встречено: ${M.seen.length} из ${CLIENTS.length}</p><div class="pad"></div><button class="big" data-r="1">Назад</button></div>`); await btn(); if (g !== gen) return; }
    if (r === 'about') { screen(`<div class="panel solid"><h2>Ночной ларёк</h2><p class="story">Придумал TapokTCLD. Нарисовано и собрано вместе с Claude.\n\nЗвуки дробовика и нечисти: проект Freedoom, лицензия BSD. Касса, звонки и прочий шум: SFX Kit, общественное достояние (CC0). Шрифты: Google Fonts, лицензия OFL.\n\nЕсли тебе плохо по-настоящему, а не в игре, поговори с кем-нибудь живым. У живых есть тень.</p><div class="pad"></div><button class="big" data-r="1">Назад</button></div>`); await btn(); if (g !== gen) return; }
  }
}
function pauseMenu() {
  if (paused || scene !== 'night') return; paused = true; SND.play('click'); ui.sheet.innerHTML = `<div class="in panel" style="min-height:0"><h2 style="text-align:center">Перекур</h2><button class="big" data-act="resume">Обратно к окну</button><button class="big dark" data-act="mute">Звук: ${M.mute ? 'нет' : 'есть'}</button><button class="big dark" data-act="quit">Выйти в меню<small>ночь начнётся заново</small></button></div>`; ui.sheet.hidden = false;
}

// ---------- ввод ----------
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) { if (skipTap) skipTap(); return; } if (b.disabled) return;
  if (b.dataset.r !== undefined && tapWait) { const q = tapWait; tapWait = null; q.y(b.dataset.r); return; }
  if (b.dataset.good) { if (!guest || !guest.open) return; sel = sel === b.dataset.good ? null : b.dataset.good; SND.play('slide', .7, .9 + Math.random() * .3); desk(); return; }
  const a = b.dataset.act; if (!a) return;
  if (a === 'resume') { paused = false; ui.sheet.hidden = true; return; } if (a === 'mute') { M.mute = !M.mute; saveM(); SND.mute(M.mute); b.textContent = 'Звук: ' + (M.mute ? 'нет' : 'есть'); return; }
  if (a === 'quit') { S = store.get('larek.save'); toTitle(); return; } act(a);
});
const pt = ev => { const r = cvs.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 540, (ev.clientY - r.top) / r.height * H]; };
cvs.addEventListener('pointerdown', ev => {
  ev.preventDefault(); const [x, y] = pt(ev); if (paused) return; if (punch && punch.wait) { const side = x < 270 ? -1 : 1; punch.wait = false; punch.ok = side === punch.side; return; }
  if (aiming || fight) return shoot(x, y); if (typing) return endTyping(); if (skipTap) return skipTap(); ui.hint.hidden = true;
});
cvs.addEventListener('pointermove', ev => { if (aiming || fight) { const [x, y] = pt(ev); aim = { x, y }; } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (!ui.sheet.hidden && !paused) act('closesheet'); else pauseMenu(); } if (ev.key === 'r' || ev.key === 'к') reload(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { SND.pause(); pauseMenu(); } else SND.resume(); });
document.addEventListener('contextmenu', ev => ev.preventDefault());

// ---------- главный цикл ----------
function update(dt) {
  T += dt; const free = ui.sheet.hidden;
  shake *= Math.pow(.02, dt); gun.flash = Math.max(0, gun.flash - dt * 9); gun.kick = Math.max(0, gun.kick - dt * 4.5); gun.pump = Math.max(0, gun.pump - dt * 3.4);
  if (lampT > 0) { const w = lampT; lampT -= dt; if (w > 0 && lampT <= 0 && scene === 'night' && !fight && !aiming && ui.sheet.hidden) { const t = document.querySelector('[data-act=lamp]'); t && t.classList.remove('on'); } } if (mirrorT > 0) mirrorT -= dt;
  for (const p of parts) { p.t += dt; p.vy += 760 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.t < p.l); for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < 1.35);
  if (person) { person.blinkT -= dt; if (person.blinkT < 0) person.blinkT = 1.8 + Math.random() * 3; person.look = Math.sin(T * .6) > .55 ? 1 : Math.sin(T * .6) < -.6 ? -1 : 0; }
  if (typing) { if (typing.g !== gen) typing = null; else { const n = Math.min(typing.text.length, (T - typing.t) * 46 | 0); if (n > typing.i) { if ((n / 3 | 0) !== (typing.i / 3 | 0) && /[а-яё]/i.test(typing.text[n - 1] || '')) SND.blip(typing.pitch, typing.mon); typing.i = n; ui.btext.textContent = typing.text.slice(0, n); if (person) person.talk = .3 + Math.abs(Math.sin(T * 17)) * .7; } if (n >= typing.text.length) endTyping(); } }
  if (guest && guest.open && free) { guest.pat -= dt / guest.life; ui.pat.style.width = clamp(guest.pat * 100, 0, 100) + '%'; ui.pat.style.background = guest.pat < .3 ? '#d6263b' : '#4fa36b'; if (guest.pat <= 0) close({ t: 'slow' }); }
  if (fight && free) { try { stepFight(dt); } catch (x) { const f = fight; if (x === DEAD && f) f.rej(x); else throw x; } }
  if (!ui.hint.hidden && T > hintT) ui.hint.hidden = true;
  const due = []; for (const s of sleepers) if (T >= s.t) due.push(s); else if (s.f) s.f(); if (due.length) { sleepers = sleepers.filter(s => !due.includes(s)); due.forEach(s => s.y()); }
}
let last = 0; function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) update(dt); draw(); }
window.addEventListener('resize', resize); new ResizeObserver(resize).observe(cvs);
Promise.all(['neucha', 'russo', 'lobster', 'montserrat', 'unbounded', 'golos'].map(f => document.fonts.load('20px ' + f, 'Жы1'))).catch(() => { }).then(() => { resize(); if (!FAST) requestAnimationFrame(loop); toTitle(); });
if (FAST) window.__g = { step: update, draw, resize, shoot, act, close, get T() { return T; }, get S() { return S; }, set S(v) { S = v; }, get M() { return M; }, get guest() { return guest; }, get fight() { return fight; }, get punch() { return punch; }, get person() { return person; }, get night() { return night; }, get tapWait() { return tapWait; }, get skipTap() { return skipTap; }, get typing() { return typing; }, endTyping, gun, monPos, planOf, play, newGame, upCost };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
