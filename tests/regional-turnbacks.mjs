// node tests/regional-turnbacks.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalCity } from './helpers/regional-city.mjs';
import { mkEdge, turnOf } from '../src/traffic/road-graph.js';

function road(u, v, pts) {
  const e = mkEdge(u, u, v, 3, 8, Float32Array.from(pts));
  e.kr = 1;
  return e;
}
const approach = road(1, 2, [-30, 0, 0, 0]);
const right = road(2, 3, [0, 0, -25, 8]);
const left = road(2, 4, [0, 0, -25, -8]);
assert.equal(turnOf(approach, left), 1);
assert.equal(turnOf(approach, right), 2);
assert.equal(turnOf(approach, road(2, 5, [0, 0, -25, 1])), 1, 'near U-turn');
assert.equal(turnOf(approach, road(2, 6, [0, 0, -1, .2, 20, 0])), 0, 'short kink');
assert.equal(turnOf(approach, road(7, 8, [0, 0, -25, 8])), 0, 'lookahead beyond next street');
assert.equal(turnOf(approach, null), 0);
right.kr = 0;
assert.equal(turnOf(approach, right), 0);
right.kr = 1;
right.ring = 15;
assert.equal(turnOf(approach, right), 0);
right.ring = 0;
approach.laneRoutes = [[right, 0]];
assert.equal(turnOf(approach, right), 0, 'explicit lane continuation wins');
approach.laneRoutes = undefined;
approach.krExit = left;
assert.equal(turnOf(approach, left), 2, 'motorway exit wins');

// Use both actual approaches and exits, not artificial endpoint pairs.
// With single-segment roads the full bearing gives an independent oracle.
const { origin: O } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const project = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const city = await regionalCity();
let lefts = 0, rights = 0, forward = 0;
const sites = new Set();
try {
  for (const [town, lat, lon] of [
    ['동성로'], ['둔산'], ['강릉'], ['서면'], ['삼산'], ['상무'],
    ['정선', 37.3807, 128.6609], ['무주', 36.0068, 127.6607],
    ['해남', 34.573, 126.599], ['담양', 35.321, 126.989], ['평창', 37.37, 128.39],
  ]) {
    await city.go(lat ? project(lat, lon) : town);
    const { edges, nodes } = city.graph;
    const local = e => e.kr && !e.ow && !e.ring && e.c > 0 && e.L >= 10 && e.pts.length === 4;
    const bearing = e => Math.atan2(e.pts[3] - e.pts[1], e.pts[2] - e.pts[0]);
    for (const e of city.edges()) {
      if (!local(e) || e.laneRoutes || e.krExit || e.krMerge || e.slipRight != null) continue;
      for (const id of nodes[e.v][3]) {
        const n = edges[id];
        if (!local(n) || n.dead || n.v === e.u || n === e.krMain) continue;
        let angle = (bearing(n) - bearing(e)) * 180 / Math.PI;
        if (angle > 180) angle -= 360;
        if (angle < -180) angle += 360;
        if (Math.abs(angle) < 20) {
          assert.equal(turnOf(e, n), 0);
          forward++;
        }
        if (Math.abs(angle) < 157 || Math.abs(angle) > 173) continue;
        const turn = turnOf(e, n);
        assert.equal(turn, angle < 0 ? 1 : 2, town + ' ' + angle + ' degrees');
        if (turn === 1) lefts++; else rights++;
        sites.add(town);
      }
    }
  }
} finally { city.close(); }
console.log('Regional driving turns', { lefts, rights, forward, towns: sites.size });
assert.ok(lefts > 0 && rights > 0 && forward > 100 && sites.size >= 3);
