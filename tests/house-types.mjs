// Painted apartment blocks (public/structs/house-types.js): the scheme that the worker writes into the wall colour is read back
// alike by the wall shader and the window reveals, and both lay out the same colours over the same bays.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/structs/house-types.js';
import { openWidth, wallClass } from '../public/props-ext/facade-relief.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const glsl = read('data/shaders/streamer-shaders/wall.0.1.glsl').match(/\/\* apartment paint \*\/[\s\S]*\/\* \/apartment paint \*\//)[0];
const wall = read('data/shaders/streamer-shaders/wall.1.1.glsl');

// The colour table, part by part.
assert.ok(glsl.includes('vec3 aptInk(int s,int part){return APT[clamp(s,0,23)/3*3+part];}'));
const ink = glsl.match(/const vec3 APT\[24\][\s\S]*?;/)[0], colours = [...ink.matchAll(/vec3\(([\d.,]+)\)/g)].map(m => m[1].split(',').map(Number));
assert.equal(colours.length, 24);
T.PAINT.forEach((set, n) => set.forEach((c, part) => assert.deepEqual(colours[n * 3 + part], c, `paint ${n}, part ${part}`)));
assert.equal(T.PAINT.length * 3, T.SCHEMES);
assert.ok(glsl.includes(`-${String(T.HUE).slice(1)})*${Math.round(1 / T.STEP)}.;`) && glsl.includes(`q<${T.SCHEMES}.`) && wall.includes('(bC.r+bC.g+bC.b)/' + T.SUM));

// Layout: run aptBay of the shader as JavaScript, for every scheme and two rounds of bays.
const js = glsl.match(/vec3 aptBay\([^{]*\{([\s\S]*?)\n}/)[1].replace(/int lay=s-s\/3\*3,q=bay-int\(floor\(float\(bay\)\/6\.\)\)\*6;/, 'const lay=s%3,q=bay-Math.floor(bay/6)*6;');
const aptBay = new Function('s', 'bay', 'row', 'aptInk', 'mix', js);
const shade = (s, bay, row) => aptBay(s, bay, row, (n, part) => T.PAINT[Math.floor(n / 3)][part], (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k));
const full = [T.SUM / 3, T.SUM / 3, T.SUM / 3];
for (let s = 0; s < T.SCHEMES; s++) for (let bay = -6; bay < 7; bay++) for (const row of [0, 1, 2, 3, 12]) {
  const a = shade(s, bay, row), b = T.aptWall(full, s, bay, row);
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `scheme ${s}, bay ${bay}, storey ${row}`));
}
const [, wide, narrow] = glsl.match(/float aptSide.*?==1\?([\d.]+):([\d.]+);/).map(Number);
for (let bay = -6; bay < 7; bay++) {
  assert.equal(T.aptSide(bay), bay - Math.floor(bay / 3) * 3 === 1 ? wide : narrow);
  assert.equal(openWidth(3, bay, 4), T.aptSide(bay)); assert.equal(openWidth(3, bay), .12);
}

// An estate is painted alike, survives the 32 bit floats and the shading of the worker, and stays in the window class of apartments.
const seen = new Set();
for (let i = 0; i < 400; i++) {
  const x = (i % 20) * 320 - 3190, z = Math.floor(i / 20) * 320 - 3190, a = [.6, .6, .6], b = [.7, .5, .4];
  T.tint(a, x, z, 1, 42); T.tint(b, x + 300, z + 300, 1, 60);
  assert.deepEqual(a, b);
  const s = T.schemeOf(a); assert.ok(s >= 0); seen.add(s);
  for (const k of [.82, 1, 1.07]) {
    const c = a.map(v => Math.fround(v * k));
    assert.equal(T.schemeOf(c), s); assert.equal(wallClass(...c, 0, .5, x, z, 20)[0], 3);
  }
}
assert.equal(seen.size, T.SCHEMES);
// No other building carries a scheme.
for (let q = .0295; q < .0355; q += .00001) for (const [k, h] of [[2, 9], [3, 40], [1, 12], [0, 6]]) {
  const m = .5, d = q * 3 * m / 2, c = [m + d, m, m - d]; T.tint(c, 5, 5, k, h); assert.equal(T.schemeOf(c), -1, `hue ${q}`);
}
// The highest ones are clad, unless they have a facade of their own.
assert.equal(T.look({ k: 1, h: 60, flags: 0 }, 5, 5), undefined);
assert.equal(T.look({ k: 1, h: 90, flags: 1 }, 5, 5), undefined);
assert.equal(T.look({ k: 3, h: 90, flags: 0 }, 5, 5), undefined);
for (let i = 0; i < 60; i++) { const row = T.look({ k: 1, h: 90, flags: 0 }, i * 320, 7); assert.ok(row[12] >= 1 && row[12] < 3.12 && Math.round(row[12] % 1 * 100) > 8); }
// Balconies look south or east, never north. z runs south.
assert.ok(T.back(0, -1) && T.back(-1, 0) && !T.back(0, 1) && !T.back(1, 0));
// Villas: the hue picks stone, render or brick, the same in the shader and in the reveals.
import { finish } from '../public/props-ext/facade-relief.js';
const hue = c => (c[0] - c[2]) / (c[0] + c[1] + c[2]);
for (const c of [...T.STONE, ...T.RENDER]) assert.equal(wallClass(...c, 0, .5, 0, 0, 20)[0], 1);
for (const c of T.BRICK) assert.equal(wallClass(...c, 0, .5, 0, 0, 20)[0], 4);
for (const c of T.RENDER) assert.ok(hue(c) > .0682 && hue(c) < .0734 && Math.abs(hue(c) - .0707) > .0008, 'clear of the soft steps between finishes');
const rows = read('data/shaders/streamer-shaders/wall.0.1.glsl').match(/vec4 finishOf[\s\S]*?\n}/)[0];
const table = [...rows.matchAll(/vec4\(([\d.,]+)\)(?:,S\((-?[\d.]+),(-?[\d.]+),h\))?/g)].map(m => [m[1].split(',').map(Number), m[2] ? (+m[2] + +m[3]) / 2 : -1]);
for (const c of [...T.STONE, ...T.RENDER]) {
  const row = table.findLast(r => hue(c) >= r[1])[0], k = Math.min(1.1, Math.max(.6, .45 + .3 * (c[0] + c[1] + c[2])));
  finish(...c).forEach((v, i) => assert.ok(Math.abs(v - row[i] * k) < 1e-6)); assert.equal(row[3], T.RENDER.includes(c) ? 2 : .5);
}
const kinds = new Set();
for (let i = 0; i < 300; i++) { const w = T.skin([.39, .13, .08], i * 13.7, i * 5.1, 2, 10); kinds.add(!w ? 'one' : w[0] === w[1] ? 'render' : T.STONE.includes(w[0]) ? 'stone' : 'brick'); }
assert.equal(kinds.size, 4);
assert.equal(T.skin([.4, .1, .1], 1, 1, 3, 30), undefined);
for (let i = 0; i < 40; i++) { const c = [.4, .42, .5], w = T.skin(c, i * 9.7, 3, 3, 12); assert.ok(!w || w[0] === c && w[1] !== c, 'a shop keeps its street side'); }
assert.equal(T.skin([.4, .1, .1], 1, 1, 2, 4), undefined);
console.log(`${T.SCHEMES} paint schemes agree in the worker, the wall shader and the window reveals`);
