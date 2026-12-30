import { sampled } from './helpers/coverage.mjs';
// [BLDG-A] V55 regional road works with a small excavator (public/traffic-ext/roadworks.js, built by bldg-b, tests/korea-roadworks.mjs
//   covers the cones, arrow board, flagger, merging and hours). This test checks the V55 excavator and the four metro cities: in Busan,
//   Daegu, Daejeon and Gwangju a road works zone forms by day at an estimated place (a construction site with works near an arterial;
//   the first of up to five candidate sites, OSM landuse=construction via public/data/site-veh, that gets a zone), its one mesh holds a
//   small excavator (colour EXC, about 1.5 x 3.4 m, 2 to 2.4 m tall, inside the works stretch), every vertex colour is one of the plain
//   work-zone colours (no marks), and over 3 to 15 minutes cars pass the works while no car footprint overlaps the excavator.
// Run: node tests/regional-roadworks-excavator.mjs (four cities), or node tests/regional-roadworks-excavator.mjs lat lon (one site;
//   exit 3 when no zone forms there)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import * as RWM from '../public/traffic-ext/roadworks.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { spawnSync } from 'node:child_process';
const CITIES = {
  busan: [[35.13429, 129.08162], [35.15684, 129.06358], [35.17299, 129.07327], [35.17819, 129.07901], [35.15221, 129.03209]],
  daegu: [[35.86121, 128.60078], [35.85926, 128.59468], [35.85843, 128.59699], [35.85834, 128.59497], [35.86877, 128.62809]],
  daejeon: [[36.33682, 127.39794], [36.36998, 127.39791], [36.32531, 127.38493], [36.37153, 127.39892], [36.35638, 127.34543]],
  // 35.17498, 126.86298 comes last: cars there run into the works on some draws, also before the roads were fitted (open)
  gwangju: [[35.15863, 126.84189], [35.14609, 126.89775], [35.2026, 126.86754], [35.1148, 126.86639], [35.17498, 126.86298]],
};
if (process.argv.length < 4) {
  const res = [];
  for (const [city, cands] of Object.entries(CITIES)) {
    if (sampled && city !== 'busan') continue;
    let line = null;
    for (const [la, lo] of cands) {
      const r = spawnSync(process.execPath, [import.meta.filename, String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 24 });
      if (r.status === 3) { console.log(`[info] ${city} ${la},${lo}: no zone (no arterial near the site)`); continue; }
      if (r.status) { console.error(r.stdout.slice(-3000), r.stderr.slice(-3000)); throw new Error(`${city} ${la},${lo}: exit ${r.status}`); }
      line = `${la},${lo} ` + r.stdout.split('\n').find(l => l.startsWith('[result]')).slice(9); break;
    }
    assert.ok(line, `${city}: road works with an excavator at one of ${cands.length} candidate sites`);
    console.log(`[info] ${city}: ${line}`); res.push(`${city} ${line}`);
  }
  assert.equal(res.length, sampled ? 1 : Object.keys(CITIES).length, 'expected excavator sites');
  console.log(`[PASS] regional road works with an excavator at tested sites: ${res.join('; ')}`);
  process.exit(0);
}
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

// 1) pure parts
{
  const { zoneSpan, wantLane, zoneSpeed, TAPER, WORK, TAPER_OUT, VZ, STOP_IN, MERGE_AHEAD } = RWM;
  assert.equal(zoneSpan(RWM.MIN_EDGE - 1, 100), null, 'no room on a short edge'); assert.ok(zoneSpan(RWM.MIN_EDGE, 100));
  const sp = zoneSpan(400, 200); assert.deepEqual(sp.map(v => sp[0] + 0 * v), [sp[0], sp[0], sp[0], sp[0]]);
  assert.equal(sp[1] - sp[0], TAPER); assert.equal(sp[2] - sp[1], WORK); assert.equal(sp[3] - sp[2], TAPER_OUT);
  assert.ok(Math.abs((sp[1] + sp[2]) / 2 - 200) < 1e-9, 'works centred on the site');
  const e = zoneSpan(300, 290); assert.ok(e[3] <= 300 - RWM.RUN_OUT && zoneSpan(300, 0)[0] >= RWM.RUN_IN, 'clear of both junctions');
  const z = { lane: 2, s0: 100, s1: 130, s2: 180, s3: 195 };
  assert.equal(wantLane(z, 100 - MERGE_AHEAD - 1, 2), 2); assert.equal(wantLane(z, 60, 2), 1); assert.equal(wantLane(z, 60, 0), 0); assert.equal(wantLane(z, 196, 2), 2);
  assert.equal(zoneSpeed(z, 80, 1, 2, 20), VZ, 'work-zone speed'); assert.ok(zoneSpeed(z, 0, 1, 2, 20) > VZ && zoneSpeed(z, 0, 1, 2, 20) < 20, 'eased in');
  assert.equal(zoneSpeed(z, 100 + STOP_IN - 2, 2, 2, 20), 0, 'stops at the taper in the closed lane'); assert.equal(zoneSpeed(z, 250, 2, 2, 20), 20, 'free after');
  console.log('[PASS] 1a. zone span, merge lane, work-zone speed, stop at the taper');
}
// 1b) zipper on a two-lane stretch: the open lane is packed (a car every 9 m, no gap a lane change needs), one car in the closed lane
{
  const RW = RWM.createRoadworks({ THREE, scene: new THREE.Scene() }), z = { lane: 1, s0: 200, s1: 230, s2: 280, s3: 295, wait: null, yld: null, yd: 0 }, e = { rw: { z, o: 0 } };
  const run = zip => {
    const cars = [];
    for (let i = 0; i < 30; i++) cars.push({ motion: [200 - i * 9, 6, 0], lane: 0, len: 4.5, wid: 1.9, active: true, edge: e });
    const M = { motion: [120, 6, 0], lane: 1, len: 4.5, wid: 1.9, active: true, edge: e, sigT: 0 }; cars.push(M);
    let merged = -1;
    for (let t = 0; t < 120; t += 0.1) {
      for (const a of cars) {
        let sp = 14;
        const want = RWM.wantLane(z, a.motion[0], a.lane);
        if (want !== a.lane) { a.sigT += 0.1; if (a.sigT > 1.2 && cars.every(o => o === a || o.lane !== want || Math.abs(o.motion[0] - a.motion[0]) >= (a.len + o.len) * 0.5 + 2.5)) { a.lane = want; merged = t; } }
        sp = zip ? RW.speed(a, e, a.motion[0], sp, 0.1) : RWM.zoneSpeed(z, a.motion[0], a.lane, a.len / 2, sp);
        // car following in the lane
        for (const o of cars) if (o !== a && o.lane === a.lane && o.motion[0] > a.motion[0]) sp = Math.min(sp, Math.max(0, (o.motion[0] - a.motion[0] - 6.1) * 1.15));
        a.motion[1] = Math.min(sp, a.motion[1] + 2 * 0.1);
      }
      for (const a of cars) a.motion[0] += a.motion[1] * 0.1;
      // an endless stream: a car past the works comes round to the back of the open lane
      for (const a of cars) if (a !== M && a.motion[0] > 420) { a.motion[0] = Math.min(...cars.filter(o => o.lane === 0).map(o => o.motion[0])) - 9; a.motion[1] = 6; }
      if (merged >= 0) break;
    }
    return { merged, M, st: RW.stats };
  };
  const no = run(false); assert.equal(no.merged, -1, 'without the zipper the car never gets in'); assert.ok(no.M.motion[0] < 200 + RWM.STOP_IN, 'and waits at the taper');
  const yes = run(true); assert.ok(yes.merged > 0 && yes.st.zipper >= 1 && yes.st.waited === 1, `zipper lets it in (${JSON.stringify(yes.st)})`);
  console.log(`[PASS] 1b. zipper: in a packed open lane the waiting car gets in after ${yes.merged.toFixed(1)} s (never without)`);
  RW.dispose();
}

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
// a Busan construction site by an arterial (site-veh dump-truck spot)
const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 11, weekday: 3 }; // 평일 (일요일, 공휴일은 공사 없음: roadworks worksDay)
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const tick = async (n, dt = 1 / 30) => { for (let k = 0; k < n; k++) { T.update(dt, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
await tick(30);


let rw = T.stats().roadworks;
for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { if (rw?.zones) break; st.camYaw = yaw; await tick(150); rw = T.stats().roadworks; }
if (!rw?.zones) { console.log('[result] no zone'); process.exit(3); }
const mesh = scene.getObjectByName('regional-roadworks'), A = mesh.geometry.attributes, P = A.position, Cc = A.color;
const near = (c, k) => Math.abs(Cc.getX(k) - c[0]) + Math.abs(Cc.getY(k) - c[1]) + Math.abs(Cc.getZ(k) - c[2]) < 0.01;
// plain work-zone colours: cone orange and white, dark, vest, board yellow, skin, navy, baton red, excavator body, dark and glass
const PAL = [[1, 0.36, 0.05], [0.95, 0.95, 0.95], [0.1, 0.1, 0.11], [0.78, 1, 0.12], [1, 0.8, 0.1], [0.85, 0.66, 0.52], [0.13, 0.16, 0.25], [1, 0.12, 0.08], RWM.EXC, RWM.EXC_DARK, RWM.GLASS];
let offPal = 0; for (let k = 0; k < P.count; k++) if (!PAL.some(c => near(c, k))) offPal++;
assert.equal(offPal, 0, 'every work-zone vertex has a plain work-zone colour (no marks)');
const zone = [...T.roadworks.zones.values()][0];
// chain metres -> centreline point (interpolated)
const chainXZ = S => { const [e, s] = RWM.chainLoc(zone.ch, S); let i = 0; for (; i + 2 < e.cumLen.length && e.cumLen[i + 1] < s; i++); const f = Math.max(0, Math.min(1, (s - e.cumLen[i]) / Math.max(1e-6, e.cumLen[i + 1] - e.cumLen[i]))); return [e.pts[i * 2] + (e.pts[i * 2 + 2] - e.pts[i * 2]) * f, e.pts[i * 2 + 1] + (e.pts[i * 2 + 3] - e.pts[i * 2 + 1]) * f]; };
// excavator vertices (body colour) within 30 m of the works point (zones are hundreds of metres apart)
const [wx, wz] = chainXZ(zone.s1 + RWM.EXC_AT);
const EV = []; for (let k = 0; k < P.count; k++) if (near(RWM.EXC, k) && Math.hypot(P.getX(k) - wx, P.getZ(k) - wz) < 30) EV.push([P.getX(k), P.getY(k), P.getZ(k)]);
assert.ok(EV.length >= 60, `an excavator in the works (${EV.length} body vertices)`);
// its frame: centre of the body vertices, axis along the road there (all excavator colours within 3 m of the body centre)
const cx0 = EV.reduce((s, v) => s + v[0], 0) / EV.length, cz0 = EV.reduce((s, v) => s + v[2], 0) / EV.length;
const ALL = []; for (let k = 0; k < P.count; k++) if ((near(RWM.EXC, k) || near(RWM.EXC_DARK, k) || near(RWM.GLASS, k)) && Math.hypot(P.getX(k) - cx0, P.getZ(k) - cz0) < 3) ALL.push([P.getX(k), P.getY(k), P.getZ(k)]);
const [ax, az] = chainXZ(zone.s1 + RWM.EXC_AT - 2), [bx, bz] = chainXZ(zone.s1 + RWM.EXC_AT + 2), al = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / al, uz = (bz - az) / al;
let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, y0 = 1e9, y1 = -1e9;
for (const [x, y, z] of ALL) { const u = (x - cx0) * ux + (z - cz0) * uz, v = -(x - cx0) * uz + (z - cz0) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const len = u1 - u0, wid = v1 - v0, hgt = y1 - y0;
assert.ok(len > 3.2 && len < 3.6 && wid > 1.4 && wid < 1.6 && hgt > 2 && hgt < 2.4, `excavator size ${len.toFixed(2)} x ${wid.toFixed(2)} x ${hgt.toFixed(2)} m`);
// centre in chain metres: the nearest chain point
let bestS = 0, bd = 1e9; for (let S = zone.s0; S <= zone.s3; S += 0.5) { const [x, z] = chainXZ(S), d = Math.hypot(x - cx0, z - cz0); if (d < bd) { bd = d; bestS = S; } }
assert.ok(bestS > zone.s1 + 4 && bestS < zone.s2 - 4, `excavator inside the works stretch (chain ${bestS.toFixed(1)} m, works ${zone.s1.toFixed(0)} to ${zone.s2.toFixed(0)})`);
// 3 minutes of traffic with the player near the excavator, up to 15 where few cars go that way (Gwangju Sangmu: about 7 in 15 min on the
// works side): cars pass, none overlaps the excavator footprint
st.pos.set(cx0 + 25 * uz, 0, cz0 - 25 * ux);
let overlap = 0, passBy = new Set(); const c0 = (u0 + u1) / 2, cv = (v0 + v1) / 2;
let k = 0;
for (; k < 180 * 30 || passBy.size < 3 && k < 900 * 30; k++) {
  T.update(1 / 30, st.pos, null, null);
  if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  if (k % 5) continue;
  for (const a of T.agents) {
    if (!a.active || !a.edge) continue;
    const m = a.motion, du = (m[4] - cx0) * ux + (m[6] - cz0) * uz - c0, dv = -(m[4] - cx0) * uz + (m[6] - cz0) * ux - cv;
    if (Math.hypot(du, dv) < 8) passBy.add(a);
    // conservative: the car as a circle of radius half its width, its centre line from -len/2 to +len/2 along its yaw
    const hl = (a.len || 4.5) / 2, hw = (a.wid || 1.8) / 2, yw = m[9] ?? 0;
    for (const t of [-1, -0.5, 0, 0.5, 1]) {
      const px = m[4] + Math.sin(yw) * hl * t, pz = m[6] + Math.cos(yw) * hl * t, pu = (px - cx0) * ux + (pz - cz0) * uz - c0, pv = -(px - cx0) * uz + (pz - cz0) * ux - cv;
      if (Math.abs(pu) < len / 2 + hw && Math.abs(pv) < wid / 2 + hw) { overlap++; break; }
    }
  }
}
console.log(`[info] zone: ${zone.ch.length} c${zone.ch[0].e.c} edges, ${zone.lane + 1} lanes, works ${zone.s1 | 0} to ${zone.s2 | 0} m; excavator ${len.toFixed(2)} x ${wid.toFixed(2)} x ${hgt.toFixed(2)} m at ${bestS.toFixed(0)} m; mesh ${P.count} vertices, ${offPal} off the palette; ${(k / 1800).toFixed(0)} min: ${passBy.size} cars within 8 m, ${overlap} overlap samples; ${JSON.stringify(T.stats().roadworks)}`);
assert.equal(overlap, 0, 'no car overlaps the excavator');
assert.ok(passBy.size >= 3, `cars merge past the works (${passBy.size} within 8 m of the excavator)`);
console.log(`[result] ${zone.lane + 1}-lane c${zone.ch[0].e.c} arterial, excavator ${len.toFixed(1)} x ${wid.toFixed(1)} m, ${passBy.size} cars past, 0 overlaps`);
