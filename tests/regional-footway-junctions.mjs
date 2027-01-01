// node tests/regional-footway-junctions.mjs
// Reconstruct every shipped survey from its matching road tile. Use the
// original side at each vertex as the reference, irrespective of list order.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeWalks } from '../public/structs/footways/codec.js';
import { handOver } from '../public/structs/footways/page.js';
import { along, prepare, sideAt } from '../public/structs/footways/match.js';
import { walkLayer } from '../public/structs/footways/worker.js';

const clear = () => true, flat = () => 0, cands = [4, 1.8];
const run = (length, width) => [[[0, width, 0, 0], [length, width, 0, 0]]];
const street = (a, b, left, right) => ({ w: 12, P: [[a, 0], [b, 0]], sides: [run(b - a, left), run(b - a, right)] });
const approach = street(0, 30, 0, 5);
const exit = street(30, 100, 3, 0);
const overlap = street(0, 100, 6, 4);
const either = { w: 12 };
for (const list of [[approach, exit], [exit, approach], [overlap, approach, exit]]) {
  const layer = walkLayer(list, flat);
  const forward = [[30, 0], [40, 0], [100, 0]];
  const back = [...forward].reverse();
  for (const [P, i, side] of [[forward, 0, 1], [back, 2, -1]]) {
    assert.equal(layer.band(either, P, i, side, cands, clear), 4);
    assert.equal(layer.end(P, side, i), 3, 'own width at shared endpoint');
    assert.equal(layer.band(either, P, i, -side, cands, clear), 0, 'no invented opposite pavement');
  }
}
{
  const layer = walkLayer([approach, exit], flat);
  const cut = [[30, 0], [35, 0], [46, 0]];
  assert.equal(layer.band(either, cut, 0, 1, cands, clear), 4, 'road shortened at another junction');
  assert.equal(layer.band(either, cut, 0, 1, cands, () => false), 0, 'building still blocks it');
  assert.equal(layer.band({ w: 7 }, cut, 0, 1, cands, clear), undefined, 'different road width');
}

// A short approach doubles back at the first bend. The following long
// segment is better aligned with the tangent used by the mesh builder.
{
  const P = [[3.1, -6.1], [0, 0], [19, -31.5]];
  const survey = prepare({ w: 18, P });
  const len = Math.hypot(15.9, -25.4);
  const [offset, direction] = along(survey, 0, 0, 15.9 / len, -25.4 / len);
  assert.equal(direction, 1);
  assert.equal(offset, survey.S[1]);
  assert.equal(along(survey, 0, 0, -15.9 / len, 25.4 / len)[1], -1);
}

// Two surveyed carriageways diverge and meet again at the same junction.
// Cloned and reversed points must pick the right side regardless of order.
{
  const upper = { w: 12, P: [[0, 0], [30, 5], [60, 0]], sides: [run(70, 4), run(70, 5)] };
  const lower = { w: 12, P: [[0, 0], [30, -5], [60, 0]], sides: [run(70, 6), run(70, 7)] };
  for (const list of [[upper, lower], [lower, upper]]) {
    const layer = walkLayer(list, flat);
    for (const [road, width] of [[upper, 4], [lower, 6]]) {
      for (const reversed of [false, true]) {
        const points = road.P.map(p => p.slice());
        if (reversed) points.reverse();
        for (const i of [0, 2]) {
          layer.band(either, points, i, 1, cands, clear);
          assert.equal(layer.end([points[i]], 1, 0), width + Number(reversed));
        }
      }
    }
  }
}

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const directory = 'data/regional-footways/';
const { packs } = JSON.parse(read(directory + 'index.json'));
let checked = 0, missing = 0, sharp = 0;
for (const name of packs) {
  const [gx, gz] = name.split('_').map(Number);
  const u8 = inflateRawSync(read('korea/r_' + name + '.bin'));
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  for (const [slot, cell] of decodeWalks(read(directory + name + '.bin'))) {
    const tx = gx * 32 + (slot & 31), tz = gz * 32 + (slot >> 5);
    const list = handOver(cell, { u8, dv }, tx, tz);
    if (!list) continue; // stale surveys remain disabled
    const layer = walkLayer(list, flat);
    for (const road of list) {
      const survey = prepare(road), { P, S, sides } = survey;
      for (let i = 0; i < P.length; i++) {
        const a = P[i - 1] || P[i], b = P[i + 1] || P[i];
        const x = b[0] - a[0], z = b[1] - a[1], length = Math.hypot(x, z) || 1;
        // A hairpin can fail the worker's direction check even on its own
        // line. Do not lower this threshold to match a crossing road.
        const match = along(survey, ...P[i], x / length, z / length);
        for (const s of [1, -1]) {
          const expected = sideAt(sides[s > 0 ? 0 : 1], S[i]);
          if (!expected) continue;
          if (!match) { sharp++; continue; }
          const cls = layer.band(road, P, i, s, cands, clear);
          if (!expected[0]) {
            assert.equal(cls, 0, 'surveyed gap at ' + P[i]);
            missing++;
          } else {
            const width = layer.end([P[i]], s, 0);
            assert.ok(cls && Math.abs(width - Math.max(1, expected[0])) <= .1,
              'wrong pavement at ' + P[i] + ': ' + width + ' vs ' + expected[0]);
          }
          checked++;
        }
      }
    }
  }
}
assert.ok(checked > 75000 && missing > 100 && sharp < 100);
console.log('Regional footway junctions', { checked, missing, sharp });
