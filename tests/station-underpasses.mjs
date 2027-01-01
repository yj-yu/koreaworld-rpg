#!/usr/bin/env node
// Road underpasses under rail station houses (scripts/lib/station-underpasses.mjs, applied by scripts/add-station-underpasses.mjs):
// Changdong, where Nohae-ro used to stop 58.6 m short on both sides of the station house on piloti (audit shots-1212-s section 1).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { hasBakedRun } from '../scripts/lib/baked-run.mjs';
import { STATION_UNDERPASSES, HEADROOM, stationUnderpassItems } from '../scripts/lib/station-underpasses.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CH = path.join(ROOT, 'public/chunks');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };


// A later writer can append other structures after the station and island.
// Accept a complete run anywhere, append only when absent, and reject a damaged
// group even when the first vertex still matches.
{
  const group = stationUnderpassItems(() => 29);
  const other = {type:2,w:7,P:[[0,0],[1,1]],Y:[4,5]};
  const has = rows => hasBakedRun(rows, group,'station');
  assert.equal(has([other]),false);
  assert.equal(has([other,...group,other]),true);
  assert.throws(() => has(group.slice(1)),/partial/);
  assert.throws(() => has([group[0],other,...group.slice(1)]),/partial/);
  assert.throws(() => has([other,...group,...group,other]),/duplicate/);
  for (const edit of [r=>r.w++, r=>r.P[2][1]++, r=>r.Y[1]++, r=>r.P.pop()]) {
    const copy = structuredClone(group);
    edit(copy[1]);
    assert.throws(() => has(copy),/changed/);
  }
}

// 1) the baked file is up to date (the script would write nothing)
execFileSync(process.execPath, [path.join(ROOT, 'scripts/add-station-underpasses.mjs'), '--check'], { stdio: 'pipe' });
execFileSync(process.execPath, [path.join(ROOT, 'scripts/nodeul-footbridge.mjs'), '--check'], { stdio: 'pipe' });
const buf = ab(path.join(ROOT, 'public/data/road-structures.bin')), dv = new DataView(buf), items = [];
for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
  const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true), P = [], Y = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]); Y.push(dv.getInt16(o + 8, true) / 10); }
  items.push({ t, w, P, Y });
}
const U = STATION_UNDERPASSES.find(u => u.id === 'changdong'), near = (p, q, r = .2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
const cov = items.find(i => i.t == 4 && near(i.P[0], U.a) && near(i.P.at(-1), U.b));
assert.ok(cov, 'covered section between the two road ends');
const ramps = items.filter(i => i.t == 3 && (near(i.P[0], U.a) || near(i.P[0], U.b)));
assert.equal(ramps.length, 2, 'one ramp at each end');
const yr = cov.Y[0];
for (const r of ramps) {
  assert.ok(Math.abs(r.Y[0] - yr) < .05 && r.Y.at(-1) > yr + 6, 'ramp climbs from the portal to grade');
  for (let i = 1; i < r.P.length; i++) {
    const g = (r.Y[i] - r.Y[i - 1]) / Math.hypot(r.P[i][0] - r.P[i - 1][0], r.P[i][1] - r.P[i - 1][1]);
    assert.ok(g >= -.001 && g < .12, `ramp grade ${(g * 100).toFixed(1)} %`);
  }
}

// 2) tracks cross over the box: every rail point within the covered section's width sits above its roof
const tile = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/rail/s_1_-3.json'), 'utf8'));
const L = Math.hypot(U.b[0] - U.a[0], U.b[1] - U.a[1]), ux = (U.b[0] - U.a[0]) / L, uz = (U.b[1] - U.a[1]) / L;
let tracks = 0;
for (const arr of Object.values(tile.t)) for (const [, a] of arr) {
  let x = 0, z = 0, s = 0;
  for (let i = 0; i + 2 < a.length; i += 3) {
    x += a[i]; z += a[i + 1]; s += a[i + 2];
    const X = x / 10 - U.a[0], Z = z / 10 - U.a[1], al = X * ux + Z * uz, ac = -X * uz + Z * ux;
    if (al > 0 && al < L && Math.abs(ac) < U.w / 2) { tracks++; assert.ok((s >> 2) / 10 > yr + HEADROOM + .3, `track at ${al.toFixed(0)} m over the box roof`); }
  }
}
assert.ok(tracks >= 3, `tracks crossing the covered section ${tracks}`);

// 3) runtime: the height hook follows the ramps, and inside the covered section the floor is the road under the tracks
const { createTunnels } = await import(pathToFileURL(path.join(ROOT, 'public/structs/tunnels.js')).href);
globalThis.fetch = async u => ({ ok: /road-structures/.test(u), arrayBuffer: async () => buf, json: async () => [] });
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; }, copy(o) { return this.set(o.x, o.y, o.z); } });
const st = { mode: 'drive', car: { pos: v3(), yaw: 0, speed: 15 } }, Pp = v3();
let hook = null;
const tun = createTunnels({ assetUrl: u => u, st, streamer: { preempt() {}, holes: new Float32Array(128), setHeightHook: f => { hook = f; } }, surfaceAt: () => 50, toast() {} });
await new Promise(r => setTimeout(r, 30));
for (const r of ramps) { const i = r.P.length >> 1; assert.ok(Math.abs(hook(r.P[i][0], r.P[i][1], 1e3) - r.Y[i]) < .3, 'ramp floor height'); }
const A = tun.portals.find(p => near([p.x, p.z], U.a, .5));
assert.ok(A, 'portal at the west end');
st.car.pos.set(A.x + A.ux * 2, yr, A.z + A.uz * 2); tun.update(.016, Pp);
assert.ok(tun.inside, 'inside the covered section after the portal');
const mx = (U.a[0] + U.b[0]) / 2, mz = (U.a[1] + U.b[1]) / 2;
st.car.pos.set(mx, yr, mz); tun.update(.016, Pp);
assert.ok(Math.abs(hook(mx, mz, yr + 10) - yr) < .3, 'floor under the station house is the underpass road');

// 4) worker: chunk 12,-19 builds, the ground road over the ramps is cut and the ramp asphalt is drawn
let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: OV, hanBridges: [], roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: buf, sm: pathToFileURL(path.join(ROOT, 'public/structs/road-structs.js')).href } });
for (let i = 0; i < 50 && lastMsg?.type !== 'ready'; i++) await new Promise(r => setTimeout(r, 20));
assert.equal(lastMsg?.type, 'ready');
const tx = Math.floor(U.a[0] / 500), tz = Math.floor(U.a[1] / 500), tf = path.join(CH, `height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`);
self.onmessage({ data: { type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(path.join(CH, `c_${tx}_${tz}.bin`)), demBuf: fs.existsSync(tf) ? ab(tf) : null } });
assert.equal(lastMsg.type, 'built', lastMsg.message);
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)) : 0; return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
for (const r of ramps) {
  const m = r.P[r.P.length >> 1];
  assert.ok(!lastMsg.roadSegs.filter(s => s.c <= 4 && !s.ys && s.pts.length > 1).some(s => s.pts.some((p, i) => i && segD(m[0], m[1], s.pts[i - 1], p) < 1)), 'ground road removed over the ramp');
}

// 5) traffic: a tunnel road joins the two road ends
const TR = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/tunnel-roads.json'), 'utf8'));
const tr = TR.find(r => { const p = []; for (let i = 2; i + 1 < r.length; i += 2) p.push([r[i], r[i + 1]]); return p.some(q => near(q, U.a, 25)) && p.some(q => near(q, U.b, 25)); });
assert.ok(tr, 'traffic road through the underpass');
console.log(`[PASS] station-underpasses: Changdong road at ${yr} m under ${tracks} track points, ramps ${ramps.map(r => r.P.length).join('/')} pts, traffic road joined`);
process.exit(0);
