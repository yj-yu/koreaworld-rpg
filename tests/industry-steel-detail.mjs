// Run with the shipped rows. Keep the retired model unique even when another works is added.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLACES } from '../public/industry/places.js';
import { sculptPiece } from '../public/industry/shapes.js';
import { airOf, GLOW, STEAM, LIT } from '../public/industry/air.js';
import { retiredBlast } from '../public/industry/rules.js';
import { moves } from '../public/industry/motion.js';
import { C } from '../public/industry/kit.js';

const limits = { blast: [436, 916, 1960], coke: [66, 478, 1258], sinter: [30, 160, 160] };
const cold = [];
let active = 0;
for (const [id] of PLACES) {
  const { p } = JSON.parse(readFileSync(new URL(`../public/data/industry/${id}.json`, import.meta.url)));
  for (const [kind, , , , ...args] of p) {
    if (!Object.hasOwn(limits, kind)) continue;
    if (kind === 'blast') {
      const retired = retiredBlast(args);
      if (retired) cold.push(id);
      else active++;
      for (const d of [20, 500, 4000]) {
        const air = airOf(kind, args, 1, { plume: 1 }, d).map(e => e[0]);
        assert.equal(air.includes(STEAM), !retired, id);
        assert.equal(air.includes(GLOW), !retired, id);
        assert(air.includes(LIT), 'safety lighting remains on the cold furnace');
      }
    }
    for (const lod of [0, 1, 2]) {
      const g = sculptPiece(kind, args, lod);
      assert(g.n / 3 <= limits[kind][lod] && g.p.every(Number.isFinite), `${id} ${kind} ${lod}`);
      if (kind === 'blast') {
        const hot = C.hot.map(c => Math.round(255 * c ** 2.2));
        let glowing = false;
        for (let i = 0; i < g.n; i++) {
          if (g.k[i * 4 + 1] && hot.every((v, j) => g.c[i * 4 + j] === v)) glowing = true;
        }
        assert.equal(glowing, !retiredBlast(args), 'cast house light agrees with the air effects');
      }
      if (kind === 'coke' && lod) {
        assert.equal(g.runs.length, 1);
        const [[start, end]] = g.runs;
        let span = 0;
        for (let i = start; i < end; i++) {
          assert(g.p[i * 3] > -5.7, 'car clears the gas main');
          span = Math.max(span, Math.abs(g.p[i * 3 + 2]));
        }
        for (let t = 0; t <= 600; t += 10) {
          assert(Math.abs(moves(kind, args, 1, t)[2]) + span <= args[0] / 2, 'car stays on the battery');
        }
      }
    }
  }
}
assert.deepEqual(cold, ['pohang-steel']);
assert.equal(active, 11);
console.log('Steel works: cast house and air agree at all distances, charging cars clear the mains and stay on their rails.');
