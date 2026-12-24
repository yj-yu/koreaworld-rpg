// Dancing to a beat made here: a small drum and bass machine and a panel of four lanes. Used by coex-plaza.js.
//   const R = rhythm(K, { song, lanes, onStep, onHit, onMiss, onEnd }); R.tick() every frame; R.stop()
// Keys: the four arrows (or a tap on the lanes). They are taken before the game sees them, so W A S D still mean walking away.
const D = document, { max, min, abs, floor, random } = Math;
const KEYS = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], SIGN = ['←', '↓', '↑', '→'], TINT = ['#ff8fa3', '#7fd8e6', '#ffd27a', '#b7a5ff'];
export const HIT = .17, FINE = .075;
// own tunes: root notes per bar (semitones over A1), lead steps per eighth (-1 rest), beats a minute
export const SONGS = {
  neon: { name: '네온 산책', bpm: 116, bass: [0, 0, 5, 3], lead: [12, -1, 15, 17, -1, 15, 12, -1, 10, -1, 12, 15, -1, 12, 10, 7], swing: 0, wave: 'square' },
  snow: { name: '첫눈 스텝', bpm: 124, bass: [0, 8, 3, 10], lead: [19, 17, -1, 15, 12, -1, 15, -1, 17, -1, 15, 12, -1, 10, 12, -1], swing: 0, wave: 'triangle' },
  last: { name: '막차 전 한 곡', bpm: 128, bass: [0, 3, 10, 5], lead: [12, 12, -1, 12, 15, -1, 17, 19, -1, 17, 15, -1, 12, 10, -1, 12], swing: 0, wave: 'sawtooth' },
  gallop: { name: '달그닥 장단', bpm: 132, bass: [0, 0, 3, 5], lead: [-1, 12, 12, -1, 15, 12, -1, 10, -1, 12, 12, -1, 17, 15, 12, -1], swing: 1, wave: 'square' },
};
/** Notes of a song: [seconds, lane]. pattern: lanes per beat; without it a mix that gets a little denser */
export function chart(song, bars, pattern, seed = 1) {
  const beat = 60 / song.bpm, out = []; let q = seed * 48271 % 2147483647, was = -1; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let b = 0; b < bars * 4; b++) {
    if (pattern) { const d = pattern[b % pattern.length]; if (d >= 0) out.push([b * beat, d]); continue; }
    if (b % 8 === 7) continue; let d = floor(r() * 4); if (d === was) d = (d + 1 + floor(r() * 3)) % 4; was = d; out.push([b * beat, d]);
    if (b >= bars * 2 && b % 4 === 1 && r() < .7) out.push([(b + .5) * beat, was = (d + 2) % 4]);
  }
  return out;
}

// ---- sound: only while the game's sound is on
export function voice(K) {
  const ctx = globalThis.__koopAC; let out = null, noise = null; const ok = () => K.g.ui?.settings?.snd && ctx?.state === 'running' && !D.hidden;
  const bus = () => { if (!out) { out = ctx.createGain(); out.gain.value = .5; const c = ctx.createDynamicsCompressor?.(); if (c) { out.connect(c); c.connect(ctx.destination); } else out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; } return out; };
  const env = (t, g, len) => { const e = ctx.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0006, t + len); e.connect(bus()); return e; };
  const osc = (t, type, f0, f1, g, len) => { const o = ctx.createOscillator(), e = env(t, g, len); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len * .6); o.connect(e); o.onended = () => { o.disconnect(); e.disconnect(); }; o.start(t); o.stop(t + len + .02); };
  const hiss = (t, f, q, g, len, type = 'bandpass') => { bus(); const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), e = env(t, g, len); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(e); s.onended = () => { s.disconnect(); b.disconnect(); e.disconnect(); }; s.start(t, random() * .5); s.stop(t + len + .02); };
  return {
    get now() { return ctx?.currentTime || 0; }, ok,
    /** one eighth of a tune, `inS` seconds from now */
    eighth(song, n, inS, vol = 1) {
      if (!ok()) return; const t = ctx.currentTime + max(0, inS), e = n % 8, len = 30 / song.bpm, bar = floor(n / 8) % song.bass.length, hz = s => 55 * 2 ** ((song.bass[bar] + s) / 12);
      if (!(e % 2)) osc(t, 'sine', 128, 44, .85 * vol, .20); if (e === 2 || e === 6) { hiss(t, 1900, .8, .40 * vol, .15); hiss(t + .012, 1400, 1.4, .22 * vol, .11); }
      hiss(t, 8200, .9, (e % 2 ? .13 : .06) * vol, .05, 'highpass'); if (song.swing) { osc(t, 'triangle', 760, 520, .16 * vol, .05); if (e % 2) osc(t + len * .5, 'triangle', 640, 430, .13 * vol, .05); } // hoof clacks
      osc(t, 'sawtooth', hz(e % 4 === 3 ? 12 : 0), hz(e % 4 === 3 ? 12 : 0), .13 * vol, len * .85); const l = song.lead[n % 16]; if (l >= 0 && n >= 16) { const f = 220 * 2 ** (l / 12); osc(t, song.wave, f, f, .055 * vol, len * 1.3); osc(t + len * .5, song.wave, f, f, .018 * vol, len); }
    },
    claps(n, g = .2) { if (ok()) for (let i = 0; i < n; i++) hiss(ctx.currentTime + random() * .16, 1100 + random() * 900, 1.2, g / Math.sqrt(n) * (.6 + random() * .7), .06 + random() * .04); },
    applause(s = 2.4) { if (ok()) for (let i = 0; i < s * 26; i++) hiss(ctx.currentTime + random() * s * (.5 + random() * .5), 900 + random() * 1300, 1.1, .05 + random() * .05, .05 + random() * .04); },
    /** long breath of water, 1 at the crest */
    surf(g = .12, len = 5) { if (!ok()) return; bus(); const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1500, t + len * .45); f.frequency.linearRampToValueAtTime(240, t + len); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + len * .45); e.gain.linearRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(e); e.connect(out); s.onended = () => { s.disconnect(); f.disconnect(); e.disconnect(); }; s.start(t); s.stop(t + len + .05); },
    tone(f, g = .08, len = .3, type = 'triangle') { if (ok()) osc(ctx.currentTime, type, f, f, g, len); },
    free() { out?.disconnect(); out = noise = null; },
  };
}

const CSS = `.cxr{position:fixed;left:50%;bottom:max(76px,calc(env(safe-area-inset-bottom) + 60px));transform:translateX(-50%);z-index:12;width:264px;border-radius:14px;background:rgba(14,17,28,.72);color:#fff;font:600 13px/1.3 system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
.cxr .h{display:flex;justify-content:space-between;padding:7px 12px 5px}.cxr .l{position:relative;height:168px;display:flex;border-top:1px solid rgba(255,255,255,.12)}.cxr .l>button{all:unset;flex:1;position:relative;cursor:pointer;border-left:1px solid rgba(255,255,255,.07)}
.cxr .l>button::after{content:attr(data-s);position:absolute;left:9px;right:9px;bottom:8px;height:36px;line-height:36px;text-align:center;font-size:20px;border-radius:9px;border:2px solid rgba(255,255,255,.5);box-sizing:border-box;line-height:32px}.cxr .l>button.on::after{background:rgba(255,255,255,.38)}
.cxr .n{position:absolute;top:0;left:0;width:48px;height:36px;line-height:36px;text-align:center;border-radius:9px;color:#141824;font-size:20px;will-change:transform;pointer-events:none}.cxr .j{position:absolute;left:0;right:0;top:46px;text-align:center;font-size:19px;pointer-events:none;text-shadow:0 1px 4px #000}
@media(min-width:900px){.cxr{left:calc(50% - 330px)}}@media(max-height:480px){.cxr .l{height:128px}.cxr{bottom:12px}}`;
/** The song waits when a frame takes longer than a tenth of a second, so a slow device misses no notes */
export function rhythm(K, o) {
  if (!D.getElementById('cxr-css')) { const c = D.createElement('style'); c.id = 'cxr-css'; c.textContent = CSS; D.head.append(c); }
  const { song, notes, sound } = o, end = o.length ?? (notes.at(-1)[0] + 1), eighth = 30 / song.bpm, el = D.createElement('div'); el.className = 'cxr'; el.translate = false; el.setAttribute('role', 'application');
  el.innerHTML = '<div class="h"><span></span><b></b></div><div class="l"></div><div class="j" role="status"></div>'; const [name, sum] = el.querySelectorAll('.h>*'), box = el.querySelector('.l'), word = el.querySelector('.j'); name.textContent = '♪ ' + K.tr(song.name); sum.textContent = '';
  const btn = SIGN.map((s, i) => { const b = D.createElement('button'); b.dataset.s = s; b.setAttribute('aria-label', s); b.addEventListener('pointerdown', e => { e.preventDefault(); hit(i); }); if (o.lanes && !o.lanes.includes(i)) b.style.opacity = .18; box.append(b); return b; });
  const pool = Array.from({ length: 12 }, () => { const n = D.createElement('div'); n.className = 'n'; n.hidden = true; box.append(n); return { el: n, at: -1 }; }), state = notes.map(() => 0); let T = -2, seen = performance.now(), step = 0, first = 0, on = true, wordT = 0, H = 0;
  const r = { combo: 0, best: 0, fine: 0, good: 0, miss: 0, total: notes.length, get time() { return T + min(.1, (performance.now() - seen) / 1000); }, get on() { return on; }, notes, state, hit, stop, tick };
  const tell = (t, c) => { word.textContent = K.tr(t); word.style.color = c; wordT = performance.now() + 420; };
  function hit(d) {
    if (!on) return; const t = r.time; btn[d].classList.add('on'); setTimeout(() => btn[d].classList.remove('on'), 90); let best = -1, bd = HIT;
    for (let i = first; i < notes.length && notes[i][0] < t + HIT; i++) if (!state[i] && notes[i][1] === d && abs(notes[i][0] - t) < bd) { bd = abs(notes[i][0] - t); best = i; }
    if (best < 0) return; state[best] = 1; r.combo++; r.best = max(r.best, r.combo); const f = bd < FINE; f ? r.fine++ : r.good++; tell(f ? '딱!' : '좋아요', TINT[d]); sum.textContent = r.combo > 1 ? '×' + r.combo : ''; o.onHit?.(d, f, r);
  }
  const key = e => { const i = KEYS.indexOf(e.code); if (i < 0 || !on || /INPUT|TEXTAREA/.test(e.target?.tagName || '')) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) hit(i); };
  addEventListener('keydown', key, true); addEventListener('keyup', key, true); D.body.append(el); tell('화살표를 박자에 맞춰 누르세요', '#fff'); wordT = performance.now() + 1900;
  function tick() {
    if (!on) return; const t = T = r.time; seen = performance.now(); H ||= box.clientHeight || 168;
    while (step * eighth < t + .14) { sound?.eighth(song, step, step * eighth - t); if (!(step % 2)) o.onBeat?.(step / 2); step++; }
    while (first < notes.length && (state[first] || notes[first][0] < t - HIT)) { if (!state[first]) { state[first] = 2; r.miss++; r.combo = 0; sum.textContent = ''; tell('놓쳤어요', '#c9cdd6'); o.onMiss?.(r); } first++; }
    let p = 0; for (let i = first; i < notes.length && p < pool.length; i++) { const [at, d] = notes[i], q = at - t; if (q > 1.5) break; if (state[i]) continue; const n = pool[p++]; if (n.at !== i) { n.at = i; n.el.textContent = SIGN[d]; n.el.style.background = TINT[d]; } n.el.hidden = false; n.el.style.transform = `translate(${d * 66 + 9}px,${((1 - q / 1.5) * (H - 44)).toFixed(1)}px)`; } for (; p < pool.length; p++) if (pool[p].at >= 0) { pool[p].at = -1; pool[p].el.hidden = true; }
    if (wordT && performance.now() > wordT) { wordT = 0; word.textContent = ''; }
    if (t > end) { stop(); o.onEnd?.(r); }
  }
  function stop() { if (!on) return; on = false; removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); el.remove(); }
  return r;
}
