// public/data/rail-tunnels.bin (scripts/build-rail-tunnels.mjs): railway tunnels outside Seoul against their two sources,
// the drawn tracks of public/korea/rw_*.json, the outlines of the digital topographic map and the passenger lines.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { CURVED, MOUTH, ROUTED, SURVEYED, decodeBores, encodeBores } from '../public/structs/rail-bores/codec.js';
import { looseEnds, nodeKey, readTracks } from '../scripts/lib/rail-tunnels/tracks.mjs';
import { groupMouths, leadIn } from '../scripts/lib/rail-tunnels/mouths.mjs';
import { judge, pairMouths } from '../scripts/lib/rail-tunnels/pairs.mjs';
import { mouthsOf, readRailTunnels } from '../scripts/lib/rail-tunnels/survey.mjs';
import { followRoutes, readRoutes, routeIndex } from '../scripts/lib/rail-tunnels/routes.mjs';
import { settleRoutes } from '../scripts/lib/rail-tunnels/routed.mjs';
import { curveLine, matchTracks, measure, smoothRoute } from '../scripts/lib/rail-tunnels/lines.mjs';
import { overlaid, surfaceIndex } from '../scripts/lib/rail-tunnels/yards.mjs';
import { project } from '../scripts/lib/bore-axis.mjs';

const root = new URL('../', import.meta.url), file = p => fileURLToPath(new URL(p, root)), { hypot } = Math;
const { origin: O, chunks: seoul } = JSON.parse(readFileSync(file('public/chunks/manifest.json')));
const bytes = readFileSync(file('public/data/rail-tunnels.bin')), list = decodeBores(bytes);
assert.ok(bytes.length < 110000, 'one small table for the country');
assert.deepEqual(Buffer.from(encodeBores(list)), bytes, 'reads back byte for byte');
assert.throws(() => decodeBores(bytes.subarray(0, 400)), /Truncated/);
assert.throws(() => decodeBores(new Uint8Array(40)), /Not a rail tunnel table/);

const of = k => list.filter(t => t.kind === k), km = L => L.reduce((s, t) => s + measure(t.tracks[0]).length, 0) / 1000;
assert.ok(of(SURVEYED).length > 330 && of(ROUTED).length > 460 && of(CURVED).length > 50 && of(MOUTH).length > 80);
assert.ok(km(of(SURVEYED)) > 340, 'surveyed length');
assert.ok(km(of(ROUTED)) > 540, 'the passenger lines go through their hills');
assert.ok(list.every(t => measure(t.tracks[0]).length < 22500 && (t.kind === MOUTH || t.tracks.every(T => measure(T).sharpest < .16))), 'no longer and no sharper than a railway');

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

// The same for the passenger lines, over all lengths.
const routes = routeIndex(readRoutes(file('data/transit/korea-rail-tracks.json'), O)), onTrack = surfaceIndex(tracks), inSeoul = (x, z) => !!seoul[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const led = new Map(), settled = settleRoutes(followRoutes(mouths, routes), routes, { taken: new Set(), yard: new Set(), onGround: onTrack, inSeoul });
for (const f of settled) { led.set(f.a, f.b); led.set(f.b, f.a); assert.ok(f.to - f.from <= 22000); }
let same = 0, other = 0, long = 0;
for (const s of outlines) {
  const [a, b] = mouthsOf(s.shape, mouths), q = a && b && a !== b && led.get(a);
  if (!q) continue;
  // a tunnel of the map can be the first of a row that the tracks run through without coming out in between
  if (hypot(q.x - b.x, q.z - b.z) < 150) { same++; if (s.shape.length > 1000) long++; } else other++;
}
assert.ok(same > 250 && long > 70 && same / (same + other) > .95, `${same} led right (${long} over 1 km), ${other} elsewhere`);

// Three known ones. Lengths as built: Solan 16.7 km with its loop, Jungnyeong 11.2, Hwanghak 10.0
for (const [nm, la, lo, len] of [['Solan', 37.157, 129.034, 16700], ['Jungnyeong', 36.881, 128.484, 11200], ['Hwanghak', 36.144, 127.914, 9970]]) {
  const x = (lo - O.lon) * O.kx, z = -(la - O.lat) * O.kz, t = of(ROUTED).find(t => [t.tracks[0][0], t.tracks[0].at(-1)].some(p => hypot(p[0] - x, p[1] - z) < 400));
  assert.ok(t && Math.abs(measure(t.tracks[0]).length - len) < len * .03, `${nm} tunnel, ${t && measure(t.tracks[0]).length.toFixed(0)} m`);
}

// Small cases
const bent = { P: [[0, 0], [300, 0], [600, 120], [900, 400]], D: [0] }; for (let i = 1; i < 4; i++) bent.D.push(bent.D[i - 1] + hypot(bent.P[i][0] - bent.P[i - 1][0], bent.P[i][1] - bent.P[i - 1][1]));
const smooth = smoothRoute(bent, 10, bent.D[3] - 10).axis;
for (const p of bent.P) assert.ok(smooth.some(q => hypot(q[0] - p[0], q[1] - p[1]) < 1e-6), 'the points of the source stay');
assert.ok(measure(smooth).sharpest < .1, 'and the corners go');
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
console.log(`rail-tunnels ok: ${of(SURVEYED).length} surveyed (${km(of(SURVEYED)).toFixed(0)} km), ${of(ROUTED).length} routed (${km(of(ROUTED)).toFixed(0)} km), ${of(CURVED).length} curved, ${of(MOUTH).length} lone mouths, blind pairing ${right}/${right + wrong}, by line ${same}/${same + other}, widest ${worst.toFixed(1)} m`);
