import { sampled } from './helpers/coverage.mjs';
// Regional city buses by time of day (public/traffic-ext/regional.js BUS_SHARE, FIRST_BUS, busesOut, busHeadway; src/traffic/index.js
// off rule and shown headway). ESTIMATED timetable: first buses about 05:30, most out in the commute peaks, fewer at midday, few after
// 22:00; 23:00 to 05:00 the V36 night service (NIGHT_BUS_N buses on the night lines).
//  1. pure: none 05:00 to 05:29, more than the night service from 05:30, all 12 from 07:00 to 20:59, fewer at 21:00, fewer again after 22:00, none
//     on the day service at night; the shown headway grows as the share falls;
//  2. the real traffic manager (harness of tests/korea-intercity-coaches.mjs: real public/korea tiles and stops) in Busan (Seomyeon),
//     Daegu (Dongseong-ro), Gwangju (Geumnam-ro) and Daejeon (Dunsan), the player standing, 4 min after each hour change: regional city
//     buses out at 05:15, 05:45, 08:00, 13:00, 21:30, 22:30 and 02:00 follow the table (out of service buses leave once out of sight),
//     and the bus line headway follows busHeadway (planned at 13:00, longer at 21:30).
// Run: node tests/korea-bus-day.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 실제 노선 자료가 없는 곳의 추정 노선을 본다 (실제 노선은 tests/bus-service.mjs)
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

import { setDayRoster, busShare, busesOut, busHeadway, FIRST_BUS, BUS_SHARE, NIGHT_BUS_N } from '../public/traffic-ext/regional.js';
{
  const n = 12, at = h => busesOut(n, h);
  assert.equal(at(5), 0); assert.equal(at(5.49), 0); assert.ok(at(FIRST_BUS) > NIGHT_BUS_N && at(6) > at(5.75), 'first buses from 05:30, more than the night service');
  assert.equal(at(8), n); assert.equal(at(18), n); for (let h = 7; h < 21; h += 0.5) assert.equal(at(h), n, `the full fleet at ${h}`);
  assert.ok(at(22.5) < at(21) && at(21) < at(20.5), `thinning in the evening (20:30 ${at(20.5)}, 21:00 ${at(21)}, 22:30 ${at(22.5)})`);
  for (const h of [23, 0, 2, 4.9]) assert.equal(at(h), 0, `no day bus at ${h} (night service)`);
  assert.ok(busHeadway(15, 8) === 15 && busHeadway(15, 13) === 15 && busHeadway(15, 22.5) > busHeadway(15, 21), 'headway grows as the share falls');
  assert.equal(BUS_SHARE.length, 24);
  console.log(`[PASS] 1. buses out of ${n}: ` + [5, 5.5, 6, 7, 8, 13, 18, 20, 21, 22, 22.5, 23].map(h => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'} ${at(h)}`).join(', '));
}

// Reducing service must keep the bus being ridden and visible trips, even
// when those buses have high instance indices. Do not reorder render slots.
{
  const fleet = Array.from({length:12}, (_,bi) => ({bi,active:true}));
  const visible = a => a.bi === 11;
  setDayRoster(fleet,10,fleet[10],visible);
  assert.deepEqual(fleet.filter(a=>a.dayOff).map(a=>a.bi),[8,9]);
  setDayRoster(fleet,1,fleet[10],visible);
  assert.deepEqual(fleet.filter(a=>!a.dayOff).map(a=>a.bi),[10]);
  setDayRoster(fleet,12,null,visible);
  assert.ok(fleet.every((a,i) => a.bi===i && !a.dayOff));
  setDayRoster(fleet,0,null,visible);
  assert.ok(fleet.every(a=>a.dayOff));
}

const CITIES = [['Busan Seomyeon', 35.1565, 129.0590], ['Daegu Dongseong-ro', 35.8690, 128.5960], ['Gwangju Geumnam-ro', 35.1480, 126.9170], ['Daejeon Dunsan', 36.3510, 127.3780]];
const res = [];
for (const [name, LAT, LON] of sampled ? CITIES.slice(0, 1) : CITIES) {
  const X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;

  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
    // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
    full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
  const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

  const loaded = new Map();
  let cc = 1;
  const streamer = {
    get committedCount() { return cc; },
    *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
    roadSegsAround: () => [],
  };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  setTrafficMeta(trafficMeta);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: the weekday timetable (weekends, holidays: tests/korea-weekend-traffic.mjs)
  const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  // regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
  const scene = new THREE.Scene(), xs = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
    const [gx, gz] = f.slice(3, -5).split('_').map(Number);
    if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
    for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
  }
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals;
  const frame = (dt = 1 / 30) => T.update(dt, st.pos, null, null);

  st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
  for (const k of order) loaded.set(k, full.get(k)); cc++;
  globalThis.__game.hour = 10;
  for (let k = 0; k < 60; k++) { frame(); await new Promise(r => setTimeout(r, 20)); }
  const city = T.agents.filter(a => a.isBus && !a.c0), row = [];
  for (const h of [5.25, 5.75, 8, 13, 21.5, 22.5, 2]) {
    globalThis.__game.hour = h;
    for (let k = 0; k < 2400; k++) { frame(0.1); if (k % 100 === 0) await new Promise(r => setTimeout(r, 2)); }
    const out = city.filter(a => a.active && a.edge?.kr), want = h >= 23 || h < 5 ? Math.min(NIGHT_BUS_N, city.length) : busesOut(city.length, h);
    assert.equal(city.filter(a=>!a.off).length,want,name+' scheduled departures at '+h);
    row.push(`${h}: ${out.length}/${want}`);
    assert.ok(out.length <= want, `${name} ${h}: no more buses out than the timetable (${out.length} > ${want})`);
    // 심야에는 노선 3개만 다닌다(NIGHT_BUS_ROUTES). 버스는 플레이어에서 75 ~ 450 m 사이의 그 노선 위에서만 나타나므로,
    // 심야 노선이 그 안을 지나지 않는 자리(대구 동성로: 가장 가까운 심야 노선이 545 m)에서는 보이는 버스가 없는 것이 맞다.
    const night = h >= 23 || h < 5, nr = new Set(T.stats().regionalBus?.night || []);
    const reach = !night || T.graph.edges.some(e => e && e.kr && !e.dead && e.b && e.L >= 22 && e.nbs && Object.keys(e.nbs).some(k => nr.has(+k)) && (d => d > 75 && d < 450)(Math.hypot(e.mx - X, e.mz - Z)));
    if (night && !reach) { row[row.length - 1] += ' (no night line within 450 m)'; assert.ok(nr.size > 0, name + ' has night lines'); }
    if (want >= 4 && reach) assert.ok(out.length >= want * 0.6, `${name} ${h}: buses out (${out.length} of ${want})`);
    if (h === 13 || h === 21.5) { const b = out.find(a => a.headwayMin > 0); assert.ok(b && b.headwayMin === busHeadway(15, h) && (h === 13 ? b.headwayMin === 15 : b.headwayMin > 15), `${name}: shown headway at ${h} (${b?.headwayMin})`); }
    if (h === 5.25) assert.equal(out.length, 0, `${name}: no bus before 05:30`);
  }
  // The debugging clock can change the weekday without changing the hour.
  // Ensure active line headways follow the same service day as the roster.
  globalThis.__game.hour = 13;
  for (const day of [3,6,0,3]) {
    globalThis.__game.weekday = day;
    for (let k=0;k<30;k++) frame();
    assert.equal(city.filter(a=>!a.off).length,busesOut(city.length,13,day),name+' day '+day);
    const running = city.filter(a=>a.active && !a.off && a.edge?.kr && a.headwayMin);
    assert.ok(running.length>0 && running.every(a=>a.headwayMin===busHeadway(15,13,day)),name+' timetable '+day);
  }
  res.push(`${name}: ${row.join(', ')}`);
  T.dispose?.();
}
for (const r of res) console.log('[info] buses out / timetable (hour: out/want) ' + r);
console.log('[PASS] 2. sampled city services follow the timetable');
console.log('=== KOREA BUS DAY TESTS PASSED ===');
process.exit(0);
