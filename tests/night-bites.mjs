// 야시장 밤참 길(public/journey/bites-core.js): 주말 밤(KST 금,토,일, 야시장이 여는 시각) 광역시 야시장(부산 부평깡통)에서 노점 4곳을 골목에 붙인 짧은 길,
// 미니맵 점선, 노점마다 등(그리기 2번), 걸어서 차례대로 들르면 +XP, 넷째에서 밤참 도장. 날이 바뀌면 처음부터, 도장 뒤엔 길 없음. J 카드, 안내, 영어
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const { BITES, BITE_N, BITE_R, BITE_DOWS, BITE_MIN_GAP, BITES_REWARD, resolveTrail, createBites, weekendNight } = await import('../public/journey/bites-core.js');
const { NIGHT_MARKETS, createNightMarkets } = await import('../public/journey/night-market.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// KST 시각 → UTC ms
const at = (mo, d, h) => Date.UTC(2026, mo - 1, d, 0) + (h - 9) * 36e5;
const FRI = at(12, 11, 21), SAT = at(12, 12, 21), SUN = at(12, 13, 21), MON = at(12, 14, 21), THU = at(12, 10, 21), FRI_EARLY = at(12, 11, 18);

// 1. 자료와 core
const METRO = ['부산', '대구', '인천', '광주', '대전', '울산', '서울'];
assert.deepEqual(BITE_DOWS, [5, 6, 0]);
for (const [id, list] of Object.entries(BITES)) {
  const m = NIGHT_MARKETS.find(q => q[0] === id);
  assert.ok(m && METRO.includes(m[2]), 'a metro city night market: ' + id);
  assert.ok(CITY_DATA.cities.some(c => c.id === m[2]));
  assert.equal(list.length, BITE_N);
  let len = 0;
  list.forEach(([icon, food, ex, sz], i) => {
    assert.equal([...new Intl.Segmenter().segment(icon)].length, 1); assert.ok(/^[가-힣 ]+$/.test(food) && food.length <= 8, food);
    assert.ok(Math.hypot(ex, sz) <= 120, 'within the market');
    if (i) len += Math.hypot(ex - list[i - 1][2], sz - list[i - 1][3]);
  });
  assert.ok(len > 150 && len < 500, 'a short walk ' + len);
}
const nm = createNightMarkets(toXZ), bp = nm.markets.find(m => m.id === 'busan-bupyeong'), dow = t => new Date(t + 9 * 36e5).getUTCDay();
assert.ok(weekendNight(nm.open, bp, FRI, dow(FRI)) && weekendNight(nm.open, bp, SAT, dow(SAT)) && weekendNight(nm.open, bp, SUN, dow(SUN)));
assert.ok(!weekendNight(nm.open, bp, THU, dow(THU)) && !weekendNight(nm.open, bp, MON, dow(MON)) && !weekendNight(nm.open, bp, FRI_EARLY, dow(FRI_EARLY)), 'weekend nights while open only');
assert.equal(resolveTrail(nm.markets.find(m => m.id === 'jeonju-nambu'), (x, z) => ({ x, z })), null, 'only markets with a trail');
assert.equal(resolveTrail(bp, (x, z) => (x > bp.x + 50 ? null : { x, z })), null, 'a stall without a road: no trail');
assert.equal(resolveTrail(bp, () => ({ x: bp.x, z: bp.z })), null, 'stalls snapped together: no trail');
assert.ok(BITE_MIN_GAP > BITE_R * 2);
{
  const sv = { bites: [], biteRun: { id: 'x', day: 'd', k: 9 } }, b = createBites(sv), t = resolveTrail(bp, (x, z) => ({ x, z }));
  assert.deepEqual(sv.bites, {}); assert.equal(b.at(t.id, 'D1'), 0); assert.deepEqual(sv.biteRun, { id: t.id, day: 'D1', k: 0 });
  const s = t.stalls;
  assert.equal(b.step(t, 'D1', s[1].x, s[1].z), null, 'in order only');
  assert.equal(b.step(t, 'D1', s[0].x + BITE_R + 0.5, s[0].z), null);
  assert.deepEqual(b.step(t, 'D1', s[0].x + BITE_R - 0.5, s[0].z, 1), { k: 1, stall: s[0], next: s[1], done: false });
  assert.equal(b.step(t, 'D1', s[0].x, s[0].z), null, 'counted once');
  assert.equal(b.at(t.id, 'D2'), 0, 'a new night starts over');
  for (const q of s) b.step(t, 'D2', q.x, q.z, 7);
  assert.ok(b.stamped(t.id) && sv.bites[t.id] === 7 && b.at(t.id, 'D3') === null);
  assert.equal(b.step(t, 'D3', s[0].x, s[0].z), null, 'no trail after the stamp');
}

// 2. 게임
const timers = [];
const ctxLog = [];
const ctx2d = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => ctxLog.push([k, ...a])), set: (o, k, v) => { o[k] = v; return true; } });
const mkEl = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, getContext: () => ctx2d });
const els = { mini: mkEl(), minic: { ...mkEl(), width: 160, height: 160 } };
globalThis.document = { createElement: mkEl, getElementById: id => els[id] || null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const runTimers = () => { while (timers.length) timers.shift()(); };
const scene = new THREE.Scene(), toasts = [], paid = [], tps = [];
let drawn = 0;
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk', camYaw: 0, miniUp: true }, env: { tod: 'night' }, THREE, scene, heightAt: () => 12,
  map: { drawMini() { drawn++; } }, streamer: { nearestRoad: (x, z) => ({ x: x + 3, z, w: 6, dx: 1, dz: 0, c: 4 }) } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: (x, z, l) => tps.push([x, z, l]) });
const lampsOf = () => scene.getObjectByName('journey-night-bites');
const go = (x, z, t, mode = 'walk') => { G.st.mode = mode; G.st.pos = { x, z }; return cd.checkBites(x, z, t); };
// 평일 밤,주말 이른 저녁,멀리: 길 없음
assert.equal(go(bp.x, bp.z, THU), null); assert.equal(go(bp.x, bp.z, FRI_EARLY), null); assert.equal(go(bp.x + 900, bp.z, FRI), null);
assert.equal(toasts.length, 0); assert.equal(lampsOf(), undefined);
let card = cd.bitesCard(THU);
assert.deepEqual(card.title, '🌙 야시장 밤참 길 (0/1)');
assert.ok(card.desc.startsWith('🏮 <span>부평깡통시장 야시장</span> <span>금,토,일요일 19:30~23:30</span><br>'), card.desc);
card.go(); assert.deepEqual(tps[0], [bp.x, bp.z, bp.name]);
// 금요일 밤 시장 가운데: 길(노점은 골목에 붙음), 알림, 등, 미니맵
const t = go(bp.x, bp.z, FRI), S = t.stalls;
assert.ok(t && S.length === 4 && S.every((s, i) => s.x === bp.x + BITES[bp.id][i][2] + 3 && s.z === bp.z + BITES[bp.id][i][3]), 'snapped to roads');
runTimers();
assert.deepEqual(toasts, ['🌙 부평깡통시장 야시장 밤참 길: 노점 4곳을 차례로 들르면 밤참 도장 (미니맵 점선)', '➡️ 다음 노점: 🍢 어묵 꼬치']);
go(bp.x + 1, bp.z, FRI); assert.equal(toasts.length, 2, 'once a night');
const lamps = lampsOf();
assert.ok(lamps && lamps.children.length === 2 && lamps.children.every(m => m.isInstancedMesh && m.count === 4), '2 draw calls');
const lp = new THREE.Matrix4(), v = new THREE.Vector3();
lamps.children[1].getMatrixAt(2, lp); v.setFromMatrixPosition(lp); assert.ok(Math.abs(v.x - S[2].x) < 0.1 && Math.abs(v.z - S[2].z) < 0.1 && Math.abs(v.y - 14.75) < 1e-3, 'lamp on its stall (float32 matrix far from origin) ' + [v.x - S[2].x, v.y]);
// 미니맵 점선: 번들 drawMini 를 감쌈
assert.ok(G.map.__bitesTrail);
ctxLog.length = 0; G.map.drawMini(G.st); assert.equal(drawn, 1);
assert.ok(ctxLog.some(c => c[0] === 'setLineDash' && c[1].join() === '5,5'), 'dotted');
assert.equal(ctxLog.filter(c => c[0] === 'lineTo').length, 6, 'stall to stall, twice (outline and colour)');
assert.ok(ctxLog.some(c => c[0] === 'fillText' && c[1] === '🍢'), 'next stall icon');
// 날거나 운전하면 안 셈, 차례 어긋나도 안 셈
toasts.length = 0;
go(S[0].x, S[0].z, FRI, 'fly'); go(S[0].x, S[0].z, FRI, 'drive'); go(S[1].x, S[1].z, FRI);
assert.equal(toasts.length, 0); assert.equal(cd.bites.at(bp.id, '2026-12-11'), 0);
// 걸어서 첫째, 둘째, 셋째
go(S[0].x + 5, S[0].z, FRI); runTimers();
assert.deepEqual(toasts, [`🍢 밤참 1/4: 어묵 꼬치 +${BITES_REWARD.stall[0]} XP`, '➡️ 다음 노점: 🍜 비빔당면']); assert.ok(isReward(toasts[0]));
const col = new THREE.Color(); lamps.children[1].getColorAt(0, col); assert.equal(col.getHex(), 0x6b7280, 'visited lamp greys');
lamps.children[1].getColorAt(1, col); assert.equal(col.getHex(), 0xff5a3c);
go(S[1].x, S[1].z, FRI); go(S[2].x, S[2].z, FRI);
assert.ok(cd.bitesCard(FRI).desc.includes('<span>노점 3/4</span>'));
// 1 km 밖이면 등만 치움, 돌아오면 다시
go(bp.x + 1500, bp.z, FRI); assert.equal(lampsOf(), undefined); assert.ok(cd.bitesTrail);
go(bp.x, bp.z, FRI); assert.ok(lampsOf());
// 다음 날(토요일) 밤: 처음부터(넷째 노점 먼저 가도 안 셈), 새 알림
runTimers(); toasts.length = 0;
go(S[3].x, S[3].z, SAT); runTimers();
assert.equal(cd.bites.at(bp.id, '2026-12-12'), 0);
assert.deepEqual(toasts, ['🌙 부평깡통시장 야시장 밤참 길: 노점 4곳을 차례로 들르면 밤참 도장 (미니맵 점선)', '➡️ 다음 노점: 🍢 어묵 꼬치']);
toasts.length = 0; paid.length = 0;
for (const s of S) go(s.x, s.z, SAT);
runTimers();
const R = BITES_REWARD, fin = `🌙 부산 밤참 도장: 부평깡통시장 야시장 노점 4곳 모두! +${R.stall[0] + R.done[0]} XP, ${(R.stall[1] + R.done[1]).toLocaleString()}원`;
assert.equal(toasts.at(-1), fin); assert.ok(isReward(fin));
assert.deepEqual(paid, [R.stall, R.stall, R.stall, [R.stall[0] + R.done[0], R.stall[1] + R.done[1]]]);
assert.equal(lampsOf(), undefined, 'lamps away after the stamp');
assert.equal(JSON.parse(mem.get('koreaCityStamps')).bites[bp.id], SAT, 'saved');
ctxLog.length = 0; G.map.drawMini(G.st); assert.ok(ctxLog.some(c => c[0] === 'clearRect') && !ctxLog.some(c => c[0] === 'lineTo'), 'minimap trail cleared');
// 일요일: 도장이 있어 길 없음
toasts.length = 0; assert.equal(go(bp.x, bp.z, SUN), null); assert.equal(toasts.length, 0);
card = cd.bitesCard(SUN);
assert.equal(card.title, '🌙 야시장 밤참 길 (1/1)'); assert.ok(card.got && card.desc.includes('<span>✅ 밤참 도장</span>') && !card.go);
// 연결
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkReview(); safe.checkBites(G.st.pos.x, G.st.pos.z);'), 'polled');
assert.ok(rd('public/quests/quests.js').includes('if (cd.bitesCard) { const v = cd.bitesCard();'));
assert.ok(rd('public/journey/guide-core.js').includes("if (f.bites) add('bites', '🌙 야시장 밤참 길', ["));

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const spans = d => [...d.matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1]);
const lines = [fin, '🌙 부평깡통시장 야시장 밤참 길: 노점 4곳을 차례로 들르면 밤참 도장 (미니맵 점선)', card.title, ...spans(card.desc), ...spans(cd.bitesCard(THU).desc), '노점 2/4'];
for (const [icon, food] of BITES[bp.id]) lines.push(`➡️ 다음 노점: ${icon} ${food}`, `${icon} 밤참 1/4: ${food} +15 XP`);
for (const s of lines) assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.equal(tr('➡️ 다음 노점: 🥟 유부 주머니'), '➡️ Next stall: 🥟 fried tofu pouches');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/bites-core.js')));

console.log(`[PASS] night bites: ${Object.keys(BITES).length} metro night market trail (Busan Bupyeong), ${BITE_N} street-food stalls snapped to roads around the market (estimates), weekend nights (Fri, Sat, Sun KST) while open only; notice once a night, lamps (2 draw calls, visited grey, away beyond 1 km), dotted minimap path; walk in order within ${BITE_R} m (fly, drive and out of order do not count), new night starts over; +${BITES_REWARD.stall[0]} XP a stall and the night bites stamp +${BITES_REWARD.done[0]} XP; J card, guide, English`);
