// Trees next to buildings (src/tree-walls.js): out of the walls, one step back, crowns pruned to fit.
// Run: node tests/tree-walls.mjs
import assert from 'node:assert/strict';
import { clearOfSignals, crownFit, fitTreesToWalls, wallAt } from '../src/tree-walls.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';

const box = (x0, z0, x1, z1, more) => ({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, z0, x1, z1, ...more });
const tree = (x, z, h = 10) => [h * .6, 0, -h * .8, 0, 0, h, 0, 0, h * .8, 0, h * .6, 0, x, 0, z, 1];
const run = (trees, walls) => { const a = new Float32Array(trees.flat()), g = fitTreesToWalls(a, walls); let r; while (!(r = g.next()).done); return [a, r.value]; };
const rows = a => Array.from({ length: a.length / 16 }, (_, i) => ({ x: a[i * 16 + 12], z: a[i * 16 + 14], w: Math.hypot(a[i * 16], a[i * 16 + 2]), h: a[i * 16 + 5] }));

assert.deepEqual(wallAt(-3, 5, box(0, 0, 10, 10).pts).map(v => +v.toFixed(3)), [3, -1, 0]);
assert.equal(wallAt(2, 5, box(0, 0, 10, 10).pts)[0], -2);

// Inside goes, too close steps back to 1.6 m, near is pruned, far and free ones keep every byte.
const [, fitted] = run([tree(5, 5), tree(-.4, 5), tree(-3, 5), tree(-5.5, 5), tree(-60, 5)], [box(0, 0, 10, 10)]);
const [close, near, far, free] = rows(fitted);
assert.equal(rows(fitted).length, 4);
assert.ok(Math.abs(close.x + 1.6) < 1e-5 && close.z === 5 && Math.abs(close.w - 5) < 1e-5, 'half width at least');
assert.ok(Math.abs(near.w * .47 - 3) < 1e-5 && near.h === 10, 'the crown ends at the wall and keeps its height');
assert.deepEqual([...fitted.subarray(32, 64)], [...new Float32Array([tree(-5.5, 5), tree(-60, 5)].flat())]);
assert.equal(far.x, -5.5); assert.equal(free.x, -60);

// No room between two buildings, and nothing to do without buildings or for roof and ledge pieces.
assert.equal(rows(run([tree(.5, 5)], [box(-20, 0, 0, 10), box(1.2, 0, 20, 10)])[1]).length, 0);
const [a, same] = run([tree(5, 5)], []); assert.equal(a, same);
assert.equal(rows(run([tree(5, 5)], [box(0, 0, 10, 10, { ledge: 1 })])[1]).length, 1);
assert.equal(crownFit(9, 4), 1); assert.equal(crownFit(.1, 4), .5);

// A city tile can carry just one or two trees. The short list and the
// full spatial index must agree, including a second lookup in a tight gap.
{
  const walls = [box(-20, 0, -16, 16), box(-13.5, 0, -4, 16), box(16, 0, 25, 12)];
  const trunks = [
    tree(-15.8, 5), tree(-12, 2), tree(15.9, 5), tree(12, 4),
    tree(-16.1, 15), tree(-9, 16), tree(22, -1), tree(-109, 11),
  ];
  assert.equal(run(trunks.slice(0, 1), walls)[1].length, 0, 'stepping back still leaves a trunk in the gap');
  const filler = tree(90, 90);
  for (let n = 1; n <= trunks.length; n++) {
    const few = trunks.slice(0, n), extra = 9 - n;
    const compact = run(few, walls)[1];
    const indexed = run(few.concat(Array(extra).fill(filler)), walls)[1];
    assert.deepEqual(compact, indexed.slice(0, -16 * extra));
  }
}

// Boulevard trees: the same places as without walls 3 m behind them, only narrower on that side of the street.
const street = blds => placeBoulevardTrees({ roads: [{ c: 1, w: 20, pts: [[0, 0], [200, 0]] }], blds, cx: 100, cz: 0, R: 200, heightAt: () => 0, coverAt: () => 0 });
const open = street([]), walled = street([box(-10, 14.4, 210, 30)]);
assert.ok(open.length > 10 && open.every(t => !t.w));
assert.deepEqual(walled.map(t => [t.x, t.z]), open.map(t => [t.x, t.z]));
assert.ok(walled.every(t => t.z < 0 ? !t.w : t.w >= .5 && t.w < 1));
assert.deepEqual(clearOfSignals([{ x: 1, z: 0 }, { x: 9, z: 0 }, { x: 21, z: 0 }], [{ x: 10, z: 0 }]).map(t => t.x), [21], 'signal masts and their name plates stay in view');
console.log('[PASS] trees next to walls: dropped inside, stepped back, crowns pruned');
