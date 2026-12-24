// Звук: записи из sounds/ и немного синтеза (голоса, ветер, музыка)
const SND = (() => {
  const files = 'shot1 shot2 gopen gload gclose gpump growl1 growl2 growl3 growl4 growl5 growl6 growl7 growl8 mdie1 mdie2 mdie3 mdie4 mdie5 mdie6 mpain1 mpain2 mpain3 bite hurt pdie punch splat oof bell doorbell register coins coin notes tap page paper glass plastic shutter lock lamp ratchet radio static glitch denied ring1 ring2 thunder slam drum rumble impact deep praise good bad err click latch whoosh riser clock slide splash'.split(' ');
  let ac, master, sfx, mus, amb, noiseBuf; const buf = {}; let muted = false, ambStop = null, musTimer = null, song = null, fightOn = false, step = 0, next = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = muted ? 0 : 1;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; master.connect(lim); lim.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = .85; mus = ac.createGain(); mus.gain.value = .3; amb = ac.createGain(); amb.gain.value = .5; [sfx, mus, amb].forEach(g => g.connect(master));
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    files.forEach(f => fetch(`sounds/${f}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).then(b => buf[f] = b).catch(() => { }));
  }
  function play(n, v = 1, rate = 1, when = 0) { if (!ac || !buf[n]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfx); s.start(ac.currentTime + when); }
  const any = (p, k, v = 1, r = 1) => play(p + (1 + Math.random() * k | 0), v, r * (.92 + Math.random() * .16));
  function tone(f, t, d, type, v, out, det = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); }
  // бормотание вместо озвучки: у каждого клиента своя высота
  function blip(pitch, mon) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = mon ? 'sawtooth' : 'triangle'; const p = pitch * (.88 + Math.random() * .26); o.frequency.setValueAtTime(p * 1.12, t); o.frequency.exponentialRampToValueAtTime(p * .86, t + .07); f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 1100; f.Q.value = 2.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .085); o.connect(f); f.connect(g); g.connect(sfx); o.start(t); o.stop(t + .1); }
  function hiss() { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(2600, t); f.frequency.linearRampToValueAtTime(5200, t + .35); f.frequency.linearRampToValueAtTime(3000, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .09); g.gain.setValueAtTime(.5, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + .95); s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t + 1); }
  const AMB = { wind: [420, .6, .32, .12], train: [150, .9, .3, .9], club: [90, 1, .3, 2.1], road: [230, .7, .3, .25], factory: [120, 1.4, .34, .5], hum: [120, 6, .3, .05], sea: [520, .5, .42, .17], mall: [180, 3, .2, .06], hospital: [260, 5, .16, .08], city: [300, .7, .24, .2] };
  function ambience(k) {
    if (!ac) return; if (ambStop) ambStop(); const a = AMB[k] || AMB.wind, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = a[0]; f.Q.value = a[1]; g.gain.value = a[2]; l.frequency.value = a[3]; lg.gain.value = a[2] * .55; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(amb); s.start(); l.start(); const ex = [];
    if (k === 'hum' || k === 'mall' || k === 'hospital') { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 100; og.gain.value = .02; o.connect(og); og.connect(amb); o.start(); ex.push(o); }
    ambStop = () => { try { s.stop(); l.stop(); ex.forEach(o => o.stop()); } catch (e) { } ambStop = null; };
  }
  // музыка: короткий луп на эпоху; в бою подключаются бочка и бас
  const N = (s, b) => b * Math.pow(2, s / 12);
  const SONGS = [
    { bpm: 82, base: 110, bass: [0, 0, 5, 7], mel: [12, null, 15, null, 19, null, 17, 15, 14, null, 12, null, null, null, 7, null], w: 'triangle', lead: 'square', v: .1, det: 9 },
    { bpm: 126, base: 98, bass: [0, 8, 3, 10], mel: [12, null, 12, 15, null, 12, 19, null, 17, null, 15, 12, null, 10, null, null], w: 'sawtooth', lead: 'sawtooth', v: .055, det: 5, beat: 1 },
    { bpm: 92, base: 103.8, bass: [0, 5, 9, 7], mel: [16, null, null, 14, 12, null, null, null, 19, null, 16, null, 14, null, null, null], w: 'sine', lead: 'triangle', v: .13, det: 3 },
    { bpm: 70, base: 116.5, bass: [0, 0, 8, 7], mel: [12, null, null, null, 19, null, null, null, 15, null, null, 14, null, null, null, null], w: 'sine', lead: 'sine', v: .17, det: 2 },
    { bpm: 104, base: 87.3, bass: [0, 3, 8, 5], mel: [12, 19, 24, 19, 15, 22, 27, 22, 12, 19, 24, 31, 26, 22, 19, 15], w: 'square', lead: 'triangle', v: .09, det: 7, beat: 1 },
  ];
  function tick() {
    if (!ac || !song) return; const sp = 60 / (song.bpm * (fightOn ? 1.28 : 1)) / 4;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const i = step % 16, bar = (step / 16 | 0) % 4, t = next, b = song.bass[bar];
      if (i % 8 === 0 || (fightOn && i % 2 === 0)) tone(N(b, song.base * (fightOn ? .5 : 1)), t, sp * (fightOn ? 1.8 : 7), fightOn ? 'sawtooth' : song.w, fightOn ? .24 : .2, mus);
      const m = song.mel[i]; if (m !== null && !(fightOn && i % 4)) { const u = m + (bar === 2 ? 3 : bar === 3 ? -2 : 0); tone(N(u, song.base * 2), t, sp * 3.4, song.lead, song.v * (.7 + Math.random() * .5), mus, song.det); tone(N(u, song.base * 2), t + .012, sp * 3, song.lead, song.v * .5, mus, -song.det); }
      if ((song.beat && i % 4 === 0) || (fightOn && (i % 4 === 0 || i === 10))) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(fightOn ? .75 : .28, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(mus); o.start(t); o.stop(t + .18); }
      if (fightOn && i % 2 === 1) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f); f.connect(g); g.connect(mus); s.start(t, Math.random()); s.stop(t + .06); }
      step++; next += sp;
    }
  }
  function music(era) { song = era === null ? null : SONGS[era]; step = 0; next = 0; clearInterval(musTimer); if (song) musTimer = setInterval(tick, 90); }
  return { init, play, any, blip, hiss, ambience, music, stopAmb: () => ambStop && ambStop(), fight: b => { fightOn = b; }, mute(b) { muted = b; if (master) master.gain.value = b ? 0 : 1; }, get muted() { return muted; }, pause: () => ac && ac.suspend(), resume: () => ac && !document.hidden && ac.resume() };
})();
