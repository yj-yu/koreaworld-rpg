// 광역시 거리 소리 재생 (WebAudio, 녹음 파일 없음): 고리 표본과 섞는 법은 city-sounds-core.js.
// 메뉴 설정 '도시 거리 소리'(ui/menu.js snd, 기본 꺼짐)를 켤 때만 불러옴. 0.5초마다 위치를 보고 겹 세기를 천천히(0.8초) 맞춤.
// 도시가 바뀌면 소리를 줄인 뒤 그 도시 고리로 바꾸고, 표본은 한 번에 한 겹씩(한 겹 약 20 ms) 만들어 화면이 멈칫하지 않게 함.
// 문맥은 경적,슈트 소리와 같은 하나(globalThis.__koopAC). 탭이 숨으면 소리 줄임. 끄면 다 줄인 뒤 소스를 멈추고 끊음
import { CITY_DATA } from './city-data.js';
import { FOOD_DATA } from './food-data.js';
import { createCityCore } from './city-core.js';
import { buildSoundMap, mixAt, renderLayer, LAYERS, SND_SR, MAX_VOL } from './city-sounds-core.js';

export const TICK_MS = 500, TAU = .8;

export function createCitySounds({ P, st, toXZ, game = () => globalThis.window?.__game, AC = globalThis.AudioContext || globalThis.webkitAudioContext, doc = globalThis.document }) {
  const core = createCityCore(CITY_DATA, toXZ, {}, FOOD_DATA), map = buildSoundMap(CITY_DATA, FOOD_DATA, toXZ);
  let ctx = null, master = null, on = false, timer = 0, city = null, want = null, todo = [], srcs = [], gains = {}, idle = 0, last = null;
  const ensure = () => {
    if (!AC) return null;
    try { ctx ||= globalThis.__koopAC ||= new AC(); } catch { return null; }
    if (!master) { master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); }
    return ctx;
  };
  // 자동 재생 막힘: 저장된 켜짐으로 시작했으면 첫 클릭,키에서 문맥을 깨움
  const wake = () => { if (ctx?.state === 'suspended') ctx.resume?.().catch?.(() => {}); };
  const drop = () => { for (const s of srcs) { try { s.stop(); } catch {} s.disconnect(); } for (const g of Object.values(gains)) g.disconnect(); srcs = []; gains = {}; city = null; want = null; todo = []; };
  const ramp = (p, v) => p.setTargetAtTime(v, ctx.currentTime, TAU);
  function tick() {
    if (!ensure()) return;
    const g = game(), mode = st?.mode || 'walk', alt = mode === 'fly' ? (P.y || 0) - (g?.heightAt?.(P.x, P.z) ?? 0) : 0;
    const c = on ? core.cityAt(P.x, P.z)?.id || null : null, mix = mixAt(map, c, P.x, P.z, { mode, alt, tod: g?.env?.tod, wx: g?.weather?.mode });
    last = mix;
    const hidden = !!doc?.hidden;
    // 다른 도시(또는 도시 밖): 먼저 줄이고, 거의 0 이 되면 고리를 바꿈
    const cur = city || (todo.length ? want : null);
    if (cur && mix.city !== cur) {
      ramp(master.gain, 0);
      if (master.gain.value < .002) drop();
      else return;
    }
    if (mix.city && !city && !todo.length && want !== mix.city) { want = mix.city; todo = [...LAYERS]; }
    if (todo.length) {
      // 한 틱에 한 겹만 만듦
      const k = todo.shift(), data = renderLayer(k, want, SND_SR), buf = ctx.createBuffer(1, data.length, SND_SR);
      buf.getChannelData(0).set(data);
      const s = ctx.createBufferSource(), gn = ctx.createGain(); s.buffer = buf; s.loop = true; gn.gain.value = 0;
      s.connect(gn); gn.connect(master); s.start(ctx.currentTime + .05, (LAYERS.indexOf(k) * 1.7) % 8); srcs.push(s); gains[k] = gn;
      if (!todo.length) city = want;
      return;
    }
    if (!mix.city) want = null;
    for (const k of LAYERS) if (gains[k]) ramp(gains[k].gain, mix.gains[k]);
    ramp(master.gain, on && !hidden && city ? MAX_VOL * mix.level : 0);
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
    } else if (master) ramp(master.gain, 0);
    return on;
  }
  return {
    set, tick,
    get on() { return on; },
    // 확인용: 지금 고리 도시와 겹 세기
    state: () => ({ on, city, want, building: todo.length, mix: last }),
  };
}
