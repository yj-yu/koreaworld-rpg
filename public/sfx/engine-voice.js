// 번들 밖 모듈(public/sfx/sfx.js 가 부름): 손으로 모는 차의 엔진 소리. 실제 휘발유차, 디젤차, 스쿠터 녹음(engines/)을 회전수마다 나눠 둔 고리를 섞는다.
// 고리 하나를 빠르게 돌리기만 하면 높은 회전에서 장난감처럼 들린다. 지금 회전수에 가까운 두 고리를 이어 섞고, 밟을 때(load 1)와 뗄 때(load 0)의 녹음을 페달만큼 섞는다.
const { min, max, log } = Math, clamp = (v, a, b) => max(a, min(b, v));

// 점화음 높이(Hz): [공회전, 최고 회전]. 회전수 0..1(fleet-drive.js S.rpm)에서 공회전은 IDLE.
// 네 기통은 회전수(rpm) / 30: 휘발유 750 ~ 6200, 디젤 840 ~ 3300. 단기통 스쿠터는 / 120: 1600 ~ 8600. 녹음한 차들의 범위에 맞춘 추정
export const NOTE = { car: [25, 206], diesel: [28, 110], moto: [13.5, 72] };
const IDLE = .12;
export const firing = (kind, rpm) => { const [a, b] = NOTE[kind]; return a + (b - a) * clamp((rpm - IDLE) / (1 - IDLE), -.08, 1.08); };

/** 고리마다의 크기 0..1. bands: loops.json 의 한 차종, load: 페달 0..1 */
export function bandGains(bands, hz, load, out = []) {
  for (let i = 0; i < bands.length; i++) out[i] = 0;
  out.length = bands.length;
  for (const on of [1, 0]) {
    const share = (on ? load : 1 - load) ** .75;
    if (!share) continue;
    let lo = -1, hi = -1;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i]; if (b.load !== on && b.load !== null) continue;
      if (b.hz <= hz && (lo < 0 || b.hz > bands[lo].hz)) lo = i;
      if (b.hz > hz && (hi < 0 || b.hz < bands[hi].hz)) hi = i;
    }
    if (lo < 0 || hi < 0) { out[max(lo, hi)] += share; continue; }
    const t = log(hz / bands[lo].hz) / log(bands[hi].hz / bands[lo].hz);
    out[lo] += share * (1 - t) ** .75; out[hi] += share * t ** .75;
  }
  for (let i = 0; i < out.length; i++) out[i] = min(1, out[i]);
  return out;
}

/** load(file): sfx/ 아래 파일의 ArrayBuffer, out(): 이을 곳 */
export function createEngineVoice({ ctx, out, load, json, ramp }) {
  const sets = new Map(), g = []; // 차종마다 { bands, bufs } 또는 받는 중이면 null
  let table = null, live = null, idle = 0;
  function fetchSet(kind) {
    sets.set(kind, null);
    (table ||= json('engines/loops.json')).then(async t => {
      const bands = t?.[kind]; if (!bands) return;
      const bufs = await Promise.all(bands.map(b => load('engines/' + b.file).then(a => new Promise((ok, no) => (a ? ctx.decodeAudioData(a, ok, no) : no())))));
      sets.set(kind, { bands, bufs, pad: t.pad });
    }).catch(() => {}); // 못 받으면 sfx.js의 예전 고리가 계속 난다
  }
  function stop(tail = .3) {
    if (!live) return;
    const L = live; live = null;
    for (const v of L.voices) { ramp(v.g.gain, 0, tail / 4); try { v.s.stop(ctx.currentTime + tail); } catch {} v.s.onended = () => { v.s.disconnect(); v.g.disconnect(); }; }
  }
  function start(kind, set) {
    stop();
    const at = ctx.currentTime + .02;
    // 모두 같은 순간, 같은 점화 위상에서 시작해 늘 같은 비율로 빨라진다. 그래서 두 고리의 점화음이 서로 지우지 않는다
    live = { kind, set, voices: set.bands.map((b, i) => {
      const s = ctx.createBufferSource(), v = ctx.createGain(), buf = set.bufs[i], extra = buf.duration - b.len - set.pad * 2;
      const lead = set.pad + (extra > .02 ? min(extra, 1105 / 32000) : 0); // 브라우저가 인코더 무음을 떼지 않았으면 그만큼 뒤에서
      s.buffer = buf; s.loop = true; s.loopStart = lead; s.loopEnd = lead + b.len; v.gain.value = 0;
      s.connect(v); v.connect(out()); s.start(at, lead);
      return { s, g: v };
    }) };
  }
  return {
    /** 이번 화면의 소리. 녹음으로 내고 있으면 true, 아직이면 false(부른 쪽이 예전 고리를 튼다) */
    play(kind, rpm, throttle, gain) {
      const set = sets.get(kind);
      if (!set) { if (set === undefined) fetchSet(kind); return false; }
      if (live?.kind !== kind) start(kind, set);
      idle = 0;
      const hz = firing(kind, rpm); bandGains(set.bands, hz, clamp(throttle, 0, 1), g);
      live.voices.forEach((v, i) => { ramp(v.s.playbackRate, hz / set.bands[i].hz, .04); ramp(v.g.gain, g[i] * gain, .07); });
      return true;
    },
    /** 차에서 내렸거나 시동이 꺼졌다 */
    quiet() { if (live && !idle++) stop(); },
    stop, get live() { return live && { kind: live.kind, gains: live.voices.map(v => v.g.gain.value) }; },
  };
}
