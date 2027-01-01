// 종교 명절 거리 (public/npc/npc-places.js holyDay): 성탄 전야 밤, 성탄절 낮엔 교회와 성당, 부처님오신날엔 절 앞 무리가 평일이어도 모든 곳에 하나 더 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { create, holyDay } from '../public/npc/npc-places.js';
const K = (s, h) => Date.parse(s + 'T00:00Z') + (h - 9) * 3600e3; // KST s 날 h시
assert.deepEqual(holyDay(K('2026-12-24', 20)), { k: 0, w: [19, 24] });
assert.deepEqual(holyDay(K('2026-12-25', 11)), { k: 0, w: [9.5, 14] });
assert.deepEqual(holyDay(K('2026-05-24', 11)), { k: 1, w: [9, 21] }, '2026 부처님오신날(일)');
assert.equal(holyDay(K('2026-05-25', 11)), null, '대체공휴일은 아님');
assert.deepEqual(holyDay(K('2027-05-13', 11)), { k: 1, w: [9, 21] }, '2027 부처님오신날');
assert.equal(holyDay(K('2026-12-16', 11)), null);
const P = JSON.parse(fs.readFileSync('public/data/npc/places.json', 'utf8')), C = P.ch;
const at = k => { for (let i = 0; i < C.length; i += 3) if (C[i + 2] === k) return [((C[i + 1] + 12676000) / 1e5 - 126.98) * 88000, (37.57 - (C[i] + 3742000) / 1e5) * 111000]; };
let T = 0;
const L = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX: lo => (lo - 126.98) * 88000, toZ: la => (37.57 - la) * 111000, ar: [], ok: () => true, scene: new THREE.Scene(), THREE, now: () => new Date(T) });
const n = (k, s, h, we) => { T = K(s, h); const [x, z] = at(k); return L.ex(x, z, h, false, we).filter(o => o.i.startsWith('ch:')).length; };
// 평일 성탄 전야 밤(2026-12-24 목): 교회 앞 무리, 절은 없음. 평소 평일 밤엔 없음
assert.ok(n(0, '2026-12-24', 20.5, false) > 0, '성탄 전야 밤 교회');
assert.equal(n(1, '2026-12-24', 20.5, false), 0, '전야 절은 평소대로');
assert.equal(n(0, '2026-12-17', 20.5, false), 0, '평일 밤엔 없음');
// 성탄절 낮은 쉬는 날: 평소 주말보다 많음
const xm = n(0, '2026-12-25', 11, true), su = n(0, '2026-12-20', 11, true);
assert.equal(n(0, '2026-12-19', 11, true), 0, '토요일엔 교회 앞 주일 무리 없음'); assert.equal(n(1, '2026-12-19', 11, true), n(1, '2026-12-20', 11, true), '절은 토요일도 일요일과 같음');
assert.ok(xm > su, `성탄절 ${xm} > 주일 ${su}`);
// 부처님오신날 저녁 연등 시간 절 앞 (평소 주말 절은 16시까지)
assert.ok(n(1, '2026-05-24', 19, true) > 0, '부처님오신날 저녁 절');
assert.equal(n(1, '2026-05-31', 19, true), 0, '평소 주말 저녁 절은 없음');
assert.ok(n(1, '2026-05-24', 11, true) > n(1, '2026-05-31', 11, true), '부처님오신날 낮 더 많음');
// 지방(places.json ch 없음): church-lights 십자탑 자리(scene.userData.churches)와 전국 절 목록(TEMPLES)으로도 무리가 선다
{
  const sc = new THREE.Scene(), toX = lo => (lo - 126.98) * 88000, toZ = la => (37.57 - la) * 111000;
  const R = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, ar: [], ok: () => true, scene: sc, THREE, now: () => new Date(T) });
  const { TEMPLES } = await import('../public/journey/bell-core.js');
  const far = TEMPLES.find(([, , la]) => la < 36); // 서울에서 먼 절
  const tx = toX(far[3]), tz = toZ(far[2]), cx = toX(127.385), cz = toZ(36.351); // 대전 둔산 십자탑(가짜 자리)
  sc.userData.churches = [[cx, cz], [cx + 10, cz]];
  const m = (x, z, s, h, we, pre) => { T = K(s, h); return R.ex(x, z, h, false, we).filter(o => o.i.startsWith('ch:') && (pre ? o.i.startsWith('ch:' + pre) : true)).length; };
  const ch = m(cx, cz, '2026-12-24', 20.5, false), cs = m(cx, cz, '2026-12-17', 20.5, false), tp = m(tx, tz, '2026-05-24', 19, true), tn = m(tx, tz, '2026-05-31', 19, true);
  console.log('[info] regional', { church: ch, weekday: cs, temple: tp, normal: tn, temple0: far[1] });
  assert.ok(ch > 0, '지방 십자탑 자리: 성탄 전야 무리'); assert.equal(cs, 0, '평일 밤엔 없음');
  assert.ok(tp > 0, '지방 절(TEMPLES): 부처님오신날 저녁 무리'); assert.equal(tn, 0, '평소 주말 저녁엔 없음');
  T = K('2026-12-24', 20.5); const ids = new Set(R.ex(cx, cz, 20.5, false, false).filter(o => o.i.startsWith('ch:')).map(o => o.i.split(':')[1]));
  assert.equal(ids.size, 1, '10 m 떨어진 두 탑은 한 곳으로');
  R.dispose?.();
}
L.dispose?.();
console.log('[PASS] holy-days', { xm, su });
// 지방: 부처님오신날 9~21시 절(bell-core TEMPLES) 250 m 안 거리 사람 2.5배, 산속 절도 최소 인원
{
  const { createRegionalCrowd, buddhaDay, TEMPLE_HOL, TEMPLE_FLOOR } = await import('../public/npc/regional-crowd.js');
  const { isBuddhaDay } = await import('../public/lib/kr-holidays.js');
  assert.equal(isBuddhaDay(K('2026-05-24', 11)), true); assert.equal(isBuddhaDay(K('2026-05-25', 11)), false);
  const toXZ = (la, lo) => [(lo - 127) * 88000, (36 - la) * 111000], C = createRegionalCrowd({ markets: [], sido: () => null }, toXZ);
  const [x, z] = toXZ(35.78993, 129.33127), [fx, fz] = toXZ(35.70, 129.20);
  const old = globalThis.__game;
  try {
    globalThis.__game = { buddhaDay: false }; const a = C.at(x, z, 11, 24, 0), aF = C.floorAt(x, z, 11, true);
    globalThis.__game = { buddhaDay: true }; const b = C.at(x, z, 11, 24, 0), bF = C.floorAt(x, z, 11, true), far = C.at(fx, fz, 11, 24, 0), late = C.at(x, z, 22, 24, 0);
    assert.equal(b.temple, '불국사'); assert.ok(Math.abs(b.f / a.f - TEMPLE_HOL) < 1e-9, `불국사 ${a.f} -> ${b.f}`); assert.ok(b.cap(40) > a.cap(40));
    assert.equal(bF, Math.max(aF, TEMPLE_FLOOR)); assert.equal(far.temple, null); assert.equal(late.temple, null, '21시 뒤 없음');
    globalThis.__game = { weekday: 0 }; assert.equal(buddhaDay(K('2026-05-24', 11)), false, '요일 고정 시험엔 꺼짐');
    globalThis.__game = undefined; assert.equal(buddhaDay(K('2026-05-24', 11)), true);
  } finally { globalThis.__game = old; }
  console.log('[PASS] holy-days regional temples');
}
// 지방: 교회 자리(church-lights scene.userData.churches) 120 m 안 일요일 예배 시간 1.3배, 성탄 전야 밤, 성탄절 낮 1.8배
{
  const { createRegionalCrowd, CHURCH_HOL, CHURCH_SUN_K, CHURCH_CAP } = await import('../public/npc/regional-crowd.js');
  const toXZ = (la, lo) => [(lo - 127) * 88000, (36 - la) * 111000];
  let ch = [[1000, 2000]];
  const C = createRegionalCrowd({ markets: [], sido: () => null, churches: () => ch }, toXZ), N = createRegionalCrowd({ markets: [], sido: () => null }, toXZ);
  const old = globalThis.__game;
  try {
    globalThis.__game = { holy: null, buddhaDay: false };
    const sun = C.at(1050, 2000, 11, 24, 0), base = N.at(1050, 2000, 11, 24, 0), mon = C.at(1050, 2000, 11, 24, 1);
    assert.ok(Math.abs(sun.f / base.f - CHURCH_SUN_K) < 1e-9 && sun.church, '일요일 예배'); assert.equal(mon.church, false);
    assert.equal(sun.cap(40), base.cap(40) + CHURCH_CAP);
    globalThis.__game = { holy: { k: 0, w: [19, 24] }, buddhaDay: false };
    const eve = C.at(1050, 2000, 20, 24, 4), eveB = N.at(1050, 2000, 20, 24, 4);
    assert.ok(Math.abs(eve.f / eveB.f - CHURCH_HOL) < 1e-9, '성탄 전야 목요일 밤');
    assert.equal(C.at(1300, 2000, 20, 24, 4).church, false, '120 m 밖');
    ch = []; assert.equal(C.at(1050, 2000, 20, 24, 4).church, false, '교회 자리 없으면 그대로');
    globalThis.__game = undefined; const { holyNow } = await import('../public/npc/regional-crowd.js');
    assert.deepEqual(holyNow(K('2026-12-24', 20)), { k: 0, w: [19, 24] });
  } finally { globalThis.__game = old; }
  console.log('[PASS] holy-days regional churches');
}
