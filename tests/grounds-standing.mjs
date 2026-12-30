// Small things in the open outside Seoul: the rules of the bake on made up places, their states, and every form built on level and rough ground
import assert from 'node:assert/strict';
import { packPoints } from '../public/grounds/format.js';
import { KINDS, NOTE, decodeThing, packThing } from '../public/grounds/standing/format.js';
import { stateOf } from '../public/grounds/standing/fountains.js';
import { lookOut } from '../public/grounds/standing/views.js';
import * as theme from '../public/grounds/standing/theme.js';
import { facing, placer } from '../scripts/lib/grounds/standing/across.mjs';
import { nearest } from '../scripts/lib/grounds/standing/bollards.mjs';
import { openingAt } from '../scripts/lib/grounds/standing/gates.mjs';
import { createSquares } from '../scripts/lib/grounds/standing/squares.mjs';
import { directionOf } from '../scripts/lib/grounds/standing/views.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';
import { LANDS, withSolids } from './lib/grounds-shapes.mjs';

const near = (a, b, e = 1e-6, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- rules ----

assert.deepEqual(['E', 'NE', '154', '-60', '80-120', 'N-E', '350-10', '0-360', undefined, 'yes'].map(directionOf), [90, 45, 154, 300, 100, 45, 0, null, null, null]);
for (const [ux, uz] of [[1, 0], [0, 1], [.6, -.8]]) {
  const [x, z] = placer(0, 0, facing(ux, uz))(0, 1);
  near(x, ux);
  near(z, uz);
  const [a, b] = placer(0, 0, facing(ux, uz))(1);
  near(a * ux + b * uz, 0, 1e-9, 'the width lies across the way');
}
{
  const piece = { high: 1.6 };
  const walls = [{ ax: -20, az: 0, bx: -2, bz: 0, free: [false, true], piece }, { ax: 2, az: 0, bx: 20, bz: 0, free: [true, false], piece }];
  const at = openingAt(.5, .3, walls);
  assert(at && Math.abs(at.x) < 1e-9 && at.wide === 3.5 && at.high === 1.6);
  assert.equal(openingAt(8, 0, walls), null, 'a place on the wall is not in its opening');
  assert.equal(openingAt(.5, .3, [walls[0]]), null);
}
{
  const to = nearest([[0, 0], [1.5, 0], [40, 0]], createSquares(), 10);
  assert.deepEqual([to(0, 0), to(1.5, 0), to(40, 0)], [1.5, 1.5, 10]);
}
assert.deepEqual([[15, 12], [120, 12], [120, 23], [120, 9.9], [200, 20.9], [304, 12], [305, 12], [360, 12]].map(t => stateOf(...t)), [0, 2, 1, 1, 2, 2, 0, 0]);

// ---- forms ----

const [X, Z] = [1500, 2500]; // near the middle of the world: the plain numbers of a shape are 32 bits wide
const L = [[-6, -4], [5, -4], [5, 1], [0, 1], [0, 5], [-6, 5]]; // a basin round a corner
const SIZES = {
  leaves: [[2, 0, 1.4], [4.4, 0, 1.8], [8.5, 0, 2.4]], slide: [[4, 0, 1.8], [9, 0, 2.5]], chain: [[3, 0, .8], [6, 0, .8]], bar: [[3, 0, 1], [6, 0, 1]], wicket: [[.9, 0, 1.2], [1.8, 0, 2]],
  arm: [[3, .3, 1], [7, .3, 1]], limit: [[3.4, .2, 1.8], [13, .2, 4.7]], bollards: [[0, .1, .85], [3, .1, .6], [24, .1, 1]],
  toilet: [[2.6, 1.6, 2.6], [4.6, 3.4, 3], [6.4, 4.2, 3], [16, 11, 4.5], [3.4, 9, 3]], cabin: [[1.2, 1.2, 2.3], [2.5, 1.3, 2.3]],
  bins: [[.9, .7, 1.6]], rack: [[2.6, .9, 1.5]], station: [[3, 1.6, 2.4], [9, 3, 2.4]],
  deck: [[5.4, 3.6, 1.2], [9, 6, 1.2]], board: [[1.7, .4, 1.2]], pavilion: [[3.6, 3.6, 1.2]], rail: [[4.5, .3, 1.2]],
  basin: [[4.8, 4.8, 2.2], [1.2, 1.2, 1.4], [11, 9, 3, L]], pavement: [[4.8, 4.8, 2.2], [11, 9, 3, L]],
  tap: [[.5, .5, 1]], spring: [[2, 1.3, 1]], hydrant: [[.4, .4, .75]],
};
const own = withSolids(theme);
const most = {};
const DAYS = [[15, 12], [150, 12], [150, 3]];
for (const [where, H] of Object.entries(LANDS)) {
  const env = await testEnv({ H });
  for (const kind of KINDS) {
    for (const [wide, deep, high, outline] of SIZES[kind]) {
      const states = kind === 'basin' || kind === 'pavement' ? DAYS : [DAYS[0]];
      for (const notes of ['leaves', 'slide', 'chain', 'bar', 'wicket', 'arm'].includes(kind) ? [0, NOTE.open, NOTE.wall, NOTE.booth] : [0]) {
        for (const look of [0, 1, 2, 3, 5, 6, 8, 11, 14, 15]) {
          const shape = outline ? packPoints(outline.map(([u, v]) => [X + u, Z + v]), X, Z) : [];
          const site = decodeThing([0, 0, ...packThing({ kind, yaw: outline ? 0 : look, wide, deep: notes === NOTE.wall ? .3 : deep, high, look, notes, outline: shape })], X, Z);
          assert.deepEqual([site.kind, site.wide, site.high, site.look, site.notes], [kind, wide, high, look, notes]);
          for (const [day, hour] of states) {
            theme.sites({ near: () => [site] }, X + 100, Z, 170, { day, hour });
            const label = `${kind} ${wide} m, look ${look}, notes ${notes}, day ${day}, ${where}`;
            const a = checkSite(own, site, env, { high: high + 8, deep: 5 });
            most[kind] = a.tris.map((n, i) => Math.max(n, most[kind]?.[i] || 0));
            assert(a.tris[0] > 0, `${label}: nothing there`);
            a.shapes.forEach((g, i) => assert(outward(g) > .995, `${label}: ${outward(g)} of ${i ? 'near' : 'far'} look out`));
            if (kind !== 'pavement' && notes !== NOTE.wall) assert(own.colls.length + a.solids.length > 0, `${label}: one can walk through it`);
          }
        }
      }
    }
  }
}

// ---- open ways, arms and views ----

const env = await testEnv({ H: LANDS.level });
for (const kind of ['leaves', 'slide', 'wicket', 'chain', 'bar', 'arm', 'limit']) {
  const wide = 4;
  const site = decodeThing([0, 0, ...packThing({ kind, yaw: 0, wide, high: 2.5, look: 3, notes: NOTE.open })], X, Z);
  site.up = true;
  const a = buildSite(own, site, env);
  for (const c of own.colls) assert(c.x1 < X - wide / 2 + .15 || c.x0 > X + wide / 2 - .15, `${kind}: something solid in an open way`);
  for (const [x, , r] of a.solids) assert(Math.abs(x - X) + r >= wide / 2 && Math.abs(x - X) - r > wide / 2 - .15, `${kind}: a post in an open way`);
  for (const g of a.shapes) {
    for (let i = 0; i < g.p.length; i += 9) { // nothing is drawn across it either, below the height of a car
      const tri = [0, 3, 6].map(k => [g.p[i + k] - X, g.p[i + k + 1] - 20]);
      if (Math.max(...tri.map(t => t[1])) < .1 || Math.min(...tri.map(t => t[1])) > 1.8) continue;
      assert(Math.min(...tri.map(t => Math.abs(t[0]))) > wide / 2 - (kind === 'arm' ? .9 : .2), `${kind}: ${tri}`);
    }
  }
}
{
  const site = decodeThing([0, 0, ...packThing({ kind: 'arm', wide: 4, deep: .3, high: 1, look: 1 })], X, Z);
  const store = { near: () => [site] };
  theme.sites(store, X + 60, Z, 170, env);
  assert.deepEqual([site.up, site.version], [false, 0]);
  theme.sites(store, X + 6, Z, 170, env);
  assert.deepEqual([site.up, site.version], [true, 1], 'it goes up for who comes');
}
{
  const site = { x: X, z: Z, yaw: 1, notes: 0 };
  near(Math.sin(lookOut(site, { H: x => -.3 * x })), 1, 1e-9, 'down the slope to the east');
  near(Math.cos(lookOut(site, { H: (x, z) => .3 * z })), -1, 1e-9, 'down the slope to the north');
  assert.equal(lookOut(site, { H: () => 5 }), 1);
  assert.equal(lookOut({ ...site, notes: NOTE.told }, { H: x => -.3 * x }), 1);
}
{
  const site = decodeThing([0, 0, ...packThing({ kind: 'toilet', wide: 5, deep: 4, high: 3, look: 1 })], X, Z);
  assert.deepEqual(buildSite(own, site, await testEnv({ free: () => false })).tris, [0, 0], 'it gives way to what stands there');
}
console.log('[OK] standing things: rules, states and forms; most triangles far and near:', JSON.stringify(most));
