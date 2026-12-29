// Posted speed limits in the running game outside Seoul: the real road tiles, the real traffic manager and the baked limits
// (public/data/regional-speed). Yesan, a county town in South Chungcheong that national roads 21, 32 and 70 pass, and Cheongju.
//  1. roads take the posted limit (e.vo), the rest keep the estimate by road class (e.vo false), Seoul's edges are left alone
//  2. the signs stand only on roads with a posted limit and show that limit
//  3. without the tiles the game is as before: every limit an estimate, no sign
// Run: node tests/regional-speed-drive.mjs
import assert from 'node:assert/strict';
import { regionalCity } from './helpers/regional-city.mjs';
import { regionalSigns } from '../public/props-ext/speed-signs-regional.js';
globalThis.location = { search: '' };
const { signSpots, VALUES } = await import('../public/props-ext/speed-signs.js');

const city = await regionalCity(), O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const at = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz], kmh = e => Math.round(e.vl * 3.6);
const seoul = city.graph.edges.slice(0, city.seoul.edges).map(e => [e.vl, e.vo]);
// the edge whose line passes nearest a point
const edgeAt = (lat, lon) => {
  const [x, z] = at(lat, lon); let best = null, bd = 144;
  for (const e of city.edges()) for (let i = 0; i + 3 < e.pts.length; i += 2) {
    const ax = e.pts[i], az = e.pts[i + 1], dx = e.pts[i + 2] - ax, dz = e.pts[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
    if (d < bd && e.c <= 3) { bd = d; best = e; }
  }
  return best;
};
const tally = () => { const E = city.edges(), km = f => E.filter(f).reduce((s, e) => s + e.L, 0) / 1000; return { posted: km(e => e.vo), guess: km(e => e.vl && !e.vo), roads: E.length }; };
const signs = () => regionalSigns(city.graph, city.st.pos.x, city.st.pos.z, 1200, VALUES, signSpots);

// OSM tags, read 2026-12-28: Chadong-ro (national roads 32 and 70) 80, Beotkkot-ro 70, Sajik-daero in Cheongju 50
await city.go(at(36.6800, 126.8330));
const yesan = tally(), bypass = edgeAt(36.6777, 126.8296), blossom = edgeAt(36.6839, 126.8358);
assert.ok(yesan.posted > 5 && yesan.guess > 1, 'both kinds are here: ' + JSON.stringify(yesan));
assert.deepEqual([kmh(bypass), bypass.vo], [80, true], 'Chadong-ro, national road 32');
assert.deepEqual([kmh(blossom), blossom.vo], [70, true], 'Beotkkot-ro');
for (const e of city.edges()) if (e.vl) assert.ok(e.vo === true || e.vo === false && e.c <= 2, 'a limit is posted or a flagged estimate for the road class');
const placed = signs();
assert.equal(city.graph.vlFrom, city.seoul.edges, 'the sign scan skips the Seoul streets');
assert.ok(placed.length > 5, placed.length + ' sign places');
{
  const ends = new Map(city.edges().filter(e => e.vo).map(e => ['k' + [e.pts[0], e.pts[1], e.mx, e.mz].map(Math.round).join(), kmh(e)]));
  for (const [, cell, id] of placed) assert.equal(VALUES[cell], ends.get(id), 'a sign shows the posted limit of its road');
}
// Seosan, Suncheon and a village east of Jinju: the same atlas must also
// work inside the short mobile range, without displacing earlier candidates.
for (const [x,z] of [[-45913,86863], [44909,289215], [110009,263907]]) {
  await city.go([x,z]);
  const nearby = values => regionalSigns(city.graph, x, z, 180, values, signSpots);
  const now = nearby(VALUES), prior = nearby(VALUES.filter(v => v !== 20));
  assert.deepEqual(now.slice(0, prior.length), prior);
  const added = now.slice(prior.length);
  assert.ok(added.length, 'a posted 20 within mobile range at ' + [x,z]);
  for (const [spots, cell] of added) {
    assert.equal(VALUES[cell], 20);
    const [sx,sz] = spots[0];
    assert.ok(Math.hypot(sx-x, sz-z) <= 180);
  }
}
await city.go('청주');
const cheongju = tally(), sajik = edgeAt(36.63621, 127.48125), east = edgeAt(36.63646, 127.48377);
assert.deepEqual([kmh(sajik), sajik.vo], [50, true], 'Sajik-daero, Cheongju');
assert.deepEqual([kmh(east), east.vo], [50, false], 'the next block, where the tag covers less than half: the estimate, flagged');
assert.deepEqual(city.graph.edges.slice(0, city.seoul.edges).map(e => [e.vl, e.vo]), seoul, 'the Seoul streets keep what they had');
console.log(`[PASS] 1. posted limits: Yesan ${yesan.posted.toFixed(1)} km (estimate ${yesan.guess.toFixed(1)} km), Cheongju ${cheongju.posted.toFixed(1)} km (estimate ${cheongju.guess.toFixed(1)} km), Seoul edges untouched`);
console.log(`[PASS] 2. ${placed.length} sign places around Yesan, each with the limit of its road`);
city.close();

const before = await regionalCity({ limits: false });
await before.go(at(36.6800, 126.8330));
assert.ok(before.edges().every(e => !e.vo) && !(before.graph.vlReal > 0), 'estimates only');
assert.equal(regionalSigns(before.graph, before.st.pos.x, before.st.pos.z, 1200, VALUES, signSpots).length, 0);
before.close();
console.log('[PASS] 3. without the tiles: estimates only, no signs');
process.exit(0);
