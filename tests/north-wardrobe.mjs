// Fit against the same nine indexed citizen files used by the street renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { create } from '../public/npc/npc-geo.js';
import { sleeveShare, walkStyleShader } from '../public/npc/walk-style.js';
import { wardrobe, tailor, fabric } from '../public/npc/north-wardrobe.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const base = 'models/citizens/';
const ids = JSON.parse(read(base+'manifest.json')).archetypes.map(a => a.id);
const usable = ids.map((_,i) => i);
const py = wardrobe(true, sleeveShare(21)), province = wardrobe(false, sleeveShare(21));
assert.equal(wardrobe(true, sleeveShare(undefined, 12)), wardrobe(true, sleeveShare(-3)));
assert.equal(wardrobe(false, sleeveShare(undefined, 8)), wardrobe(false, sleeveShare(27)));
const seen = new Set();
let workers = 0, regional = 0;
for (let i = 0; i < 1024; i++) {
  const cityId = ids[py.pick(ids, usable, i, i % 7 === 0, false, 13)];
  seen.add(cityId);
  workers += cityId === 'kr-worker';
  regional += ids[province.pick(ids, usable, i, i % 7 === 0, false, 13)] === 'kr-worker';
  assert.ok(!ids[py.pick(ids, usable, i, false, true, 13)].includes('child'));
  assert.ok(!ids[py.pick(ids, usable, i, false, false, 18)].includes('child'));
  assert.ok([1,3].includes(py.pick(ids, [1,3], i, false, false, 13)));
  const look = py.look(cityId,i);
  assert.deepEqual(look, py.look(cityId,i));
  assert.ok([look.hs, look.wf, look.c, ...look.lk].every(Number.isFinite));
}
assert.deepEqual(seen, new Set(ids));
assert.ok(regional > workers);
const top = (capital, t) => wardrobe(capital, sleeveShare(t)).look('kr-office-f', 232).c;
assert.notEqual(top(true, -3), top(true, 26));
assert.notDeepEqual(py.look('kr-office-m',3), province.look('kr-office-m',3));

const gx = create(T), loader = new GLTFLoader();
const bodies = await Promise.all(ids.map(async id => {
  const {scene} = await loader.parseAsync(Uint8Array.from(read(base+id+'.glb')).buffer, '');
  const g = scene.getObjectByName(id).geometry, c = g.attributes.color;
  const rgb = new T.BufferAttribute(new Float32Array(c.count * 3), 3);
  for (let i = 0; i < c.count; ++i) rgb.setXYZ(i, c.getX(i), c.getY(i), c.getZ(i));
  g.setAttribute('color', rgb);
  return gx.eyes(g);
}));
const src = gx.merge(bodies), copy = src.clone(), g = tailor(T, src, ids);
const nv = src.attributes.position.count, {position, normal, uv, aKd, aCls} = g.attributes;
assert.notEqual(g, src);
assert.deepEqual(src.index.array, copy.index.array);
for (const [name, attr] of Object.entries(g.attributes)) {
  assert.deepEqual(src.attributes[name].array, copy.attributes[name].array, 'preserve KR '+name);
  assert.ok(attr.count === position.count && attr.array.every(Number.isFinite), name);
}
assert.ok(g.index.count > src.index.count && g.index.count < src.index.count*1.06);
const additions = ids.map(() => new Set());
for (let i = nv; i < position.count; ++i) {
  const bone = uv.getX(i), w = uv.getY(i);
  assert.ok(Number.isInteger(bone) && (bone >> 8) < 20 && (bone & 255) < 20);
  assert.ok(w >= .5 && w <= 1);
  assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length()-1)<1e-5);
  additions[aKd.getX(i)].add(aCls.getX(i));
}
assert.ok(additions.every(s => s.has(10)));
assert.ok(additions[ids.indexOf('kr-senior-m')].has(12));
assert.ok(additions[ids.indexOf('kr-office-f')].has(13));
let last = -1;
for (let i = 0; i < g.index.count; ++i) {
  const v = g.index.getX(i), k = aKd.getX(v);
  assert.ok(k === last || (i%3 === 0 && k === last+1), 'one contiguous draw range per body');
  last = k;
}
assert.equal(last, ids.length-1);
const partial = gx.merge(bodies.map((g,i) => i%2 ? null : g));
const sparse = tailor(T, partial, ids);
assert.ok(sparse.index.array.every(i => !(sparse.attributes.aKd.getX(i)%2)));
assert.equal(tailor(T, partial.deleteAttribute('aCls'), ids), partial);

// Verify that shader substitutions still match the production colour hook.
const templates = JSON.parse(read('data/npc/templates.json'));
const vertex = templates.ui.gl.find(([token]) => token === '#include <color_vertex>')[1];
assert.ok(vertex);
for (const animated of [false,true]) {
  const sh = { uniforms:{}, vertexShader:'#include <common>\nvoid bM(int b){}\n' + vertex + '\n#include <begin_vertex>' };
  if (animated) walkStyleShader(sh, {}, ids.length);
  fabric(sh);
  assert.match(sh.vertexShader, /_k==13/);
  assert.equal(sh.vertexShader.includes('uSlv>=1.'), animated);
  assert.equal(sh.vertexShader.includes('_k==11)transformed+=normal*uPad'), animated);
}
console.log('[PASS] KP anonymous street clothing', ids.length, 'bodies,', (g.index.count-src.index.count)/3, 'additional triangles');
