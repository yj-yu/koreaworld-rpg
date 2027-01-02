// 지방 철도 여행 카드,철도 여행자 도장(public/journey/rail-*.js) 검사: 굽기 일치, 시간표, 여행 판정, 도장, UI 한 바퀴
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
await import('./rail-regional.mjs');
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-rail-travel.mjs', root)), '--check'], { stdio: 'pipe' });
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const { createRailCore, STAMP_R } = await import('../public/journey/rail-core.js');
const rail = JSON.parse(readFileSync(new URL('research/nationsim/data/regional_rail.json', root), 'utf8'));

// 1. Preserve every original route in order, even when infill stops are added.
assert.equal(RAIL_DATA.estimated, true);
const names = RAIL_DATA.stations.map(s => s[0]);
assert.equal(new Set(names).size, names.length);
const ktx = rail.lines.filter(l => l.kind === 'ktx');
const routes = new Map(RAIL_DATA.lines.map(([id, , st]) => [id, st.map(i => names[i])]));
assert.equal(routes.size, RAIL_DATA.lines.length);
for (const src of ktx) {
  const old = src.stations.map(i => rail.stations[i].name);
  assert.deepEqual(routes.get(src.id).filter(n => old.includes(n)), old, src.id + ' order');
}
for (const [id, name, st, seconds] of RAIL_DATA.lines) {
  if (/^(ktx|srt)-/.test(id)) assert.match(name, /^(KTX|SRT) /);
  else assert.match(name, /선/);
  assert.equal(seconds.length, st.length);
  assert.equal(seconds[0], 0);
  for (let k = 1; k < st.length; k++) assert.ok(seconds[k] > seconds[k - 1], id + ' segment time');
}
assert.deepEqual(routes.get('ktx-coast'), [
  '강릉', '정동진', '묵호', '동해', '삼척', '울진', '영덕', '포항', '신경주', '태화강', '부전',
]);
assert.deepEqual(routes.get('srt-jeolla').slice(-7), ['전주', '남원', '곡성', '구례구', '순천', '여천', '여수엑스포']);
assert.equal(new Set(RAIL_DATA.lines.flatMap(l => l[2])).size, names.length);
assert.ok(readFileSync(new URL('public/journey/rail-data.js', root)).length < names.length * 55, 'compact journey data');
const gyeongbu = RAIL_DATA.lines.find(l => l[0] === 'ktx-gyeongbu');
const sb = Math.round((RAIL_DATA.access + gyeongbu[3].at(-1)) / 60);
assert.ok(sb > 150 && sb < 300, '서울역 > 부산역 ' + sb);
for (const f of ['public/journey/rail-data.js', 'public/journey/rail-core.js', 'scripts/bake-rail-travel.mjs'])
  assert.ok(!new RegExp('[\\u00b7\\u2013\\u2014]').test(readFileSync(new URL(f, root), 'utf8')), f);

// 2. 판정
const O = { lat: 37.5665, lon: 126.978 }, kx = 111320 * Math.cos(O.lat * Math.PI / 180), kz = 110540;
const toXZ = (la, lo) => [(lo - O.lon) * kx, -(la - O.lat) * kz];
const saved = {}, core = createRailCore(RAIL_DATA, toXZ, saved);
const st = n => core.stations.find(s => s.name === n);
const busan = st('부산역'), seoul = st('서울역'), gn = st('강릉');
// Existing saves are keyed by station name. Old stamps remain valid while new
// stops remain available to earn, including stations on previously finished lines.
const legacyIndices = [...new Set(ktx.flatMap(l => l.stations))];
const legacyNames = legacyIndices.map(i => rail.stations[i].name);
assert.deepEqual(names.slice(0, legacyNames.length), legacyNames);
const veteran = createRailCore(RAIL_DATA, toXZ, {
  rail: Object.fromEntries(legacyNames.map(name => [name, 42])),
});
assert.equal(veteran.progress().got, legacyNames.length);
assert.equal(veteran.stamp(busan.x, busan.z).stamped.length, 0);
const coast = veteran.lines.find(l => l.id === 'ktx-coast');
const nextCoast = veteran.nextOnLine(coast, gn.x, gn.z);
assert.equal(nextCoast.name, '정동진');
assert.equal(veteran.stamp(nextCoast.x, nextCoast.z).stamped.length, 1);
assert.equal(veteran.lineProgress(coast).got, 3);
const ride = (a, b) => core.trip(st(a).x, st(a).z, st(b).x, st(b).z);
assert.ok(ride('서울역', '대전역').min < sb);
for (const [a, b, line] of [
  ['삼척', '영덕', 'KTX 부전 강릉'],
  ['울진', '부전', 'KTX 부전 강릉'],
  ['청량리', '단양', 'KTX 중앙선'],
  ['둔내', '강릉', 'KTX 강릉선'],
  ['진부', '묵호', 'KTX 강릉선 동해행'],
  ['수서', '곡성', 'SRT 전라선'],
  ['수서', '진주', 'SRT 경전선'],
  ['수서', '포항', 'SRT 동해선'],
  ['서울역', '포항', 'KTX 동해선'],
]) {
  const t = ride(a, b);
  assert.equal(t.line, line);
  assert.equal(t.from, a);
  assert.equal(t.to, b);
  assert.ok(t.min > 30 && t.min < 300);
  assert.equal(ride(b, a).min, t.min);
}
let t = core.trip(0, 0, busan.x + 100, busan.z);
assert.deepEqual(t, { line: 'KTX 경부선', from: '서울역', to: '부산역', min: sb }, JSON.stringify(t));
assert.equal(core.trip(0, 0, 5000, 0), null, 'short hop is not a train ride');
assert.equal(core.trip(0, 0, busan.x + 3000, busan.z), null, 'arrival must be at a station');
const coastalTransfer = core.trip(gn.x, gn.z, busan.x, busan.z);
assert.equal(coastalTransfer.via, '신경주');
assert.equal(coastalTransfer.nextLine, 'KTX 경부선');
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

// A journey from a branch line to Daejeon uses Chungju. The UI should
// display the interchange, but only the destination was actually visited.
const jump = (a, b, kind) => {
  const from = st(a), to = st(b);
  G.st.tpFrom = [from.x, from.z, performance.now(), kind];
  G.st.pos = { x: to.x, z: to.z };
  return cd.checkRail(to.x, to.z);
};
const stored = () => JSON.parse(mem.get('koreaCityStamps'));
const previous = stored().railKm;
const hopperLegs = cd.hopper.state().legs.length;
const connection = jump('문경', '대전역');
assert.equal(connection.via, '충주');
assert.equal(connection.line, 'KTX 중부내륙선');
assert.equal(connection.nextLine, '충북선');
assert.ok(card.innerHTML.includes('<span>KTX 중부내륙선</span> → <span>충북선</span>'));
assert.ok(card.innerHTML.includes('<span>문경</span> → <span>충주</span> → <span>대전역</span>'));
assert.ok(card.innerHTML.includes('(추정, 기다림 포함)'));
assert.ok(card.innerHTML.includes('철도 여행자 도장 3/'));
assert.deepEqual(cd.hopper.state().legs.at(-1), ['문경', '대전역', connection.min]);
assert.equal(cd.hopper.state().legs.length, hopperLegs + 1, 'one journey despite two trains');
assert.ok(cd.hopper.state().cities.includes('대전'));
assert.ok(stored().rail['대전역']);
assert.ok(!stored().rail['충주'] && !stored().rail['문경']);
assert.equal(stored().railKm.n, previous.n + 1);
const legKm = (a, b) => Math.hypot(st(a).x - st(b).x, st(a).z - st(b).z) / 1000;
const viaKm = legKm('문경', '충주') + legKm('충주', '대전역');
assert.ok(viaKm > legKm('문경', '대전역') + 1);
assert.equal(stored().railKm.km, Math.round((previous.km + viaKm) * 10) / 10);
const checkpoint = stored(), count = paid.length, original = card.innerHTML;
cd.checkRail(G.st.pos.x, G.st.pos.z);
assert.equal(paid.length, count, 'second poll cannot pay twice');
assert.deepEqual(stored().railKm, checkpoint.railKm);
assert.deepEqual(stored().hop.legs, checkpoint.hop.legs);

// Simulate reloading after the trip, clearing the transient teleport origin.
G.st.tpFrom = null;
const restored = createCityDiscovery({ toXZ, G, toast: () => {}, reward: (...r) => paid.push(r) });
assert.deepEqual(restored.railSummary(), cd.railSummary());
assert.deepEqual(restored.hopper.state(), cd.hopper.state());
assert.equal(restored.checkRail(G.st.pos.x, G.st.pos.z), null);
assert.equal(paid.length, count);
assert.ok(restored.railCards(G.st.pos.x, G.st.pos.z).some(k =>
  k.title.includes('충북선') && k.desc.includes('✅ 대전역') && k.desc.includes('⬜ 충주')));

// Travel requiring several changes, and search shortcuts, do not create
// transfer cards or count toward the daily badge or rail kilometres.
assert.equal(jump('문경', '벌교'), null);
assert.equal(jump('문경', '대전역', 'search'), null);
assert.equal(jump('문경', '대전역', 'spawn'), null);
assert.equal(card.innerHTML, original);
assert.deepEqual(stored().railKm, checkpoint.railKm);
assert.deepEqual(stored().hop.legs, checkpoint.hop.legs);

console.log(`[PASS] rail travel: ${RAIL_DATA.lines.length} lines, ${RAIL_DATA.stations.length} stops, Seoul > Busan ${sb} min (estimated), card, stamps`);

// The runtime records the requested coordinates as well as the landing.
// A plain jump, a stale target or an unrelated search must not opt in.
{
  const a = st('문경'), b = st('안동');
  function travel(kind, target = b, age = 0) {
    G.st.tpFrom = [a.x, a.z, performance.now() - age, kind, target.x, target.z];
    G.st.pos = { x: b.x, z: b.z };
    return cd.checkRail(b.x, b.z);
  }
  const journey = travel('travel');
  assert.deepEqual([journey.via, journey.onward], ['충주', '제천']);
  assert.ok(card.innerHTML.includes('<span>문경</span> → <span>충주</span> → <span>제천</span> → <span>안동</span>'));
  assert.ok(card.innerHTML.includes('<span>KTX 중앙선</span>'));
  const distance = legKm('문경', '충주') + legKm('충주', '제천') + legKm('제천', '안동');
  const after = stored(), rewards = paid.length;
  assert.equal(after.railKm.n, checkpoint.railKm.n + 1);
  assert.equal(after.railKm.km, Math.round((checkpoint.railKm.km + distance) * 10) / 10);
  assert.ok(after.rail['안동'] && !after.rail['충주'] && !after.rail['제천']);
  assert.equal(cd.checkRail(b.x, b.z), null);
  assert.equal(travel('travel', seoul), null);
  assert.equal(travel('travel', b, 10000), null);
  assert.equal(travel('search'), null);
  assert.equal(travel('spawn'), null);
  assert.deepEqual(stored().railKm, after.railKm);
  assert.equal(paid.length, rewards);
  G.st.tpFrom = null;
  const reload = createCityDiscovery({ toXZ, G, toast: () => {}, reward: (...r) => paid.push(r) });
  assert.equal(reload.checkRail(b.x, b.z), null);
  assert.deepEqual(reload.railSummary(), cd.railSummary());
  assert.equal(paid.length, rewards);
}
