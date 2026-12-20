// V48 regional school buses parked at school yards outside school hours, and hagwon shuttle vans at regional hagwon streets in the evening
//   (src/traffic/index.js refreshParked; generic yellow, no names; estimated).
//   1. data: public/data/hagwon-hubs.bin ('HAGW', scripts/bake-hagwon-hubs.mjs from category 3 education signs): 300+ hubs, none in Seoul chunks
//   2. hagwon vans in Iksan (a hub with 17 education signs, real regional roads from public/korea, roadside spots from parking-kr):
//      weekday 19:00 some parked slots of traffic-schoolvan (yellow palette) stand at baked parking-kr spots within 150 m of a hub;
//      weekday 13:00 and Sunday 19:00 none
//   3. school buses on a school yard plate (one 60 x 34 m dirt plate in a 'school-yards' mesh as public/props/school-yards.js draws them):
//      weekday 11:00 two traffic-blueBus parked slots on the plate top, in the 3 m strip along a long edge, heading along the long side,
//      school livery (packed instance colour, yellow body); weekday 08:10 (school run) none; Saturday 11:00 two again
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
// 1. data
const hb = fs.readFileSync(path.join(ROOT, 'public/data/hagwon-hubs.bin')), HUBS = [];
assert.equal(hb.readUInt32LE(0), 0x57474148, 'HAGW');
for (let i = 0, n = hb.readUInt32LE(4); i < n; i++) { const o = 8 + i * 9; HUBS.push([hb.readInt32LE(o), hb.readInt32LE(o + 4), hb[o + 8]]); }
assert.ok(HUBS.length >= 300 && HUBS.every(h => h[2] >= 5), `hubs ${HUBS.length}`);
assert.ok(HUBS.every(([x, z]) => !manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)]), 'no hub in Seoul');
// 2. Iksan
const LAT = 36.18666, LON = 127.10305, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), loaded = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, hour: 13, weekday: 3 };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
// baked roadside spots near the player (parking-kr)
const spots = []; for (let TX = Math.floor((X - 200) / 6000); TX <= Math.floor((X + 200) / 6000); TX++) for (let TZ = Math.floor((Z - 200) / 6000); TZ <= Math.floor((Z + 200) / 6000); TZ++) {
  const f = path.join(ROOT, `public/data/parking-kr/p_${TX}_${TZ}.bin`); if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f);
  for (let i = 0, m = t.readUInt32LE(4); i < m; i++) { const o = 8 + i * 6; spots.push([TX * 6000 + t.readUInt16LE(o) * .15, TZ * 6000 + t.readUInt16LE(o + 2) * .15]); }
}
const settle = async (h, wd) => { globalThis.__game.hour = h; globalThis.__game.weekday = wd; for (let k = 0; k < 60; k++) { T.update(0.1, st.pos, null, null); if (k % 10 === 0) await new Promise(r => setTimeout(r, 5)); } return T.parked; };
const vans = P => P.filter(p => p.model === 'traffic-schoolvan');
const day = vans(await settle(13, 3)), eve = vans(await settle(19, 3)), sun = vans(await settle(19, 0));
console.log(`[info] Iksan hagwon street: parked hagwon vans weekday 13:00 ${day.length}, weekday 19:00 ${eve.length}, Sunday 19:00 ${sun.length}`);
assert.ok(eve.length >= 2, 'hagwon vans parked in the evening');
assert.ok(eve.every(p => spots.some(([x, z]) => Math.hypot(x - p.motion[4], z - p.motion[6]) < 0.05)), 'at baked roadside spots');
assert.ok(eve.every(p => HUBS.some(([x, z]) => Math.hypot(x - p.motion[4], z - p.motion[6]) < 150)), 'within 150 m of a hagwon hub');
assert.equal(day.length, 0, 'none by day'); assert.equal(sun.length, 0, 'none on Sunday');
{ const im = scene.getObjectByName('traffic-schoolvan'), c = new THREE.Color(); im.getColorAt(im.pk0, c); assert.ok(c.r > 0.8 && c.g > 0.4 && c.b < 0.1, `yellow van ${c.getHexString()}`); }
// 3. school yard plate (unit box scaled, as public/props/school-yards.js: dirt colour, top at 1.5 m)
const yard = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1); yard.name = 'school-yards';
const yx = X + 40, yz = Z + 10, ang = 0.4, ux = Math.cos(ang), uz = -Math.sin(ang);
yard.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(yx, 1.25, yz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), new THREE.Vector3(60, 0.5, 34)));
yard.setColorAt(0, new THREE.Color(0.35, 0.2, 0.1)); scene.add(yard);
const buses = async (h, wd) => { await settle(h, wd); await new Promise(r => setTimeout(r, 2100)); const P = await settle(h + 0.01, wd); return P.filter(p => p.model === 'traffic-blueBus'); };
const cls = await buses(11, 3), run = await buses(8.1, 3), sat = await buses(11, 6);
console.log(`[info] school yard: parked school buses weekday 11:00 ${cls.length}, weekday 08:06 ${run.length}, Saturday 11:00 ${sat.length}`);
assert.equal(cls.length, 2, 'two school buses on the yard'); assert.equal(run.length, 0, 'none during the school run'); assert.equal(sat.length, 2, 'two on Saturday');
for (const p of cls) {
  const dx = p.motion[4] - yx, dz = p.motion[6] - yz, a = dx * ux + dz * uz, b = dz * ux - dx * uz;
  assert.ok(Math.abs(p.motion[5] - 1.5) < 0.01, `on the plate top (${p.motion[5]})`);
  assert.ok(Math.abs(a) + 6.2 <= 30 && Math.abs(Math.abs(b) - 15.5) < 0.01, `in the edge strip (${a.toFixed(2)}, ${b.toFixed(2)})`);
  assert.ok(Math.abs(Math.sin(p.motion[9] - Math.atan2(ux, uz))) < 0.01, 'heading along the long side');
}
// packLiv stores linear 0..255 body channels (THREE.Color.setHex converts sRGB)
{ const im = scene.getObjectByName('traffic-blueBus'), c = new THREE.Color(), Y = new THREE.Color().setHex(0xf5c400), q = v => Math.min(255, Math.max(0, Math.round(v * 255))); let sch = 0;
  for (let i = im.pk0; i < im.pk0 + 10; i++) { const M = new THREE.Matrix4(); im.getMatrixAt(i, M); if (new THREE.Vector3().setFromMatrixPosition(M).y < -9000) continue; im.getColorAt(i, c); const x = [c.r - 2, c.g - 2, c.b - 2]; if (c.r > 1.5 && Math.floor(x[0]) === q(Y.r) && Math.floor(x[1]) === q(Y.g) && Math.floor(x[2] % 256) === q(Y.b)) sch++; }
  assert.equal(sch, 2, 'school livery packed (yellow body)'); }
console.log(`[PASS] school buses and hagwon vans: ${HUBS.length} hagwon hubs; Iksan evening ${eve.length} yellow vans at roadside spots near hubs, none by day or on Sunday; 2 school buses on a yard outside school-run hours in school livery`);
process.exit(0);
