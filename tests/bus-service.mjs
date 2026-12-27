// 실제 노선으로 다니는 버스 (public/traffic-ext/bus-service.js): 시간표가 말한 때에 그 정류장에 와서 서는지, 노선을 따라가는지 실제 길과 자료로 본다
// Buses on their real routes: they call when the timetable says and stay on the route, on the real roads and data
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public');
const [mode, LA, LO, HOUR, MIN] = process.argv.slice(2);

if (!mode) {
  const { departures, joinTiles } = await import('../public/traffic-ext/bus-net.js');
  const { layRoute, arcAt, trips } = await import('../public/traffic-ext/bus-service.js');
  const { nextStops } = await import('../public/journey/bus-ride-core.js');
  assert.deepEqual(departures([360, 1080, 4]), [360, 600, 840, 1080]);
  assert.deepEqual(departures([360, 420, 1080, -1]), [360, 420, 1080], 'three real departures are not spread evenly');
  assert.deepEqual(departures([360, 360, 0]), []);
  // 곧은 길 넷과 돌아오는 길 하나
  const edge = (id, u, v) => ({ id, u, v, L: 200, sn: 'S' + id, stopS: 100 });
  const E = [edge(0, 0, 1), edge(1, 1, 2), edge(2, 2, 3), edge(3, 3, 4), edge(4, 3, 2)];
  const stops = [0, 1, 4, 3].map((k, i) => ({ i, d: i * 300, k })), snap = s => [E[s.k], 100];
  const ways = { '0,1': [], '1,4': [E[2]], '1,3': [E[2]], '4,3': [E[2]] }, leg = (a, b) => ways[a.id + ',' + b.id] ?? null;
  const [p, ...rest] = layRoute({ stops }, snap, leg);
  assert.equal(rest.length, 0); assert.deepEqual(p.seq.map(e => e.id), [0, 1, 2, 3], 'a stop across the road does not turn the bus back');
  assert.equal(arcAt(p, 150), 200); assert.ok(Number.isNaN(arcAt(p, 5000)));
  const r = { seq: E.slice(0, 4), calls: new Set([E[1], E[3]]), i: 0, e: E[0], s: 0, loop: -1 };
  assert.deepEqual(nextStops(r, 9).map(s => s.name), ['S1', 'S3'], 'only the stops of this route, ending at its last one');
  assert.equal(joinTiles([{ s: [[0, 0, 0, 0, '가'], [1000, 0, 0, 0, '나']], r: [['a', '1', 0, '가', '나', 0, 0, [360, 1080, 4], 0, 0, [[0, 0, 0, 1]]]] }]).get('a').stops.length, 2);
  // 하루에 한 번, 요일마다 다른 시각에 떠나는 노선: 공휴일은 휴일 시간표이고, 자정 앞뒤는 이웃 날의 것이다
  const line = { wd: [600, 600, 1], sat: [660, 660, 1], sun: [720, 720, 1] }, { busDays } = await import('../public/traffic-ext/regional.js');
  const real = Date.now, week = (y, m, d) => { Date.now = () => Date.UTC(y, m - 1, d, 3); try { return busDays(); } finally { Date.now = real; } };
  assert.deepEqual(week(2026, 12, 30), [2, 3, 4]);
  assert.deepEqual(week(2026, 12, 31), [3, 4, 0], 'the day after New Year\'s Eve is a holiday');
  assert.deepEqual(week(2027, 1, 1), [4, 0, 6], 'a holiday before a Saturday runs the holiday timetable, not the one of Saturday');
  assert.deepEqual(week(2027, 1, 2), [0, 6, 0]);
  assert.deepEqual(week(2026, 8, 15), [5, 0, 0], 'a holiday on a Saturday');
  assert.deepEqual(trips(line, week(2027, 1, 1)), [600 - 1440, 720, 660 + 1440]);
  assert.deepEqual(trips(line, week(2026, 12, 31)), [600 - 1440, 600, 720 + 1440]);
  globalThis.__game = { weekday: 6 }; assert.deepEqual(busDays(), [5, 6, 0]); delete globalThis.__game;
  console.log('[PASS] 1. timetable and route laying');

  const child = (...a) => {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...a.map(String)], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = (r.stdout || '').split('\n').find(l => l.startsWith('{"passes"')); assert.ok(line, `${a}: ${(r.stderr || '').slice(-800)}`); return JSON.parse(line);
  };
  const v = child('village', 37.3705, 128.3905, 9, 60);
  console.log('[info] Pyeongchang', JSON.stringify(v));
  assert.ok(v.due.length >= 1, 'a bus is due within the hour');
  for (const [no, min] of v.due) { const c = v.calls.find(c => c[0] === no); assert.ok(c && Math.abs(c[1] - min) < 3, `bus ${no} due in ${min} min calls then (${c?.[1]})`); }
  assert.ok(v.calls.length <= v.due.length + 1, 'no bus outside the timetable');
  console.log('[PASS] 2. a rural stop is served when the timetable says');
  const c = child('city', 35.1468, 126.9195, 10, 8);
  console.log('[info] Gwangju', JSON.stringify(c));
  assert.ok(c.buses >= 8, `buses about (${c.buses})`); assert.ok(c.onRoute >= .85, `share of time on the route (${c.onRoute})`);
  assert.ok(c.doors >= 10, `calls at stops (${c.doors})`); assert.equal(c.wrong, 0, 'no call at a stop the route does not serve');
  console.log('[PASS] 3. city buses follow their routes and call at their own stops');
  // 기본인 촘촘한 배차: 시골이든 도심이든, 한밤이든 정류장에 1분에 한 대꼴로 온다
  for (const [where, ...a] of [['Pyeongchang', 37.3705, 128.3905, 9, 12], ['Pyeongchang at 3 am', 37.3705, 128.3905, 3, 12], ['Daejeon', 36.3504, 127.3845, 8, 12]]) {
    const d = child('dense', ...a), at = [0, ...d.calls.map(c => c[1])], gaps = at.slice(1).map((t, i) => +(t - at[i]).toFixed(1));
    console.log('[info]', where, JSON.stringify(d), 'gaps', JSON.stringify(gaps));
    assert.ok(d.calls.length >= a[3] * .9, `${where}: about a bus a minute (${d.calls.length} in ${a[3]} min)`);
    assert.ok(Math.max(...gaps) < 3, `${where}: no long gap (${gaps})`); assert.equal(d.wrong, 0);
  }
  console.log('[PASS] 4. by default a bus calls about once a minute');
  process.exit(0);
}

const THREE = await import('three');
const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js');
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const { setTrafficMeta } = await import('../src/props/streetlights.js');
const { loadTrafficPack } = await import('../src/fleet/models.js');
const { createTrafficManager } = await import('../src/traffic/index.js');
await import('../scripts/lib/world-static.mjs'); await import('../scripts/lib/han-river.mjs');
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const json = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const manifest = json('chunks/manifest.json'), O = manifest.origin, X = (LO - O.lon) * O.kx, Z = (O.lat - LA) * O.kz;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (s.includes('://') || !fs.existsSync(fp)) return { ok: false, status: 404 };
  const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE), ways = [];
for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
  const c = await kr.buildChunk(cx + b, cz + a); if (!c?.raw) continue;
  for (const r of decodeChunk(c.raw).roads) { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); ways.push({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }); }
}
const streamer = { committedCount: 1, *roadWaysAround() { yield* ways; }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(json('data/traffic-meta.json')); await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, weekday: 3, hour: +HOUR };
let seed = 7; Math.random = () => ((seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, (seed ^ seed >>> 14) >>> 0) / 2 ** 32);
const st = { busReal: mode !== 'dense', pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, camYaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
scene.userData.xs = []; scene.userData.xsV = 1;
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, streamer, coll, st, busLines: json('data/world-static.json').busLines });
await T.readySignals; T.onTeleport(st.pos);
const step = () => T.update(1 / 15, st.pos, null, null);
for (let i = 0; i < 200 && !T.busService?.on; i++) { step(); await new Promise(r => setTimeout(r, 20)); }
const S = T.busService, fleet = T.agents.filter(a => a.isBus), served = new Map();
for (const p of S.passes) for (const c of p.calls.slice(0, -1)) served.set(c.e, (served.get(c.e) || 0) + 1);
let [stop] = [...served].sort((a, b) => b[1] - a[1])[0];
if (mode !== 'city') { // 기다리는 사람은 차도가 아니라 정류장 옆 보도에 선다
  const P = stop.pts, C = stop.cumLen, k = Math.max(0, C.findLastIndex((c, j) => c <= stop.stopS && j < C.length - 1)), l = C[k + 1] - C[k], dx = (P[2 * k + 2] - P[2 * k]) / l, dz = (P[2 * k + 3] - P[2 * k + 1]) / l, d = stop.stopS - C[k], side = stop.w / 2 + 3;
  st.pos.set(P[2 * k] + dx * d - dz * side, 0, P[2 * k + 1] + dz * d + dx * side);
}
if (mode === 'dense') { const tick = S.tick; S.tick = o => tick({ ...o, want: stop }); } // 정류장에 선 사람: 게임에서는 bus-boarding.js가 알려 준다
for (let k = 0; k < 30; k++) step();
const due = S.due(stop, fleet, 6).filter(d => d.min < MIN - 5).map(d => [d.pass.no, +d.min.toFixed(1)]), t0 = S.minute;
const again = () => { if (stop.dead) stop = S.passes.flatMap(p => [...p.stop.keys()]).filter(e => !e.dead && e.sn === stop.sn).sort((a, b) => Math.hypot(a.pts[0] - stop.pts[0], a.pts[1] - stop.pts[1]) - Math.hypot(b.pts[0] - stop.pts[0], b.pts[1] - stop.pts[1]))[0] || stop; }; // 길을 다시 놓은 뒤에도 같은 정류장
const calls = [], seen = new Set(); let on = 0, all = 0, active = 0, n = 0, wrong = 0;
for (let t = 0; t < MIN * 60; t += 1 / 15) {
  step(); again(); if (!(++n % 300)) await new Promise(r => setTimeout(r, 0));
  for (const a of fleet) {
    if (!a.active || !S.run(a)) continue;
    const p = S.passes[a.krt]; active++; all++; if (p?.seq.includes(a.edge)) on++;
    if (!(a.motion[2] > 0) || a.doorAt == null || !a.servedStop) continue;
    const k = a.slot + ':' + a.spawnN + ':' + a.edge.id; if (seen.has(k)) continue; seen.add(k);
    if (p && !p.stop.has(a.edge)) wrong++;
    if (a.edge === stop && !(p?.end && p.calls.at(-1).e === stop)) calls.push([p?.no, +(S.minute - t0).toFixed(1)]);
  }
}
console.log(JSON.stringify({ passes: S.passes.length, stop: stop.sn, due, calls: calls.slice(0, 60), buses: +(active / n).toFixed(1), onRoute: +(on / all).toFixed(3), doors: seen.size, wrong }));
process.exit(0);
