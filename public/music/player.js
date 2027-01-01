// One on-demand stream for the phone and the dashboard. All six recordings are by
// HoliznaCC0 (CC0 1.0). Full titles, sources and encoding notes in docs/ASSETS.md.
export const tracks = [
  ['spring', 'Spring In Sight', 132, '공원의 아침'],
  ['mindscape', 'Tranquil Mindscape', 154, '한강 산책'],
  ['guitar', '1 (jazz)', 123, '오후의 카페'],
  ['ocean', 'Ocean Memory', 151, '노을빛 바다'],
  ['drive', 'We Drove All Night', 158, '야간 드라이브'],
  ['piano', 'Drifting Piano', 110, '창가의 빗소리'],
];
const KEY = 'seoulworld-rpg.soundtrack.v1', PHONE = 'seoulworld-rpg.phone.v1';
const clamp = x => Math.min(1, Math.max(0, x));
let player;
export function soundtrack() { return player ||= createPlayer(globalThis); }

export function createPlayer(env) {
  const d = env.document;
  const read = key => { try { return JSON.parse(env.localStorage.getItem(key)) || {}; } catch { return {}; } };
  const saved = read(KEY), phone = read(PHONE);
  let volume = clamp(Number.isFinite(phone.vol) ? phone.vol : Number.isFinite(saved.level) ? saved.level : .5);
  let index = Math.max(0, tracks.findIndex(([key]) => key === saved.track)), repeat = !!saved.repeat;
  let audio, ctx, gain, seq = 0, duck = 0;
  let owner = '', status = 'off', intent = false, observed = '', at = 0;
  const watch = new Set(), focus = new Set();
  const save = () => {
    try { env.localStorage.setItem(KEY, JSON.stringify({ level: volume, track: tracks[index][0], repeat })); } catch {}
  };
  const state = () => ({
    index, owner, repeat, status, volume, intent, name: tracks[index][1],
    duration: Number.isFinite(audio?.duration) && audio.duration > 0 && observed ? audio.duration : tracks[index][2],
    at: audio?.currentTime > 0 && observed ? audio.currentTime : at,
  });
  function notify(timeOnly = false) {
    // A phone first opened during a drive does not yet have a listener.
    if (!timeOnly) d.body?.classList?.toggle?.('music-active', intent);
    if (!watch.size) return;
    const snapshot = state();
    for (const fn of watch) fn(snapshot, timeOnly);
  }
  function level(fade = .055) {
    const v = volume * (duck ? .3 : 1);
    if (gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      if (fade) gain.gain.setTargetAtTime(v, t, fade);
      else gain.gain.value = v;
    } else if (audio) audio.volume = v;
  }
  function unduck() {
    if (duck) { env.clearTimeout(duck); duck = 0; level(.6); }
  }
  function fail(ticket, error) {
    if (ticket !== seq) return;
    ++seq;
    intent = false; status = error?.name === 'NotAllowedError' ? 'resume' : 'failed';
    audio?.pause(); unduck(); notify();
  }
  function build() {
    if (audio) return;
    audio = new env.Audio();
    audio.preload = 'none';
    // iOS fixes HTMLMediaElement.volume at 1. Route through the game's existing gain
    // graph where available. Never fetch or decode an entire album into AudioBuffers.
    const AC = env.AudioContext || env.webkitAudioContext;
    try {
      if (AC) {
        ctx = env.__koopAC ||= new AC();
        const g = ctx.createGain();
        g.connect(ctx.destination);
        ctx.createMediaElementSource(audio).connect(g);
        gain = g;
      }
    } catch { ctx = null; }
    level(0);
    audio.addEventListener('timeupdate', () => { if (observed) { at = audio.currentTime; notify(true); } });
    audio.addEventListener('loadedmetadata', () => { if (observed) notify(true); });
    // The OS or headset can resume the media element without calling start().
    // Keep a call, performance or hidden tab silent even after that request.
    function nativePlay() {
      if (audio.paused) return false;
      if (focus.size || !observed || status === 'failed') { audio.pause(); return false; }
      if (!intent) {
        const ticket = ++seq;
        intent = true; status = 'loading';
        if (ctx && ctx.state !== 'running') ctx.resume()?.catch(e => fail(ticket, e));
        notify();
      }
      return true;
    }
    audio.addEventListener('play', nativePlay);
    audio.addEventListener('playing', () => {
      if (nativePlay()) { status = 'playing'; notify(); }
    });
    audio.addEventListener('waiting', () => {
      if (intent && !focus.size && !audio.paused) { status = 'loading'; notify(); }
    });
    audio.addEventListener('pause', () => {
      // Control Center, audio interruption, or unplugged headphones.
      if (intent && !focus.size && audio.paused && !audio.ended && status === 'playing') {
        ++seq; intent = false; status = 'paused'; notify();
      }
    });
    audio.addEventListener('error', () => { if (observed && audio.error && intent) fail(seq, audio.error); });
    audio.addEventListener('ended', () => {
      if (!audio.ended || !intent || !observed || focus.size) return;
      const song = tracks[index][1];
      unduck();
      if (owner === 'phone' && read(PHONE).triv !== 0) {
        const detail = { song };
        env.dispatchEvent(new env.CustomEvent('koop:song-break', { detail }));
        if (detail.shown) {
          duck = env.setTimeout(() => { duck = 0; level(.6); }, 9000);
          level(.4);
        }
      }
      start(repeat ? index : (index + 1) % tracks.length, owner, true);
    });
  }
  function start(i = index, from = 'phone', restart = false) {
    if (!Number.isInteger(i) || !tracks[i]) return;
    const ticket = ++seq;
    if (index !== i || restart) at = 0;
    index = i; owner = from; intent = true; save();
    const id = tracks[i][0];
    try {
      build();
      if (observed !== id || audio.error || status === 'failed') {
        observed = id;
        audio.src = new URL('music/' + id + '.mp3', d.baseURI).href;
      } else if (restart || audio.ended) audio.currentTime = 0;
      if (focus.size) { status = 'held'; notify(); return; }
      status = 'loading';
      if (ctx && ctx.state !== 'running') ctx.resume()?.catch(e => fail(ticket, e));
      // Both calls must start synchronously in the original tap handler on Safari.
      audio.play()?.catch(e => fail(ticket, e));
      notify();
    } catch (e) { fail(ticket, e); }
  }
  function pause() {
    ++seq; intent = false; status = 'paused'; audio?.pause(); unduck(); notify();
  }
  function stop() {
    ++seq; intent = false; status = 'off'; owner = ''; observed = ''; at = 0;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    unduck(); notify();
  }
  function hold(reason, on) {
    if (focus.has(reason) === on) return;
    if (on) focus.add(reason); else focus.delete(reason);
    if (!intent) return;
    if (focus.size) { ++seq; status = 'held'; audio.pause(); unduck(); notify(); }
    else start(index, owner);
  }
  function setVolume(v) {
    if (!Number.isFinite(v) || volume === clamp(v)) return;
    volume = clamp(v); level(); save(); notify(true);
  }
  env.addEventListener('koop:music-volume', e => setVolume(e.detail));
  const visibility = () => hold('hidden', !!d.hidden);
  d.addEventListener('visibilitychange', visibility);
  env.addEventListener('pagehide', () => hold('page', true));
  env.addEventListener('pageshow', () => hold('page', false));
  env.addEventListener('koop:music-focus', e => {
    if (['sing', 'busk', 'call'].includes(e.detail?.reason)) hold(e.detail.reason, !!e.detail.active);
  });
  visibility();
  if (d.body?.classList?.contains?.('hearing-busk')) focus.add('busk');
  if (d.body?.classList?.contains?.('phone-call')) focus.add('call');
  return {
    state, start, stop, pause, hold,
    listen(fn) { watch.add(fn); return () => watch.delete(fn); },
    select(i) { unduck(); start(i, 'phone', true); },
    next(dir) { unduck(); start((index + dir + tracks.length) % tracks.length, 'phone', true); },
    toggle() { if (intent) pause(); else start(); },
    repeat() { repeat = !repeat; save(); notify(); },
    level: setVolume,
    seek(s) {
      if (!observed || !Number.isFinite(s) || !(audio.duration > 0)) return;
      audio.currentTime = at = Math.max(0, Math.min(audio.duration - .05, s)); notify(true);
    },
  };
}
