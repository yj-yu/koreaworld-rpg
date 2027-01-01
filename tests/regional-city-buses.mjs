import { sampled } from './helpers/coverage.mjs';
// [BLDG-B] City buses in the mid-size regional cities (lead request; public/traffic-ext/regional.js estArterialStops + EST_*, used by
// src/traffic/index.js regionalBuses; drawn by public/props/rural-stops.js from scene.userData.xsE). Real regional tiles, offline (harness of
// tests/korea-rush-queues.mjs; each place in a child run of this file), Wednesday 13:00 and 20:00:
//  0. the props read the estimated stops (scene.userData.xsE, xsEV);
//  1. Andong, Gimhae, Jeonju (thin stop data) and Jinju (dense): estimated stops 300 m or more from every stop of the data and 450 m or more
//     from each other, every one on a planned route; buses running on the regional roads at both hours (6 or more on average), standing at
//     stops (dwells seen), mostly on main roads; Andong and Gimhae with 30 % or more of the main road length within 1 km on a route (before:
//     5 % and 16 %); Jinju with its dense data (EST_THIN or more stops) gets none.
// Run: node tests/regional-city-buses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { osmTile } from './helpers/osm-stops.mjs';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

if (!process.argv[2]) {
  const src = fs.readFileSync(new URL('../public/props/rural-stops.js', import.meta.url), 'utf8');
  assert.ok(src.includes('userData.xsE ||') && src.includes('userData.xsEV'), 'rural-stops draws the estimated stops');
  console.log('[PASS] 0. rural-stops reads scene.userData.xsE');
  const me = fileURLToPath(import.meta.url);
  let i = 0;
  for (const [name, la, lo, minShare] of [['Andong', 36.5647, 128.7265, 0.3], ['Gimhae', 35.2320, 128.8810, 0.3], ['Jeonju', 35.8200, 127.1455, 0], ['Jinju', 35.1941, 128.0816, 0]]) {
    // Sparse and dense stop data exercise different fallback behaviour.
    if (sampled && !['Andong', 'Jinju'].includes(name)) continue;
    i++;
    const r = spawnSync(process.execPath, [me, String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = (r.stdout || '').split('\n').find(l => l.startsWith('{') && l.includes('"gapData"'));
    assert.ok(line, `${name}: child run (${r.status}) ${(r.stderr || '').slice(-600)}`);
    const d = JSON.parse(line);
    console.log(`[info] ${name}: ${d.xs} data stops, ${d.est} estimated (min gap to data ${d.gapData} m, to each other ${d.gapEst} m, ${d.estOff} not on a route); ` + [13, 20].map(h => `${h}:00 ${d[h].routes} routes, ${d[h].busAvg} buses, ${d[h].onMain} on main roads, ${d[h].dwellAvg} standing at stops, main road share ${d[h].mainBusShare}`).join('; '));
    assert.ok(d.gapData >= 300 && d.gapEst >= 450, `${name}: estimated stop spacing (${d.gapData}, ${d.gapEst})`);
    assert.equal(d.estOff, 0, `${name}: every estimated stop on a route`);
    for (const h of [13, 20]) {
      const x = d[h];
      assert.ok(x.busAvg >= 6 && x.dwellAvg > 0 && x.onMain >= 0.5, `${name} ${h}:00: buses running and stopping (${x.busAvg}, ${x.dwellAvg}, ${x.onMain})`);
      assert.ok(x.mainBusShare >= minShare, `${name} ${h}:00: main road share ${x.mainBusShare}`);
    }
    if (name === 'Jinju') assert.equal(d.est, 0, `Jinju: no estimated stops with dense data (${d.est})`);
    else assert.ok(d.est >= 5, `${name}: estimated stops fill the gaps (${d.est})`);
    console.log(`[PASS] ${i}. ${name}`);
  }
  assert.equal(i, sampled ? 2 : 4, 'expected city bus scenarios');
  process.exit(0);
}
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 실제 노선 자료가 없는 곳의 추정 노선을 본다 (실제 노선은 tests/bus-service.mjs)
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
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
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: the weekday rush curve (weekends, holidays: tests/korea-weekend-traffic.mjs)
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
// 노선 자료가 있는 도시는 정류장 타일도 그 노선에 맞춰져 있다. 추정 노선은 OSM 정류장만 있던 때의 자료로 본다
for (let gx = Math.floor((X - 1500) / 16000); gx <= Math.floor((X + 1500) / 16000); gx++) for (let gz = Math.floor((Z - 1500) / 16000); gz <= Math.floor((Z + 1500) / 16000); gz++) {
  for (const s of osmTile(`korea/bs_${gx}_${gz}.json`)) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);



const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
const out = { xs: xs.length, xsNum: xs.filter(s => s.routes).length };
for (const h of [13, 20]) {
  globalThis.__game = { hour: h, weekday: 3 };
  for (let k = 0; k < 600; k++) { frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1)); }
  let n = 0, bus = 0, main = 0, dw = 0; const lines = new Set(), stopsHit = new Set();
  for (let k = 0; k < 1800; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    if (k % 15) continue; n++;
    for (const a of T.agents) { if (!a.active || !a.isBus || !a.edge?.kr) continue; bus++; if (a.edge.c <= 2) main++; if (a.motion[2] > 0) { dw++; stopsHit.add(a.edge.id); } if (a.lineNo || a.lineName) lines.add(a.lineNo + '|' + a.lineName); }
  }
  const E = T.graph.edges.filter(e => e.kr && !e.dead && Math.hypot(e.mx - X, e.mz - Z) < 1000), mL = E.filter(e => e.c <= 2).reduce((s, e) => s + e.L, 0), mB = E.filter(e => e.c <= 2 && e.b).reduce((s, e) => s + e.L, 0);
  const rb = T.stats?.().regionalBus;
  out[h] = { est: rb?.estStops, routes: rb?.routes, numbered: rb?.numbered, stops: rb?.stops, busAvg: +(bus / n).toFixed(1), onMain: +(main / Math.max(1, bus)).toFixed(2), dwellAvg: +(dw / n).toFixed(2), stopsServed: stopsHit.size, lines: lines.size, mainKm: +(mL / 1000).toFixed(1), mainBusShare: +(mB / Math.max(1, mL)).toFixed(2) };
}
{
  const xe = scene.userData.xsE || [], gap = (a, L) => L.reduce((m, b) => Math.min(m, Math.hypot(a.x - b.x, a.z - b.z)), Infinity);
  out.est = xe.length;
  out.gapData = Math.round(xe.reduce((m, s) => Math.min(m, gap(s, xs)), 1e9));
  out.gapEst = Math.round(xe.reduce((m, s, k) => Math.min(m, gap(s, xe.filter((_, j) => j !== k))), 1e9));
  // every estimated stop shown stands by its edge, which has a stop point on a planned route (e.b)
  out.estOff = xe.filter(s => { const e = T.graph.edges[s.eid]; return !(e && e.kr && !e.dead && e.b && e.stopS > 0 && Math.hypot(e.mx - s.x, e.mz - s.z) < e.L / 2 + e.w / 2 + 4); }).length;
}
const ord = { xs: out.xs, est: out.est, gapData: out.gapData, gapEst: out.gapEst, estOff: out.estOff, 13: out[13], 20: out[20] };
console.log(JSON.stringify(ord));
process.exit(0);
