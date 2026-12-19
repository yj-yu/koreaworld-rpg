// Run after npm run build. Check the actual files served to the browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseSync } from 'vite';
import { propBounds } from '../scripts/prop-bounds.mjs';
import { regionalLayers, regionalPreload } from '../src/regional-props.js';

const chunks = {};
for (let i = -3; i <= 2; i++) for (let j = -3; j <= 2; j++) chunks[i + ',' + j] = {};
const starts = [];
const schedule = () => regionalPreload(chunks, 500, new Map([
  ['regional-trees.js', () => starts.push('trees')],
  ['small-parks.js', () => starts.push('parks')],
  ['expo-site.js', () => starts.push('Yeosu')],
  ['wetlands.js', () => starts.push('Suncheon')],
]), propBounds);
const travel = schedule();
travel({ x: -1, z: -1 });
travel({ x: 499, z: 499 });
assert.deepEqual(starts, [], 'no regional imports in the Seoul interior');
travel({ x: -501, z: 0 });
assert.deepEqual(starts, ['trees', 'parks'], 'prefetch two chunks before a boundary');
travel({ x: 67800, z: 312200 });
travel({ x: 0, z: 0 });
travel({ x: 67800, z: 312200 });
assert.deepEqual(starts, ['trees', 'parks', 'Yeosu'], 'only the local site, once');
schedule()({ x: 47095, z: 297279 });
assert.deepEqual(starts.slice(3), ['trees', 'parks', 'Suncheon'], 'direct regional spawn');
for (const name of Object.keys(propBounds)) assert.ok(regionalLayers.has(name), name);

const read = file => fs.readFileSync(file, 'utf8');
for (const f of regionalLayers) assert.ok(fs.existsSync('dist/props/' + f), f);
const signature = module => module.staticExports.flatMap(s => s.entries.map(e =>
  [e.exportName.kind, e.exportName.name, e.moduleRequest?.value, e.importName.name].join('|')
)).sort();
let modules = 0;
for (const file of fs.readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.js') || file.startsWith('assets/') || !fs.existsSync('public/' + file)) continue;
  const source = read('public/' + file), output = read('dist/' + file);
  if (source === output) continue;
  const input = parseSync(file, source), built = parseSync(file, output);
  assert.deepEqual(built.errors, [], file);
  assert.deepEqual(signature(built.module), signature(input.module), file);
  modules++;
}
assert.ok(modules > 0, 'expected minified public modules');
console.log('[PASS] Regional preloading and exports of', modules, 'minified public modules');
