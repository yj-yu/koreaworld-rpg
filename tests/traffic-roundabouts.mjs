import assert from 'node:assert/strict';
import manifest from '../public/chunks/manifest.json' with { type: 'json' };
import traffic from '../public/data/traffic-meta.json' with { type: 'json' };
import tunnels from '../public/data/tunnel-roads.json' with { type: 'json' };
import links from '../public/data/road-links.json' with { type: 'json' };
import side from '../public/data/side-roads.json' with { type: 'json' };
import { setTrafficMeta } from '../src/props/streetlights.js';
import { buildRoadGraph, markCirculating, turnOf, viaductEdges } from '../src/traffic/index.js';

const deck = { c: 0, w: 10, o: 1, pts: [[0, 0], [10, 0], [20, 0]], ys: [10, 11, 12] };
const [forward, wrongWay] = viaductEdges(deck);
assert.equal(wrongWay, undefined);
assert.equal(forward.ow, 1);
assert.equal(turnOf(forward, forward), 0, 'negative graph IDs must not signal a U-turn');
const both = viaductEdges({ ...deck, o: 0 });
assert.equal(both.length, 2);
assert.deepEqual([...both[1].ys], [12, 11, 10]);
assert.equal(both[1].dx0, -1);

const { mapRoads, mapOW, mapW } = manifest;
const complete=mapRoads.concat(tunnels,links.roads,side.roads);
const directions=mapOW+'0'.repeat(tunnels.length)+links.ow+side.ow;
const base=traffic.roundabouts.filter(a=>a.slice(2).every(([i])=>i<mapRoads.length));
assert.equal(traffic.roundabouts.length,base.length+1);
const primary=buildRoadGraph(mapRoads, [], [], mapOW, mapW);
const full=buildRoadGraph(complete, [], [], directions, mapW);
setTrafficMeta(traffic);
for(const [{edges,nodes},roads,ow,rings] of [
  [primary,mapRoads,mapOW,base],
  [full,complete,directions,traffic.roundabouts],
]) {
  const scene = buildRoadGraph(roads, [], [], ow, mapW);
  assert.deepEqual(scene.edges.filter(e => e.ring).map(e => [e.u,e.v,e.len]),
    edges.filter(e => e.ring).map(e => [e.u,e.v,e.len]), 'scene and offline graph use identical arcs');
  const seen = new Set(), entries = new Set(edges.filter(e => !e.ring).map(e => e.v));
  let count = 0, merges = 0, exits = 0;
  for (const first of edges) {
    if (!first.ring || seen.has(first)) continue;
    let e = first, incoming = false, outgoing = false, area = 0;
    do {
      assert.ok(!seen.has(e), 'no repeated arc before closing');
      seen.add(e);
      assert.equal(e.ow, 1);
      const p = e.pts;
      for (let j = 2; j < p.length; j += 2) area += p[j - 2] * p[j + 1] - p[j] * p[j - 1];
      const next = nodes[e.v][3].map(i => edges[i]);
      incoming ||= entries.has(e.u);
      outgoing ||= next.some(n => !n.ring);
      const arcs = next.filter(n => n.ring);
      assert.equal(arcs.length, 1);
      assert.equal(turnOf(e, arcs[0]), 0);
      for (const n of next) if (!n.ring) {
        assert.equal(turnOf(e, n), 2, 'signal right even at a tangent exit');
        exits++;
      }
      const nx = arcs[0], occupied = new Set(), speed = Math.min(8.33, Math.sqrt(2 * e.ring));
      if (entries.has(nx.v) && nx.L < 2 * speed + 3) {
        // 4.6 m sedan, centre 0.3 m before the arc boundary. Do not lose priority for a frame.
        const ag = { edge: e, nf: e, nx, len: 4.6, motion: [e.L - .3, speed] };
        markCirculating(ag, occupied);
        assert.ok(occupied.has(e.v) && occupied.has(nx.v), 'yield across a short arc ' + nx.id);
        occupied.clear();
        markCirculating({ ...ag, motion: [e.L - .3, 0] }, occupied);
        assert.ok(!occupied.has(nx.v), 'stopped car must not reserve the next merge');
        markCirculating({ ...ag, nf: null }, occupied);
        assert.ok(!occupied.has(nx.v), 'ignore stale plans');
        const exit = next.find(n => !n.ring);
        if (exit) {
          markCirculating({ ...ag, nx: exit }, occupied);
          assert.ok(!occupied.has(nx.v), 'release a bypassed entry');
        }
        merges++;
      }
      e = arcs[0];
    } while (e !== first);
    assert.ok(area < 0 && incoming && outgoing, 'counterclockwise ring with entry and exit');
    count++;
  }
  assert.ok(merges >= 6 && exits >= 16);
  assert.equal(count, rings.length);
  assert.ok(count >= 9);
  assert.equal(seen.size, rings.reduce((n, r) => n + r.length - 2, 0));
  console.log('PASS', count, 'roundabouts,', seen.size, 'arcs, deck direction and turns');
}
const {edges,nodes}=primary;
assert.equal(buildRoadGraph([[1, 8, 0, 0, 50, 0]]).edges.length, 2);

// A pair of circles must have a path back to a road outside the pair.
// The northbound carriageway is split between two worker tiles.
const link = edges.find(e=>e.pts[0]===5056 && e.pts[1]===1660 && nodes[e.v].ring);
assert.ok(link && nodes[link.u].ring);
const reachesRoad = origin => {
  const visit = new Set([origin]);
  for (const id of visit) for (const ix of nodes[id][3]) {
    const e=edges[ix];
    if (nodes[e.v].ring) visit.add(e.v);
    else if (nodes[e.v][3].some(j=>edges[j].v!==id)) return e;
  }
};
for (const v of [link.u,link.v]) {
  const exit=reachesRoad(v);
  assert.ok(exit?.ow && exit.L>180 && exit.L<205,'the two circles only feed each other');
  assert.ok(edges.filter(e=>e.ri===-4||e.ri===-3).every(e=>e.id<exit.id), 'do not renumber restored links');
  const p=exit.pts;
  assert.ok(Math.hypot(p[0]-5040.3,p[1]-1578.3)<.1);
  assert.ok(Math.hypot(p.at(-2)-4992.6,p.at(-1)-1395.2)<.1);
  assert.ok(!nodes[exit.v][3].some(i=>edges[i].v===exit.u),'do not add the wrong way');
}
