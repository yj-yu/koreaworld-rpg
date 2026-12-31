// 시장 심부름 배달(public/journey/errand-core.js, city-discovery.js checkErrand,errandNow,errandCard, quests.js J 카드):
// 광역시 전통시장 80 m 안을 걸으면 같은 도시 다른 곳(400 m~5 km)까지 꾸러미 부탁, Shift+O 로 맡으면 지도 목적지, 제한 시간 안에 닿으면 보수.
// 늦거나 순간이동하면 꾸러미는 시장으로(벌 없음), 시장마다 하루 한 번
// Run: node tests/market-errands.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const E = await import('../public/journey/errand-core.js');
const { createErrands, PARCELS, OFFER_R, ARRIVE_R, D_MIN, D_MAX, PACE, SLACK_S, JUMP_M, ERRAND_XP, ERRAND_WON } = E;

// 1. 규칙
assert.equal(PARCELS.length, 6); for (const p of PARCELS) assert.ok(/^[가-힣 ]+$/.test(p.name), p.name);
assert.deepEqual([ERRAND_XP(1500), ERRAND_WON(1500)], [35, 1800]);
const P = { 부산: { markets: [[0, 0, '가 시장'], [3000, 0, '나 시장']], dests: [[0, 0, '가 시장'], [100, 0, '가까운 곳'], [1500, 0, '역 하나'], [9000, 0, '먼 곳']] } };
{
  const sv = {}, e = createErrands(sv, P, () => 0), day = 'd1';
  assert.equal(e.offer('부산', 0, OFFER_R + 5, day), null, 'outside the market');
  assert.equal(e.offer('대구', 0, 0, day), null, 'no data for that city');
  const o = e.offer('부산', 10, 10, day);
  assert.equal(o.to, '역 하나', 'a destination 400 m to 5 km away'); assert.equal(o.d, 1500);
  assert.equal(o.limit, Math.round(1500 / PACE + SLACK_S)); assert.equal(o.xp, 35); assert.equal(o.won, 1800);
  assert.equal(e.offer('부산', 12, 10, day), o, 'same offer while standing there');
  const j = e.accept(o, 0, day); assert.ok(j && e.job === j); assert.equal(sv.errands.day['가 시장'], day);
  assert.equal(e.offer('부산', 0, 0, day), null, 'no offer while on a job');
  assert.equal(e.step({ x: 0, z: 0, fly: false, now: 1000 }), null);
  // 걸어서(한 번에 200 m 미만) 다가가 날지 않고 닿으면 완료
  let ev = null; for (let x = 150, t = 2000; x <= 1500 && !ev; x += 150, t += 1000) ev = e.step({ x, z: 0, fly: x === 1500, now: t });
  assert.equal(ev, null, 'arriving in flight does not count');
  ev = e.step({ x: 1500 - ARRIVE_R + 5, z: 0, fly: false, now: 12000 });
  assert.equal(ev.type, 'done'); assert.equal(ev.left, o.limit - 12); assert.ok(ev.first);
  assert.deepEqual([sv.errands.done, sv.errands.cities['부산']], [1, 1]);
  assert.equal(e.offer('부산', 0, 0, day), null, 'once a day per market');
  assert.ok(e.offer('부산', 0, 0, 'd2'), 'again the next day');
  // 늦음
  const o2 = e.offer('부산', 3000, 0, 'd2'); assert.ok(o2 && o2.to !== '나 시장');
  e.step({ x: 3000, z: 0, now: 1e6 - 500 }); e.accept(o2, 1e6, 'd2'); e.step({ x: 3000, z: 0, now: 1e6 + 500 });
  assert.equal(e.step({ x: 3000, z: 0, now: 1e6 + o2.limit * 1000 + 1 }).type, 'late');
  // 순간이동
  e.step({ x: 0, z: 0, now: 2e6 - 500 }); e.accept(e.offer('부산', 0, 0, 'd3'), 2e6, 'd3'); e.step({ x: 0, z: 0, now: 2e6 + 500 });
  assert.equal(e.step({ x: JUMP_M + 50, z: 0, now: 2e6 + 1000 }).type, 'lost');
  // 그만두기
  e.accept(e.offer('부산', 0, 0, 'd4'), 3e6, 'd4'); assert.ok(e.cancel()); assert.equal(e.job, null);
  const bad = { errands: { done: -1, cities: [1], day: 'x' } }; createErrands(bad, P); assert.deepEqual(bad.errands, { done: 0, cities: {}, day: {} });
}
// Offers are valid only while current, and only on the date they were shown.
{
  const sv = {}, e = createErrands(sv, P, () => 0);
  const first = e.offer('부산', 0, 0, 'd1');
  assert.equal(e.accept(first, 0, 'd2'), null, 'the previous KST day cannot consume today');
  e.offer('부산', 3000, 0, 'd1');
  assert.equal(e.accept(first, 0, 'd1'), null, 'a different market replaces the old offer');
  const second = e.offer('부산', 3000, 0, 'd1');
  e.offer(null, 0, 0, 'd1');
  assert.equal(e.accept(second, 0, 'd1'), null, 'leaving withdraws the offer');
  const withdrawn = e.offer('부산', 0, 0, 'd1');
  e.leave();
  assert.equal(e.accept(withdrawn, 0, 'd1'), null, 'leaving on a vehicle also withdraws the offer');
  const beforeFair = e.offer('부산', 0, 0, 'd1');
  assert.equal(e.offer(null, 0, 0, 'd1', { sido: '강원', county: '고성군', town: '거진읍', name: '시장' }, []), null);
  assert.equal(e.accept(beforeFair, 0, 'd1'), null, 'an unavailable regional fair clears the previous offer');
  const current = e.offer('부산', 0, 0, 'd1');
  assert.ok(e.accept(current, 0, 'd1'));
  e.cancel();
  assert.equal(e.accept(current, 0, 'd1'), null, 'a cancelled job cannot be taken again today');
  const next = e.offer('부산', 0, 0, 'd2');
  assert.ok(e.accept(next, 0, 'd2'), 'a fresh offer is available tomorrow');
}

// 400 m~5 km 안이 없으면 300 m 넘는 가장 가까운 곳
{
  const Q = { 부산: { markets: [[0, 0, '가 시장']], dests: [[100, 0, '가까운 곳'], [350, 0, '조금 먼 곳'], [9000, 0, '먼 곳']] } };
  assert.equal(createErrands({}, Q, () => 0).offer('부산', 0, 0, 'd').to, '조금 먼 곳');
  assert.equal(createErrands({}, { 부산: { markets: [[0, 0, '가 시장']], dests: [[50, 0, '옆']] } }).offer('부산', 0, 0, 'd'), null);
}

// 2. 실제 자료: 광역시 6곳 시장마다 부탁할 곳이 있음
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const mk = FOOD_DATA.cities.find(c => c.id === '부산').spots.find(t => t[1] === 'm');
{
  const { CITY_DATA } = await import('../public/journey/city-data.js');
  const pl = {};
  for (const fc of FOOD_DATA.cities) { const cc = CITY_DATA.cities.find(c => c.id === fc.id), pt = ([n, , la, lo]) => { const [x, z] = toXZ(la, lo); return [x, z, n]; }; pl[fc.id] = { markets: fc.spots.filter(t => t[1] === 'm').map(pt), dests: [...(cc?.spots || []), ...fc.spots].map(pt) }; }
  assert.equal(Object.keys(pl).length, 6);
  const ds = [];
  for (const [c, v] of Object.entries(pl)) for (const m of v.markets) { const o = createErrands({}, pl).offer(c, m[0], m[1], 'd'); assert.ok(o && o.to !== m[2], c + ' ' + m[2]); ds.push(o.d); }
  console.log(`[info] ${ds.length} metro-city markets, every one has an errand: ${Math.round(Math.min(...ds))} m to ${(Math.max(...ds) / 1000).toFixed(1)} km`);
}

// 3. 게임: 실제 city-discovery, 부산 시장
let T = Date.parse('2026-12-14T15:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const keyL = new Set();
const capL = new Set(), community = [];
const { claimed } = await import('../src/key-claims.js');
// main.js 처리기처럼 먼저 등록: 맡은 키는 건너뛰고, KeyO 는 Shift 와 상관없이 커뮤니티 창
keyL.add(e => { if (claimed(e)) return; if (e.code === 'KeyO') community.push(1); });
globalThis.addEventListener = (t, f, cap) => { if (t === 'keydown') (cap === true ? capL : keyL).add(f); }; globalThis.removeEventListener = (t, f) => { if (t === 'keydown') keyL.delete(f); };
const [mx, mz] = toXZ(mk[2], mk[3]);
const prevDest = { x: 1, z: 2, label: '앞 목적지' };
const G = { st: { pos: { x: mx, z: mz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { riding: null, agents: [] }, map: { dest: prevDest } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-errand'); assert.ok(box);
const key = () => { let prev = false; const e = { code: 'KeyO', shiftKey: true, preventDefault() { prev = true; }, stopImmediatePropagation() {} }; for (const f of [...keyL]) f(e); return prev; };
const before = keyL.size;
const tick = (x, z) => { T += 500; return cd.checkErrand(x, z, T); };
tick(mx + 10, mz);
assert.ok(box.classList.contains('on') && box.innerHTML.includes(`<span>${mk[0]}</span> 심부름`) && box.innerHTML.includes('Shift+O 로 맡기') && box.innerHTML.includes('data-errand'), box.innerHTML);
assert.equal(keyL.size, before + 1, 'Shift+O listened to only while the box shows'); assert.equal(globalThis.__keyClaims?.size, 1, 'Shift+O claimed while the box shows'); assert.equal(capL.size, 0, 'bubble phase: no capture listener added (taste and haggle keep theirs)');
assert.equal(key(), true);
const job = cd.errands.job; assert.ok(job && job.from === mk[0] && job.d >= 300, 'accepted'); assert.equal(community.length, 0, 'Shift+O does not open the community window while the errand box shows');
assert.ok(G.map.dest && G.map.dest.x === job.x && G.map.dest.label === job.to, 'map destination set');
assert.ok(box.innerHTML.includes('📦 배달 중:') && box.innerHTML.includes(`<span>${job.to}</span>`) && box.innerHTML.includes('남은 시간'), box.innerHTML);
// 0.5 초마다 4 m 씩 다가감(8 m/s, 달리기나 버스 정도)
let x = mx + 10, z = mz, ev = null;
for (let i = 0; i < 4000 && !ev; i++) { const d = Math.hypot(job.x - x, job.z - z), s = Math.min(4, d); x += (job.x - x) / d * s; z += (job.z - z) / d * s; ev = tick(x, z); }
assert.equal(ev?.type, 'done', 'delivered');
assert.equal(all.length, 1); assert.equal(all[0], `📦 심부름 완료: ${job.to}에 ${job.parcel.name} 배달 (${ev.left}초 남김) +${job.xp} XP, ${job.won.toLocaleString()}원`);
assert.deepEqual(paid, [[job.xp, job.won]]);
assert.equal(G.map.dest, prevDest, 'previous map destination given back');
assert.ok(box.innerHTML.includes('📦 고마워요!'));
assert.equal(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"errands"')))).errands.done, 1);
// 같은 시장 오늘은 다시 없음, 칸이 사라지면 키도 놓음
T += 10000; tick(mx, mz); assert.ok(!box.innerHTML.includes('Shift+O 로 맡기')); T += 10000; tick(mx, mz); assert.equal(keyL.size, before); assert.equal(globalThis.__keyClaims.size, 0, 'claim released');
key(); assert.equal(community.length, 1, 'away from the box O is the community window again'); community.length = 0;
// 다음 날: 늦음
T = Date.parse('2026-12-15T15:00:00+09:00'); tick(mx, mz); assert.equal(key(), true); const j2 = cd.errands.job;
T += j2.limit * 1000 + 1000; tick(mx, mz);
assert.ok(box.innerHTML.includes('⌛ 시간이 지났어요') && cd.errands.job === null && G.map.dest === prevDest);
// 다음 날: 순간이동하면 잃음, 단추로 맡기, 다시 누르면 그만두기
T = Date.parse('2026-12-16T15:00:00+09:00'); tick(mx, mz); box.on.click({ target: { closest: () => true } }); assert.ok(cd.errands.job);
tick(mx + 5000, mz); assert.ok(box.innerHTML.includes('🌀 순간이동했어요') && cd.errands.job === null);
T = Date.parse('2026-12-17T15:00:00+09:00'); tick(mx, mz); key(); assert.ok(cd.errands.job); key(); assert.equal(cd.errands.job, null); assert.ok(box.innerHTML.includes('✋ 심부름을 그만뒀어요')); assert.equal(G.map.dest, prevDest);
// 운전 중엔 부탁 없음, 서울도 없음
T = Date.parse('2026-12-18T15:00:00+09:00'); G.st.mode = 'drive'; tick(mx, mz); assert.ok(!box.classList.contains('on')); G.st.mode = 'walk';
const [sx, sz] = toXZ(37.5665, 126.978); tick(sx, sz); tick(sx, sz); assert.ok(!box.classList.contains('on'));
assert.equal(all.length, 1, 'only the delivery made a toast');
// Accepting from the still-visible card must recheck the live player and date.
T = Date.parse('2026-12-18T23:59:59+09:00');
tick(mx, mz);
assert.ok(box.innerHTML.includes('Shift+O 로 맡기'));
G.st.pos = { x: mx + OFFER_R + 5, z: mz };
assert.equal(cd.errandNow(), null, 'walking away between polls withdraws a metro offer');
G.st.pos = { x: mx, z: mz };
tick(mx, mz);
assert.ok(box.innerHTML.includes('Shift+O 로 맡기'));
G.st.mode = 'drive';
assert.equal(cd.errandNow(), null, 'entering a vehicle between polls withdraws a metro offer');
G.st.mode = 'walk';
T = Date.parse('2026-12-18T23:59:59+09:00');
tick(mx, mz);
assert.ok(box.innerHTML.includes('Shift+O 로 맡기'));
T = Date.parse('2026-12-19T00:00:00+09:00');
assert.equal(cd.errandNow(), null, 'the pre-midnight card cannot consume the next KST day');
assert.equal(cd.errands.saved.day[mk[0]], '2026-12-17');
const card = cd.errandCard();
assert.equal(card.title, '📦 시장 심부름 (도시 1/6)'); assert.ok(card.desc.includes('✅ <span>부산</span> <small>1번 배달</small>') && card.desc.includes('⬜ <span>대구</span>'), card.desc);

G.map.dest = G.map.phoneGoal = { ...prevDest };
T = Date.parse('2026-12-19T11:00:00+09:00'); tick(mx, mz); key(); assert.ok(cd.errands.job);
G.map.phoneGoal = null; key();
assert.equal(G.map.dest, null, 'cancelling an errand cannot revive finished phone directions');

// Survey real stall layouts, one market morning per town. Querying the
// job board never focuses another market or keeps unloaded geometry.
{
  const { createMarkets, wake } = await import('../public/fivedays/markets.js');
  const fairs = createMarkets(JSON.parse(rd('public/data/country/fivedays.json')),
    async () => JSON.parse(rd('public/data/country/fivedays-pitches.json')));
  const counties = new Set(), provinces = new Set();
  let served = 0, example;
  const jobs = createErrands({}, {}, () => 0);
  for (const m of fairs.list) {
    fairs.near(m.x, m.z, 120);
    await Promise.resolve();
    const now = Date.UTC(2027, 5, m.days[0] + 10, 2);
    wake(m, now, 'clear');
    for (const [i, trader] of m.traders.entries()) {
      if (m.states[i]?.phase !== 'open') continue;
      const { x, z } = m.pitches[trader.no];
      const active = fairs.tradingAt(x, z, OFFER_R);
      assert.equal(active, m);
      const o = jobs.offer(null, x, z, 'today', active, cd.core.cities);
      if (!o) continue;
      assert.equal(o.city, m.sido + ' ' + m.county.split(' ')[0]);
      assert.ok(o.d >= D_MIN && o.d <= D_MAX);
      assert.ok(cd.core.cities.find(c => c.id === o.city).spots.some(s => s.name === o.to && s.x === o.x && s.z === o.z));
      counties.add(o.city);
      provinces.add(m.sido);
      served++;
      example ||= { m, x, z, now };
      break;
    }
    fairs.away();
    assert.equal(fairs.tradingAt(m.x, m.z, 1000), null);
  }
  console.log('[info] provincial errands', { served, counties: counties.size, provinces: provinces.size });
  assert.equal(provinces.size, 9);
  assert.ok(served >= 90 && counties.size >= 80);

  const { m, x, z, now } = example;
  fairs.near(m.x, m.z, 120);
  wake(m, now, 'clear');
  G.scene = { userData: { fiveDays: { tradingAt: fairs.tradingAt } } };
  G.st.pos = { x, z };
  T = now;
  tick(x, z);
  assert.ok(box.innerHTML.includes(m.name));
  wake(m, now + 10 * 3600000, 'clear');
  key();
  assert.equal(cd.errands.job, null, 'a closed stall withdraws its offer before acceptance');
  wake(m, now, 'clear');
  tick(x, z);
  key();
  const fairJob = cd.errands.job;
  assert.equal(fairJob.from, m.name);
  assert.equal(G.map.dest.label, fairJob.to);
  const steps = Math.ceil(fairJob.d / 100);
  for (let i = 1; i <= steps; i++) tick(x + (fairJob.x - x) * i / steps, z + (fairJob.z - z) * i / steps);
  assert.equal(cd.errands.job, null);
  assert.equal(cd.errands.saved.cities[fairJob.city], 1);
  assert.equal(cd.errandCard().title, card.title, 'a county delivery does not replace a metro stamp');
  assert.deepEqual(cd.errandCard(), card);
  assert.equal(cd.errands.offer(null, x, z, fairJob.day, m, cd.core.cities), null);
  assert.ok(cd.errands.offer(null, x, z, fairJob.day, { ...m, town: 'another township' }, cd.core.cities));
  assert.ok(cd.errands.offer(null, x, z, 'next', m, cd.core.cities));
  // A second town has no city discovery spot in range. Only the live
  // trader may request a new destination, and a tap must recheck it.
  const fallback = fairs.list.find(row => row.name === '거진전통시장');
  const stops = JSON.parse(rd('public/data/country/fair-errands.json'));
  const target = stops['fair/강원 고성군/거진읍/거진전통시장'];
  const originalFetch = globalThis.fetch;
  let requests = 0;
  try {
    globalThis.fetch = async url => {
      requests++;
      assert(url.pathname.endsWith('/data/country/fair-errands.json'));
      return { status: 200, json: async () => stops };
    };
    T = Date.UTC(2027, 6, fallback.days[0] + 10, 2);
    fairs.near(fallback.x, fallback.z, 120);
    wake(fallback, T, 'clear');
    const trader = fallback.traders.find((_, i) => fallback.states[i]?.phase === 'open');
    const p = fallback.pitches[trader.no];
    G.st.pos = { x: p.x, z: p.z };
    document.documentElement.lang = 'en';
    tick(p.x, p.z);
    await new Promise(resolve => setImmediate(resolve));
    tick(p.x, p.z);
    assert.equal(requests, 1);
    assert(box.innerHTML.includes(target[3]));
    box.on.click({ target: { dataset: { errand: '1' } } });
    assert.equal(cd.errands.job.to, target[3]);
    assert.equal(G.map.dest.label, target[3]);
    assert.deepEqual([G.map.dest.x, G.map.dest.z], target.slice(0, 2));
    key();
    assert.equal(cd.errands.job, null);
    assert.deepEqual(cd.errandCard(), card);
  } finally {
    globalThis.fetch = originalFetch;
    delete document.documentElement.lang;
    fairs.away();
  }
  delete G.scene;
}

// 4. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkCats(G.st.pos.x, G.st.pos.z); safe.checkErrand(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.errandCard) { const v = cd.errandCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/errand-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// A parcel is session-only. Its day belongs to the saved ledger, which
// changes only after a replacement with actual errand records commits.
{
  const { encode } = await import('../public/journey/save-code.js');
  const replacement = { cities: {}, day: {}, done: 0 };
  const blank = await encode({ errands: replacement });
  const legacy = await encode({ cities: {} });
  T = Date.parse('2027-07-01T11:00:00+09:00');
  G.st.pos = { x: mx, z: mz };
  G.map.dest = prevDest;
  tick(mx, mz);
  assert.equal(key(), true);
  const active = cd.errands.job, marker = G.map.dest;
  assert.ok(active && marker.label === active.to);
  const store = localStorage.setItem;
  try {
    localStorage.setItem = () => { throw Error('full'); };
    assert.equal((await cd.importCode(blank, 'replace')).ok, false);
  } finally {
    localStorage.setItem = store;
  }
  assert.equal(cd.errands.job, active);
  assert.equal(G.map.dest, marker);
  for (const [code, mode] of [[blank, 'merge'], [legacy, 'replace']]) {
    assert.ok((await cd.importCode(code, mode)).ok);
    assert.equal(cd.errands.job, active);
    assert.equal(G.map.dest, marker);
    assert.equal(cd.errands.saved.day[active.from], '2027-07-01');
  }

  const payouts = paid.length;
  assert.ok((await cd.importCode(blank, 'replace')).ok);
  assert.equal(cd.errands.job, null);
  assert.equal(G.map.dest, prevDest);
  assert.ok(!box.classList.contains('on'));
  assert.equal(keyL.size, before);
  const steps = Math.ceil(active.d / 100);
  for (let i = 1; i <= steps; i++) tick(mx + (active.x - mx) * i / steps, mz + (active.z - mz) * i / steps);
  assert.equal(paid.length, payouts);
  assert.deepEqual(cd.errands.saved, replacement);

  // An offer displayed before importing a used market cannot be accepted
  // in the interval before the next 500 ms poll.
  tick(mx, mz);
  assert.ok(box.classList.contains('on'));
  const used = { ...replacement, day: { [mk[0]]: '2027-07-01' } };
  assert.ok((await cd.importCode(await encode({ errands: used }), 'replace')).ok);
  assert.equal(cd.errandNow(), null);
  assert.ok(!box.classList.contains('on'));
  tick(mx, mz);
  assert.ok(!box.classList.contains('on'));
  assert.deepEqual(cd.errands.saved, used);
}

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const en = tr(all[0]);
assert.ok(!/[가-힣]/.test(en) && en.startsWith(`📦 Errand done (${ev.left} s to spare): ${tr(job.parcel.name)} to `), en);
for (const p of PARCELS) assert.ok(!/[가-힣]/.test(tr(p.name)), p.name);
assert.equal(tr('📦 시장 심부름 (도시 1/6)'), '📦 Market errands (cities 1/6)');
for (const s of ['Shift+O 로 맡기', '10분 안에 가져다주면 +35 XP', '남은 시간 3:05', '✋ 그만두기', '📦 맡기', '⌛ 시간이 지났어요', '꾸러미는 시장으로 돌아갔어요', '🌀 순간이동했어요', '✋ 심부름을 그만뒀어요', '📦 고마워요!', '가게 주인이 기뻐해요', '1번 배달', '(시장마다 하루 한 번)', '광역시 전통시장 안을 걸으면 가게 주인이 작은 배달을 부탁해요', '심부름', '📦 배달 중: 🥬 채소 상자']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' => ' + tr(s));

console.log(`[PASS] market errands: at a metro-city market (${OFFER_R} m) a shopkeeper asks for a delivery to another place in the city (${D_MIN} m to ${D_MAX / 1000} km, else the nearest past 300 m) with a time limit (distance / ${PACE} m/s + ${SLACK_S} s); Shift+O or the button takes it and borrows the map destination (given back after); arriving on the ground in time pays XP and won by distance; late, teleport (> ${JUMP_M} m in a poll) or give-up just return the parcel; once a day per market; nothing while driving or in Seoul; J card; English`);
process.exit(0);
