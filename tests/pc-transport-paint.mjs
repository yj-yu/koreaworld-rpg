// Check the small offline painting document even on builders without a browser.
// Run test:pc-transport -- --paint to check the actual canvas pixels as well.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { moduleRequests } from '../tools/pc/runtime-index.mjs';
import { transportModules, transportInputs } from '../tools/pc/world/transport-paint.mjs';

const root = new URL('../public/', import.meta.url);
const paintModules = transportModules(root);
const tracked = transportInputs(fileURLToPath(new URL('../', root)));
const available = new Set(paintModules.map(name => new URL(name, root).href));
for (const name of paintModules) {
  const file = new URL(name, root);
  assert.ok(tracked.includes('public/' + name), 'untracked PC input ' + name);
  const { requests } = moduleRequests(name, readFileSync(file, 'utf8'));
  for (const ref of requests) {
    assert.ok(available.has(new URL(ref, file).href), name + ' needs ' + ref + ' in the paint document');
  }
}
console.log('[PASS] PC transit paint inputs', available.size);
