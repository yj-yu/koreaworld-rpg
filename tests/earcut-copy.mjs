// node tests/earcut-copy.mjs
// The triangle cutter for lakes with islands is three's own file, kept outside the game bundle (public/app-ext/earcut.js).
// After a new three version copy the file again and rerun the lake tests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import earcut from '../public/app-ext/earcut.js';

const text = f => readFileSync(f, 'utf8').replaceAll('\r\n', '\n');
const theirs = text('node_modules/three/src/extras/lib/earcut.js'), ours = text('public/app-ext/earcut.js');
assert.ok(ours.endsWith(theirs), 'public/app-ext/earcut.js differs from the installed three');
assert.ok(ours.startsWith(`// three ${JSON.parse(text('node_modules/three/package.json')).version} `), 'The three version in public/app-ext/earcut.js is old');
// A 10 m square lake with a 2 m island: 96 square metres of water.
const p = [0, 0, 10, 0, 10, 10, 0, 10, 4, 4, 6, 4, 6, 6, 4, 6], t = earcut(p, [4]);
let area = 0;
for (let i = 0; i < t.length; i += 3) {
  const [a, b, c] = [t[i] * 2, t[i + 1] * 2, t[i + 2] * 2];
  area += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1])) / 2;
}
assert.equal(area, 96);
assert.doesNotMatch(text('src/korea-stream-deps.js'), /earcut/i, 'Do not bring the cutter back into the bundle');
console.log('earcut-copy ok');
