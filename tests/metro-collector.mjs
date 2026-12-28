// 역 수집가: 지방 도시철도 역 출입구(public/props-ext/regional-metro.json)에 걸어서 30 m 안에 들면 역 수집, 노선 배지(regional_rail 역 순서로
// 노선 붙임, 고가 경전철은 출입구가 없어 뺌), 갈아타는 역은 두 노선, 노선 완성과 도시 완성 보상, 운전,버스 탈 때는 안 셈, J 창 카드, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const RM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props-ext/regional-metro.json'), 'utf8'));
const RR = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8'));
const { METRO_DATA } = await import('../public/journey/metro-data.js');
const { createMetroCollector, REACH_M } = await import('../public/journey/metro-core.js');

// 1. 데이터: 굽기 --check, 노선 7개, 출입구는 regional-metro.json 그대로, 노선은 regional_rail 의 그 노선 역
const ck = spawnSync(process.execPath, ['scripts/bake-metro-collector.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
assert.equal(ck.status, 0, ck.stdout + ck.stderr);
assert.deepEqual(METRO_DATA.lines.map(l => l[2]), ['부산 1호선', '부산 2호선', '부산 3호선', '대구 1호선', '대구 2호선', '광주 1호선', '대전 1호선']);
const norm = s => String(s).replace(/\(.*?\)/g, '').replace(/역$/, '').replace(/[^0-9A-Za-z가-힣]/g, '');
for (const [name, ckey, li, ent] of METRO_DATA.stations) {
  const si = RM.s.findIndex(s => s[0] === name && s[4] === ckey);
  assert.ok(si >= 0, name);
  assert.deepEqual(ent, RM.e.filter(e => e[0] === si).flatMap(e => [e[1], e[2]]), name + ' entrances as baked by bake-regional-subway');
  for (const k of li) {
    const l = RR.lines.find(x => x.id === METRO_DATA.lines[k][0]);
    const old = l.id === 'daegu-2' && ({ '청라언덕': '신남', '수성알파시티': '대공원' })[name];
    assert.ok(l.stations.some(i => norm(RR.stations[i].name) === norm(old || name)), `${name} on ${l.id}`);
  }
}
const st = n => METRO_DATA.stations.find(s => s[0] === n);
assert.deepEqual(st('서면')[2].map(k => METRO_DATA.lines[k][2]), ['부산 1호선', '부산 2호선'], 'interchange');
assert.deepEqual(st('사상')[2].map(k => METRO_DATA.lines[k][2]), ['부산 2호선'], 'Busan-Gimhae (elevated) dropped');
assert.ok(METRO_DATA.stations.length >= 190);

// 2. 수집: 30 m, 한 번, 갈아타는 역 두 노선, 노선 완성, 도시 완성, 가장 가까운 안 간 역
{
  const saved = {}, mc = createMetroCollector(METRO_DATA, saved), sm = mc.stations.find(s => s.name === '서면'), [ex, ez] = sm.ent[0];
  assert.equal(mc.step(ex + REACH_M + 1, ez), null);
  const ev = mc.step(ex + REACH_M - 1, ez, 7); assert.equal(ev.station.name, '서면'); assert.deepEqual(ev.lines.map(l => [l.line.name, l.got]), [['부산 1호선', 1], ['부산 2호선', 1]]);
  assert.equal(mc.step(ex, ez), null, 'once');
  const dj = mc.lines.find(l => l.name === '대전 1호선');
  dj.st.slice(1).forEach(s => { saved.metro[s.id] = 1; });
  const last = mc.step(...dj.st[0].ent[0]);
  assert.ok(last.lines[0].done && last.cityDone, 'Daejeon has one line: the line and the city complete together');
  const nx = mc.next(ex, ez); assert.ok(nx && !saved.metro[nx.station.id] && nx.d > 0);
  assert.deepEqual(mc.progress(), { got: dj.st.length + 1, n: mc.stations.length, lines: 1, nLines: 7 });
}

// 3. 게임
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => { fn(); return 0; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
let riding = null;
const mapApi = { dest: null, drawMini() {} }, gst = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const G = { st: gst, map: mapApi, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], rewards = [];
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
const sm = cd.metro.stations.find(s => s.name === '서면'), [sx, sz] = sm.ent[1] || sm.ent[0];
gst.pos.x = sx + 10; gst.pos.z = sz;
gst.mode = 'drive'; poll(); riding = { lineNo: '10' }; gst.mode = 'walk'; poll();
assert.ok(!toasts.some(t => t.startsWith('🚇')), 'not while driving or riding a bus'); riding = null;
poll();
const n1 = cd.metro.lines[0].st.length, n2 = cd.metro.lines[1].st.length;
assert.equal(toasts.at(-1), `🚇 역 수집: 서면 (부산 1호선 1/${n1}, 부산 2호선 1/${n2})`);
assert.deepEqual(rewards.at(-1), REWARD.metro);
poll(); assert.equal(toasts.filter(t => t.startsWith('🚇')).length, 1);
// 광주 1호선 하나 남기고 → 노선 완성과 도시 완성
const gj = cd.metro.lines.find(l => l.name === '광주 1호선');
gj.st.slice(1).forEach(s => { cd.metro.saved[s.id] = 1; });
[gst.pos.x, gst.pos.z] = gj.st[0].ent[0]; poll();
assert.ok(toasts.includes(`🥇 광주 1호선 역을 모두 모았어요! +${REWARD.metroLine[0]} XP, ${REWARD.metroLine[1].toLocaleString()}원`));
assert.ok(toasts.includes(`🏆 광주 도시철도 역 수집 완성! +${REWARD.metroCity[0]} XP, ${REWARD.metroCity[1].toLocaleString()}원`));
assert.deepEqual(rewards.at(-1), [REWARD.metro[0] + REWARD.metroLine[0] + REWARD.metroCity[0], REWARD.metro[1] + REWARD.metroLine[1] + REWARD.metroCity[1]]);
assert.ok(JSON.parse(mem.get('koreaCityStamps')).metro['busan/서면']);
// 카드
const card = cd.metroCard(sx + 500, sz);
assert.equal(card.title, `🚇 역 수집가 (${gj.st.length + 1}/${cd.metro.stations.length}역, 노선 1/7)`);
assert.ok(card.desc.includes('<b>🥇</b> 🚇 <span>광주 1호선</span>') && card.desc.includes('<b>🥉</b> 🚇 <span>부산 1호선</span>') && card.desc.includes('<b>⬜</b> 🚇 <span>대전 1호선</span>'), card.desc.slice(0, 300));
assert.ok(card.desc.includes('💡 가장 가까운 안 간 역: <span>'));
card.btns[0][1](); assert.equal(mapApi.dest.label, card.next.station.name);
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.metroCard) {'));
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('checkSeason(p.x, p.z); checkMetro(p.x, p.z); checkTrip(p.x, p.z);'));

// 4. 영어: 모든 역 이름, 알림, 카드
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const s of cd.metro.stations) assert.ok(!/[가-힣]/.test(tr(s.name)) && !/,\S/.test(tr(s.name)), s.name + ' => ' + tr(s.name));
assert.equal(tr('서면'), 'Seomyeon'); assert.equal(tr('벡스코'), 'BEXCO');
for (const t of [...toasts, card.title, '🧭 가까운 역 지도에 표시']) assert.ok(!/[가-힣]/.test(tr(t)), tr(t));
assert.equal(tr(`🚇 역 수집: 서면 (부산 1호선 1/${n1}, 부산 2호선 1/${n2})`), `🚇 Station collected: Seomyeon (Busan Line 1 1/${n1}, Busan Line 2 1/${n2})`);
console.log(`[PASS] metro collector: ${cd.metro.stations.length} regional metro stations on 7 lines (entrances from regional-metro.json, lines from regional_rail), 30 m walk-in, interchange counts both lines, line and city completion, not driving or riding, J card, English names`);
