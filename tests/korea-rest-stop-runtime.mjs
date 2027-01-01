// Rest area traffic in the running traffic manager (src/traffic/index.js + public/traffic-ext/rest-stops.js, estimated behaviour).
// The real Maesong scene (real public/korea tiles, harness of tests/korea-intercity-coaches.mjs) with a lot handed over in
// scene.userData.restLots as public/props/rest-areas.js does (here a regular made-up lot on the real Maesong site frame, every stall
// empty): at 12:00 the module loads lazily and its 13 actors are bound to parked slots of their kinds (cars 0 to 5, coach 11, trucks
// 6 and 7); within 5 min cars come in and go; every shown actor's slot stands at the actor's pose (position, heading), every hidden
// one is scaled to zero or put away below the world; each actor's parked entry (player car collisions) moves with it; leaving the area (500 m) unbinds them.
// Run: node tests/korea-rest-stop-runtime.mjs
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
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

// the Maesong rest area site (public/props/rest-areas.json, nearest to 37.2646, 126.8884)
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/rest-areas.json'), 'utf8'));
const SX = (126.8884 - O.lon) * O.kx, SZ = (O.lat - 37.2646) * O.kz;
const site = data.sites.slice().sort((a, b) => Math.hypot(a.o[0] + a.n[0] * a.d - SX, a.o[1] + a.n[1] * a.d - SZ) - Math.hypot(b.o[0] + b.n[0] * b.d - SX, b.o[1] + b.n[1] * b.d - SZ))[0];
const nA = site.hw + 12, lu0 = -50, lu1 = 50, rows = [nA + 20, nA + 25, nA + 37, nA + 42];
const lot = { id: site.id, ox: site.o[0], oz: site.o[1], ux: site.u[0], uz: site.u[1], nx: site.n[0], nz: site.n[1], hw: site.hw, nA, lu0, lu1, bus: [], car: [], ok: () => true };
for (let u = lu0 + 2; u + 2 <= lu1; u += 4) lot.bus.push(u);
rows.forEach((n, k) => { for (let u = lu0 + 1.25; u + 1.25 <= lu1; u += 2.5) lot.car.push([u, n, k]); });
const at = (u, n) => [lot.ox + lot.ux * u + lot.nx * n, lot.oz + lot.uz * u + lot.nz * n];
const [X, Z] = at(0, nA + 30);

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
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
globalThis.__game = { env: { tod: 'noon' }, hour: 12 };
// the player on the far side of the lot looking away from the road (+n)
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, camYaw: Math.atan2(lot.nx, lot.nz) - Math.PI, vy: 0, onGround: true };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const frame = (dt = 1 / 10) => T.update(dt, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
scene.userData.restLots = new Map([[lot.id, lot]]);
for (let k = 0; k < 60 && !T.restStops; k++) { frame(); await new Promise(r => setTimeout(r, 20)); }
assert.ok(T.restStops, 'rest-stops.js loaded lazily in regional mode');
for (let k = 0; k < 20; k++) { frame(); await new Promise(r => setTimeout(r, 5)); }
const L = T.restStops.lots.get(lot.id);
assert.ok(L, 'the lot within 220 m has actors');
const A = L.A, kinds = A.map(a => a.j);
assert.deepEqual(kinds, [0, 2, 1, 3, 5, 0, 2, 4, 11, 11, 6, 7, 6], 'cars, two coaches, trucks');
assert.equal(A.filter(a => a.im).length, A.length, 'every actor bound to a parked slot');
assert.equal(new Set(A.map(a => a.im.name + ':' + a.i)).size, A.length, 'slots not shared');
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
let checks = 0, shownSeen = 0, movedSeen = 0;
const check = () => {
  for (const a of A) {
    a.im.getMatrixAt(a.i, _m); _m.decompose(_p, _q, _s);
    if (!a.show) { assert.ok(_s.lengthSq() < 1e-9 || _p.y < -9000, 'hidden actor: slot scaled to zero or put away below the world'); assert.ok(a.pk.motion[4] > 1e8, 'hidden: no collision entry nearby'); continue; }
    shownSeen++; if (a.st === 'in' || a.st === 'out') movedSeen++;
    // the instance matrix is float32: 1 cm at 8 km from the origin
    assert.ok(Math.hypot(_p.x - a.x, _p.z - a.z) < 0.01 && _s.lengthSq() > 0.5, `${a.cls} slot at the actor`);
    const fz = new THREE.Vector3(0, 0, 1).applyQuaternion(_q);
    const dy = Math.abs(Math.atan2(fz.x, fz.z) - a.yaw) % (2 * Math.PI); assert.ok(Math.min(dy, 2 * Math.PI - dy) < 1e-3, `${a.cls} slot heading`);
    assert.ok(T.parked.includes(a.pk) && Math.hypot(a.pk.motion[4] - a.x, a.pk.motion[6] - a.z) < 1e-6, 'parked entry moves with it');
    checks++;
  }
};
check();
for (let k = 0; k < 3000; k++) { frame(); if (k % 25 === 0) { check(); await new Promise(r => setTimeout(r, 1)); } }
const S = T.stats().restStops;
console.log(`[info] Maesong 12:00 5 min: ${JSON.stringify(S)}, ${checks} slot checks (${movedSeen} while moving)`);
assert.ok(S.arrivals >= 2 && S.departures >= 1 && S.bound === A.length, `cars come in and go ${JSON.stringify(S)}`);
assert.ok(movedSeen > 20 && shownSeen > 100, 'actors shown parked and moving');
// away from the area: the actors no longer hold slots after the next parked refresh
st.pos.set(X + 600, 0, Z); T.onTeleport(st.pos);
for (let k = 0; k < 20; k++) { frame(); await new Promise(r => setTimeout(r, 5)); }
assert.equal(A.filter(a => a.im).length, 0, 'unbound 600 m away');
console.log(`[PASS] korea-rest-stop-runtime | Maesong 12:00 5 min: in ${S.arrivals} out ${S.departures} gone ${S.gone} placed ${S.placed} | ${checks} slot checks`);
process.exit(0);
