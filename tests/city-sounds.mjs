// 광역시 거리 소리(public/journey/city-sounds-core.js, city-sounds.js, ui/menu.js 설정 snd): 녹음 없는 합성 고리, 기본 꺼짐.
// 소리 자리는 기존 자료(food-data 시장, city-data 철도역, 이름에 항,부두,해수욕장,어시장)만. 가짜 AudioContext 로 실제 재생 모듈을 돌려 봄
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const C = await import('../public/journey/city-sounds-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js'), { FOOD_DATA } = await import('../public/journey/food-data.js');
const { createCityCore } = await import('../public/journey/city-core.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 자리: 자료에서만
const M = C.buildSoundMap(CITY_DATA, FOOD_DATA, toXZ);
assert.deepEqual(Object.keys(M), C.SND_CITIES);
for (const id of C.SND_CITIES) assert.ok(M[id].markets.length >= 2 && M[id].stations.length >= 2, id);
assert.deepEqual(M['부산'].ports.map(p => p[2]), ['부산 해운대해수욕장']);
assert.deepEqual(M['인천'].ports.map(p => p[2]), ['연안부두 어시장'], 'airport is not a port');
assert.ok(!C.PORT_RE.test('인천국제공항 제1터미널') && C.PORT_RE.test('울릉도 도동항') && C.PORT_RE.test('연안부두 어시장'));
for (const id of ['대구', '광주', '대전', '울산']) assert.equal(M[id].ports.length, 0, id);
for (const [id, p] of Object.entries(C.SND_PROFILE)) if (!M[id].ports.length) assert.equal(p.gull, 0, 'no guessed gulls: ' + id);

// 2. 섞기
const core = createCityCore(CITY_DATA, toXZ, {}, FOOD_DATA), cityOf = (x, z) => core.cityAt(x, z)?.id || null;
const [hx, hz] = M['부산'].ports[0], [mx, mz] = M['대구'].markets[0];
assert.equal(cityOf(hx, hz), '부산'); assert.equal(cityOf(mx, mz), '대구');
const busan = C.mixAt(M, '부산', hx, hz), daegu = C.mixAt(M, '대구', mx, mz);
assert.equal(busan.level, 1); assert.ok(busan.gains.gulls > .9, 'gulls on Haeundae beach');
assert.equal(daegu.gains.gulls, 0); assert.ok(daegu.gains.market > .9, 'market murmur at the market');
assert.equal(C.mixAt(M, '대구', mx + C.MARKET_R + 10, mz).gains.market, 0, 'market fades within its radius');
assert.ok(C.mixAt(M, '부산', hx + 1200, hz).gains.gulls < .3);
assert.ok(C.mixAt(M, '대구', mx, mz, { tod: 'night' }).gains.market < .25, 'markets quiet at night');
assert.ok(C.mixAt(M, '부산', hx, hz, { wx: 'rain' }).gains.gulls < .35);
assert.equal(C.mixAt(M, '부산', hx, hz, { mode: 'drive' }).level, .35);
assert.equal(C.mixAt(M, '부산', hx, hz, { mode: 'fly', alt: 60 }).level, 0);
assert.equal(C.mixAt(M, null, 0, 0).city, null, 'Seoul and other places: silent');
assert.equal(cityOf(0, 0), null);
for (const id of C.SND_CITIES) for (const v of Object.values(C.mixAt(M, id, ...M[id].stations[0].slice(0, 2)).gains)) assert.ok(v >= 0 && v <= 1);

// 3. 고리: 도시마다 같은 소리(씨앗), 도시끼리 다름, 넘침 없음, 이음매 매끄러움
const N = C.LOOP_S * C.SND_SR;
for (const k of C.LAYERS) {
  const a = C.renderLayer(k, '부산'), b = C.renderLayer(k, '부산'), c = C.renderLayer(k, '광주');
  assert.equal(a.length, N); assert.deepEqual(a, b, 'same loop for the same city');
  assert.ok(a.some((v, i) => v !== c[i]), 'cities differ: ' + k);
  let pk = 0, ss = 0, dmax = 0; for (let i = 0; i < N; i++) { assert.ok(Number.isFinite(a[i])); pk = Math.max(pk, Math.abs(a[i])); ss += a[i] * a[i]; if (i) dmax = Math.max(dmax, Math.abs(a[i] - a[i - 1])); }
  assert.ok(pk <= .9 + 1e-6 && pk > .5, k + ' peak ' + pk); assert.ok(Math.sqrt(ss / N) > .03, k + ' audible');
  assert.ok(Math.abs(a[N - 1] - a[0]) <= Math.max(.05, dmax), k + ' loop seam');
}
assert.throws(() => C.renderLayer('siren', '부산'));

// 50 ms 구간에서 이웃 표본의 합과 차로 저역과 고역의 세기를 나눠 본다.
// 한 음절 포락선으로 전 대역을 여닫으면 두 세기가 거의 같이 변한다.
for (const id of C.SND_CITIES) {
  const samples = C.renderLayer('market', id), block = Math.round(C.SND_SR / 20);
  const lo = [], hi = [];
  for (let i = 0; i + block <= samples.length; i += block) {
    let a = 0, b = 0;
    for (let j = i + 1; j < i + block; j++) {
      a += (samples[j] + samples[j - 1]) ** 2;
      b += (samples[j] - samples[j - 1]) ** 2;
    }
    lo.push(Math.sqrt(a)); hi.push(Math.sqrt(b));
  }
  const center = x => { const avg = x.reduce((s, v) => s + v, 0) / x.length; return x.map(v => v - avg); };
  const dot = (x, y) => x.reduce((s, v, i) => s + v * y[i], 0);
  const a = center(lo), b = center(hi), corr = dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  assert.ok(Math.abs(corr) < .93, id + ' market bands pulse together: ' + corr);
}

// 4. 재생 모듈: 가짜 AudioContext
const made = [], stopped = [];
const ramps = [];
const param = v => ({ value: v, setTargetAtTime(x) { this.value = x; ramps.push(x); } });
class FakeAC {
  constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; this.sampleRate = 48000; }
  createGain() { return { gain: param(1), connect() {}, disconnect() {} }; }
  createBuffer(ch, n, sr) { const d = new Float32Array(n); return { length: n, sampleRate: sr, getChannelData: () => d }; }
  createBufferSource() { const s = { loop: false, start() { made.push(s); }, stop() { stopped.push(s); }, connect() {}, disconnect() {} }; return s; }
  resume() { this.state = 'running'; return Promise.resolve(); }
}
let tmr = null, cleared = 0;
globalThis.setInterval = f => (tmr = f, 1); globalThis.clearInterval = () => { cleared++; tmr = null; };
const interact = { inside: false }, weather = { mode: 'clear' };
const doc = { hidden: false }, P = { x: hx, y: 0, z: hz }, st = { mode: 'walk' }, game = () => ({ env: { tod: 'noon' }, weather, interact, heightAt: () => 0 });
delete globalThis.__koopAC;
const { createCitySounds } = await import('../public/journey/city-sounds.js');
const S = createCitySounds({ P, st, toXZ, game, AC: FakeAC, doc });
const ticks = n => { for (let i = 0; i < n; i++) tmr?.(); };
assert.equal(S.set(true), true); assert.ok(tmr, 'ticks every 0.5 s while on');
assert.ok(globalThis.__koopAC instanceof FakeAC, 'shares the one audio context');
ticks(5);
assert.equal(S.state().city, '부산'); assert.equal(made.length, 4, 'four loops, one built per tick');
assert.ok(made.every(s => s.loop && s.buffer.length === N && s.buffer.sampleRate === C.SND_SR));
ramps.length = 0;
ticks(20); assert.deepEqual(ramps, [], 'no duplicate fades at rest');
interact.inside = true; ticks(3);
assert.equal(ramps.length, 1); assert.ok(ramps[0] > 0 && ramps[0] < C.MAX_VOL);
doc.hidden = true; ticks(2); assert.equal(ramps.at(-1), 0);
doc.hidden = false; ticks(2); assert.equal(ramps.at(-1), ramps[0]);
interact.inside = false; ticks(3); assert.equal(ramps.at(-1), C.MAX_VOL);
assert.equal(ramps.length, 4, 'only master changes on entry, hide, show and exit');
weather.mode = 'rain'; ticks(1);
const wetRamps = ramps.length;
assert.ok(wetRamps > 4 && S.state().mix.gains.gulls < .35);
ticks(10); assert.equal(ramps.length, wetRamps);
weather.mode = 'clear'; ticks(1); assert.ok(ramps.length > wetRamps);
assert.equal(made.length, 4, 'no new loops for room or weather changes');
// 대구 시장으로: 줄이고 바꿈
P.x = mx; P.z = mz; ticks(8);
assert.equal(S.state().city, '대구'); assert.equal(stopped.length, 4, 'Busan loops stopped'); assert.equal(made.length, 8);
assert.equal(S.state().mix.gains.gulls, 0); assert.ok(S.state().mix.gains.market > .9);
// 서울(도시 밖): 멈춤
P.x = 0; P.z = 0; ticks(3);
assert.equal(S.state().city, null); assert.equal(stopped.length, 8);
// 다시 대구: 다시 만듦
P.x = mx; P.z = mz; ticks(6); assert.equal(S.state().city, '대구'); assert.equal(made.length, 12);
// 탭 숨김, 끄기
doc.hidden = true; ticks(1); doc.hidden = false;
S.set(false); ticks(8);
assert.equal(S.state().city, null); assert.equal(stopped.length, 12); assert.equal(tmr, null, 'clock stops when off'); assert.ok(cleared >= 1);
// 자동 재생 막힘: 첫 클릭,키에서 깨움
const added = []; globalThis.addEventListener = (t, f, o) => added.push([t, o?.once]);
globalThis.__koopAC.state = 'suspended'; globalThis.__koopAC.resume = function () { return Promise.resolve(); };
S.set(true); assert.deepEqual(added.map(a => a[0]).sort(), ['keydown', 'pointerdown']); assert.ok(added.every(a => a[1]));
S.set(false); ticks(8);
// 소리가 없으면(AudioContext 없음) 조용히 넘어감
assert.equal(createCitySounds({ P, st, toXZ, game, AC: null, doc }).set(true), false);

// 5. 설정: 기본 꺼짐, 켤 때만 불러옴, 기본값으로 되돌리면 꺼짐
const menu = rd('public/ui/menu.js'), html = rd('index.html'), en = JSON.parse(rd('public/i18n/en.json'));
const defaults = menu.match(/\bconst DEF\s*=\s*\{([^}]*)\}/)?.[1] ?? '';
assert.match(defaults, /\btips:\s*1\s*(?:,|$)/);
assert.match(defaults, /\bguide:\s*0\s*(?:,|$)/);
assert.match(defaults, /\bplaces:\s*\[\]\s*(?:,|$)/);
assert.deepEqual([...defaults.matchAll(/\bsnd:\s*([^,]+)/g)].map(m => m[1].trim()), ['0'], 'off by default');
assert.match(menu, /Object\.assign\(s,\s*\{\s*\.\.\.DEF\b(?![^}]*\bsnd:)[^}]*\}\)/, 'reset restores the sound default');
assert.ok(menu.includes("if (s.snd || sndP) (sndP ||= import('../journey/city-sounds.js')"), 'loaded only when switched on');
// The accessibility label must name the sound toggle itself.
const soundButton = html.match(/<button\b[^>]*\bdata-g="snd"[^>]*>/)?.[0];
const labelId = soundButton?.match(/\baria-labelledby="([^"]+)"/)?.[1];
assert.ok(labelId && html.includes(`<b id="${labelId}">도시 거리 소리</b>`), 'city sound switch has the right label');
assert.equal(en['도시 거리 소리'], 'City street sounds');
assert.ok(en['광역시에서 시장 웅성임/갈매기/버스 소리를 작게 (녹음 없는 합성음)'].includes('no recordings'));
// 녹음,외부 소리 파일 없음
for (const f of ['public/journey/city-sounds.js', 'public/journey/city-sounds-core.js']) {
  const s = rd(f); assert.ok(!/\.(mp3|ogg|wav|m4a|flac)\b|fetch\(|decodeAudioData/.test(s), f); assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
}
assert.ok(C.MAX_VOL <= .06, 'low volume');

console.log(`[PASS] city sounds: 6 metro cities, synthesized ${C.LOOP_S} s loops (street, market murmur, gull-like calls, bus hiss), places only from data (markets, stations; gulls only at Haeundae beach and Yeonan pier, not the airport, none guessed for Ulsan); market fades within ${C.MARKET_R} m, quiet at night and in rain, low in a car, gone above 40 m; engine with a fake AudioContext builds one layer per tick, swaps loops between cities, stops outside metros, off by default and stops its clock when switched off`);
