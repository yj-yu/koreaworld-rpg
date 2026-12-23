// Vehicle shapes wait in memory as the whole numbers of their file (src/fleet/packed-shape.js). Every value must come back exactly,
// written wheel marks included, and the packed form must stay well under half of the floats.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTrafficPack, packTraffic, parkedGeometry, trimTraffic } from '../src/fleet/models.js';
import { packShape } from '../src/fleet/packed-shape.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async url => new Response(read(url));
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
const pack = await loadTrafficPack('models/traffic-pack.fmb'), keys = Object.keys(pack.models);
let shapes = 0, kept = [];
const lazy = at => !('value' in Object.getOwnPropertyDescriptor(at, 'array'));
for (const k of keys) {
  const g = pack.getGeo(pack.models[k]), C = g.attributes.color;
  assert.notEqual(pack.getGeo(pack.models[k]), g, 'each caller owns its shape');
  if (C) for (let i = 0; i < C.count; i += 7) C.setZ(i, -C.getZ(i) - .001); // like the wheel marks of traffic-ext/sign-wheel.js
  const before = ['position', 'normal', 'color'].filter(n => g.attributes[n]).map(n => [n, g.attributes[n].array.slice()]);
  packTraffic(g);
  for (const [n, a] of before) {
    const at = g.attributes[n];
    if (!lazy(at)) kept.push(k + ' ' + n);
    assert.ok(at.array instanceof Float32Array);
    assert.deepEqual(at.array, a, `${k} ${n}`);
    assert.deepEqual(at.clone().array, a, `${k} ${n} clone`);
  }
  shapes++;
}
assert.ok(shapes > 60);
assert.ok(kept.every(k => k.endsWith('color')) && kept.length < shapes * .2, `left as floats: ${kept}`);
// numbers that do not fit stay as they are, and a new array can still be set
const odd = { attributes: { position: { array: Float32Array.of(.12345, 1.98765, 3.33333) } } };
packShape(odd, new Float32Array(256));
assert.ok(!lazy(odd.attributes.position));
const g = parkedGeometry('sedan_c', undefined, true) || pack.getGeo(pack.models[keys[0]]), next = new Float32Array(g.attributes.position.array.length);
packTraffic(g); g.attributes.position.array = next;
assert.equal(g.attributes.position.array, next);
// unfolded only for the graphics card: empty right after, and the next reader gets every number again. Read by the game alone: left as it is
{
  const f = pack.getGeo(pack.models[keys[1]]), at = f.attributes.position, want = at.array.slice();
  packTraffic(f);
  const card = at.array; at.onUploadCallback(); assert.deepEqual(card, want);
  await null; await null;
  assert.equal(card.length, 0); assert.deepEqual(at.array, want);
  await null; await null;
  const reader = at.array; await null; at.onUploadCallback(); await null; await null;
  assert.deepEqual(reader, want);
}
// after trimming, the stand-in shape of a car that is still loading is there
const stand = keys.find(k => k.startsWith('taxi:') || k.startsWith('sedan')), n = pack.getGeo(pack.models[stand]).attributes.position.count;
trimTraffic();
const first = keys.find(k => k.startsWith(stand.split(':')[0] + ':'));
assert.ok(n && pack.getGeo(pack.models[first]).attributes.position.count);
console.log(`[packed-shapes] ${shapes} shapes come back exactly${kept.length ? `, ${kept.length} colour sets stay floats: ${kept}` : ''}`);
