// public/data/rail-tunnels.bin (scripts/build-rail-tunnels.mjs): railway tunnels outside Seoul against their two sources,
// the drawn tracks of public/korea/rw_*.json and the outlines of the digital topographic map.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVED, MOUTH, SURVEYED, decodeBores, encodeBores } from '../public/structs/rail-bores/codec.js';
import { looseEnds, nodeKey, readTracks } from '../scripts/lib/rail-tunnels/tracks.mjs';
import { groupMouths, leadIn } from '../scripts/lib/rail-tunnels/mouths.mjs';
import { judge, pairMouths } from '../scripts/lib/rail-tunnels/pairs.mjs';
import { mouthsOf, readRailTunnels } from '../scripts/lib/rail-tunnels/survey.mjs';
import { curveLine, matchTracks, measure } from '../scripts/lib/rail-tunnels/lines.mjs';
import { overlaid, surfaceIndex } from '../scripts/lib/rail-tunnels/yards.mjs';
import { project } from '../scripts/lib/bore-axis.mjs';

const root = new URL('../', import.meta.url), file = p => new URL(p, root).pathname, { hypot } = Math;
const O = JSON.parse(readFileSync(file('public/chunks/manifest.json'))).origin;
const bytes = readFileSync(file('public/data/rail-tunnels.bin')), list = decodeBores(bytes);
assert.ok(bytes.length < 90000, 'one small table for the country');
assert.deepEqual(Buffer.from(encodeBores(list)), bytes, 'reads back byte for byte');
assert.throws(() => decodeBores(bytes.subarray(0, 400)), /Truncated/);
assert.throws(() => decodeBores(new Uint8Array(40)), /Not a rail tunnel table/);

const of = k => list.filter(t => t.kind === k), km = L => L.reduce((s, t) => s + measure(t.tracks[0]).length, 0) / 1000;
assert.ok(of(SURVEYED).length > 330 && of(CURVED).length > 280 && of(MOUTH).length > 250);
assert.ok(km(of(SURVEYED)) > 340, 'the surveyed ones carry most of the length');

// Every track starts and ends exactly where a drawn track stops, or no train could go through.
const tracks = readTracks(file('public/korea')), ends = looseEnds(tracks), loose = new Set(ends.map(e => nodeKey(e.x, e.z)));
for (const t of list) t.tracks.forEach((T, i) => {
  const [a, b] = t.leads[i];
  assert.ok(loose.has(nodeKey(...T[a])), `tunnel ${t.id} meets a track`);
  if (t.kind !== MOUTH) assert.ok(loose.has(nodeKey(...T[T.length - 1 - b])), `tunnel ${t.id} meets a track behind the hill`);
  for (let k = 1; k < T.length; k++) assert.ok(hypot(T[k][0] - T[k - 1][0], T[k][1] - T[k - 1][1]) > .04, 'no point twice');
  assert.ok(t.w >= 5.4 && t.w < 22);
  if (t.kind === CURVED) assert.ok(measure(T).length < 1150, 'a guess is short');
});

// The surveyed lines stay inside the outlines of the map.
const outlines = readRailTunnels(file('data/ngii/tunnels-n3a-a0110020.geojson.gz'), O).filter(s => s.shape);
let checked = 0, worst = 0;
for (const t of of(SURVEYED)) {
  const T = t.tracks[0], m = T[T.length >> 1], s = outlines.find(s => (q => q.d < 12 && q.s > 0 && q.s < s.shape.length)(project(s.shape.axis, ...m)));
  if (!s || s.shape.length < 300) continue;
  checked++;
  for (const p of T) { const q = project(s.shape.axis, ...p); if (q.s > 60 && q.s < s.shape.length - 60) worst = Math.max(worst, q.d - s.shape.width / 2); }
}
assert.ok(checked > 150 && worst < 9, `${checked} long tunnels, at most ${worst.toFixed(1)} m outside the outline`);

// How good is the guess where there is no survey? Pair the surveyed mouths without looking at the survey.
const mouths = groupMouths(ends), mate = new Map();
for (const p of pairMouths(mouths)) { mate.set(p.a, p); mate.set(p.b, p); }
let right = 0, wrong = 0;
for (const s of outlines) {
  const [a, b] = mouthsOf(s.shape, mouths), p = a && b && a !== b && mate.get(a);
  if (!p || p.gap > 1000) continue;
  const q = p.a === a ? p.b : p.a;
  hypot(q.x - b.x, q.z - b.z) < 150 ? right++ : wrong++;
}
assert.ok(right > 180 && right / (right + wrong) > .96, `${right} right, ${wrong} wrong`);

// Small cases
const end = (x, z, ux, back) => ({ x, z, ux, uz: 0, back });
const west = [end(0, 0, 1, [[0, 0], [-170, 0]]), end(40, 5, 1, [[40, 5], [-130, 5]])], east = [end(400, 0, -1, [[400, 0], [570, 0]]), end(400, 5, -1, [[400, 5], [570, 5]])];
const two = groupMouths([...west, ...east]);
assert.equal(two.length, 2, 'two tracks, one mouth on either side');
const [w, e] = two[0].x < 100 ? two : [two[1], two[0]];
assert.equal(w.x, 0, 'the mouth stands at the outer end');
assert.deepEqual(w.ends.map(q => q.lead.length), [0, 2], 'the deeper track has a lead');
assert.deepEqual(matchTracks(w, e).map(([p, q]) => p.z === q.z), [true, true], 'tracks do not cross');
assert.equal(leadIn([[0, 0], [10, 0]], 50), null);
assert.ok(judge(w, e) && !judge(w, w));
assert.equal(judge(w, { ...e, x: 30, ends: e.ends }), null, 'too short for a guess');
assert.ok(judge(w, { ...e, x: 30, ends: e.ends }, true), 'but not for the map');
const line = curveLine({ x: 0, z: 0, ux: 1, uz: 0 }, { x: 300, z: 40, ux: -1, uz: 0 });
assert.deepEqual([line[0], line.at(-1)], [[0, 0], [300, 40]]);
assert.ok(measure(line).sharpest < .1);
const onGround = surfaceIndex([[[0, 5], [400, 5]]]);
assert.equal(overlaid([[0, 0], [400, 0]], onGround), 1);
assert.equal(overlaid([[0, 60], [400, 60]], onGround), 0);
console.log(`rail-tunnels ok: ${of(SURVEYED).length} surveyed (${km(of(SURVEYED)).toFixed(0)} km), ${of(CURVED).length} curved, ${of(MOUTH).length} lone mouths, blind pairing ${right}/${right + wrong}, widest ${worst.toFixed(1)} m`);
