// 지방 철도 여행 카드,철도 여행자 도장(public/journey/rail-*.js) 검사: 굽기 일치, 시간표, 여행 판정, 도장, UI 한 바퀴
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [new URL('scripts/bake-rail-travel.mjs', root).pathname, '--check'], { stdio: 'pipe' });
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
// Track position checks, independent of the 700 ms radio and quiz cleanup.
const polls = [];
globalThis.setInterval = (fn, ms) => { if (ms === 500) polls.push(fn); return { unref() {} }; };
globalThis.setTimeout = fn => 0; globalThis.clearTimeout = () => {};
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const G = { st: { pos: { x: 0, z: 0 }, tpFrom: null } }, paid = [], tele = [];
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tele.push([x, z, l]), reward: (xp, won) => paid.push([xp, won]) });
assert.equal(polls.length, 1, 'polls position when the game state is there');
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

console.log(`[PASS] rail travel: ${RAIL_DATA.lines.length} lines, ${RAIL_DATA.stations.length} stops, Seoul > Busan ${sb} min (estimated), card, stamps`);
