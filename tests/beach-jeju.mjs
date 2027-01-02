// The four fitted and nine mapped beaches of Jeju and Udo with rows of their own (public/beach/sites/jeju.js, local/jeju.js) and their corrected outlines
// (scripts/lib/beach-outlines.mjs).
//   1. The rows fit the format of public/beach/index.js and lie on the sand of props/beaches-data.js
//   2. What only these beaches have is built in summer and in winter, within its budget, and stays on the sand
import assert from 'node:assert/strict';
import { SITES } from '../public/beach/sites/jeju.js';
import * as local from '../public/beach/local/jeju.js';
import { shoreOf, hired, towers, floats, X, Z } from '../public/beach/line.js';
import { mode, hoursOf } from '../public/beach/season.js';
import { shapes } from '../public/props-ext/site-kit.js';
import { BEACHES } from '../public/props/beaches-data.js';
import { corrected, FIXES } from '../scripts/lib/beach-outlines.mjs';
import { pip } from '../src/street-props.js';

const row = id => BEACHES.find(b => b[0] === id), onSand = (id, x, z) => { const [, [cx, cz], , , sand] = row(id); return sand.some(R => pip(x - cx, z - cz, R)); };
for (const id of Object.keys(FIXES)) { assert.deepEqual(corrected(row(id)), row(id), id + ' is already corrected'); assert.ok(row(id)[8].lit); }
assert.deepEqual(SITES.map(s => s.id), ['hyeopjae', 'hamdeok', 'woljeong', 'jungmun',
  'iho', 'gwakji', 'samyang', 'gimnyeong', 'pyoseon', 'sinyang', 'hwasun',
  'udo-coral', 'hagosudong']);

const budget = { summer: 5000, winter: 8000 }, seen = {};
for (const site of SITES.slice(0, 4)) {
  const shore = shoreOf(site), [, [cx, cz]] = row(site.id), goods = hired(site, shore);
  assert.ok(Math.hypot(X(site.at[0]) - cx, Z(site.at[1]) - cz) < 300 && goods.length > 20, site.id);
  assert.ok(site.line.every(([a, b]) => Math.hypot(X(a) - X(site.at[0]), Z(b) - Z(site.at[1])) < site.r), site.id + ' line within reach');
  const off = goods.filter(g => !onSand(site.id, g.x, g.z)).length; assert.ok(off / goods.length < .06, `${site.id}: ${off} of ${goods.length} off the sand`);
  assert.ok(towers(site, shore).every(t => onSand(site.id, t.x, t.z)), site.id + ' towers stand on the sand');
  assert.ok(floats(site, shore).length > 20 && site.swim.every(w => w.a >= 0 && w.b <= shore.length), site.id);
  // swimmers and surfers are kept apart in the season
  for (const s of site.surf || []) if (s.months.includes(7)) for (const w of site.swim) assert.ok(s.b < w.a || s.a > w.b, site.id);
  const what = local[site.id]; assert.equal((await site.extra()).site, what);
  for (const season of ['summer', 'winter']) {
    mode.season = season;
    const K = shapes(what.x, what.z), it = what.build(K, { ground: () => 1.5, streamer: null }); while (!it.next().done);
    const n = K.lists.far.I.length / 3 + (K.lists.near?.I.length || 0) / 3; seen[site.id + ' ' + season] = n;
    assert.ok(n > 60 && n < budget[season], `${site.id} ${season}: ${n} triangles`);
    assert.ok([...K.lists.far.P, ...K.lists.far.C].every(Number.isFinite), site.id);
  }
  assert.notEqual(what.sign(), (mode.season = 'summer', what.sign()), 'built again when the season turns');
}

// All the remaining official Jeju bathing strands and the two mapped Udo
// beaches now use their real OSM sand polygons for the beach waterline.
// The rentals and patrols are estimates, but must remain on mapped sand.
const mapped = {};
for (const site of SITES.slice(4)) {
  const line = shoreOf(site), goods = hired(site, line), guards = towers(site, line);
  const [, [cx, cz]] = row(site.id);
  assert.ok(line.length > 150 && line.length < 1200, site.id + ' shoreline length');
  assert.ok(Math.hypot(X(site.at[0]) - cx, Z(site.at[1]) - cz) < 1, site.id + ' map centre');
  assert.ok(site.line.length >= 10 && goods.length >= 12, site.id + ' mapped fixtures');
  assert.ok(site.line.every(([lon, lat]) =>
    Math.hypot(X(lon) - cx, Z(lat) - cz) < site.r), site.id + ' line within reach');
  const outside = goods.filter(g => !onSand(site.id, g.x, g.z)).length;
  assert.ok(outside / goods.length < .1, site.id + ' equipment outside sand: ' + outside);
  assert.ok(guards.length && guards.every(g => onSand(site.id, g.x, g.z)),
    site.id + ' lookout stands on sand');
  assert.ok(floats(site, line).length > 30, site.id + ' bathing rope');
  assert.equal(site.castShadow, false, site.id + ' limits furniture to one colour pass');
  assert.ok(!site.extra, site.id + ' adds no unverified local asset');
  mapped[site.id] = { metres: Math.round(line.length), goods: goods.length, outside };
}
console.log('[PASS] additional mapped Jeju and Udo strands', JSON.stringify(mapped));

mode.season = null;
assert.deepEqual(hoursOf(SITES[0], Date.parse('2026-07-20T03:00:00Z')), [10, 21]);
console.log('[PASS] beach-jeju', JSON.stringify(seen));
