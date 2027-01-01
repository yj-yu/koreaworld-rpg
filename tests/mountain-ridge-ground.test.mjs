import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { PEAKS } from '../public/mountains/peaks.js';
import { topOf } from '../public/mountains/top-rule.js';
import { approach, build } from '../public/mountains/approach.js';
import { ridgeLine, SOIL_LIFT, STEP } from '../public/mountains/ridge-line.js';
import { lineOf } from '../public/nature/hill-trails.js';
import { hash } from '../public/nature/kit.js';

test('offset paths meet on either side of a turning point and stop at the last vertex', () => {
  const H = (x, z) => 430 - x * .3 + z * .2;
  const last = [STEP + Math.cos(.6) * STEP, Math.sin(.6) * STEP];
  const points = [[0, 0], [STEP, 0], last];
  const L = ridgeLine(points, H);
  for (const d of [-1.5, -.8, -.3, .3, .8, 1.5]) {
    const a = L.at(STEP - 1e-6, d), b = L.at(STEP + 1e-6, d);
    assert(Math.hypot(...a.map((v, i) => v - b[i])) < 1e-5);
    const [x, y, z, tx, tz] = L.at(STEP, d);
    assert(Math.abs(Math.hypot(tx, tz) - 1) < 1e-9);
    assert(Math.abs(Math.hypot(x - STEP, z) - Math.abs(d)) < 1e-9);
    assert.equal(y, H(x, z) + (Math.abs(d) <= .8 ? SOIL_LIFT : 0));
  }
  assert.deepEqual(L.at(-1), L.at(0));
  assert.deepEqual(L.at(L.len + 1), L.at(L.len));
  assert.equal(L.at(L.len)[0], last[0]);
  assert.equal(L.at(L.len)[2], last[1]);
  // Mapped paths still follow the lifted road mesh.
  assert.equal(lineOf(points, () => 0).at(4)[1], .065);
});

// Record each world-space vertex before the renderer packs the local floats.
// An eight-row run has three strips. The adjoining runs must share all four
// vertices of the boundary cross-section, including the two winding edges.
function soil(site, env) {
  let origin;
  const vertices = new Set();
  const far = {
    at(...xyz) { origin = xyz; return this; },
    mark() {},
    quad(...args) {
      for (const p of args.slice(0, 4)) {
        const [x, y, z] = p.map((v, i) => v + origin[i]);
        assert(Math.abs(y - env.H(x, z) - SOIL_LIFT) < 1e-7);
        vertices.add([x, y, z].map(v => v.toFixed(6)).join(','));
      }
    },
  };
  for (const _ of build(site, env, { far })) { /* complete the incremental builder */ }
  assert.equal(vertices.size, 36);
  return vertices;
}

test('all regional summit approaches join cleanly, including on local elevation patches', () => {
  const raw = readFileSync('public/data/dem-patches.bin');
  const patches = decodeDemPatches(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const surveyed = new Set();
  const stats = { peaks: 0, slopes: 0, seams: 0, oldWidthSteps: 0, samples: 0, oldRaised: 0, oldQueries: 0, queries: 0 };
  for (const p of PEAKS) {
    if (p.marked || p.parts.bare) continue;
    const dem = patches.filter(q => patchHeight([q], p.x, p.z));
    // The base map includes a local DEM for Mani among these approaches.
    // Exercise the remaining sites on reproducible convex slopes instead
    // of treating a flat fixture as a surveyed summit. Heights stay local
    // to this test and never enter the player map.
    const grade = .12 + (stats.peaks % 17) * .015;
    const H = dem.length
      ? (x, z) => patchHeight(dem, x, z)[0]
      : (x, z) => p.ele - grade * Math.hypot(x - p.x, (z - p.z) * .75);
    const env = { H, road: () => null, cover: () => 1 };
    const { x, z } = topOf(H, p);
    const sites = approach({ p, x, z }, env);
    const paths = sites.filter(s => s.t === 'soil');
    assert(paths.length > 1, p.id);
    stats.peaks++;
    if (dem.length) surveyed.add(p.id);
    else stats.slopes++;
    let prev;
    for (const site of paths) {
      const row = soil(site, env);
      if (prev) {
        assert.equal([...row].filter(v => prev.has(v)).length, 4, p.id);
        stats.seams++;
        const key = site.seed + Math.floor((site.a + .01) * 2);
        if ([1, 2].some(d => Math.abs(hash(key - 1, d, 3) - hash(key, d, 3)) * .224 > .01)) stats.oldWidthSteps++;
      }
      prev = row;
      const old = lineOf(site.way.pts, (a, b) => { stats.oldQueries++; return H(a, b); });
      const line = site.way.ridgeLine(site.way.pts, (a, b) => { stats.queries++; return H(a, b); });
      for (let j = 0; j <= 8; j++) for (const side of [-1, -.3, .3, 1]) {
        const s = site.a + (site.b - site.a) * j / 8;
        const width = seed => Math.abs(side) === .3 ? side :
          side * .8 * (1 + .28 * (hash(seed + Math.floor((s + .01) * 2), side < 0 ? 1 : 2, 3) - .5));
        const [a, y, b] = old.at(s, width(site.seed));
        if (y + .02 - H(a, b) > .05) stats.oldRaised++;
        const [u, h, v] = line.at(s, width(site.way.edgeSeed));
        assert.equal(h, H(u, v) + .02);
        stats.samples++;
      }
    }
  }
  console.log({ ...stats, surveyed: [...surveyed] });
  assert(surveyed.has('mani'), 'bundled elevation patch at Manisan');
  // The independent summit pack adds 28 small elevation grids. Verify
  // its full coverage when the integrated game includes those patches.
  if (patches.some(q => q.n === 21 && q.name.endsWith('두타산'))) assert(surveyed.size >= 29);
  assert(stats.peaks >= 90);
  assert.equal(surveyed.size + stats.slopes, stats.peaks);
  assert.equal(stats.samples, (stats.seams + stats.peaks) * 36);
  // A convex ridge already lifts the ground above the old road plane.
  assert(stats.oldRaised > stats.samples / 3);
  assert(stats.oldWidthSteps > stats.seams * .9);
  assert(stats.queries < stats.oldQueries);
});
