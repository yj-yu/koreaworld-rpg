// Use the two crossings on path 26, not a straight line over the whole park.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const coll = new ChunkCollider(), id = 'seoul-forest';
const { lm } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const group = e.nearGroup, down = new Vector3(0, -1, 0);
group.updateMatrixWorld(true);
assert.equal(group.children.length, 6);
assert.equal(e.plat.length, 78);
const guards = e.footprints;
assert.ok(guards.length && guards.every(g => coll.extra.includes(g)));
await lm.ensureNear(e);
assert.equal(e.footprints, guards);
const deckAt = (x, z, y) => lm.platformAt(x, z, y, .35, true);
function cross(points, requireDeck) {
  for (const path of [points, points.slice().reverse()]) {
    for (const offset of [-.84, 0, .84]) {
      let last, hits = 0;
      for (let i = 1; i < path.length; i++) {
        const [u, v] = path[i - 1], dx = path[i][0] - u, dz = path[i][1] - v;
        const l = Math.hypot(dx, dz);
        for (let s = .025; s < l; s += .22) {
          const x = e.x + u + (s * dx - offset * dz) / l;
          const z = e.z + v + (s * dz + offset * dx) / l;
          const h = heightAt(x, z), y = deckAt(x, z, last ?? (requireDeck ? Infinity : h));
          const top = Math.max(h, y), p = new Vector3(x, top, z);
          assert.ok(!coll.push(p, .35, top + .5), 'rail in the path at ' + [x,z]);
          if (last != null) assert.ok(Math.abs(top - last) <= .35, 'deck step at ' + [x,z]);
          last = top;
          if (Number.isFinite(y)) hits++;
          else assert.ok(!requireDeck, 'missing deck at ' + [x,z]);
        }
      }
      assert.ok(hits >= 8);
    }
  }
}
// Local path samples from c_10_4. Include the west bend and
// the direct shortcut, then the three paths crossing the low promenade.
cross([[-54.63,26.89],[38.27,-19.11],[62.57,-30.91],[67.97,-24.51],
  [69.97,-25.31],[104.67,-43.01],[110.07,-45.81],[118.17,-49.91]], false);
cross([[-52,25.58],[38,-18.97]], true);
cross([[57.3,-28.37],[62.57,-30.91],[67.97,-24.51],[69.97,-25.31],
  [104.67,-43.01],[110.07,-45.81],[113.85,-47.7]], true);
cross([[57.3,-27.5],[70,-25.3]], true);
for (const path of [
  [[-27.53,17.89],[-31.63,10.79]],
  [[11.17,13.79],[2.87,-5.61]],
  [[38.66,-1.83],[29.07,-20.51]],
]) cross(path, false);

// Probe clear parts of all the slopes from both above and below the deck.
for (const { pts } of e.plat) {
  const mid = j => .205 * (pts[0][j] + pts[1][j]) + .295 * (pts[2][j] + pts[3][j]);
  const x = e.x + mid(0), z = e.z + mid(1);
  const y = deckAt(x, z, Infinity);
  assert.ok(Number.isFinite(y));
  for (const d of [1,-1]) {
    const p = new Vector3(x, y + (d === 1 ? .2 : -.82), z);
    const hit = new Raycaster(p, down.clone().multiplyScalar(d)).intersectObjects(group.children,false)[0];
    assert.ok(hit && Math.abs(hit.distance - .2) < .005, 'deck thickness at ' + [x,z]);
  }
}
const rail = guards[Math.floor(guards.length * .75)];
const point = new Vector3((rail.x0 + rail.x1) / 2, rail.low + .6, (rail.z0 + rail.z1) / 2);
assert.ok(coll.push(point.clone(), .35, point.y));
assert.ok(!coll.push(point.clone(), .35, rail.low - .6));
lm.dispose();
assert.ok(guards.every(g => !coll.extra.includes(g)));

// The ground: level lawn, level pond and square, no cropland and no pond made of settling tanks
{
  const { execFileSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  const { decodeTerrainTile } = await import('../src/chunk-format.js');
  const { FOUNTAIN, POND, TANKS, LONE, sites } = await import('../public/nature/seoulsup.js');
  for (const s of ['fit-seoul-forest', 'drop-seoul-forest-path']) execFileSync(process.execPath, [`scripts/${s}.mjs`, '--check']);
  const raw = readFileSync('public/chunks/height_5_2.bin'), t = decodeTerrainTile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const cover = (x, z) => t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
  const lawn = [], wide = (x, z, r) => { const L = []; for (let a = -r; a <= r; a += 2) for (let b = -r; b <= r; b += 2) L.push(heightAt(x + a, z + b)); return Math.max(...L) - Math.min(...L); };
  for (let x = 5400; x <= 5470; x += 5) for (let z = 2350; z <= 2415; z += 5) { lawn.push(heightAt(x, z)); assert.equal(cover(x, z), 32, 'family lawn at ' + [x, z]); }
  assert.ok(Math.max(...lawn) - Math.min(...lawn) < 1, 'the family lawn is level');
  for (const { x, z } of [FOUNTAIN, POND]) assert.ok(wide(x, z, 6) < .15, 'level at ' + [x, z]);
  // the metasequoia walk is on the south side of the pond, and the lone ginkgo stands on the lawn
  const walk = sites(0, POND.x, POND.z, 1).filter(q => /^walk/.test(q.k)); assert.equal(walk.length, 2); for (const q of walk) { const v = (q.x - POND.x) * Math.sin(POND.yaw) + (q.z - POND.z) * Math.cos(POND.yaw); assert.ok(v > POND.b, 'the walk is south of the pond'); }
  assert.equal(cover(...LONE), 32, 'the ginkgo stands on the lawn');
  // sports grounds, skate floor and open air stage: present, level, outside the paths, and no sown tree on them
  const all = sites(0, 5560, 2400, 400), one = k => all.find(q => q.k === k), { spot, N, TILE } = await import('../public/nature/park-woods.js'), { inflateSync } = await import('node:zlib');
  const pw = inflateSync(readFileSync('public/data/nature/park-woods.bin')), sown = []; for (let o = 6; o < pw.length; o += 4 + N * N / 8) { const i = pw.readInt16LE(o), j = pw.readInt16LE(o + 2); if (i < 20 || i > 23 || j < 8 || j > 10) continue; for (let k = 0; k < N * N; k++) if (pw[o + 4 + (k >> 3)] >> (k & 7) & 1) sown.push(spot(i, j, k)); }
  assert.ok(sown.length > 100, 'the park has its trees');
  { // three jokgu courts side by side north of the basketball court, their long side north to south, and six badminton courts at the west end (seoulforest.or.kr/info/facility)
    const { JOKGU } = await import('../public/nature/seoulsup.js'), { beginSite } = await import('../public/nature/index.js'), M = await import('../public/nature/seoulsup.js'), q = one('jokgu'), c = Math.cos(q.yaw), t = Math.sin(q.yaw), B = one('basket');
    assert.ok(q.z < B.z - 25 && Math.abs(q.x - B.x) < 15, 'behind the basketball court'); assert.ok(JOKGU.long > JOKGU.wide * 2 && 3 * JOKGU.step <= 2 * JOKGU.a + .1 && JOKGU.long < 2 * JOKGU.b, 'three fit the outline');
    const job = { s: q, m: M }; beginSite(job, { H: heightAt, free: () => true }); for (const _ of job.gen); const g = job.out.far.done(q.x, q.z), red = []; for (let i = 0; i < g.n; i++) if (g.c[i * 4] > 2 * g.c[i * 4 + 2]) { const x = g.p[i * 3], z = g.p[i * 3 + 2]; red.push([x * c - z * t, x * t + z * c]); }
    for (const m of [-1, 0, 1]) { const L = red.filter(([u]) => Math.abs(u - m * JOKGU.step) < 4), w = i => Math.max(...L.map(p => p[i])) - Math.min(...L.map(p => p[i])); assert.ok(Math.abs(w(0) - 6.1) < .1 && Math.abs(w(1) - 13.4) < .1, 'jokgu court ' + m + ': ' + [w(0), w(1)]); }
    for (const f of ['bake', 'bake_5_2']) { const R = JSON.parse(readFileSync(`public/chunks/${f}.json`, 'utf8')).filter(r => r[0] === 158); assert.equal(R.filter(r => Math.hypot(r[1] - q.x, r[3] - q.z) < 18).length, 0, 'no badminton slab on the jokgu ground'); const W = R.filter(r => Math.hypot(r[1] - 5421.9, r[3] - 2201) < 26); assert.equal(W.length, 6, 'six badminton courts'); for (const r of W) assert.ok(Math.abs(r[2] - heightAt(r[1], r[3])) < .7, 'badminton court off the ground'); }
    const on = (x, z, X, Z, y, a, b) => { const p = x - X, r = z - Z; return Math.abs(p * Math.cos(y) - r * Math.sin(y)) < a && Math.abs(p * Math.sin(y) + r * Math.cos(y)) < b; }; assert.ok(sown.every(([x, z]) => !on(x, z, q.x, q.z, q.yaw, JOKGU.a, JOKGU.b) && !on(x, z, 5421.9, 2201, -.304, 10.8, 26)), 'no tree on the courts');
  }
  for (const [k, a, b, slope] of [['tennisA', 24, 15, 1], ['tennisB', 16, 15, 1], ['turf', 15, 26, 1], ['basket', 12, 16, .5], ['gateball', 28, 11, 1.2], ['skate', 31, 18.9, .6]]) {
    const q = one(k); assert.ok(q, k); const c = Math.cos(.322), t = Math.sin(.322), H = []; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) H.push(heightAt(q.x + c * u * a - t * v * b, q.z + t * u * a + c * v * b));
    assert.ok(Math.max(...H) - Math.min(...H) < slope, k + ' is level, not ' + (Math.max(...H) - Math.min(...H)).toFixed(2));
    for (const [x, z] of sown) { const p = x - q.x, r = z - q.z; assert.ok(Math.abs(p * c + r * t) > a || Math.abs(r * c - p * t) > b, 'a tree on ' + k + ' at ' + [x, z]); }
  }
  const segDist = (x, z, { ax, az, bx, bz }) => { const p = bx - ax, q = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * p + (z - az) * q) / (p * p + q * q || 1))); return Math.hypot(x - ax - t * p, z - az - t * q); };
  // from far away plain faces stand in for them: each in the place of the full one, and never both within FROM
  const F = await import('../public/nature/seoulsup-far.js'), { appendSite } = await import('../public/nature/kit.js'), N2 = await import('../public/nature/seoulsup.js'), plain = F.sites(null, 5460, 2400, 900);
  for (const [k, full] of [['gateball', 'gateball'], ['turf', 'turf'], ['basket', 'basket'], ['skate', 'skate'], ['square', 'square'], ['walk', 'horses'], ['shade', 'shade'], ['stage', 'stage']]) { const p = plain.find(q => q.k === k), q = one(full); assert.ok(p && Math.hypot(p.x - q.x, p.z - q.z) < .1, 'plain ' + k); }
  { // trees of the skate park: three on the floor, rows round it outside the floor, off the ramps and the paths, planted once
    const { SKATE } = N2, c = Math.cos(SKATE.yaw), t = Math.sin(SKATE.yaw), g = plain.filter(q => q.k === 'grove'), job = { s: g[0], m: F }, full = { s: one('skate'), m: N2 }, B = (await import('../public/nature/index.js')).beginSite, env = { H: heightAt, free: () => true };
    assert.equal(g.length, 1); for (const j of [job, full]) { B(j, env); for (const _ of j.gen); } assert.equal(job.out.crowns.length, SKATE.trees.length); assert.equal(full.out.crowns.length, 0, 'no tree twice');
    const { decodeChunk } = await import('../src/chunk-format.js'), b = readFileSync('public/chunks/c_11_4.bin'), ways = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads, sides = { s: 0, n: 0, e: 0, w: 0 };
    SKATE.trees.forEach(([u, v], i) => { const x = SKATE.x + c * u + t * v, z = SKATE.z - t * u + c * v; if (i > 2) { assert.ok(Math.abs(u) > 31.3 || Math.abs(v) > 19.2, 'tree on the floor'); sides[Math.abs(u) > 31.3 ? u > 0 ? 'e' : 'w' : v > 0 ? 's' : 'n']++; }
      for (const w of ways) for (let k = 2; k < w.pts.length; k += 2) assert.ok(segDist(x, z, { ax: w.pts[k - 2], az: w.pts[k - 1], bx: w.pts[k], bz: w.pts[k + 1] }) > w.w / 2 + .5, 'tree on a path ' + [u, v]); });
    assert.ok(Object.values(sides).every(n => n > 5), JSON.stringify(sides));
  }
  assert.equal(plain.filter(q => /^tank/.test(q.k)).length, TANKS.length);
  assert.ok(F.FROM < N2.R, 'no gap between the full and the plain ones');
  const shown = d => { const big = []; appendSite([], big, 'a', { R: F.R, F: F.FINE, from: F.FROM, own: true, far: { n: 3 }, near: { n: 0 } }, d, false); return big.length; }; assert.deepEqual([0, F.FROM - 1, F.FROM + 1, F.R - 1, F.R + 1].map(shown), [0, 0, 1, 1, 0]);
  // the open air stage lies in a hollow: level in front, the seats climb away from it, the path behind it is higher as well
  const sg = one('stage'), SH = (u, v) => heightAt(sg.x + Math.cos(sg.yaw) * u + Math.sin(sg.yaw) * v, sg.z - Math.sin(sg.yaw) * u + Math.cos(sg.yaw) * v), floor = SH(0, 0);
  assert.ok(wide(sg.x, sg.z, 4) < .3, 'the court of the stage is level'); assert.ok(SH(-27, 0) - floor > 1.5 && SH(-18, 0) > floor + .4 && SH(-27, 0) > SH(-18, 0) + .5, 'the seats climb: ' + [0, -12, -18, -27].map(u => SH(u, 0).toFixed(1)));
  assert.ok(SH(20, 0) > floor + .4, 'higher ground behind the stage');
  assert.ok(one('stage') && one('seats') && one('horses') && one('herd'), 'stage, seats and racehorses');
  assert.ok(sown.every(([x, z]) => Math.hypot(x - 5565.8, z - 2532.5) > 9), 'no tree on the stage');
  // the tent stage at the west end of the family lawn: no house in it, clear of the paths, no tree under the cloth, a stage to stand on, and a close wood round the lawn
  const { TENT, cloth } = await import('../public/nature/seoulsup-tent.js'), { decodeChunk } = await import('../src/chunk-format.js'), { isHiddenFootprint } = await import('../scripts/lib/carriageway-buildings.mjs'), { sculpt } = await import('../public/nature/kit.js'), { beginSite } = await import('../public/nature/index.js');
  const cb = readFileSync('public/chunks/c_10_4.bin'), chunk = decodeChunk(cb.buffer.slice(cb.byteOffset, cb.byteOffset + cb.length)), tu = (x, z) => { const p = x - TENT.x, q = z - TENT.z, c = Math.cos(TENT.yaw), t = Math.sin(TENT.yaw); return [p * c - q * t, p * t + q * c]; };
  for (const b of chunk.buildings) if (!isHiddenFootprint(b.pts)) for (let i = 0; i < b.pts.length; i += 2) { const [u, v] = tu(b.pts[i], b.pts[i + 1]); assert.ok(Math.abs(u) > 9 || Math.abs(v) > TENT.half, 'a house in the tent'); }
  assert.ok(sown.every(([x, z]) => { const [u, v] = tu(x, z); return Math.abs(u) > 9 || Math.abs(v) > TENT.half; }), 'no tree under the tent');
  const job = { s: { ...TENT, k: 'tent' }, m: N2 }; beginSite(job, { H: heightAt, free: () => true }); for (const _ of job.gen);
  for (const w of chunk.roads) for (let i = 2; i < w.pts.length; i += 2) { const s = { ax: w.pts[i - 2], az: w.pts[i - 1], bx: w.pts[i], bz: w.pts[i + 1] }; for (const o of job.out.coll) assert.ok(segDist((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, s) > w.w / 2 + (o.x1 - o.x0) / 2, 'a leg of the tent on a path'); for (const u of [TENT.u0, TENT.u1]) for (const v of [-TENT.w, 0, TENT.w]) { const c = Math.cos(TENT.yaw), t = Math.sin(TENT.yaw); assert.ok(segDist(TENT.x + c * u + t * v, TENT.z - t * u + c * v, s) > w.w / 2, 'the stage on a path'); } }
  assert.equal(job.out.ways.length, 2, 'stage and steps can be walked'); assert.ok(job.out.far.tris + job.out.near.tris < 2600 && cloth(sculpt(), 2, 2).tris < 260);
  const skin = cloth(sculpt(), 4, 5).done(); let top = 0; for (let i = 0; i < skin.n; i++) top = Math.max(top, skin.p[i * 3 + 1]); assert.ok(top > 7.5 && top < 9, 'peak ' + top);
  assert.ok(plain.some(q => q.k === 'tent') && sites(0, TENT.x, TENT.z, 5).some(q => q.k === 'tent'));
  let belt = 0, near = 0; for (let a = 0; a < 6.28; a += .05) for (const r of [80, 90, 100]) { const c = cover(5440 + Math.cos(a) * r, 2392 + Math.sin(a) * r); near++; if (c === 1) belt++; } assert.ok(belt / near > .3, 'woods round the lawn ' + (belt / near).toFixed(2));
  for (const [x, z] of TANKS) assert.notEqual(cover(x, z), 3, 'a settling tank is no lake');
}
console.log('[PASS] Seoul Forest bridges, approaches, paths and guards');

{ // houses known from photographs, and the white letters: built, finite, solid, in budget, each with a key of its own
  const { sculpt } = await import('../public/nature/kit.js'), H = await import('../public/nature/seoulsup-halls.js'), F = await import('../public/nature/seoulsup.js');
  const make = (m, s, bare) => { const solids = [], out = { far: sculpt(), near: sculpt(), text() {}, path() {}, crown() {}, solid(...a) { assert.ok(a.every(Number.isFinite), s.k); solids.push(a); } };
    for (const _ of m.build(s, { H: (x, z) => 15 + .02 * (x - s.x) - .03 * (z - s.z), bare }, out)); const n = out.far.tris + out.near.tris; for (const g of [out.far.done(), out.near.done()]) assert.ok(!g.p || [...g.p].every(Number.isFinite), s.k); return { n, solids }; };
  const halls = H.sites(null, 5500, 2750, 1500); assert.equal(halls.length, 7); assert.equal(new Set(halls.map(s => s.k)).size, 7);
  for (const bare of [true, false]) for (const s of halls) { const { n, solids } = make(H, s, bare); assert.ok(n > 80 && n < 2600, `${s.k}: ${n}`); assert.ok(solids.length >= 6, s.k); }
  const signs = F.sites(null, 5500, 2600, 1500).filter(s => s.k.startsWith('letters')); assert.equal(signs.length, 3); assert.equal(new Set(signs.map(s => s.k)).size, 3);
  for (const s of signs) assert.ok(make(F, s, true).solids.length >= 9);
  const { readFileSync: read } = await import('node:fs'), hidden = JSON.parse(read(new URL('../scripts/lib/seoul-new-estates.json', import.meta.url), 'utf8')).hide; // no block of the city stands in them any more
  for (const [k, x, z] of [['10,4', 5282.5, 2414.3], ['11,6', 5717.7, 3112.3], ['11,6', 5743.6, 3110.2]]) assert.ok(hidden[k].some(([a, b]) => Math.hypot(a - x, b - z) < 4), `${k} ${x},${z}`);
  console.log('[PASS] Seoul Forest: community centre, toilets, waterworks museum, shelters and three name signs');
}
