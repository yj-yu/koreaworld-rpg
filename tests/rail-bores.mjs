// public/structs/rail-bores: approach, levels, drawing and openings of a railway tunnel on made-up ground.
import assert from 'node:assert/strict';
import { chain, place, tubeAxis } from '../public/structs/rail-bores/axis.js';
import { CURVED, MOUTH } from '../public/structs/rail-bores/codec.js';
import { pieceIndex, walkOut } from '../public/structs/rail-bores/chain.js';
import { GRADE, agree, applyProfile, cuttingOf, profile } from '../public/structs/rail-bores/approach.js';
import { STEEPEST, coverAt, hillBehind, layBore } from '../public/structs/rail-bores/level.js';
import { onFace, vault } from '../public/structs/rail-bores/section.js';
import { drawBore, spans } from '../public/structs/rail-bores/draw.js';
import { drawCutting } from '../public/structs/rail-bores/cutting.js';
import { openingOf } from '../public/structs/rail-bores/openings.js';
import { boreIndex } from '../public/structs/rail-bores/index.js';
const { abs, hypot, max, min } = Math, near = (a, b, e = 1e-6) => assert.ok(abs(a - b) <= e, `${a} is not ${b}`);

// A ridge across a line that runs east: flat land, a slope of 1 in 4 from x = -60, and the same behind.
const ground = x => 20 + max(0, min(60, min(x + 60, 660 - x) / 4)), G = (x, z) => ground(x), bed = (x, z) => G(x, z) + .25;

// The axis of a double track lies between them, places run on past the ends.
const twin = [[[0, 0], [300, 0], [600, 0]], [[0, 5], [600, 5]]], axis = tubeAxis(twin);
assert.ok(axis.every(p => p[1] === 2.5));
const D = chain(axis); near(place(axis, D, 450).x, 450); near(place(axis, D, -10).x, -10);

// Pieces of 60 m in both directions join to one way out. A bridge under way at the end is followed to its other side.
const piece = (a, b, s = 0) => [[a, 0, 0, s], [(a + b) / 2, 0, 0, s], [b, 0, 0, s]];
const pieces = [piece(-60, 0), piece(-60, -120), piece(-180, -120), piece(-240, -180)], way = walkOut(pieceIndex(pieces), [0, 0], 120);
near(way.Q.at(-1)[3], 120); assert.equal(way.parts.size, 2);
assert.deepEqual([...way.parts.values()].map(p => [p.from, p.back]), [[0, true], [60, false]]);
const bridge = [[[-60, 0, 0, 0], [0, 0, 0, 0]], [[-60, 0, 0, 0], [-80, 0, 7, 1], [-380, 0, 7, 1], [-400, 0, 0, 0]]];
near(walkOut(pieceIndex(bridge), [0, 0], 120).Q.at(-1)[3], 400);
assert.equal(walkOut(pieceIndex(pieces), [500, 0], 120), null);

// The approach climbs no more than a railway does, and ends deep in the slope.
const line = profile(way.Q, bed);
for (let i = 1; i < line.length; i++) assert.ok((line[i - 1][2] - line[i][2]) / (line[i][5] - line[i - 1][5]) <= GRADE + 1e-9);
near(line.at(-1)[2], bed(-120)); assert.ok(line[0][3] - line[0][2] > 12, 'cut into the hill');
assert.equal(profile(way.Q, () => null), null, 'waits for the terrain');
// A road on the level stays: the cutting ends in front of it. One high above the track is a bridge.
const crossing = x => way.Q.map(q => [q[0], q[1], abs(q[0] - x) < 3 ? 2 : 0, q[3]]);
assert.ok(profile(crossing(-50), bed).at(-1)[0] > -56); near(profile(crossing(-20), bed).at(-1)[0], -120);
// Both tracks go in at one height.
const other = profile(way.Q.map(q => [q[0], 5, q[2], q[3]]), (x, z) => bed(x) + 3), level = agree([line, other, null]);
near(line[0][2], level); near(other[0][2], level); assert.equal(agree([null]), null);

// Drawn points of both pieces land on the profile, without a step between them; those inside the tube are not drawn.
const drawn = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => [a + (b - a) * i / n, 0, bed(a + (b - a) * i / n), 0, abs(b - a) * i / n]);
const S = [drawn(-60, 0), drawn(-60, -120)], P = [...way.parts.values()];
S.forEach((s, i) => applyProfile(s, P[i], line, G));
near(S[0].at(-1)[2], level); near(S[0][0][2], S[1][0][2], 1e-9); near(S[1].at(-1)[2], bed(-120));
const deep = drawn(-60, 0), led = profile(way.Q, bed, 30); applyProfile(deep, P[0], led, G);
assert.ok(deep.at(-1)[3] === 3 && deep[0][3] === 0); near(deep.at(-1)[2], led[0][2]);

const cut = cuttingOf([line, line.map(g => [g[0], 5, ...g.slice(2)])]);
assert.ok(cut.length > 8 && cut.every(p => p[1] === 2.5)); assert.equal(cuttingOf([null]), null);

// The tube: level with both tracks, never too steep, covered soon behind each mouth.
const t = { id: 7, kind: CURVED, nm: '', w: 10.5, tracks: twin, leads: [[0, 0], [0, 0]] }, high = { 0: level, 600: level + 6 };
const bore = layBore(t, x => high[x] ?? null, G);
near(bore.y(0), level); near(bore.y(600), level + 6); assert.ok(bore.cover.every(c => c >= 0 && c < 20));
for (let s = 5; s <= 600; s += 5) assert.ok(abs(bore.y(s) - bore.y(s - 5)) <= 5 * STEEPEST);
bore.lines.forEach((l, i) => { near(l.runs[0][2], level); assert.deepEqual(l.runs.at(-1).slice(0, 2), twin[i].at(-1)); });
assert.equal(layBore(t, x => high[x] ?? null, () => 20), null, 'no tunnel on flat land');
assert.equal(layBore(t, () => null, G), null, 'nor without a track');
const steep = layBore(t, x => x ? level + 40 : level, G); near(steep.y(0), level); near(steep.y(600), level + 40);
const lone = layBore({ ...t, kind: MOUTH, tracks: [[[0, 0], [140, 0]]], leads: [[0, 0]] }, () => level, G);
assert.ok(lone.cover[0] >= 0 && lone.cover[1] === -1);
assert.ok(hillBehind(t, 0, level, G) && hillBehind(t, 1, level, G) && !hillBehind(t, 0, 20, () => 24));
assert.equal(coverAt(s => ({ x: s, z: 0, y: 20 }), 600, 8, () => null, 70), -1);

// Openings: a floor under every cut, and a new signature when the ground moves.
bore.cuttings = [cut, null];
const o = openingOf(bore); assert.equal(o.cuts.length, 3); for (const [p, y] of o.cuts) assert.equal(p.length, y.length);
assert.ok(o.cuts[0][0][0][0] < 0, 'the cut starts before the sill, no strip of ground is left');
assert.notEqual(o.sig, openingOf({ ...bore, cover: [9, 9] }).sig);

// Drawing: finite, within the budget, and closed around the arch.
const kit = () => { const Q = []; return { Q, quad: (...a) => Q.push(a.slice(0, 4)), conc: (s, h) => [s, -5.4 - h] }; };
const count = (px, low = false) => { const k = kit(); for (const _ of drawBore(k, bore, px, 0, 1500, low, G)); assert.ok(k.Q.flat(2).every(Number.isFinite)); return k.Q; };
const full = count(-40), phone = count(-40, true), far = count(-1400);
assert.ok(full.length * 2 < 9000 && phone.length <= full.length && far.length < full.length / 2, [full, phone, far].map(q => q.length).join());
drawCutting(kit(), cut, 5.25, G);
const front = full.filter(q => q.every(p => abs(p[0]) < 1e-6)).flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
const hit = (z, y) => front.some(T => { const c = (a, b) => (b[2] - a[2]) * (y - a[1]) - (b[1] - a[1]) * (z - a[2]), v = [c(T[0], T[1]), c(T[1], T[2]), c(T[2], T[0])]; return v.every(q => q >= -1e-9) || v.every(q => q <= 1e-9); });
for (let z = -5; z <= 10; z += .5) assert.ok(hit(z, level + 9.6), 'wall over the arch'); assert.ok(!hit(2.5, level + 4), 'open in the middle');
assert.deepEqual(spans(1000, [100, 100], null), [[0, 100], [900, 1000]]); assert.deepEqual(spans(300, [100, 100], 150), [[0, 300]]);
assert.ok(vault(5, 8).every(([x, y]) => hypot(x, 0) <= 5 + 1e-9 && y <= 8 + 1e-9)); assert.deepEqual(onFace([0, 8], 9, 10), [0, 10]);
const at = boreIndex([t]); assert.equal(at(300, 0, 10).length, 1); assert.equal(at(90000, 0, 1500).length, 0);
console.log(`rail-bores ok: ${full.length * 2} triangles at a mouth, ${phone.length * 2} low, ${far.length * 2} far`);
