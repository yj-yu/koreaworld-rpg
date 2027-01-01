// 여행 업적: 지역 놀이 10가지(도시 도장, 맛 지도, 사진, 정상 전망, 철도 역, 교통 패스, 기념품, 오일장 구경, 축제 구경, 시티 투어)의
// 배지(⬜ 🥉 🥈 🥇)와 막대, 장과 축제 구경 기록(알림 없이), 가장 가까운 못 한 것 '다음 추천'(하고 있는 투어 먼저), 지도 표시와 가기 단추,
// J 창 카드(quests.js), 실제 게터 G, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { tier, summarize, suggest, barHtml, TIERS } = await import('../public/journey/achieve-core.js');

// 1. 배지 단계, 요약, 추천
assert.deepEqual([tier(0, 10), tier(1, 10), tier(4, 10), tier(5, 10), tier(10, 10)], [0, 1, 1, 2, 3]);
assert.equal(tier(5, 6, 5), 3, 'goal below total (transit pass 5 of 6)');
const sm = summarize([{ key: 'a', icon: 'A', name: 'a', got: 3, n: 3 }, { key: 'b', icon: 'B', name: 'b', got: 1, n: 4 }, { key: 'z', icon: 'Z', name: 'z', got: 0, n: 0 }]);
assert.equal(sm.total, 2, 'empty categories hidden'); assert.equal(sm.gold, 1); assert.equal(sm.pct, Math.round((1 + .25) / 2 * 100));
assert.ok(barHtml(sm.rows[1]).includes('width:25%') && barHtml(sm.rows[1]).includes(TIERS[1]));
assert.equal(suggest([{ x: 10, z: 0 }, { x: 3, z: 4, k: 1 }, { x: NaN, z: 0 }], 0, 0).k, 1);
assert.equal(suggest([{ x: 1, z: 0 }, { x: 900, z: 0, prefer: true, k: 2 }], 0, 0).k, 2, 'an active tour comes first');
assert.equal(suggest([], 0, 0), null);

// 2. 게임
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const mapApi = { dest: null, drawMini() {} }, st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const G = { st, map: mapApi, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], tps = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tps.push([x, z, l]) });
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const dr = PHOTO_DATA.cities.find(c => c.id === '대구').spots.find(s => s[0] === '두류공원'), [dx, dz] = toXZ(dr[2], dr[3]);
// No festival is scheduled for this fixture. The host date may be
// New Year's Eve, when real festival recommendations are expected.
const quiet = Date.UTC(2026, 0, 4, 3);
let c = cd.achieveCard(dx + 30, dz, quiet);
assert.deepEqual(c.rows.map(r => r.key), ['city', 'food', 'photo', 'view', 'rail', 'pass', 'souv', 'market', 'fest', 'tour']);
assert.ok(c.rows.every(r => r.badge === '⬜' && r.got === 0)); assert.equal(c.title, '🏅 여행 업적 (금 배지 0/10, 0%)');
assert.equal(c.rows.find(r => r.key === 'pass').goal, 5);
// 추천: 후보 중 가장 가까운 것(30 m 옆 두류공원 사진 명소)
assert.equal(c.next.key, 'photo'); assert.equal(c.next.label, '두류공원'); assert.ok(c.next.d < 31);
const cands = cd.achieveCands(dx + 30, dz, quiet);
assert.deepEqual(new Set(cands.map(k => k.key)), new Set(['city', 'food', 'photo', 'view', 'rail', 'pass', 'market', 'tour']), 'festivals only when one is on');
assert.ok(c.desc.includes('💡 다음 추천: 📸 <span>두류공원</span> 30m'));
// 단추: 지도 표시, 가기
c.btns[0][1](); assert.equal(mapApi.dest.label, '두류공원'); assert.equal(toasts.at(-1), '🧭 두류공원 30m, 지도에 표시');
c.btns[1][1](); assert.deepEqual(tps.at(-1), [c.next.x, c.next.z, '두류공원']);
// 하고 있는 투어는 멀어도 먼저
cd.startTour('부산'); c = cd.achieveCard(dx + 30, dz);
assert.equal(c.next.key, 'tour'); assert.ok(c.next.label.startsWith('시티 투어 다음 정류장 ')); cd.stopTour();

// 3. 장 구경 기록(장날, 장 서는 시간, 400 m 안), 알림은 그대로 하나
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const { createMarketCore } = await import('../public/journey/market-core.js');
const mc = createMarketCore(MARKET_DATA, toXZ), m = mc.markets[0];
let day = Date.UTC(2026, 11, 1, 1, 30); while (!mc.isDay(m, day)) day += 864e5;
const nT = toasts.length;
let off = day + 864e5; while (mc.isDay(m, off)) off += 864e5;
cd.checkMarket(m.x + 380, m.z, off);
assert.equal(cd.achieveCard(0, 0).rows.find(r => r.key === 'market').got, 0, 'not on a non-market day');
cd.checkMarket(m.x + 500, m.z, day); assert.equal(cd.achieveCard(0, 0).rows.find(r => r.key === 'market').got, 0, 'not beyond 400 m');
cd.checkMarket(m.x + 380, m.z, day);
let row = cd.achieveCard(0, 0).rows.find(r => r.key === 'market'); assert.equal(row.got, 1); assert.equal(row.badge, '🥉');
assert.equal(toasts.slice(nT).filter(t => t.startsWith('🧺')).length, 1, 'market toast unchanged (once a day)');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).mktv[m.name]);
// 축제 구경: 기간 중 400 m 안
const { FEST_DATA } = await import('../public/journey/festival-data.js');
const { createFestivalCore } = await import('../public/journey/festival-core.js');
const fc = createFestivalCore(FEST_DATA, toXZ), f = fc.fests[0];
let fd = Date.UTC(2026, 0, 1, 3); while (!fc.active(f, fd)) fd += 864e5;
assert.ok(cd.achieveCands(f.x, f.z, fd).some(k => k.key === 'fest' && k.label === f.name), 'active festival suggested');
cd.checkFest(f.x + 390, f.z, fd);
assert.equal(cd.achieveCard(0, 0).rows.find(r => r.key === 'fest').got, 1);
assert.ok(!cd.achieveCands(f.x, f.z, fd).some(k => k.key === 'fest' && k.label === f.name), 'visited festival not suggested');

// 4. 진행: 사진 모두 → 🥇, 금 배지와 퍼센트(패스 5/6 목표는 1번에서)
for (const s of cd.photo.spots) cd.photo.saved[s.id] = 1;
c = cd.achieveCard(dx, dz);
assert.equal(c.rows.find(r => r.key === 'photo').badge, '🥇');
assert.ok(!cd.achieveCands(dx, dz).some(k => k.key === 'photo'), 'no photo suggestion once all are stamped');
assert.ok(/금 배지 1\/10/.test(c.title), c.title);
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.achieveCard) {'));

// 5. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
assert.equal(tr(c.title), '🏅 Journey achievements (gold 1/10, ' + c.title.match(/(\d+)%/)[1] + '%)');
for (const r of c.rows) assert.ok(!/[가-힣]/.test(tr(r.name)), 'row ' + tr(r.name));
for (const k of [...cd.achieveCands(dx + 30, dz), ...cd.achieveCands(m.x, m.z, day)]) assert.ok(!/[가-힣]/.test(tr(k.label)) && !/Dochak|Kkokdaegi|Beoseu|Jangnal/i.test(tr(k.label)), 'label ' + tr(k.label));
for (const t of ['💡 다음 추천: 📸', '🧭 추천 지도에 표시', '🚀 추천으로 가기', '🎉 지금 할 수 있는 것은 모두 했어요', '🧭 두류공원 30m, 지도에 표시']) assert.ok(!/[가-힣]/.test(tr(t)), tr(t));
console.log(`[PASS] achievements: 10 journey categories with badges and bars, market and festival visits recorded quietly, nearest next suggestion (active tour first), map mark and go, J card, English ("${tr(c.title)}")`);
