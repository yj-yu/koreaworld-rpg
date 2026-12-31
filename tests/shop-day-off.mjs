// 하루 쉬는 가게 (public/props/shop-hours.js DAY_OFF, 전국 1층 가게 셔터): 정기 휴무(일, 월, 화)와 설날, 추석 당일 휴무. 24시간 가게는 쉬지 않음
// Run: node tests/shop-day-off.mjs
import assert from 'node:assert/strict';
const HR = await import('../public/props/shop-hours.js');
const N = 20000, keys = Array.from({ length: N }, (_, i) => (i + 0.5) / N);
const share = (dense, t) => keys.filter(r => HR.closesAt(r, dense, t) === 0).length / N;
const res = {};
for (const dense of [true, false]) {
  const i = dense ? 0 : 1, p = dense ? HR.ALLDAY[0] : HR.ALLDAY[1];
  let sum = 0;
  for (let wd = 0; wd < 7; wd++) {
    globalThis.__game = { weekday: wd };
    const s = share(dense), want = HR.DAY_OFF.weekly[i] * (1 - p) * (HR.DAY_OFF.days.find(d => d[0] === wd)?.[1] || 0);
    assert.ok(Math.abs(s - want) < 0.01, `${dense ? 'downtown' : 'town'} weekday ${wd}: off ${s} vs ${want}`);
    res[(dense ? 'dt' : 'town') + wd] = +s.toFixed(3); sum += s;
  }
  // 정기 휴무 가게는 한 주에 딱 하루
  assert.ok(Math.abs(sum - HR.DAY_OFF.weekly[i] * (1 - p)) < 0.01, 'weekly share');
  for (const r of keys) { if (r >= p) continue; for (let wd = 0; wd < 7; wd++) { globalThis.__game = { weekday: wd }; assert.equal(HR.closesAt(r, dense), Infinity, '24 h stores never take a day off'); } }
}
// 쉬는 가게는 하루 종일 닫힘
globalThis.__game = { weekday: 0 };
const off = keys.find(r => HR.closesAt(r, true) === 0);
for (const h of [9, 10, 12, 15, 20, 23]) assert.ok(!HR.isOpen(h, HR.closesAt(off, true)), 'closed all day');
delete globalThis.__game;
// 2027 추석 당일(9/15, 수) 정오 KST: 도심 약 70 %, 읍내 약 85 % (24시간 가게 빼고) 셔터. 전날(9/14)은 평소 화요일
const chuseok = Date.UTC(2027, 8, 15, 3), eve = Date.UTC(2027, 8, 14, 3);
for (const dense of [true, false]) {
  const i = dense ? 0 : 1, p = dense ? HR.ALLDAY[0] : HR.ALLDAY[1];
  const s = share(dense, chuseok), want = HR.DAY_OFF.lunar[i] * (1 - p);
  assert.ok(Math.abs(s - want) < 0.015, `chuseok ${dense}: ${s} vs ${want}`);
  const e = share(dense, eve), wantE = HR.DAY_OFF.weekly[i] * (1 - p) * HR.DAY_OFF.days.find(d => d[0] === 2)[1];
  assert.ok(Math.abs(e - wantE) < 0.01, `chuseok eve is a plain Tuesday: ${e} vs ${wantE}`);
  res[(dense ? 'dt' : 'town') + 'Chuseok'] = +s.toFixed(3);
}
// 요일 고정(점검용)에는 명절 휴무 없음
globalThis.__game = { weekday: 3 };
assert.equal(share(true, chuseok), 0, 'weekday override ignores holidays');
delete globalThis.__game;
// 같은 시각에 날짜만 변경한다. 실제 shop-fronts와 town-fronts에서 한 가게의 셔터와 유리 수를 센다.
{
  const THREE = await import('three');
  const { nextGameDay, setGameDay } = await import('../public/lib/game-day.js');
  const { make: shops } = await import('../public/props/shop-fronts.js');
  const { make: towns } = await import('../public/props/town-fronts.js');
  const fri = Date.UTC(2026, 5, 12, 3), sunday = fri + 2 * 864e5;
  const real = Date.now;
  try {
    Date.now = () => fri;
    globalThis.__game = { clockH: () => 12 };
    const it = { x: 0, z: 0, y: 0, yaw: 0, s: [1, 1, 1], col: [1, 1, 1], ph: 1 };
    const x = Array.from({ length: 1000 }, (_, i) => i).find(x => HR.closesAt(HR.shopKey({ ...it, x }), true, sunday) === 0);
    assert.ok(Number.isInteger(x)); it.x = x;
    const key = HR.shopKey(it);
    assert.equal(HR.closesAt(key, true, sunday), 0);
    const deps = {
      THREE, lin: c => c, warm() {}, mergeParts: parts => parts[0][0],
      createStreetProps({ geometry, material, onRebuild, onDispose }) {
        const mesh = new THREE.InstancedMesh(geometry, material || new THREE.MeshLambertMaterial(), 8);
        mesh.setColorAt(0, new THREE.Color());
        return { mesh, onRebuild, update() {}, dispose: onDispose };
      }
    };
    const o = { scene: new THREE.Scene(), coll: {}, streamer: { mats: {} }, shopFrontsPed: null };
    const shop = shops(deps).create(o), town = towns(deps).create(o);
    shop.onRebuild([{ ...it, t: 1 }]);
    town.onRebuild([{ ...it, t: 0, ph: 2, st: true }]);
    const state = () => {
      shop.update(1 / 60); town.update(1 / 60);
      return [shop.meshes[1].count, town.mesh.count];
    };
    assert.deepEqual(state(), [0, 1]);
    const version = shop.meshes[1].instanceMatrix.version;
    assert.deepEqual(state(), [0, 1]);
    assert.equal(shop.meshes[1].instanceMatrix.version, version, '같은 날 같은 15분 구간에는 다시 그리지 않는다');
    nextGameDay();
    assert.deepEqual(state(), [0, 1]);
    nextGameDay();
    assert.deepEqual(state(), [1, 0], '같은 정오에도 일요일에는 셔터를 내리고 유리를 숨긴다');
    assert.ok(HR.dayOff(key, true));
    assert.equal(HR.closingTimes([it], () => true).get(it), 0);
    assert.ok(HR.closesAt(key, true, fri) > 12, '명시한 날짜 보존');
    __game.online = { hour: 12 };
    assert.deepEqual(state(), [0, 1]);
    shop.dispose(); town.dispose();
  } finally {
    Date.now = real;
    setGameDay(null, true);
    delete globalThis.__game;
  }
}
console.log('[PASS] shop-day-off', JSON.stringify(res));
