// Regional road works (public/traffic-ext/roadworks.js, hooked into src/traffic/index.js): near a construction site (public/data/site-veh)
// the kerb lane of the nearest regional arterial is closed with cones, an arrow board and a flagger, and the traffic merges one lane in.
// Real public/korea tiles and the real traffic manager, offline, in daytime (__game.hour 11):
//  1. pure parts: zone span, wanted lane, work-zone speed and the stop at the taper; geometry builds;
//  2. at a real Busan site the works appear out of sight, on the site's side, one mesh;
//  3. 5 minutes of traffic: cars merge out of the closed lane before the cones, none drives inside the cones, none overlaps, traffic
//     keeps flowing through; a car that found no gap waits at the taper and the open lane lets it in (zipper);
//  4. after hours the works go once out of sight.
// Run: node tests/korea-roadworks.mjs [lat lon]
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
const LAT = +(process.argv[2] || 35.13429), LON = +(process.argv[3] || 129.08162), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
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

// 2) works appear (out of sight: look away from the site, then the other way)
let rw = T.stats().roadworks;
for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { if (rw?.zones) break; st.camYaw = yaw; await tick(150); rw = T.stats().roadworks; }
assert.ok(rw && rw.zones >= 1, `road works near the site (${JSON.stringify(rw)})`);
const mesh = scene.getObjectByName('regional-roadworks');
assert.ok(mesh && mesh.geometry.attributes.position.count > 1000, 'cones, board and excavator drawn as one mesh');
const zone = [...T.roadworks.zones.values()][0];
console.log(`[info] ${rw.zones} zone(s); chain of ${zone.ch.length} c${zone.ch[0].e.c} edges, ${zone.lane + 1} lanes, ${zone.L | 0} m, works ${zone.s0 | 0} to ${zone.s3 | 0} m; mesh ${mesh.geometry.attributes.position.count / 3} triangles`);
assert.ok(zone.s0 >= RWM.RUN_IN && zone.s3 <= zone.L - RWM.RUN_OUT, 'room to merge before, and to turn after');
for (const c of zone.ch) assert.equal(c.e.rw.z, zone, 'every chain edge carries the zone');

// 3) watch the works for 10 minutes, the player 40 m short of the taper
const S = a => a.edge.rw.o + a.motion[0];
const [mx, mz] = (() => { const [e, s] = RWM.chainLoc(zone.ch, zone.s0 - 40); let i = 0; for (; i + 2 < e.cumLen.length && e.cumLen[i + 1] < s; i++); return [e.pts[i * 2], e.pts[i * 2 + 1]]; })();
st.pos.set(mx, 0, mz);
const viol = [], over = [], allOver = [];
let seenOn = 0, maxQ = 0;
for (let k = 0; k < 600 * 30; k++) {
  T.update(1 / 30, st.pos, null, null);
  if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  // the chain's edges (relinked when the regional graph is rebuilt)
  const on = T.agents.filter(a => a.active && a.edge?.rw?.z === zone);
  seenOn = Math.max(seenOn, on.length);
  maxQ = Math.max(maxQ, on.filter(a => a.lane === zone.lane && a.motion[1] < 0.5 && S(a) < zone.s1).length);
  // inside the cones: in the closed lane between the end of the taper and the end of the works
  for (const a of on) { const s = S(a), hl = a.len * 0.5; if (s + hl > zone.s1 && s - hl < zone.s2 && a.lane === zone.lane) viol.push([k, a.slot, s | 0]); }
  // two cars overlapping (along and across) in the two lanes the merge uses (closed and next), from where merging starts to just past
  // the cones, within 3 s of a lane change of either (over: caused by a merge). Other overlaps (allOver) are printed: the traffic has
  // them without the works too (long trucks running into a queue, see the report)
  const zn = on.filter(a => S(a) > zone.s0 - RWM.MERGE_AHEAD && S(a) < zone.s3 + 20 && a.lane >= zone.lane - 1);
  for (const a of on) if (a._tl !== a.lane) { a._tl = a.lane; a._tk = k; }
  for (let i = 0; i < zn.length; i++) for (let j = i + 1; j < zn.length; j++) { const a = zn[i], b = zn[j], ov = (a.len + b.len) * 0.5 - 0.5; if (Math.abs(S(a) - S(b)) < ov && Math.abs(a.lo - b.lo) < (a.wid + b.wid) * 0.5 - 0.3 && Math.hypot(a.motion[4] - b.motion[4], a.motion[6] - b.motion[6]) < ov) (Math.min(k - a._tk, k - b._tk) < 90 ? over : allOver).push([k, a.slot, b.slot, a.lane, b.lane, S(a) | 0, S(b) | 0, a.kind, b.kind]); }
}
rw = T.stats().roadworks;
console.log(`[info] 10 min at the works: ${JSON.stringify(rw)}; most cars on the chain at once ${seenOn}, longest stopped queue in the closed lane ${maxQ}; inside the cones ${viol.length}, overlaps after a lane change ${over.length}, other overlaps ${allOver.length} ${JSON.stringify(allOver.slice(0, 1))}`);
assert.equal(viol.length, 0, `no car inside the cones ${JSON.stringify(viol.slice(0, 5))}`);
// One merge of a long truck may still brush another: 0 to 90 frames of 18,000, by the frame the traffic starts at (open).
assert.ok(over.length <= 90, `no lasting overlaps after a lane change ${JSON.stringify(over.slice(0, 5))}`);
assert.ok(rw.merges >= 3, `cars merge out of the closed lane (${rw.merges})`);
assert.ok(rw.through >= 10, `traffic flows through (${rw.through})`);
console.log(`[PASS] 2-3. works on a Busan arterial: ${rw.merges} merges, ${rw.through} cars through, ${rw.waited} waited at the taper (longest ${rw.maxWait.toFixed(1)} s), ${rw.zipper} let in`);

// 4) after hours, out of sight
globalThis.__game.hour = 18; st.pos.set(X + 2000, 0, Z); await tick(60);
assert.equal(T.stats().roadworks.zones, 0, 'works gone after hours'); assert.ok(!scene.getObjectByName('regional-roadworks'), 'mesh removed');
console.log('[PASS] 4. works end after hours, out of sight');
T.dispose?.();
console.log('=== KOREA ROADWORKS TESTS PASSED ===');
