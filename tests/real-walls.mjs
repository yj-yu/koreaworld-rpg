// Registered walls (data/real-walls.json): every entry sits on its lot, and the worker data, the wall shader and
// facade-relief.js read the same window pattern from the cladding code.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { wallClass, FRAME, SILL, LINTEL } from '../public/props-ext/facade-relief.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
execFileSync(process.execPath, ['scripts/add-real-walls.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const { buildings } = JSON.parse(read('data/real-walls.json')), worker = read('src/worker-init-data.js');
const patterns = Object.fromEntries([...worker.match(/const wm = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], +m[2]]));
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
    assert.equal(c, Math.min(n, 9) - 1, name); // 9 and up share the columns of the new estates (tests/estate-walls.mjs)
    assert.ok(FRAME[c] < .5 && SILL[c] < LINTEL[c]);
  }
}
const wall = read('data/shaders/streamer-shaders/wall.1.1.glsl');
assert.ok(wall.includes('int(vR01D*.1+.5)%100') && wall.includes('wA=wPt>8?8:wPt>0?wPt-1:'));
// Perspective interpolation can undershoot even a constant integer attribute.
// Test either side of each cladding boundary and all named patterns, including estates.
for (const code of Object.values(styles)) for (const pattern of [0, ...Object.values(patterns)]) {
  const exact = code + pattern * 10;
  const expected = wallClass(.5, .5, .5, exact, 1, 0, 0, 0)[0];
  for (const delta of [-.004, -.0005, 0, .0005, .004]) {
    const sample = Math.fround(exact + delta);
    const gpu = Math.trunc(Math.fround(Math.fround(sample * Math.fround(.1)) + .5)) % 100;
    assert.equal(gpu, pattern, 'fragment at ' + sample);
    assert.equal(wallClass(.5, .5, .5, sample, 1, 0, 0, 0)[0], expected, 'relief at ' + sample);
  }
}
console.log(buildings.length + ' real walls, ' + Object.keys(patterns).length + ' window patterns agree');

// Names on pale walls get dark letters, on dark or glass walls white ones.
{
  const { paleWalls } = await import('../public/props-ext/sign-extras.js');
  const at = (x, z) => ({ lon: 126.978 + x / 88237.38, lat: 37.5665 - z / 110950, r: 20 });
  const pale = paleWalls({ buildings: [{ ...at(0, 0), wall: '#e4ddcd', style: 'stone' }, { ...at(5, 0), wall: '#202020', style: 'stone' }, { ...at(100, 0), wall: '#e4ddcd', style: 'glass' }] });
  assert.deepEqual([pale(0, 0), pale(24, 0), pale(100, 0), pale(500, 0)], [true, false, false, false]);
}
