// node tests/convenience-front.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { coversSign, keepTileRows, storeIndex } from '../scripts/lib/convenience-clearance.mjs';
import { streetPropsNear } from '../public/interact/city-interact.js';
import { validateBytes } from 'gltf-validator';
import { parseGlbGeometries } from '../src/glb-lite.js';

const name = 'seoul-convenience-front';
const read = file => fs.readFileSync(new URL('../public/' + file, import.meta.url));
const catalog = JSON.parse(read('data/rooftop-props-meta.json'));
const slot = catalog.files.indexOf(name);
// Terrain refits change tile order. A relocated or missing prop must
// still stop the write even when the two arrays have the same length.
{
  const shop = [slot, 3400.2, 32.2, -2540.6, .31], sign = [5, 3300.3, 28, -2600, -.8], post = [7, 3100, 29, -2780, 2];
  const label = [...shop, 'west'], next = [...shop, 'east'];
  const source = [label, sign, next, post], tile = [post, shop, shop, sign], blocked = new Set([label, next]);
  assert.deepEqual(keepTileRows(source, tile, blocked, '3_-3'), [post, sign]);
  assert.deepEqual(keepTileRows(source, tile, new Set(), '3_-3'), tile);
  assert.throws(() => keepTileRows(source, tile, new Set([next]), '3_-3'), /Ambiguous/);
  for (const bad of [[post, shop, sign], [post, shop, post, sign], [post, shop, shop.with(2, 33), sign]])
    assert.throws(() => keepTileRows(source, bad, blocked, '3_-3'), /Outdated/);
}
assert.equal(slot, JSON.parse(read('chunks/bake-meta.json')).names.indexOf(name));
// Seoul's stores stand in the drawn shop fronts under their own names, never as a model across them (tests/glued-fronts.mjs).
assert.ok(JSON.parse(read('data/city-interact.json')).slots.some(([key, action]) => key === name && action === 'conv'));

// Across the zero line a board on the same wall still covers this
// store. A different wall, an upper floor and a clear bay stay available.
const one = [slot, -.5, 10, 0, 0], other = [slot, 12, 10, 0, 0], door = [17, -.5, 10, 0, 0];
const board = [ [0,0,0,0,0,0,0,1,1,0], 2.5, .9, .65, 13.2, 13.85, 1 ];
assert.ok(coversSign(one, board));
assert.ok(!coversSign([slot, -.5, 10, 0, Math.PI], board));
assert.ok(!coversSign([slot, -.5, 10, 1, 0], board));
assert.ok(!coversSign([slot, -.5, 9, 0, 0], board));
assert.ok(!coversSign([slot, -.5, 10, 0, 0, .5], board));
assert.ok(!coversSign(one, [...board.slice(0, 6), 2]));
// Gangnam, 9,15. The restaurant board clears the roof by 8 cm, but its glass leaf is behind a display window.
{
  const wall = [0, 0, 10, 14.2, 14.12, 28, 0, 1, 1, 0, 13.2, {}, 1];
  wall[18] = 0;
  const sign = [wall, 5.47, .77, .62, 13.51, 14.13, 1], uv = [11, 4112, 14, 4112];
  const store = [slot, 6.6, 10, 0, 0], next = [slot, 3.3, 10, 0, 0];
  assert.deepEqual([...storeIndex([store, next], slot)([sign], undefined, uv)], [store]);
  assert.equal(coversSign(next, sign, [10, 4112, 13, 4112]), true, 'door on the other side of the bay');
  assert.equal(coversSign(store, sign), false, 'no known shop window');
  assert.equal(coversSign(store, [...sign.slice(0, 6), 2], uv), false);
  wall[11].porch = [6.6, .2, .5];
  assert.equal(coversSign(store, sign, uv), false, 'main entrance, no shop door');
}
const rows = [one, other, door], blocked = storeIndex(rows, slot)([board, board]);
assert.deepEqual([...blocked], [one]);
const kept = rows.filter(r => !blocked.has(r));
assert.deepEqual(kept, [other, door]);
const near = (rows, x) => {
  const stores = rows.filter(r => r[0] === slot), out = [];
  const array = stores.flatMap(([, x, y, z]) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  const props = { name, visible: true, count: stores.length, instanceMatrix: { array } };
  streetPropsNear(JSON.parse(read('data/city-interact.json')).slots, n => n === name ? props : null, x, 0, out, 12, 10);
  return out;
};
assert.equal(near(rows, -.5)[0].kind, 'conv');
assert.deepEqual(near(kept, -.5), [], 'no stale shop action');
assert.deepEqual(near(kept, 12), near(rows, 12), 'the next shop keeps its entrance');

const bytes = read('models/' + name + '.glb');
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages));
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
assert.equal(gltf.meshes.length, 1);
assert.equal(gltf.meshes[0].primitives.length, 1, 'glb-lite consumes only one primitive per mesh');
assert.equal(gltf.textures?.length || 0, 0);
const { Asset: geo } = parseGlbGeometries(Uint8Array.from(bytes).buffer);
const { position, color, normal } = geo.attributes;
assert.equal(position.count, normal.count);
assert.equal(position.count, color.count);
// design-principle/static-assets/README.md: big and complex prop, standard 3,000, detailed 6,000, far 900 triangles
assert.ok(geo.index.count <= 3000 * 3, 'over the standard budget');
for (const [v, cap] of [['-hi', 6000], ['-far', 900]]) {
  const b = read('models/' + name + v + '.glb'), g = parseGlbGeometries(Uint8Array.from(b).buffer).Asset;
  assert.equal((await validateBytes(b)).issues.numErrors, 0);
  assert.ok(g.index.count <= cap * 3, name + v + ' over budget');
  g.computeBoundingBox(); geo.computeBoundingBox();
  assert.ok(g.boundingBox.min.distanceTo(geo.boundingBox.min) < .06 && g.boundingBox.max.distanceTo(geo.boundingBox.max) < .06, 'the versions share one outline');
}
const [, , depth, halfWidth] = catalog.fac.find(row => row[0] === slot);
geo.computeBoundingBox();
const { min, max } = geo.boundingBox;
assert.ok(min.x >= -halfWidth && max.x <= halfWidth && max.z <= Math.min(depth, 1.211), 'sidewalk envelope');
assert.ok(min.y <= -.39 && max.y <= 3.44, 'graded floor or upper storey clearance');

// Check the light channels in linear vertex colours, as consumed by the
// shared instancer material. Verify that all three glyphs face the street.
const glyphs = [0, 0, 0], coolers = [new Set(), new Set()];
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
  const r = color.getX(i), g = color.getY(i), b = color.getZ(i);
  assert.ok(Number.isFinite(x+y+z+r+g+b));
  assert.ok(y < .8 || r-Math.max(g, b) < .6, 'red obstruction light on storefront');
  assert.ok(g-Math.max(r, b) < .5, 'signal light on storefront');
  if (Math.abs(x) < .93 && y > 2.8 && y < 3.33 && z > .58 && b >= .94 && r >= .8) {
    assert.ok(normal.getZ(i) > .99, 'reversed fascia lettering');
    glyphs[Math.sign(Math.round(x/.62))+1]++;
  }
  if (Math.abs(x) > .8 && z > .18 && r >= .86 &&
      g >= .74 && g <= .86 && b >= .52 && b <= .68) {
    coolers[Number(x > 0)].add(y);
  }
}
assert.ok(glyphs.every(n => n >= 12), 'missing backlit Korean lettering');
// The lit back of the shelves is one panel a side, from below the lowest shelf to above the top one
assert.ok(coolers.every(rows => Math.min(...rows) < .45 && Math.max(...rows) > 1.7), 'shelf lighting lost');
// rooftops.js (GOODS) finds the goods by the planes they stand in and lights them at night: they must stay in front of the lit panel there
const goods = fs.readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8').match(/const GOODS = `([^`]*)`/)[1];
const planes = [...goods.matchAll(/abs\(z-([\d.]+)\),([\d.]+)\)/g)].map(m => [+m[1], +m[2]]);
// least vertices: the far version has one plate per shelf, 2 windows x 4 shelves x 4 corners
for (const [v, least] of [['', 500], ['-hi', 1000], ['-far', 32]]) {
  const { position: p, normal: n } = parseGlbGeometries(Uint8Array.from(read('models/' + name + v + '.glb')).buffer).Asset.attributes;
  let lit = 0, back = 0;
  for (let i = 0; i < p.count; i++) if (n.getZ(i) > .999 && Math.abs(p.getX(i)) > .97 && Math.abs(p.getX(i)) < 2.55) {
    const at = z => Math.abs(p.getZ(i) - z[0]) < z[1];
    if (at([.19, .0015])) back++; else if (planes.some(at)) lit++;
  }
  assert.ok(lit >= least && back >= 8, name + v + ' goods left the planes the night light knows: ' + lit + ', ' + back);
}
console.log({ bytes: bytes.length, vertices: position.count, triangles: geo.index.count / 3, glyphs });
geo.dispose();
