// Registered walls (data/real-walls.json): every entry sits on its lot, and the worker data, the wall shader and
// facade-relief.js read the same window pattern from the cladding code.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { wallClass, FRAME, SILL, LINTEL } from '../public/props-ext/facade-relief.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
execFileSync(process.execPath, ['scripts/add-real-walls.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const { buildings } = JSON.parse(read('data/real-walls.json')), worker = read('src/worker-init-data.js');
const patterns = Object.fromEntries([...worker.match(/const wm = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d)/g)].map(m => [m[1], +m[2]]));
const styles = { panel: 6000, stone: 7000, brick: 8000 }, hex = /^#[0-9a-f]{6}$/;
for (const b of buildings) {
  assert.ok(b.style === 'glass' || patterns[b.windows], b.lot + ' windows');
  assert.ok([b.wall, b.roof, b.accent].every(c => hex.test(c)) && ['photo', 'known'].includes(b.evidence), b.lot);
  if (b.evidence === 'photo') assert.ok(b.src, b.lot + ' names no photo');
}
assert.equal(new Set(buildings.map(b => b.lot)).size, buildings.length);
// The code survives the float of the vertex attribute, and an entry without a pattern keeps the old look.
for (const [style, code] of Object.entries(styles)) {
  assert.equal(wallClass(.5, .5, .5, code, 1, 0, 0, 0)[0], { panel: 6, stone: 1, brick: 4 }[style]);
  for (const [name, n] of Object.entries(patterns)) {
    const c = wallClass(.5, .5, .5, Math.fround((5 + code / 1000 - 5 + n / 100) * 1000), 1, 0, 0, 0)[0];
    assert.equal(c, n - 1, name);
    assert.ok(FRAME[c] < .5 && SILL[c] < LINTEL[c]);
  }
}
const wall = read('data/shaders/streamer-shaders/wall.1.1.glsl');
assert.ok(wall.includes('int(mod(vR01D,1000.)*.1+.5)') && wall.includes('wA=wPt>0?wPt-1:'));
console.log(buildings.length + ' real walls, ' + Object.keys(patterns).length + ' window patterns agree');

// Names on pale walls get dark letters, on dark or glass walls white ones.
{
  const { paleWalls } = await import('../public/props-ext/sign-extras.js');
  const at = (x, z) => ({ lon: 126.978 + x / 88237.38, lat: 37.5665 - z / 110950, r: 20 });
  const pale = paleWalls({ buildings: [{ ...at(0, 0), wall: '#e4ddcd', style: 'stone' }, { ...at(5, 0), wall: '#202020', style: 'stone' }, { ...at(100, 0), wall: '#e4ddcd', style: 'glass' }] });
  assert.deepEqual([pale(0, 0), pale(24, 0), pale(100, 0), pale(500, 0)], [true, false, false, false]);
}
