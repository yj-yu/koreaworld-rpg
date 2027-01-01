import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { crownOf } from '../public/grounds/shore/body.js';
import { NOTE, decode } from '../public/grounds/shore/format.js';
import { piecesOf } from '../public/grounds/shore/pieces.js';
import { walk } from '../public/grounds/shore/walk.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { readShore } from '../scripts/lib/grounds/shore/water.mjs';

// Feed both kinds of way into the actual standing-height query.
function floors(site, legacy = false) {
  const solids = createSolids();
  const out = {
    coll: [], ways: [],
    path(x, z, y, yaw, P, hw) {
      const fx = Math.cos(yaw), fz = -Math.sin(yaw);
      for (const { t, parts } of strip(P, hw, 0)) this.ways.push([parts, x + fx * t, y, z + fz * t, fx, fz]);
    },
  };
  for (const p of piecesOf(site)) walk(legacy ? { ...p, exactFloor: false } : p, out);
  for (const [parts, ...at] of out.ways) solids.move(solids.add(parts), ...at);
  return {
    solids, coll: out.coll,
    top(x, z) {
      let best = -Infinity;
      for (const b of solids.list) best = Math.max(best, solids.topOf(b, x, z, Infinity));
      return best;
    },
  };
}

const ramp = {
  kind: 'deck', k: 'ramp', faces: ['none', 'none'], open: [0], notes: 0, water: 0,
  stations: [[-9998, -2050, -10002, -2050, 1], [-9988, -2000, -10006, -2000, 3]],
};
const now = floors(ramp), before = floors(ramp, true);
assert.equal(now.solids.list.length, 3);
assert.equal(before.top(-9989, -2001), -Infinity);
assert(Math.abs(now.top(-9989, -2001) - 2.96) < 1e-8);
assert.equal(now.top(-9988, -2001), -Infinity, 'off the taper');
assert.equal(now.top(-9997, -1999.99), -Infinity, 'no floor past the end');
assert.deepEqual(now.coll, before.coll, 'same rails');
for (const p of piecesOf(ramp).slice(1)) {
  const [x, z, right, , y] = p.stations[0];
  for (const t of [.01, .5, .99]) assert(Math.abs(now.top(x + t * (right - x), z) - y) < 1e-7, 'joint');
}
for (const b of [...now.solids.list]) now.solids.remove(b);
assert.equal(now.top(-9989, -2001), -Infinity, 'gone on unload');

const modified = attrs => ({ ...ramp, pieces: null, ...attrs });
assert.equal(floors(modified({ notes: NOTE.bare })).solids.list.length, 0);
for (const site of [
  modified({ faces: ['stone', 'none'] }),
  modified({ stations: [...ramp.stations, [-9997, -1999, -9998, -2003, 3]] }),
  modified({ stations: [...ramp.stations, [-9991, -1990, -10006, -1997, 5]] }),
]) {
  assert(piecesOf(site).every(p => !p.exactFloor), 'keep the entire run on the centre path');
  assert.deepEqual(floors(site).solids.list, floors(site, true).solids.list);
}

// Independent reference: the two triangles of each rendered cap, before
// subdivision into nearby pieces. Barycentric heights also check ramps.
const cross = (a, b, c) => (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
function onFace(a, b, c, point, y) {
  const area = cross(a, b, c);
  const u = cross(b, c, point) / area, v = cross(c, a, point) / area;
  const w = 1 - u - v;
  return Math.min(u, v, w) >= -1e-7 && Math.abs(a[1] * u + b[1] * v + c[1] * w - y) < .021;
}
function onDeck(crown, point, y) {
  for (let i = 1; i < crown.length; i++) {
    const a = crown[i - 1], b = crown[i];
    if (onFace(a.left, b.left, b.right, point, y) || onFace(a.left, b.right, a.right, point, y)) return true;
  }
  return false;
}

const read = name => readFileSync(new URL('../public/data/grounds/' + name, import.meta.url));
const terrain = readShore();
const tiles = JSON.parse(read('index.json')).groups.shore;
const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
const waterTiles = new Set();
let runs = 0, checks = 0, gained = 0, improved = 0, overWater = 0, ways = 0, ramps = 0;
for (let j = 0; j < tiles.length; j += 2) {
  const file = tileName('shore', tiles[j], tiles[j + 1]);
  for (const row of decodeTile(read(file))) {
    const s = decode(row, tiles[j] * TILE + row[0] / 10, tiles[j + 1] * TILE + row[1] / 10);
    if (!s.stations || !piecesOf(s)[0].exactFloor) continue;
    runs++;
    const old = floors(s, true), next = floors(s), crown = crownOf(s);
    assert.equal(next.solids.list.length, old.solids.list.length, s.k);
    for (const b of next.solids.list) {
      assert.equal(b.parts.length, 1);
      const part = b.parts[0];
      ways++;
      if (part.rise) ramps++;
      for (const [u, v] of part.pts) {
        const x = b.x + u * b.fz + v * b.fx - s.x;
        const z = b.z - u * b.fx + v * b.fz - s.z;
        const y = b.y + (part.rise ? (v - part.rise[0]) * part.rise[3] / (part.rise[2] - part.rise[0]) : 0);
        assert(onDeck(crown, [x, y, z], y), s.k + ' corner beyond rendered cap');
      }
    }
    let better = false, wet = false;
    for (let i = 1; i < crown.length; i++) {
      const a = crown[i - 1], b = crown[i];
      for (const t of [.25, .5, .75]) {
        const l = mix(a.left, b.left, t), r = mix(a.right, b.right, t);
        const width = Math.hypot(l[0] - r[0], l[2] - r[2]);
        if (width < 2.4) continue;
        for (const u of [1 / width, 1 - 1 / width]) {
          const point = mix(l, r, u);
          const x = point[0] + s.x, z = point[2] + s.z;
          const y = next.top(x, z);
          assert(onDeck(crown, point, y), s.k + ' lost footing');
          checks++;
          if (onDeck(crown, point, old.top(x, z))) continue;
          better = true;
          gained++;
          if (terrain.wet(x, z) && terrain.height(x, z) < y - .5) wet = true;
        }
      }
    }
    if (better) improved++;
    if (wet) { overWater++; waterTiles.add(file); }
  }
}
assert(runs > 3800 && checks > 85000 && ramps > 2000);
assert(improved > 1500 && overWater > 1450 && waterTiles.size > 140);
console.log('[PASS] shore footing', { runs, checks, gained, improved, overWater, tiles: waterTiles.size, ways, ramps });
