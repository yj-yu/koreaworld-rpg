// The shared part of the bathing beaches (public/beach): the season, the ruler along the water, the models and every row of the regions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isOpen, onDuty, monthNow, mode } from '../public/beach/season.js';
import { shoreOf, hired, towers, floats, X, Z } from '../public/beach/line.js';
import { piece, KINDS } from '../public/beach/pieces.js';
import { REGIONS, TONES } from '../public/beach/index.js';

const at = s => Date.parse(s + '+09:00'), site = { id: 't', open: ['07-01', '08-31'], hours: [9, 18], late: ['07-15', '08-15', 21] };
// ---- 1. season: both days count, late weeks, the switch
assert.ok(!isOpen(site, at('2026-06-30T23:59:00')) && isOpen(site, at('2026-07-01T00:01:00')) && isOpen(site, at('2026-08-31T23:00:00')) && !isOpen(site, at('2026-09-01T00:01:00')));
assert.ok(onDuty(site, 20.9, at('2026-08-01T12:00:00')) && !onDuty(site, 18, at('2026-08-20T12:00:00')) && !onDuty(site, 8.9, at('2026-08-01T12:00:00')) && !isOpen({ id: 'x' }));
mode.season = 'summer'; assert.ok(isOpen(site, at('2026-12-27T12:00:00')) && monthNow() === 7); mode.season = 'winter'; assert.ok(!isOpen(site, at('2026-08-01T12:00:00'))); mode.season = null;
console.log('[PASS] 1. season');

// ---- 2. models: under the limits of a prop, real numbers, coarser when farther
const most = {};
for (const kind of KINDS) { const t = [0, 1, 2].map(g => Math.max(...[0, 1, 5].map(s => { const m = piece(kind, g, 0xd9483b, s); assert.ok(m.P.every(Number.isFinite) && m.N.every(Number.isFinite) && Math.max(...m.I) < m.P.length / 3, kind); return m.tris; }))); assert.ok(t[0] <= 1000 && t[1] <= t[0] && t[2] <= t[1], `${kind} ${t}`); most[kind] = t[0]; }
console.log('[PASS] 2. models ' + JSON.stringify(most));

// ---- 3. every row of every region
const ids = new Set(); let units = 0, count = 0;
for (const [file, w, s, e, n, load] of REGIONS) for (const b of (await load()).SITES) {
  const where = `${file} ${b.id}`; assert.ok(!ids.has(b.id), `${where} twice`); ids.add(b.id); count++;
  assert.ok(b.name && b.at[0] > w && b.at[0] < e && b.at[1] > s && b.at[1] < n, `${where} outside its region`); assert.ok(Array.isArray(b.sand) ? b.sand.length === 3 && b.sand.every(v => v > 0 && v < 1) : TONES[b.sand], `${where} sand`);
  if (b.open) for (const d of b.open) assert.match(d, /^\d\d-\d\d$/);
  const shore = shoreOf(b), L = shore.length; assert.ok(L > 80 && b.line.every(([a, c]) => Math.hypot(X(a) - X(b.at[0]), Z(c) - Z(b.at[1])) < (b.r || 900) + 600), `${where} line`);
  for (const r of [...b.rows || [], ...b.swim || [], ...b.surf || []]) assert.ok(r.a >= 0 && r.b > r.a && r.b <= L + 12, `${where} stretch ${r.a} to ${r.b} of ${L | 0}`);
  for (const r of b.rows || []) assert.ok(r.back > 6 && ['bed', 'mat', 'platform', 'tent', undefined].includes(r.kind), `${where} row`); for (const t of b.towers || []) assert.ok(t >= 0 && t <= L, `${where} tower`);
  const list = hired(b, shore); units += list.length; assert.ok(list.length < 1600, `${where} ${list.length} units`); for (const u of list) assert.ok(u.d < -3 && !(b.keep || []).some(([a, c, r]) => Math.hypot(u.x - X(a), u.z - Z(c)) < r), `${where} unit`);
  for (let i = 0; i < 4; i++) assert.deepEqual(hired(b, shore)[i], list[i]);
  assert.ok(towers(b, shore).length === (b.towers || []).length && floats(b, shore).length < 900, `${where} floats`);
}
assert.ok(count >= 1); console.log(`[PASS] 3. ${count} beaches, ${units} units for hire`);

// ---- 4. the page starts it and lets it go, outside the bundle
const extras = readFileSync('public/props-ext/sign-extras.js', 'utf8'); assert.match(extras, /import\('\.\.\/beach\/index\.js'\)/);
const glsl = readFileSync('data/shaders/streamer-shaders/terrain.1.glsl', 'utf8'), block = glsl.slice(glsl.indexOf('/* beach sand */'), glsl.indexOf('/* /beach sand */')); assert.ok(block.length > 1000 && glsl.indexOf('/* beach sand */') < glsl.indexOf('/* sea */')); assert.match(readFileSync('data/shaders/streamer-shaders/terrain.0.glsl', 'utf8'), /uSea\[6\]/);
console.log('[PASS] 4. wiring\n=== BEACH SHARED TESTS PASSED ===');
