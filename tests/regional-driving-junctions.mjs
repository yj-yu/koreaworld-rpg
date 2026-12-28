// node tests/regional-driving-junctions.mjs
import assert from 'node:assert/strict';
import { regionalWays, noderizeWays } from '../public/traffic-ext/regional.js';

const street = (z, xs = [100, 180]) => ({ c: 3, w: 6, pts: xs.map(x => [x, z]) });
const deck = (x, z) => ({ c: 3, w: 6, bridge: true, f: 3, o: 1, ys: [0, 3], pts: [[x, z], [x, 100]] });

// Both loose tips are in the same 50 m square. Multiple segments of the
// same road must not mask the second insertion, even when the first splits it.
{
  const ways = [
    street(143, [100, 120, 140, 190]),
    deck(131, 142.7),
    { c: 4, w: 5, f: 64, pts: [[123, 143.4], [123, 166]] },
  ];
  const old = structuredClone(ways);
  const [roads, directions] = regionalWays(ways);
  assert.deepEqual(roads[0], [3, 6, 100, 143, 120, 143, 123, 143, 131, 143, 140, 143, 190, 143]);
  assert.deepEqual(roads[1].slice(), [3, 6, 131, 143, 131, 100]);
  assert.deepEqual(roads[1].ys, [0, 3]);
  assert.deepEqual(roads[2].slice(), [4, 5, 123, 143, 123, 166]);
  assert.equal(roads[2].level, -1);
  assert.deepEqual(directions, [0, '1', 0]);
  assert.deepEqual(ways, old, 'streamed rows still belong to the original chunk');
}

// The input order breaks equidistant projection ties. Preserve decimetre rounding.
for (const z of [143.25, 142.75]) {
  const [roads] = regionalWays([street(z), street(286 - z), deck(131, 143)]);
  assert.equal(roads.at(-1)[3], Math.round(z * 10) / 10);
}

// Exact half metre, a 500 m seam, repeated tips and a surveyed motorway
// ramp must never be projected onto the adjacent street.
for (const group of [
  [deck(125, 142.5)],
  [deck(500, 142.8)],
  [deck(125, 142.8), deck(125, 142.8)],
  [{ ...deck(125, 142.8), f: 50, bridge: false }],
]) {
  const [roads] = regionalWays([street(143, [100, 550]), ...group]);
  assert.deepEqual(roads[0], [3, 6, 100, 143, 550, 143]);
  assert.equal(roads[1][3], group[0].pts[0][1]);
}

// Two probes in the adjacent negative square. Keep the closer junction
// and preserve traffic direction even if the same chunk is supplied twice.
{
  const side = [4, 4, -75, -25, -75, -49], first = [3, 6, -95, -52, -60, -52];
  const next = [3, 6, -95, -51, -60, -51];
  const [roads, ow] = noderizeWays([side, first, next, next], ['1', 0, '1', '1']);
  assert.deepEqual(roads[0], [4, 4, -75, -25, -75, -51]);
  assert.deepEqual(roads[2], [3, 6, -95, -51, -75, -51, -60, -51]);
  assert.deepEqual(ow, ['1', 0, '1']);
}
// The streamer supplies private copies and keeps the source metadata as
// opaque direction entries. Earlier snaps must survive later projections.
{
  const source = [
    [3, 6, 10, 31, 140, 31],
    [4, 5, 27, 10, 27, 29],
    [4, 5, 79, 33, 79, 60],
    [4, 5, 121, 10, 121, 30],
    [4, 5, 160, 70, 181, 70],
  ].map(([c, w, ...pts]) => Object.freeze({ c, w, pts: Object.freeze(pts) }));
  const lines = source.map(({ c, w, pts }) => [c, w, ...pts]);
  const expected = noderizeWays(lines, source);
  assert.equal(lines[1].at(-1), 29, 'borrowed geometry stays untouched');
  const [roads, metadata] = noderizeWays(lines, source, undefined, true);
  assert.deepEqual([roads, metadata], expected);
  assert.deepEqual(roads[0], [3, 6, 10, 31, 27, 31, 79, 31, 121, 31, 140, 31]);
  assert.strictEqual(roads[4], lines[4], 'an untouched private line needs no copy');
  metadata.forEach((m, i) => assert.strictEqual(m, source[i]));
}
console.log('Regional driving junctions: deck, tunnel, seam, ramp and duplicate ties passed');
