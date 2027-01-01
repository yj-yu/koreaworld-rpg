import { walkPhotoRows } from '../public/journey/walk-photo-data.js';
import { tourPhotoRows } from '../public/journey/photo-tour.js';
// 지방 사진 명소(public/journey/scenic-core.js): 광역시 밖 도시 명소와 국가유산, 언덕에서 사진 모드(F2)를 켜면 명소 쪽으로 구도를 잡고
// 엽서 앨범에 담음(처음 XP), 엽서(Shift+P)도 그곳에서 되고 앨범에, J 창 앨범 카드, 알림 정도, 여정 안내, 영어. 바깥 그림 없음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const en = JSON.parse(rd('public/i18n/en.json'));
const { scenicSpots, frame, createAlbum, SCENE_R, AVOID_M, SCENE_REWARD, KINDS, SKIP } = await import('../public/journey/scenic-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { PHOTO_DATA, regionalPhotoRows } = await import('../public/journey/photo-data.js');
const { VIEW_DATA } = await import('../public/journey/view-data.js');

// 1. 명소 고르기: 데이터에서만
const metro = PHOTO_DATA.cities.map(c => c.id);
const avoid = [...PHOTO_DATA.cities.flatMap(c => c.spots.map(s => { const [x, z] = toXZ(s[2], s[3]); return { x, z }; })), ...VIEW_DATA.views.map(v => { const [x, z] = toXZ(v[2], v[3]); return { x, z }; })];
const L = scenicSpots(CITY_DATA.cities, toXZ, { skipCities: metro, avoid });
const cities = new Set(L.map(s => s.city));
assert.ok(L.length >= 30 && cities.size >= 25, `${L.length} spots in ${cities.size} cities`);
const regional = new Map([...regionalPhotoRows(), ...tourPhotoRows(), ...walkPhotoRows()].map(row => [row[1], row]));
for (const s of L) {
  const c = CITY_DATA.cities.find(x => x.id === s.city);
  const row = regional.get(s.id)?.slice(2) ?? c.spots.find(r => r[0] === s.name);
  assert.ok(row && KINDS.includes(row[1]) && !metro.includes(s.city) && !SKIP.test(s.name), s.name);
  assert.equal(s.name, row[0]);
  assert.deepEqual([s.x, s.z], toXZ(row[2], row[3]));
  assert.ok(avoid.every(a => Math.hypot(a.x - s.x, a.z - s.z) >= AVOID_M), s.name + ' overlaps a photo spot or summit');
  assert.equal(s.cityName, c.name);
}
assert.equal(new Set(L.map(s => s.id)).size, L.length);
for (const n of ['경주 첨성대', '전주 한옥마을', '단양 도담삼봉']) assert.ok(L.some(s => s.name === n), 'has ' + n);
for (const n of ['과천 정부과천청사', '고양 킨텍스(KINTEX)', '김포 라베니체 수변상가', '한라산 백록담']) assert.ok(!L.some(s => s.name === n), 'skips ' + n);
assert.deepEqual(scenicSpots(CITY_DATA.cities, toXZ, { skipCities: metro, avoid }).map(s => s.id), L.map(s => s.id), 'fixed');

// 2. 구도: 카메라 앞(-sin yaw, -cos yaw)이 명소 쪽, 높은 명소면 더 올려다봄, 범위 안
const t = { x: 100, z: -300 };
for (const p of [{ x: 0, z: 0 }, { x: 400, z: 50 }, { x: -50, z: -700 }]) {
  const f = frame(p, t), d = Math.hypot(t.x - p.x, t.z - p.z), fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw);
  assert.ok((fx * (t.x - p.x) + fz * (t.z - p.z)) / d > 0.9999, 'faces the sight');
}
const flat = frame({ x: 0, z: 0 }, t, () => 0), hill = frame({ x: 0, z: 0 }, t, (x, z) => (z < -100 ? 120 : 0));
assert.ok(hill.pitch < flat.pitch && flat.pitch <= 0.45 && hill.pitch >= -0.3, `${flat.pitch} ${hill.pitch}`);
assert.ok(Number.isFinite(frame({ x: 0, z: 0 }, t, () => NaN).pitch) && Number.isFinite(frame({ x: 0, z: 0 }, t, () => { throw Error('x'); }).pitch));

// 3. 앨범
const sv = { album: { bad: 3, ok: { p: '옛 장소', k: '📮', t: 1, l: 1, n: 1 } } }, A = createAlbum(sv);
assert.deepEqual(Object.keys(sv.album), ['ok'], 'bad entries dropped');
assert.ok(A.add('s:a', '가', '🖼️', 10).first && !A.add('s:a', '가', '🖼️', 20).first);
assert.deepEqual([sv.album['s:a'].t, sv.album['s:a'].l, sv.album['s:a'].n], [10, 20, 2]);
A.add('p:b', '나', '📮', 15); assert.deepEqual(A.list().map(e => e.id), ['s:a', 'p:b', 'ok'], 'newest first');
assert.equal(createAlbum({ album: [1] }).count(), 0);

// 4. 게임
const toasts = [], rewards = [], timers = [];
let poll = null, pm = false;
globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
globalThis.setTimeout = fn => { timers.push(fn); return 0; }; globalThis.clearTimeout = () => {};
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: c => c === 'photo-mode' && pm } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 }, camYaw: 0, camPitch: 0.28 }, env: {}, map: { dest: null }, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
assert.deepEqual(cd.scenic.map(s => s.id), L.map(s => s.id), 'game uses the same list');
const sp = cd.scenic.find(s => s.name === '경주 첨성대'), at = { x: sp.x + 150, z: sp.z + 60 }, far = { x: sp.x + 9000, z: sp.z };
const tick = (p, mode = 'walk') => { G.st.mode = mode; G.st.pos.x = p.x; G.st.pos.z = p.z; poll(); };
const run = () => { while (timers.length) timers.shift()(); };
tick(far); run(); toasts.length = 0;
tick(at); run();
assert.ok(toasts.includes('🖼️ 경주 첨성대: F2 사진 모드로 구도 잡기'), toasts.join(' | '));
toasts.length = 0; pm = true; tick(at); run();
const fx = -Math.sin(G.st.camYaw), fz = -Math.cos(G.st.camYaw), d = Math.hypot(sp.x - at.x, sp.z - at.z);
assert.ok((fx * (sp.x - at.x) + fz * (sp.z - at.z)) / d > 0.9999, 'camera turned to the sight');
assert.ok(G.st.camPitch < 0.28 && G.st.camPitch > -0.3, 'gentle pitch ' + G.st.camPitch);
assert.ok(toasts.includes(`🖼️ 엽서 앨범에 담았어요: 경주 첨성대 (1/${L.length}) +${SCENE_REWARD[0]} XP`), toasts.join(' | '));
assert.deepEqual(rewards.at(-1), SCENE_REWARD);
assert.equal(JSON.parse(mem.get('koreaCityStamps')).album['s:' + sp.id].p, '경주 첨성대', 'saved with the place name');
// 켜 둔 채로는 다시 안 잡음, 껐다 켜면 다시(XP 없음)
const nR = rewards.length; G.st.camYaw = 1.234; toasts.length = 0; tick(at); assert.equal(G.st.camYaw, 1.234, 'only on the moment photo mode turns on');
pm = false; tick(at); pm = true; tick(at);
assert.ok(toasts.includes('🖼️ 경주 첨성대 구도를 잡았어요 (앨범에 있어요)') && rewards.length === nR);
assert.equal(cd.album.saved['s:' + sp.id].n, 2);
// 멀리서나 운전 중에는 그냥 사진 모드
pm = false; tick(far); G.st.camYaw = 0.5; pm = true; tick(far); assert.equal(G.st.camYaw, 0.5, 'no sight nearby');
pm = false; tick(at, 'drive'); pm = true; tick(at, 'drive'); assert.equal(G.st.camYaw, 0.5, 'not while driving');
pm = false; G.st.mode = 'walk';
// 엽서(Shift+P)도 그곳에서, 앨범에
const pl = cd.checkPost(at.x, at.z); assert.deepEqual([pl?.id, pl?.place, pl?.kind], ['s:' + sp.id, '경주 첨성대', '🖼️'], 'postcard works at a regional sight');
assert.ok(rd('public/journey/city-discovery.js').includes("core.saved.post[pl.id] = (core.saved.post[pl.id] || 0) + 1; album.add(pl.id, pl.place, '📮', now); save();"), 'postcards go into the album');
// J 창 카드
const card = cd.albumCard(far.x, far.z);
assert.equal(card.title, '🖼️ 엽서 앨범 (1)');
assert.ok(card.desc.startsWith('🖼️ <span>경주 첨성대</span> ') && card.desc.includes(' x2') && card.desc.includes(`<span>지방 사진 명소 1/${L.length}</span>`) && card.btns.length === 1);
// Exercise the actual quest binding, including the original next-spot action.
{
  const source = rd('public/quests/quests.js');
  const start = source.indexOf('if (cd.albumCard) {');
  const end = source.indexOf('\n            }', start);
  assert.ok(start >= 0 && end > start);
  const binding = source.slice(start, end).replace('import.meta.url', 'base');
  const render = new Function('cd', 'P', 'addCard', 'toggle', 'guide', 'base', binding + '\n}');
  const calls = [];
  let args;
  const model = { ...card, btns: [['다음', () => calls.push('go')]] };
  render({ albumCard(x, z) { assert.deepEqual([x, z], [12, 34]); return model; } },
    { x: 12, z: 34 }, (...a) => { args = a; }, value => calls.push(value),
    (label, load) => [label, load], new URL('../public/quests/quests.js', import.meta.url));
  const { openAlbumDirectory } = await import('../public/journey/album-directory.js');
  assert.equal(await args[3][1][1](), openAlbumDirectory);
  assert.deepEqual(args.slice(0, 3), [card.got, card.title, card.desc]);
  assert.deepEqual(args[3].map(([label]) => label), ['다음', '사진 명소 찾기']);
  args[3][0][1]();
  assert.deepEqual(calls, [false, 'go']);
}

// 조용히: 다가갈 때 안내 숨김, 처음 담기(보상)는 보임
cd.setToastLevel('quiet'); toasts.length = 0;
const sp2 = cd.scenic.find(s => s.name === '전주 한옥마을'), at2 = { x: sp2.x + 100, z: sp2.z };
tick(at2); run(); assert.ok(!toasts.some(m => m.includes('F2 사진 모드로')), 'quiet hides the hint');
pm = true; tick(at2); run(); assert.ok(toasts.some(m => m.startsWith('🖼️ 엽서 앨범에 담았어요: 전주 한옥마을')), 'quiet shows the reward');
pm = false; cd.setToastLevel('all');

// 5. 여정 안내, 영어
const ph = cd.guide().find(s => s.id === 'photo').desc;
assert.ok(ph.includes(`지방 도시 명소 ${L.length}곳 ${SCENE_R}m 안에서`) && ph.includes(`+${SCENE_REWARD[0]} XP`) && ph.includes('<kbd>F2</kbd>'));
for (const k of ['🖼️ {0}: F2 사진 모드로 구도 잡기', '🖼️ 엽서 앨범에 담았어요: {0} ({1}/{2}) +{3} XP', '🖼️ {0} 구도를 잡았어요 (앨범에 있어요)', '🖼️ 엽서 앨범 ({0})', '🖼️ 다음 사진 명소로', '지방 사진 명소 {0}/{1}', '그 밖에 {0}장', '지방 도시 명소에서 사진 모드(F2)를 켜거나 엽서(Shift+P)를 저장하면 여기에 모여요'])
  assert.ok(en[k] && !/[가-힣]/.test(en[k]), 'en: ' + k);
assert.ok(!/<img|url\(|https?:/.test(rd('public/journey/scenic-core.js')), 'no outside images');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/scenic-core.js')));

// An extra photo site can be well outside its town's arrival circle. Its own
// camera, postcard and save identity still work without a town stamp.
assert.ok(VIEW_DATA.views.some(v => v[0] === '목포 유달산'));
assert.ok(!cd.scenic.some(s => s.name === '유달산'), 'summit already owns this reward');
const coastSpot = cd.scenic.find(s => s.id === 'h1363605000000');
assert.equal(coastSpot.name, '목포 갓바위 풍화혈');
const from = { x: coastSpot.x + 90, z: coastSpot.z };
tick(from); run(); pm = true; tick(from); run();
const key = 's:' + coastSpot.id;
assert.equal(cd.checkPost(from.x, from.z)?.id, key);
const stored = JSON.parse(mem.get('koreaCityStamps')).album;
assert.equal(stored[key].p, coastSpot.name);
assert.equal(stored['s:' + sp.id].p, sp.name);
assert.ok(createAlbum({ album: stored }).has(key));

// Replay the real camera toggle and postcard selector for every new
// subject. A nearby town stamp may also pay out during the approach.
const walkIds = new Set([...walkPhotoRows()].map(row => row[1]));
const shots = cd.scenic.filter(s => walkIds.has(s.id));
assert.equal(shots.length, walkIds.size);
for (const s of shots) {
  const pos = { x: s.x + 80, z: s.z };
  const id = 's:' + s.id;
  pm = false; tick(pos); run();
  assert.equal(cd.checkPost(pos.x, pos.z)?.id, id);
  const before = rewards.length;
  pm = true; tick(pos); run();
  assert.deepEqual(rewards.slice(before), [SCENE_REWARD], id);
  pm = false; tick(pos); run();
  pm = true; tick(pos); run();
  assert.equal(rewards.length, before + 1, id);
}
const reloaded = createAlbum(JSON.parse(mem.get('koreaCityStamps')));
for (const s of shots) {
  const id = 's:' + s.id;
  assert.equal(reloaded.saved[id].p, s.name);
  assert.equal(reloaded.saved[id].n, 2);
  assert.equal(reloaded.add(id, s.name, 'photo').first, false);
}
assert.ok(reloaded.has(key) && reloaded.has('s:' + sp.id));

console.log(`[PASS] regional photo: ${L.length} sights in ${cities.size} municipalities, including ${regional.size} supplemental locations. F2, postcard, album, navigation, saves and English.`);
