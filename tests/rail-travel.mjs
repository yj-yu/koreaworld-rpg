// 지방 철도 여행 카드,철도 여행자 도장(public/journey/rail-*.js) 검사: 굽기 일치, 시간표, 여행 판정, 도장, UI 한 바퀴
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-rail-travel.mjs', root)), '--check'], { stdio: 'pipe' });
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const { createRailCore, STAMP_R } = await import('../public/journey/rail-core.js');
const rail = JSON.parse(readFileSync(new URL('research/nationsim/data/regional_rail.json', root), 'utf8'));

// 1. 데이터: KTX,SRT 노선 그대로, 이웃 역 사이 시간 있음, 서울역 > 부산역이 그럴듯한 범위(추정, 기다림 포함)
assert.equal(RAIL_DATA.estimated, true);
const ktx = rail.lines.filter(l => l.kind === 'ktx');
assert.equal(RAIL_DATA.lines.length, ktx.length);
for (const [id, name, st] of RAIL_DATA.lines) {
  const src = ktx.find(l => l.id === id); assert.ok(src && /^(KTX|SRT) /.test(name), id);
  assert.deepEqual(st.map(i => RAIL_DATA.stations[i][0]), src.stations.map(i => rail.stations[i].name), id + ' order');
  for (let k = 1; k < st.length; k++) assert.ok(RAIL_DATA.min[st[k - 1]][st[k]] > 0, `${id} ${k} time`);
}
const at = n => RAIL_DATA.stations.findIndex(s => s[0] === n);
const sb = RAIL_DATA.min[at('서울역')][at('부산역')];
assert.ok(sb > 150 && sb < 300, '서울역 > 부산역 ' + sb);
assert.ok(RAIL_DATA.min[at('서울역')][at('대전역')] < sb, 'Daejeon is closer than Busan');
for (const f of ['public/journey/rail-data.js', 'public/journey/rail-core.js', 'scripts/bake-rail-travel.mjs'])
  assert.ok(!new RegExp('[\\u00b7\\u2013\\u2014]').test(readFileSync(new URL(f, root), 'utf8')), f);

// Every KTX and SRT pin lands outside the street doors. Walking the
// last metres from a platform must not be required to claim arrival.
const { railNetwork } = await import('../public/metro/intercity.js');
const { origin } = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8'));
const world = (la, lo) => [(lo - origin.lon) * origin.kx, (origin.lat - la) * origin.kz];
const network = railNetwork(origin);
const stations = network.stations.filter(s => s.lines.some(l => /^[KS]/.test(l)));
assert.equal(stations.length, RAIL_DATA.stations.length);
for (const [i, stop] of stations.entries()) {
  const key = RAIL_DATA.stations[i][0];
  assert.equal(stop.name, key === '신경주' ? '경주' : key.replace(/역$/, ''));
  const saved = {}, check = createRailCore(RAIL_DATA, world, saved);
  const mark = check.stations[i];
  const dx = mark.x - stop.exitX, dz = mark.z - stop.exitZ, yaw = stop.exitYaw;
  const outside = -(dx * Math.sin(yaw) + dz * Math.cos(yaw));
  assert.ok(outside > 2.9 && outside < 4.3, key + ' street side');
  assert.ok(Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < .7, key + ' door axis');
  assert.deepEqual(check.stamp(stop.x, stop.z, 31).stamped.map(s => s.name), [key], key + ' platform');
  const again = createRailCore(RAIL_DATA, world, JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(again.stamp(stop.exitX, stop.exitZ, 32).stamped, [], key + ' already visited');
  assert.equal(again.saved[key], 31);
}
const firstTrip = createRailCore(RAIL_DATA, world, {});
const wonju = stations.find(s => s.name === '원주'), jecheon = stations.find(s => s.name === '제천');
assert.equal(firstTrip.trip(jecheon.x, jecheon.z, wonju.exitX, wonju.exitZ)?.to, '원주');
assert.deepEqual(firstTrip.stamp(...world(37.3197, 127.959)).stamped, [], 'old Wonju city pin');

// 2. 판정
const O = { lat: 37.5665, lon: 126.978 }, kx = 111320 * Math.cos(O.lat * Math.PI / 180), kz = 110540;
const toXZ = (la, lo) => [(lo - O.lon) * kx, -(la - O.lat) * kz];
const saved = {}, core = createRailCore(RAIL_DATA, toXZ, saved);
const st = n => core.stations.find(s => s.name === n);
const busan = st('부산역'), seoul = st('서울역'), gn = st('강릉');
let t = core.trip(0, 0, busan.x + 100, busan.z);
assert.deepEqual(t, { line: 'KTX 경부선', from: '서울역', to: '부산역', min: sb }, JSON.stringify(t));
assert.equal(core.trip(0, 0, 5000, 0), null, 'short hop is not a train ride');
assert.equal(core.trip(0, 0, busan.x + 3000, busan.z), null, 'arrival must be at a station');
assert.equal(core.trip(gn.x, gn.z, busan.x, busan.z), null, 'no line from Gangneung to Busan within 40 km');
assert.equal(core.trip(seoul.x, seoul.z, gn.x, gn.z).line, 'KTX 강릉선');
// 도장: 250 m, 노선 완성, 한 번만
let ev = core.stamp(busan.x + STAMP_R - 10, busan.z, 1);
assert.deepEqual(ev.stamped.map(s => s.name), ['부산역']); assert.equal(core.stamp(busan.x, busan.z, 2).stamped.length, 0);
assert.equal(core.stamp(busan.x + STAMP_R + 20, busan.z, 3).stamped.length, 0);
const gl = core.lines.find(l => l.name === 'KTX 강릉선');
let lineDone = null;
for (const s of gl.st) { ev = core.stamp(s.x, s.z, 4); if (ev.lines.includes(gl)) lineDone = s.name; }
assert.ok(lineDone, 'Gangneung line complete'); assert.ok(saved.rail['강릉']);
assert.ok(core.nextOnLine(core.lines[0], 0, 0) && !core.saved[core.nextOnLine(core.lines[0], 0, 0).name]);
let all = false; for (const s of core.stations) if (core.stamp(s.x, s.z, 5).complete) all = true;
assert.ok(all && core.progress().got === core.stations.length, 'set complete once');
assert.equal(createRailCore(RAIL_DATA, toXZ, { rail: 7 }).progress().got, 0, 'bad saved rail');

// 3. UI: 순간이동 카드, 서울 안 위치 확인(0.5초 주기), 오래된 출발점 무시, 보상, 카드 목록
const mem = new Map(), toasts = [], els = [];
const el = () => { const e = { classList: { on: false, add() { this.on = true; }, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {} } };
const polls = []; globalThis.setInterval = fn => (polls.push(fn), { unref() {} });
globalThis.setTimeout = fn => 0; globalThis.clearTimeout = () => {};
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const G = { st: { pos: { x: 0, z: 0 }, tpFrom: null } }, paid = [], tele = [];
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tele.push([x, z, l]), reward: (xp, won) => paid.push([xp, won]) });
assert.equal(polls.length, 1, 'rail stamps, quizzes and radio share a single city position poll');
const card = els.find(e => e.id === 'rail-card');
G.st.tpFrom = [0, 0, performance.now()]; G.st.pos = { x: busan.x + 50, z: busan.z };
cd.tick(G.st.pos.x, G.st.pos.z);
assert.ok(card.innerHTML.includes('KTX 경부선') && card.innerHTML.includes('<span>서울역</span> → <span>부산역</span>') && card.innerHTML.includes('추정'), card.innerHTML);
assert.ok(card.innerHTML.includes('철도 여행자 도장 1/'), 'stamp shown on the card, not a toast');
assert.ok(paid.some(([xp]) => xp >= REWARD.rail[0]), 'rail stamp paid');
polls[0](); assert.equal(card.innerHTML.split('부산역').length, 2, 'same teleport shows one card');
// 서울 안: tick 없이 주기 확인만으로 서울역 도장, 오래된 출발점은 카드 없음
const before = card.innerHTML;
G.st.tpFrom = [busan.x, busan.z, performance.now() - 10e3]; G.st.pos = { x: seoul.x, z: seoul.z }; polls[0]();
assert.equal(card.innerHTML, before, 'stale teleport origin ignored');
assert.ok(toasts.some(m => m.includes('철도 여행자 도장: 서울역')), toasts.join(' | '));
const rc = cd.railCards(seoul.x, seoul.z);
assert.equal(rc.length, RAIL_DATA.lines.length); assert.ok(rc[0].title.includes('<span>KTX 경부선</span>') && rc[0].desc.includes('✅ 서울역'));
rc[0].go(); assert.equal(tele.length, 1); assert.ok(!cd.rail.saved[tele[0][2]], 'next stop is unstamped');
assert.deepEqual(cd.railSummary(), { got: 2, n: RAIL_DATA.stations.length });
assert.ok(JSON.parse(mem.get('koreaCityStamps')).rail['서울역'], 'saved with the other stamps');

// The HUD and 500 ms poll can both see a platform during a stop.
const via = st('제천'), arrival = st('원주');
const visited = cd.core.stampCount(), legs = cd.trips.n;
G.st.metro = { ride: {} };
G.st.tpFrom = [seoul.x, seoul.z, performance.now()];
for (const s of [via, arrival]) {
  G.st.pos = { x: s.x, z: s.z };
  cd.tick(s.x, s.z);
  polls[0]();
}
assert.equal(cd.railSummary().got, 2);
assert.equal(cd.core.stampCount(), visited, 'no city stamp in transit');
assert.equal(cd.trips.n, legs, 'no trip to a station we passed');
G.st.metro.ride = null;
polls[0]();
cd.tick(arrival.x, arrival.z);
assert.equal(cd.railSummary().got, 3);
assert.ok(cd.rail.saved['원주']);
assert.ok(!cd.rail.saved['제천']);
assert.equal(card.innerHTML, before, 'no teleport card for a train');
assert.equal(toasts.filter(m => m.includes('철도 여행자 도장: 원주')).length, 1);
assert.ok(JSON.parse(mem.get('koreaCityStamps')).rail['원주']);

// Urban trains stay in walk mode. This entrance is also a local find.
const transfer = cd.metro.stations.find(s => s.id === 'busan/연산');
const [ex, ez] = transfer.ent[0];
G.st.mode = 'walk';
G.st.metro.ride = {};
G.st.pos = { x: ex, z: ez };
polls[0]();
assert.ok(!cd.metro.saved[transfer.id] && !cd.legends.saved['busan-yeonsan']);
G.st.metro.ride = null;
polls[0]();
assert.ok(cd.metro.saved[transfer.id] && cd.legends.saved['busan-yeonsan']);

console.log(`[PASS] rail travel: ${RAIL_DATA.lines.length} lines, ${RAIL_DATA.stations.length} stops, Seoul > Busan ${sb} min (estimated), card, stamps`);
