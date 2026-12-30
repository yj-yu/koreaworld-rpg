// The night fleet: season, moon, hours and weather, boats that stay on the sea, and the cost
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { GROUNDS, fleet, kilowatts, lit, moonlight, nightOf, season, within } from '../public/nature/squid-fleet.js';
import { createSquidBoats, HULLS, MOST, SEEN, hull } from '../public/nature/squid-boats.js';
import { readLand } from '../public/nature/sea.js';

const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const kst = text => Date.parse(text + ':00+09:00');
const sokcho = GROUNDS.findIndex(g => g[0].includes('Sokcho'));
const jeju = GROUNDS.findIndex(g => g[0] === 'Jeju, north');
const count = (i, when, weather = 'clear') => fleet(GROUNDS[i], i, kst(when), weather, xz).length;

// ---- sky and calendar ----

assert(moonlight(kst('2026-12-24T10:00')) > .98, 'full moon on 24 December 2026');
assert(moonlight(kst('2026-12-09T10:00')) < .03, 'new moon on 9 December 2026');
assert.equal(season(7, 1, 12), 1);
assert.equal(season(7, 1, 1), .5);
assert.equal(season(7, 1, 4), 0, 'closed in April');
assert.equal(season(6, 10, 12), 0);
assert(lit(21) === 1 && lit(2) === 1 && lit(12) === 0 && lit(17) === 0 && lit(7) === 0);
assert(lit(18.8) > 0 && lit(18.8) < 1, 'they light up one after the other');

// ---- boats ----

const dark = count(sokcho, '2026-12-09T22:00');
const bright = count(sokcho, '2026-12-24T22:00');
assert(dark >= 8 && bright < dark * .55, `${dark} boats at new moon, ${bright} at full moon`);
assert.equal(count(sokcho, '2026-12-09T22:00', 'storm'), 0);
assert(count(sokcho, '2026-12-09T22:00', 'rain') < dark);
assert.equal(count(sokcho, '2026-04-10T22:00'), 0);
assert.equal(count(jeju, '2026-12-09T22:00'), 0);
assert(count(jeju, '2026-08-13T22:00') > 6, 'off Jeju in August');
assert.equal(nightOf(kst('2026-12-09T22:00')), nightOf(kst('2026-12-10T04:00')), 'one night');
assert.notEqual(nightOf(kst('2026-12-09T04:00')), nightOf(kst('2026-12-09T22:00')));
{
  const a = fleet(GROUNDS[sokcho], sokcho, kst('2026-12-09T23:55'), 'clear', xz);
  const b = fleet(GROUNDS[sokcho], sokcho, kst('2026-12-10T00:05'), 'clear', xz);
  assert.equal(a.length, b.length, 'nobody comes or goes at midnight');
  a.forEach((p, k) => assert(Math.hypot(p.x - b[k].x, p.z - b[k].z) < 60, 'no jump at midnight'));
}
assert(kilowatts(9) === 81 && kilowatts(79) === 141);

// ---- the sea under them ----

const files = new Map();
function land(x, z) {
  const f = `public/korea/lc_${Math.floor(x / 16e3)}_${Math.floor(z / 16e3)}.bin`;
  if (!files.has(f)) files.set(f, existsSync(f) ? readLand(new Uint8Array(inflateRawSync(readFileSync(f)))) : null);
  const t = files.get(f);
  return t ? t[Math.floor((z - Math.floor(z / 16e3) * 16e3) / 40) * 400 + Math.floor((x - Math.floor(x / 16e3) * 16e3) / 40)] : 1;
}
let most = 0;
for (const night of ['2026-08-13', '2026-09-11', '2026-11-09', '2026-12-09']) {
  for (const hour of ['19:30', '23:00', '04:30']) {
    GROUNDS.forEach((g, i) => {
      const F = fleet(g, i, kst(`${night}T${hour}`), 'clear', xz);
      most = Math.max(most, F.length);
      for (const b of F) {
        for (let a = 0; a < 8; a++) assert(land(b.x + 700 * Math.cos(a * Math.PI / 4), b.z + 700 * Math.sin(a * Math.PI / 4)) === 1, `${g[0]}: a boat close to the shore at ${night} ${hour}`);
      }
      F.forEach((p, k) => F.forEach((q, n) => k < n && assert(Math.hypot(p.x - q.x, p.z - q.z) > 120, `${g[0]}: two boats too close`)));
    });
  }
}
assert(within(GROUNDS[sokcho], xz, ...xz(38.19, 128.6), SEEN), 'seen from the beach of Sokcho');
assert(!within(GROUNDS[sokcho], xz, 0, 0, SEEN), 'not from Seoul');

// ---- cost ----

const { P, C, N } = hull();
assert(P.length === C.length && P.length === N.length);
const triangles = MOST * 4 + 12 * P.length / 9;
assert(triangles < 3000 && HULLS < SEEN, `${triangles} triangles`);

// Crossing midnight on the last night of a season must not recall the
// boats or dispatch tomorrow evening's fleet early.
for (let month = 1; month <= 12; month++) {
  const midnight = Date.UTC(2026, month, 1) - 9 * 36e5;
  GROUNDS.forEach((g, i) => {
    const at = dt => fleet(g, i, midnight + dt, 'clear', xz);
    const a = at(-1000), b = at(1000);
    assert.equal(a.length, b.length, g[0] + ' month ' + month);
    a.forEach((p, k) => assert(Math.hypot(p.x - b[k].x, p.z - b[k].z) < 1));
  });
}

{
  const scene = new THREE.Scene(), layer = createSquidBoats({ THREE, xz }, scene);
  const now = Date.now, game = globalThis.__game;
  let date = kst('2026-08-13T22:00');
  Date.now = () => date;
  globalThis.__game = { hour: 22, weather: { mode: 'clear' } };
  try {
    const visit = i => layer.tick(...xz(GROUNDS[i][1], GROUNDS[i][2]));
    visit(sokcho);
    assert(layer.stats.boats > 0);
    visit(jeju);
    const [x, z] = xz(GROUNDS[jeju][1], GROUNDS[jeju][2]);
    assert(scene.children.length && scene.children.every(o => Math.hypot(o.position.x - x, o.position.z - z) < 1));
    globalThis.__game.weather.mode = 'storm';
    visit(jeju);
    assert.equal(scene.children.length, 0);
    globalThis.__game.weather.mode = 'clear';
    visit(jeju);
    assert(layer.stats.boats > 0);
    date = kst('2026-12-09T22:00');
    visit(jeju);
    assert.equal(layer.stats.boats, 0);
    assert.equal(scene.children.length, 0);
  } finally {
    layer.dispose();
    Date.now = now;
    if (game === undefined) delete globalThis.__game;
    else globalThis.__game = game;
  }
}

console.log(`[OK] ${GROUNDS.length} grounds, up to ${most} boats on one, ${triangles} triangles at most`);
