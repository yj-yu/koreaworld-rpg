import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { surveyedPorts, landing } from '../scripts/regional-services/surveyed-ports.mjs';
import { distinctApproaches, interiorSamples } from '../scripts/regional-services/port-approaches.mjs';
import { openWorld } from '../scripts/regional-services/island-world.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { findPorts } from '../public/app-ext/regional/ports.js';
import { plan } from '../public/nav/nav.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';
import { arrivalLevels, canLeave, settleArrival } from '../src/arrival.js';

test('road interiors skip bridges, degenerate lines, narrow edges and endpoint projections', () => {
  const road = { ax: -7, az: 1, bx: 7, bz: 1, c: 3, half: 2 };
  const points = changes => [...interiorSamples({ ...road, ...changes }, 0, 0, 5)];
  assert.deepEqual(points({}).map(p => p.a), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  assert.deepEqual(points({ ax: 0, az: 5, bx: 0, bz: -5 }).map(p => p.b), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  for (const value of [{ bridge: 1 }, { c: 2 }, { c: 8 }, { half: .4 }, { bx: -7 }]) {
    assert.deepEqual(points(value), []);
  }
});

test('prior pins and competing survey labels have priority over inferred road positions', () => {
  const one = { name: '가항', area: '전남 해남군', a: 0, b: 0 };
  const twin = { ...one, name: '가 선착장', a: 500 };
  const near = { ...one, name: '나항', a: 150 };
  const far = { ...one, area: '전남 신안군', a: 1000 };
  assert.deepEqual(distinctApproaches([one], [twin, near, far], 150), [far]);
  assert.deepEqual(distinctApproaches([], [near, twin, one], 150), []);
  assert.deepEqual(distinctApproaches([], [one, twin, near], 150), []);
});

function safeStep(G, a, b, unit, locate) {
  if (locate(a, b) !== unit || G.coverAt(a, b) === 3) return false;
  const coll = G.streamer.collider;
  if (coll.roadAt(a, b) === -Infinity) return false;
  const p = { x: a, z: b, y: G.surface(a, b) };
  for (let i = 0; i < 3; i++) settleArrival(coll, p, G.surface);
  const [floor, roof] = arrivalLevels(coll, p, G.surface);
  return Math.hypot(a - p.x, b - p.z) < .001 && Number.isFinite(floor) && roof <= floor + .5;
}

function safeRoute(G, path, unit, locate) {
  let y = G.surface(...path[0]);
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], [c, d] = path[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) * 4));
    for (let j = 0; j <= steps; j++) {
      const x = a + (c - a) * j / steps, z = b + (d - b) * j / steps;
      if (!safeStep(G, x, z, unit, locate)) return false;
      const height = G.surface(x, z);
      if (Math.abs(height - y) > .25) return false;
      y = height;
    }
  }
  return true;
}

async function canWalk(G, { a, b, dx, dz, unit }, locate) {
  const length = Math.hypot(dx, dz);
  if (!canLeave(G.streamer.collider, { x: a, z: b, y: G.surface(a, b) }, G.surface)) return false;
  // The planner can stop just before the goal. Require a full 12 m of
  // actual travel, including when aiming one metre beyond the minimum.
  for (const span of [12, -12, 13, -13]) {
    const x = a + span * dx / length, z = b + span * dz / length;
    if (!safeRoute(G, [[a, b], [x, z]], unit, locate)) continue;
    const route = await plan(G, a, b, x, z, { budget: 1e6, cache: false, goalR: 0 });
    if (route.ok && route.pts.length >= 2 && Math.hypot(route.end[0] - a, route.end[1] - b) >= 12 &&
        safeRoute(G, [[a, b], ...route.pts], unit, locate)) return true;
  }
  return false;
}

test('the two Dongam ports stay searchable by their own districts even from the opposite coast', () => {
  const page = JSON.parse(readFileSync('public/app-ext/regional-ports.json'));
  const name = '동암항';
  const locations = page.rows.filter(row => row[0] === name);
  assert.equal(locations.length, 2);
  for (const [town, other] of [['무안군', '통영시'], ['통영시', '무안군']]) {
    const [, x, z] = locations.find(row => page.areas[row[3]].endsWith(other));
    const results = findPorts(page, town + ' ' + name, { pos: { x, z }, romanize });
    assert.equal(results.length, 1);
    assert.ok(results[0][1].includes(town));
    assert.deepEqual(results[0].slice(3), locations.find(row => page.areas[row[3]].endsWith(town)).slice(1, 3));
  }
});

test('additional port approaches stay on the same dry bank and support a real walk', async () => {
  const { catalog, extra } = surveyedPorts();
  assert.deepEqual(catalog, JSON.parse(readFileSync('public/app-ext/regional-ports.json')));
  assert.ok(extra.length >= 13);
  assert.ok(extra.filter(p => p.area.endsWith('군')).length >= 11);
  const locate = boundaryTowns(), world = await openWorld();
  try {
    for (const p of extra) {
      const { name, a, b, x, z, area, unit } = p;
      assert.equal(landing(x, z, area, locate), undefined, name);
      assert.ok(Math.hypot(a - x, b - z) <= 150, name);
      for (const [i, j] of [[0, 0], [-5, 0], [5, 0], [0, -5], [0, 5]]) {
        assert.equal(locate(a + i, b + j), unit, name);
      }
      for (const query of [name, romanize(name), area + ' ' + name, '']) {
        const result = findPorts(catalog, query, { pos: { x: a, z: b }, romanize });
        assert.deepEqual(result[0].slice(2), ['p', a, b], query);
      }
      const G = await world.around(a, b, 170);
      let land = false;
      for (let j = 0; j <= 160; j++) {
        const u = x + (a - x) * j / 160, v = z + (b - z) * j / 160;
        if (G.coverAt(u, v) === 3) assert.ok(!land, name);
        else {
          land = true;
          const at = locate(u, v);
          if (at) assert.equal(at, unit, name);
        }
      }
      assert.ok(await canWalk(G, p, locate), name);
    }
  } finally {
    world.close();
  }
});
