// Hongdae Red Road (public/props-ext/red-road.js): the street line against its source, sections, smooth side clearance, lane ends, the stage
// against the busking show's audience, solids, the atlas text and the module's idle and dispose behaviour.
// Run: node tests/red-road.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LINE, SOUTH, SECTIONS, STAGE, LIM, POSTERS, rows, cutS, sectionAt, smooth, driveD, solid, drawAtlas, drawPoster, THEMES, themeOf, pickTheme, mouths, createRedRoad } from '../public/props-ext/red-road.js';
import { FLOOR, TIERS } from '../public/props-ext/red-road-plaza.js';
import { KERB, LANE, PLAZA, SIDE, onPlaza } from '../public/props-ext/red-road-line.js';
import { plantSeason } from '../public/props-ext/park-planting.js';
import { decodeChunk } from '../src/chunk-decode.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// south of 홍익로 every point of the line is a point of an 어울마당로 segment in the source data, and nothing is skipped by more than a crossing
const src = JSON.parse(read('data/gwanghwamun/overture-hongdae.json')).segments.filter(s => s.name === '어울마당로').flatMap(s => s.g.c);
const M = ([a, o], [b, p]) => Math.hypot((a - b) * 110950, (o - p) * 88237.38);
const off = SOUTH.map(p => Math.min(...src.map(q => M(p, q))));
assert.ok(Math.max(...off) < 1, 'line point off its source by ' + Math.max(...off).toFixed(1) + ' m');
for (let i = 1; i < LINE.length; i++) assert.ok(Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]) < 110);
// and the lane of the plaza runs within 12 m of it, the plaza itself between the building rows
for (const [x, z] of PLAZA) assert.ok(Math.min(...src.map(q => Math.hypot(x - (q[1] - 126.978) * 88237.38, z - (37.5665 - q[0]) * 110950))) < 40);

// rows: even steps, unit directions, no folds inside the paved width
const R = rows(), cut = cutS(R);
assert.ok(cut > 380 && cut < 460, 'the plaza ends at 홍익로');
assert.ok(R.at(-1)[4] > 1100 && R.at(-1)[4] < 1250);
let bend = 0;
for (let i = 1; i < R.length; i++) {
  const [ax, az, ux, uz] = R[i - 1], [bx, bz, vx, vz] = R[i];
  assert.ok(Math.hypot(bx - ax, bz - az) < .9 && Math.abs(Math.hypot(vx, vz) - 1) < 1e-6);
  bend = Math.max(bend, Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) * LIM(R[i][5]));
}
assert.ok(bend < .8, 'the paving folds in a bend: ' + bend);

// sections run R1 to R7 in order
const S = R.map(r => sectionAt(r));
assert.equal(S[0], 0); assert.equal(S.at(-1), 6); assert.deepEqual([...new Set(S)], [0, 1, 2, 3, 4, 5, 6]);
for (let i = 1; i < S.length; i++) assert.ok(S[i] >= S[i - 1], 'section goes back at row ' + i);
assert.deepEqual(SECTIONS.map(s => s[0]), ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']);
assert.ok(LIM(37.5515) > LIM(37.554) && LIM(37.556) === SIDE);

// smoothing never widens past the clear width
const E = Array.from({ length: 60 }, (_, i) => i > 25 && i < 30 ? .4 : 5), F = smooth(E);
F.forEach((v, i) => assert.ok(v <= E[i] + 1e-9)); assert.equal(F[5], 5);

// a side lane that ends at the street is cut square, a through road is not
const lane = [0, 0, 10, 0, 4];
assert.equal(driveD(12, 0, [...lane, 2]), 2); assert.equal(driveD(12, 0, [...lane, 0]), -2); assert.equal(driveD(5, 6, [...lane, 2]), 2); assert.equal(driveD(5, 0, [...lane, 3]), -4);

// the lane keeps clear of the houses on its side, the stage lies between the lane and the shops behind it
const bin = readFileSync(new URL('../public/chunks/c_-10_2.bin', import.meta.url)), houses = decodeChunk(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)).buildings.map(b => b.pts);
const inHouse = (x, z) => houses.some(p => { let c = false; for (let a = 0, j = p.length - 2; a < p.length; j = a, a += 2) if (p[a + 1] > z !== p[j + 1] > z && x < (p[j] - p[a]) * (z - p[a + 1]) / (p[j + 1] - p[a + 1]) + p[a]) c = !c; return c; });
let bare = 0; for (const [x, z, ux, uz, s, , c] of R) if (s < cut && x > -5000 && x < -4500) for (const q of [-LANE, 0, LANE]) if (inHouse(x - uz * (c + q), z + ux * (c + q))) bare++;
assert.equal(bare, 0, 'the lane runs into a house');
for (let a = 0; a < 6.3; a += .1) { const x = FLOOR.x + Math.sin(a) * FLOOR.out, z = FLOOR.z + Math.cos(a) * FLOOR.out; assert.ok(!inHouse(x, z)); const d = Math.min(...R.map(([rx, rz, ux, uz, , , c]) => Math.hypot(rx - uz * c - x, rz + ux * c - z))); assert.ok(d > KERB + .5, 'the steps stand in the lane'); }
// poles and grey lamps keep off the plaza and stay along the lane
assert.ok(onPlaza(FLOOR.x, FLOOR.z)); const r9 = R[300], at9 = d => onPlaza(r9[0] - r9[3] * d, r9[1] + r9[2] * d); assert.ok(at9(0) && at9(10) && !at9(r9[6] - LANE - 1) && !at9(25)); assert.ok(!onPlaza(0, 0));

// the show stands at the back of the round floor and faces its open middle; the audience (4.36 m, 66 degrees to each side) stands inside the steps
const bk = JSON.parse(read('public/data/npc/places.json')).bk.find(b => b[3].includes('홍대'));
assert.ok(Math.hypot((bk[1] - 126.978) * 88237.38 - STAGE.x, (37.5665 - bk[0]) * 110950 - STAGE.z) < .15 && STAGE.yaw === bk[2]); assert.equal(bk[4], '37.55395', 'its people keep their memory');
for (let a = -66; a <= 66; a += 6) { const t = STAGE.yaw + a * Math.PI / 180; assert.ok(Math.hypot(STAGE.x + Math.sin(t) * 4.36 - FLOOR.x, STAGE.z + Math.cos(t) * 4.36 - FLOOR.z) < FLOOR.steps[0][0] - .3, 'audience on the steps at ' + a); }
// each step is a hand's breadth up from the last, and both ends stay open
FLOOR.steps.forEach(([a, b, h], i) => assert.ok(b > a && h - (i ? FLOOR.steps[i - 1][2] : 0) < .25)); assert.ok(TIERS[1][0] - TIERS[0][1] > 40 && 360 - TIERS[1][1] + TIERS[0][0] > 40);

// side alleys: a lane that leaves the street is found on its side, one that runs along it is not, the trade follows the shops
const q0 = R[600], away = (d, k = 0) => [q0[0] - q0[3] * d + q0[2] * k, q0[1] + q0[2] * d + q0[3] * k];
const one = mouths(R, 575, 625, [away(1), away(40)]), both = mouths(R, 575, 625, [away(-40), away(40)]);
assert.deepEqual(one.map(m => [m.side, m.path.length]), [[1, 60]]); assert.ok(Math.abs(one[0].i - 600) < 3);
assert.deepEqual(both.map(m => m.side).sort(), [-1, 1]);
assert.equal(mouths(R, 575, 625, [away(3, -18), away(3, 18)]).length, 0, 'a lane along the street'); assert.equal(mouths(R, 575, 625, [away(20), away(60)]).length, 0, 'does not touch');
assert.deepEqual(['골목커피', '라온헤어', '빈티지창고', '코인노래방', '백제국밥'].map(n => THEMES[themeOf(n, n === '백제국밥' ? 0 : 1)][0]), ['커피', '뷰티', '패션', '댄스', '음식']);
assert.equal(pickTheme([10, 0, 0, 0, 0], [400, 20, 90, 30, 40]), 0); assert.equal(pickTheme([8, 0, 0, 3, 0], [400, 20, 90, 30, 40]), 3); assert.equal(pickTheme([1, 0, 0, 0, 0], [400, 20, 90, 30, 40]), -1); assert.equal(pickTheme([0, 0, 0, 0, 0], [0, 0, 0, 0, 0]), -1);

const box = solid([[0, 0], [2, 0], [2, 1], [0, 1]], 3);
assert.deepEqual([box.x0, box.x1, box.z0, box.z1, box.top, box.pts.length], [0, 2, 0, 1, 3, 8]);

// atlas: all words drawn, no phone number or address
const words = [], ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 50 }) : k === 'fillText' ? s => words.push(s) : () => {}, set: (o, k, v) => (o[k] = v, true) });
const it = drawAtlas({ getContext: () => ctx }); let q; do q = it.next(); while (!q.done); assert.equal(q.value, true);
for (const w of ['RED', 'ROAD', 'R1', 'R7', '버', '라이브', '댄스', '패션']) assert.ok(words.includes(w), 'missing ' + w);
assert.equal(POSTERS.length, 8); words.length = 0; drawPoster(ctx, 1, 0, 0, 126, 168); assert.deepEqual(words, POSTERS[1]);
const code = read('public/props-ext/red-road.js');
assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|https?:\/\//.test(code)); assert.ok(!/[\u2013\u2014\u00b7]/.test(code));

// far from Hongdae nothing is built, and dispose lets go of the shared pool
globalThis.requestAnimationFrame ||= f => setTimeout(f, 0); globalThis.cancelAnimationFrame ||= clearTimeout;
const extra = [], scene = new THREE.Scene(); let asked = 0;
globalThis.__game = { st: { pos: { x: 0, y: 0, z: 0 } }, hour: 13, heightAt: () => 0, streamer: { mats: {}, roadsOfChunk: () => (asked++, []), isChunkLoaded: () => (asked++, true), collider: { extra, roadAt: () => 0 } } };
const m = createRedRoad({ THREE }, scene);
await new Promise(r => setTimeout(r, 1150));
assert.equal(asked, 0); assert.equal(m.mesh, null); assert.equal(scene.children.length, 0);
// on a flat empty test street the whole mesh is built, stays in budget, and its paving faces up
Object.assign(globalThis.__game.st.pos, { x: -4912, z: 1392 });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
// one lane with a few shops leaves the street here
const lane2 = { c: 5, w: 5, pts: [away(0), away(70)] }, tile = Math.floor(q0[0] / 500) + ',' + Math.floor(q0[1] / 500), lights = globalThis.__game.streetlights = { lamps: [] };
globalThis.__game.streamer.roadsOfChunk = (x, z) => x + ',' + z === tile ? [lane2] : [];
globalThis.__game.streamer.shopsAt = async (x, z) => x + ',' + z === tile ? [20, 24, 28].map(d => [...away(d), 0, 0, '골목커피']) : null;
globalThis.__game.streamer.collider.hasRoad = () => ({}); globalThis.__game.streamer.collider.byChunk = new Map();
for (let i = 0; i < 80 && !(scene.userData.redRoad?.pieces === scene.userData.redRoad?.of && scene.userData.redRoad); i++) await new Promise(r => setTimeout(r, 250));
await new Promise(r => setTimeout(r, 1100)); // the next tick puts it on show
const st = scene.userData.redRoad; assert.ok(st && st.pieces >= 25, 'pieces ' + st?.pieces); assert.ok(st.tris < 120000, 'triangles ' + st.tris);
assert.equal(st.alleys.length, 1); assert.equal(THEMES[st.alleys[0][2]][0], '커피'); assert.ok(lights.areaFronts.get('red-road').length >= 3 + 2 * 12, 'lamp light');
const g = m.mesh.geometry, P = g.attributes.position.array, K = g.attributes.aG.array, I = g.index.array; let up = 0, down = 0;
for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; if (![0, 4, 6].includes(K[a * 4])) continue; const y = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]); y > 0 ? up++ : down++; }
assert.ok(up > 10000 && down < up * .01, `paving faces up ${up}, down ${down}`);
// evergreens in the planters: cards of leaves round a dark core, inside the planter's outline, in the two free cells of the atlas, dull in winter.
// The plaza's trees are made of the same cards higher up, pines with needles (aL.x 1)
const U = g.attributes.uv.array, L5 = g.attributes.aL.array, C5 = g.attributes.color.array; let cards = 0, tree = 0, needles = 0;
for (let v = 0; v < K.length / 4; v++) if (K[v * 4] === 5) { const u = U[v * 2] * 1024, w = (1 - U[v * 2 + 1]) * 1024; assert.ok(u > 576 && u < 768 && w > 906 && w < 1024, 'leaf outside its cell'); assert.ok(C5[v * 3 + 1] < .3, 'leaf too bright'); if (L5[v * 4]) needles++; else if (K[v * 4 + 1] > 1.5) tree++; else { cards++; assert.ok(K[v * 4 + 1] > .3 && K[v * 4 + 1] < 1.25, 'leaf too high or low'); } }
assert.ok(cards > 26 * 4 * 4 * 3 && cards % (26 * 4 * 4) === 0, 'leaf corners ' + cards);
assert.ok(needles >= 26 * 4 * 7 * 5 && needles % (26 * 4 * 7) === 0, 'pines ' + needles); assert.ok(plantSeason().k === 'bare' ? !tree : tree > 0, 'leaves in winter');
for (const k in g.attributes) assert.ok(g.attributes[k].array.every(Number.isFinite), k);
assert.ok(extra.length > 40 && extra.every(e => e.redRoad), "solids " + extra.length); assert.equal(scene.children.filter(o => o.name === 'red-road').length, 1);
// the steps carry a walker from the plaza to the floor, never more than a step (.35 m) at a time, and nothing of them pushes; citizens keep off
const deck = globalThis.__game.streamer.collider.solids, up9 = r => { const x = FLOOR.x + Math.sin(FLOOR.yaw) * r, z = FLOOR.z + Math.cos(FLOOR.yaw) * r; return Math.max(0, deck.top(x, z, 9)); }; let was = 0, most = 0;
for (let r = 9; r > 0; r -= .05) { const h = up9(r); assert.ok(Math.abs(h - was) < .35, `a step of ${(h - was).toFixed(2)} at ${r.toFixed(2)}`); most = Math.max(most, h); was = h; } assert.ok(most > .55 && was === 0);
assert.equal(globalThis.__game.streamer.collider.steps.length, 1);
const rings = extra.filter(e => e.pts.length > 40); assert.equal(rings.length, 2); assert.ok(rings.every(e => e.top < .5));
m.dispose(); assert.equal(deck.list.length, 0); assert.equal(globalThis.__game.streamer.collider.steps.length, 0); assert.equal(lights.areaFronts.size, 0); assert.equal(extra.length, 0); assert.equal(scene.userData.boxPool, undefined); assert.ok(!scene.children.some(o => o.name === 'red-road'));
console.log('PASS red-road', { length: Math.round(R.at(-1)[4]), ...st, maxMs: undefined });
process.exit(0);
