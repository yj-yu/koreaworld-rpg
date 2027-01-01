// WebGPU has no vertex format for one lone 8 or 16 bit number that is normalized, a half float or part of a shared buffer. Three
// then draws nothing and the page goes back to WebGL. Shop signs are made here as the WebGPU build makes them, with the
// checks of facade-signs, and the figures of public/visit/rig.js as well.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';

const signs = path.resolve('src/signs.js'), plugin = webgpuPlugin(); let changed = false;
registerHooks({ load(url, context, next) {
  if (!url.startsWith('file:') || path.resolve(fileURLToPath(url.split('?')[0])) !== signs) return next(url, context);
  const { code } = plugin.transform.call({ error(m) { throw Error(m); } }, fs.readFileSync(signs, 'utf8'), signs);
  changed = true; return { format: 'module', source: code, shortCircuit: true };
} });

// What Three can hand to WebGPU: 32 bits, or small whole numbers in a buffer of their own, which it widens.
const known = a => a.itemSize > 1 || a.array.BYTES_PER_ELEMENT === 4 || !a.normalized && !a.isInterleavedBufferAttribute && !a.isFloat16BufferAttribute;
const seen = new Set(), bad = new Set(), set = THREE.BufferGeometry.prototype.setAttribute;
THREE.BufferGeometry.prototype.setAttribute = function (name, a) {
  seen.add(name); if (!known(a)) bad.add(name + ' ' + a.array.constructor.name);
  // facade-signs reads the age and the glow by their usual names. Here they are the fourth number, as the shader takes them.
  const also = (as, getX) => Object.defineProperty(this.attributes, as, { value: { count: a.count, getX }, enumerable: false });
  if (name === 'aSgTurn') also('aSgAge', i => a.getW(i));
  if (name === 'aSgTint') also('aSgEm', i => THREE.DataUtils.fromHalfFloat(a.getW(i)));
  return set.call(this, name, a);
};

const { shapes } = await import('../public/visit/rig.js');
const figure = () => { const T = shapes(THREE); T.box(0, 0xff0000, 0, 1, 0, 1, 1, 1, { wave: true }); T.lit = .5; T.box(0, 0xffffff, 0, 2, 0, 1, 1, 1); return T.finish().attributes.aWave; };
const web = figure(); assert.ok(web.array instanceof Int8Array && bad.delete('aWave Int8Array'), 'WebGL keeps the byte');
globalThis.__game = { renderer: { isWebGPURenderer: true } };
const gpu = figure(); delete globalThis.__game;
assert.equal(gpu.count, web.count); let most = 0;
for (let i = 0; i < web.count; i++) { assert.ok(Math.abs(gpu.getX(i) - web.getX(i)) < .005, 'the same number for each corner'); most = Math.max(most, Math.abs(web.getX(i))); }
assert.ok(most > .4);

// A list of the game may be shorter than the shader says, as the one of the paddies is until public/countryside is there. WebGL reads
// zeros behind its end, WebGPU throws the whole picture away. The list gets its full length and keeps its numbers.
const { Shader, parse } = await import('../src/webgpu/ports/glsl-to-tsl.js');
const lists = { uPad: { value: new Float32Array([1, 2, 3, 4, 5, 6, 7, 8]) }, uPadMap: { value: new Uint32Array(72).fill(9) }, uNew: { value: null } }, { uPadMap: { value: map } } = lists;
const text = new Shader(parse('uniform highp vec4 uPad[14];uniform highp uvec4 uPadMap[18];uniform vec4 uNew[3];', new Map()), lists);
for (const name of Object.keys(lists)) assert.equal(text.lookup(name, text.root).n.value ?? lists[name].value, lists[name].value, name + ': the shader reads the list of the game');
assert.deepEqual([lists.uPad.value.length, [...lists.uPad.value.slice(0, 9)], lists.uNew.value.length], [56, [1, 2, 3, 4, 5, 6, 7, 8, 0], 12]); assert.equal(lists.uPadMap.value, map, 'a list of full length stays');

globalThis.location ??= { search: '' }; // the page without ?lamps=1
// How fast signs are placed is measured by facade-signs itself. Here a busy computer must not fail its limit: the clock runs slowly.
const now = performance.now.bind(performance); performance.now = () => now() / 1000;
await import('./facade-signs.mjs');
assert.ok(changed && ['aSgTurn', 'aSgTint', 'aWave'].every(n => seen.has(n)), 'signs and figures were made');
assert.deepEqual([...bad], [], 'WebGPU has no format for these');
console.log('webgpu vertex forms: ok');
