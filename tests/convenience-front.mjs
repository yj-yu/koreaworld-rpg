// node tests/convenience-front.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { parseGlbGeometries } from '../src/glb-lite.js';

const name = 'seoul-convenience-front';
const read = file => fs.readFileSync(new URL('../public/' + file, import.meta.url));
const catalog = JSON.parse(read('data/rooftop-props-meta.json'));
const slot = catalog.files.indexOf(name);
assert.equal(slot, JSON.parse(read('chunks/bake-meta.json')).names.indexOf(name));
assert.ok(JSON.parse(read('chunks/bake_4_7.json')).some(row => row[0] === slot), 'Gangnam storefront placement');
assert.ok(JSON.parse(read('data/city-interact.json')).slots.some(([key, action]) => key === name && action === 'conv'));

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
