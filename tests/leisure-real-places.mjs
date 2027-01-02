// 11차 비평: 깃든 시민의 동네 여가가 실제 장소로, 직접 모는 차의 시계가 실제 이동 시간으로
//   산책, 운동, 반려견 산책: 지어낸 "어느 동네" 점 대신 실제 공원 (public/data/npc/parks.json, 유치거리 생활권)
//   카페에서 휴식: 그 자리 둘레의 지금 문을 연 실제 카페 간판
//   직접 모는 차, 자전거: 굴러가는 동안 벽시계 그대로 (10 km를 시속 30 km로 20분)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

globalThis.document = { baseURI: 'http://x/' };
const P = await import('../public/npc/leisure-places.js');
const { nearLeisure } = await import('../public/npc/npc-ui.js');
const L = await import('../public/npc/daily-life.js');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// 1. 자료: 굽기 결과가 원본과 맞고, 이름은 한글, 서울 둘레 안, 금지 문장부호 없음
execFileSync('node', ['scripts/bake-npc-parks.mjs', '--check']);
const parks = J('public/data/npc/parks.json').parks;
assert.ok(parks.length > 1500, 'parks ' + parks.length);
for (const [n, la, lo, a] of parks) { assert.match(n, /[가-힣]/); assert.doesNotMatch(n, /[\u2014\u2013\u00b7]/); assert.ok(la > 37.42 && la < 37.71 && lo > 126.76 && lo < 127.19 && a >= 400, n); }

// 2. 유치거리와 도착 반지름
assert.deepEqual([900, 12000, 40000, 5e5].map(a => P.catchment(a)), [250, 500, 1000, 2000]);
assert.equal(P.catchment(5e5, 1000), 1000);
assert.equal(P.arriveR(900), 45); assert.equal(P.arriveR(6e5), 200);

// 3. 공원 고르기: 보라매공원 옆에 사는 사람은 보라매공원, 한 사람은 늘 같은 곳, 달리기는 근린공원 크기에서만
assert.equal(P.parkFor({ lat: 37.49, lon: 126.92 }, 2000), null, 'no parks before the table is set');
P.setParks(parks);
const home = { lat: 37.4905, lon: 126.9245, label: '동작구 신대방동 12층' };
const bp = P.parkFor(home, 2000, 'u1');
assert.match(bp.label, /보라매/, bp.label);
assert.deepEqual(P.parkFor(home, 2000, 'u1'), bp);
assert.ok(bp.r >= 45 && bp.r <= 200 && bp.park === 1);
// 서울 시민 표본 전체: 집에서 걸어갈 거리 안의 실제 공원
const cz = J('public/data/npc/seoul-citizens.json').citizens, ds = [], runs = [];
let none = 0, small = 0;
for (const c of cz) {
  const lim = c.age >= 75 ? 1000 : 2000, h = c.anchors.home, p = P.parkFor(h, lim, c.uuid), r = P.parkFor(h, lim, c.uuid, 'exercise_run');
  if (!p) { none++; continue; }
  const d = Math.hypot((p.lat - h.lat) * 111e3, (p.lon - h.lon) * 88.4e3);
  assert.ok(d - Math.sqrt(p.area / Math.PI) <= lim, c.displayName + ' ' + p.label + ' ' + d);
  ds.push(d); if (r) { runs.push(r.area); if (r.area < 1e4) small++; }
}
ds.sort((a, b) => a - b);
const med = ds[ds.length >> 1];
assert.ok(none <= cz.length * .05, 'citizens without a park in walking range ' + none);
assert.ok(med < 700, 'median walk to the park ' + med);
assert.ok(small <= runs.length * .25, 'runs in pocket parks ' + small + '/' + runs.length);

// 4. nearLeisure: 기록된 여가 장소가 걸어갈 거리 밖이면 실제 공원, 안이면 기록 그대로, 카페와 담소는 이제까지처럼 동네 자리
{
  const far = { lat: 37.5759, lon: 126.9769, label: '광화문, 경복궁' }, n = { uuid: 'u1', age: 40, anchors: { home, leisure: far } };
  const a = nearLeisure(n, 'park_leisure', far, null, {});
  assert.equal(a.park, 1); assert.match(a.label, /공원|숲|마당|동산|정원/); assert.ok(!a.est);
  const memo = {}; assert.equal(nearLeisure(n, 'dog_walk', far, null, memo), nearLeisure(n, 'dog_walk', far, null, memo), 'memo keeps one object per slot');
  const c = nearLeisure(n, 'social_chat', far, null, {}); assert.equal(c.est, 1); assert.match(c.label, /동네$/);
  const near = { lat: home.lat + .004, lon: home.lon, label: '가까운 곳' };
  assert.equal(nearLeisure({ ...n, anchors: { home, leisure: near } }, 'park_leisure', near, null, {}), near);
  P.setParks(null);
  const e = nearLeisure(n, 'park_leisure', far, null, {}); assert.equal(e.est, 1, 'estimated spot until the park table arrives');
  P.setParks(parks);
}

// 4b. 공원에 나갈 만한 날씨와 시각 (parkOk): 폭염, 한파는 기상청 주의보 기준, 비와 눈, 한밤의 동네 공원. 평소에는 그대로 간다
{
  const ok = o => P.parkOk({ act: 'park_leisure', hour: 15, area: 2e4, name: '신림근린공원', ...o });
  for (const act of ['park_leisure', 'dog_walk', 'exercise_run', 'night_fountain']) assert.equal(ok({ act, tempC: 18 }), '', act + ' on a mild afternoon');
  assert.equal(ok({}), '', 'unknown weather does not keep people in');
  assert.equal(ok({ tempC: 33 }), 'heat'); assert.equal(ok({ tempC: 32.9 }), '');
  assert.equal(ok({ tempC: -12 }), 'cold'); assert.equal(ok({ tempC: -11.9 }), '');
  assert.equal(ok({ rain: true }), 'rain', 'rain of unknown strength'); assert.equal(ok({ rain: true, mm: 6, act: 'dog_walk' }), 'rain');
  assert.equal(ok({ rain: true, mm: .4, act: 'dog_walk', u: .9 }), '', 'the dog still goes out in a drizzle');
  assert.equal(ok({ rain: true, mm: .4, u: .2 }), ''); assert.equal(ok({ rain: true, mm: .4, u: .7 }), 'rain');
  assert.equal(ok({ snow: true, act: 'exercise_run' }), 'snow'); assert.equal(ok({ snow: true }), ''); assert.equal(ok({ snow: true, snowCm: 2 }), 'snow');
  for (const hour of [23, 0, 2.5, 4.9, 24.5]) assert.equal(ok({ hour }), 'night', 'small park at ' + hour);
  for (const hour of [5, 6, 21, 22.9]) assert.equal(ok({ hour }), '', 'small park at ' + hour);
  assert.equal(ok({ hour: 0, area: 1424389, name: '여의도한강공원' }), '', 'night run by the Han');
  assert.equal(ok({ hour: 0, area: 16220, name: '반포한강공원' }), '', 'a small Hangang park piece by name');
  assert.equal(ok({ hour: 0, area: 4e5, name: '보라매공원' }), '', 'large park at night');
  assert.equal(ok({ hour: 0, area: null, name: '관악구 동네' }), 'night'); assert.equal(ok({ hour: 0, act: 'night_fountain' }), '');
  assert.equal(ok({ hour: 0, area: 1424389, name: '여의도한강공원', rain: true }), 'rain', 'weather still counts at a large park');
  // 같은 사람, 같은 날은 같은 답. 약한 비에는 절반쯤 나간다
  assert.equal(P.parkDice('u1', '2027-01-02', 'park_leisure'), P.parkDice('u1', '2027-01-02', 'park_leisure'));
  const go = cz.filter(c => !P.parkOk({ hour: 15, rain: true, mm: .4, u: P.parkDice(c.uuid, '2027-01-02', 'park_leisure') })).length;
  assert.ok(go > cz.length * .35 && go < cz.length * .65, 'drizzle walkers ' + go + '/' + cz.length);
  // 날씨 읽기: 실황이 아니면 강수량을 모른다, 체감온도 먼저
  assert.deepEqual(P.parkWx({ mode: 'rain', liveOn: true, feelsC: 21, liveData: { precipMm: .2, tempC: 19 } }), { rain: true, snow: false, mm: .2, snowCm: null, tempC: 21 });
  assert.deepEqual(P.parkWx({ mode: 'rain', liveData: { precipMm: .2 } }), { rain: true, snow: false, mm: null, snowCm: null, tempC: null });
  assert.deepEqual(P.parkWx({ mode: 'clear', liveOn: true, liveData: { precipMm: 0, tempC: 34 } }, true), { rain: true, snow: false, mm: null, snowCm: null, tempC: 34 });
  assert.deepEqual(P.parkWx(undefined), { rain: false, snow: false, mm: null, snowCm: null, tempC: null });
  for (const k of ['rain', 'snow', 'heat', 'cold', 'night']) assert.match(P.PARK_WHY[k], /집에서:$/);
  // 밤 23시 ~ 5시에 갈 수 있는 공원이 있는 시민 (참고 수치)
  globalThis.__night = cz.filter(c => { const p = P.parkFor(c.anchors.home, c.age >= 75 ? 1000 : 2000, c.uuid, 'exercise_run'); return p && !P.parkOk({ act: 'exercise_run', hour: 0, area: p.area, name: p.label }); }).length;
}

// 5. 카페: 실제 청크 가게 목록에서, 문 연 곳만, 한 사람은 같은 단골
{
  assert.equal(P.cafeNear(0, 0, 14, 'u1', () => []), undefined, 'waits for the shop rules');
  P.setShopRules(J('public/data/city-interact.json'));
  assert.equal(P.shopKind('스타벅스 신림점', 0), 'cafe'); assert.notEqual(P.shopKind('김밥천국', 0), 'cafe');
  const files = fs.readdirSync('public/chunks').filter(f => /^s_-?\d+_-?\d+\.json$/.test(f));
  let tried = 0, found = 0, shut = 0;
  for (const f of files.filter((_, i) => i % 40 === 0)) {
    const [, tx, tz] = f.match(/^s_(-?\d+)_(-?\d+)/).map(Number), rows = J('public/chunks/' + f);
    if (!rows.some(r => P.shopKind(r[4], r[3]) === 'cafe')) continue;
    const at = (x, z) => (x === tx && z === tz ? rows : []), cx = tx * 500 + 250, cz2 = tz * 500 + 250, t = Date.parse('2026-12-16T05:00:00Z'); // 수요일 14시
    const c = P.cafeNear(cx, cz2, 14, 'u1', at, t); tried++;
    if (!c) continue; found++;
    assert.equal(P.shopKind(c.label, rows.find(r => r[4] === c.label)[3]), 'cafe');
    assert.ok(Math.hypot(c.x - cx, c.z - cz2) <= P.CAFE_R);
    assert.deepEqual(P.cafeNear(cx, cz2, 14, 'u1', at, t), c);
    if (!P.cafeNear(cx, cz2, 4, 'u1', at, t)) shut++;
    assert.equal(P.cafeNear(cx, cz2, 14, 'u1', (x, z) => (x === tx && z === tz ? rows : null), t), undefined, 'waits while a neighbour chunk is loading');
  }
  assert.ok(tried >= 10 && found >= tried * .8, `cafes found ${found}/${tried}`);
  assert.ok(shut >= found * .5, `most cafes are shut at 4 am: ${shut}/${found}`);
  // 12차: 점심은 밥집, 장보기는 편의점이나 마트 같은 가게로 (같은 고르기)
  let meals = 0, errands = 0, n2 = 0;
  for (const f of files.filter((_, i) => i % 40 === 7)) {
    const [, tx, tz] = f.match(/^s_(-?\d+)_(-?\d+)/).map(Number), rows = J('public/chunks/' + f); if (rows.length < 30) continue;
    const at = (x, z) => (x === tx && z === tz ? rows : []), t = Date.parse('2026-12-16T03:30:00Z'); n2++;
    const m = P.shopNear(tx * 500 + 250, tz * 500 + 250, 12.5, 'u1', at, P.PLAN_KINDS.lunch_local, t), e = P.shopNear(tx * 500 + 250, tz * 500 + 250, 12.5, 'u1', at, P.PLAN_KINDS.errand_shop, t);
    if (m) { meals++; assert.ok(P.PLAN_KINDS.lunch_local.includes(m.kind) && m.kind === P.shopKind(m.label, rows.find(r => r[4] === m.label)[3])); }
    if (e) { errands++; assert.ok(P.PLAN_KINDS.errand_shop.includes(e.kind)); }
  }
  assert.ok(n2 >= 10 && meals >= n2 * .9 && errands >= n2 * .7, `lunch ${meals}/${n2}, errands ${errands}/${n2}`);
  globalThis.__cafe = [tried, found, shut, meals, errands, n2];
}

// 6. 시계: 직접 모는 차와 자전거는 굴러가는 동안 벽시계 그대로, 서 있으면 90초에 1시간, 순간이동은 아님
const drive = (kmh, km, dt = 1 / 30, stopS = 0) => {
  const S = { simClockH: 10 }; let x = 0; L.lifeHour(S, 0, () => 10, 0, 0, 'drive');
  while (x < km * 1000) { x += kmh / 3.6 * dt; L.lifeHour(S, dt, () => 10, x, 0, 'drive'); }
  for (let t = 0; t < stopS; t += dt) L.lifeHour(S, dt, () => 10, x, 0, 'drive');
  return (S.simClockH - 10) * 60;
};
const car = drive(30, 10), bike = drive(15, 3), fast = drive(100, 10), slowFrame = drive(50, 5, .9), red = drive(30, 1, 1 / 30, 45) - drive(30, 1);
assert.ok(Math.abs(car - 20) < .3, 'car 10 km at 30 km/h min ' + car);
assert.ok(Math.abs(bike - 12) < .3, 'bike 3 km at 15 km/h min ' + bike);
assert.ok(Math.abs(fast - 6) < .2, 'expressway 10 km at 100 km/h min ' + fast);
assert.ok(Math.abs(slowFrame - 6) < .3, 'slow frames keep the same travel time ' + slowFrame);
assert.ok(Math.abs(red - 30) < 1, '45 s at a red light keeps the old 90 s per hour ' + red);
{ const S = { simClockH: 10 }; L.lifeHour(S, .1, () => 10, 0, 0, 'drive'); L.lifeHour(S, .1, () => 10, 5000, 0, 'drive'); assert.ok((S.simClockH - 10) * 60 < .2, 'a teleport is not driven'); }
const ui = fs.readFileSync('public/npc/npc-ui.js', 'utf8');
assert.match(ui, /how = lifeTravel\(st, .*?\.riding, g0\?\.fleet\?\.isAircraft\)/);
assert.match(ui, /lifeHour\(S, dt, effH, px, pz, how\)/);
for (const [mode, extra, passenger, aircraft, how] of [
  ['walk', {}, false, false, 'walk'], ['walk', { bike: true }, false, false, 'drive'],
  ['walk', { seat: true }, false, false, ''], ['walk', { inCar: true }, false, false, ''],
  ['drive', {}, false, false, 'drive'], ['drive', {}, false, true, ''],
  ['fly', {}, false, false, ''], ['walk', {}, true, false, 'bus'],
  ['drive', {}, true, true, 'bus']
]) assert.equal(L.lifeTravel({ mode, ...extra }, passenger, aircraft), how);
assert.match(ui, /d <= \(an\.r \|\| 45\)/); assert.match(ui, /!rest && goalFor\(b, an0, h, px, pz\)/);
assert.match(ui, /LG\.track\(life\.sg, act,/);
assert.match(ui, /parkOk\(\{ act: b\[2\], hour: h, \.\.\.parkWx\(g\?\.weather, effW\(\) === NK\[26\]\)/); assert.match(ui, /const an0 = stay \|\| an1/);

console.log(`[PASS] real leisure places: ${parks.length} parks, ${cz.length - none}/${cz.length} citizens have one in walking range (median ${Math.round(med)} m), Boramae resident goes to ${bp.label}; cafes ${globalThis.__cafe[1]}/${globalThis.__cafe[0]} sampled blocks (${globalThis.__cafe[2]} shut at 4 am), lunch ${globalThis.__cafe[3]} and errands ${globalThis.__cafe[4]} of ${globalThis.__cafe[5]}; car 10 km at 30 km/h ${car.toFixed(1)} min, bike 3 km ${bike.toFixed(1)} min; park weather and night rule ok, ${globalThis.__night}/${cz.length} citizens can still run in their park at midnight`);
