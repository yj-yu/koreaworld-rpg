// node tests/myeongdong-cathedral.mjs
// Check the packed GLB as it reaches the game, including material colours
// and the independent emission UV that raw Blender renders cannot verify.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const data = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
const { meta, specs } = JSON.parse(data('data/landmarks-meta.json'));
const site = meta.find(entry => entry.id === 'myeongdong-cathedral');
const spec = specs.MYEONGDONG_SPEC;
assert.equal(site.glb, 'models/heroes/myeongdong-cathedral.glb');
assert.equal(site.ry, spec.ry, 'visual and collision headings must agree');
// Four collision volumes in the site's own frame, like the model: nave, transept, choir with its apse, tower.
assert.deepEqual(site.coll.map(c => c.h), [23, 23, 23, 47]);
const choir = site.coll[2].pts, reach = Math.min(...choir.map(p => p[1]));
assert.ok(choir.length === 8 && reach > spec.choir[2]-1.3 && reach < spec.choir[2]+.3, 'the choir ends in half a decagon');
const bytes = data(site.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
const scene = root.listScenes()[0];
const { min, max } = getBounds(scene);
assert.ok(Math.abs(min[1]+1.5) < .01, 'foundation skirt');
assert.ok(Math.abs(max[1]-47) < .01, 'spire and cross');
assert.ok(Math.abs(min[2]-(spec.choir[2]-.5)) < .3, 'choir plinth, or the foot of an apse buttress');
assert.ok(max[2] > spec.tower[3] && max[2] < spec.tower[3]+2.1, 'entrance steps');
assert.equal(root.listAnimations().length, 0);
assert.ok(root.listTextures().every(t => t.getImage().length && !t.getURI()), 'all tiles are embedded');

const primitives = root.listMeshes().flatMap(m => m.listPrimitives());
assert.ok(primitives.length <= 6);
const byName = name => primitives.find(p => p.getMaterial().getName() === name);
const brick = byName('Brickwork');
const wash = byName('Night_Glow_Brick_Wash');
const glazing = byName('Night_Glow_Grisaille');
assert.ok(brick.getMaterial().getBaseColorTexture());
assert.equal(wash.getMaterial().getBaseColorTexture(), brick.getMaterial().getBaseColorTexture());
assert.ok(wash.getAttribute('TEXCOORD_1'));
assert.equal(wash.getMaterial().getEmissiveTextureInfo().getTexCoord(), 1);
assert.notEqual(wash.getMaterial().getEmissiveTexture(), wash.getMaterial().getBaseColorTexture());
assert.ok(glazing.getMaterial().getEmissiveTexture());
assert.ok(glazing.getMaterial().getEmissiveFactor()[0] > .1);
assert.ok(byName('Night_Glow_Dials').getMaterial().getEmissiveFactor()[0] > .5);
const colors = brick.getAttribute('COLOR_0');
let reds = 0, greys = 0;
for (let i = 0; i < colors.getCount(); ++i) {
  const [r, g, b] = colors.getElement(i, []);
  if (r > g*2 && g > b) reds++;
  if (r < .55 && Math.abs(r-g) < .055) greys++;
}
assert.ok(reds > 100 && greys > 100, 'the brick bond needs both red and grey vertex tints');
// Verdigris covers every roof slope. No slate is left on top of the church.
const joinery = byName('Stone_Lead_and_Joinery'), tint = joinery.getAttribute('COLOR_0'), up = joinery.getAttribute('NORMAL');
let copper = 0;
for (let i = 0; i < tint.getCount(); ++i) {
  const [r, g] = tint.getElement(i, []), ny = up.getElement(i, [])[1];
  if (ny > .25 && ny < .97 && g > r*1.25 && g > .2) copper++;
}
assert.ok(copper > 60, 'copper roof slopes');
const triangles = primitives.reduce((n, p) => n + p.getIndices().getCount()/3, 0);
console.log('Myeongdong Cathedral', { triangles, primitives: primitives.length, bytes: bytes.length });
