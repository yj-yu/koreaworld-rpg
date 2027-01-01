// Nothing ready-made hangs on a wall that has its own shop fronts, or none of its doors (scripts/trim-glued-fronts.mjs, rule in scripts/lib/front-fit.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { frontFits } from '../scripts/lib/front-fit.mjs';

const office = { k: 7, rise: 30, shop: false, yard: false, area: 400 };
assert.ok(frontFits('building-glass-canopy', office) && !frontFits('building-glass-canopy', { ...office, shop: true }) && !frontFits('building-glass-canopy', { ...office, k: 1 }) && !frontFits('building-glass-canopy', null));
assert.ok(!frontFits('building-glass-canopy', { ...office, k: 4, yard: true }) && frontFits('building-glass-canopy', { ...office, k: 4 }), 'a school beside its yard has its entrance elsewhere');
assert.ok(frontFits('villa-stair-entry', { ...office, k: 2, rise: 7.2 }) && !frontFits('villa-stair-entry', { ...office, k: 2, rise: 3.5 }), 'a stair entrance is no taller than its house');
for (const name of ['seoul-convenience-front', 'commercial-awning', 'hanok-gate']) assert.ok(!frontFits(name, { ...office, k: 3, shop: true }) && !frontFits(name, { ...office, k: 2 }), name);

const json = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url))), { files } = json('data/rooftop-props-meta.json'), count = {};
for (const [slot] of json('chunks/bake.json')) count[files[slot]] = (count[files[slot]] || 0) + 1;
const redo = ', run node scripts/trim-glued-fronts.mjs';
for (const [name, most] of [['seoul-convenience-front', 0], ['hanok-gate', 0], ['commercial-awning', 20], ['building-glass-canopy', 1500]]) assert.ok((count[name] || 0) <= most, `${name}: ${count[name]} on walls${redo}`);
assert.ok(count['villa-stair-entry'] > 1e5 && count['building-glass-canopy'] > 500, 'those that belong there stay');
// The whole city takes minutes. Three strips of it, built as the game builds them.
const run = promisify(execFile), SHARE = 500;
await Promise.all([120, 250, 380].map(async i => {
  const { stdout } = await run(process.execPath, ['scripts/trim-glued-fronts.mjs', '--part', i + '/' + SHARE], { cwd: new URL('..', import.meta.url), maxBuffer: 1 << 28 }), { out, kept } = JSON.parse(stdout.slice(stdout.lastIndexOf('\n{"out"')));
  assert.ok(Object.keys(kept).length, `strip ${i} has rows`);
  assert.deepEqual(out, [], `strip ${i}${redo}`);
}));
console.log('[glued-fronts] ok', JSON.stringify(Object.fromEntries(['villa-stair-entry', 'building-glass-canopy', 'commercial-awning'].map(n => [n, count[n]]))));
