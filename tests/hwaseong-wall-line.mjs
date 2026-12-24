// Suwon Hwaseong's wall as one line (scripts/gen-hwaseong-walls.mjs): neighbouring sections meet, no section floats over the
// ground it was surveyed on, the walk behind the parapet can be walked on, and the parapet itself stops a walker.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LINE, VP, VI } from '../scripts/gen-hwaseong-walls.mjs';

const J = p => JSON.parse(readFileSync(p, 'utf8'));
const { origin: O } = J('public/chunks/manifest.json'), { meta } = J('public/data/landmarks-meta.json'), { heroLandmarks, landmarkDemY } = J('public/data/world-static.json');
const S = Object.entries(J(LINE).sections).map(([n, s]) => {
  const id = 'kr-hwaseong-wall-' + n, h = heroLandmarks.find(e => e.id === id), m = meta.find(e => e.id === id);
  assert.ok(h && m, id); assert.equal(landmarkDemY[id], s.dem, id + ' ground');
  return { n: +n, id, m, st: s.st, X: (h.lon - O.lon) * O.kx, Z: (O.lat - h.lat) * O.kz, dem: s.dem };
});
assert.equal(S.length, 29);
const inside = (pts, x, z) => { let c = 0; pts.forEach(([a, b], i) => { const [r, t] = pts[(i + 1) % pts.length]; if (b > z !== t > z && x < (r - a) * (z - b) / (t - b) + a) c ^= 1; }); return !!c; };
const ends = S.flatMap(s => [0, s.st.length - 1].map(i => { const q = s.st[i]; return { n: s.n, x: s.X + q[0], z: s.Z + q[1], y: s.dem + q[4] }; }));
let joined = 0;
for (const e of ends) { const o = ends.filter(f => f.n !== e.n).map(f => [Math.hypot(f.x - e.x, f.z - e.z), Math.abs(f.y - e.y)]).sort((a, b) => a[0] - b[0])[0]; if (o[0] < 1) { joined++; assert.ok(o[1] < .3, `section ${e.n}: a step of ${o[1].toFixed(2)} m at a joint`); } }
// the lowest vertex reaches under the lowest ground at the outer face
for (const s of S) {
  const b = readFileSync('public/' + s.m.glb), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), low = Math.min(...g.nodes.filter(q => q.mesh != null).flatMap(q => g.meshes[q.mesh].primitives.map(p => (q.translation?.[1] ?? 0) + (q.scale?.[1] ?? 1) * g.accessors[p.attributes.POSITION].min[1])));
  const need = Math.min(...s.st.filter(q => !q[9]).map(q => q[5])); assert.ok(low < need, `${s.id}: foot at ${low.toFixed(2)}, ground at ${need}`);
}
let walk = 0, seen = 0, stop = 0;
for (const s of S) for (let i = 2; i < s.st.length - 2; i++) {
  const [x, z, mx, mz, y, , , , , gap] = s.st[i];
  if (gap) continue;
  const v = (VP + VI) / 2, px = x + mx * v, pz = z + mz * v; seen++;
  if ((s.m.plat || []).some(({ pts, slope: q }) => inside(pts, px, pz) && Math.abs(q[0] + q[1] * (pz + q[2]) + (q[3] || 0) * (px + (q[4] || 0)) - y) < .4)) walk++;
  const u = VP + .4; if (s.m.coll.some(({ pts }) => inside(pts, x + mx * u, z + mz * u))) stop++;
}
assert.ok(joined >= 20, joined + ' joined ends'); assert.ok(walk > seen * .97, `${walk} of ${seen} stations can be walked`); assert.ok(stop > seen * .97, `${stop} of ${seen} stations have a parapet`);
console.log(`[PASS] Hwaseong wall: ${joined} joined ends, ${walk}/${seen} stations walkable, ${stop}/${seen} behind a parapet, no floating foot`);
