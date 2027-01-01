// 별똥별 보기(public/journey/meteor-core.js, city-discovery.js checkMeteor,meteorAct,meteorCard, quests.js J 카드): 맑은 밤 하늘이 보이면 실제 날짜,시각,자리로
// 한 시간에 보일 별똥별 수(유성우 ZHR, 복사점 고도, 빛 공해, 연무, 달)를 알려 주고, 하늘 보기 중 그 수대로 별똥별이 지나가며 WISH_S 초 안에 소원.
// 처음 소원 +XP, 유성우마다 처음 소원 +XP. 실제 three 로 메시 1개(지나가는 동안만), 카메라 앞 하늘에서 복사점 반대쪽으로 날아감.
// Run: node tests/meteor-wishes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const M = await import('../public/journey/meteor-core.js');
const { createMeteors, solarLon, altOf, azOf, moon, limitMag, activeShowers, hourlyRate, showerKey, skyVec, SPOR_HR, LP_MAG, MOON_MAG, WISH_S, FIRST_XP, SHOWER_XP, STILL_M } = M;
const kst = s => Date.parse(s + '+09:00');
const GEM_NIGHT = kst('2026-12-14T01:00:00');

// 1. 천문 근사
{
  // 태양 황경: 춘분 0도, 하지 90도(2026-03-20 14:46 UTC, 2026-06-21 08:24 UTC), 0.05도 안
  assert.ok(Math.abs(((solarLon(Date.UTC(2026, 2, 20, 14, 46)) + 180) % 360) - 180) < .05);
  assert.ok(Math.abs(solarLon(Date.UTC(2026, 5, 21, 8, 24)) - 90) < .05);
  // 북극성(적경 37.95, 적위 89.26): 고도는 위도 +- 0.8, 방위 북쪽
  for (const t of [GEM_NIGHT, kst('2026-06-01T22:00:00')]) { const a = altOf(37.95, 89.26, t, 37.5, 127), z = azOf(37.95, 89.26, t, 37.5, 127); assert.ok(Math.abs(a - 37.5) < .8 && (z > 358 || z < 2), `${a} ${z}`); }
  // 방위: 남중한 별(시간각 0)은 남쪽 180, 동쪽에서 뜨는 별은 방위 90 쪽
  const t0 = GEM_NIGHT, ra0 = M.lst(t0, 127); assert.ok(Math.abs(azOf(ra0, 10, t0, 37.5, 127) - 180) < 1e-6); assert.ok(azOf(ra0 + 90, 0, t0, 37.5, 127) < 100);
  assert.ok(skyVec(0, 90).every((v, i) => Math.abs(v - [0, 1, 0][i]) < 1e-9)); assert.ok(Math.abs(skyVec(0, 0)[2] + 1) < 1e-12 && Math.abs(skyVec(90, 0)[0] - 1) < 1e-12);
  // 달: 2026-12-09 삭, 2026-12-24 망 무렵(위상 0, 0.5 에서 0.04 안), 망 한밤엔 떠 있고 한낮엔 짐
  assert.ok(Math.min(moon(kst('2026-12-09T09:00:00'), 127).ph, 1 - moon(kst('2026-12-09T09:00:00'), 127).ph) < .04);
  const fm = moon(kst('2026-12-24T12:00:00'), 127); assert.ok(Math.abs(fm.ph - .5) < .04 && fm.lit > .98);
  assert.equal(moon(kst('2026-12-24T23:30:00'), 127).up, true); assert.equal(moon(kst('2026-12-24T11:30:00'), 127).up, false);
  // 한계 등급: 빛 공해 1 이면 LP_MAG 낮음, 연무 1, 보름달 떠 있으면 MOON_MAG 가까이
  assert.equal(limitMag(GEM_NIGHT, 127, 0), 6.5); assert.equal(limitMag(GEM_NIGHT, 127, 1), 6.5 - LP_MAG); assert.equal(limitMag(GEM_NIGHT, 127, 0, true), 5.5);
  assert.ok(Math.abs(limitMag(kst('2026-12-24T23:30:00'), 127, 0) - (6.5 - MOON_MAG)) < .1);
  // 유성우: 12월 14일 쌍둥이자리(ZHR 50 넘음), 8월 12일 페르세우스자리, 6월 초 없음(산발만)
  const g = activeShowers(GEM_NIGHT).find(s => s.id === 'GEM'); assert.ok(g && g.zhr > 50, JSON.stringify(g));
  assert.ok(activeShowers(kst('2026-08-12T23:00:00')).find(s => s.id === 'PER')?.zhr > 80); assert.deepEqual(activeShowers(kst('2026-06-01T22:00:00')), []);
  // 보이는 수: 어두운 하늘 쌍둥이자리 밤 수십, 빛 공해 많을수록 적음, 산발만이면 SPOR_HR, 복사점이 지면(낮 12시) 쌍둥이자리 0
  const dark = hourlyRate(GEM_NIGHT, 35.35, 127.7, 6.5), city = hourlyRate(GEM_NIGHT, 35.35, 127.7, 4);
  assert.ok(dark.total > 50 && dark.total < 160 && city.total < dark.total / 5, `${dark.total} ${city.total}`);
  assert.equal(hourlyRate(kst('2026-06-01T22:00:00'), 37.5, 127, 6.5).total, SPOR_HR);
  const noon = hourlyRate(kst('2026-12-14T13:00:00'), 35.35, 127.7, 6.5).parts.find(p => p.id === 'GEM'); assert.ok(noon.alt < 0 && noon.hr === 0);
  // 해 붙이기: 사분의자리는 12월 말이면 다음 해
  assert.equal(showerKey('GEM', GEM_NIGHT), 'GEM2026'); assert.equal(showerKey('QUA', kst('2026-12-30T23:00:00')), 'QUA2027'); assert.equal(showerKey('QUA', kst('2027-01-04T03:00:00')), 'QUA2027');
  // 포아송: 한 시간(0.5 초씩) 동안 본 수가 HR 둘레(4 시그마 안)
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const Y = createMeteors({}, rnd); Y.start(0); let n = 0; for (let t = 0; t < 3600; t += .5) if (Y.step(.5, dark, t * 1000)) n++;
  assert.ok(Math.abs(n - dark.total) < 4 * Math.sqrt(dark.total), `${n} vs ${dark.total}`);
  // 소원: WISH_S 초 안에 한 번, 처음, 유성우 처음, 늦으면 안 됨
  const S = {}, Z = createMeteors(S, () => 0); assert.equal(Z.wish(0).ok, false); Z.start(0);
  const m = Z.step(1, { total: 3600, parts: [{ id: 'GEM', name: '쌍둥이자리 유성우', hr: 3600 }] }, GEM_NIGHT); assert.equal(m.id, 'GEM');
  assert.deepEqual(Z.wish(GEM_NIGHT + 500), { ok: true, first: true, shower: 'GEM2026', name: '쌍둥이자리 유성우' }); assert.equal(Z.wish(GEM_NIGHT + 600).ok, false, 'once');
  Z.step(1, { total: 3600, parts: [{ id: 'GEM', name: '쌍둥이자리 유성우', hr: 3600 }] }, GEM_NIGHT + 5000); assert.equal(Z.wish(GEM_NIGHT + 5000 + WISH_S * 1000 + 1).ok, false, 'too late');
  Z.step(1, { total: 3600, parts: [{ id: 'GEM', name: '쌍둥이자리 유성우', hr: 3600 }] }, GEM_NIGHT + 9000); assert.deepEqual(Z.wish(GEM_NIGHT + 9100), { ok: true, first: false, shower: null, name: '쌍둥이자리 유성우' });
  assert.deepEqual(S.meteor, { wishes: 2, seen: 3, showers: { GEM2026: 2 } }); assert.equal(Z.start(1), null, 'one watch'); assert.equal(Z.stop().wishes, 2);
  const bad = { meteor: { wishes: -1, seen: 2.5, showers: { GEM2026: 2, x: 1, PER2026: 0 } } }; createMeteors(bad);
  assert.deepEqual(bad.meteor, { wishes: 0, seen: 0, showers: { GEM2026: 2 } });
}

// 2. 게임: 지리산 기슭 시골(빛 공해 0), 2026-12-14 01시, 맑은 밤, 실제 three 카메라
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js'), NS = await import('../public/journey/night-sky.js');
const [px, pz] = toXZ(35.35, 127.7); assert.equal(NS.lightPollution(px, pz, NS.lightSources(CITY_DATA.cities, toXZ)), 0, 'dark site');
let T = GEM_NIGHT; Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { o.on[t] = f; }, removeEventListener() {}, on: {}, dataset: {} }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, .1, 3e4);
// 카메라: 플레이어 뒤 위에서 동쪽(쌍둥이자리 복사점 쪽, 방위 약 89)을 수평으로 봄
camera.position.set(px - 6, 302, pz); camera.lookAt(px + 100, 302, pz); camera.updateMatrixWorld(true);
const G = { THREE, scene, camera, st: { pos: { x: px, y: 300, z: pz }, mode: 'walk' }, env: { tod: 'night' }, weather: { mode: 'clear', liveData: {} }, heightAt: () => 300, coverAt: () => 1,
  streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-meteor'); assert.ok(box);
const look = () => { T += 500; return cd.checkMeteor(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-meteor');
const frames = n => { for (let i = 0; i < n && rafQ.length; i++) { T += 50; rafQ.shift()(T); } };
const click = a => box.on.click({ target: { dataset: { meteor: a } } });
// 낮, 비, 차 안이면 없음. 맑은 밤이면 이 자리 수(쌍둥이자리)
G.env.tod = 'noon'; assert.equal(look(), false); G.env.tod = 'night';
G.weather.mode = 'rain'; assert.equal(look(), false); G.weather.mode = 'clear';
G.traffic.riding = { id: 1 }; assert.equal(look(), false); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
assert.equal(look(), true); const hr = Math.round(hourlyRate(T, 35.35, 127.7, 6.5).total);
assert.ok(box.innerHTML.includes(`지금 여기서 한 시간에 약 ${hr}개</small> <small>쌍둥이자리 유성우</small>`) && box.innerHTML.includes('data-meteor="watch"'), box.innerHTML);
// 서울 시청 앞은 빛 공해로 하늘이 안 보임(night-sky 와 같음), 시군 중심 1 km(빛 공해 0.55)는 훨씬 적음
const keep = G.st.pos; G.st.pos = { x: 0, y: 30, z: 0 }; assert.equal(look(), false);
const town = NS.lightSources(CITY_DATA.cities, toXZ).find(q => q.kind === 'town'); G.st.pos = { x: town.x + 1000, y: 30, z: town.z }; assert.equal(look(), true);
const m1 = box.innerHTML.match(/한 시간에 (?:약 )?([\d.]+)개/); assert.ok(m1 && +m1[1] < hr / 2, box.innerHTML); G.st.pos = keep; look();
// 하늘 보기: 별똥별이 나올 때까지(난수를 정해 둠: 첫 단계에 나옴)
// night-sky 는 늘 제 프레임 고리가 하나 있음(base)
click('watch'); assert.ok(cd.meteors.watch); const base = rafQ.length;
const rr = Math.random; let k = 0; Math.random = () => [0, .7, .5, .3, .5, .5][k++ % 6];
look(); Math.random = rr;
const cur = cd.meteors.watch.cur; assert.ok(cur && cur.id === 'GEM', JSON.stringify(cur));
assert.ok(box.innerHTML.includes('data-meteor="wish"') && box.innerHTML.includes('🌠 본 별똥별 1개, 소원 0개'));
// 띠: 메시 1개, 카메라 앞 하늘(위로 12도 넘게, 2.5 km), 복사점에서 멀어짐
const m = mesh(); assert.ok(m?.isMesh && m.material.blending === THREE.AdditiveBlending && rafQ.length === base + 1);
const head = () => { const a = m.geometry.attributes.position.array; return [(a[3] + a[6]) / 2, (a[4] + a[7]) / 2, (a[5] + a[8]) / 2]; };
const cp = camera.position, rad = skyVec(cur.rad?.az ?? 0, cur.rad?.alt ?? 0), ang = p => { const d = [p[0] - cp.x, p[1] - cp.y, p[2] - cp.z], n = Math.hypot(...d); return [Math.acos((d[0] * rad[0] + d[1] * rad[1] + d[2] * rad[2]) / n), Math.asin(d[1] / n), n, d[0] / n]; };
frames(2); const a1 = ang(head()); frames(3); const a2 = ang(head());
assert.ok(cur.rad && a2[0] > a1[0], 'flies away from the radiant ' + a1[0] + ' ' + a2[0]); // 시작은 위로 12 도 넘게, 높은 복사점에서 멀어지며 내려옴
assert.ok(a1[1] > 8 * Math.PI / 180 && a2[1] < a1[1] && Math.abs(a1[2] - 2500) < 1 && a1[3] > .5, 'east sky ahead ' + a1);
// 소원(1.2 초 안): 처음 + 유성우 처음 두 번 XP, 저장
click('wish'); assert.deepEqual(all, [`🌠 처음으로 별똥별에 소원을 빌었어요 +${FIRST_XP} XP`, `🌠 쌍둥이자리 유성우 2026 소원 +${SHOWER_XP} XP`]); assert.deepEqual(paid, [[FIRST_XP, 0], [SHOWER_XP, 0]]);
assert.ok(box.innerHTML.includes('소원을 빌었어요') && box.innerHTML.includes('소원 1개') && !box.innerHTML.includes('data-meteor="wish"'));
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"meteor"'))).meteor.showers.GEM2026 === 1, 'saved');
// 지나가면 메시,프레임 없음
frames(60); assert.equal(mesh(), undefined); assert.equal(rafQ.length, base);
// 서 있으면 계속 봄: 십 분이면 여러 개(수 둘레), 놓친 것은 소원 아님
let seen0 = cd.meteors.watch.seen; for (let i = 0; i < 1200; i++) look(); const got = cd.meteors.watch.seen - seen0, want = hr / 6;
assert.ok(Math.abs(got - want) < 4 * Math.sqrt(want) + 1, `${got} in 10 min vs ${want}`); assert.equal(cd.meteors.watch.wishes, 1);
// 늦은 소원은 안 됨
assert.equal(cd.meteorAct('wish', T + 5000).ok, false);
// 걸으면 그만(본 수,소원 수 알림), 낮이 되면 그만
G.st.pos = { ...G.st.pos, x: G.st.pos.x + STILL_M + 1 }; look(); assert.equal(cd.meteors.watch, null); assert.ok(/🌠 별똥별 \d+개, 소원 1개/.test(box.innerHTML), box.innerHTML);
T += 6000; look(); click('watch'); G.env.tod = 'noon'; look(); assert.equal(cd.meteors.watch, null); assert.ok(box.innerHTML.includes('🌠 하늘이 안 보여요')); G.env.tod = 'night';
T += 6000; look(); click('watch'); G.traffic.riding = { id: 1 }; look(); assert.equal(cd.meteors.watch, null); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
T += 6000; look(); click('watch'); click('stop'); assert.equal(cd.meteors.watch, null);
const card = cd.meteorCard(); assert.equal(card.title, '🌠 별똥별 소원 (1개)'); assert.ok(card.desc.includes('<span>쌍둥이자리 유성우 2026</span> <small>1개</small>'));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkMeteor\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/const pollChecks = \{[^\n]*\bcheckMeteor\b/.test(cdSrc), 'in pollChecks');
assert.ok(qs.includes('if (cd.meteorCard) { const v = cd.meteorCard(); addCard(v.got, v.title, v.desc, []); }'));
const ns = rd('src/three-ns.js'); for (const n of ['BufferGeometry', 'Float32BufferAttribute', 'MeshBasicMaterial', 'AdditiveBlending', 'DoubleSide', 'Mesh']) assert.ok(new RegExp(`\\b${n}\\b`).test(ns), n + ' in three-ns');
for (const s of [rd('public/journey/meteor-core.js'), cdSrc, qs, rd('tests/meteor-wishes.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
for (const s of [...all, '🌠 별똥별 보기', '🌌 하늘 보기', '🌠 소원 빌기!', '그만 보기', '🌠 본 별똥별 3개, 소원 1개', '🌠 별똥별 12개, 소원 1개', '한 시간에 약 96개', '한 시간에 2.5개쯤', '한 시간에 1개도 어려워요',
  '지금 여기서 한 시간에 약 96개', '지금 여기서 한 시간에 2.5개쯤', '지금 여기서는 한 시간에 1개도 어려워요', '도시 불빛에서 멀수록, 달이 없을수록 많아요',
  '하늘을 보고 있어요. 별똥별이 지나가면 얼른 소원을 비세요', '소원을 빌었어요 ✨', '🌠 하늘이 안 보여요', card.title, '쌍둥이자리 유성우 2026', '맑은 밤 도시 불빛에서 먼 곳에서 하늘을 보세요',
  '(유성우 극대: 쌍둥이자리 12월 14일, 페르세우스자리 8월 12일, 사분의자리 1월 4일 무렵)', ...M.SHOWERS.map(s => s[1]), '산발 유성']) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}

console.log(`[PASS] meteor wishes: hourly rate from the real date, time and place (IMO showers with ZHR, B and radiant; sin of the radiant altitude; population index to the limiting magnitude from light pollution, haze and the moon), Geminids ${hr}/h at a dark site on 2026-12-14 01:00 KST, under half 1 km from a town centre, no sky in central Seoul (as night-sky); Poisson meteors while watching (counts within 4 sigma), streaks in the sky ahead flying away from the radiant, wishes within ${WISH_S} s, first wish and first per shower XP; one mesh only while a meteor passes; J card; English`);
process.exit(0);
