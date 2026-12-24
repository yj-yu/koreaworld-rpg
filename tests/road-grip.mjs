// 손으로 모는 차의 노면 붙잡는 힘(app-ext/fleet.js roadGrip, GRIP): 빗길 0.91, 눈길 0.4(추정), 언 길 0.2(교통안전공단 빙판 실험)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRIP, roadGrip } from '../public/app-ext/fleet.js';
import { steerRoad } from '../src/fleet/handling.js';
import { setFleetSpecs } from '../src/fleet/specs.js';
assert.deepEqual(GRIP, { wet: .91, snow: .4, ice: .2 });
assert.equal(roadGrip(null), 1);
assert.equal(roadGrip({ mode: 'clear' }), 1);
assert.equal(roadGrip({ mode: 'rain' }), .91);
assert.equal(roadGrip({ mode: 'clear', wetCover: .6 }), .91, '비 그친 뒤 젖은 길');
assert.equal(roadGrip({ mode: 'snow' }), .4);
assert.equal(roadGrip({ mode: 'clear', snowCover: 1 }), .4, '쌓인 눈');
assert.equal(roadGrip({ mode: 'clear', snowCover: .4 }), 1);
assert.equal(roadGrip({ mode: 'clear', icy: true, wetCover: 1 }), .2, '언 길이 먼저');
// 근거 비: 빗길 44.7 / 48.9 m, 빙판 10.1 / 49.9 m
assert.ok(Math.abs(44.652 / 48.898 - GRIP.wet) < .01); assert.ok(Math.abs(10.1 / 49.9 - GRIP.ice) < .01);
// steerRoad gk: 빠를 때 회전이 붙잡는 힘만큼 줄고, 안 주면 예전과 같음
const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
const spec = Object.values(specs).find(s => s.kind === 'car');
const rate = gk => { const c = { speed: 25, steer: 0 }; let r = 0; for (let i = 0; i < 60; i++) r = gk == null ? steerRoad(c, spec, 1, 1 / 60, false) : steerRoad(c, spec, 1, 1 / 60, false, gk); return r; };
assert.equal(rate(), rate(1));
assert.ok(rate(.2) * 25 <= 9.5 * .2 + 1e-9, '언 길 옆 가속 한계');
assert.ok(rate(.2) < rate(.4) && rate(.4) < rate(.91) && rate(.91) < rate(1));
// 차 갱신에 쓰임(자동 주행은 빼고)
const src = fs.readFileSync(new URL('../public/app-ext/fleet.js', import.meta.url), 'utf8');
assert.match(src, /ai = c\.ai, gk = ai \? 1 : roadGrip\(\);/);
assert.match(src, /spec\.brake \* 1\.4 \* gk/);
assert.match(src, /spec\.accel \* acc \* min\(1, 2 \* gk\)/);
assert.match(src, /mu: gk \* land\.mu/);
assert.match(src, /steerRoad\(c, spec, steerIn, dt, dr, gk \* \.78\)/);
console.log('road-grip OK', rate(1).toFixed(3), rate(.2).toFixed(3));
// 눈길, 언 길 알림(한 번)
{ const { GRIP_MSG } = await import('../public/app-ext/fleet.js'); const en = JSON.parse(fs.readFileSync('public/i18n/en.json'));
  for (const k of ['snow', 'ice']) assert.ok(en[GRIP_MSG[k]], 'en ' + k);
  assert.match(src, /if \(gk < \.5 && c\._gw !== gk && abs\(c\.speed\) > 3\) \{ c\._gw = gk; onToast\?\.\(GRIP_MSG\[gk <= GRIP\.ice \? 'ice' : 'snow'\]\); \}/);
  console.log('road-grip toast OK'); }
// 연료: 50 L, 12 km/L(추정), 10 % 아래 경고, 떨어지면 가속 없음, 주유소에서 산 리터만큼 참
{ const { FUEL, FUEL_MSG, fuelUse, coldK, NO_FUEL, KML } = await import('../public/app-ext/fleet.js'); const en = JSON.parse(fs.readFileSync('public/i18n/en.json'));
  assert.deepEqual([FUEL.tank, FUEL.kmL, FUEL.warn], [50, 12, .1]); assert.equal(fuelUse(12000), 1); assert.equal(fuelUse(-600000), 50);
  for (const k of ['low', 'empty']) assert.ok(en[FUEL_MSG[k]], k);
  assert.match(src, /if \(\(fuelOn && c\.fuel <= 0 \|\| evOn && c\.batt <= 0\) && acc > 0 && c\.speed >= 0\) acc = 0;/);
    const ci = fs.readFileSync('public/interact/city-interact.js', 'utf8');
  assert.match(ci, /const fw = fx === 'fuel' && Number\.isFinite\(track\) \? track : J\.menu\.fuel\[0\]\[1\];/);
  assert.match(ci, /l = Math\.max\(0, Math\.min\(fw \/ fp, tk - f0\)\), back = Math\.floor\(\(fw - l \* fp\) \/ 10\) \* 10;/);
  assert.match(ci, /c\.fuel = f0 \+ l;/);
  { const J = JSON.parse(fs.readFileSync('public/data/city-interact.json')); assert.ok(J.t.fuelTank && J.t.fuelBack && en[J.t.fuelTank] && en[J.t.fuelBack]); }
  assert.equal(coldK(25), 1); assert.equal(coldK(30), 1); assert.ok(Math.abs(coldK(-6.7) - 1 / .85) < 1e-9); assert.equal(coldK(-20), coldK(-6.7)); assert.equal(coldK(undefined), 1);
  assert.ok(Math.abs(fuelUse(12000, -6.7) - 1 / .85) < 1e-9, '추운 날 15 % 더'); assert.ok(coldK(9.15) > 1.07 && coldK(9.15) < 1.09);
  assert.match(src, /fuelUse\(c\.speed \* dt, globalThis\.__game\?\.weather\?\.liveData\?\.tempC, currentId, c\.speed\)/);
  // 빠르기(교통안전공단 실험: 시속 80~90에서 100~110 km로 연비 12~18 % 떨어짐): 80 km/h까지 그대로, 105 km/h 약 18 % 더, 120 km/h 약 29 % 더
  { const { speedK, FAST, battUse: bu } = await import('../public/app-ext/fleet.js'); assert.equal(speedK(80 / 3.6), 1); assert.equal(speedK(-10), 1); assert.equal(speedK(undefined), 1);
    assert.ok(Math.abs(speedK(105 / 3.6) - 1.18) < 1e-9); assert.ok(Math.abs(speedK(120 / 3.6) - 1.288) < 1e-9); assert.equal(FAST.v0, 80);
    const r = fuelUse(12000, 25, 'sedan_c', 100 / 3.6) / fuelUse(12000, 25, 'sedan_c', 85 / 3.6); assert.ok(r > 1 / .88 * .97 && r < 1 / .82, '85에서 100 km/h로: 12~18 % 떨어짐 언저리 ' + r);
    assert.ok(bu(5500, 25, 120 / 3.6) > bu(5500, 25, 60 / 3.6)); assert.match(src, /battUse\(c\.speed \* dt, T, c\.speed, currentId\)/); }
  // 공회전(교통안전공단: 휘발유 10분 130~170 cc): 10분이면 150 cc, 스쿠터는 연비 비율로 적게
  { const { idleUse, IDLE } = await import('../public/app-ext/fleet.js'); assert.equal(IDLE.Lh, .9); const l10 = idleUse(600, 'sedan_c'); assert.ok(l10 >= .13 && l10 <= .17, String(l10));
    assert.ok(idleUse(600, 'scooter_125') < l10 / 3 && idleUse(600, 'truck_1t') > l10); assert.equal(idleUse(-1, 'sedan_c'), 0);
    assert.match(src, /if \(fuelOn && !c\.speed && !c\.wrecked && c\.fuel > 0\) c\.fuel = max\(0, c\.fuel - idleUse\(dt, currentId\)\);/); }
  // 더위(fueleconomy.gov: 아주 더운 날 에어컨 연비 25 % 넘게 감소): 25도 그대로, 30도 10 %, 35도 이상 20 %, 전기차도
  { const { hotK, FUEL_HOT, battUse: bu } = await import('../public/app-ext/fleet.js'); assert.equal(hotK(25), 1); assert.equal(hotK(NaN), 1); assert.equal(hotK(-5), 1);
    assert.ok(Math.abs(hotK(30) - 1 / .9) < 1e-9 && Math.abs(hotK(40) - 1.25) < 1e-9 && Math.abs(hotK(36, 1) - 1.25) < 1e-9); assert.deepEqual(FUEL_HOT.t, [25, 35]);
    assert.ok(Math.abs(fuelUse(12000, 35) - 1.25) < 1e-9); assert.ok(Math.abs(bu(5500, 35) - 1.25) < 1e-9); }
  assert.match(src, /Math\.round\(c\.fuel \/ fuelUse\(1000, globalThis\.__game\?\.weather\?\.liveData\?\.tempC, currentId, c\.speed\)\)/); assert.match(src, /Math\.round\(c\.batt \/ battUse\(1000, T, c\.speed, currentId\)\)/); assert.ok(FUEL_MSG.low.includes('폰 지도'));
  // 연료통 차마다(추정 제원): 스쿠터 8 L, 1톤 65 L, 모르는 차 50 L; 남은 양도 차마다 따로 저장
  { const { TANK, tankOf, fuelLoadBy, fuelSaveBy, FUEL: F } = await import('../public/app-ext/fleet.js'); assert.equal(tankOf('scooter_125'), 8); assert.equal(tankOf('truck_1t'), 65); assert.equal(tankOf('xx'), 50); assert.ok(Object.values(TANK).every(v => v > 0 && v <= 80));
    const mem = new Map(), L0 = globalThis.localStorage; globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
    assert.equal(fuelLoadBy('truck_1t'), 65); fuelSaveBy('truck_1t', 20); fuelSaveBy('scooter_125', 99); assert.equal(fuelLoadBy('truck_1t'), 20); assert.equal(fuelLoadBy('scooter_125'), 8);
    mem.set(F.key, '12.5'); assert.equal(fuelLoadBy('sedan_c'), 12.5); assert.equal(fuelLoadBy('suv_mid'), 67); globalThis.localStorage = L0;
    assert.match(src, /c\.tank = tankOf\(currentId\); c\.fuel = keep \? min\(c\.tank, c\.fuel\) : fuelLoadBy\(currentId\)/); }
  // 전기차마다 배터리, 전비(추정): 2인승 택시 30 kWh 7.5 km/kWh, 셔틀 150 kWh, 모르는 차 80 kWh 5.5
  { const { capOf, kmkOf, battUse: bu, battLoadBy, battSaveBy, BATT: B } = await import('../public/app-ext/fleet.js'); assert.equal(capOf('cab_2s'), 30); assert.equal(capOf('shuttle'), 150); assert.equal(capOf('x'), 80); assert.equal(kmkOf('x'), 5.5);
    assert.ok(Math.abs(bu(7500, 25, 0, 'cab_2s') - 1) < 1e-9); assert.ok(bu(1000, 25, 0, 'shuttle') > bu(1000, 25, 0, 'suv_ev') * 4);
    const mem = new Map(), L0 = globalThis.localStorage; globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
    assert.equal(battLoadBy('cab_2s'), 24); battSaveBy('cab_2s', 50); assert.equal(battLoadBy('cab_2s'), 30); mem.set(B.key, '33'); assert.equal(battLoadBy('suv_ev'), 33); assert.equal(battLoadBy('pickup_ev'), 96); globalThis.localStorage = L0;
    assert.match(src, /c\.cap = capOf\(currentId\); c\.maxKW = BATT_BY\[currentId\]\?\.\[2\] \?\? 0; c\.batt = keep \? min\(c\.cap, c\.batt\) : battLoadBy\(currentId\)/); }
  assert.equal(fuelUse(40000, 25, 'scooter_125'), 1); assert.equal(fuelUse(12000, 25, 'sedan_c'), 1); assert.ok(NO_FUEL.has('suv_ev') && NO_FUEL.has('ambulance') && !NO_FUEL.has('sedan_c'));
  const specs = JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs.map(r => r[0]); for (const k of [...NO_FUEL, ...Object.keys(KML)]) assert.ok(specs.includes(k), k);
  assert.match(src, /c\.vid = currentId; const fuelOn = !parked && !c\.raceMode && !c\.raceLock && !NO_FUEL\.has\(currentId\);/);
  console.log('fuel OK'); }
// 연료 눈금: 속도계 안 작은 글자, 연료 차만, 10 % 이하 빨강, 안 쓰는 차면 숨김
{ const { fuelGauge } = await import('../public/app-ext/fleet.js');
  const mk = () => ({ id: '', style: {}, children: [], isConnected: true, textContent: '', appendChild(c) { this.children.push(c); } });
  const sp = mk(), D = { getElementById: id => id === 'speed' ? sp : null, createElement: () => mk() };
  const el = fuelGauge(true, 32, 50, D); assert.equal(sp.children.length, 1); assert.equal(el.textContent, '⛽ 64%'); assert.equal(el.style.color, '');
  fuelGauge(true, 4, 50, D); assert.equal(el.textContent, '⛽ 8%'); assert.equal(el.style.color, '#f87171'); assert.equal(sp.children.length, 1, '한 번만 붙임');
  fuelGauge(false, 4, 50, D); assert.equal(el.style.display, 'none'); fuelGauge(true, 50, 50, D); assert.equal(el.style.display, ''); assert.equal(el.textContent, '⛽ 100%');
  fuelGauge(true, 40, 80, D, '🔋'); assert.equal(el.textContent, '🔋 50%');
  console.log('fuel gauge OK'); }
// 전기차 배터리(BATT): 5.5 km/kWh, 영하 6.7도에서 20 % 더 씀, 긴급차는 빼고, 차에 c.ev 표시, 충전소(fuel-stations evNear)
{ const { EV, BATT, BATT_MSG, BATT_SOS, battUse, evColdK, NO_FUEL } = await import('../public/app-ext/fleet.js'); const en = JSON.parse(fs.readFileSync('public/i18n/en.json'));
  assert.ok(Math.abs(battUse(5500, 25) - 1) < 1e-9); assert.ok(Math.abs(evColdK(-6.7) - 1.25) < 1e-9); assert.equal(evColdK(NaN), 1); assert.ok(Math.abs(battUse(-5500, 20)) > 0);
  assert.ok(!EV.has('ambulance') && !EV.has('police_ev') && EV.has('suv_ev') && [...EV].every(v => NO_FUEL.has(v)));
  assert.ok(BATT.kWh * BATT.kmK > 400 && BATT.kWh * BATT.kmK < 500, '상온 주행거리 인증 어림'); assert.ok(BATT_SOS > 0);
  for (const m of Object.values(BATT_MSG)) assert.ok(en[m], m);
  const src = fs.readFileSync('public/app-ext/fleet.js', 'utf8'); assert.match(src, /const evOn = c\.ev = !c\.raceMode && !c\.raceLock && EV\.has\(currentId\)/); 
  assert.match(fs.readFileSync('public/traffic-ext/fuel-stations.js', 'utf8'), /api\.evNear = \(x, z, r\) =>/);
  // 집(아파트, 오피스텔)에서 자면 집 150 m 안에 세운 전기차를 완속 294.3원으로 100 %까지(home/home.js)
  { const { homeEvCharge, HOME_EV, HOME_EV_MSG } = await import('../public/home/home.js'), pl = { cx: 0, cz: 0, type: 'apt84' };
    assert.deepEqual(homeEvCharge({ ev: true, cap: 80, batt: 30, pos: { x: 50, z: 0 } }, pl), { need: 50, w: Math.round(50 * HOME_EV.p / 10) * 10 });
    assert.equal(homeEvCharge({ ev: true, cap: 80, batt: 30, pos: { x: 500, z: 0 } }, pl), null, '멀리 세움');
    assert.equal(homeEvCharge({ ev: true, cap: 80, batt: 30, pos: { x: 5, z: 0 } }, { ...pl, type: 'villa' }), null, '빌라 충전기 없음');
    assert.equal(homeEvCharge({ ev: false, pos: { x: 5, z: 0 } }, pl), null); assert.equal(homeEvCharge({ ev: true, cap: 80, batt: 79.5, pos: { x: 5, z: 0 } }, pl), null, '거의 참');
    assert.ok(homeEvCharge({ ev: true, cap: 80, batt: 30, pos: { x: 5, z: 0 } }, { ...pl, type: 'studio' }));
    for (const m of [HOME_EV_MSG.done, HOME_EV_MSG.poor, HOME_EV_MSG.spend]) assert.ok(en[m], m);
    assert.match(fs.readFileSync('public/home/home.js', 'utf8'), /finish\(T\.done\.sleep\); evNight\(cur\?\.pl\);/); }
  console.log('ev battery OK'); }
// 쉬지 않고 2시간 운전하면 알림(한국도로공사 권고), 그 뒤 30분마다, 15분 넘게 쉬면 처음부터, 휴게소 쉬어 가기도 처음부터
{ const { DRIVE_REST, DRIVE_REST_MSG, driveRest, DRIVE_S } = await import('../public/app-ext/fleet.js'), en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const S = {}; let now = 1e12, hit = [];
  for (let i = 0; i < 7200 * 2; i++) { now += 500; const r = driveRest(S, .5, true, now); if (r) hit.push(r); }
  assert.deepEqual(hit, [7200]); assert.ok(en[DRIVE_REST_MSG]);
  for (let i = 0; i < 3600 * 2; i++) { now += 500; const r = driveRest(S, .5, i % 2 === 0, now); if (r) hit.push(r); } // 서다 가다: 움직인 시간만
  assert.deepEqual(hit, [7200, 9000]);
  now += 10 * 60e3; assert.equal(driveRest(S, .5, true, now), 0); assert.ok(S.t > 9000, '10분 쉼은 이어짐');
  now += DRIVE_REST.reset * 1000 + 1; driveRest(S, .5, true, now); assert.equal(S.t, .5, '15분 넘게 쉬면 처음부터');
  DRIVE_S.t = 9999; globalThis.dispatchEvent?.(new CustomEvent('koop:act', { detail: { fx: 'reststop' } }));
  assert.match(fs.readFileSync('public/app-ext/fleet.js', 'utf8'), /fx === 'reststop'\) \{ DRIVE_S\.t = 0/);
  assert.match(fs.readFileSync('public/app-ext/fleet.js', 'utf8'), /if \(!parked && !c\.raceMode && !c\.raceLock\) \{ const dh = driveRest\(DRIVE_S, dt, abs\(c\.speed\) > 1\)/);
  assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /dm >= 30 \? note\(\(dm >= 120 \? '😴 ' : ''\) \+ f\('driveFor'/); assert.ok(JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')).t.driveFor.includes('{h}'));
  console.log('drive rest OK'); }
