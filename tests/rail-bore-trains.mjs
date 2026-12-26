// A train through a hill: props-ext/railways.js with its real tiles and tunnel table on made-up ground, Goegok tunnel, Daejeon.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { decodeBores } from '../public/structs/rail-bores/codec.js';
import { besideTrack } from '../public/structs/trackside/lines.js';

const pub = new URL('../public/', import.meta.url), { hypot, max, min, abs } = Math;
globalThis.window = globalThis; globalThis.document = { baseURI: pub.href };
globalThis.fetch = async url => {
  const f = new URL(String(url)); if (f.protocol !== 'file:' || !fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
let running = true;
globalThis.requestAnimationFrame = f => running ? setTimeout(() => f(performance.now()), 0) : 0; globalThis.cancelAnimationFrame = clearTimeout;
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // no clock: trains at estimated intervals, not the timetable of this line

const t = decodeBores(fs.readFileSync(new URL('data/rail-tunnels.bin', pub))).find(t => t.nm === '괴곡터널'), T = t.tracks[0], [a, b] = [T[0], T.at(-1)];
const L = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
// a ridge square to the tunnel, its foot 50 m before each mouth
const ridge = (x, z) => { const s = (x - a[0]) * ux + (z - a[1]) * uz; return 60 + max(0, min(70, min(s + 50, L + 50 - s) * .3)); };
const settle = async (rw, x, z) => { for (let k = 0, same = 0, last = ''; k < 900 && same < 40; k++) { rw.update(x, z); await new Promise(r => setTimeout(r, 8)); const s = (rw.trains?.runs || []).map(r => r.L.toFixed(1)).join() + rw.busy; same = s === last && rw.trains?.runs.length ? same + 1 : 0; last = s; } };
const { createRailways } = await import('../public/props-ext/railways.js');
const through = r => { const at = p => r.pts.some(q => hypot(q[0] - p[0], q[1] - p[1]) < 1); return at(a) && at(b); };

const scene = new THREE.Scene(), opened = []; globalThis.__game.tunnels = { setRailBores: l => opened.push(l) };
const rw = createRailways({ THREE }, scene, ridge); await settle(rw, a[0], a[1]);
const r = rw.trains.runs.find(through); assert.ok(r, 'one run from side to side');
assert.ok(r.L > L + 1000);
for (let i = 1; i < r.pts.length; i++) { const l = r.D[i] - r.D[i - 1], p = r.pts[i]; if (hypot(p[0] - a[0], p[1] - a[1]) < 600) assert.ok(abs(r.pts[i][2] - r.pts[i - 1][2]) < .06 * l + .3, `a step of ${(r.pts[i][2] - r.pts[i - 1][2]).toFixed(2)} m`); }
const mid = r.pts.reduce((m, p) => { const d = hypot(p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2); return d < m[0] ? [d, p] : m; }, [1e9])[1];
assert.ok(ridge(mid[0], mid[1]) - mid[2] > 20, 'under the hill, not over it');
const o = opened.at(-1).find(o => o.id === t.id); assert.ok(o && o.cuts.length === 4, 'a cutting and an opening on both sides');

// Cars keep to the line while they go through, and are drawn on both sides of the mouth.
running = false; await new Promise(f => setTimeout(f, 30)); rw.trains.reset();
const line = Float32Array.from(r.pts.slice(1).flatMap((p, i) => [r.pts[i][0], r.pts[i][1], p[0], p[1]])), M = new THREE.Matrix4(); let inside = 0, both = 0;
for (let k = 0; k < 6000 && both < 5; k++) {
  rw.trains.tick(.1); let i = 0, e = 0;
  for (let c = 0; c < rw.trains.mesh.count; c++) { rw.trains.mesh.getMatrixAt(c, M); const x = M.elements[12], z = M.elements[14], s = (x - a[0]) * ux + (z - a[1]) * uz; if (!besideTrack(line, x, z, 1)) continue; if (s > 5 && s < L - 5) i++; else if (s > -120 && s < 0) e++; }
  if (i) inside++; if (i && e) both++;
}
assert.ok(inside && both, 'a train halfway into the hill');
rw.dispose(); assert.deepEqual(opened.at(-1), [], 'the openings close with the layer');

// The same place without a hill: nothing is dug, the track ends as before.
running = true; const flat = createRailways({ THREE }, new THREE.Scene(), () => 60); await settle(flat, a[0], a[1]);
assert.ok(!flat.trains.runs.some(through)); assert.equal(flat.bores.length, 0); flat.dispose(); running = false;
console.log(`rail-bore-trains ok: run of ${r.L.toFixed(0)} m through ${L.toFixed(0)} m of hill`);
process.exit(0);
