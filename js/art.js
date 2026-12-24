// Рисование персонажей. Всё рисуется кодом, без картинок.
const INK = '#17131f';
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hashStr = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rngFrom = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

const BIG = new Path2D(); BIG.rect(-900, -900, 1800, 1800);
// Фигура с заливкой, тенью-полумесяцем справа и бликом слева
function shape(c, p, fill, o = {}) {
  if (typeof p === 'function') { const q = new Path2D(); p(q); p = q; }
  c.save();
  c.fillStyle = fill; c.fill(p);
  c.clip(p);
  const dx = o.dx ?? 14, dy = o.dy ?? 8;
  if (o.shade !== 0) {
    const q = new Path2D(BIG); q.addPath(p, new DOMMatrix([1, 0, 0, 1, -dx, -dy]));
    c.fillStyle = `rgba(22,8,52,${o.shade ?? 0.26})`; c.fill(q, 'evenodd');
  }
  if (o.rim !== 0) {
    const q = new Path2D(BIG); q.addPath(p, new DOMMatrix([1, 0, 0, 1, 5, 3]));
    c.fillStyle = `rgba(255,214,140,${o.rim ?? 0.34})`; c.fill(q, 'evenodd');
  }
  if (o.inside) o.inside(c);
  c.restore();
  if (o.line !== 0) { c.strokeStyle = o.ink || INK; c.lineWidth = o.line ?? 5; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
}
const ln = (c, pts, w = 4, col = INK) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const cur = (c, a, w = 4, col = INK) => { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[2], a[3], a[4], a[5]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
const el = (c, x, y, rx, ry, fill, w = 0, col = INK, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } };
const bx = (c, x, y, w, h, fill, lw = 0, r = 0) => { c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
const txt = (c, s, x, y, size, fill, font = 'russo', al = 'center', rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = `${size}px ${font}, sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(s, 0, 0); c.restore(); };

const SKINS = { norm: '#e8b48f', fair: '#f0c6a6', tan: '#cf9268', red: '#dd8a70', pale: '#c9cdc4', grey: '#a5b0ab', green: '#9db58a', blue: '#9db6c6', white: '#e9e6e2', orange: '#d9863f' };
const HAIRC = { black: '#26212b', brown: '#5a3a28', dark: '#3a2a26', blond: '#d9b25e', red: '#b1512a', grey: '#a5a3a8', white: '#dcdbe0', pink: '#d9548f', blue: '#3f6fc4', green: '#4b9a5a', purple: '#7a4aa8' };

function parseLook(str, name) {
  const t = str.split(' '), r = rngFrom(hashStr(name + str)), L = { b: t[0], x: {}, r };
  for (const k of t.slice(1)) {
    const i = k.indexOf('=');
    if (i < 0) { L.x[k] = 1; continue; }
    const key = k.slice(0, i), v = k.slice(i + 1);
    if (key === 'x') v.split(',').forEach(q => L.x[q] = 1); else L[key] = v;
  }
  const old = L.b === 'gm' || L.b === 'gp';
  L.fem = L.b === 'f' || L.b === 'gm' || L.b === 'girl';
  L.kid = L.b === 'boy' || L.b === 'girl';
  L.old = old;
  L.skin = SKINS[L.s] || (r() < .5 ? SKINS.norm : r() < .6 ? SKINS.fair : SKINS.tan);
  L.hc = HAIRC[L.c] || L.c || (old ? (r() < .5 ? HAIRC.grey : HAIRC.white) : [HAIRC.black, HAIRC.brown, HAIRC.dark, HAIRC.blond, HAIRC.brown][r() * 5 | 0]);
  L.hair = L.h || (old ? (L.fem ? 'bun' : 'side') : L.fem ? ['long', 'bob', 'pony', 'perm'][r() * 4 | 0] : ['short', 'short', 'side', 'crew'][r() * 4 | 0]);
  [L.wear, L.wc] = (L.w || (L.fem ? 'dress' : 'coat')).split('/');
  L.wc = L.wc || ['#5b6b7d', '#7a4b3c', '#3f5a4d', '#6d5579', '#8a7448'][r() * 5 | 0];
  if (/^[0-9a-f]{3,6}$/i.test(L.wc)) L.wc = '#' + L.wc;
  L.nose = L.n || (old ? 'hook' : L.fem ? 'small' : ['potato', 'long', 'small', 'hook'][r() * 4 | 0]);
  L.eyes = L.e || (old ? 'narrow' : 'norm');
  L.mouth = L.m || (L.fem ? 'lips' : 'flat');
  L.iris = L.i || ['#4a6b8a', '#5d4630', '#4d6b4a'][r() * 3 | 0];
  L.brow = r() * 6 - 3;
  L.fingers = 5;
  return L;
}

const HEAD = { m: [60, 76, 44], f: [54, 72, 32], gm: [58, 70, 46], gp: [56, 76, 42], boy: [60, 62, 44], girl: [59, 61, 42] };
function headDims(L) { let [rx, ry, jw] = HEAD[L.b]; if (L.x.fat) { rx += 9; jw += 18; } if (L.x.thin) { rx -= 7; jw -= 9; ry += 5; } if (L.x.big) { rx += 6; jw += 12; ry += 4; } return [rx, ry, jw]; }
function headPath(rx, ry, jw) {
  const p = new Path2D(); p.moveTo(0, -ry);
  p.bezierCurveTo(rx * .72, -ry, rx, -ry * .55, rx, -6); p.bezierCurveTo(rx, 30, jw + 7, ry * .7, jw * .55, ry * .93);
  p.quadraticCurveTo(0, ry * 1.07, -jw * .55, ry * .93); p.bezierCurveTo(-jw - 7, ry * .7, -rx, 30, -rx, -6); p.bezierCurveTo(-rx, -ry * .55, -rx * .72, -ry, 0, -ry); p.closePath(); return p;
}
function torsoPath(sw, nw = 30) {
  const p = new Path2D(); p.moveTo(-nw, 62); p.bezierCurveTo(-nw, 96, -sw * .55, 92, -sw * .82, 108);
  p.bezierCurveTo(-sw - 4, 118, -sw - 8, 170, -sw - 14, 350); p.lineTo(sw + 14, 350); p.bezierCurveTo(sw + 8, 170, sw + 4, 118, sw * .82, 108);
  p.bezierCurveTo(sw * .55, 92, nw, 96, nw, 62); p.closePath(); return p;
}
const collarV = (c, w, d, col) => { c.beginPath(); c.moveTo(-w, 74); c.lineTo(0, d); c.lineTo(w, 74); c.closePath(); c.fillStyle = col; c.fill(); };
const lapels = (c, col, d = 210) => { for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * 28, 66); p.lineTo(s * 62, 112); p.lineTo(s * 44, 128); p.lineTo(s * 52, 144); p.lineTo(s * 2, d); p.lineTo(s * 12, 120); p.closePath(); }, col, { line: 4, dx: 6 }); };

const WEAR = {
  coat(c, L, tp) { shape(c, tp, L.wc); collarV(c, 26, 130, '#d8d3c8'); lapels(c, L.wc); for (let y = 236; y < 340; y += 44) el(c, 14, y, 6, 6, '#1d1a22', 2); },
  leather(c, L, tp) { shape(c, tp, '#2b2730', { rim: .5, inside: c => { c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-74, 150, 14, 46, .3, 0, 7); c.fill(); } }); collarV(c, 26, 150, L.wc || '#777'); lapels(c, '#37323d', 200); ln(c, [4, 200, 4, 350], 4, '#8d8a93'); },
  track(c, L, tp) { shape(c, tp, L.wc, { inside: c => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * (50 + i * 11), 86); c.quadraticCurveTo(s * (112 + i * 11), 130, s * (118 + i * 11), 350); c.strokeStyle = '#f3f1ee'; c.lineWidth = 5; c.stroke(); } } }); shape(c, p => { p.moveTo(-34, 62); p.lineTo(-40, 100); p.lineTo(0, 118); p.lineTo(40, 100); p.lineTo(34, 62); p.closePath(); }, L.wc, { line: 4 }); ln(c, [0, 116, 0, 350], 4, '#e8e6e2'); },
  suit(c, L, tp) { shape(c, tp, L.wc); collarV(c, 28, 200, '#f1efe9'); shape(c, p => { p.moveTo(-9, 88); p.lineTo(9, 88); p.lineTo(6, 104); p.lineTo(15, 190); p.lineTo(0, 208); p.lineTo(-15, 190); p.lineTo(-6, 104); p.closePath(); }, L.t || '#8c2f39', { line: 3, dx: 5 }); lapels(c, L.wc, 226); el(c, 8, 262, 5, 5, '#1d1a22'); },
  crimson(c, L, tp) { shape(c, tp, '#b3203a'); collarV(c, 28, 176, '#1c1822'); lapels(c, '#c92a46', 220); for (const y of [250, 296]) { el(c, 14, y, 7, 7, '#e3b23c', 2); } c.beginPath(); c.ellipse(0, 88, 40, 52, 0, .35, 2.8); c.strokeStyle = INK; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#f0c24a'; c.lineWidth = 8; c.setLineDash([10, 4]); c.stroke(); c.setLineDash([]); },
  telnik(c, L, tp) { shape(c, tp, '#ece9e2', { inside: c => { for (let y = 84; y < 360; y += 22) { c.beginPath(); c.moveTo(-200, y - 6); c.quadraticCurveTo(0, y + 26, 200, y - 6); c.strokeStyle = '#2f4d7c'; c.lineWidth = 9; c.stroke(); } } }); },
  tank(c, L, tp) { shape(c, tp, L.skin); shape(c, p => { p.moveTo(-62, 88); p.quadraticCurveTo(-50, 160, 0, 164); p.quadraticCurveTo(50, 160, 62, 88); p.lineTo(84, 100); p.quadraticCurveTo(72, 180, 118, 230); p.lineTo(126, 350); p.lineTo(-126, 350); p.lineTo(-118, 230); p.quadraticCurveTo(-72, 180, -84, 100); p.closePath(); }, L.w && L.w.includes('/') ? L.wc : '#e6e2d8', { inside: c => { el(c, 26, 250, 18, 12, 'rgba(150,110,40,.35)'); } }); },
  naked(c, L, tp) { shape(c, tp, L.skin); cur(c, [-60, 210, -30, 226, -6, 208], 4, 'rgba(60,20,20,.5)'); cur(c, [60, 210, 30, 226, 6, 208], 4, 'rgba(60,20,20,.5)'); for (let i = 0; i < 12; i++) ln(c, [-24 + i * 4.4, 176 + (i % 3) * 7, -22 + i * 4.4, 186 + (i % 3) * 7], 2, 'rgba(50,30,20,.6)'); },
  puffer(c, L, tp) { shape(c, tp, L.wc, { inside: c => { for (let y = 128; y < 360; y += 42) { c.beginPath(); c.moveTo(-200, y); for (let x = -200; x < 200; x += 40) c.quadraticCurveTo(x + 20, y + 13, x + 40, y); c.strokeStyle = 'rgba(15,8,35,.45)'; c.lineWidth = 5; c.stroke(); } } }); shape(c, p => p.roundRect(-46, 66, 92, 34, 15), L.wc, { line: 4 }); ln(c, [0, 100, 0, 350], 4, '#d7d3cc'); },
  dress(c, L, tp) { shape(c, tp, L.wc, { inside: c => { const r = rngFrom(hashStr(L.wc)); for (let i = 0; i < 26; i++) { const x = r() * 320 - 160, y = 110 + r() * 230; el(c, x, y, 7, 7, 'rgba(255,240,210,.75)'); el(c, x, y, 3, 3, '#b3203a'); } } }); c.beginPath(); c.ellipse(0, 72, 46, 40, 0, .05, 3.09); c.fillStyle = L.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); },
  plain(c, L, tp) { shape(c, tp, L.wc); c.beginPath(); c.ellipse(0, 70, 44, 38, 0, .05, 3.09); c.fillStyle = L.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); if (L.p2) txt(c, L.p2, 0, 210, 40, '#f4f0e8'); },
  robe(c, L, tp) { shape(c, tp, L.wc, { inside: c => { for (let x = -160; x < 170; x += 52) for (let y = 110; y < 350; y += 56) { const o = (y / 56 | 0) % 2 * 26; for (let k = 0; k < 5; k++) el(c, x + o + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 6, 6, '#f2d6c4'); el(c, x + o, y, 5, 5, '#e3b23c'); } } }); collarV(c, 30, 168, L.skin); lapels(c, L.wc, 210); },
  uniform(c, L, tp) { shape(c, tp, L.wc); collarV(c, 24, 160, '#b9c4d2'); shape(c, p => { p.moveTo(-8, 88); p.lineTo(8, 88); p.lineTo(11, 170); p.lineTo(0, 184); p.lineTo(-11, 170); p.closePath(); }, '#20283a', { line: 3, dx: 4 }); lapels(c, L.wc, 200); for (const s of [-1, 1]) { c.save(); c.translate(s * 98, 112); c.rotate(s * .28); bx(c, -28, -10, 56, 20, '#a02a35', 4, 5); el(c, -10, 0, 4, 4, '#f0c24a'); el(c, 8, 0, 4, 4, '#f0c24a'); c.restore(); } bx(c, -96, 176, 40, 26, '#d8dde4', 4, 4); txt(c, L.badge || 'МЕНТ', -76, 190, 13, INK); },
  hoodie(c, L, tp) { shape(c, p => { p.moveTo(-74, 110); p.bezierCurveTo(-96, 40, -70, 10, 0, 14); p.bezierCurveTo(70, 10, 96, 40, 74, 110); p.closePath(); }, L.wc); shape(c, tp, L.wc); c.beginPath(); c.ellipse(0, 78, 52, 34, 0, .1, 3.04); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); for (const s of [-1, 1]) { ln(c, [s * 18, 108, s * 22, 176], 5, '#eee9df'); el(c, s * 22, 180, 4, 7, '#c9c2b4'); } if (L.p2) txt(c, L.p2, 0, 228, 30, '#f4f0e8'); },
  sweater(c, L, tp) { shape(c, tp, L.wc, { inside: c => { for (const y of [168, 250]) for (let x = -170; x < 180; x += 30) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 15, y - 17); c.lineTo(x + 30, y); c.lineTo(x + 15, y + 17); c.closePath(); c.fillStyle = '#efe4cf'; c.fill(); el(c, x + 15, y, 4, 4, L.wc); } } }); shape(c, p => p.roundRect(-38, 62, 76, 34, 14), L.wc, { line: 4 }); },
  hivis(c, L, tp) { shape(c, tp, '#4a4f5a'); shape(c, p => { p.moveTo(-40, 84); p.lineTo(-104, 108); p.lineTo(-116, 350); p.lineTo(116, 350); p.lineTo(104, 108); p.lineTo(40, 84); p.lineTo(0, 170); p.closePath(); }, L.w.includes('/') ? L.wc : '#ff7a1a', { inside: c => { for (const y of [206, 270]) bx(c, -160, y, 320, 22, '#e9eef0'); } }); },
  lab(c, L, tp) { shape(c, tp, '#eef1f2'); collarV(c, 28, 190, L.w.includes('/') ? L.wc : '#5fa8a0'); lapels(c, '#f6f8f8', 220); bx(c, 44, 196, 46, 40, '#e3e8ea', 3, 3); ln(c, [54, 190, 54, 210], 4, '#c9343f'); ln(c, [66, 190, 66, 210], 4, '#2f5fae'); },
  fur(c, L, tp) { shape(c, tp, L.wc, { inside: c => { const r = rngFrom(7); for (let i = 0; i < 90; i++) { const x = r() * 340 - 170, y = 90 + r() * 260; cur(c, [x, y, x + 5, y + 12, x - 2, y + 20], 3, 'rgba(20,8,30,.35)'); } } }); shape(c, p => { for (let a = 0; a <= 12; a++) { const t = Math.PI * a / 12, x = Math.cos(t) * 74, y = 74 + Math.sin(t) * 44; a ? p.quadraticCurveTo(x + 14, y + 13, x, y) : p.moveTo(x, y); } p.quadraticCurveTo(0, 88, 74, 74); p.closePath(); }, L.fc || '#e9dfcf', { line: 4 }); },
  bride(c, L, tp) { shape(c, tp, '#f4f2f4'); c.beginPath(); c.moveTo(-86, 98); c.quadraticCurveTo(0, 210, 86, 98); c.quadraticCurveTo(40, 82, 30, 60); c.lineTo(-30, 60); c.quadraticCurveTo(-40, 82, -86, 98); c.fillStyle = L.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); for (let i = -3; i < 4; i++) el(c, i * 14, 96 - Math.abs(i) * 5, 6, 6, '#fff', 2.5); },
  gown(c, L, tp) { shape(c, tp, '#bfd8dc', { inside: c => { for (let x = -160; x < 170; x += 28) for (let y = 100; y < 350; y += 28) el(c, x + (y / 28 % 2 | 0) * 14, y, 3.5, 3.5, '#5e93a0'); } }); c.beginPath(); c.ellipse(0, 70, 46, 34, 0, .05, 3.09); c.fillStyle = L.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); },
  shroud(c, L, tp) { shape(c, tp, L.wc || '#2a2733', { rim: .2 }); for (const x of [-70, -20, 36, 86]) cur(c, [x, 130, x + 10, 230, x - 6, 345], 4, 'rgba(0,0,0,.4)'); shape(c, p => { p.moveTo(-60, 70); p.quadraticCurveTo(0, 150, 60, 70); p.lineTo(40, 60); p.quadraticCurveTo(0, 96, -40, 60); p.closePath(); }, L.wc || '#2a2733', { line: 4 }); },
  vest(c, L, tp) { shape(c, tp, '#6b7a5a', { inside: c => { for (let y = 100; y < 350; y += 40) for (let x = -170; x < 170; x += 40) el(c, x + (y / 40 % 2 | 0) * 20, y, 16, 9, ['#55634a', '#7f8c62', '#4a5542'][(x + y & 3) % 3]); } }); for (const s of [-1, 1]) bx(c, s * 76 - 28, 196, 56, 50, '#5d6b4d', 4, 5); ln(c, [0, 92, 0, 350], 4, '#c9c4b5'); },
  astro(c, L, tp) { shape(c, tp, '#e9ebee'); shape(c, p => p.ellipse(0, 74, 82, 28, 0, 0, 7), '#b9c0c8', { line: 5 }); bx(c, -52, 170, 104, 66, '#c8323c', 4, 8); txt(c, 'СССР', 0, 204, 28, '#fff'); },
  costume(c, L, tp) { shape(c, tp, L.wc); shape(c, p => p.ellipse(0, 270, 78, 96, 0, 0, 7), '#f4e9dc', { line: 4 }); },
  scarfed(c, L, tp) { shape(c, tp, L.wc); shape(c, p => p.roundRect(-52, 62, 104, 40, 18), L.sc || '#b3203a', { line: 4, inside: c => { for (let x = -60; x < 60; x += 18) bx(c, x, 60, 8, 50, 'rgba(255,255,255,.35)'); } }); shape(c, p => p.roundRect(14, 90, 34, 110, 8), L.sc || '#b3203a', { line: 4 }); lapels(c, L.wc, 260); },
};

const HAIRBACK = {
  long(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 6, -30); p.bezierCurveTo(-d[0] - 26, 60, -d[0] - 22, 120, -d[0] - 10, 170); p.lineTo(d[0] + 10, 170); p.bezierCurveTo(d[0] + 22, 120, d[0] + 26, 60, d[0] + 6, -30); p.closePath(); }, L.hc); },
  bob(c, L, d) { shape(c, p => p.roundRect(-d[0] - 14, -50, d[0] * 2 + 28, 116, 34), L.hc); },
  perm(c, L, d) { shape(c, p => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const x = Math.cos(a) * (d[0] + 22), y = Math.sin(a) * (d[1] + 8) - 16; p.moveTo(x + 24, y); p.arc(x, y, 24, 0, 7); } }, L.hc, { line: 7 }); el(c, 0, -14, d[0] + 26, d[1] + 10, L.hc); },
  pony(c, L, d) { shape(c, p => { p.moveTo(26, -d[1] + 6); p.bezierCurveTo(110, -d[1] - 26, 118, 20, 92, 90); p.bezierCurveTo(80, 40, 74, -20, 30, -d[1] + 34); p.closePath(); }, L.hc); },
  bun(c, L, d) { shape(c, p => p.arc(0, -d[1] - 16, 30, 0, 7), L.hc); },
  mane(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 4, -40); for (let i = 0; i <= 8; i++) { const x = -d[0] - 26 + i * (d[0] * 2 + 52) / 8; p.lineTo(x, 130 + (i % 2) * 34); } p.lineTo(d[0] + 4, -40); p.closePath(); }, L.hc); },
};
const cap = (c, L, d, h = .42, col) => shape(c, p => { const [rx, ry] = d; p.moveTo(-rx - 3, -4); p.bezierCurveTo(-rx - 8, -ry * .9, -rx * .6, -ry - 14, 0, -ry - 12); p.bezierCurveTo(rx * .6, -ry - 14, rx + 8, -ry * .9, rx + 3, -4); p.quadraticCurveTo(rx - 4, -ry * h - 6, rx * .5, -ry * h - 8); p.quadraticCurveTo(0, -ry * h - 20, -rx * .5, -ry * h - 6); p.quadraticCurveTo(-rx + 4, -ry * h, -rx - 3, -4); p.closePath(); }, col || L.hc);
const HAIRFRONT = {
  bald(c, L, d) { el(c, -20, -d[1] + 20, 16, 7, 'rgba(255,255,255,.4)', 0, 0, -.4); },
  short: cap, crew: (c, L, d) => cap(c, L, d, .62), side(c, L, d) { for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * (d[0] + 4), 6); p.bezierCurveTo(s * (d[0] + 14), -30, s * (d[0] + 2), -52, s * (d[0] - 18), -54); p.quadraticCurveTo(s * (d[0] - 8), -26, s * (d[0] - 8), 4); p.closePath(); }, L.hc); if (L.r() < 2) for (let i = 0; i < 4; i++) cur(c, [-d[0] + 14, -d[1] + 26 + i * 3, 0, -d[1] - 14 + i * 5, d[0] - 12, -d[1] + 30], 3, L.hc); },
  long(c, L, d) { cap(c, L, d, .36); }, bob(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 10, 14); p.bezierCurveTo(-d[0] - 14, -d[1] - 6, -30, -d[1] - 18, 0, -d[1] - 14); p.bezierCurveTo(30, -d[1] - 18, d[0] + 14, -d[1] - 6, d[0] + 10, 14); p.lineTo(d[0] - 10, -24); p.lineTo(-d[0] + 10, -24); p.closePath(); }, L.hc); },
  perm(c, L, d) { shape(c, p => { for (let i = 0; i < 6; i++) { const x = -d[0] + 8 + i * (d[0] * 2 - 16) / 5; p.moveTo(x + 18, -d[1] + 12); p.arc(x, -d[1] + 14 + Math.abs(i - 2.5) * 6, 18, 0, 7); } }, L.hc, { line: 5 }); for (let i = 0; i < 6; i++) el(c, -d[0] + 8 + i * (d[0] * 2 - 16) / 5, -d[1] + 14 + Math.abs(i - 2.5) * 6, 15, 15, L.hc); },
  pony(c, L, d) { cap(c, L, d, .5); }, bun(c, L, d) { cap(c, L, d, .56); }, mane(c, L, d) { cap(c, L, d, .4); },
  mohawk(c, L, d) { shape(c, p => { p.moveTo(-20, -d[1] + 14); for (let i = 0; i <= 6; i++) p.lineTo(-34 + i * 11 + (i % 2 ? 0 : 0), i % 2 ? -d[1] - 66 : -d[1] - 14); p.lineTo(20, -d[1] + 14); p.closePath(); }, L.hc); },
  emo(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 8, 30); p.bezierCurveTo(-d[0] - 18, -d[1] - 16, -10, -d[1] - 26, 20, -d[1] - 14); p.bezierCurveTo(d[0] + 14, -d[1], d[0] + 10, -20, d[0] + 6, 26); p.lineTo(d[0] - 8, -18); p.quadraticCurveTo(16, -d[1] + 34, -4, -d[1] + 40); p.quadraticCurveTo(-8, 18, -34, 40); p.quadraticCurveTo(-44, 10, -d[0] - 8, 30); p.closePath(); }, L.hc); },
  quiff(c, L, d) { shape(c, p => { p.moveTo(-d[0], -14); p.bezierCurveTo(-d[0] - 10, -d[1] - 6, -36, -d[1] - 46, 26, -d[1] - 42); p.bezierCurveTo(64, -d[1] - 40, 58, -d[1], d[0], -14); p.quadraticCurveTo(d[0] - 10, -44, 20, -44); p.quadraticCurveTo(-30, -40, -d[0], -14); p.closePath(); }, L.hc); },
  mullet(c, L, d) { cap(c, L, d, .46); }, wild(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 4, 4); for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI, k = i % 2 ? 40 : 10; p.lineTo(Math.cos(a) * (d[0] + k), -14 + Math.sin(a) * (d[1] + k - 6)); } p.lineTo(d[0] - 8, -30); p.quadraticCurveTo(0, -62, -d[0] + 8, -30); p.closePath(); }, L.hc); },
  curls(c, L, d) { HAIRFRONT.perm(c, L, d); },
};
HAIRBACK.mullet = (c, L, d) => shape(c, p => p.roundRect(-d[0] - 2, -20, d[0] * 2 + 4, 110, 20), L.hc);

const HAT = {
  kepka(c, L, d) { const k = L.hk || '#5d5148'; shape(c, p => { p.moveTo(-d[0] - 6, -34); p.bezierCurveTo(-d[0] - 24, -d[1] - 16, 0, -d[1] - 44, d[0] + 8, -d[1] - 2); p.quadraticCurveTo(d[0] + 12, -48, d[0] + 4, -34); p.quadraticCurveTo(0, -58, -d[0] - 6, -34); p.closePath(); }, k); shape(c, p => { p.moveTo(-d[0] - 16, -28); p.quadraticCurveTo(-20, -66, 40, -44); p.quadraticCurveTo(-16, -38, -d[0] - 16, -28); p.closePath(); }, k, { line: 4 }); },
  cap(c, L, d) { const k = L.hk || '#b3203a'; shape(c, p => { p.moveTo(-d[0] - 3, -32); p.bezierCurveTo(-d[0] - 2, -d[1] - 26, d[0] + 2, -d[1] - 26, d[0] + 3, -32); p.quadraticCurveTo(0, -52, -d[0] - 3, -32); p.closePath(); }, k); shape(c, p => { p.moveTo(-d[0] + 2, -38); p.quadraticCurveTo(-d[0] - 34, -22, -d[0] - 44, -12); p.quadraticCurveTo(0, -40, d[0] - 14, -42); p.quadraticCurveTo(0, -56, -d[0] + 2, -38); p.closePath(); }, k, { line: 4 }); if (L.ht) txt(c, L.ht, 6, -64, 17, '#fff'); },
  beanie(c, L, d) { const k = L.hk || '#33506b'; shape(c, p => { p.moveTo(-d[0] - 5, -30); p.bezierCurveTo(-d[0] - 4, -d[1] - 40, d[0] + 4, -d[1] - 40, d[0] + 5, -30); p.closePath(); }, k); shape(c, p => p.roundRect(-d[0] - 9, -48, d[0] * 2 + 18, 26, 10), k, { line: 4, inside: c => { for (let x = -d[0]; x < d[0] + 8; x += 12) ln(c, [x, -48, x, -22], 3, 'rgba(0,0,0,.25)'); } }); },
  ushanka(c, L, d) { const k = L.hk || '#6b5140'; for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * (d[0] - 4), -40); p.quadraticCurveTo(s * (d[0] + 30), -10, s * (d[0] + 16), 42); p.quadraticCurveTo(s * (d[0] - 2), 44, s * (d[0] - 6), 6); p.closePath(); }, k); shape(c, p => p.roundRect(-d[0] - 4, -d[1] - 34, d[0] * 2 + 8, 56, 24), '#3a2e2a'); shape(c, p => p.roundRect(-d[0] - 12, -d[1] + 2, d[0] * 2 + 24, 44, 18), k); if (L.x.star) { txt(c, '★', 0, -d[1] + 24, 30, '#c9343f'); } },
  helmet(c, L, d) { const k = L.hk || '#f0a21a'; shape(c, p => { p.moveTo(-d[0] - 8, -36); p.bezierCurveTo(-d[0] - 6, -d[1] - 40, d[0] + 6, -d[1] - 40, d[0] + 8, -36); p.closePath(); }, k); shape(c, p => p.roundRect(-d[0] - 20, -44, d[0] * 2 + 40, 16, 8), k, { line: 4 }); bx(c, -10, -d[1] - 26, 20, 44, 'rgba(255,255,255,.35)', 0, 8); },
  police(c, L, d) { const k = L.hk || '#2c3a55'; shape(c, p => { p.moveTo(-d[0] - 26, -d[1] + 4); p.bezierCurveTo(-d[0] - 20, -d[1] - 46, d[0] + 20, -d[1] - 46, d[0] + 26, -d[1] + 4); p.quadraticCurveTo(0, -d[1] + 26, -d[0] - 26, -d[1] + 4); p.closePath(); }, k); shape(c, p => p.roundRect(-d[0] - 6, -d[1] + 6, d[0] * 2 + 12, 26, 6), '#a02a35', { line: 4 }); shape(c, p => { p.moveTo(-d[0], -d[1] + 32); p.quadraticCurveTo(0, -d[1] + 66, d[0], -d[1] + 32); p.closePath(); }, '#17131f', { line: 3 }); txt(c, '★', 0, -d[1] - 10, 26, '#f0c24a'); },
  hood(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 16, 60); p.bezierCurveTo(-d[0] - 34, -d[1] - 30, -20, -d[1] - 44, 0, -d[1] - 40); p.bezierCurveTo(20, -d[1] - 44, d[0] + 34, -d[1] - 30, d[0] + 16, 60); p.quadraticCurveTo(d[0] + 2, 10, d[0] - 6, -20); p.quadraticCurveTo(0, -d[1] - 14, -d[0] + 6, -20); p.quadraticCurveTo(-d[0] - 2, 10, -d[0] - 16, 60); p.closePath(); }, L.hk || L.wc); },
  platok(c, L, d) { const k = L.hk || '#a63a4a'; shape(c, p => { p.moveTo(-30, d[1] - 2); p.bezierCurveTo(-d[0] - 34, 40, -d[0] - 22, -d[1] - 26, 0, -d[1] - 20); p.bezierCurveTo(d[0] + 22, -d[1] - 26, d[0] + 34, 40, 30, d[1] - 2); p.bezierCurveTo(d[0] + 6, 20, d[0] - 4, -d[1] + 34, 0, -d[1] + 32); p.bezierCurveTo(-d[0] + 4, -d[1] + 34, -d[0] - 6, 20, -30, d[1] - 2); p.closePath(); }, k, { inside: c => { const r = rngFrom(3); for (let i = 0; i < 34; i++) { const a = r() * 6.28, q = d[0] + 6 + r() * 16; el(c, Math.cos(a) * q, Math.sin(a) * (d[1] + 4) - 4, 4, 4, '#f2dfb8'); } } }); for (const s of [-1, 1]) shape(c, p => { p.moveTo(0, d[1] - 6); p.lineTo(s * 34, d[1] + 24); p.lineTo(s * 12, d[1] + 30); p.closePath(); }, k, { line: 4 }); },
  top(c, L, d) { const k = '#26222d'; shape(c, p => p.roundRect(-d[0] + 8, -d[1] - 84, d[0] * 2 - 16, 100, 6), k); bx(c, -d[0] + 10, -d[1] - 10, d[0] * 2 - 20, 16, '#8c2f39'); shape(c, p => p.ellipse(0, -d[1] + 16, d[0] + 26, 14, 0, 0, 7), k); },
  crown(c, L, d) { shape(c, p => { p.moveTo(-d[0] + 6, -d[1] + 24); p.lineTo(-d[0], -d[1] - 32); p.lineTo(-24, -d[1] - 6); p.lineTo(0, -d[1] - 46); p.lineTo(24, -d[1] - 6); p.lineTo(d[0], -d[1] - 32); p.lineTo(d[0] - 6, -d[1] + 24); p.closePath(); }, '#f0c24a'); },
  santa(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 2, -36); p.bezierCurveTo(-40, -d[1] - 70, 50, -d[1] - 60, d[0] + 44, -20); p.quadraticCurveTo(d[0] + 10, -60, d[0] + 2, -36); p.closePath(); }, '#c9343f'); shape(c, p => p.roundRect(-d[0] - 10, -52, d[0] * 2 + 20, 28, 14), '#f4f1ee', { line: 4 }); shape(c, p => p.arc(d[0] + 44, -14, 16, 0, 7), '#f4f1ee', { line: 4 }); },
  bandana(c, L, d) { const k = L.hk || '#c9343f'; shape(c, p => { p.moveTo(-d[0] - 4, -26); p.bezierCurveTo(-d[0], -d[1] - 20, d[0], -d[1] - 20, d[0] + 4, -26); p.quadraticCurveTo(0, -50, -d[0] - 4, -26); p.closePath(); }, k); },
  headphones(c, L, d) { c.beginPath(); c.arc(0, -10, d[0] + 12, Math.PI * 1.04, Math.PI * 1.96); c.strokeStyle = INK; c.lineWidth = 17; c.stroke(); c.strokeStyle = L.hk || '#e8e6e2'; c.lineWidth = 9; c.stroke(); for (const s of [-1, 1]) shape(c, p => p.roundRect(s * (d[0] + 6) - 13, -26, 26, 50, 12), L.hk || '#e8e6e2'); },
  vr(c, L, d) { shape(c, p => p.roundRect(-d[0] + 2, -34, d[0] * 2 - 4, 56, 20), '#20242f'); bx(c, -d[0] + 16, -22, d[0] * 2 - 32, 8, 'rgba(120,220,255,.7)', 0, 4); },
  foil(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 6, -30); p.lineTo(-d[0] + 12, -d[1] - 8); p.lineTo(-22, -d[1] - 30); p.lineTo(4, -d[1] - 78); p.lineTo(26, -d[1] - 26); p.lineTo(d[0] - 10, -d[1] - 4); p.lineTo(d[0] + 6, -30); p.quadraticCurveTo(0, -54, -d[0] - 6, -30); p.closePath(); }, '#c3cad2', { rim: .8, inside: c => { const r = rngFrom(5); for (let i = 0; i < 16; i++) { const x = r() * 130 - 65, y = -r() * 100 - 30; ln(c, [x, y, x + r() * 40 - 20, y + r() * 30 - 15], 2, 'rgba(60,70,90,.5)'); } } }); },
  veil(c, L, d) { c.save(); c.globalAlpha = .6; shape(c, p => { p.moveTo(-d[0] + 4, -d[1] + 6); p.bezierCurveTo(-d[0] - 54, 0, -d[0] - 60, 140, -d[0] - 50, 220); p.lineTo(-d[0] + 2, 180); p.quadraticCurveTo(-d[0] - 12, 40, -d[0] + 6, -40); p.closePath(); p.moveTo(d[0] - 4, -d[1] + 6); p.bezierCurveTo(d[0] + 54, 0, d[0] + 60, 140, d[0] + 50, 220); p.lineTo(d[0] - 2, 180); p.quadraticCurveTo(d[0] + 12, 40, d[0] - 6, -40); p.closePath(); }, '#f6f4f8', { line: 3 }); c.restore(); for (let i = -4; i <= 4; i++) { el(c, i * 12, -d[1] + 4 + i * i * 1.1, 9, 9, '#fff', 3); } },
  bunny(c, L, d) { for (const s of [-1, 1]) { shape(c, p => p.ellipse(s * 34, -d[1] - 70, 21, 66, s * .16, 0, 7), L.wc); el(c, s * 34, -d[1] - 66, 10, 48, '#f3b8c4', 0, 0, s * .16); } shape(c, p => { p.moveTo(-d[0] - 12, 20); p.bezierCurveTo(-d[0] - 26, -d[1] - 20, d[0] + 26, -d[1] - 20, d[0] + 12, 20); p.quadraticCurveTo(d[0] - 2, -44, 0, -46); p.quadraticCurveTo(-d[0] + 2, -44, -d[0] - 12, 20); p.closePath(); }, L.wc); },
  party(c, L, d) { shape(c, p => { p.moveTo(-36, -d[1] + 14); p.lineTo(6, -d[1] - 84); p.lineTo(42, -d[1] + 10); p.quadraticCurveTo(0, -d[1] + 28, -36, -d[1] + 14); p.closePath(); }, '#3f6fc4', { inside: c => { for (let i = 0; i < 6; i++) bx(c, -60, -d[1] - 80 + i * 24, 120, 9, '#ffd23f'); } }); shape(c, p => p.arc(6, -d[1] - 86, 11, 0, 7), '#e0457b', { line: 3 }); },
  space(c, L, d) { c.save(); c.globalAlpha = .28; el(c, 0, -6, d[0] + 36, d[1] + 26, '#bfe4ff'); c.restore(); el(c, 0, -6, d[0] + 36, d[1] + 26, null, 14); el(c, 0, -6, d[0] + 36, d[1] + 26, null, 7, '#e9ebee'); cur(c, [-d[0] - 14, -50, -d[0] + 6, -d[1] - 14, -10, -d[1] - 16], 8, 'rgba(255,255,255,.75)'); },
  chef(c, L, d) { shape(c, p => { p.moveTo(-d[0] + 6, -40); p.lineTo(-d[0] + 2, -d[1] - 10); p.bezierCurveTo(-d[0] - 40, -d[1] - 70, -10, -d[1] - 90, 0, -d[1] - 66); p.bezierCurveTo(10, -d[1] - 90, d[0] + 40, -d[1] - 70, d[0] - 2, -d[1] - 10); p.lineTo(d[0] - 6, -40); p.closePath(); }, '#f4f2ee'); },
  panama(c, L, d) { const k = L.hk || '#d9c28a'; shape(c, p => p.ellipse(0, -40, d[0] + 34, 15, 0, 0, 7), k); shape(c, p => { p.moveTo(-d[0] + 2, -44); p.bezierCurveTo(-d[0] + 4, -d[1] - 40, d[0] - 4, -d[1] - 40, d[0] - 2, -44); p.closePath(); }, k); bx(c, -d[0] + 4, -58, d[0] * 2 - 8, 13, '#8c2f39'); },
  turbo(c, L, d) { shape(c, p => p.roundRect(-d[0] - 8, -60, d[0] * 2 + 16, 24, 10), '#e0457b', { line: 4 }); },
  towel(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 6, -24); p.bezierCurveTo(-d[0] - 20, -d[1] - 40, 10, -d[1] - 76, 40, -d[1] - 46); p.bezierCurveTo(d[0] + 26, -d[1] - 30, d[0] + 12, -50, d[0] + 6, -24); p.quadraticCurveTo(0, -56, -d[0] - 6, -24); p.closePath(); }, '#8fc7cf', { inside: c => { for (let i = 0; i < 4; i++) cur(c, [-60 + i * 20, -40, -30 + i * 20, -110, 20 + i * 16, -110], 4, 'rgba(20,50,70,.25)'); } }); },
};

function drawEye(c, x, y, L, o, side) {
  const lamp = o.lamp || 0, t = L.eyes;
  if (o.blink && t !== 'hollow') { cur(c, [x - 13, y, x, y + 6, x + 13, y], 4.5); return; }
  if (t === 'hollow') { el(c, x, y, 15, 17, '#0d0a12', 4); if (lamp > .4) el(c, x, y + 2, 3.5, 3.5, '#fff'); return; }
  const rx = t === 'big' ? 17 : t === 'narrow' ? 13 : 14, ry = t === 'big' ? 18 : t === 'narrow' ? 7 : t === 'angry' ? 10 : 12;
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = t === 'drunk' || t === 'red' ? '#f3cfc6' : '#f7f4ec'; c.fill(); c.clip();
  const lx = (o.lookX || 0) * 4, ly = (o.lookY || 0) * 3;
  if (L.slit) { el(c, x + lx, y + ly, 9.5, 9.5, lamp > .3 ? '#ffd21f' : '#b99a35'); el(c, x + lx, y + ly, lamp > .3 ? 2.2 : 3, 9.5, '#120c14'); if (lamp > .3) { c.globalCompositeOperation = 'lighter'; el(c, x, y, rx, ry, 'rgba(255,180,20,.35)'); c.globalCompositeOperation = 'source-over'; } }
  else { el(c, x + lx, y + ly, 7.5, 7.5, L.iris); el(c, x + lx, y + ly, 4, 4, '#120c14'); el(c, x + lx - 2.5, y + ly - 3, 1.9, 1.9, '#fff'); }
  if (t === 'drunk' || t === 'sleepy') { bx(c, x - 20, y - 22, 40, 20, L.skin); }
  if (t === 'red' || t === 'drunk') { ln(c, [x - 13, y + 2, x - 7, y + 4], 1.4, '#c9343f'); ln(c, [x + 13, y - 1, x + 7, y + 2], 1.4, '#c9343f'); }
  c.restore();
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98); c.strokeStyle = INK; c.lineWidth = L.fem ? 6 : 4.6; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, .15, Math.PI - .15); c.lineWidth = 2.4; c.stroke();
  if (t === 'drunk' || t === 'sleepy') ln(c, [x - 13, y - 2, x + 13, y - 2], 4.5);
  if (L.fem && !L.old) { ln(c, [x + side * 12, y - 6, x + side * 20, y - 13], 4); ln(c, [x + side * 8, y - 10, x + side * 13, y - 18], 3.4); }
  if (L.x.makeup) { c.save(); c.globalAlpha = .5; el(c, x, y - 14, 17, 7, L.mk || '#6f5bd0'); c.restore(); }
}
const NOSE = {
  potato(c, L) { shape(c, p => { p.moveTo(-6, 0); p.bezierCurveTo(-24, 18, -18, 32, 0, 31); p.bezierCurveTo(18, 32, 22, 16, 7, 0); }, L.x.rednose ? '#d4574a' : L.skin, { line: 4, dx: 5, dy: 4 }); },
  long(c, L) { shape(c, p => { p.moveTo(-3, -6); p.quadraticCurveTo(-14, 26, -12, 32); p.quadraticCurveTo(0, 38, 11, 30); }, L.x.rednose ? '#d4574a' : L.skin, { line: 4, dx: 5, dy: 3 }); },
  hook(c, L) { shape(c, p => { p.moveTo(-2, -8); p.quadraticCurveTo(-20, 12, -14, 28); p.quadraticCurveTo(-6, 44, 6, 28); p.quadraticCurveTo(16, 26, 8, 16); }, L.x.rednose ? '#d4574a' : L.skin, { line: 4, dx: 5, dy: 3 }); },
  small(c) { cur(c, [-7, 22, 0, 30, 8, 22], 4); }, none() { }, pig(c, L) { shape(c, p => p.ellipse(0, 20, 20, 15, 0, 0, 7), '#e59a98', { line: 4 }); el(c, -7, 20, 3, 5, INK); el(c, 7, 20, 3, 5, INK); },
  clown(c) { shape(c, p => p.arc(0, 18, 16, 0, 7), '#d92f3a', { line: 4 }); el(c, -5, 12, 4, 3, 'rgba(255,255,255,.8)'); },
};
function drawMouth(c, L, talk, o) {
  const y = 46;
  if (L.wide) { const h = 7 + talk * 16; c.beginPath(); c.moveTo(-46, y - 12); c.quadraticCurveTo(0, y + 14 + h, 46, y - 12); c.quadraticCurveTo(0, y + 6 - h * .3, -46, y - 12); c.fillStyle = '#2a0c14'; c.fill(); c.save(); c.clip(); for (let i = -9; i < 10; i++) bx(c, i * 5 - 2.2, y - 14, 4.2, 18 + (10 - Math.abs(i)) * 1.1, '#f1ecd9', 1.2); c.restore(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); return; }
  if (talk > .15) { const h = 5 + talk * 15, w = L.fem ? 15 : 20; shape(c, p => p.ellipse(0, y + 2, w, h, 0, 0, 7), '#4a1420', { line: 4, shade: 0, rim: 0, inside: c => { bx(c, -w + 5, y - h - 2, w * 2 - 10, 7, '#f1ecd9'); if (L.x.gold) bx(c, 2, y - h - 2, 7, 8, '#f0c24a'); if (L.x.fangs) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5, y - h); c.lineTo(s * 12, y - h); c.lineTo(s * 8, y - h + 17); c.fillStyle = '#fff'; c.fill(); } el(c, 0, y + h, w * .6, 6, '#c9545e'); } }); if (L.fem) { el(c, 0, y + 2, w + 1, h + 1, null, 5, L.lip || '#b3324a'); } return; }
  const m = L.mouth;
  if (m === 'smile') cur(c, [-22, y - 4, 0, y + 16, 22, y - 4], 5);
  else if (m === 'grin') { shape(c, p => { p.moveTo(-26, y - 8); p.quadraticCurveTo(0, y + 26, 26, y - 8); p.closePath(); }, '#f4efe0', { line: 4, shade: 0, rim: 0, inside: c => { for (let i = -3; i < 4; i++) ln(c, [i * 7, y - 8, i * 7, y + 14], 1.6, '#8a7f70'); if (L.x.gold) bx(c, 1, y - 8, 6, 20, '#f0c24a'); } }); }
  else if (m === 'frown') cur(c, [-18, y + 9, 0, y - 6, 18, y + 9], 5);
  else if (m === 'smirk') cur(c, [-16, y + 6, 6, y + 8, 22, y - 6], 5);
  else if (m === 'duck') { shape(c, p => p.ellipse(0, y, 15, 12, 0, 0, 7), L.lip || '#d0486a', { line: 4 }); cur(c, [-12, y, 0, y + 3, 12, y], 3); }
  else if (m === 'lips') { shape(c, p => { p.moveTo(-17, y); p.quadraticCurveTo(-8, y - 10, 0, y - 5); p.quadraticCurveTo(8, y - 10, 17, y); p.quadraticCurveTo(0, y + 14, -17, y); }, L.lip || (L.old ? '#b77a70' : '#b3324a'), { line: 3, dx: 4, dy: 3 }); cur(c, [-15, y, 0, y + 3, 15, y], 2.4); }
  else ln(c, [-17, y + 2, 17, y + (L.brow > 0 ? 4 : 0)], 5);
}
const BEARD = {
  stubble(c, L, d) { c.save(); c.clip(headPath(...d)); const r = rngFrom(11); for (let i = 0; i < 120; i++) { const x = r() * 120 - 60, y = 26 + r() * 54; if (Math.abs(x) < 20 && y < 62 && y > 34) continue; ln(c, [x, y, x + 1, y + 4], 1.8, 'rgba(40,30,40,.5)'); } c.restore(); },
  must(c, L) { shape(c, p => { p.moveTo(0, 27); p.quadraticCurveTo(-20, 22, -38, 46); p.quadraticCurveTo(-16, 42, 0, 40); p.quadraticCurveTo(16, 42, 38, 46); p.quadraticCurveTo(20, 22, 0, 27); }, L.hc, { line: 4, dx: 5 }); },
  beard(c, L, d) { shape(c, p => { p.moveTo(-d[0] + 1, 4); p.bezierCurveTo(-d[0] + 2, 70, -40, d[1] + 38, 0, d[1] + 42); p.bezierCurveTo(40, d[1] + 38, d[0] - 2, 70, d[0] - 1, 4); p.quadraticCurveTo(d[0] - 14, 38, 24, 36); p.quadraticCurveTo(0, 33, -24, 36); p.quadraticCurveTo(-d[0] + 14, 38, -d[0] + 1, 4); p.closePath(); }, L.hc); el(c, 0, 53, 18, 7, '#4a1420', 3); },
  goatee(c, L, d) { shape(c, p => { p.moveTo(-15, 60); p.quadraticCurveTo(-18, d[1] + 22, 0, d[1] + 30); p.quadraticCurveTo(18, d[1] + 22, 15, 60); p.closePath(); }, L.hc, { line: 4 }); BEARD.must(c, L); },
  santa(c, L, d) { shape(c, p => { p.moveTo(-d[0] - 2, 6); p.bezierCurveTo(-d[0] - 20, 90, -50, 170, 0, 190); p.bezierCurveTo(50, 170, d[0] + 20, 90, d[0] + 2, 6); p.quadraticCurveTo(20, 34, 0, 28); p.quadraticCurveTo(-20, 34, -d[0] - 2, 6); p.closePath(); }, '#eceaf0'); el(c, 0, 50, 16, 8, '#4a1420', 3); },
};

const PROP = {
  fish(c) { shape(c, p => { p.moveTo(-60, 0); p.quadraticCurveTo(-10, -40, 50, -6); p.lineTo(84, -34); p.lineTo(80, 34); p.lineTo(50, 8); p.quadraticCurveTo(-10, 40, -60, 0); }, '#7fa3ad'); el(c, -36, -5, 6, 6, '#fff', 3); el(c, -36, -5, 2, 2, INK); for (let i = 0; i < 4; i++) cur(c, [-14 + i * 14, -14, -6 + i * 14, 0, -14 + i * 14, 13], 2.5, 'rgba(20,30,50,.5)'); },
  tv(c) { shape(c, p => p.roundRect(-74, -52, 148, 108, 14), '#7a5236'); bx(c, -60, -40, 92, 82, '#9fb7ac', 4, 18); el(c, 52, -22, 9, 9, '#d8cdb4', 3); el(c, 52, 6, 9, 9, '#d8cdb4', 3); ln(c, [-10, -52, -46, -100], 4, '#aaa'); ln(c, [10, -52, 40, -96], 4, '#aaa'); },
  chicken(c) { shape(c, p => { p.moveTo(-50, 10); p.quadraticCurveTo(-46, -40, 6, -26); p.quadraticCurveTo(14, -70, 38, -60); p.quadraticCurveTo(56, -50, 44, -20); p.quadraticCurveTo(50, 40, 0, 44); p.quadraticCurveTo(-40, 44, -50, 10); }, '#f0ece2'); shape(c, p => { p.moveTo(24, -62); p.lineTo(28, -78); p.lineTo(36, -66); p.lineTo(44, -78); p.lineTo(46, -58); p.closePath(); }, '#d4343f', { line: 3 }); shape(c, p => { p.moveTo(50, -48); p.lineTo(68, -40); p.lineTo(49, -34); p.closePath(); }, '#f0a21a', { line: 3 }); el(c, 38, -48, 4, 4, INK); cur(c, [-30, 0, -10, 24, 14, 2], 4); },
  bag(c, L) { shape(c, p => p.roundRect(-72, -50, 144, 120, 10), '#d9d4ea', { inside: c => { for (let x = -80; x < 80; x += 22) bx(c, x, -60, 7, 140, 'rgba(60,80,180,.55)'); for (let y = -50; y < 80; y += 22) bx(c, -80, y, 160, 7, 'rgba(190,50,70,.5)'); } }); ln(c, [-50, -50, -50, 60], 4); },
  case(c) { shape(c, p => p.roundRect(-62, -36, 124, 88, 9), '#4b3226'); bx(c, -18, -52, 36, 18, null, 6, 5); bx(c, -40, -6, 12, 14, '#e3b23c', 2); bx(c, 28, -6, 12, 14, '#e3b23c', 2); },
  phone(c, L) { shape(c, p => p.roundRect(-24, -46, 48, 88, 9), L.pc || '#1d1a22'); bx(c, -18, -38, 36, 68, '#8fd7f2', 0, 4); el(c, 0, 35, 3, 3, '#aaa'); },
  brick(c) { shape(c, p => p.roundRect(-19, -40, 38, 84, 8), '#3a3f4c'); bx(c, -12, -30, 24, 22, '#a9c98a', 2, 3); for (let i = 0; i < 9; i++) el(c, -9 + (i % 3) * 9, 2 + (i / 3 | 0) * 11, 3, 3, '#c9ccd4'); ln(c, [12, -40, 12, -64], 6); },
  baby(c) { shape(c, p => p.ellipse(0, 10, 66, 38, -.25, 0, 7), '#dfe6f0'); shape(c, p => p.arc(-34, 4, 23, 0, 7), SKINS.fair, { line: 4 }); cur(c, [-42, 2, -39, 6, -36, 2], 3); cur(c, [-30, 0, -27, 4, -24, 0], 3); el(c, -34, 13, 4, 3, '#a33'); },
  flower(c) { ln(c, [0, 60, 0, -6], 6, '#3f7a45'); for (const [x, y, k] of [[-20, -20, '#d92f4a'], [18, -26, '#e8649a'], [0, -48, '#d92f4a']]) { shape(c, p => p.arc(x, y, 17, 0, 7), k, { line: 4 }); cur(c, [x - 8, y, x, y - 10, x + 7, y + 3], 3); } },
  guitar(c) { c.save(); c.rotate(-.6); shape(c, p => { p.moveTo(-30, 10); p.bezierCurveTo(-60, 30, -50, 100, 0, 98); p.bezierCurveTo(50, 100, 60, 30, 30, 10); p.bezierCurveTo(48, -30, -48, -30, -30, 10); }, '#b5652d'); el(c, 0, 30, 14, 14, INK); bx(c, -7, -130, 14, 150, '#4b3226', 4); c.restore(); },
  gear(c) { shape(c, p => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 50 : 37; for (const q of [-.12, .12]) { const x = Math.cos(a + q) * r, y = Math.sin(a + q) * r; i || q > 0 ? p.lineTo(x, y) : p.moveTo(x, y); } } p.closePath(); }, '#8e949e'); el(c, 0, 0, 14, 14, '#2a2632', 5); },
  shovel(c) { ln(c, [20, 90, -20, -90], 14); ln(c, [20, 90, -20, -90], 7, '#a9743f'); shape(c, p => { p.moveTo(-46, -98); p.lineTo(4, -112); p.quadraticCurveTo(0, -160, -34, -166); p.quadraticCurveTo(-56, -140, -46, -98); }, '#9aa2ad'); },
  dog(c) { shape(c, p => { p.moveTo(-54, 50); p.quadraticCurveTo(-66, -10, -30, -20); p.lineTo(-44, -56); p.lineTo(-10, -34); p.lineTo(18, -34); p.lineTo(46, -56); p.lineTo(34, -18); p.quadraticCurveTo(60, -4, 52, 50); p.closePath(); }, '#b98a54'); el(c, -14, -8, 5, 6, INK); el(c, 18, -8, 5, 6, INK); shape(c, p => p.ellipse(2, 12, 22, 16, 0, 0, 7), '#efe0c4', { line: 4 }); el(c, 2, 5, 8, 6, INK); shape(c, p => { p.moveTo(-5, 22); p.quadraticCurveTo(2, 50, 9, 22); p.closePath(); }, '#e0607a', { line: 3 }); },
  balloon(c) { cur(c, [0, 90, 20, 30, 0, -34], 3); shape(c, p => p.ellipse(0, -80, 38, 47, 0, 0, 7), '#d92f3a'); el(c, -12, -96, 9, 14, 'rgba(255,255,255,.6)', 0, 0, .4); },
  laptop(c) { shape(c, p => p.roundRect(-64, -50, 128, 84, 8), '#c4c9d2'); el(c, 0, -10, 10, 10, '#8f95a1'); shape(c, p => p.roundRect(-76, 34, 152, 14, 6), '#d6dae0', { line: 4 }); },
  camera(c) { shape(c, p => p.roundRect(-50, -28, 100, 66, 10), '#2b2730'); el(c, 0, 5, 25, 25, '#4b5262', 5); el(c, 0, 5, 14, 14, '#7ab6d8', 3); bx(c, -16, -42, 32, 15, '#2b2730', 4, 4); },
  box(c, L) { shape(c, p => p.roundRect(-68, -52, 136, 112, 5), L.pc || '#c99a5e'); bx(c, -13, -52, 26, 112, 'rgba(255,240,200,.5)'); txt(c, '↑↑', 42, 38, 24, INK); },
  bucket(c) { shape(c, p => { p.moveTo(-42, -30); p.lineTo(42, -30); p.lineTo(32, 52); p.lineTo(-32, 52); p.closePath(); }, '#7f9aa6'); el(c, 0, -30, 42, 10, '#40515a', 5); },
  cake(c) { shape(c, p => p.roundRect(-46, -6, 92, 44, 8), '#f0d0b0'); shape(c, p => { p.moveTo(-50, -8); p.lineTo(50, -8); p.lineTo(50, 8); p.quadraticCurveTo(38, 22, 25, 8); p.quadraticCurveTo(12, 24, 0, 8); p.quadraticCurveTo(-14, 24, -25, 8); p.quadraticCurveTo(-38, 22, -50, 8); p.closePath(); }, '#e8649a', { line: 4 }); bx(c, -4, -36, 8, 28, '#fff', 3); shape(c, p => p.ellipse(0, -44, 6, 10, 0, 0, 7), '#ffb52e', { line: 3 }); },
  plush(c) { for (const s of [-1, 1]) { shape(c, p => p.ellipse(s * 20, 38, 11, 9, 0, 0, 7), '#8a5a34', { line: 4 }); shape(c, p => p.ellipse(s * 46, 2, 9, 14, s * -.5, 0, 7), '#8a5a34', { line: 4 }); } shape(c, p => { p.moveTo(-6, -58); p.bezierCurveTo(44, -62, 52, -6, 40, 20); p.bezierCurveTo(30, 46, -34, 46, -42, 14); p.bezierCurveTo(-50, -20, -36, -56, -6, -58); }, '#c08a55'); for (const [x, y] of [[-24, 20], [26, -34], [22, 24], [-28, -30]]) el(c, x, y, 3.5, 2.5, '#8a5a34'); el(c, -14, -14, 10, 10, '#3f6fc4', 3); el(c, -17, -14, 1.8, 1.8, INK); el(c, -11, -14, 1.8, 1.8, INK); ln(c, [9, -20, 23, -8], 4); ln(c, [23, -20, 9, -8], 4); cur(c, [-12, 16, 3, 4, 18, 16], 4); shape(c, p => { p.moveTo(0, -58); p.lineTo(-18, -72); p.lineTo(-16, -48); p.lineTo(0, -58); p.lineTo(18, -72); p.lineTo(16, -48); p.closePath(); }, '#d92f4a', { line: 3 }); },
  skull(c) { shape(c, p => { p.arc(0, -10, 36, Math.PI * .85, Math.PI * 2.15); p.lineTo(20, 34); p.lineTo(-20, 34); p.closePath(); }, '#ece6d6'); el(c, -13, -8, 9, 10, INK); el(c, 13, -8, 9, 10, INK); ln(c, [-8, 20, -8, 32], 3); ln(c, [0, 20, 0, 33], 3); ln(c, [8, 20, 8, 32], 3); },
  candle(c) { shape(c, p => p.roundRect(-11, -26, 22, 78, 4), '#efe6cf'); shape(c, p => { p.moveTo(0, -66); p.quadraticCurveTo(15, -40, 0, -28); p.quadraticCurveTo(-15, -40, 0, -66); }, '#ffb52e', { line: 3 }); },
  axe(c) { ln(c, [0, 80, 0, -70], 15); ln(c, [0, 80, 0, -70], 8, '#a9743f'); shape(c, p => { p.moveTo(-6, -72); p.lineTo(40, -92); p.quadraticCurveTo(58, -56, 40, -18); p.lineTo(-6, -40); p.closePath(); }, '#a9b1bc'); },
  ticket(c) { shape(c, p => p.roundRect(-44, -26, 88, 50, 4), '#e8dcb8'); txt(c, 'БИЛЕТ', 0, -4, 20, '#8c2f39'); ln(c, [-30, 13, 30, 13], 3, '#8c2f39'); },
  notebook(c) { shape(c, p => p.roundRect(-36, -46, 72, 92, 5), '#3f6b5a'); bx(c, -24, -32, 48, 22, '#efe6cf', 3); },
  tablet(c) { shape(c, p => p.roundRect(-44, -58, 88, 112, 10), '#1d1a22'); bx(c, -36, -48, 72, 88, '#c9e9f7', 0, 3); for (let i = 0; i < 4; i++) bx(c, -28, -38 + i * 20, 40 + (i % 2) * 14, 8, '#3b7fb0', 0, 3); },
  loaf(c) { shape(c, p => p.roundRect(-58, -26, 116, 58, 26), '#8a4e25'); for (const x of [-26, 0, 26]) cur(c, [x - 6, -14, x + 2, 0, x + 6, 16], 4, 'rgba(255,220,170,.6)'); },
  wheel(c) { el(c, 0, 0, 48, 48, '#2a2732', 5); el(c, 0, 0, 24, 24, '#b5bac4', 4); el(c, 0, 0, 6, 6, INK); },
};

function drawHand(c, L, x, y, n, flip) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  const sl = L.wear === 'naked' || L.wear === 'tank' ? L.skin : L.wear === 'track' || L.wear === 'coat' || L.wear === 'suit' || L.wear === 'uniform' || L.wear === 'hoodie' || L.wear === 'puffer' || L.wear === 'robe' || L.wear === 'sweater' || L.wear === 'dress' || L.wear === 'plain' || L.wear === 'fur' || L.wear === 'costume' || L.wear === 'scarfed' || L.wear === 'shroud' ? L.wc : L.wear === 'crimson' ? '#b3203a' : L.wear === 'leather' ? '#2b2730' : L.wear === 'lab' || L.wear === 'bride' || L.wear === 'astro' ? '#eef1f2' : L.wear === 'telnik' ? '#ece9e2' : L.wear === 'gown' ? '#bfd8dc' : L.wear === 'vest' ? '#6b7a5a' : '#4a4f5a';
  if (L.b === 'robot') { c.restore(); return; }
  shape(c, p => { p.moveTo(29, 60); p.bezierCurveTo(36, 24, 30, -8, 8, -26); p.bezierCurveTo(-20, -30, -34, 4, -27, 60); p.closePath(); }, sl, { line: 5 });
  // пальцы лежат на прилавке
  const w = 13.5, tot = n - 1; const x0 = 2 - tot * w / 2;
  shape(c, p => p.roundRect(-30, 44, 62, 42, 16), L.skin, { line: 5 });
  for (let i = 0; i < tot; i++) { const len = 30 + (i > 0 && i < tot - 1 ? 9 : 0); shape(c, p => p.roundRect(x0 + i * w - 1, 66, w, len, 7), L.skin, { line: 4, dx: 4, dy: 2 }); el(c, x0 + i * w + 5.6, 66 + len - 8, 3.4, 4.4, L.fem && !L.old ? (L.lip || '#c93a55') : 'rgba(255,240,225,.75)'); }
  shape(c, p => p.ellipse(33, 66, 8, 17, -.5, 0, 7), L.skin, { line: 4, dx: 4 });
  c.restore();
}

function drawRobot(c, L, o) {
  const k = L.wc || '#e9edf2';
  shape(c, p => p.roundRect(-120, 100, 240, 260, 38), k); bx(c, -76, 150, 152, 96, '#20242f', 5, 14); txt(c, L.p2 || 'ЕДУ', 0, 198, 44, '#7CFFB2', 'russo');
  ln(c, [0, 100, 0, 64], 16); ln(c, [0, 100, 0, 64], 8, '#8e949e');
  shape(c, p => p.roundRect(-84, -62, 168, 130, 40), k); bx(c, -66, -44, 132, 92, '#161a24', 4, 28);
  const col = o.angry ? '#ff5a4a' : '#7ce7ff'; for (const s of [-1, 1]) { if (o.blink) bx(c, s * 32 - 14, -4, 28, 6, col, 0, 3); else el(c, s * 32 + (o.lookX || 0) * 6, -6, 13, 17, col); }
  const t = o.talk || 0; bx(c, -20, 24 - t * 5, 40, 5 + t * 12, col, 0, 4);
  ln(c, [50, -62, 58, -104], 5); el(c, 58, -110, 8, 8, '#ff5a4a', 4);
}

// Главная функция: рисует персонажа с центром головы в (0,0)
function drawPerson(c, L, o = {}) {
  if (L.b === 'robot') return drawRobot(c, L, o);
  const d = headDims(L), sw = L.x.fat ? 168 : L.x.big ? 158 : L.x.thin ? 108 : L.b === 'f' ? 112 : L.b === 'gm' ? 124 : L.kid ? 100 : 138;
  c.save();
  if (L.kid) { c.translate(0, 78); c.scale(.84, .84); }
  if (L.b === 'gm' || L.b === 'gp') { c.translate(0, 30); c.scale(.95, .95); }
  const hb = HAIRBACK[L.hair]; if (hb && L.hat !== 'platok') hb(c, L, d);
  const tp = torsoPath(sw, L.fem ? 23 : L.x.fat || L.x.big ? 38 : 30);
  // шея
  shape(c, p => { const n = L.fem ? 22 : L.x.fat || L.x.big ? 37 : 28; p.moveTo(-n, 40); p.lineTo(-n - 4, 104); p.lineTo(n + 4, 104); p.lineTo(n, 40); p.closePath(); }, L.skin, { shade: .42 });
  (WEAR[L.wear] || WEAR.coat)(c, L, tp);
  if (L.x.chain) { c.beginPath(); c.ellipse(0, 84, 38, 44, 0, .3, 2.84); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#f0c24a'; c.lineWidth = 6; c.stroke(); }
  if (L.x.scarf) { shape(c, p => p.roundRect(-50, 60, 100, 38, 18), L.sc || '#b3203a', { line: 4 }); shape(c, p => p.roundRect(12, 88, 32, 90, 8), L.sc || '#b3203a', { line: 4 }); }
  if (L.x.medal) for (let i = 0; i < 3; i++) { bx(c, -84 + i * 22, 168, 15, 20, ['#c9343f', '#e3b23c', '#3f6fc4'][i], 2); el(c, -76 + i * 22, 197, 9, 9, '#e3b23c', 3); }
  // голова
  c.save(); c.translate(0, o.nod || 0); c.rotate(o.tilt || 0);
  if (!L.x.noears && L.hair !== 'bob' && L.hair !== 'long' && L.hat !== 'platok' && L.hat !== 'hood') for (const s of [-1, 1]) { shape(c, p => p.ellipse(s * (d[0] + 3), 4, 12, 19, s * .15, 0, 7), L.skin); if (L.x.earring) el(c, s * (d[0] + 6), 27, 6, 6, '#f0c24a', 3); }
  const hp = headPath(...d); shape(c, hp, L.skin, { shade: .24 });
  if (L.x.blush || L.eyes === 'drunk') { c.save(); c.globalAlpha = .32; el(c, -34, 24, 14, 9, '#d4343f'); el(c, 34, 24, 14, 9, '#d4343f'); c.restore(); }
  if (L.old) { cur(c, [-38, -40, 0, -48, 38, -40], 2.6, 'rgba(70,30,40,.5)'); cur(c, [-30, -52, 0, -58, 30, -52], 2.4, 'rgba(70,30,40,.4)'); for (const s of [-1, 1]) { cur(c, [s * 18, 26, s * 32, 38, s * 28, 56], 2.8, 'rgba(70,30,40,.55)'); cur(c, [s * 18, 14, s * 28, 20, s * 40, 13], 2.4, 'rgba(70,30,40,.45)'); } }
  if (L.eyes === 'tired' || L.x.bags) for (const s of [-1, 1]) cur(c, [s * 14, 13, s * 27, 22, s * 40, 12], 4, 'rgba(70,40,90,.55)');
  if (L.x.scar) { ln(c, [-46, -26, -22, 30], 4, '#a34a44'); for (let i = 0; i < 4; i++) ln(c, [-48 + i * 6.5, -14 + i * 11, -36 + i * 6.5, -18 + i * 11], 3, '#a34a44'); }
  if (L.x.freckles) for (const [x, y] of [[-34, 18], [-26, 24], [-40, 26], [32, 18], [26, 25], [40, 25]]) el(c, x, y, 2.4, 2.4, 'rgba(150,70,40,.7)');
  if (L.x.crack) { ln(c, [-10, -d[1], -4, -50, -18, -30, -6, -8, -16, 14], 3.5); ln(c, [-18, -30, -36, -22], 3); }
  if (L.x.blackeye) { c.save(); c.globalAlpha = .55; el(c, 26, 0, 22, 20, '#4a2f78'); c.restore(); }
  const ex = L.b === 'f' ? 23 : 26;
  if (L.hat !== 'vr') { for (const s of [-1, 1]) drawEye(c, s * ex, -4, L, o, s);
    const by = -25 - (L.eyes === 'big' ? 6 : 0), an = L.eyes === 'angry' ? 9 : L.brow + (o.angry ? 8 : 0); const bw = L.fem ? 4.5 : L.x.monobrow ? 11 : 7.5;
    if (L.eyes !== 'hollow' && !L.x.nobrow) { for (const s of [-1, 1]) cur(c, [s * (ex - 14), by + an, s * ex, by - 8, s * (ex + 16), by + 1], bw, L.old ? L.hc : '#2b2130'); if (L.x.monobrow) ln(c, [-12, by + an, 12, by + an], 9, '#2b2130'); } }
  (NOSE[L.nose] || NOSE.small)(c, L);
  if (L.x.rednose && L.nose === 'small') { c.save(); c.globalAlpha = .6; el(c, 0, 24, 11, 9, '#d4343f'); c.restore(); }
  if (L.bd && L.bd !== 'stubble') { BEARD[L.bd](c, L, d); if (o.talk > .15 || L.bd === 'must' || L.bd === 'goatee') { c.save(); c.translate(0, L.bd === 'must' || L.bd === 'goatee' ? 7 : 6); drawMouth(c, L, o.talk || 0, o); c.restore(); } }
  else { if (L.bd) BEARD.stubble(c, L, d); if (!L.x.mask && !L.x.mask2) drawMouth(c, L, o.talk || 0, o); }
  if (L.x.wet) { for (const [x, y, h] of [[-48, 30, 14], [-20, 66, 12], [30, 56, 16], [50, 8, 12], [8, -44, 13]]) { shape(c, p => { p.moveTo(x, y - h); p.quadraticCurveTo(x + 8, y + 3, x, y + 5); p.quadraticCurveTo(x - 8, y + 3, x, y - h); }, '#9fd4ea', { line: 2.4, dx: 2, dy: 1 }); } }
  if (L.x.blood) { shape(c, p => { p.moveTo(-6, -d[1] + 10); p.quadraticCurveTo(22, -40, 12, -8); p.lineTo(17, 26); p.lineTo(9, 26); p.quadraticCurveTo(8, -20, -20, -44); p.closePath(); }, '#9e1f2e', { line: 0 }); }
  if (HAIRFRONT[L.hair] && !(L.hat && ['hood', 'platok', 'bunny', 'foil', 'towel'].includes(L.hat))) HAIRFRONT[L.hair](c, L, d);
  if (L.x.glasses) { for (const s of [-1, 1]) { el(c, s * ex, -3, 20, 18, 'rgba(200,230,245,.22)', 5, L.gc || INK); cur(c, [s * ex - 10, -10, s * ex - 6, -15, s * ex, -15], 3, 'rgba(255,255,255,.7)'); } ln(c, [-7, -5, 7, -5], 5, L.gc || INK); }
  if (L.x.shades) { for (const s of [-1, 1]) shape(c, p => p.roundRect(s * ex - 22, -20, 44, 30, 9), '#17131f', { line: 4, rim: .5 }); ln(c, [-8, -12, 8, -12], 6); cur(c, [-ex - 14, -14, -ex - 6, -8, -ex + 2, -14], 3, 'rgba(255,255,255,.6)'); }
  if (L.x.bandage) { shape(c, p => { p.moveTo(-d[0] - 2, -46); p.lineTo(d[0] + 2, -60); p.lineTo(d[0] + 4, -32); p.lineTo(-d[0] - 2, -20); p.closePath(); }, '#ece7dc', { line: 4 }); el(c, 24, -44, 8, 6, '#b3203a'); }
  if (L.hat && HAT[L.hat]) HAT[L.hat](c, L, d);
  if (L.x.mask || L.x.mask2) { shape(c, p => { p.moveTo(-d[0] + 3, 14); p.quadraticCurveTo(0, 4, d[0] - 3, 14); p.quadraticCurveTo(d[0] - 8, 62, 0, d[1] + 4); p.quadraticCurveTo(-d[0] + 8, 62, -d[0] + 3, 14); p.closePath(); }, L.mc || '#a9d6e5', { line: 4 }); for (const y of [30, 44]) cur(c, [-d[0] + 14, y, 0, y + 7 + (o.talk || 0) * 5, d[0] - 14, y], 2.5, 'rgba(20,40,70,.4)'); if (L.x.mask2) txt(c, L.m2 || 'РОТ', 0, 40, 20, '#c9343f'); }
  if (L.x.cig) { ln(c, [14, 50, 50, 58], 10); ln(c, [14, 50, 50, 58], 6, '#f4f0e6'); el(c, 52, 58, 4, 4, '#ff7a2e'); }
  if (L.x.horns) for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * 26, -d[1] + 10); p.quadraticCurveTo(s * 34, -d[1] - 40, s * 58, -d[1] - 44); p.quadraticCurveTo(s * 58, -d[1] - 10, s * 48, -d[1] + 20); p.closePath(); }, '#7d2230');
  c.restore();
  // руки и предмет
  if (L.p && PROP[L.p]) { c.save(); c.translate(L.x.fat ? 104 : 88, 214); c.scale(1.05, 1.05); PROP[L.p](c, L); c.restore(); }
  c.restore();
}
