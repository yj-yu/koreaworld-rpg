// Substations outside Seoul: which places count, that no yard touches a road, track, water or building, that gantries face their lines and the last spans reach them, size and triangle limits, a bake that repeats
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { findSites, groups, nameFrom } from '../scripts/substations/evidence.mjs';
import { cuts } from '../scripts/substations/ground.mjs';
import { REACH, TURN, crossing, loadGrid } from '../scripts/substations/lines.mjs';
import { createKoreaTiles } from '../scripts/lib/korea-tiles.mjs';
import { railOf, seoulChunk, xz } from '../scripts/lib/korea-cells.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { CLASSES, RELIEF, corners, decode, gantry, hooks, levelOf, local, samples, turn, world } from '../public/countryside/substation/plan.js';
import { BUDGET, COST, R, SHAPES, build, choose, costOf, follows, heading, prepare, sites } from '../public/countryside/substation/index.js';
import { solids } from '../public/countryside/substation/enclosure.js';
import { HOME as THEMES_FROM } from '../public/countryside/index.js';
import { HOME, meetYards } from '../public/props-ext/power-yards.js';
import { cuts as pieces, lay } from '../public/props-ext/power-lines.js';
import { CAP, LOW, sculpt } from '../public/nature/kit.js';
const { abs, hypot, max, min } = Math;

// 1) evidence: three line ends that lie apart make a place; two do not, unless a bus stop has the name; one cable tower or a power station does not
{
  const e = (x, z, kv = 154) => ({ x, z, kv }), three = [e(0, 0), e(30, 0), e(60, 10)], none = { mapped: [], plants: [], stops: [] };
  assert.equal(findSites({ ...none, ends: three }).sites[0].evidence, 2);
  assert.equal(findSites({ ...none, ends: three.slice(0, 2) }).sites.length, 0);
  assert.equal(findSites({ ...none, ends: three.slice(0, 2), stops: [{ x: 100, z: 0, name: '가나변전소앞' }] }).sites[0].name, '가나');
  assert.equal(findSites({ ...none, ends: three.slice(0, 2), stops: [{ x: 100, z: 0, name: '변전소사거리' }] }).sites.length, 0, 'a crossing is no substation');
  assert.equal(findSites({ ...none, ends: [e(0, 0), e(8, 0), e(16, 0)] }).left.tight, 1);
  assert.equal(findSites({ ...none, ends: three, plants: [e(500, 0)] }).left.plant, 1);
  assert.equal(findSites({ ...none, mapped: [e(0, 0, 345), e(50, 0, 154)], ends: three }).sites.length, 1, 'two voltages of one place');
  assert.deepEqual(['한전산막변전소', '변전소', '한국전력변전소'].map(nameFrom), ['산막', '', '']);
}
assert(crossing([0, 0], { x: 9, z: 9 }, [9, 0], { x: 0, z: 9 }) && !crossing([0, 0], { x: 0, z: 9 }, [9, 0], { x: 9, z: 9 }));
assert(cuts(-9, 0, 9, 0, 5, 5) && cuts(1, 1, 2, 2, 5, 5) && !cuts(-9, 6, 9, 6, 5, 5));

// 2) the bake gives the committed file again
execFileSync(process.execPath, ['scripts/bake-substations.mjs', '--check'], { stdio: 'pipe' });
const file = fs.readFileSync('public/data/country/substations.json'), data = JSON.parse(file), Y = data.sites.map(decode);
assert(file.length < 60000 && Y.length > 140, `${Y.length} yards, ${file.length} bytes`);
for (const kv of [154, 345, 765]) assert(Y.some(s => s.kv === kv), `${kv} kV`);

// 3) free ground, looked up through the other reader of the tiles than the bake uses, every 3 m
const K = createKoreaTiles(process.cwd());
let closest = Infinity;
for (const s of Y) {
  const at = `yard ${s.i} at ${s.x}, ${s.z}`, C = corners(s);
  assert(hypot(s.x, s.z) - s.r > HOME, at);
  K.around(s.x, s.z);
  const roads = K.segsNear(s.x, s.z, s.r + 25), rails = [];
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) rails.push(...railOf(Math.floor(s.x / 500) + i, Math.floor(s.z / 500) + j));
  for (let u = -s.w / 2; u <= s.w / 2; u += 3) for (let v = -s.d / 2; v <= s.d / 2; v += 3) {
    const [x, z] = world(s, u, v);
    assert(!K.inBld(x, z), at + ' on a building');
    assert(![10, 13].includes(lcAt(x, z)), at + ' on water');
    if (abs(u) > s.w / 2 - 3 || abs(v) > s.d / 2 - 3) {
      for (const [a, b, c, d, w] of roads) { const m = K.segP(x, z, a, b, c, d)[0] - w; closest = min(closest, m); assert(m > 1, at + ' on a road'); }
      for (const [a, b, c, d] of rails) assert(K.segP(x, z, a, b, c, d)[0] > 5, at + ' on a track');
    }
  }
  // a road or track that runs through the middle would have to cross the edge; one that lies wholly inside is seen here
  for (const [a, b, c, d] of [...roads, ...rails]) for (const p of [[a, b], [c, d]]) { const [u, v] = local(s, ...p); assert(abs(u) > s.w / 2 || abs(v) > s.d / 2, at + ' over a way'); }
  for (const b of K.bldsNear(s.x, s.z, s.r)) for (let k = 0; k < b.P.length; k += 2) { const [u, v] = local(s, b.P[k], b.P[k + 1]); assert(abs(u) > s.w / 2 || abs(v) > s.d / 2, at + ' over a building'); }
  for (const [x, z] of C) assert(!seoulChunk(Math.floor(x / 500), Math.floor(z / 500)), at + ' in Seoul');
  for (const o of Y) if (o !== s) assert(hypot(o.x - s.x, o.z - s.z) > s.r + o.r, at + ' touches another');
}

// 4) gantries and lines
const grid = loadGrid();
let met = 0, widest = 0;
for (const s of Y) {
  const gone = new Set(s.gone), bays = new Set(), at = `yard ${s.i}`;
  for (const k of gone) assert(grid.T.has(k), at + ' replaces a pylon that exists');
  for (const t of grid.near(s.x, s.z, s.r + 10)) { const [u, v] = local(s, t.x, t.z); assert(gone.has(t.k) || abs(u) > s.w / 2 + 4 || abs(v) > s.d / 2 + 4, at + ' has a pylon in it'); }
  const E = s.lines.map(l => {
    const t = grid.T.get(l.tower), g = gantry(s, l.side, l.bay), [x, z] = world(s, g.u, g.v), a = turn(s, l.side, t.x - x, t.z - z), d = hypot(t.x - x, t.z - z);
    assert(t && !gone.has(l.tower), at + ' hangs on a standing pylon');
    assert(!bays.has(l.side + ',' + l.bay) && l.bay < s.bays && l.side < s.sides, at + ' one line a bay'); bays.add(l.side + ',' + l.bay);
    assert(a <= TURN + .01 && d < REACH[s.kv] + 1, `${at} turns ${a}, ${d} m`);
    // the strings lie on the side of the line, in front of the beam and inside the fence
    for (const [u, , v] of hooks(s, l.side, l.bay).slice(0, 6)) assert(abs(u) < s.w / 2 && abs(v) < s.d / 2 && abs(v) > abs(g.v) && abs(u - g.u) < s.c.portal / 2, at + ' strings');
    widest = max(widest, a); met++;
    return [x, z, t.x, t.z, l.tower];
  });
  for (const p of E) for (const q of E) if (p[4] !== q[4]) assert(!crossing(p, { x: p[2], z: p[3] }, q, { x: q[2], z: q[3] }), at + ' last spans cross');
}
assert(met > 400, `${met} lines`);
assert(Y.every(s => s.evidence === 1 || s.lines.length), 'a place shown by its lines has one');

// 5) shapes: finite, inside their unit, no more triangles than COST says
const yards = prepare(data), tris = new Map();
for (const s of yards) for (const q of s.units) for (const lod of q.near ? [2] : [0, 1, 2]) {
  const S = sculpt().at(q.x, 0, q.z, heading(s, q));
  SHAPES[q.kind](S, s, q, lod, { y: 3, low: 0 });
  const count = S.tris;
  assert(count > 0 && count <= costOf(s, q, lod), `${s.kv} ${q.kind} ${lod}: ${count} > ${costOf(s, q, lod)}`);
  const g = S.done(s.x, s.z), top = q.kind === 'mast' ? q.h : s.c.top;
  for (let i = 0; i < g.p.length; i += 3) {
    const [u, v] = local(s, g.p[i] + s.x, g.p[i + 2] + s.z);
    if (!(Number.isFinite(g.p[i + 1]) && abs(u) < s.w / 2 + .7 && abs(v) < s.d / 2 + .7 && g.p[i + 1] < top + .1 && g.p[i + 1] > -4.3)) assert.fail(`yard ${s.i} ${s.kv} ${q.id} level ${lod}: ${[u, g.p[i + 1], v]}`);
  }
  tris.set(s.i + q.id + lod, count);
}
for (const s of yards) for (const b of solids(s, s.units)) for (const [x, z] of b.P) { const [u, v] = local(s, x, z); assert(abs(u) < s.w / 2 + .5 && abs(v) < s.d / 2 + .5 && Number.isFinite(b.top)); }

// 6) all round every yard, at five distances: within the budget and the shared mesh
assert(BUDGET * 3 < CAP && BUDGET * 1.5 < LOW);
let most = 0, lowest = 0;
for (const s of yards) for (const out of [2, 40, 150, 400, 1000]) for (let i = 0; i < 12; i++) for (const share of [1, .5]) {
  const [x, z] = world(s, Math.sin(i * .5236) * (s.w / 2 + out), Math.cos(i * .5236) * (s.d / 2 + out));
  const L = yards.filter(o => hypot(o.x - x, o.z - z) < R + o.r).flatMap(o => o.units.map(q => ({ s: o, q, d: hypot(q.x - x, q.z - z) - q.r })));
  const n = choose(L, share).reduce((a, o) => a + (o.lod < 0 ? 0 : tris.get(o.s.i + o.q.id + o.lod)), 0);
  if (share === 1) most = max(most, n); else lowest = max(lowest, n);
}
assert(most <= BUDGET && lowest <= BUDGET / 2, `${most} and ${lowest} triangles`);

// 7) level: over the highest ground, none on a steep hill or where the ground is unknown; keys change with the level of detail and the ground
{
  const s = yards.find(q => q.kv === 154), H = (x, z) => 20 + (local(s, x, z)[0] / s.w) * 6, l = levelOf(s, H);
  assert(samples(s).every(([x, z]) => H(x, z) < l.y)); assert.equal(levelOf(s, (x, z) => local(s, x, z)[0] / s.w * RELIEF * 1.2), null); assert.equal(levelOf(s, () => NaN), null);
  let y = 20;
  const env = { H: () => y, low: false }, at = d => { const [x, z] = world(s, s.w / 2 + d, 0); return sites(yards, x, z, R + 40, env).filter(q => q.s === s); };
  const far = at(900), near = at(3); assert.deepEqual(far.map(q => q.k), far.map(q => q.k)); assert(far.every(q => q.lod === 0 && q.k.startsWith(follows)));
  assert(near.some(q => q.lod === 2) && near.some(q => q.q.near) && !far.some(q => q.q.near));
  for (const q of near) if (!q.q.near && q.lod > 0) assert(q.was && q.was !== q.k, 'names the version it replaces');
  const before = near.map(q => q.k); assert.deepEqual(at(3).map(q => q.k).sort(), before.sort(), 'stays the same while standing');
  for (const o of yards) for (const v of [-.5, 0, .5]) { const [x, z] = world(o, v * o.w, o.d / 2 + 6), look = () => sites(yards, x, z, R + 40, env).map(q => q.k).sort().join(); look(); look(); assert.equal(look(), look(), 'comes to rest'); }
  y = 24; for (let i = 0; i < 4; i++) at(3); assert(at(3).every(q => !before.includes(q.k)), 'follows ground that arrives late');
  const out = { far: sculpt(), coll: [], words: [], text(...a) { out.words.push(a); } };
  for (const q of at(3)) for (const _ of build(q, env, out)) void _;
  assert(out.coll.length > 4 && out.coll.every(b => b.pts.length === 8 && b.x0 < b.x1 && b.z0 < b.z1)); assert(out.coll.some(b => b.top > y + 2.5), 'the fence stops walkers');
  assert(out.words.every(w => /^[가-힣 ]+$/.test(w[0]) && abs(hypot(w[3], w[4]) - 1) < 1e-9));
}

// 8) wires: the pylon on the place of the gantry goes, the last span ends at its strings, pairs do not cross
{
  assert.equal(HOME, THEMES_FROM);
  let checked = 0;
  for (const s of Y.filter(q => q.lines.length && q.gone.length).slice(0, 40)) {
    const towers = new Map(grid.near(s.x, s.z, 900).map(t => [t.k, [t.x, t.z, t.h, t.yaw]])), n = towers.size, last = meetYards([s], towers, s.x, s.z, 4000, () => 10);
    assert.equal(last.length, s.lines.length); assert.equal(towers.size, n - s.gone.length);
    const bars = [], it = lay(towers, [], s.x, s.z, () => 10, (...b) => bars.push(b), last); while (!it.next().done);
    for (const l of last) for (const [x, y, z] of l.hooks) assert(bars.some(b => hypot(b[3] - x, b[4] - y, b[5] - z) < 1e-6), 'a wire at every string');
    for (const { tower, hooks: h } of last) { // the two wires of an arm keep their sides
      const W = h.map(p => bars.findIndex(b => hypot(b[3] - p[0], b[4] - p[1], b[5] - p[2]) < 1e-6)).map(i => bars[i - pieces(0) + 1]), T = towers.get(tower);
      for (let i = 0; i < 6; i += 2) { const from = [W[i][0] - W[i + 1][0], W[i][2] - W[i + 1][2]], to = [h[i][0] - h[i + 1][0], h[i][2] - h[i + 1][2]]; assert(T && from[0] * to[0] + from[1] * to[1] > -1e-6, 'wires cross'); }
      checked++;
    }
  }
  assert(checked > 40);
  assert.equal(meetYards(Y, new Map(), Y[0].x, Y[0].z, 1000, () => NaN).length, 0, 'without known ground the pylons stay');
}

// 9) an independent witness for the places taken from the lines alone (evidence 2): bus stops called after a substation. Few exist, so this speaks for the method and
//    not for each yard: the same stops moved to 36 places 2.5 to 4.5 km away show how many would lie beside a yard by chance
{
  const S = zlib.gunzipSync(fs.readFileSync('data/bus/official/stops.tsv.gz')).toString().split('\n').filter(l => /변전소/.test(l) && !/(네거리|사거리|교차로|전철)/.test(l)).map(l => { const c = l.split('\t'), [x, z] = xz(+c[3], +c[2]); return { x, z }; }).filter(p => hypot(p.x, p.z) > HOME);
  const places = groups(S, 400).map(g => [g.reduce((n, p) => n + p.x, 0) / g.length, g.reduce((n, p) => n + p.z, 0) / g.length]), known = Y.filter(s => s.evidence === 2);
  const hit = (dx, dz) => places.filter(([x, z]) => known.some(s => hypot(s.x - x - dx, s.z - z - dz) < 400)).length, real = hit(0, 0);
  let chance = 0; for (const r of [2500, 3500, 4500]) for (let i = 0; i < 12; i++) chance += hit(r * Math.cos(i * .5236), r * Math.sin(i * .5236)) / 36;
  assert(real >= 3 && real > 10 * chance, `${real} places, ${chance} by chance`);
  console.log(`[OK] ${real} of ${places.length} places with a stop named after a substation lie within 400 m of one of ${known.length} yards known by their lines, ${chance.toFixed(2)} by chance`);
}
assert(Object.keys(COST).every(k => SHAPES[k]) && Object.keys(CLASSES).length === 3);
console.log(`[OK] ${Y.length} substations, ${met} lines on gantries turned at most ${(widest * 57.3).toFixed(0)} degrees, nearest road edge ${closest.toFixed(1)} m, at most ${most} triangles (${lowest} on low settings), ${file.length} bytes`);
