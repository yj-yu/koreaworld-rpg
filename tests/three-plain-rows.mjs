// node tests/three-plain-rows.mjs
// The build walks plain vertex arrays directly instead of three's getX, getY and getZ (scripts/three-plain-rows.mjs). Every number has to come
// out bit for bit as from stock three, and every other kind of buffer has to stay on three's own way.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { plainCore, plainRows } from '../scripts/three-plain-rows.mjs';
import { restingCore, threeLeanPlugin } from '../scripts/vite-three-lean.mjs';

const pass = what => console.log('[PASS] ' + what);
const src = 'node_modules/three/src', dir = path.join(tmpdir(), `kw-plain-rows-${process.pid}`);
const names = { Box3: 'math/Box3.js', BufferAttribute: 'core/BufferAttribute.js', BufferGeometry: 'core/BufferGeometry.js' };
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));

// three as the game ships it: the core and math folders through the build plugin
const plugin = threeLeanPlugin();
const copy = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const a = path.join(from, name), b = path.join(to, name);
    if (statSync(a).isDirectory()) { copy(a, b); continue; }
    if (!name.endsWith('.js')) continue;
    const code = readFileSync(a, 'utf8');
    writeFileSync(b, plugin.transform(code, a)?.code ?? code);
  }
};
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
for (const part of ['core', 'math', 'extras']) copy(path.join(src, part), path.join(dir, part));
for (const name of ['constants.js', 'utils.js']) writeFileSync(path.join(dir, name), readFileSync(path.join(src, name)));
const load = async root => {
  const at = file => import(pathToFileURL(path.resolve(root, file)).href);
  const [a, g, b, i, j, m, n, s] = await Promise.all(['core/BufferAttribute.js', 'core/BufferGeometry.js', 'math/Box3.js', 'core/InterleavedBufferAttribute.js', 'core/InterleavedBuffer.js', 'math/Matrix4.js', 'math/Matrix3.js', 'math/Vector3.js'].map(at));
  return { ...a, ...g, ...b, ...i, ...j, ...m, ...n, ...s };
};
const old = await load(src), now = await load(dir);
for (const [name, file] of Object.entries(names)) {
  const code = readFileSync(path.join(dir, file), 'utf8');
  assert.equal(code.split('function plainRow(').length, 2, name + ' got its direct loop once');
  assert.throws(() => plainRows(readFileSync(path.join(src, file), 'utf8').replaceAll('for ( let i = 0', 'for ( let q = 0').replaceAll('indexed elements', 'faces'), name), /recheck the direct loop/, name + ': a changed three stops the build');
}
pass('the build puts the direct loops into three and stops when three changes');

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const bits = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('hex');
const num = v => bits(Float64Array.of(...v));
const floats = (n, wide) => Float32Array.from({ length: n * wide }, () => (rnd() - .5) * 10 ** (rnd() * 8 - 3));

// one shape, every measure and turn three offers on it
function all(T, make) {
  const out = [], geo = make(T), m = new T.Matrix4().set(.7, -.2, .1, 5, .3, 1.4, 0, -80, 0, .25, .9, 3, 0, 0, 0, 1), lens = m.clone();
  lens.elements[3] = .01; lens.elements[15] = 1.5;
  const look = () => {
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const { min, max } = geo.boundingBox, { center, radius } = geo.boundingSphere;
    out.push(num([min.x, min.y, min.z, max.x, max.y, max.z, center.x, center.y, center.z, radius]));
    for (const a of Object.values(geo.attributes)) out.push(bits(a.isInterleavedBufferAttribute ? a.data.array : a.array));
  };
  look();
  geo.computeVertexNormals(); look();
  geo.applyMatrix4(m); look();
  geo.computeVertexNormals(); look();
  geo.attributes.position.applyMatrix4(lens); look();
  geo.attributes.normal.applyNormalMatrix(new T.Matrix3().getNormalMatrix(m)); geo.normalizeNormals(); look();
  return out;
}
const same = (what, make) => { assert.deepEqual(all(now, make), all(old, make), what); return what; };
const shape = (T, position, index) => { const g = new T.BufferGeometry(); g.setAttribute('position', position); if (index) g.setIndex(index); return g; };
const corners = floats(900, 3), faces = Array.from({ length: 1800 }, () => Math.floor(rnd() * 900));

for (const [what, make] of [
  ['triangles without an index', T => shape(T, new T.BufferAttribute(corners.slice(), 3))],
  ['shared corners, short index', T => shape(T, new T.BufferAttribute(corners.slice(), 3), new T.BufferAttribute(Uint16Array.from(faces), 1))],
  ['shared corners, long index', T => shape(T, new T.BufferAttribute(corners.slice(), 3), new T.BufferAttribute(Uint32Array.from(faces), 1))],
  ['a corner used twice in a triangle', T => shape(T, new T.BufferAttribute(corners.slice(0, 27), 3), [0, 0, 1, 2, 3, 2, 4, 4, 4, 5, 6, 7])],
  ['four numbers a corner', T => shape(T, new T.BufferAttribute(floats(1, 4 * 300).map((_, i) => corners[i]), 4))],
  ['a view into a larger buffer', T => shape(T, new T.BufferAttribute(corners.slice().subarray(30, 930), 3))],
  ['no corners', T => shape(T, new T.BufferAttribute(new Float32Array(0), 3))],
  ['one flat spot, normals of length zero', T => shape(T, new T.BufferAttribute(new Float32Array(27).fill(4), 3))],
  ['minus zero', T => shape(T, new T.BufferAttribute(Float32Array.of(-0, 0, -0, 0, -0, 0, -0, -0, -0), 3))],
  ['a count that leaves half a triangle', T => shape(T, new T.BufferAttribute(corners.slice(0, 33), 3))],
]) same(what, make);
pass('plain corners: boxes, balls, normals and turns are bit for bit those of stock three');

const packed = Int16Array.from(corners, v => Math.max(-32767, Math.min(32767, v)));
for (const [what, make] of [
  ['whole numbers', T => shape(T, new T.BufferAttribute(packed.slice(), 3))],
  ['normalized numbers', T => shape(T, new T.BufferAttribute(packed.slice(), 3, true))],
  ['double precision', T => shape(T, new T.BufferAttribute(Float64Array.from(corners), 3))],
  ['half floats', T => shape(T, new T.Float16BufferAttribute(packed.map(v => Math.abs(v) % 20000), 3))],
  ['interleaved', T => shape(T, new T.InterleavedBufferAttribute(new T.InterleavedBuffer(corners.slice(), 5), 3, 1))],
  ['a signed index', T => shape(T, new T.BufferAttribute(corners.slice(), 3), new T.BufferAttribute(Int32Array.from(faces), 1))],
]) same(what, make);
pass('packed, half float, interleaved and double precision buffers keep the way of three');

const quiet = console.error; let said = 0; console.error = () => said++;
try {
  const hole = corners.slice(); hole[100] = NaN;
  same('a corner that is no number', T => shape(T, new T.BufferAttribute(hole.slice(), 3)));
  same('shapes that change', T => {
    const g = shape(T, new T.BufferAttribute(corners.slice(), 3)), p = new T.BufferAttribute(floats(1, 1).fill(0), 3);
    p.count = 0; g.morphAttributes.position = [new T.BufferAttribute(corners.slice(300), 3)]; return g;
  });
} finally { console.error = quiet; }
assert.ok(said >= 2, 'three still reports a shape with a broken corner');
pass('a broken corner is still reported, and shapes that change are measured with their other forms');

// A shape whose numbers rest on disk is read through `array`: one read wakes it, not three a corner.
{
  const at = new now.BufferAttribute(corners.slice(), 3); let reads = 0; const row = at.array;
  Object.defineProperty(at, 'array', { get() { reads++; return row; } });
  new now.Box3().setFromBufferAttribute(at);
  assert.ok(reads < 5, `${reads} reads of the array for ${at.count} corners`);
}
pass('the array is fetched once for a whole shape');

const core = readFileSync('node_modules/three/build/three.core.js', 'utf8'), whole = path.join(dir, 'core-all.js');
writeFileSync(whole, plainCore(restingCore(core)));
const one = await import(pathToFileURL(whole).href);
for (const index of [null, faces]) assert.deepEqual(all(one, T => shape(T, new T.BufferAttribute(corners.slice(), 3), index)), all(old, T => shape(T, new T.BufferAttribute(corners.slice(), 3), index)));
assert.deepEqual(all(one, T => shape(T, new T.InterleavedBufferAttribute(new T.InterleavedBuffer(corners.slice(), 5), 3, 1))), all(old, T => shape(T, new T.InterleavedBufferAttribute(new T.InterleavedBuffer(corners.slice(), 5), 3, 1))));
pass('the WebGPU build, three in one file, gets the same loops');

const big = floats(120000, 3), time = T => {
  let best = Infinity;
  for (let k = 0; k < 6; k++) { const g = shape(T, new T.BufferAttribute(big, 3)), t = performance.now(); g.computeBoundingSphere(); g.computeVertexNormals(); best = Math.min(best, performance.now() - t); }
  return best;
};
console.log(`120,000 corners measured with normals: stock ${time(old).toFixed(1)} ms, build ${time(now).toFixed(1)} ms`);
