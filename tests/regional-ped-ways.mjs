// [BLDG-B] OSM ways closed to motor vehicles that the national road tiles carry as car roads become pedestrian ways (src/korea-stream.js
//   PED_WAYS, pedWay; gpu-a shots-1214-k: the Odongdo causeway in Yeosu, 34.7432,127.7600 to 34.74437,127.76247, drawn as a 4-lane road
//   with a centre line; OSM way 61958321 highway=service, motor_vehicle=no). Checks:
//  1. pedWay on synthetic roads: a road along a line is cut into its pedestrian part (class 6, PED_W) and the rest (class kept, its own
//     points kept); a crossing road, a road away from the lines, a short brush (under PED_MIN m) and a class 5 or 6 road stay as they are;
//  2. the real Yeosu tiles (korea streamer, offline road tiles): along the OSM line (every 5 m, 15 m in from its ends) the nearest
//     tile road is the pedestrian way, PED_W wide; no car road (class 4 or below) runs within 4 m of the line for 10 m or more; the
//     island loop and the mainland street keep a car road beside the causeway's ends
// Run: node tests/regional-ped-ways.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer, pedWay, PED_WAYS, PED_W, PED_MIN } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const ll = PED_WAYS.find(w => w[0] === 61958321).slice(2), L = [];
for (let i = 0; i < ll.length; i += 2) L.push(toXZ(ll[i], ll[i + 1]));
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const lineD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, segD(x, z, ...P[i - 1], ...P[i])); return d; };
const flatD = (x, z, p) => { let d = 1e9; for (let i = 0; i + 3 < p.length; i += 2) d = Math.min(d, segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3])); return d; };
const lenOf = p => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };

// 1. synthetic: along the first leg of the causeway line, 100 m past its start (outside) and 100 m before its end
const f = pedWay(O), [a, b] = [L[0], L[1]], ux = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), uz = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
const along = [a[0] - ux * 100, a[1] - uz * 100, a[0] + ux * 200 + 3 * uz, a[1] + uz * 200 - 3 * ux];
const cut = f({ c: 2, w: 14.4, flags: 0, pts: along, x: 1 });
assert.equal(cut.length, 2, `cut in two (${cut.length})`);
assert.deepEqual(cut.map(r => r.c), [2, 6], 'outside part a car road, the causeway part a pedestrian way');
assert.ok(cut[1].w === PED_W && cut[0].w === 14.4 && cut.every(r => r.flags === 0 && r.x === 1), 'widths, other fields kept');
assert.deepEqual([cut[0].pts[0], cut[0].pts[1], cut[1].pts.at(-2), cut[1].pts.at(-1)], [along[0], along[1], along[2], along[3]], 'the road\'s own end points kept');
assert.ok(Math.abs(lenOf(cut[0].pts) - 100) < 16 && Math.abs(lenOf(cut[1].pts) - 200) < 16, `pieces ${lenOf(cut[0].pts).toFixed(0)}, ${lenOf(cut[1].pts).toFixed(0)} m`);
// Neither end need lie in the survey box. Check a through road and
// one that bends back past the same side after following the line.
const far = [b[0] + ux * 700, b[1] + uz * 700];
for (const pts of [[along[0], along[1], ...far], [...along, along[0], along[1] + 5]]) {
  const pieces = f({ c: 2, w: 14.4, flags: 0, pts: Float32Array.from(pts) });
  assert.deepEqual(pieces.map(r => r.c), [2, 6, 2]);
  assert.ok(pieces[1].w === PED_W && lenOf(pieces[1].pts) > 180);
  assert.ok(pieces.every(r => r.pts instanceof Float32Array));
  assert.deepEqual(pieces[0].pts.slice(0, 2), Float32Array.from(pts.slice(0, 2)));
  assert.deepEqual(pieces.at(-1).pts.slice(-2), Float32Array.from(pts.slice(-2)));
}
const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cross = [mid[0] - uz * 60, mid[1] + ux * 60, mid[0] + uz * 60, mid[1] - ux * 60];
for (const [name, r] of [['crossing road', { c: 3, w: 8, pts: cross }], ['road away', { c: 2, w: 10, pts: [a[0] + 500, a[1], a[0] + 700, a[1]] }],
  ['class 5', { c: 5, w: 6, pts: along }], ['class 6', { c: 6, w: 6, pts: along }],
  ['short brush', { c: 3, w: 8, pts: [mid[0] - uz * 30, mid[1] + ux * 30, mid[0] + ux * (PED_MIN / 4) - uz * 5, mid[1] + uz * (PED_MIN / 4) + ux * 5, mid[0] - uz * 30 + ux * 20, mid[1] + ux * 30 + uz * 20] }]]) {
  const o = f(r); assert.ok(o.length === 1 && o[0] === r && r.c === o[0].c, `${name} unchanged`);
}
console.log('[PASS] 1. pedWay: cut along the line, crossing, far, short and pedestrian roads unchanged');

// 2. the real tiles
globalThis.fetch = async u => { const s = String(u).replace(/^\.?\//, ''), p = 'public/' + s; if (!fs.existsSync(p)) return { ok: false, status: 404 }; const B = fs.readFileSync(p); return { ok: true, status: 200, json: async () => JSON.parse(B), arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.byteLength) }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const keys = new Set(); for (const [x, z] of L) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) keys.add(Math.floor((x + dx * 30) / CHUNK_SIZE) + ',' + Math.floor((z + dz * 30) / CHUNK_SIZE));
const roads = [];
for (const k of keys) { const [tx, tz] = k.split(',').map(Number); roads.push(...decodeChunk((await kr.buildChunk(tx, tz)).raw).roads); }
let n = 0, total = 0;
for (let i = 1; i < L.length; i++) {
  const [ax, az] = L[i - 1], [bx, bz] = L[i], l = Math.hypot(bx - ax, bz - az);
  for (let s = 0; s <= l; s += 5) {
    const x = ax + (bx - ax) * s / l, z = az + (bz - az) * s / l, at = total + s;
    if (at < 15) continue;
    let best = null, bd = 1e9; for (const r of roads) { const d = flatD(x, z, r.pts); if (d < bd) { bd = d; best = r; } }
    assert.ok(best && bd < 6, `a road on the line at ${at.toFixed(0)} m (${bd.toFixed(1)} m)`);
    n++;
    if (at <= 15 || at >= L.reduce((q, p, j) => q + (j ? Math.hypot(p[0] - L[j - 1][0], p[1] - L[j - 1][1]) : 0), 0) - 15) continue;
    assert.ok(best.c === 6 && best.w === PED_W, `the pedestrian way at ${at.toFixed(0)} m (class ${best.c}, ${best.w} m)`);
  }
  total += l;
}
for (const r of roads) if (r.c <= 4) {
  let run = 0, mx = 0;
  for (let i = 2; i < r.pts.length; i += 2) { const sl = Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]), k = Math.max(1, Math.ceil(sl / 1)); for (let j = 1; j <= k; j++) { const x = r.pts[i - 2] + (r.pts[i] - r.pts[i - 2]) * j / k, z = r.pts[i - 1] + (r.pts[i + 1] - r.pts[i - 1]) * j / k; run = lineD(x, z, L) < 4 ? run + sl / k : 0; mx = Math.max(mx, run); } }
  assert.ok(mx < 10, `a car road (class ${r.c}) runs ${mx.toFixed(0)} m along the causeway`);
}
const ends = [L[0], L.at(-1)].map(([x, z]) => roads.some(r => r.c <= 4 && flatD(x, z, r.pts) < 20));
assert.ok(ends.every(Boolean), 'the streets at both ends stay car roads');
console.log(`[PASS] 2. Odongdo causeway ${total.toFixed(0)} m: ${n} points on the pedestrian way (${PED_W} m), no car road along it, car roads at both ends`);
console.log('=== REGIONAL PED WAYS TESTS PASSED ===');
