// Нечисть, оружие и товары
const MON = {
  upyr: { n: 'Упырь', skin: '#c3cdbd', cloth: '#35507c', pat: 'telnik', head: 'human', eyes: 'red', hair: '#26212b', hp: 2, sp: 1 },
  vodyanoy: { n: 'Водяной', skin: '#7fa17c', cloth: '#3f5a4d', head: 'fish', eyes: 'bulge', weed: 1, hp: 3, sp: .75, fat: 1 },
  stroitel: { n: 'Засыпанный', skin: '#b9a88c', cloth: '#6b5a48', head: 'skull', eyes: 'pit', hat: 'helmet', hp: 2, sp: .95 },
  wolf: { n: 'Оборотень в погонах', skin: '#6b5a52', cloth: '#3a4a68', pat: 'cop', head: 'wolf', eyes: 'yellow', hat: 'police', hp: 3, sp: 1.35, dodge: 1 },
  kikimora: { n: 'Кикимора', skin: '#8f9a62', cloth: '#4a4a30', head: 'human', eyes: 'yellow', hair: '#5a6b3a', thin: 1, weed: 1, hp: 2, sp: 1.25, dodge: 1 },
  steel: { n: 'Сталевар', skin: '#ff8b2e', cloth: '#4b2a22', head: 'skull', eyes: 'glow', molten: 1, hat: 'helmet', hp: 4, sp: .7, fat: 1 },
  maneken: { n: 'Манекен', skin: '#ece8e4', cloth: '#a8325a', head: 'mann', eyes: 'none', hp: 3, sp: 1.1, stop: 1 },
  solyar: { n: 'Солярий', skin: '#a5481e', cloth: '#e8649a', head: 'human', eyes: 'red', hair: '#efe08a', crack: 1, hp: 2, sp: 1.2 },
  emo: { n: 'Эмо-упырь', skin: '#d8d4dc', cloth: '#221e28', pat: 'emo', head: 'human', eyes: 'many', hair: '#1b1722', hp: 2, sp: 1.15, dodge: 1 },
  maskman: { n: 'Пациент ноль', skin: '#a9b89a', cloth: '#bfd8dc', head: 'mask', eyes: 'red', hp: 4, sp: .9, fat: 1 },
  courier: { n: 'Доставщик', skin: '#1b1722', cloth: '#ffd23f', head: 'hood', eyes: 'glow', hp: 2, sp: 1.5, thin: 1, dodge: 1 },
  kvartira: { n: 'Сосед из 404', skin: '#9aa0b8', cloth: '#6f6a86', head: 'human', eyes: 'pit', glitch: .4, hp: 3, sp: 1, blink: 1 },
  deepfake: { n: 'Дипфейк', skin: '#e8b48f', cloth: '#3b5bff', head: 'faces', eyes: 'many', glitch: 1, hp: 3, sp: 1.2, blink: 1 },
  babka: { n: 'Нейробабка', skin: '#e3b99c', cloth: '#7a4aa8', head: 'granny', eyes: 'many', arms: 4, hp: 4, sp: .95 },
  taxi: { n: 'Недоеденный', skin: '#c9a29a', cloth: '#20242f', head: 'skull', eyes: 'glow', wires: 1, hp: 3, sp: 1.3, dodge: 1 },
};
const ERAMON = [['upyr', 'vodyanoy', 'stroitel'], ['wolf', 'kikimora', 'steel'], ['maneken', 'solyar', 'emo'], ['maskman', 'courier', 'kvartira'], ['deepfake', 'babka', 'taxi']];

function clawArm(c, M, s, lift, t, k = 0) {
  const sx = s * (M.fat ? 128 : M.thin ? 84 : 106), hx = s * (150 + 26 * Math.sin(t * 3 + s + k) - lift * 60 + k * 34), hy = 130 - lift * 170 + 16 * Math.cos(t * 2.6 + s * 2 + k) + k * 60;
  const ex = s * (196 - lift * 20 + k * 20), ey = 230 - lift * 90 + k * 30;
  const w = M.thin ? 17 : 25; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [lw, col] of [[w * 2 + 10, INK], [w * 2, M.cloth]]) { c.beginPath(); c.moveTo(sx, 140); c.lineTo(ex, ey); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
  for (const [lw, col] of [[w * 1.6 + 10, INK], [w * 1.6, M.skin]]) { c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
  c.save(); c.translate(hx, hy); c.rotate(Math.atan2(hy - ey, hx - ex) + Math.PI / 2);
  const nf = M === MON.babka ? 7 : 4;
  for (let i = 0; i < nf; i++) { const a = (i - (nf - 1) / 2) * (nf > 5 ? .3 : .42); c.save(); c.rotate(a); shape(c, p => { p.moveTo(-8, 4); p.lineTo(-7, -40); p.quadraticCurveTo(0, -48, 7, -40); p.lineTo(8, 4); p.closePath(); }, M.skin, { line: 4, dx: 4, dy: 0 }); shape(c, p => { p.moveTo(-7, -38); p.quadraticCurveTo(-4, -64, 6, -76); p.quadraticCurveTo(10, -56, 7, -38); p.closePath(); }, M.molten ? '#ffe28a' : '#ded6c4', { line: 3.5, dx: 3 }); c.restore(); }
  shape(c, p => p.ellipse(0, 6, 26, 22, 0, 0, 7), M.skin, { line: 5 }); c.restore();
}
function monEyes(c, M, t, y = -14, sp = 30) {
  const g = (x, y, r, col) => { c.save(); c.shadowColor = col; c.shadowBlur = 18; el(c, x, y, r, r * .86, col); c.restore(); };
  if (M.eyes === 'red') for (const s of [-1, 1]) { el(c, s * sp, y, 19, 16, '#1c0a12', 4); g(s * sp, y, 9, '#ff3b30'); el(c, s * sp, y, 3, 8, '#1c0a12'); }
  if (M.eyes === 'yellow') for (const s of [-1, 1]) { shape(c, p => { p.moveTo(s * (sp - 20), y + 8); p.quadraticCurveTo(s * sp, y - 24, s * (sp + 22), y - 12); p.quadraticCurveTo(s * (sp + 6), y + 14, s * (sp - 20), y + 8); }, '#ffd21f', { line: 4, shade: 0 }); el(c, s * sp, y - 2, 3, 9, '#1c0a12'); }
  if (M.eyes === 'bulge') for (const s of [-1, 1]) { shape(c, p => p.arc(s * (sp + 12), y - 18, 24, 0, 7), '#e6e2b8'); el(c, s * (sp + 12) + Math.sin(t * 2) * 5, y - 16, 10, 12, '#1c0a12'); }
  if (M.eyes === 'pit') for (const s of [-1, 1]) { el(c, s * sp, y, 20, 21, '#0d0a12', 4); el(c, s * sp, y, 4, 4, '#cfe8ff'); }
  if (M.eyes === 'glow') for (const s of [-1, 1]) { el(c, s * sp, y, 20, 18, '#0d0a12', 4); g(s * sp, y, 9, M.molten ? '#fff2a8' : '#6df0ff'); }
  if (M.eyes === 'many') for (const [x, yy, r] of [[-32, y, 15], [30, y - 4, 17], [-6, y - 32, 12], [44, y + 26, 9], [-46, y + 24, 8]]) { el(c, x, yy, r, r, '#f7f4ec', 4); el(c, x + Math.sin(t * 3 + x) * r * .35, yy + Math.cos(t * 2 + x) * r * .3, r * .45, r * .45, '#1c0a12'); }
}
function maw(c, w, h, y, teeth = 7, col = '#3a0a16') {
  shape(c, p => { p.moveTo(-w, y - h * .25); p.quadraticCurveTo(0, y - h * .5, w, y - h * .25); p.quadraticCurveTo(w * .9, y + h, 0, y + h); p.quadraticCurveTo(-w * .9, y + h, -w, y - h * .25); p.closePath(); }, col, { shade: 0, rim: 0, inside: c => { el(c, 0, y + h * .85, w * .6, h * .35, '#a8323f'); for (let i = 0; i < teeth; i++) { const x = -w + (i + .5) * w * 2 / teeth, k = w / teeth * .95; c.fillStyle = '#efe7cf'; c.beginPath(); c.moveTo(x - k, y - h * .5); c.lineTo(x + k, y - h * .5); c.lineTo(x, y - h * .06 + (i % 2) * h * .1); c.fill(); c.beginPath(); c.moveTo(x - k, y + h + 4); c.lineTo(x + k, y + h + 4); c.lineTo(x, y + h * .52 - (i % 2) * h * .08); c.fill(); } } });
}
// Монстр по центру головы (0,0); o.att 0..1, o.t время, o.hit вспышка
function drawMonster(c, kind, o = {}) {
  const M = MON[kind], t = o.t || 0, a = o.att || 0, jaw = 26 + 16 * Math.sin(t * 5) * .4 + a * 34;
  const body = () => {
    if (M.arms) for (const s of [-1, 1]) clawArm(c, M, s, a * .7, t + 1, 1);
    shape(c, torsoPath(M.fat ? 176 : M.thin ? 104 : 142, 40), M.cloth, { inside: c => {
      if (M.pat === 'telnik') for (let y = 96; y < 380; y += 26) { c.beginPath(); c.moveTo(-220, y - 6); c.quadraticCurveTo(0, y + 26, 220, y - 6); c.strokeStyle = '#d8d6cc'; c.lineWidth = 12; c.stroke(); }
      if (M.pat === 'emo') for (let y = 96; y < 380; y += 34) { c.beginPath(); c.moveTo(-220, y - 6); c.quadraticCurveTo(0, y + 26, 220, y - 6); c.strokeStyle = '#d9548f'; c.lineWidth = 12; c.stroke(); }
      if (M.molten) for (let i = 0; i < 9; i++) cur(c, [-150 + i * 38, 110 + (i % 3) * 50, -130 + i * 38, 180, -150 + i * 40, 260], 7, i % 2 ? '#ff8b2e' : '#ffd24a');
      for (let i = 0; i < 5; i++) { const x = -110 + i * 55; c.fillStyle = M.skin; c.beginPath(); c.moveTo(x - 15, 356); c.lineTo(x, 270 + (i * 37 % 40)); c.lineTo(x + 15, 356); c.fill(); }
    } });
    if (M.pat === 'cop') for (const s of [-1, 1]) { c.save(); c.translate(s * 104, 112); c.rotate(s * .3); bx(c, -28, -10, 56, 20, '#a02a35', 4, 5); c.restore(); }
    if (M.wires) for (let i = 0; i < 4; i++) cur(c, [-60 + i * 40, 160, -90 + i * 60, 230, -50 + i * 34, 300], 6, ['#c9343f', '#3b5bff', '#e3b23c', '#4b9a5a'][i]);
    for (const s of [-1, 1]) clawArm(c, M, s, a, t);
  };
  const hair = (col, len = 120) => { for (let i = 0; i < 13; i++) { const x = -72 + i * 12; cur(c, [x * .8, -84 + Math.abs(x) * .3, x * 1.4, -30, x * 1.35 + Math.sin(t * 2 + i) * 9, len - Math.abs(i - 6) * 7], 13, INK); } for (let i = 0; i < 13; i++) { const x = -72 + i * 12; cur(c, [x * .8, -84 + Math.abs(x) * .3, x * 1.4, -30, x * 1.35 + Math.sin(t * 2 + i) * 9, len - Math.abs(i - 6) * 7], 8, col); } };
  const head = () => {
    c.save(); c.rotate(Math.sin(t * 2.3) * .09);
    const h = M.head;
    if (M.hair && h !== 'granny') hair(M.hair, M.thin ? 150 : 96);
    if (h === 'human') { shape(c, headPath(66, 84, 48), M.skin); monEyes(c, M, t); el(c, -6, 14, 4, 7, '#1c0a12'); el(c, 7, 14, 4, 7, '#1c0a12'); maw(c, 38, jaw, 40, 6); if (M.hair) for (let i = 0; i < 6; i++) cur(c, [-54 + i * 20, -74, -40 + i * 15, -64, -50 + i * 20 + (M === MON.emo ? 26 : 0), -38 + (M === MON.emo ? 30 : 0)], 12, M.hair); }
    if (h === 'skull') { shape(c, p => { p.arc(0, -18, 72, Math.PI * .84, Math.PI * 2.16); p.lineTo(44, 52); p.lineTo(-44, 52); p.closePath(); }, M.skin); monEyes(c, M, t, -14, 30); shape(c, p => { p.moveTo(0, 4); p.lineTo(-10, 24); p.lineTo(10, 24); p.closePath(); }, '#1c0a12', { line: 2 }); maw(c, 40, jaw + 4, 50, 8, M.molten ? '#ffd24a' : '#1c0a12'); }
    if (h === 'fish') { for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * 62, -20); p.lineTo(s * 116, -54); p.lineTo(s * 104, -8); p.lineTo(s * 122, 26); p.lineTo(s * 62, 34); p.closePath(); }, '#5e8a5a'); shape(c, headPath(80, 82, 70), M.skin); monEyes(c, M, t); maw(c, 58, jaw + 6, 30, 9); }
    if (h === 'wolf') { for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * 24, -66); p.lineTo(s * 66, -128); p.lineTo(s * 74, -40); p.closePath(); }, M.skin); shape(c, p => { p.moveTo(0, -84); p.bezierCurveTo(60, -84, 86, -30, 78, 10); p.lineTo(92, 36); p.lineTo(66, 32); p.quadraticCurveTo(50, 84, 0, 88); p.quadraticCurveTo(-50, 84, -66, 32); p.lineTo(-92, 36); p.lineTo(-78, 10); p.bezierCurveTo(-86, -30, -60, -84, 0, -84); }, M.skin); monEyes(c, M, t); maw(c, 46, jaw + 12, 40, 7); shape(c, p => p.ellipse(0, 14, 44, 25, 0, 0, 7), '#8a7568'); el(c, 0, 3, 16, 11, INK); }
    if (h === 'mann') { shape(c, p => p.ellipse(0, -8, 62, 82, 0, 0, 7), M.skin); ln(c, [-20, -88, -10, -50, -26, -30, -8, -4], 4); ln(c, [-26, -30, -50, -20], 3); for (const s of [-1, 1]) cur(c, [s * 14, -12, s * 28, -6, s * 42, -14], 4, 'rgba(40,20,40,.5)'); maw(c, 30, jaw + 16, 34, 9); }
    if (h === 'mask') { shape(c, headPath(74, 82, 62), M.skin); monEyes(c, M, t); maw(c, 24, 16, 36, 5); shape(c, p => p.roundRect(-58, 34, 116, 30, 10), '#cfe4ea', { line: 4 }); ln(c, [-58, 40, -76, 6], 4); ln(c, [58, 40, 76, 6], 4); c.save(); c.translate(0, 170); maw(c, 72, jaw + 18, 0, 11); c.restore(); }
    if (h === 'hood') { HAT.hood(c, { hk: M.cloth }, [66, 82, 48]); el(c, 0, -2, 54, 66, '#0d0a12', 4); monEyes(c, M, t, -10, 24); maw(c, 32, jaw, 32, 8, '#0d0a12'); }
    if (h === 'faces') { for (let i = 2; i >= 0; i--) { c.save(); c.translate((i - 1) * 40 + Math.sin(t * 9 + i) * 7, i * -9); shape(c, headPath(60, 78, 42), ['#e8b48f', '#cf9268', '#f0c6a6'][i]); cur(c, [-40, -34, -26, -42, -12, -34], 6); cur(c, [12, -34, 26, -42, 40, -34], 6); el(c, -26, -14, 11, 9, '#f7f4ec', 3); el(c, 26, -14, 11, 9, '#f7f4ec', 3); el(c, -24, -14, 4, 4, INK); el(c, 28, -14, 4, 4, INK); cur(c, [-22, 44, 0, 62, 22, 44], 5); c.restore(); } maw(c, 44, jaw + 6, 36, 9); }
    if (h === 'granny') { HAT.platok(c, { hk: '#c9343f' }, [66, 78, 48]); shape(c, headPath(60, 74, 46), M.skin); monEyes(c, M, t); maw(c, 38, jaw, 40, 12); }
    if (M.hat && HAT[M.hat]) HAT[M.hat](c, { hk: null }, [66, 80, 48]);
    if (M.crack) for (const q of [[-50, -30, -30, 0, -44, 20], [40, -50, 30, -20, 48, 10]]) ln(c, q, 4, '#3a1208');
    if (M.weed) for (let i = 0; i < 5; i++) cur(c, [-50 + i * 24, -70, -64 + i * 28, -30, -48 + i * 26 + Math.sin(t * 2 + i) * 6, 10 + i * 9], 8, i % 2 ? '#3f6b3a' : '#5b8a45');
    c.restore();
  };
  c.save(); body(); head(); c.restore();
}

// Дробовик от первого лица: ствол вверх, (0,0) у дула
const GUNS = [
  { n: 'Батин обрез', mag: 2, rel: 1.25, rad: 1, dmg: 1, d: 'Два ствола и синяя изолента. Стреляет, если уговорить.' },
  { n: 'Двустволка «Тёща»', mag: 2, rel: .95, rad: 1.08, dmg: 1.4, d: 'Громкая, старая, осечек не прощает.' },
  { n: 'Помпа «Кредит»', mag: 5, rel: 1.5, rad: 1.05, dmg: 1.2, d: 'Пять патронов. Взята под двадцать процентов.' },
  { n: 'Дробовик «Удалёнка»', mag: 7, rel: 1.5, rad: 1.1, dmg: 1.2, d: 'Соблюдай дистанцию полтора метра. Он поможет.' },
  { n: 'Смарт-дробовик 2.0', mag: 8, rel: 1.3, rad: 1.35, dmg: 1.3, d: 'Сам доводит прицел. Перед выстрелом просит принять куки.' },
];
function drawGun(c, era, o = {}) {
  const wood = ['#8a5630', '#7a4424', '#2b2a30', '#4c5a48', '#e9edf5'][era], met = ['#6d6a72', '#4f4c56', '#3a3840', '#2b2e33', '#c9d0dd'][era];
  if (o.flash) { c.save(); c.globalAlpha = o.flash; for (let i = 0; i < 9; i++) { c.save(); c.rotate(i / 9 * 6.283 + o.flash * 2); c.fillStyle = i % 2 ? '#fff3b0' : '#ff9d2e'; c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -120 - (i * 53 % 60)); c.lineTo(18, 0); c.fill(); c.restore(); } el(c, 0, 0, 46, 46, '#fffbe0'); c.restore(); }
  if (era < 2) {
    for (const s of [-1, 1]) shape(c, p => { p.moveTo(s * 2, 0); p.lineTo(s * 25, 0); p.lineTo(s * 40, 230); p.lineTo(s * 2, 230); p.closePath(); }, met, { dx: 6 });
    for (const s of [-1, 1]) { el(c, s * 13.5, 1, 11.5, 7, '#0d0a12', 4); }
    ln(c, [0, 4, 0, 230], 5);
    shape(c, p => { p.moveTo(-42, 108); p.lineTo(42, 108); p.lineTo(56, 250); p.lineTo(-56, 250); p.closePath(); }, wood); for (let i = 0; i < 4; i++) cur(c, [-30 + i * 20, 120, -34 + i * 24, 180, -30 + i * 20, 246], 3, 'rgba(30,10,10,.4)');
    if (era === 0) { bx(c, -44, 126, 88, 26, '#2f5fae', 4); bx(c, -46, 156, 92, 12, '#2f5fae', 4); }
    else { bx(c, -40, 90, 80, 14, '#c9a24a', 4, 3); }
  } else {
    shape(c, p => { p.moveTo(-15, 0); p.lineTo(15, 0); p.lineTo(24, 240); p.lineTo(-24, 240); p.closePath(); }, met, { dx: 7 }); el(c, 0, 1, 14, 8, '#0d0a12', 4);
    shape(c, p => { p.moveTo(-16, 22); p.lineTo(-30, 22); p.lineTo(-38, 240); p.lineTo(-22, 240); p.closePath(); }, met, { dx: 4 });
    const pump = (o.pump || 0) * 34; shape(c, p => p.roundRect(-42, 96 + pump, 84, 84, 12), wood); for (let i = 0; i < 4; i++) ln(c, [-32, 112 + i * 18 + pump, 32, 112 + i * 18 + pump], 4, 'rgba(0,0,0,.35)');
    if (era === 3) { bx(c, -20, 40, 40, 16, '#ffd23f', 3, 3); }
    if (era === 4) { shape(c, p => p.roundRect(-34, 40, 68, 44, 10), '#1b2030'); bx(c, -26, 47, 52, 30, '#7ce7ff', 0, 5); txt(c, String(o.ammo ?? 8), 0, 63, 24, '#1b2030', 'unbounded'); }
    shape(c, p => { p.moveTo(-50, 196); p.lineTo(50, 196); p.lineTo(60, 260); p.lineTo(-60, 260); p.closePath(); }, wood);
  }
}

// ---- Товары: иконки 100x100
const bottle = (c, col, lab, cap, h = 1) => { shape(c, p => { p.moveTo(41, 8); p.lineTo(59, 8); p.lineTo(59, 30); p.quadraticCurveTo(72, 38, 72, 52); p.lineTo(72, 94); p.lineTo(28, 94); p.lineTo(28, 52); p.quadraticCurveTo(28, 38, 41, 30); p.closePath(); }, col, { line: 4, dx: 8 }); bx(c, 28, 54, 44, 26, lab, 3); bx(c, 39, 4, 22, 11, cap, 3, 2); };
const can = (c, col, s, k = '#fff') => { shape(c, p => p.roundRect(28, 12, 44, 80, 9), col, { line: 4, dx: 8 }); el(c, 50, 14, 20, 5, '#c9ced6', 3); txt(c, s, 50, 55, 17, k, 'russo', 'center', -1.2); };
const packet = (c, col, s, k = '#fff', sz = 16) => { shape(c, p => { p.moveTo(20, 14); for (let i = 0; i <= 6; i++) p.lineTo(20 + i * 10, i % 2 ? 9 : 14); p.lineTo(82, 88); for (let i = 6; i >= 0; i--) p.lineTo(20 + i * 10, i % 2 ? 95 : 90); p.closePath(); }, col, { line: 4 }); txt(c, s, 50, 50, sz, k, 'russo', 'center', -.12); };
const boxy = (c, x, y, w, h, col, s, k = '#fff', sz = 15) => { shape(c, p => p.roundRect(x, y, w, h, 5), col, { line: 4, dx: 8, dy: 6 }); if (s) txt(c, s, x + w / 2, y + h / 2, sz, k); };
const ICON = {
  vodka: c => { bottle(c, '#cfe3ea', '#f4f1e8', '#b3203a'); txt(c, '40°', 50, 68, 16, '#b3203a'); }, beer: c => { bottle(c, '#7a4a1e', '#f0c24a', '#e3b23c'); txt(c, 'ДНО', 50, 68, 14, '#5a2a12'); },
  cigs: c => { for (let i = 0; i < 3; i++) { bx(c, 34 + i * 12, 6 + i % 2 * 5, 9, 26, '#f4f0e6', 3); bx(c, 34 + i * 12, 6 + i % 2 * 5, 9, 8, '#d98a3a', 3); } boxy(c, 24, 26, 52, 66, '#c9343f'); bx(c, 24, 26, 52, 16, '#f4f0e6', 4); el(c, 50, 66, 13, 13, '#f0c24a', 3); },
  gum: c => { boxy(c, 14, 34, 72, 34, '#e8649a', 'ТУРБА', '#fff', 17); bx(c, 14, 34, 9, 34, '#ffd23f', 3); bx(c, 77, 34, 9, 34, '#ffd23f', 3); }, choco: c => { boxy(c, 10, 34, 80, 34, '#5a3422', 'ХРУСТ', '#ffd23f', 18); ln(c, [10, 40, 4, 34, 10, 52, 4, 62, 10, 64], 3); ln(c, [90, 40, 96, 34, 90, 52, 96, 62, 90, 64], 3); },
  matches: c => { bx(c, 18, 40, 64, 40, '#d9c39a', 4, 3); boxy(c, 26, 32, 60, 40, '#2f5fae', '', '#fff'); el(c, 56, 52, 14, 14, '#ffd23f', 3); ln(c, [18, 88, 60, 90], 5, '#e8cf9a'); el(c, 62, 90, 5, 4, '#b3203a', 2); },
  soda: c => { bottle(c, '#ff8b2e', '#2f9e5a', '#2f9e5a'); txt(c, 'ЮПИ', 50, 68, 14, '#fff'); }, tape: c => { boxy(c, 10, 24, 80, 54, '#33303c'); bx(c, 18, 32, 64, 20, '#f4e6c8', 3, 3); txt(c, 'ШАНСОН', 50, 43, 13, '#b3203a'); for (const x of [34, 66]) { el(c, x, 64, 8, 8, '#f4f0e6', 3); el(c, x, 64, 3, 3, INK); } },
  milk: c => { shape(c, p => { p.moveTo(28, 34); p.lineTo(50, 10); p.lineTo(72, 34); p.lineTo(72, 92); p.lineTo(28, 92); p.closePath(); }, '#f4f6f8', { line: 4 }); bx(c, 28, 46, 44, 26, '#3f8fd0', 3); txt(c, 'МУ', 50, 60, 18, '#fff'); }, sausage: c => { c.save(); c.translate(50, 52); c.rotate(-.5); shape(c, p => p.roundRect(-42, -17, 84, 34, 17), '#c0555a', { line: 4 }); for (let i = -2; i < 3; i++) el(c, i * 14, (i % 2) * 6, 3, 3, '#f0c6b8'); ln(c, [-42, 0, -50, -4], 5); ln(c, [42, 0, 50, 4], 5); c.restore(); },
  chips: c => packet(c, '#ffd23f', 'ХРУМ', '#b3203a', 19), card: c => { boxy(c, 12, 28, 76, 46, '#3f8fd0', '', '#fff'); txt(c, '100', 34, 44, 18, '#fff'); bx(c, 20, 58, 60, 8, '#dfe7ee', 2); el(c, 72, 42, 7, 7, '#ffd23f', 2); }, disc: c => { el(c, 50, 50, 40, 40, '#d5dbe6', 4); c.save(); c.globalAlpha = .55; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(50, 50); c.arc(50, 50, 37, i * 1.05, i * 1.05 + .4); c.fillStyle = ['#ff8bb0', '#8be0ff', '#ffe28b'][i % 3]; c.fill(); } c.restore(); el(c, 50, 50, 13, 13, '#f4f6f8', 3); el(c, 50, 50, 5, 5, INK); },
  battery: c => { for (const x of [26, 54]) { shape(c, p => p.roundRect(x, 20, 22, 70, 4), '#2b2730', { line: 4, dx: 5 }); bx(c, x, 20, 22, 26, '#d98a3a', 4); bx(c, x + 7, 12, 8, 8, '#c9ced6', 3); } }, noodle: c => packet(c, '#e2503a', 'ЛАПША', '#ffe9a8', 17), magazine: c => { boxy(c, 20, 10, 60, 80, '#e0457b'); txt(c, 'ТАЧКИ', 50, 24, 15, '#fff'); shape(c, p => { p.moveTo(26, 66); p.lineTo(32, 52); p.lineTo(62, 50); p.lineTo(74, 64); p.lineTo(74, 72); p.lineTo(26, 72); p.closePath(); }, '#ffd23f', { line: 3 }); el(c, 37, 73, 6, 6, INK); el(c, 64, 73, 6, 6, INK); },
  energy: c => can(c, '#1d1a22', 'ТОК+', '#7CFF6B'), coffee: c => { shape(c, p => { p.moveTo(26, 26); p.lineTo(74, 26); p.lineTo(66, 92); p.lineTo(34, 92); p.closePath(); }, '#f1ece2', { line: 4 }); shape(c, p => { p.moveTo(29, 46); p.lineTo(71, 46); p.lineTo(68, 72); p.lineTo(32, 72); p.closePath(); }, '#7a4a2a', { line: 3 }); bx(c, 22, 16, 56, 12, '#4b3226', 4, 4); }, phonecase: c => { shape(c, p => p.roundRect(28, 8, 44, 84, 10), '#e0457b', { line: 4 }); el(c, 42, 22, 6, 6, INK); const r = rngFrom(4); for (let i = 0; i < 18; i++) el(c, 34 + r() * 32, 36 + r() * 48, 2.6, 2.6, '#fff'); },
  usb: c => { boxy(c, 30, 34, 40, 56, '#2f9e5a', '8 ГБ', '#fff', 13); bx(c, 36, 10, 28, 24, '#c9ced6', 4); bx(c, 42, 16, 6, 8, INK); bx(c, 52, 16, 6, 8, INK); }, seeds: c => { packet(c, '#26324a', '', '#fff'); el(c, 50, 48, 18, 18, '#ffd23f', 3); el(c, 50, 48, 9, 9, '#4b3226', 2); txt(c, 'СЕМКИ', 50, 78, 14, '#ffd23f'); },
  mask: c => { shape(c, p => { p.moveTo(22, 34); p.quadraticCurveTo(50, 24, 78, 34); p.lineTo(74, 68); p.quadraticCurveTo(50, 80, 26, 68); p.closePath(); }, '#8fd0e0', { line: 4 }); cur(c, [22, 38, 2, 48, 26, 64], 4); cur(c, [78, 38, 98, 48, 74, 64], 4); for (const y of [44, 54, 64]) cur(c, [28, y, 50, y - 5, 72, y], 2.5, 'rgba(20,50,80,.5)'); }, sanitizer: c => { bottle(c, '#bfeedd', '#fff', '#fff'); txt(c, '+', 50, 68, 30, '#12a877'); }, paper: c => { shape(c, p => p.roundRect(22, 22, 56, 60, 8), '#f4f2ee', { line: 4 }); el(c, 50, 24, 28, 11, '#fff', 4); el(c, 50, 24, 10, 4.5, '#a9743f', 3); bx(c, 60, 50, 22, 42, '#f4f2ee', 4); }, buck: c => packet(c, '#a5673a', 'ГРЕЧА', '#fff', 17),
  vape: c => { shape(c, p => p.roundRect(36, 30, 28, 62, 9), '#12c2a8', { line: 4 }); bx(c, 43, 10, 14, 20, '#1d1a22', 4, 4); el(c, 50, 74, 5, 5, '#fff', 2); for (const [x, y, r] of [[22, 20, 9], [12, 34, 6], [78, 14, 8]]) el(c, x, y, r, r, 'rgba(255,255,255,.8)', 2.5); }, charger: c => { shape(c, p => p.roundRect(12, 28, 38, 40, 8), '#f4f2ee', { line: 4 }); bx(c, 20, 14, 6, 14, '#c9ced6', 3); bx(c, 36, 14, 6, 14, '#c9ced6', 3); cur(c, [50, 52, 90, 48, 72, 76], 5); bx(c, 60, 74, 22, 14, '#f4f2ee', 4, 3); }, shaurma: c => { c.save(); c.translate(50, 52); c.rotate(.5); shape(c, p => p.roundRect(-20, -44, 40, 88, 16), '#ecd3a0', { line: 4 }); bx(c, -21, 4, 42, 42, '#dfe5ea', 4, 6); for (const [x, y, k] of [[-9, -34, '#4b9a5a'], [5, -38, '#d4343f'], [10, -28, '#a5673a'], [-2, -28, '#4b9a5a']]) el(c, x, y, 6, 5, k, 2); c.restore(); },
  matcha: c => { shape(c, p => { p.moveTo(28, 24); p.lineTo(72, 24); p.lineTo(66, 92); p.lineTo(34, 92); p.closePath(); }, '#a8cf72', { line: 4 }); bx(c, 24, 16, 52, 11, 'rgba(255,255,255,.8)', 4, 5); ln(c, [54, 16, 62, 0], 6); el(c, 50, 60, 10, 10, '#f4f6f0', 3); }, bar: c => boxy(c, 8, 34, 84, 32, '#3b5bff', 'БЕЛОК', '#fff', 18), plush: c => { c.save(); c.translate(50, 62); c.scale(.72, .72); PROP.plush(c, {}); c.restore(); }, oil: c => { shape(c, p => { p.moveTo(24, 30); p.lineTo(60, 30); p.lineTo(60, 14); p.lineTo(74, 14); p.lineTo(78, 40); p.lineTo(78, 92); p.lineTo(24, 92); p.closePath(); }, '#ff6a3a', { line: 4 }); txt(c, 'МАСЛО', 51, 64, 14, '#fff'); }, sub: c => { boxy(c, 12, 26, 76, 50, '#7a4aff', ''); txt(c, '∞', 50, 46, 34, '#fff', 'golos'); txt(c, 'ПОДПИСКА', 50, 67, 11, '#fff'); }, power: c => { shape(c, p => p.roundRect(28, 12, 44, 78, 10), '#20242f', { line: 4 }); shape(c, p => { p.moveTo(54, 24); p.lineTo(38, 54); p.lineTo(49, 54); p.lineTo(45, 78); p.lineTo(63, 46); p.lineTo(51, 46); p.closePath(); }, '#7CFFB2', { line: 3 }); }, bread: c => { shape(c, p => { p.moveTo(14, 78); p.lineTo(14, 44); p.quadraticCurveTo(14, 22, 50, 22); p.quadraticCurveTo(86, 22, 86, 44); p.lineTo(86, 78); p.closePath(); }, '#8a4e25', { line: 4 }); for (const x of [34, 50, 66]) cur(c, [x - 5, 32, x + 3, 42, x + 5, 54], 4, 'rgba(255,220,170,.65)'); },
};
const GOODS = {
  vodka: ['Водка «Слеза бухгалтера»', 8, 1], beer: ['Пиво «Дно»', 4, 1], cigs: ['Сигареты «Не папины»', 4, 1], gum: ['Жвачка «Турба»', 1], choco: ['Шоколад «Хруст»', 3], matches: ['Спички', 1], soda: ['Газировка «Юпи»', 2], tape: ['Кассета «Шансон»', 6], milk: ['Молоко', 2], sausage: ['Колбаса из чего есть', 5],
  chips: ['Чипсы «Хрум»', 3], card: ['Карта оплаты', 7], disc: ['Диск «99 игр в 1»', 8], battery: ['Батарейки', 3], noodle: ['Лапша', 2], magazine: ['Журнал «Тачки»', 4],
  energy: ['Энергетик «Ток+»', 4], coffee: ['Кофе с собой', 4], phonecase: ['Чехол со стразами', 6], usb: ['Флешка 8 ГБ', 8], seeds: ['Семечки', 1],
  mask: ['Маска', 3], sanitizer: ['Антисептик', 5], paper: ['Туалетная бумага', 6], buck: ['Гречка', 7], vape: ['Вейп', 8, 1], charger: ['Зарядка', 6], shaurma: ['Шаурма', 6],
  matcha: ['Матча на овсяном', 6], bar: ['Протеиновый батончик', 4], plush: ['Плюшевый Картоха', 9], oil: ['Масло для робота', 6], sub: ['Подписка на всё', 8], power: ['Пауэрбанк', 7], bread: ['Хлеб', 1],
};
const ERAGOODS = [
  ['vodka', 'beer', 'cigs', 'matches', 'gum', 'choco', 'soda', 'milk', 'sausage', 'tape'],
  ['vodka', 'beer', 'cigs', 'chips', 'noodle', 'soda', 'card', 'battery', 'disc', 'magazine'],
  ['beer', 'cigs', 'energy', 'coffee', 'seeds', 'chips', 'phonecase', 'usb', 'soda', 'noodle'],
  ['mask', 'sanitizer', 'paper', 'buck', 'coffee', 'energy', 'vape', 'charger', 'shaurma', 'vodka'],
  ['matcha', 'bar', 'vape', 'plush', 'oil', 'sub', 'power', 'energy', 'vodka', 'bread'],
];
