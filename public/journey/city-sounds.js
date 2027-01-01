// 광역시 거리 소리 재생 (WebAudio, 녹음 파일 없음): 고리 표본과 섞는 법은 city-sounds-core.js.
// 메뉴 설정 '도시 거리 소리'(ui/menu.js snd, 기본 꺼짐)를 켤 때만 불러옴. 0.5초마다 위치를 보고 겹 세기를 천천히(0.8초) 맞춤.
// 도시가 바뀌면 소리를 줄인 뒤 그 도시 고리로 바꾸고, 표본은 한 번에 한 겹씩(한 겹 약 20 ms) 만들어 화면이 멈칫하지 않게 함.
// 문맥은 경적,슈트 소리와 같은 하나(globalThis.__koopAC). 탭이 숨으면 소리 줄임. 끄면 다 줄인 뒤 소스를 멈추고 끊음
import { CITY_DATA } from './city-data.js';
import { FOOD_DATA } from './food-data.js';
import { createCityCore } from './city-core.js';
import { buildSoundMap, mixAt, renderLayer, SND_SR, MAX_VOL } from './city-sounds-core.js';

export const TICK_MS = 500, TAU = .8;

export function createCitySounds({ P, st, toXZ, game = () => globalThis.window?.__game, AC = globalThis.AudioContext || globalThis.webkitAudioContext, doc = globalThis.document }) {
  const core = createCityCore(CITY_DATA, toXZ, {}, FOOD_DATA), map = buildSoundMap(CITY_DATA, FOOD_DATA, toXZ);
  let ctx = null, master = null, on = false, timer = 0, city = null, want = null, todo = [], srcs = [], gains = {}, pans = {}, idle = 0, last = null;
  // The optional northern layers have their own positions and synthesis.
  // Keep their site list out of this mixer, especially after a crossing.
  let factory, loading, region, local, pending, retryAt = 0;
  function regional(north, hidden) {
    if (north && !hidden && !factory && !loading && Date.now() >= retryAt) {
      loading = import('./city-sounds-north.js')
        .then(m => { factory = m.createAmbience; })
        .catch(() => { retryAt = Date.now() + 30000; })
        .finally(() => { loading = null; });
    }
    if (north !== region || (north && factory && !local)) {
      region = north;
      local = north && factory ? factory(north.sites) : null;
    }
    return local;
  }
  const ensure = () => {
    if (!AC) return null;
    try { ctx ||= globalThis.__koopAC ||= new AC(); } catch { return null; }
    if (!master) { master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); }
    return ctx;
  };
  // 자동 재생 막힘: 저장된 켜짐으로 시작했으면 첫 클릭,키에서 문맥을 깨움
  const wake = () => { if (ctx?.state === 'suspended') ctx.resume?.().catch?.(() => {}); };
  function drop() {
    pending?.stop();
    pending = undefined;
    for (const s of srcs) { try { s.stop(); } catch {} s.disconnect(); }
    for (const g of Object.values(gains)) g.disconnect();
    for (const p of Object.values(pans)) p.disconnect();
    srcs = []; gains = {}; pans = {}; city = null; want = null; todo = [];
  }
  // 페이드 중인 현재 값 대신 마지막 목표와 비교한다. 새 도시의 노드는 새 목표를 받는다.
  const targets = new WeakMap();
  function ramp(p, v) {
    if (targets.get(p) === v) return;
    p.setTargetAtTime(v, ctx.currentTime, TAU);
    targets.set(p, v);
  }
  function tick() {
    if (!ensure()) return;
    const g = game(), mode = st?.mode || 'walk', alt = mode === 'fly' ? (P.y || 0) - (g?.heightAt?.(P.x, P.z) ?? 0) : 0;
    const hidden = !!doc?.hidden, north = on && g?.streamer?.korea?.north;
    const sound = regional(north, hidden);
    const c = on && !north ? core.cityAt(P.x, P.z)?.id || null : null;
    const options = { mode, alt, tod: g?.env?.tod, wx: g?.weather?.mode };
    const mix = sound?.mix(P, options, g?.camera) || mixAt(map, c, P.x, P.z, options);
    last = mix;
    // 다른 도시(또는 도시 밖): 먼저 줄이고, 거의 0 이 되면 고리를 바꿈
    const cur = city || (todo.length ? want : null);
    if (cur && mix.city !== cur) {
      ramp(master.gain, 0);
      if (master.gain.value < .002) drop();
      else return;
    }
    if (mix.city && !city && !todo.length && want !== mix.city) { want = mix.city; todo = Object.keys(mix.gains); }
    if (todo.length) {
      // 한 틱에 한 겹만 만듦
      if (hidden) return;
      if (sound && pending === undefined) pending = sound.prepare(want, todo, SND_SR);
      const k = todo[0], render = sound?.render || renderLayer;
      const data = pending ? pending.take(k) : render(k, want, SND_SR);
      if (!data) return;
      todo.shift();
      const buf = ctx.createBuffer(1, data.length, SND_SR);
      buf.getChannelData(0).set(data);
      const s = ctx.createBufferSource(), gn = ctx.createGain(); s.buffer = buf; s.loop = true; gn.gain.value = 0;
      s.connect(gn);
      if (mix.pan && k in mix.pan && ctx.createStereoPanner) {
        const p = pans[k] = ctx.createStereoPanner();
        p.pan.value = mix.pan[k] || 0;
        gn.connect(p); p.connect(master);
      } else gn.connect(master);
      s.start(ctx.currentTime + .05, (srcs.length * 1.7) % (data.length / SND_SR));
      srcs.push(s); gains[k] = gn;
      if (!todo.length) { city = want; pending = undefined; }
      return;
    }
    if (!mix.city) want = null;
    for (const k in gains) {
      ramp(gains[k].gain, mix.gains[k]);
      if (pans[k]) ramp(pans[k].pan, mix.pan?.[k] || 0);
    }
    const outside = g?.interact?.inside ? .22 : 1;
    ramp(master.gain, on && !hidden && city ? MAX_VOL * mix.level * outside : 0);
    // 꺼짐: 다 줄면 멈추고 시계도 멈춤
    if (!on && (idle += TICK_MS) > 3e3) { drop(); clearInterval(timer); timer = 0; }
  }
  function set(v) {
    on = !!v; idle = 0;
    if (on) {
      if (!ensure()) return false;
      wake();
      if (ctx.state === 'suspended') for (const t of ['pointerdown', 'keydown']) globalThis.addEventListener?.(t, wake, { once: true, capture: true });
      if (!timer) timer = setInterval(tick, TICK_MS);
      tick();
    } else if (master) {
      region = local = null;
      pending?.stop();
      ramp(master.gain, 0);
      if (ctx.state === 'suspended') { drop(); clearInterval(timer); timer = 0; }
    }
    return on;
  }
  return {
    set, tick,
    get on() { return on; },
    // 확인용: 지금 고리 도시와 겹 세기
    state: () => ({ on, city, want, building: todo.length, mix: last }),
  };
}
