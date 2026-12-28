// 범종 치기(public/journey/bell-core.js, city-discovery.js checkBell,bellAct,bellCard, quests.js J 카드): 절(world-static heroLandmarks 'OO사')
// BELL_R m 안에서 예불 때(실제 한국 시각) 새벽 28번, 저녁 33번. 맥놀이(성덕대왕신종 측정 64.06, 64.38 Hz, 약 3초)가 두 번 지나야 치고, 골에 치면
// 맑은 울림. 다 치면 그 절 처음 한 번 BELL_XP.
// Run: node tests/temple-bell.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const B = await import('../public/journey/bell-core.js');
const { templeName, templeSites, templeTable, TEMPLES, templeAt, serviceAt, hum, beatPhase, createBells, BELL_R, MIN_BEATS, WIN, BEAT_HZ, BELL_XP, SERVICES } = B;
const kst = s => Date.parse(s + '+09:00');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const WS = JSON.parse(rd('public/data/world-static.json'));
const BEAT = 1000 / BEAT_HZ;

// 1. 절 자리, 예불 시각, 울림
{
  assert.equal(templeName('조계사 대웅전'), '조계사'); assert.equal(templeName('강남 봉은사 대웅전, 미륵대불'), '봉은사'); assert.equal(templeName('경주 불국사 전각'), '불국사');
  for (const n of ['안성 봉업사지 오층석탑', '김포국제공항 청사 & 관제탑', '곡성역사', '부산역 KTX 역사', '팽성읍객사', '사육신묘 의절사', '칠궁 사당', '서울역사박물관', '국회의사당', null, 3]) assert.equal(templeName(n), null, String(n));
  const S = templeSites(WS.heroLandmarks, toXZ), names = new Set(S.map(t => t.name));
  assert.equal(templeName('아산 현충사 본전'), null, 'Hyeonchungsa is a shrine without a temple bell');
  for (const name of ['공주 중학동 구 선교사 가옥', '순천 구 선교사 프레스턴 가옥']) assert.equal(templeName(name), null, name + ' is a missionary house');
  for (const name of ['울산 한국석유공사 본사', '한국전력공사 본관', '한국가스공사 사옥', '한국도로공사 본부']) {
    assert.equal(templeName(name), null, name);
  }
  for (const id of ['ulsan-knoc', 'sejong-sanil-silk-mill', 'mokpo-dongbonwonsa', 'busan-chungnyeolsa', 'tongyeong-chungnyeolsa']) {
    const place = WS.heroLandmarks.find(l => l.id === id);
    assert.ok(place, id);
    assert.equal(templeName(place.name), null, place.name);
    assert.equal(templeAt(S, ...toXZ(place.lat, place.lon)), null, id + ' must not offer the service');
  }
  assert.ok(S.some(t => t.id === 'miryang-pyochungsa'), 'Miryang Pyochungsa is still a Buddhist temple');
  for (const n of ['조계사', '봉은사', '불국사', '해인사', '통도사', '범어사', '법주사', '화엄사']) assert.ok(names.has(n), n);
  assert.ok(S.length >= 60, `${S.length} temples`);
  assert.ok(S.every(t => /사$/.test(t.name) && !/(청|역|객)사$/.test(t.name)));
  // 조계사(대웅전과 일주문 두 항목)는 하나
  assert.equal(S.filter(t => t.name === '조계사').length, 1);
  // the baked table the game uses (no network) is the same set as world-static, within 2 m
  const TT = templeTable(toXZ); assert.equal(TT.length, S.length, 'bell-core TEMPLES is stale: bake it again from world-static heroLandmarks');
  S.forEach((t, i) => { assert.equal(TT[i].id, t.id); assert.equal(TT[i].name, t.name); assert.ok(Math.hypot(TT[i].x - t.x, TT[i].z - t.z) < 2, t.id); });
  assert.ok(TEMPLES.every(r => r.length === 4 && typeof r[0] === 'string' && Number.isFinite(r[2]) && Number.isFinite(r[3])));
  const jg = S.find(t => t.name === '조계사');
  assert.equal(templeAt(S, jg.x + 30, jg.z), jg); assert.equal(templeAt(S, jg.x + BELL_R + 1, jg.z), null);
  // 예불: 새벽 4시 28번, 저녁 6시 33번, 낮 12시, 밤 11시 없음 (KST, UTC 서버 시계와 무관)
  assert.deepEqual(serviceAt(kst('2026-12-13T04:00:00')), { name: '새벽 예불', n: 28 }); assert.deepEqual(serviceAt(kst('2026-12-13T18:10:00')), { name: '저녁 예불', n: 33 });
  assert.equal(serviceAt(kst('2026-12-13T12:00:00')), null); assert.equal(serviceAt(kst('2026-12-13T23:00:00')), null);
  assert.deepEqual(SERVICES.map(s => s[3]), [28, 33]);
  // 맥놀이: 두 고유음 차이 0.32 Hz, 주기 약 3.1초. 한 번 친 울림은 골(위상 0.5)에서 0, 마루에서 감쇠만큼
  assert.ok(Math.abs(BEAT_HZ - 0.32) < 1e-9 && Math.abs(1 / BEAT_HZ - 3.125) < 1e-6);
  const t0 = 1e6; assert.ok(hum([t0], t0 + BEAT / 2) < 1e-6); assert.ok(Math.abs(hum([t0], t0 + BEAT) - Math.exp(-BEAT / 1000 / B.TAU)) < 1e-9);
  assert.ok(hum([t0], t0 + 60000) < hum([t0], t0 + BEAT) / 5, 'decays'); assert.equal(hum([t0], t0 - 1), 0);
  assert.ok(Math.abs(beatPhase(BEAT * 2.5 / 1000) - 0.5) < 1e-9);
  console.log(`[PASS] 1. ${S.length} temples from the hero landmarks (baked table matches) (no 사지, 청사, 역사, 객사, shrines), services 28 at dawn and 33 in the evening (KST), beat ${(1 / BEAT_HZ).toFixed(2)} s`);
}

// 2. 치기 규칙과 저장
{
  const saved = {}, b = createBells(saved), T = { id: 't1', name: '조계사' }, svc = { name: '새벽 예불', n: 28 };
  assert.deepEqual(b.strike(0), { ok: false, why: 'none' });
  assert.ok(b.start(T, svc)); assert.equal(b.start(T, svc), null, 'one at a time');
  let t = 1e6, r = b.strike(t); assert.ok(r.ok && r.good && r.n === 1, 'the first strike rings clear');
  assert.deepEqual(b.strike(t + BEAT * MIN_BEATS - 10), { ok: false, why: 'soon' }, 'too soon is not struck');
  r = b.strike(t + BEAT * (MIN_BEATS + 0.5) + WIN * BEAT * 0.9); assert.ok(r.ok && r.good && r.n === 2, 'in the trough window');
  t += BEAT * (MIN_BEATS + 0.5) + WIN * BEAT * 0.9;
  r = b.strike(t + BEAT * MIN_BEATS + 5); assert.ok(r.ok && !r.good && r.n === 3, 'at a crest: struck, not clear');
  t += BEAT * MIN_BEATS + 5;
  for (let i = 3; i < 28; i++) { t += BEAT * (MIN_BEATS + 0.5); r = b.strike(t); assert.ok(r.ok && r.good); }
  assert.ok(r.done && r.first && r.n === 28 && r.goodN === 27, JSON.stringify(r)); assert.equal(saved.bell.rings, 1); assert.deepEqual(saved.bell.temples.t1, { n: 1, best: 27 });
  b.stop(); b.start(T, svc); for (let i = 0; i < 28; i++) { t += BEAT * 3.5; r = b.strike(t); } assert.ok(r.done && !r.first); assert.deepEqual(saved.bell.temples.t1, { n: 2, best: 28 });
  const bad = { bell: { rings: -1, temples: { a: { n: 0, best: 1 }, b: { n: 2, best: 1 }, c: 'x' } } }; createBells(bad); assert.deepEqual(bad.bell, { rings: 0, temples: { b: { n: 2, best: 1 } } });
  const bad2 = { bell: [1] }; createBells(bad2); assert.deepEqual(bad2.bell, { rings: 0, temples: {} });
  console.log('[PASS] 2. strikes: refused before two beats, clear in the trough window, the count done saves the temple once (best clear rings)');
}

// 3. 게임: 조계사, 2026-12-13 18:10 KST, 걸음
const jg = templeSites(WS.heroLandmarks, toXZ).find(t => t.name === '조계사');
let T = kst('2026-12-13T18:10:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { o.on[t] = f; }, removeEventListener() {}, on: {}, dataset: {} }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
let fetched = 0; globalThis.fetch = () => { fetched++; throw Error('no network'); };
const G = { st: { pos: { x: jg.x + 20, y: 30, z: jg.z }, mode: 'walk' }, env: { tod: 'night' }, weather: { mode: 'clear', liveData: {} }, heightAt: () => 30, coverAt: () => 0,
  streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-bell'); assert.ok(box);
const look = (dt = 500) => { T += dt; return cd.checkBell(G.st.pos.x, G.st.pos.z, T); };
const click = a => box.on.click({ target: { dataset: { bell: a } } });
assert.equal(look(), true); assert.ok(box.classList.contains('on'));
assert.ok(box.innerHTML.includes('🔔 조계사 저녁 예불 범종') && box.innerHTML.includes('33번 칩니다') && box.innerHTML.includes('data-bell="strike"'), box.innerHTML);
// 차 안, 절 밖, 예불 밖이면 없음
G.traffic.riding = { id: 1 }; assert.equal(look(), false); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
const keep = G.st.pos; G.st.pos = { x: jg.x + BELL_R + 5, y: 30, z: jg.z }; assert.equal(look(), false); G.st.pos = keep;
const T0 = T; T = kst('2026-12-13T14:00:00'); assert.equal(look(0), false); T = T0; assert.equal(look(), true);
// 첫 타종: 울림 막대와 프레임 고리
assert.equal(cd.bellAct('strike', T).good, true); assert.ok(cd.bells.ring && rafQ.length === 1);
assert.ok(box.innerHTML.includes('🔔 조계사 저녁 예불 1/33번') && box.innerHTML.includes('맑은 울림 🔔') && /class="bl-bar"><i style="width:\d+%/.test(box.innerHTML), box.innerHTML);
// 너무 이르면 안 침
T += 1000; assert.equal(cd.bellAct('strike', T).why, 'soon'); assert.ok(box.innerHTML.includes('아직 울림이 커요'));
// 나머지 32번: 골에 31번, 한 번은 마루(맑지 않음)
let last = T - 1000;
for (let i = 2; i <= 33; i++) { T = last + BEAT * (i === 10 ? MIN_BEATS + 1 : MIN_BEATS + 0.5); last = T; look(0); const r = cd.bellAct('strike', T); assert.ok(r.ok && r.good === (i !== 10), i + ' ' + JSON.stringify(r)); }
assert.equal(cd.bells.ring, null); assert.deepEqual(all, [`🪷 조계사 저녁 예불 범종 33번 +${BELL_XP} XP`]); assert.deepEqual(paid, [[BELL_XP, 0]]);
assert.ok(box.innerHTML.includes('범종 33번을 다 쳤어요') && box.innerHTML.includes('맑은 울림 32번'), box.innerHTML);
const sv = JSON.parse([...mem.values()].find(v => v.includes('"bell"'))).bell; assert.deepEqual(sv.temples[jg.id], { n: 1, best: 32 }); assert.equal(sv.rings, 1);
// 두 번째는 XP 없음; 걸어 나가면 그만(친 수 알림), 예불이 끝나면 그만
T += 7000; look(); cd.bellAct('strike', T); G.st.pos = { x: jg.x + BELL_R + 5, y: 30, z: jg.z }; look(); assert.equal(cd.bells.ring, null); assert.ok(box.innerHTML.includes('🔔 조계사 범종 1번, 맑은 울림 1번'), box.innerHTML); G.st.pos = keep;
T += 6000; look(); cd.bellAct('strike', T); T = kst('2026-12-13T19:31:00'); look(0); assert.equal(cd.bells.ring, null); assert.ok(box.innerHTML.includes('🔔 저녁 예불이 끝났어요'), box.innerHTML);
assert.equal(paid.length, 1);
// 카드
const card = cd.bellCard(); assert.equal(card.title, '🔔 범종 치기 (1곳)'); assert.ok(card.desc.includes('<span>조계사</span> <small>1번, 맑은 울림 32번</small>'), card.desc);
console.log('[PASS] 3. game at Jogyesa 18:10 KST: panel only on foot near the temple at service time, 33 strikes (one at a crest) +XP once, saved, stops when walking off or when the service ends');

// 4. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkBell\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/const pollChecks = \{[^\n]*\bcheckBell\b/.test(cdSrc), 'in pollChecks');
assert.ok(qs.includes('if (cd.bellCard) { const v = cd.bellCard(); addCard(v.got, v.title, v.desc, []); }'));
assert.equal(fetched, 0, 'no network'); assert.ok(!/fetch\(/.test(rd('public/journey/bell-core.js')));
for (const s of [rd('public/journey/bell-core.js'), cdSrc, qs, rd('tests/temple-bell.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));
console.log('[PASS] 4. wiring: polled, quest card, baked temple table, no network');

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
for (const s of [...all, '🔔 조계사 저녁 예불 범종', '🔔 해인사 새벽 예불 범종', '33번 칩니다. 맥놀이(울림이 커졌다 잦아듦)가 잦아들 때 치면 맑게 울려요', '🔔 종 치기', '그만',
  '🔔 조계사 저녁 예불 12/33번', '맑은 울림 11번', '울림이 잦아드는 때에 치세요', '맑은 울림 🔔', '울림이 겹쳤어요. 잦아들 때 치세요', '아직 울림이 커요. 맥놀이가 두 번 지나고 잦아들 때 치세요',
  '🔔 조계사 저녁 예불 범종 33번을 다 쳤어요', '🔔 조계사 범종 1번, 맑은 울림 1번', '🔔 저녁 예불이 끝났어요', card.title, '1번, 맑은 울림 32번', '절에서 새벽 예불(4시 무렵) 28번, 저녁 예불(6시 무렵) 33번', `(절 ${BELL_R} m 안에서 걸을 때)`]) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}
// temple names read as one place name (not split like a person's name, 조계사 -> Cho Gyesa): Revised Romanization, one word ending in sa
assert.equal(tr(all[0]), `🪷 Jogyesa, evening service: 33 strikes +${BELL_XP} XP`);
for (const n of new Set(templeSites(WS.heroLandmarks, toXZ).map(t => t.name))) { const t = tr(`🔔 ${n} 범종 1번, 맑은 울림 1번`).replace(/^🔔 /, '').replace(/ bell:.*$/, ''); assert.ok(n === '해동용궁사' ? t === 'Haedong Yonggungsa' : /^[A-Z][a-z]+sa$/.test(t), n + ' -> ' + t); } // 해동용궁사 is written in two words
console.log(`[PASS] 5. English (${tr(all[0])}), every temple name one word`);
console.log('=== TEMPLE BELL TESTS PASSED ===');
process.exit(0);
