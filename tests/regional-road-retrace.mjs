// The regional worker loads each 16 km SKRR pack at reach 25. A dead
// end already joined at the previous bend must not cut that bend again.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { streetGraph, findWay } from '../public/nav/street-graph.js';

const DRIVE = 128;

function graph(roads, reach = 25) {
  return streetGraph([{ regional: true, reach, roads }]);
}

function count(g, a, b) {
  let n = 0;
  const { offsets, targets, flags } = g.out;
  for (let i = offsets[a]; i < offsets[a + 1]; i++) {
    if (targets[i] === b && (flags[i] & DRIVE)) n++;
  }
  return n;
}

test('a two-way rural road keeps the bend in either source direction', () => {
  for (const c of [3, 4]) for (const reverse of [false, true]) {
    const points = [[0,0], [80,0], [90,10]];
    if (reverse) points.reverse();
    const g = graph([[c, 8, ...points.flat()]]);
    assert.deepEqual(g.segs.map(s => s.cut), [null, null]);
    for (const [a,b] of [[0,1],[1,0],[1,2],[2,1]]) assert.equal(count(g,a,b), 1);
    assert.equal(count(g,0,2) + count(g,2,0), 0);
    for (const mode of ['walk','drive']) {
      const path = findWay(g, [5,0], [88,8], { mode });
      assert.deepEqual(path.pts, [[5,0],[80,0],[88,8]]);
    }
  }
});

test('do not generalize to an interior projection, another level, direction or branch', () => {
  const trunk = [4,8,0,0,80,0], tip = [4,8,80,0,90,10];
  const cut = (p, more = []) => graph([trunk,p,...more]).segs[0].cut;
  assert.ok(cut([4,8,80,0,70,10]), 'tip projects inside the previous segment');
  assert.ok(cut([3,8,80,0,90,10]), 'class changes at the bend');
  for (const flags of [1,2,32,50]) assert.ok(cut(Object.assign([...tip],{flags})));
  for (const side of [[4,8,40,5,40,90], [4,8,75,17,75,120]]) {
    assert.ok(cut(tip,[side]), 'another branch uses one of the two arms');
  }
  assert.ok(graph([trunk,[4,8,80,0,85,1]],4).segs[0].cut, 'streamed roads keep local snapping');
});

test('Yeongam and Cheongdo packs retain the last measured approach and one copy of its tip', () => {
  const dir = fileURLToPath(new URL('../public/korea/', import.meta.url));
  for (const [tile, a, b, c] of [
    [[-2,19], [-27407.6,304039.2], [-27437.7,304009.3], [-27460.2,303993.8]],
    [[10,13], [161885.2,217244.4], [161874.8,217232.1], [161852.2,217222]],
  ]) {
    const roads = [];
    for (const chunk of readPacks(dir,tile).values()) for (const r of chunk.roads) {
      roads.push(Object.assign([r.c,8,...r.pts], { flags: r.fl }));
    }
    const g = graph(roads);
    const [i,j,k] = [a,b,c].map(([x,z]) => g.X.findIndex((u,n) => Math.hypot(u-x,g.Z[n]-z) < .01));
    assert.ok(Math.min(i,j,k) >= 0);
    for (const [u,v] of [[i,j],[j,i],[j,k],[k,j]]) assert.equal(count(g,u,v), 1);
    assert.equal(count(g,i,k) + count(g,k,i), 0);
  }
});
