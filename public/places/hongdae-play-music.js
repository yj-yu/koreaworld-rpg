// Sound of hongdae-play: three tunes written for this place, a plucked string, a sung vowel, drums, clapping, coins and a dance beat.
// Everything is computed, no recording. One AudioContext for the whole game (globalThis.__koopAC).
const { PI, sin, exp, random, max, min } = Math;
const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = s => { const m = /^([a-g])(#?)(\d)$/.exec(s); return 12 + N[m[1]] + (m[2] ? 1 : 0) + 12 * m[3]; };
export const hz = m => 440 * 2 ** ((m - 69) / 12);
// a bar: 'note:eighths ...', '-' is a rest. chords: root and the notes of the chord above it
const CH = { G: [43, 55, 59, 62, 67], D: [38, 57, 62, 66, 69], Em: [40, 55, 59, 64, 67], C: [36, 55, 60, 64, 67], Am: [45, 57, 60, 64, 69], F: [41, 57, 60, 65, 69] };
const parse = (bars, chords, up = 0) => { const notes = []; bars.forEach((b, i) => { let t = i * 4; for (const q of b.split(' ')) { const [n, l] = q.split(':'); if (n !== '-') notes.push({ b: t, m: midi(n) + up, l: l / 2 }); t += l / 2; } }); return { notes, chords, beats: bars.length * 4 }; };
const V1 = ['b4:2 d5:2 d5:3 b4:1', 'a4:3 b4:1 a4:2 -:2', 'g4:2 b4:2 e5:3 d5:1', 'd5:2 c5:2 b4:2 -:2', 'b4:2 d5:2 g5:3 f#5:1', 'f#5:2 e5:1 d5:3 -:2', 'e5:2 d5:1 c5:1 b4:2 c5:2', 'a4:6 -:2'],
  R1 = ['g5:3 g5:1 f#5:2 d5:2', 'e5:1 f#5:1 d5:4 -:2', 'e5:3 e5:1 d5:2 b4:2', 'c5:1 d5:1 e5:4 -:2', 'g5:2 a5:2 b5:3 a5:1', 'g5:2 f#5:2 d5:3 -:1', 'e5:2 g5:2 f#5:2 e5:2', 'f#5:2 d5:4 -:2'],
  V2 = ['g4:1 c5:1 c5:1 d5:2 e5:1 -:2', 'd5:1 d5:1 b4:1 g4:2 -:3', 'a4:1 c5:1 c5:1 d5:2 e5:1 g5:1 -:1', 'f5:1 e5:1 c5:2 d5:2 -:2', 'e5:1 e5:1 g5:2 e5:1 d5:1 c5:1 -:1', 'd5:2 b4:2 d5:2 -:2', 'c5:1 d5:1 e5:2 a5:1 g5:1 e5:1 -:1', 'f5:2 e5:1 d5:1 c5:2 -:2'],
  R2 = ['g5:2 g5:1 e5:2 g5:1 a5:1 -:1', 'g5:2 d5:1 d5:2 e5:1 d5:1 -:1', 'c5:1 e5:1 a5:2 g5:1 e5:1 g5:1 -:1', 'f5:2 e5:1 f5:2 a5:2 -:1', 'c6:2 b5:1 g5:2 e5:1 g5:1 -:1', 'a5:1 g5:1 d5:2 g5:2 -:2', 'a5:1 a5:1 g5:1 f5:2 e5:1 d5:1 -:1', 'e5:1 f5:1 g5:4 -:2'],
  V3 = ['a4:1 a4:1 c5:1 e5:1 d5:2 c5:1 d5:1', 'c5:1 a4:1 a4:2 -:1 a4:1 c5:1 d5:1', 'e5:1 e5:1 g5:1 e5:1 d5:2 c5:1 d5:1', 'b4:2 d5:2 -:2 d5:1 e5:1', 'a5:1 g5:1 e5:1 d5:1 e5:2 c5:1 d5:1', 'f5:1 e5:1 c5:1 a4:1 c5:2 -:2', 'g5:1 g5:1 e5:1 c5:1 d5:1 e5:1 g5:2', 'a5:1 g5:1 e5:1 d5:3 -:2'],
  R3 = ['a5:2 a5:1 g5:1 a5:1 c6:2 a5:1', 'b5:1 a5:1 g5:2 d5:1 g5:1 b5:2', 'c6:1 b5:1 a5:1 e5:1 a5:2 g5:1 e5:1', 'g5:3 e5:1 c5:2 d5:1 e5:1', 'f5:1 g5:1 a5:1 c6:1 a5:2 f5:1 a5:1', 'g5:1 a5:1 b5:2 d6:2 b5:1 g5:1', 'a5:1 b5:1 c6:1 b5:1 a5:1 g5:1 e5:1 g5:1', 'a5:5 -:3'];
export const SONGS = [
  { name: '골목 끝 불빛', bpm: 88, tone: 'string', chorus: 8, ...parse([...V1, ...R1, 'g5:8'], 'G D Em C G D C D G D Em C G D C D G'.split(' ')) },
  { name: '첫차 타는 날', bpm: 116, tone: 'string', chorus: 8, ...parse([...V2, ...R2, ...R2, 'c6:8'], 'C G Am F C G Am F C G Am F C G F G C G Am F C G F G C'.split(' ')) },
  { name: '별 대신 간판', bpm: 126, tone: 'voice', chorus: 8, ...parse([...V3, ...R3, ...R3, 'a5:8'], 'Am F C G Am F C G F G Am C F G Am Am F G Am C F G Am Am Am'.split(' '), -12) },
];
// lanes follow the melody: low notes left, high notes right, a step up never goes left
for (const s of SONGS) { const v = s.notes.map(n => n.m).sort((a, b) => a - b), q = k => v[v.length * k | 0]; let was = null; for (const n of s.notes) { let l = n.m < q(.25) ? 0 : n.m < q(.5) ? 1 : n.m < q(.78) ? 2 : 3; if (was) { if (n.m === was.m) l = was.lane; else if (n.m > was.m && l <= was.lane) l = min(3, was.lane + 1); else if (n.m < was.m && l >= was.lane) l = max(0, was.lane - 1); } n.lane = l; was = n; } }

export function createBand() {
  let ctx = null, out = null, noise = null; const strings = new Map();
  const ac = () => { if (!ctx) try { ctx = globalThis.__koopAC ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .8; const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; out.connect(c); c.connect(ctx.destination); const n = ctx.sampleRate; noise = ctx.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1; } catch { ctx = null; } return ctx; };
  // plucked string (Karplus and Strong): a burst of noise going round a delay as long as the wave
  const string = m => { let b = strings.get(m); if (b) return b; const sr = ctx.sampleRate, n = sr * 1.7 | 0, p = sr / hz(m), L = p | 0, fr = p - L; b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0), ring = new Float32Array(L + 2); let low = 0; for (let i = 0; i < L + 2; i++) { low += ((random() * 2 - 1) - low) * .55; ring[i] = low; } for (let i = 0; i < L + 2 && i < n; i++) d[i] = ring[i]; const keep = .9965 - max(0, m - 60) * .00012; for (let i = L + 2; i < n; i++) d[i] = keep * ((1 - fr) * (d[i - L] * .5 + d[i - L - 1] * .5) + fr * (d[i - L - 1] * .5 + d[i - L - 2] * .5)); for (let i = 0; i < 900; i++) d[n - 1 - i] *= i / 900; strings.set(m, b); return b; };
  const play = (buf, t, gain, o = {}) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = o.rate || 1; g.gain.value = gain; let h = s; if (o.type) { const f = ctx.createBiquadFilter(); f.type = o.type; f.frequency.value = o.f; f.Q.value = o.q || .8; h.connect(f); h = f; } h.connect(g); if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(out); } else g.connect(out); if (o.len) { g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + o.len); s.start(t, random() * .4, o.len + .02); } else s.start(t); s.onended = () => { s.disconnect(); g.disconnect(); }; return s; };
  const osc = (type, f, t, len, gain, to, dest = out) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + .02); o.onended = () => { o.disconnect(); g.disconnect(); }; };
  const B = {
    get ctx() { return ac(); },
    /** seconds; the sound card's clock when it runs, else the page's */
    async clock() { const c = ac(); if (c && c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise(r => setTimeout(r, 350))]); const live = c?.state === 'running'; const t0 = performance.now() / 1e3; if (live) { const a = c.currentTime; await new Promise(r => setTimeout(r, 60)); if (c.currentTime > a) { B.live = true; return () => c.currentTime; } } B.live = false; return () => performance.now() / 1e3 - t0; },
    live: false,
    warm(song) { if (!ac()) return; for (const n of song.notes) if (song.tone === 'string') string(n.m); for (const c of song.chords) for (const m of CH[c]) string(m); },
    pluck(m, gain = .5, t = 0, pan = 0) { if (!ac()) return; play(string(m), max(t, ctx.currentTime), gain, { pan }); },
    /** a sung "ah" */
    sing(m, len = .5, gain = .3) {
      if (!ac()) return; const t = ctx.currentTime, f = hz(m), o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(), L = max(.22, len); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); v.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .012, t + .3); v.connect(vg); vg.connect(o.frequency);
      for (const [F, q, a] of [[760, 7, 1], [1220, 9, .62], [2750, 11, .32], [3500, 11, .16]]) { const b = ctx.createBiquadFilter(), a2 = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = q; a2.gain.value = a; o.connect(b); b.connect(a2); a2.connect(g); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * 3.2, t + .035); g.gain.setValueAtTime(gain * 3, t + L * .75); g.gain.linearRampToValueAtTime(0, t + L + .06); g.connect(out); const n = ctx.createGain(); play(noise, t, gain * .1, { type: 'highpass', f: 5200, len: .05 }); o.start(t); v.start(t); o.stop(t + L + .1); v.stop(t + L + .1); o.onended = () => { g.disconnect(); o.disconnect(); n.disconnect(); };
    },
    kick(t, g = .5) { osc('sine', 118, t, .2, g, 46); }, snap(t, g = .22) { play(noise, t, g, { type: 'bandpass', f: 1900, q: .7, len: .13 }); osc('triangle', 210, t, .08, g * .6, 150); }, hat(t, g = .06) { play(noise, t, g, { type: 'highpass', f: 7600, len: .045 }); },
    bass(m, t, len, g = .26) { osc('triangle', hz(m), t, len, g); },
    clap(t, g = .1, pan = 0) { play(noise, t, g, { type: 'bandpass', f: 1050 + random() * 700, q: 1.4, len: .06, pan }); },
    coin(g = .25) { if (!ac()) return; const t = ctx.currentTime; for (const [f, a] of [[3120, 1], [4870, .6], [6630, .35]]) osc('sine', f * (.97 + random() * .06), t, .22, g * a * .4); osc('sine', 3300, t + .09, .14, g * .16); },
    thunk() { if (ac()) play(noise, ctx.currentTime, .12, { type: 'lowpass', f: 300, len: .07 }); },
    applause(k = 1, s = 3) { if (!ac()) return; const t = ctx.currentTime; for (let i = 0; i < 26 * s * k + 8; i++) { const u = random() * s; B.clap(t + u, .11 * k * (1 - u / s * .8) + .02, random() * 1.6 - .8); } if (k > .55) for (let i = 0; i < 3; i++) osc('sine', 1500 + i * 190, t + .3 + i * .5, .34, .035, 2600 + i * 120); },
    ding(ok = 1) { if (!ac()) return; const t = ctx.currentTime; if (ok) [72, 76, 79, 84].forEach((m, i) => osc('triangle', hz(m), t + i * .09, .32, .16)); else [64, 60, 56].forEach((m, i) => osc('triangle', hz(m), t + i * .15, .3, .12)); },
    blip(m, g = .08) { if (ac()) osc('square', hz(m), ctx.currentTime, .09, g); },
    /** backing of one beat of a song. crowd 0..1: they clap along in the chorus */
    beat(song, b, t, crowd) {
      const bar = b >> 2, q = b & 3, c = CH[song.chords[bar]], last = bar === song.chords.length - 1, S = 60 / song.bpm, big = bar >= song.chorus, soft = song.bpm < 100; if (!c) return;
      if (last) { if (!q) { c.forEach((m, i) => play(string(m), t + i * .035, .2)); B.kick(t, .4); } return; }
      const strum = (d, g, up) => (up ? c.slice(2).reverse() : c.slice(1)).forEach((m, i) => play(string(m), t + d + i * .011, g, { pan: -.2 }));
      if (soft) { play(string(c[q === 0 ? 0 : 1 + q % 3]), t, .24, { pan: -.25 }); play(string(c[[2, 3, 4, 3][q]]), t + S / 2, .16, { pan: -.25 }); } else { strum(0, q & 1 ? .09 : .12); strum(S / 2, .07, 1); }
      B.bass(c[0], t, q === 0 ? S * 1.7 : S * .6, q === 0 ? .27 : q === 2 ? .2 : .001); if (!(q & 1)) B.kick(t, big ? .42 : .3); else B.snap(t, big ? .2 : .12); B.hat(t + S / 2, .05); if (!soft) B.hat(t, .035);
      if (big && crowd > .35 && q & 1) for (let i = 0; i < 2 + crowd * 7; i++) B.clap(t + random() * .035, .055 * crowd + .02, random() * 1.4 - .7);
    },
    /** one beat of the dance track */
    groove(b, t, S) { const q = b & 7, r = [33, 33, 36, 33, 29, 29, 31, 32][b >> 1 & 7]; if ([0, 3, 4].includes(q)) B.kick(t, .6); if (q === 6) B.kick(t + S / 2, .5); if (q & 1) { B.snap(t, .3); B.clap(t, .16); } for (let i = 0; i < 4; i++) B.hat(t + i * S / 4, i & 1 ? .03 : .06); osc('sawtooth', hz(r), t, S * .5, .11); osc('sine', hz(r), t, S * .8, .3); if (q === 2 || q === 5) osc('square', hz(r + 36 + (q === 5 ? 3 : 0)), t + S / 2, .12, .05); },
    /** muffled bass of a club behind its door, one beat */
    door(t, g) { if (ac()) osc('sine', 62, t, .22, g, 41); },
    /** hiss of the spray can: returns a function that sets its loudness, null stops */
    hiss() { if (!ac()) return () => {}; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .6; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); return v => { if (v == null) { s.stop(); g.disconnect(); } else g.gain.setTargetAtTime(v, ctx.currentTime, .02); }; },
    rattle() { if (ac()) for (let i = 0; i < 6; i++) osc('triangle', 2300 + random() * 500, ctx.currentTime + i * .085, .035, .08); },
    motor(on) { if (on && ac()) osc('sawtooth', 92, ctx.currentTime, .16, .025); },
  };
  return B;
}
export const holdMusic = on => dispatchEvent(new CustomEvent('koop:music-focus', { detail: { reason: 'busk', active: on } }));
