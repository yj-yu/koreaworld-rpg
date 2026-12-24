// The wall shader cuts window openings out of near walls and public/props-ext/facade-relief.js fills them. A pixel that is cut
// without a pane behind it is a hole through the building, so sample real walls and look for one.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { applyFacadeOpenings } from '../scripts/patches/facade-openings.mjs';
import { CELL, STRIDE, FACE, FRAME, SILL, LINTEL, TEMPLATE, sample, wallClass, louvre, STOREYS, wallFaces, faceWindows, reach, cladding, finish } from '../public/props-ext/facade-relief.js';

const read = p => readFileSync(new URL('../public/' + p, import.meta.url));
const { wall } = JSON.parse(read('data/streamer-shaders.json'));

// The bake is stable and only the walls are cut, never the glass that replaces them.
const copy = structuredClone(wall);
applyFacadeOpenings(copy);
assert.deepEqual(copy, wall, 'run node scripts/patches/exterior-finishes.mjs');
assert.ok(/#ifndef FACADE_RELIEF\nif\(isR<\.5&&fl<12\.&&wFc>\.5&&vR01D>1\./.test(wall[1][1]));
// Both sides use one table of openings.
const row = (name, re) => {
  const text = wall[1][1].match(new RegExp('float ' + name + '=([^;]*);'))[1], out = [];
  let rest = '';
  for (const part of text.split(':')) {
    const [cond, value] = part.split('?');
    if (value === undefined) rest = +cond;
    else for (const m of cond.matchAll(/wA==(\d)/g)) out[+m[1]] = +value;
  }
  return Array.from({ length: 8 }, (_, i) => out[i] ?? rest);
};
assert.deepEqual(row('frame'), FRAME);
assert.deepEqual(row('sill'), SILL);
assert.deepEqual(row('lintel'), LINTEL);
for (const v of [sample(0, 0, 0), sample(28, 7, -3)]) assert.ok(v >= 0 && v < 1);
assert.ok(TEMPLATE.P.length / 3 < 80 && TEMPLATE.simple < TEMPLATE.I.length);

const manifest = JSON.parse(read('chunks/manifest.json'));
let last, done;
const ready = new Promise(r => { done = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') done(); } };
globalThis.postMessage = (...a) => self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
await ready;

let cut = 0, windows = 0, seed = 7;
const rnd = () => (seed = Math.imul(seed, 48271) & 0x7fffffff) / 0x7fffffff;
// Yeoksam, Sillim, Myeongdong and Bukchon
for (const key of ['9,14', '-9,17', '-1,0', '-1,-4']) {
  if (!manifest.chunks[key]) continue;
  const b = read(`chunks/c_${key.replace(',', '_')}.bin`);
  self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
  assert.equal(last.type, 'built', key);
  const pack = last.wall, it = wallFaces(pack, last.det);
  let r; do r = it.next(); while (!r.done);
  const F = r.value, cells = new Map();
  assert.ok(F.length / FACE > 50, key + ' has window walls');
  const inCell = (cx, cz) => {
    const k = cx + ',' + cz;
    if (!cells.has(k)) {
      const list = [];
      for (let o = 0; o < F.length; o += FACE) faceWindows(F, o, cx * CELL, cz * CELL, (...w) => list.push(w));
      cells.set(k, list); windows += list.length;
    }
    return cells.get(k);
  };
  const { pos, uv, col, detail, norm, idx } = pack;
  let tries = 0, here = 0;
  while (here < 2500 && tries++ < 60000) {
    const i = Math.floor(rnd() * idx.length / 3) * 3, t = [idx[i], idx[i + 1], idx[i + 2]];
    if (Math.abs(norm[t[0] * 3 + 1]) >= .45) continue;
    let a = rnd(), c = rnd(); if (a + c > 1) { a = 1 - a; c = 1 - c; }
    const mix = (A, n, k) => A[t[0] * n + k] * (1 - a - c) + A[t[1] * n + k] * a + A[t[2] * n + k] * c;
    const us = t.map(v => uv[v * 2]);
    if (Math.max(...us) - Math.min(...us) < 1e-4) continue;
    const x = mix(pos, 3, 0), y = mix(pos, 3, 1), z = mix(pos, 3, 2), u = mix(uv, 2, 0), v = mix(uv, 2, 1), D = mix(detail, 1, 0);
    if (D <= 1 || D === 5000) continue;
    // the shader's test
    const block = Math.floor(v / 512), storey = v - (block > 0 ? block * 512 + 16 : 0), sd = Math.max(0, block - 1) >> 1;
    const [k] = wallClass(mix(col, 3, 0), mix(col, 3, 1), mix(col, 3, 2), D, sd, x, z, y - D);
    const fu = u - Math.floor(u), fv = storey - Math.floor(storey), e = .004;
    if (storey >= STOREYS || louvre(k, Math.floor(storey)) || Math.min(fu, 1 - fu) < FRAME[k] + e || fv < SILL[k] + e || fv > LINTEL[k] - e) continue;
    here++; cut++;
    const nx = norm[t[0] * 3], nz = norm[t[0] * 3 + 2];
    const found = inCell(Math.floor(x / CELL), Math.floor(z / CELL)).some(w => {
      const L = Math.hypot(w[2], w[3]), s = ((x - w[0]) * w[2] + (z - w[1]) * w[3]) / L, off = Math.abs((x - w[0]) * w[3] - (z - w[1]) * w[2]) / L;
      const same = (-w[3] * nx + w[2] * nz) / L > .9;
      return same && off < .02 && s > -.01 && s < L + .01 && y > w[4] - .01 && y < w[5] + .01;
    });
    assert.ok(found, `hole in ${key} at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)} (class ${k}, bay ${u.toFixed(3)}, storey ${storey.toFixed(3)}, D ${D.toFixed(2)})`);
  }
}
assert.ok(cut > 3000, 'sampled openings: ' + cut);
assert.ok(fs.readFileSync('data/shaders/streamer-shaders/wall.1.1.glsl', 'utf8').includes(`&&fl<${STOREYS}.&&wFc>.5`), 'the shader cuts the storeys that get real windows');
console.log(`facade relief: ${cut} cut points all have glass, ${windows} windows`);
assert.ok(reach('med', null) < reach('high', null), 'medium quality draws depth over a shorter distance');
assert.equal(reach('high', '1'), reach('high', null), '?relief=1 only switches it on');
assert.deepEqual([reach('high', '40'), reach('high', '900')], [40, 120]);
// Window reveals take their colour from the same table as the wall shader.
const glsl = fs.readFileSync('data/shaders/streamer-shaders/wall.0.1.glsl', 'utf8').match(/vec4 claddingOf[\s\S]*?\n}/)[0];
const finishes = [...glsl.matchAll(/vec4\(([\d.,]+)\)(?:,S\(([\d.]+),([\d.]+),q\))?/g)].map(m => [m[1].split(',').slice(0, 3).map(Number), m[2] ? (+m[2] + +m[3]) / 2 : 0]);
assert.equal(finishes.length, 8);
finishes.forEach(([colour, from], i) => {
  const q = (from + (finishes[i + 1]?.[1] ?? 2)) / 2, half = (q + .55) / 20;
  assert.deepEqual(cladding(1 / 3 - half, 1 / 3, 1 / 3 + half), colour, 'finish ' + i);
});
// The same for the stone, tile and metal finishes of the other shop buildings.
const other = fs.readFileSync('data/shaders/streamer-shaders/wall.0.1.glsl', 'utf8').match(/vec4 finishOf[\s\S]*?\n}/)[0];
const tones = [...other.matchAll(/vec4\(([\d.,]+)\)(?:,S\((-?[\d.]+),(-?[\d.]+),h\))?/g)].map(m => [m[1].split(',').slice(0, 3).map(Number), m[2] ? (+m[2] + +m[3]) / 2 : -.055]);
assert.equal(tones.length, 10);
tones.forEach(([colour, from], i) => {
  const h = (from + (tones[i + 1]?.[1] ?? .125)) / 2, k = 11 / 6;
  finish(k * (1 / 3 + h / 2), k / 3, k * (1 / 3 - h / 2)).forEach((v, j) => assert.ok(Math.abs(v - colour[j]) < 1e-3, 'tone ' + i));
});
