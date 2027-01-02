// 물가 낚시(public/journey/fish-core.js, city-discovery.js checkFish,fishNow,fishCard, quests.js J 카드): 지방 도시 물가에서 Shift+F 로 찌를 던지고
// 찌가 움직이면(입질) 1.3초 안에 Shift+F 로 챔질. 처음 잡은 고기마다 +XP, 모두 놓아 줌. Shift+F 는 칸이 떠 있을 때만 '맡은 키'(src/key-claims.js):
// 본 게임 F(차 타기) 처리기가 먼저 등록된 나쁜 순서로 확인. Shift 없는 F 와 물수제비 Shift+K 는 그대로
// Run: node tests/water-fishing.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const F = await import('../public/journey/fish-core.js');
const { createFishing, waterKind, fishIn, pickFish, FISH, FISH_KEY, WAIT_S, BITE_S, MAX_S, FISH_XP, WIDE_R, FLOAT_PARTS } = F;
const { claimed } = await import('../src/key-claims.js');
// Restoring a journey replaces the log inside an already running game.
{
  const { applyInPlace } = await import('../public/journey/save-code.js');
  const saved = {}, game = createFishing(saved, () => 0);
  const cast = () => game.cast({ city: '부산', kind: 'sea', month: 12 }, 2000);
  const entry = { n: 2, best: 12, first: 1, city: '부산' };
  const line = cast();
  applyInPlace(saved, { fish: { casts: 5, log: { 붕어: entry, 산천어: { ...entry }, future: { ...entry } } } });
  const result = game.hook(line.bite);
  assert.equal(result.name, '우럭');
  assert.equal(result.n, 3);
  assert.equal(game.hook(cast().bite).n, 3);
  applyInPlace(saved, { fish: { casts: 1, log: { 우럭: { ...entry } } } });
  const repeat = game.hook(cast().bite);
  assert.equal(repeat.first, false);
  assert.equal(repeat.n, 1);
}


// 1. 규칙
{
  assert.equal(FISH_KEY.code, 'KeyF'); assert.equal(new Set(FISH.map(f => f[0])).size, FISH.length);
  for (const f of FISH) { assert.ok(['sea', 'fresh'].includes(f[1])); assert.ok(f[2].every(m => m >= 1 && m <= 12)); assert.ok(f[3][0] < f[3][1] && f[4] > 0); }
  for (let m = 1; m <= 12; m++) for (const k of ['sea', 'fresh']) assert.ok(fishIn(k, m).length >= 3, `${k} ${m}`);
  assert.ok(fishIn('fresh', 1).some(f => f[0] === '빙어') && !fishIn('fresh', 7).some(f => f[0] === '빙어'), 'smelt in winter only');
  assert.ok(fishIn('sea', 9).some(f => f[0] === '전어') && !fishIn('sea', 3).some(f => f[0] === '전어'), 'gizzard shad in autumn');
  assert.equal(pickFish('fresh', 7, () => 0)[0], '붕어'); assert.equal(pickFish('fresh', 7, () => .9999)[0], '배스');
  // 물 종류: 둘레 고리의 물 비율
  assert.equal(waterKind(() => true, 0, 0), 'sea'); assert.equal(waterKind((x) => x > 5, 0, 0), 'fresh'); assert.equal(waterKind(null, 0, 0), 'fresh');
  assert.equal(waterKind((x, z) => Math.hypot(x, z) > WIDE_R - 1, 0, 0), 'sea');
  const sv = {}, f = createFishing(sv, () => 0);
  assert.equal(f.hook(0), null); assert.equal(f.cast({}, 0), null, 'needs a city');
  assert.ok(f.cast({ city: '부산', kind: 'fresh', month: 7 }, 0)); assert.equal(f.cast({ city: '부산', kind: 'fresh', month: 7 }, 1), null, 'one line at a time');
  assert.equal(f.hook(1000).type, 'early', 'empty hook before the bite'); assert.equal(f.line, null);
  f.cast({ city: '부산', kind: 'fresh', month: 7 }, 0);
  assert.equal(f.step(WAIT_S[0] * 1000 - 1), null); assert.equal(f.step(WAIT_S[0] * 1000).type, 'bite'); assert.equal(f.step(WAIT_S[0] * 1000 + 10), null, 'bite reported once');
  assert.ok(f.biting(WAIT_S[0] * 1000 + 500));
  const c = f.hook(WAIT_S[0] * 1000 + BITE_S * 1000);
  assert.equal(c.type, 'catch'); assert.equal(c.name, '붕어'); assert.equal(c.cm, 10); assert.ok(c.first && !c.rec && c.n === 1);
  assert.deepEqual(sv.fish.log['붕어'], { n: 1, best: 10, first: WAIT_S[0] * 1000 + BITE_S * 1000, city: '부산' });
  f.cast({ city: '부산', kind: 'fresh', month: 7 }, 1e5); assert.equal(f.step(1e5 + WAIT_S[0] * 1000 + BITE_S * 1000 + 1).type, 'late', 'got away');
  f.cast({ city: '부산', kind: 'fresh', month: 7 }, 2e5); assert.equal(f.hook(2e5 + WAIT_S[0] * 1000 + BITE_S * 1000 + 1).type, 'late');
  const g = createFishing(sv, (() => { let i = 0; const q = [0, 0, .9]; return () => q[i++ % 3]; })());
  g.cast({ city: '대구', kind: 'fresh', month: 7 }, 0); const c2 = g.hook(WAIT_S[0] * 1000 + 1);
  assert.equal(c2.name, '붕어'); assert.ok(!c2.first && c2.rec && c2.cm === 33, 'a bigger one is a record'); assert.equal(sv.fish.log['붕어'].n, 2);
  assert.equal(sv.fish.casts, 5); assert.deepEqual(g.caught('fresh'), ['붕어']); assert.deepEqual(g.caught('sea'), []);
  const bad = { fish: { log: [1], casts: 'x' } }; createFishing(bad); assert.deepEqual(bad.fish, { log: {}, casts: 0 });
  const ok = { n: 2, best: 30, city: '속초', first: 123 };
  for (const broken of ['1', null, [], { n: -1, best: 12 }, { n: 1, best: '12' }]) {
    const log = { 붕어: broken, 우럭: ok, future: { n: 1, best: 5 } };
    const fishing = createFishing({ fish: { log } }, () => 0);
    assert.deepEqual(fishing.caught(), ['우럭']);
    const line = fishing.cast({ city: '강릉', kind: 'fresh', month: 1 }, 0);
    const result = fishing.hook(line.bite);
    assert.equal(result.n, 2);
    assert.equal(result.first, true);
    assert.equal(log.붕어.n, 1);
    assert.equal(log.우럭, ok);
    assert.equal(log.future.best, 5);
  }
}
{
  for (const [wet, expected, probes] of [
    [0, 'fresh', F.WIDE_N - F.WIDE_MIN + 1],
    [F.WIDE_N, 'sea', F.WIDE_MIN],
    [F.WIDE_MIN - 1, 'fresh', F.WIDE_N],
  ]) {
    let calls = 0;
    assert.equal(waterKind(() => calls++ < wet, 0, 0), expected);
    assert.equal(calls, probes);
  }
  let i = 0;
  assert.equal(waterKind(() => ++i > F.WIDE_N - F.WIDE_MIN, 0, 0), 'sea');
  assert.ok(MAX_S > WAIT_S[1] + BITE_S);
}

// 2. 게임: 부산 해운대 근처 물가(가짜 덮개: x > 강둑이면 물), 12월 14시(KST), 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [bx, bz] = toXZ(35.1587, 129.1604);
let water = (x) => x > bx + 4;
const win = new EventTarget(), car = [], avatar = [];
globalThis.addEventListener = (t, fn, o) => win.addEventListener(t, fn, o); globalThis.removeEventListener = (t, fn, o) => win.removeEventListener(t, fn, o);
win.addEventListener('keydown', e => { if (e.repeat) return; if (claimed(e)) return; if (e.code === 'KeyF') car.push(1); if (e.code === 'KeyK') avatar.push(1); });
let T = Date.parse('2026-12-14T14:00:00+09:00'); Date.now = () => T;
Math.random = () => 0;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; const polls = [];
globalThis.setInterval = (f,ms) => { if (ms === 500) polls.push(f); return { unref() {} }; };
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
const G = { THREE, scene, st: { pos: { x: bx - 40, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: (x) => (water(x, 0) ? 0 : 2), coverAt: (x, z) => (water(x, z) ? 3 : 1), streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null, agents: [] } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-fish'); assert.ok(box);
const key = (o = {}) => win.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code: 'KeyF', key: 'F', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false, repeat: false }, o));
// 게임 폴처럼 물수제비도 함께(물가에서 둘 다 뜸)
const poll = () => { T += 500; cd.checkSkip(G.st.pos.x, G.st.pos.z, T); return cd.checkFish(G.st.pos.x, G.st.pos.z, T); };
// 물가 아님: Shift+F 는 본 게임
assert.equal(poll(), null); key(); assert.equal(car.length, 1, 'Shift+F is the game away from water'); assert.ok(!box.classList.contains('on'));
// 물가(강둑 2 m 앞)
G.st.pos = { x: bx, z: bz };
const here = poll(); assert.deepEqual(here, { city: '부산', name: '부산', kind: 'fresh' }, 'a narrow water edge is fresh water');
assert.ok(box.classList.contains('on') && box.innerHTML.includes('🎣 낚시') && box.innerHTML.includes('민물') && box.innerHTML.includes('Shift+F 로 찌 던지기'));
key({ shiftKey: false }); assert.equal(car.length, 2, 'plain F still gets in the car');
key({ code: 'KeyK', key: 'K' }); assert.equal(avatar.length, 0, 'Shift+K stays stone skipping at the water edge'); assert.equal(cd.fishing.line, null);
const cover = G.coverAt;
let rays = 0;
G.coverAt = (x,z) => {
  if (x === bx + 6 && z === bz) rays++;
  return cover(x,z);
};
key(); assert.ok(cd.fishing.line, 'Shift+F casts');
assert.equal(rays,1,'the first wet point is reused for placing the float');
G.coverAt = cover; assert.equal(car.length, 2, 'and does not touch the car');
assert.equal(cd.fishing.line.kind, 'fresh'); assert.equal(cd.fishing.line.month, 12);
const mesh = scene.getObjectByName('journey-fish'); assert.ok(mesh?.isInstancedMesh && mesh.count === FLOAT_PARTS.length + 1, 'float and line: one instanced mesh');
const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
mesh.getMatrixAt(1, m4); v.setFromMatrixPosition(m4); assert.ok(water(v.x, v.z) && v.x > bx + 4, 'float on the water'); assert.ok(Math.abs(v.y - 1.1) < .05, 'float at the estimated water surface: ' + v.y);
assert.equal(rafQ.length, 1, 'drawn by frames while the line is out');
// 프레임: 입질 전 찌는 거의 가만, 입질에 쑥
let frames = 0; const run = ms => { const end = T + ms; while (T < end && rafQ.length) { T += 16; frames++; rafQ.shift()(T); } };
run(WAIT_S[0] * 1000 - 600); mesh.getMatrixAt(1, m4); const calmY = v.setFromMatrixPosition(m4).y; assert.ok(Math.abs(calmY - 1.1) < .03);
poll(); assert.ok(box.innerHTML.includes('찌를 지켜보는 중'));
run(800); assert.ok(cd.fishing.biting(T)); mesh.getMatrixAt(1, m4); assert.ok(v.setFromMatrixPosition(m4).y < calmY - .08, 'float dips on a bite');
poll(); assert.ok(box.innerHTML.includes('🐟 입질! Shift+F 로 챔질'));
key(); assert.equal(cd.fishing.line, null);
assert.deepEqual(all, [`🎣 부산 첫 붕어 10cm (도감 1/${FISH.length}) +${FISH_XP} XP`]); assert.deepEqual(paid, [[FISH_XP, 0]]);
assert.ok(box.innerHTML.includes('🎣 붕어 10cm') && box.innerHTML.includes('놓아 주었어요'));
assert.equal(scene.getObjectByName('journey-fish'), undefined); assert.equal(rafQ.length, 0, 'no frames after landing');
assert.ok(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"fish"')))).fish.log['붕어']);
// 같은 고기 또 잡아도 알림 없음, 일찍 당기면 빈 바늘, 늦으면 놓침
poll(); key(); run(WAIT_S[0] * 1000 + 100); key(); assert.equal(all.length, 1, 'no toast for a second crucian carp');
poll(); key(); run(500); key(); assert.ok(box.innerHTML.includes('빈 바늘')); assert.equal(cd.fishing.line, null);
poll(); key(); run(WAIT_S[0] * 1000 + BITE_S * 1000 + 300); assert.equal(cd.fishing.line, null); assert.ok(box.innerHTML.includes('놓쳤어요'));
assert.equal(all.length, 1);
// 단추로 던지고 걷기, 물가를 벗어나면 거둠, 차 타면 거둠
poll(); box.on.click({ target: { dataset: { fish: 'cast' }, closest: () => null } }); assert.ok(cd.fishing.line, 'button cast');
box.on.click({ target: { dataset: { fish: 'reel' }, closest: () => null } }); assert.equal(cd.fishing.line, null, 'reel-in button'); assert.equal(scene.getObjectByName('journey-fish'), undefined);
poll(); key(); G.st.pos = { x: bx - 40, z: bz }; poll(); assert.equal(cd.fishing.line, null, 'leaving the water edge reels in'); assert.ok(box.innerHTML.includes('줄을 거뒀어요'));
for (let i = 0; i < 8; i++) poll(); key(); assert.equal(car.length, 3, 'claim released after leaving');
G.st.pos = { x: bx, z: bz }; poll(); key(); assert.ok(cd.fishing.line); G.st.mode = 'car'; poll(); assert.equal(cd.fishing.line, null, 'driving reels in'); G.st.mode = 'walk';
// 넓은 물(둘레가 거의 다 물): 바다 고기
// (줄을 거뒀다는 안내 3초가 지난 뒤)
water = (x, z) => Math.hypot(x - bx + 2, z - bz) > 4; G.st.pos = { x: bx - 2, z: bz }; T += 3000;
assert.equal(poll().kind, 'sea'); assert.ok(box.innerHTML.includes('넓은 물'));
key(); run(WAIT_S[0] * 1000 + 100); key();
assert.equal(all[1], `🎣 부산 첫 우럭 18cm (도감 2/${FISH.length}) +${FISH_XP} XP`);
// 입력칸, 서울
water = (x) => x > bx + 4; G.st.pos = { x: bx, z: bz }; poll(); document.activeElement = { tagName: 'INPUT' }; key(); assert.equal(cd.fishing.line, null, 'typing is ignored'); document.activeElement = null;
const [sx, sz] = toXZ(37.5283, 126.9326); water = (x) => x > sx + 4; G.st.pos = { x: sx, z: sz }; assert.equal(poll(), null, 'none in Seoul');
const card = cd.fishCard(); assert.equal(card.title, `🎣 물고기 도감 (2/${FISH.length})`);
assert.ok(card.desc.includes('<span>붕어</span> <small>10cm</small>') && card.desc.includes('<span>우럭</span>') && card.desc.includes('Shift+F'));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkKite(G.st.pos.x, G.st.pos.z); safe.checkFish(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.fishCard) { const v = cd.fishCard(); addCard(v.got, v.title, v.desc, []); }'));
assert.ok(!/code: 'KeyF', shift: true/.test(rd('public/journey/skip-core.js') + rd('public/journey/kite-core.js') + rd('public/journey/jegi-core.js')));
for (const s of [rd('public/journey/fish-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어: 고기 이름은 사전(로마자 아님)
const dict = JSON.parse(rd('public/i18n/en.json'));
for (const f of FISH) assert.ok(dict[f[0]] && !/[가-힣]/.test(dict[f[0]]), f[0]);
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.equal(tr(all[0]), `🎣 First Crucian carp in Busan: 10 cm (fish log 1/${FISH.length}) +${FISH_XP} XP`);
assert.equal(tr(`🎣 물고기 도감 (2/${FISH.length})`), `🎣 Fish log (2/${FISH.length})`);
assert.equal(tr('🐟 입질! Shift+F 로 챔질'), '🐟 A bite! Strike with Shift+F');
for (const s of ['넓은 물', '민물', '🪝 빈 바늘', '찌를 지켜보는 중', '사진 찍고 놓아 주었어요', '🎣 걷기']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' -> ' + tr(s));

// 5. The bank 14 m northeast of the (208600, 241420) outdoor marker stays
// outside the expanded stamp regions. The earlier Yesan bank is in a city
// where fishing correctly works without waiting for the marker file.
const { lcAt } = await import('../scripts/lib/korea-landcover.mjs');
const rx = 208610, rz = 241410;
assert.equal(cd.core.cityAt(rx, rz), null, 'the delayed bank lookup requires a non-city shore');
assert.equal(lcAt(rx, rz), 2);
assert.equal(lcAt(rx + 10, rz), 13);
let requests = 0;
globalThis.fetch = async (url, { signal }) => {
  assert.match(url.pathname, /journey\/fishing-banks\.bin$/);
  assert.ok(!signal.aborted);
  requests++;
  return new Response(readFileSync(url));
};
G.st.pos = { x: bx, z: bz }; water = x => x > bx + 4;
assert.equal(poll().city, '부산');
G.st.pos = { x: rx, z: rz };
water = () => false; assert.equal(poll(), null, 'a historical marker alone is not a shore');
water = () => true; assert.equal(poll(), null, 'feet must be dry');
water = (x, z) => lcAt(Math.round(x / 10) * 10, Math.round(z / 10) * 10) === 13;
G.st.mode = 'car'; assert.equal(poll(), null);
G.st.mode = 'walk'; G.traffic.riding = {}; assert.equal(poll(), null); G.traffic.riding = null;
assert.equal(requests, 0, 'city, dry land, water and riding bypass the marker file');
assert.equal(poll(), null, 'no key claim before the coordinates arrive');
assert.equal(requests, 1);
await new Promise(setImmediate);
assert.deepEqual(poll(), { city: '물가', name: '물가', kind: 'fresh' });
key(); assert.ok(cd.fishing.line);
run(WAIT_S[0] * 1000 + 100);
G.st.mode = 'car'; key();
assert.equal(cd.fishing.line, null, 'boarding between polls cancels the line');
assert.equal(scene.getObjectByName('journey-fish'), undefined);
const before = cd.fishing.saved.log['붕어'].n;
G.st.mode = 'run'; poll(); await new Promise(setImmediate); poll();
key(); run(WAIT_S[0] * 1000 + 100); key();
assert.equal(cd.fishing.saved.log['붕어'].n, before + 1);
assert.equal(paid.length, 2, 'a species already caught in Busan gives no second reward');
Math.random = () => .99;
for (let i = 0; i < 2; i++) {
  poll(); key(); run(WAIT_S[1] * 1000 + 100); key();
}
assert.equal(cd.fishing.saved.log['빙어'].city, '물가');
assert.equal(cd.fishing.saved.log['빙어'].n, 2);
assert.deepEqual(paid.slice(2), [[FISH_XP, 0]], 'a new species pays once');
assert.ok(tr(all.at(-1)).includes('Riverside'), tr(all.at(-1)));
assert.equal(requests, 2, 'one request per visit, never per frame or cast');
poll(); key();
G.st.pos = { x: bx, z: bz }; water = x => x > bx + 4;
assert.equal(poll().city, '부산');
assert.equal(cd.fishing.line, null);
assert.equal(scene.getObjectByName('journey-fish'), undefined);
assert.equal(rafQ.length, 0);
console.log('[PASS] regional shores share the fishing log, first-catch rewards, English toast and line cleanup');

console.log(`[PASS] water fishing: ${FISH.length} fish (open water and fresh water, by month); at a regional water edge Shift+F casts (claimed only there, plain F and Shift+K untouched), the float bites after ${WAIT_S[0]} to ${WAIT_S[1]} s and Shift+F within ${BITE_S} s lands a fish (first of each kind +${FISH_XP} XP, all released), early gives an empty hook and late lets it go; water width picks open or fresh water; float and line one instanced mesh drawn by frames only while cast; leaving, driving or the button reel in; none in Seoul; real city-discovery near Haeundae; J card fish log; English names from the dictionary`);

// Check all radii and directions, including the first hit when multiple rays are wet.
const { waterRay } = await import('../public/journey/skip-core.js');
let first = 0;
for (const radius of [3, 6, 10]) for (let k = 0; k < 8; k++) {
  const angle = k*Math.PI/4, c = Math.cos(angle), s = Math.sin(angle);
  let samples = 0;
  const ray = waterRay(() => ++samples > first+1, -7, 9);
  assert.deepEqual(ray, { dx:c*radius, dz:s*radius, farX:c*(radius+3), farZ:s*(radius+3) });
  assert.equal(samples, first+2);
  first++;
}

// Exercise the actual poll, not two manual checks. A dry shore requires
// all 24 samples. Count the last diagonal, away from other activities.
G.st.mode = 'walk';
G.st.pos = { x:bx, z:bz };
const tick = polls.find(f=>String(f).includes('safe.checkSkip'));
assert.ok(tick);
const diagonal = 7*Math.PI/4;
let probes = 0;
G.coverAt = (x,z) => {
  if (x === bx + 10*Math.cos(diagonal) && z === bz + 10*Math.sin(diagonal)) probes++;
  return 1;
};
tick();
assert.equal(probes,1);
assert.ok(!box.classList.contains('on'));
G.coverAt = (x,z) => x > bx + 4 ? 3 : 1;
tick();
assert.ok(box.classList.contains('on'), 'new terrain at the same position');
G.velVec = { x: 1, z: 0 };
tick();
assert.ok(box.classList.contains('on'), 'walking along the bank keeps fishing even while the throwing hand is unavailable');
G.velVec = { x: 0, z: 0 };
G.coverAt = () => 1;
assert.equal(cd.fishNow(),null,'a keypress must sample again before casting');
assert.equal(cd.fishing.line,null);
tick();
assert.ok(!box.classList.contains('on'));
// Real City stamp boundaries and dry shoreline samples on the 10 m game grid.
// These points test reachability, not fishing rights or observed species.
{
  const bankWater = (x, z) => lcAt(Math.round(x / 10) * 10, Math.round(z / 10) * 10) === 13;
  const banks = [
    [64730, -59840, 1, '산천어'], [152050, -9770, 2, '무지개송어'],
    [155390, 74990, 8, '은어'], [122960, 64720, 9, '쏘가리'],
    [133840, -90990, 12, '도루묵'], [214770, 66100, 4, '가자미'],
    [128820, 302450, 8, '참돔'], [145120, 296100, 3, '도다리'],
    [-23050, 174880, 10, '광어'], [-2910, 456030, 1, '대방어'],
    [60360, 312130, 9, '갈치'],
  ];
  const saved = {};
  for (const [x, z, month, name] of banks) {
    const city = cd.core.cityAt(x, z).id;
    const kind = waterKind(bankWater, x, z);
    assert(waterRay(bankWater, x, z), city);
    const pool = fishIn(kind, month, city);
    const fish = pool.find(row => row[0] === name);
    assert(fish, city + ' ' + name);
    assert(!fishIn(kind, month).includes(fish), 'commercial job keeps its own catch table');
    assert(!fishIn(kind, month, '물가').includes(fish));
    assert(!fishIn(kind, month, city + ' 외곽').includes(fish));
    const off = Array.from({ length: 12 }, (_, i) => i + 1).find(m => !fish[2].includes(m));
    assert(!fishIn(kind, off, city).includes(fish));
    const weight = rows => rows.reduce((s, f) => s + f[4], 0);
    const roll = (weight(pool.slice(0, pool.indexOf(fish))) + fish[4] / 2) / weight(pool);
    G.st.pos = { x, z };
    G.coverAt = (a, b) => bankWater(a, b) ? 3 : 1;
    T = Date.UTC(2026, month - 1, 15);
    const previousRewards = paid.length;
    Math.random = () => roll;
    const line = cd.fishNow(T);
    assert.equal(line?.city, city);
    const catchHere = cd.fishNow(line.bite);
    assert.equal(catchHere.name, name);
    assert.equal(paid.length, previousRewards + 1);
    assert(tr(all.at(-1)).includes(dict[name]), tr(all.at(-1)));
    for (let n = 1; n <= 2; n++) {
      const draws = [0, roll, 0.5];
      const game = createFishing(saved, () => draws.shift());
      const cast = game.cast({ city, kind, month }, T);
      const landed = game.hook(cast.bite);
      assert.equal(landed.name, name);
      assert.equal(landed.first, n === 1);
      assert.equal(saved.fish.log[name].city, city);
      assert.equal(saved.fish.log[name].n, n);
      assert.equal(draws.length, 0);
    }
  }
  assert(!fishIn('sea', 12, '경남 고성군').some(f => f[0] === '도루묵'));
  // Completion of the original collection survives an update.
  const log = cd.fishing.saved.log;
  const snapshot = { ...log };
  for (const name of Object.keys(log)) delete log[name];
  for (const [name,,,,,area] of FISH) if (!area) log[name] = { n: 1, best: 21, first: T, city: '부산' };
  assert(cd.fishCard().got);
  delete log[FISH[0][0]];
  assert(!cd.fishCard().got);
  for (const name of Object.keys(log)) delete log[name];
  Object.assign(log, snapshot);
}
process.exit(0);
