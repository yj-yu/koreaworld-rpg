// 길고양이(public/journey/cat-core.js, city-discovery.js checkCats,catsCard, quests.js J 카드): 지방 도시 길을 걸으면 30초마다 25% 확률로
// 둘레 7~11 m 빈 땅(차도,물,건물,비탈 아님)에 고양이 한 마리(메시 1개). 천천히 다가가면 친해져 털 무늬 도감, 뛰어 오면 달아남
// Run: node tests/street-cats.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createCats, COATS, CAT_REWARD, SPAWN_S, SPAWN_P, PET_R, SPOOK_R, SLOW, FAST, LIFE_S, GONE_R, STAY_S } = await import('../public/journey/cat-core.js');

// 1. 털 무늬: 흔한 일반 이름 6가지
assert.equal(COATS.length, 6); assert.equal(new Set(COATS.map(c => c.id)).size, 6);
for (const c of COATS) assert.ok(/^[가-힣]+ 고양이$/.test(c.name) || c.name === '삼색 고양이', c.name);

// 2. 규칙(운은 주입)
{
  let r = 0; const sv = {}, k = createCats(sv, () => r);
  const go = (o, secs, t0) => { let ev = null; for (let i = 0; i <= secs * 2 && !ev; i++) ev = k.step({ city: '부산', x: 0, z: 0, speed: 0, onFoot: true, now: t0 + i * 500, ok: null, ...o }); return ev; };
  assert.equal(go({ city: null }, 120, 0), null, 'no city, no cat');
  assert.equal(go({ onFoot: false }, 120, 2e5), null, 'not on foot');
  r = .3; assert.equal(go({}, SPAWN_S * 3, 4e5), null, 'rolls at or above 0.25 find nothing');
  r = 0; const sp = go({ ok: (x, z) => x < 0 }, SPAWN_S + 1, 6e5);
  assert.equal(sp?.type, 'spawn'); const c = sp.cat;
  assert.ok(c.x < 0 && Math.hypot(c.x, c.z) >= 6.9 && Math.hypot(c.x, c.z) <= 11.1, 'placed on an allowed spot 7 to 11 m away');
  assert.equal(c.coat.id, 'cheese');
  assert.ok(Math.abs(Math.atan2(0 - c.x, 0 - c.z) - c.yaw) < 1e-9, 'faces the player');
  // 빠르면 달아남
  let t = 7e5;
  assert.equal(k.step({ city: '부산', x: c.x + 5, z: c.z, speed: FAST + 1, onFoot: true, now: t }).type, 'spook');
  assert.equal(k.cat, null);
  // 다시: 천천히 다가가면 친해짐(처음), STAY_S 뒤 떠남
  const s2 = go({ ok: null }, SPAWN_S + 1, 8e5); assert.equal(s2.type, 'spawn');
  t = 9e5; assert.equal(k.step({ city: '부산', x: s2.cat.x + 3, z: s2.cat.z, speed: 1, onFoot: true, now: t }), null, 'not yet close');
  const pet = k.step({ city: '부산', x: s2.cat.x + 2, z: s2.cat.z, speed: SLOW - .5, onFoot: true, now: t + 500 });
  assert.deepEqual([pet.type, pet.first, pet.got, pet.n, pet.all], ['pet', true, 1, 6, false]);
  assert.ok(sv.cats.coats[s2.cat.coat.id] && sv.cats.cities['부산'] === 1);
  assert.equal(k.step({ city: '부산', x: s2.cat.x + 2, z: s2.cat.z, speed: 0, onFoot: true, now: t + 1000 }), null);
  assert.equal(k.step({ city: '부산', x: s2.cat.x + 2, z: s2.cat.z, speed: 0, onFoot: true, now: t + 600 + STAY_S * 1000 }).type, 'gone');
  // 오래 두거나 멀어지면 떠남
  const s3 = go({}, SPAWN_S + 1, 1e6); assert.equal(s3.type, 'spawn');
  assert.equal(k.step({ city: '부산', x: GONE_R + 20, z: 0, speed: 1, onFoot: true, now: 1.1e6 }).type, 'gone');
  const s4 = go({}, SPAWN_S + 1, 2e6); assert.equal(s4.type, 'spawn');
  assert.equal(k.step({ city: '부산', x: 0, z: 0, speed: 0, onFoot: true, now: s4.cat.t + LIFE_S * 1000 + 1 }).type, 'gone');
  // 놓을 자리가 없으면 없음
  assert.equal(go({ ok: () => false }, SPAWN_S + 1, 3e6), null);
  const bad = { cats: { coats: [1], cities: 'x' } }; createCats(bad); assert.deepEqual(bad.cats, { coats: {}, cities: {} });
}
// 모두 모으면 all 한 번
{
  const sv = {}; let i = 0; const seq = [];
  const k = createCats(sv, () => { const v = seq.length ? seq.shift() : 0; return v; });
  let all = 0, firsts = 0;
  for (let n = 0; n < 40 && firsts < 6; n++) {
    const t0 = 1e7 * (n + 1); let sp = null;
    for (let j = 0; j <= (SPAWN_S + 1) * 2 && !sp; j++) sp = k.step({ city: '대구', x: 0, z: 0, speed: 0, onFoot: true, now: t0 + j * 500 });
    assert.equal(sp?.type, 'spawn');
    const p = k.step({ city: '대구', x: sp.cat.x + 1, z: sp.cat.z, speed: 0, onFoot: true, now: t0 + 1e5 });
    if (p.first) firsts++; if (p.all) all++;
    k.step({ city: '대구', x: 0, z: 0, speed: 0, onFoot: true, now: t0 + 2e5 });
    void i;
  }
  assert.equal(firsts, 6, 'unmet coats come up until all 6 are met'); assert.equal(all, 1); assert.ok(k.progress().done);
}

// 3. 게임: 실제 city-discovery, 부산 서면 골목(동쪽 5~8 m 는 차도)
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let T = Date.parse('2026-12-14T15:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener() {} }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const [px, pz] = toXZ(35.1577, 129.0596);
const scene = new THREE.Scene();
const collider = { kindAt: (x, z) => (x > px + 5 && x < px + 8 ? 1 : 0), roofAt: () => -Infinity };
const G = { THREE, scene, st: { pos: { x: px, z: pz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, coverAt: () => 1, streamer: { collider }, traffic: { riding: null, agents: [] } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-cat'); assert.ok(box);
const R0 = Math.random; Math.random = () => 0;
let p = [px, pz], ev = null;
const tick = (x = p[0], z = p[1]) => { T += 500; p = [x, z]; return cd.checkCats(x, z, T); };
for (let i = 0; i < (SPAWN_S + 2) * 2 && !(ev = tick()); i++);
assert.equal(ev?.type, 'spawn', 'a cat in Busan within ~30 s at roll 0');
const c = ev.cat, mesh = scene.getObjectByName('journey-cat');
assert.ok(mesh?.isMesh && mesh.geometry.index.count > 0, 'one mesh');
assert.equal(scene.children.filter(o => o.name === 'journey-cat').length, 1);
assert.ok(!(c.x > px + 5 && c.x < px + 8), 'not on the carriageway');
assert.ok(box.classList.contains('on') && box.innerHTML.includes('🐈 길고양이: 치즈 고양이') && box.innerHTML.includes('천천히 걸어서 다가가 보세요'), box.innerHTML);
// 1.5 m/s 로 다가감
const D0 = Math.hypot(c.x - px, c.z - pz), ux = (c.x - px) / D0, uz = (c.z - pz) / D0;
let pet = null;
for (let i = 1; i < 40 && !pet; i++) { const e = tick(px + ux * .75 * i, pz + uz * .75 * i); if (e?.type === 'pet') pet = e; else assert.ok(!e || e.type !== 'spook', 'slow walk does not spook'); }
assert.ok(pet?.first, 'befriended');
assert.equal(all.length, 1); assert.match(all[0], /^🐈 부산 골목에서 치즈 고양이와 친해졌어요 \(고양이 도감 1\/6\) \+20 XP$/);
assert.deepEqual(paid, [CAT_REWARD.coat]);
assert.ok(box.innerHTML.includes('골골골 소리를 내며 머리를 비볐어요'));
assert.ok(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"cats"')))).cats.coats.cheese);
for (let i = 0; i < (STAY_S + 1) * 2; i++) tick();
assert.equal(scene.getObjectByName('journey-cat'), undefined, 'mesh removed after it leaves');
// 다음 고양이: 뛰어서 다가가면 달아남, 알림 없음
ev = null; for (let i = 0; i < (SPAWN_S + 2) * 2 && !(ev = tick()); i++);
assert.equal(ev?.type, 'spawn');
const c2 = ev.cat, D2 = Math.hypot(c2.x - p[0], c2.z - p[1]), vx = (c2.x - p[0]) / D2, vz = (c2.z - p[1]) / D2, q0 = [...p];
let sp = null; for (let i = 1; i < 20 && !sp; i++) { const e = tick(q0[0] + vx * 3 * i, q0[1] + vz * 3 * i); if (e?.type === 'spook') sp = e; }
assert.ok(sp, 'running at it (6 m/s) spooks it'); assert.equal(all.length, 1);
assert.ok(box.innerHTML.includes('놀라서 달아났어요') && !scene.getObjectByName('journey-cat'));
// 운전하면 고양이 치움, 서울은 고양이 없음
ev = null; for (let i = 0; i < (SPAWN_S + 2) * 2 && !(ev = tick()); i++);
assert.equal(ev?.type, 'spawn'); G.st.mode = 'drive'; tick(); assert.equal(cd.cats.cat, null); assert.equal(scene.getObjectByName('journey-cat'), undefined); G.st.mode = 'walk';
const [sx, sz] = toXZ(37.5665, 126.978);
for (let i = 0; i < 200; i++) assert.ok(tick(sx, sz) == null || tick(sx, sz)?.type === 'gone');
assert.equal(scene.getObjectByName('journey-cat'), undefined, 'no cats in Seoul');
Math.random = R0;
const card = cd.catsCard();
assert.equal(card.title, '🐈 고양이 도감 (1/6)'); assert.ok(card.desc.includes('✅ <span>치즈 고양이</span>') && card.desc.includes('⬜ <span>흰 고양이</span>') && card.desc.includes('만난 도시'), card.desc);

// 4. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkSkip(G.st.pos.x, G.st.pos.z); safe.checkCats(G.st.pos.x, G.st.pos.z);'));
const catEntry = qs.slice(qs.indexOf('if (cd.catsCard)'), qs.indexOf('if (cd.errandCard)'));
assert.match(catEntry, /if \(cd\.catsCard\)\s*\{\s*const v = cd\.catsCard\(\);\s*addCard\(v\.got, v\.title, v\.desc, \[\s*guide\('고양이로 하루'/);
assert.ok(catEntry.includes("await import('../journey/alley/open.js')"));
assert.ok(catEntry.includes('return () => openAlley(cd, THREE)'));
for (const s of [rd('public/journey/cat-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
assert.equal(tr(all[0]), '🐈 Cats befriended (1/6): Orange tabby in Busan +20 XP');
for (const k of COATS) { const s = tr(`🐈 대구 골목에서 ${k.name}와 친해졌어요 (고양이 도감 2/6) +20 XP`); assert.ok(!/[가-힣]/.test(s) && s.includes(tr(k.name) + ' in Daegu'), s); assert.ok(!/[가-힣]/.test(tr('🐈 길고양이: ' + k.name))); }
assert.equal(tr('🏆 고양이 도감 6가지 모두! +100 XP, 1,000원'), '🏆 All 6 cat coats! +100 XP, 1,000 won');
assert.equal(tr('🐈 고양이 도감 (1/6)'), '🐈 Cats befriended (1/6)');
for (const s of ['천천히 걸어서 다가가 보세요', '골골골 소리를 내며 머리를 비볐어요', '놀라서 달아났어요. 다음엔 천천히 걸어서 다가가 보세요', '만난 도시', '(뛰면 달아나요)', '지방 도시 골목을 걷다 보면 가끔 길고양이가 앉아 있어요']) assert.ok(!/[가-힣]/.test(tr(s)), s);

console.log(`[PASS] street cats: ${COATS.length} generic coats; in a regional city on foot a ${SPAWN_P * 100}% roll every ${SPAWN_S} s puts a cat 7 to 11 m away on open ground (not carriageway, water, building or slope), facing you; walk up slowly (< ${SLOW} m/s, ${PET_R} m) to befriend it (album, +${CAT_REWARD.coat[0]} XP first time, all-6 bonus once), run (> ${FAST} m/s within ${SPOOK_R} m) and it bolts; real city-discovery in Busan: one InstancedMesh while the cat is out, disposed after, box text, toast, reward, save; nothing while driving or in Seoul; J card; English`);
process.exit(0);
