// Banpo Hangang Park: what stands there (public/nature/banpo.js) and what a visitor does there (public/sights/banpo.js). Run: node tests/sights-banpo.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { setHanRiverData } from '../src/hanriver.js';
import { decodeChunk, fineHeight } from '../src/chunk-format.js';
import { decodeSurfaceTile, sampleTri } from '../src/streamer.js';
import { SKIN } from '../public/nature/surfaces.js';
import { appendSite, sculpt, selectParts } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import * as N from '../public/nature/banpo.js';
import * as S from '../public/sights/banpo.js';

const { hypot, sin, cos, atan2, PI } = Math, at = (mo, d) => Date.UTC(2026, mo - 1, d, 3);
{ // sites: always the same, small, near the ground, and no walking line of the park is blocked
  const L = await N.load(), again = await N.load(); assert.deepEqual(L.map(s => s.k), again.map(s => s.k)); assert.equal(new Set(L.map(s => s.k)).size, L.length); assert.equal(N.sites(L, 0, 0, 200).length, 0); assert.ok(N.sites(L, 1555, 6167, 60).some(s => s.k === 'gate'));
  const ways = [[[1549, 6147.3], [1557.6, 6164.3], [1552.5, 6177.6], [1557, 6189.6], [1571, 6230.1]], [[1663.9, 6119.9], [1679.9, 6102.6], [1685.4, 6089.8], [1687.4, 6074.1], [1687.3, 6060], [1693.6, 6035.4]], [[1455.4, 6207.5], [1468, 6221.4]], [[1488.6, 6201.3], [1478, 6189.6]]], solid = []; let all = 0;
  const env = { H: (x, z) => 5 + .004 * (x - 1600), cover: () => 1, free: () => true, road: () => null, winter: true };
  for (const s of L) {
    const wet = s.kind === 'bridge', out = { far: sculpt(), near: sculpt(), coll: [], ways: [], crown() {}, text() {}, solid(x, z, r, top) { out.coll.push({ pts: [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], top }); }, path(...a) { out.ways.push(a); } }; for (const _ of N.build(s, wet ? { ...env, H: (x, z) => 5 - 3 * Math.max(0, 1 - hypot(x - s.x, z - s.z) / 14) } : env, out));
    const t = out.far.tris + out.near.tris; all += t; assert.ok(t > 90 && t < 2500, `${s.k}: ${t} triangles`); for (const o of [out.far.done(), out.near.done()]) assert.ok(o.p.every(Number.isFinite)); for (const c of out.coll) solid.push([s.k, c]); for (const w of out.ways) assert.ok(strip(w[4], w[5], w[6]).length);
    if (wet) assert.equal(out.ways.length, 1, 'one way over the channel');
  }
  { const s = L.find(s => s.kind === 'bridge'), out = { far: sculpt(), near: sculpt(), text() {}, solid() {}, path() {} }; for (const _ of N.build(s, env, out)); assert.equal(out.far.tris, 0, 'no bridge where the ground has no channel'); }
  const inside = (P, x, z) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
  for (const w of ways) for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1], w[i]], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= l; d += .5) for (const e of [-1, 0, 1]) { const x = a[0] + (b[0] - a[0]) * d / l - (b[1] - a[1]) / l * e, z = a[1] + (b[1] - a[1]) * d / l + (b[0] - a[0]) / l * e; for (const [k, c] of solid) assert.ok(!inside(c.pts, x, z), `${k}: solid on the path at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  console.log(`[PASS] ${L.length} sites, ${all} triangles in all, paths clear`);
}
// At a grazing angle the leaf shader can discard every petal on a
// lengthwise face. Probe the opaque support separately and check for
// flower faces looking toward both ends, on both sides of every span.
function checkBaskets(mesh, open, name, spans) {
  const [a, b, , yaw, profile] = spans[0], u = Math.cos(yaw), v = -Math.sin(yaw);
  const west = name === '서래3교';
  const point = i => {
    const x = mesh.p[i * 3] - a, z = mesh.p[i * 3 + 2] - b;
    return new THREE.Vector3(u * x + v * z, mesh.p[i * 3 + 1], u * z - v * x);
  };
  const petals = [], solid = [];
  for (let i = 0; i < mesh.n; i += 3) {
    if (mesh.k[i * 4 + 2] === SKIN.leaf) {
      const p = point(i);
      const facing = (mesh.v[i * 4] * u + mesh.v[i * 4 + 2] * v) / 127;
      if (Math.abs(facing) > .45) petals.push([p.x, Math.sign(p.z), Math.sign(facing)]);
    } else if (mesh.v[i * 4 + 1] > 120) solid.push([point(i), point(i + 1), point(i + 2)]);
  }
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  ray.direction.set(0, -1, 0);
  for (let i = 1; i < profile.length; i++) {
    const [x, p] = profile[i - 1], [end, q] = profile[i];
    for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        assert.equal(petals.some(([t, e, d]) => t > x + .35 && t < end - .35 && e === side && d === dir), open, name + ' blossoms');
      }
      for (const k of [.1, .5, .9]) {
        const y = p + (q - p) * k + (west ? 1.1 : 1.06);
        ray.origin.set(x + (end - x) * k, y + 1, side * (west ? 1.92 : 2));
        const support = solid.some(t => ray.intersectTriangle(...t, true, hit) && Math.abs(hit.y - y) < .002);
        assert.equal(support, open, name + ' planter support');
      }
    }
  }
}

// The synthetic ditch above could not catch the missing east bridge,
// grass across the channel or the high step onto the island in the west.
{
  const load = f => readFileSync(new URL('../public/' + f, import.meta.url));
  setHanRiverData(JSON.parse(load('data/han-river.json')));
  const tiles = [0, 1].map(x => decodeSurfaceTile(load('chunks/height_' + x + '_6.bin')));
  const H = (x, z) => fineHeight(tiles[Math.floor(x / 1000)], x, z);
  const cover = (x, z, t = tiles[Math.floor(x / 1000)]) => {
    return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
  };
  const bridges = (await N.load()).filter(s => s.kind === 'bridge');
  assert.equal(bridges.length, 3);
  for (const site of bridges) {
    const [a, b, c, d, name] = site.b, spans = [], trees = [];
    const posts = [], signs = [];
    const out = { far: sculpt(), near: sculpt(), text(...p) { signs.push(p); }, solid(...p) { posts.push(p); }, path(...p) { spans.push(p); } };
    out.crown = (...args) => trees.push(args);
    for (const _ of N.build(site, { H, cover, free: () => true }, out)) {}
    assert.equal(spans.length, 1, name + ' not built on the shipped terrain');
    // A seasonal rail may go away and come back while someone stands
    // on the bridge. It must neither replace that walkway nor float
    // on its own when the shared mesh is full.
    const first = N.sites([site], site.x, site.z, N.R);
    assert.deepEqual(first.map(s => s.kind), ['bridge', 'trim']);
    assert.deepEqual(N.sites([site], site.x + site.r + 120, site.z, N.R), [site]);
    assert.equal(first[0].version, undefined);
    for (const open of [false, true]) {
      const siteTrim = { ...first[1], version: open };
      const layer = { far: sculpt(), near: sculpt() };
      for (const _ of N.build(siteTrim, { H, cover }, layer)) {}
      const mesh = layer.near.done();
      assert.equal(layer.far.tris, 0);
      assert.equal(layer.requires, N.id + ':' + site.k);
      assert(mesh.n > 0 && mesh.p.every(Number.isFinite));
      assert.equal(mesh.k.some((k, j) => j % 4 === 2 && k === SKIN.leaf), open);
      checkBaskets(mesh, open, name, spans);
      assert(out.far.tris + out.near.tris + mesh.n / 3 < 2500);
      const parts = [], accepted = [];
      const detail = { R: N.R, F: N.FINE, near: mesh, far: { n: 0 }, requires: layer.requires };
      appendSite(parts, [], siteTrim.k, detail, N.FINE + 1, false);
      assert.equal(parts.length, 0);
      appendSite(parts, [], siteTrim.k, detail, 0, false);
      assert.equal(selectParts(parts, mesh.n, accepted), 0);
      const base = { id: layer.requires, g: { n: out.far.tris * 3 } };
      assert.equal(selectParts([base, ...parts], 7500, accepted), mesh.n + base.g.n);
      assert.equal(accepted.length, 2);
    }
    const [, , , , profile, width] = spans[0];
    const length = hypot(c - a, d - b), u = (c - a) / length, v = (d - b) / length;
    assert(Math.abs(profile.at(-1)[0] - length) < .01);
    for (const [x, z, r] of posts) assert(Math.abs((x - a) * v - (z - b) * u) - r * (Math.abs(u) + Math.abs(v)) > width, name + ' narrow entrance');
    const plates = signs.filter(([label]) => label === '차량진입금지');
    assert.equal(plates.length, name === '서래3교' ? 1 : 0);
    if (plates.length) {
      const [, x, z, nx, nz] = plates[0];
      assert(nx * u + nz * v > .99 && (x - c) * u + (z - d) * v > 0, 'sign must face the park');
      // The path runs island to park. Turn around to enter the bridge.
      assert((x - c) * v - (z - d) * u > width, 'sign must be on the right when approaching from the park');
    }
    assert(trees.length >= 4 && trees.length <= 5, 'a small group by ' + name);
    for (const [pool, x, y, z, h] of trees) {
      assert.equal(pool, 'zelk');
      assert.equal(y, H(x, z));
      assert(y > N.WY + .8 && cover(x, z) !== 3);
      const t = Math.max(0, Math.min(length, (x - a) * u + (z - b) * v));
      assert(hypot(x - a - u * t, z - b - v * t) > width + h * .5, 'tree on deck');
    }
    for (let i = 1; i < profile.length; i++) {
      const [x, y] = profile[i - 1], [end, h] = profile[i];
      assert(Math.abs(h - y) <= .1 * (end - x), name + ' steep deck');
      for (let j = 0; j <= 12; j++) for (const side of [-width, 0, width]) {
        const s = x + j / 12 * (end - x);
        const ground = H(a + u * s - v * side, b + v * s + u * side);
        const step = y + j / 12 * (h - y) - ground;
        assert(step >= 0, name + ' deck clips the bank');
        if (s < .01 || s > length - .01) assert(step < .09, name + ' step at the landing');
        if (s > length * .4 && s < length * .6) assert(ground < N.WY - .25, name + ' blocked channel');
      }
    }
  }
  // Bank furniture was still at the old shore after the channel was cut.
  const park = await import('../public/nature/han-park.js');
  const grid = await park.load({ json: f => JSON.parse(load('data/' + f)) });
  const gear = park.sites(grid, 1040, 6490, 440).filter(({ kind, x, z }) =>
    [0, 1, 5].includes(kind) && x >= 750 && x <= 1330 && z > 6300 && z < 6665);
  for (const kind of [0, 1, 5]) assert(gear.some(s => s.kind === kind));
  // Four searches used to accept the last point, 15 m inland, without
  // testing it. Render each stand and warning at the baked coordinates.
  // A runtime move to a different patch of dry ground would hide a bad bake.
  const safety = gear.filter(s => s.kind < 2);
  for (const [x, z] of [[810, 6630], [980, 6620], [1060, 6570], [1175, 6540]]) {
    assert(safety.some(s => s.kind === 0 && hypot(x - s.x, z - s.z) < 30), 'missing lifebuoy near ' + [x, z]);
  }
  for (const s of safety) {
    const out = { far: sculpt(), near: sculpt(), text() {}, solid() {} };
    const free = (x, z) => hypot(x - s.x, z - s.z) < .01;
    for (const _ of park.build(s, { H, free }, out)) {}
    assert(out.far.tris + out.near.tris > 0, 'unsafe footing at ' + [s.x, s.z]);
  }
  // The same issue affected path signs and seats by the floating
  // islands, and the swing and deck on the Yanghwa bank.
  const east = park.sites(grid, 1530, 6140, 230).filter(s => [2, 3, 5, 6].includes(s.kind));
  const west = park.sites(grid, -6875, 2850, 125).filter(s => [5, 6, 7].includes(s.kind));
  assert.equal(east.filter(s => s.kind === 2).length, 2);
  for (const kind of [3, 5, 6]) assert(east.some(s => s.kind === kind));
  for (const kind of [5, 6, 7]) assert(west.some(s => s.kind === kind));
  const yanghwa = decodeSurfaceTile(load('chunks/height_-7_2.bin'));
  for (const { x, z, kind } of [...gear, ...east, ...west]) {
    const t = x < 0 ? yanghwa : tiles[Math.floor(x / 1000)];
    const r = kind === 7 ? 2 : kind >= 5 ? 1.5 : .5;
    const at = (a, b) => fineHeight(t, a, b) ?? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, a, b, t.cover);
    assert.notEqual(cover(x, z, t), 3, 'blocked bank fitting at ' + [x, z]);
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      assert(at(x + a, z + b) > N.WY, 'submerged bank fitting at ' + [x, z]);
    }
  }
  // A blocked stand may try the neighbouring ground. Even if its
  // coarse cover is dry, refuse the low, flat bed of the channel.
  const stand = gear.find(s => s.kind === 0);
  const trial = { far: sculpt(), near: sculpt(), text() {}, solid() {} };
  const flooded = { H: () => N.WY - .5, free: () => true };
  for (const _ of park.build(stand, flooded, trial)) {}
  assert.equal(trial.far.tris + trial.near.tris, 0);
  // Along the connection between the second bridge and the parallel paths.
  const [a, b, c, d] = [1016.2, 6628.3, 1023.9, 6642.2], len = hypot(c - a, d - b);
  const u = (c - a) / len, v = (d - b) / len;
  for (const side of [-1, 0, 1]) {
    const sample = s => H(a + s * u - side * v, b + s * v + side * u);
    for (let i = 0; i + 1 <= len; i += .25) assert(Math.abs(sample(i + 1) - sample(i)) < .16);
  }
  // Sample the nearest metre vertex. The cycle tint must follow the
  // striped surface, including its bend across the terrain tile seam.
  function paint(x, z) {
    x = Math.round(x);
    z = Math.round(z);
    const tile = tiles[Math.floor(x / 1000)];
    const h = tile.fine.get(Math.floor(x / 50) * 2048 + Math.floor(z / 50));
    const i = z % 50 * 51 + x % 50;
    return h[2601 + (i >> 3)] >> (2 * (i & 7)) & 3;
  }

  // No second strip of asphalt in the grass by the retaining wall
  // or under the adjacent viaduct, on both sides of x = 1000.
  for (const [x, z] of [[890,6688], [912,6683], [924,6680], [940,6702],
    [977,6690], [999,6684], [1000,6684], [1001,6683], [1022,6675], [1040,6669]]) {
    assert.notEqual(paint(x, z), 1, 'road paint outside wall at ' + [x, z]);
  }
  // At the skewed mouth a single high corner can pierce the stone
  // floor even if the centre of the path has the right height.
  for (const s of [0, .25, .5]) for (let i = -17; i <= 17; i++) {
    const d = i / 10, x = 911.9 + .184 * s + .983 * d, z = 6679.1 + .983 * s - .184 * d;
    const gap = 11.2 - H(x, z);
    assert(gap > .02 && gap < .08, 'grass at the tunnel threshold ' + [x, z, gap]);
  }

  // The two paths cross at the west bend and are only metres apart
  // east of it. Check the full width, on both sides of the tile boundary.
  let count = 0;
  for (const tile of ['1_13', '2_13']) {
    const bytes = load('chunks/c_' + tile + '.bin');
    const { roads } = decodeChunk(Uint8Array.from(bytes).buffer);
    // Cross sections of the shared apron. Keep both mapped junctions
    // without a grass sliver between the two paved strips.
    if (tile === '1_13') {
      const strips = roads.filter(r => r.c === 7 && !r.flags &&
        hypot(r.pts[0] - 1000.5, r.pts[1] - 6590) < 1 && r.pts[2] < r.pts[0] && r.pts[3] > r.pts[1]);
      assert.equal(strips.length, 2);
      for (let x = 951; x <= 1000; x += .25) {
        const [a, b] = strips.map(({ pts: p }) => {
          for (let i = 2; i < p.length; i += 2) {
            if (p[i] <= x) return p[i - 1] + (p[i + 1] - p[i - 1]) * (x - p[i - 2]) / (p[i] - p[i - 2]);
          }
        });
        assert(Math.abs(a - b) + .25 < (strips[0].w + strips[1].w) / 2, 'gap at Seorae 2, x=' + x);
      }
    }
    for (const { c, w, flags, pts: p } of roads) {
      if (flags || (c !== 5 && c !== 7)) continue;
      const touches = (x, z) => p.some((v, i) => i % 2 === 0 && hypot(v - x, p[i + 1] - z) < .25);
      if (!touches(995.2, 6650.5) && !touches(1023.9, 6642.2) && !touches(1018.7, 6650.1)) continue;
      count++;
      for (let i = 2; i < p.length; i += 2) {
        const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], length = hypot(dx, dz);
        const u = dx / length, v = dz / length;
        for (let s = 0; s < length; s += .25) {
          const x = p[i - 2] + s * u, z = p[i - 1] + s * v;
          if (x < 834 || x > 1172) continue;
          if (c === 7 && x >= 855 && x <= 1148) {
            assert.equal(paint(x, z), 3, 'missing cycle tint at ' + [x, z]);
            for (const side of [-3, 3]) {
              assert.notEqual(paint(x - v * side, z + u * side), 3, 'second cycle lane at ' + [x, z]);
            }
          }
          const at = (d, side) => H(x + u * d - v * side, z + v * d + u * side);
          assert(Math.abs(at(0, -w / 2) - at(0, w / 2)) < .05 * w, 'tilted path at ' + [x, z]);
          for (const side of [-w / 2, 0, w / 2]) {
            assert(Math.abs(at(.5, side) - at(-.5, side)) < .16, 'step at ' + [x, z]);
          }
        }
      }
    }
  }
  assert.equal(count, 4);
  console.log('[PASS] Seorae, three walkable decks and six landings');
}
{ // beds by month
  assert.ok(N.bloom(5).col[0] > .8 && N.bloom(5).col[2] < .3, 'rape in May'); assert.ok(N.bloom(9).col[2] > .7, 'buckwheat in September'); assert.ok(N.bloom(12).h < .2, 'straw in December');
}
{ // the board tells what the fountain really does, minute by minute
  const src = readFileSync(new URL('../src/hanriver.js', import.meta.url), 'utf8').match(/export function fountainOn\(now, hour, wet\) \{[\s\S]*?\n\}/)[0], real = new Function(src.replace('export function fountainOn', 'return function fountainOn'))();
  for (const [mo, d] of [[1, 5], [3, 14], [3, 15], [5, 20], [6, 1], [7, 20], [9, 30], [10, 31], [11, 1], [12, 24]]) for (let m = 0; m < 1440; m += 3) for (const wet of [false, true]) assert.equal(+!!S.show(at(mo, d), m / 60, wet).on, real(at(mo, d), m / 60, wet), `${mo}/${d} ${m}`);
  assert.deepEqual(S.show(at(5, 20), 13, false), { at: '19:30' }); assert.ok(S.show(at(5, 20), 21.6, false).morrow && S.show(at(10, 31), 22, false).off && S.show(at(12, 24), 20, false).off); assert.equal(S.show(at(7, 1), 21.4, false).at, '21:30');
}
{ // the yacht: days, prices and hours
  assert.deepEqual(S.tour(at(12, 24), 20), { fest: true, price: 20000, open: true }); assert.equal(S.tour(at(12, 25), 20).price, 31000); assert.equal(S.tour(at(12, 26), 20).price, 31000); assert.equal(S.tour(at(12, 28), 20).fest, false); assert.equal(S.tour(at(12, 18), 20).fest, false); assert.ok(!S.tour(at(12, 24), 22).open && !S.tour(at(12, 24), 13.9).open);
  // a plain helmsman gets through every gate and home without touching anything
  const b = { ...S.BERTH, v: 0, gas: .5, rud: 0, roll: 0 }; let i = 0, t = 0, clean = 0; for (; t < 400 && i <= S.GATES.length; t += .05) {
    const home = i === S.GATES.length, [x, z, yaw] = home ? [S.BERTH.x, S.BERTH.z, 0] : S.GATES[i], far = hypot(x - b.x, z - b.z), lead = home ? 0 : Math.min(28, far * .45), w = atan2(x - sin(yaw) * lead - b.x, z - cos(yaw) * lead - b.z), e = atan2(sin(w - b.yaw), cos(w - b.yaw)), [x0, z0] = [b.x, b.z];
    S.sail(b, .05, b.gas < .8 ? 1 : 0, Math.max(-1, Math.min(1, e * 2.5))); if (t > 6 && !(home && far < 45)) assert.ok(!S.barred(b.x, b.z), `barred at ${b.x.toFixed()}, ${b.z.toFixed()} on the way to ${i}`); if (home) { if (far < 22) break; } else { const q = S.through(S.GATES[i], x0, z0, b.x, b.z); if (q) { clean += q > 0; i++; } }
  }
  assert.equal(clean, S.GATES.length, `gates passed, ended at gate ${i}`); assert.ok(t > 80 && t < 240, `${t.toFixed()} s for a round`); console.log(`[PASS] yacht: ${clean} gates in ${t.toFixed()} s`);
  for (const f of [true, false]) { const s = sculpt(), m = S.shape(s, f); assert.ok(m.end / 3 < 2500 && m.hull < m.end); assert.ok(s.done().p.every(Number.isFinite)); }
  assert.equal(S.through([0, 0, 0], 2, -1, 2, 1), 1); assert.equal(S.through([0, 0, 0], 12, -1, 12, 1), -1); assert.equal(S.through([0, 0, 0], 2, 1, 2, -1), 0);
}
{ // the run: out to the middle, back again; off the bridge it is over
  const q = { leg: 0, t: 0 }, ev = []; let s = S.RUN.from; for (let i = 0; i < 4000; i++) { s += q.leg ? -.4 : .4; const e = S.pace(q, .1, s, 1, true); if (e) ev.push(e); if (e === 'done') break; } assert.deepEqual(ev, ['turn', 'done']); assert.ok(Math.abs(q.t - 210) < 1); assert.equal(S.pace({ leg: 0, t: 0 }, .1, 300, 20, true), 'out'); assert.equal(S.pace({ leg: 0, t: 0 }, .1, 300, 0, false), 'out');
}
{ // seats: on the round platform, on the timber decks, on the stone rows, nowhere else
  assert.equal(S.seatNear(N.DISC.x + 13, N.DISC.z).kind, 'disc'); assert.equal(S.seatNear(1722, 6111).kind, 'deck'); assert.equal(S.seatNear(1600, 6100), null); const a = 16 * PI / 180, r = S.seatNear(N.STANDS.x + 33 * cos(a), N.STANDS.z + 33 * sin(a)); assert.equal(r.kind, 'row'); assert.ok(hypot(r.x - N.STANDS.x, r.z - N.STANDS.z) < 34);
}
{ // the module as the game runs it: pays or stays ashore, sails, comes home; nothing left behind
  let won = 25000, said = [], T = { BufferGeometry: class { attributes = {}; setAttribute(k, v) { this.attributes[k] = v; } setDrawRange(a, b) { this.range = b; } dispose() {} }, BufferAttribute: class { constructor(a) { this.array = a; } setUsage() {} clearUpdateRanges() {} addUpdateRange() {} }, Sphere: class {}, Vector3: class {}, MeshLambertMaterial: class { dispose() {} }, Mesh: class { constructor(g) { this.geometry = g; this.rotation = { set(...a) { this.v = a; } }; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; } removeFromParent() { kids.delete(this); } } };
  const kids = new Set(), pos = { x: 1423, y: 4.05, z: 6072, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, st = { pos, mode: 'walk', seat: null, camDist: 7, camYaw: 0, camPitch: 0, yaw: 0, lastMouse: 0 }, g = { THREE: T, keys: new Set(), st, heightAt: () => 5, coverAt: () => 3, weather: {}, ensureQuests: async () => ({ addWon(n) { won += n; } }) };
  globalThis.document = { createElement: () => ({ style: {}, setAttribute() {}, remove() {} }), body: { append() {} } }; const sv = {};
  const ctx = { G: () => g, scene: { add: m => kids.add(m), getObjectByName: () => null }, sculpt, tr: (s, o) => o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k]) : s, say: s => said.push(s), cue() {}, save: () => sv, keep() {}, xp() {}, get st() { return st; }, get P() { return pos; }, get foot() { return st.mode === 'walk' && !st.seat; }, hour: 20, async pay(n) { if (won < n) return false; won -= n; return true; } };
  const M = await S.create(ctx); M.act.force({ now: at(12, 24), hour: 20 }); M.tick(.6, pos); assert.equal(kids.size, 1); const out = []; M.near(pos.x, pos.z, out); const c = out.find(o => /루돌프/.test(o.label)); assert.ok(c); await c.run(); assert.equal(won, 5000); assert.ok(M.ride && st.seat);
  for (let i = 0; i < 100; i++) assert.equal(st.seat(.05), true); assert.ok(hypot(pos.x - 1416.6, pos.z - 6069.5) > 8, 'the boat moves'); const mine = []; M.near(pos.x, pos.z, mine); assert.equal(mine.length, 1); mine[0].run(); assert.ok(!M.ride && !st.seat && st.camDist === 7); assert.deepEqual([pos.x, pos.z], [1423, 6072]);
  await M.act.board(); assert.ok(!M.ride, 'no money, no trip'); M.act.force({ now: at(12, 24), hour: 9 }); won = 1e6; await M.act.board(); assert.ok(!M.ride && won === 1e6, 'closed in the morning'); M.leave(); assert.equal(kids.size, 0);
  // An ordinary tour and the winter boat use the same helm. Drive the live
  // seat with each of the clips that used to leave a hand under the chin.
  g.THREE = THREE;
  ctx.scene = new THREE.Scene();
  const trip = await S.create(ctx), inverse = new THREE.Matrix4();
  for (const [rig, scale, seed, mo] of [['man', 1, 2166136261, 7], ['woman', .94, 14, 12], ['heavy man in a puffer', 1.11, 1, 12], ['child', 1, 4, 7]]) {
    const actor = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig, scale, seed });
    g.getPerson = () => actor.obj;
    const atJoint = n => actor.joints[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inverse);
    // Recover the grasp centre from the original rest pose, in wrist coordinates.
    const hand = (side, k) => {
      const { bones, marks } = rigs[rig], bone = n => bones[n + '.' + side];
      const p = n => new THREE.Vector3(...bone(n).p);
      const along = p('Middle2').sub(p('Wrist')), normal = along.clone().cross(p('Index2').sub(p('Pinky2'))).normalize();
      const grip = along.multiplyScalar(.98).addScaledVector(normal, k * .03 * marks.size).applyQuaternion(new THREE.Quaternion(...bone('Wrist').q).invert());
      return actor.joints['Wrist.' + side].localToWorld(grip).applyMatrix4(inverse);
    };
    trip.act.force({ now: at(mo, 24), hour: 20 });
    trip.tick(.6, pos);
    await trip.act.board();
    const job = st.seat.doing;
    assert.equal(job.do, 'steer');
    const { mesh } = trip, p = mesh.geometry.attributes.position, { wheel } = S.shape(sculpt(), mo === 12);
    const centre = p.getX(wheel);
    for (let i = 0; i < wheel; i++) {
      if (Math.abs(p.getX(i)) >= .6 || p.getY(i) < 1.1 || p.getY(i) > 1.79) continue;
      assert.ok(p.getZ(i) < -1.4 || p.getZ(i) > -.9, 'open footwell in front of the seat');
    }
    let last = null;
    for (const key of ['', 'KeyA', 'KeyD']) {
      g.keys.clear();
      g.keys.add('KeyW');
      if (key) g.keys.add(key);
      for (let i = 0; i < (key ? 45 : 121); i++) {
        assert.equal(st.seat(1 / 30), true);
        actor.acts.start(job.do, { arg: job.arg });
        actor.step(1 / 30, 0, null, { sit: true, st: { seatHeight: job.sit } });
      }
      mesh.updateMatrixWorld();
      inverse.copy(mesh.matrixWorld).invert();
      const hands = [hand('L', 1), hand('R', -1)];
      for (const [i, side] of ['L', 'R'].entries()) {
        const { x, y, z } = hands[i], dy = y - 1.886, dz = z + .84;
        assert.ok(Math.abs(hypot(x + .28, dy, dz) - .184) < .003 && Math.abs(dz - dy * .04 / .18) < .003, rig + ' grasps the tilted rim');
        const knee = atJoint('LowerLeg.' + side), toe = atJoint('Toe.' + side);
        assert.ok(knee.y < atJoint('Hips').y + .08 && knee.z < -.94, 'knees clear of the panel');
        const height = toe.y - (.9936 + .0216 * (toe.z + 2.4));
        assert.ok(height > .04 && height < .09 && toe.z < -.90, 'toe above the sloping deck');
      }
      const spoke = p.getX(wheel);
      if (last != null) {
        const sign = key === 'KeyA' ? -1 : 1;
        assert.ok((hands[0].y - hands[1].y) * sign > .1 && (spoke - last) * sign > .005, 'hands and spoke turn together');
      }
      last = spoke;
    }
    g.keys.clear();
    trip.act.ashore(false);
    assert.equal(st.seat, null);
    assert.equal(p.getX(wheel), centre, 'wheel centred on return');
    actor.acts.stop(job.do);
    for (let i = 0; i < 20; i++) actor.step(1 / 30);
    assert.equal(actor.acts.active().length, 0);
    actor.dispose();
  }
  trip.dispose();
  assert.equal(ctx.scene.children.length, 0);
}
const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); if (!('🔁 반환점! 이제 남쪽으로 돌아가세요.' in dict)) console.log('note: English of /tmp/i18n/banpo.json not merged yet');
console.log('[PASS] sights-banpo');
