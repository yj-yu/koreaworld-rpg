import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { regionalWays } from '../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-base.js';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { samnangjin, myeongchon } from '../scripts/lib/southern-bridges.mjs';
import { jindo } from '../scripts/lib/jindo-bridge.mjs';
import { kimDaejung, dongbaek } from '../scripts/lib/coastal-crossings.mjs';

const root = fileURLToPath(new URL('../public/korea/', import.meta.url));

function asWay({ c, w10, fl, pts }) {
  const vertices = [];
  for (let i = 0; i < pts.length; i += 2) vertices.push(pts.slice(i, i + 2));
  return { c, w: w10 / 10, f: fl, o: !!(fl & RFLAG_ONEWAY), bridge: !!(fl & RFLAG_BRIDGE), pts: vertices };
}

// Include the approach streets so the regional splitter sees the same
// T junctions as traffic. The road reader stores a line under one owner.
function roadNetwork({ index, anchors, fresh }, extraCells = []) {
  const tiles = readPacks(root, index), ways = [];
  const near = new Set(extraCells);
  for (const [key] of [...anchors, ...fresh]) {
    const [x, z] = key.split(',').map(Number);
    for (let i = x - 1; i <= x + 1; i++) {
      for (let j = z - 1; j <= z + 1; j++) near.add(i + ',' + j);
    }
  }
  for (const key of near) for (const r of tiles.get(key)?.roads ?? []) ways.push(asWay(r));
  const [lines, directions] = regionalWays(ways);
  const { nodes, edges } = buildRoadGraph(lines, null, null, directions, null, { arms: 1 });
  const find = ([x, z]) => {
    const n = nodes.findIndex(([a, b]) => Math.hypot(x - a, z - b) < .5);
    assert.notEqual(n, -1, 'No junction at ' + [x, z]);
    return n;
  };
  return { tiles, edges, find };
}

function check(name, spec, low, high, deckCount) {
  const { tiles, edges, find } = roadNetwork(spec);
  const routed = new Set();
  let decks = 0;
  for (const [key, r] of spec.fresh) {
    assert.deepEqual(tiles.get(key).roads.filter(p => p.pts.join() === r.pts.join()), [r]);
    if (r.fl & RFLAG_BRIDGE) decks++;
  }
  // The graph collapses the straight, two-valent cell seam at Samnangjin.
  // Verify the resulting shore-to-shore edge, with no midpoint junction.
  const spans = spec === samnangjin
    ? [[spec.anchors[0][1], spec.anchors[1][1]]]
    : spec.fresh.map(([,r]) => [r.pts, r.pts.slice(-2)]);
  for (const [start,end] of spans) {
    const a = find(start), b = find(end);
    const forward = edges.filter(e => e.u === a && e.v === b);
    const reverse = edges.filter(e => e.v === a && e.u === b);
    const divided = spec === jindo;
    assert.equal(forward.length, 1, name + ' missing or duplicated forward edge');
    assert.equal(reverse.length, divided ? 0 : 1, name + ' return direction');
    for (const e of [...forward, ...reverse]) {
      assert.equal(e.ow, Number(divided));
      routed.add(e);
    }
  }
  assert.equal(decks, deckCount);
  const [first, last] = spec.anchors.map(([, p]) => find(p));
  for (const [from, to] of [[first, last], [last, first]]) {
    assert.ok(edges.some(e => e.v === from && !routed.has(e)), name + ' disconnected entry');
    assert.ok(edges.some(e => e.u === to && !routed.has(e)), name + ' disconnected exit');
    const seen = new Map([[from, 0]]);
    for (const [node, d] of seen) {
      for (const e of routed) if (e.u === node && !seen.has(e.v)) seen.set(e.v, d + e.L);
    }
    const d = seen.get(to);
    assert.ok(d >= low && d <= high, name + ' crossing distance ' + d);
    console.log(name, from, to, d.toFixed(1) + ' m');
  }
}

check('Jindo', jindo, 730, 790, 2);
check('Kim Dae-jung', kimDaejung, 1000, 1050, 2);
check('Dongbaek', dongbaek, 1430, 1460, 3);
check('Samnangjin', samnangjin, 530, 540, 2);
check('Myeongchon', myeongchon, 480, 500, 1);

// Continue past the last deck joint to both arms of the elevated approach.
// Reaching only the first independent span leaves coaches on a dead end.
{
  const { edges, find } = roadNetwork(dongbaek);
  const north = find(dongbaek.anchors[0][1]);
  const junction = find([-24002.9,174517.7]);
  const arms = [[-23994.1,174519.7],[-24052.7,174542.7]].map(find);
  for (const arm of arms) {
    for (const [from,to] of [[north,arm],[arm,north]]) {
      const reached = new Set([from]);
      for (const u of reached) for (const e of edges) if (e.u === u) reached.add(e.v);
      assert.ok(reached.has(to) && reached.has(junction), 'Dongbaek bridge to Gunsan approach');
    }
  }
}

// Follow the Bang-eojin approach beyond the cell seam. The bridge can
// pass its deck checks even with a break in the width taper to the east.
{
  const { edges, find } = roadNetwork(myeongchon, ['421,448']);
  const south = find(myeongchon.anchors[0][1]);
  const east = find([210987.2,224309.3]);
  for (const [from,to] of [[south,east],[east,south]]) {
    const reached = new Set([from]);
    for (const u of reached) {
      for (const e of edges) if (e.u === u && !e.dead && e.c === 2) reached.add(e.v);
    }
    assert.ok(reached.has(to), 'Myeongchon bridge to Bang-eojin arterial');
  }
}
