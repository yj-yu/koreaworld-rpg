// Run after npm run build. Check the actual files served to the browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseSync } from 'vite';
import { publicScriptsIn } from './helpers/public-scripts.mjs';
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
const scripts = publicScriptsIn('dist');
assert.ok(scripts.every(f => f.endsWith('.js') && !f.startsWith('assets' + path.sep)));
for (const f of regionalLayers) {
  assert.ok(fs.existsSync('dist/props/' + f), f);
  assert.ok(scripts.includes(path.join('props', f)), 'missing from the inventory: ' + f);
}
const signature = module => module.staticExports.flatMap(s => s.entries.map(e =>
  [e.exportName.kind, e.exportName.name, e.moduleRequest?.value.replace(/\?[\w-]{6}$/, ''), e.importName.name].join('|')
)).sort();
let modules = 0;
for (const file of scripts) {
  if (!fs.existsSync('public/' + file)) continue;
  const source = read('public/' + file), output = read('dist/' + file);
  if (source === output) continue;
  const input = parseSync(file, source), built = parseSync(file, output);
  assert.deepEqual(built.errors, [], file);
  // The builder's file carries what it imports. A name passed on from another file is then its own.
  const asked = [...built.module.staticImports, ...built.module.staticExports.flatMap(e => e.entries)].map(e => e.moduleRequest?.value.replace(/\?[\w-]{6}$/, ''));
  const expected = signature(input.module).map(line => {
    const [kind, name, from] = line.split('|');
    return from && !asked.includes(from) ? [kind, name, '', ''].join('|') : line;
  }).sort();
  assert.deepEqual(signature(built.module), expected, file);
  modules++;
}
assert.ok(modules > 0, 'expected minified public modules');
console.log('[PASS] Regional preloading and exports of', modules, 'minified public modules');
