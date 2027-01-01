// All rows of the rides: nothing on a building, road or rail of the game, nothing in one another, on another group or on a landmark, and every mapped place decided
import assert from 'node:assert/strict';
import { KINDS, POOLS, boxOf } from '../public/grounds/rides/format.js';
import { HALF } from '../public/grounds/rides/luge/chute.js';
import { onBuilding, onRail, onRoad, gridOver } from '../scripts/lib/grounds/clear.mjs';
import { meet } from '../scripts/lib/grounds/pits/plot.mjs';
import { readPlaces } from '../scripts/lib/grounds/rides/places.mjs';
import { countTracks, readLuges, readTracks } from '../scripts/lib/grounds/rides/tracks.mjs';
import { area, fromSegment, inside, lengthOf, placer } from '../scripts/lib/grounds/shapes.mjs';

import { outsideOf, readRides } from './lib/grounds-rides.mjs';

const all = readRides();
const sites = all.map(r => r.site);
const of = kind => sites.filter(s => s.kind === kind);

const keys = new Set(all.map(r => r.tile + r.site.k));
assert.equal(keys.size, all.length, 'no two sites have one key');
for (const s of sites) assert(outsideOf(s) > 13000, `${s.k} lies in the area of Seoul`);

// ---- decisions ----

const places = readPlaces();
assert.equal(places.length, 219);
for (const p of places) assert(p.what && p.why, p.id);
assert(places.filter(p => p.what === 'other').length > 80, 'many a theme park of the map is something else');
const standing = sites.filter(s => KINDS[s.kind] && !['station', 'cars', 'shed'].includes(s.kind));
const outlines = places.filter(p => ['amusement', 'water', 'splash', 'slope'].includes(p.what));
const never = places.filter(p => ['gone', 'drawn', 'unknown', 'indoor'].includes(p.what) && p.points.length > 2);
for (const s of standing) {
  assert(outlines.some(p => inside(s.x, s.z, p.points)), `${s.kind} at ${s.x}, ${s.z} stands outside of every park`);
  assert(!never.some(p => inside(s.x, s.z, p.points) && !outlines.some(o => inside(s.x, s.z, o.points) && Math.abs(area(o.points)) < Math.abs(area(p.points)))), `${s.kind} at ${s.x}, ${s.z} in a place that is left out`);
}

// ---- off the things of the game ----

const free = (x, z, what) => assert(!onBuilding(x, z) && !onRoad(x, z) && !onRail(x, z), `${what} at ${x.toFixed(1)}, ${z.toFixed(1)} on a building, road or rail`);
for (const s of sites) {
  if (s.kind === 'track') { // over roads and roofs, but its supports stand free
    for (const p of s.posts) {
      const { x, z } = s.points[p.at];
      free(x, z, 'a support');
    }
  } else if (s.kind === 'slide') for (const p of s.points) free(p.x, p.z, s.kind);
  else if (s.kind === 'chute' || s.kind === 'ice') {
    const P = s.points.slice(1, -1);
    P.forEach((p, i) => {
      if (!i) return;
      const a = P[i - 1];
      const n = Math.ceil(Math.hypot(p.x - a.x, p.z - a.z) / 2);
      for (let k = 0; k <= n; k++) free(a.x + (p.x - a.x) * k / n, a.z + (p.z - a.z) * k / n, s.kind);
    });
  } else if (s.kind === 'pool') {
    const P = s.points.map(p => [p.x, p.z]);
    assert(Math.abs(area(P)) > 15 && POOLS[s.what]);
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
      for (let k = 0; k < n; k++) free(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, s.kind);
    });
  } else {
    const [w, d] = boxOf(s);
    for (const p of gridOver({ long: w - .2, wide: d - .2 }, 3)) free(...placer(s)(...p), s.kind);
  }
}

// ---- off one another ----

const boxes = sites.filter(s => KINDS[s.kind] && s.kind !== 'cars' && s.kind !== 'play').map(s => {
  const [w, d] = boxOf(s);
  return { ...s, w, d };
});
boxes.forEach((a, i) => {
  for (const b of boxes.slice(i + 1)) {
    if (Math.abs(a.x - b.x) > 80 || Math.abs(a.z - b.z) > 80 || (a.kind === 'slope' && b.kind === 'slope') || (a.kind === 'carpet' && b.kind === 'carpet')) continue;
    assert(!meet(a, b, -.4), `${a.k} stands in ${b.k}`);
  }
});
const chutes = [...of('chute'), ...of('ice')].flatMap(s => s.points.slice(1, -1).map(p => [p.x, p.z]));
for (const b of boxes) {
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => placer(b)(i * b.w / 2, j * b.d / 2));
  for (const p of chutes) if (Math.abs(p[0] - b.x) < 40 && Math.abs(p[1] - b.z) < 40) assert(!inside(...p, ring), `a track runs through ${b.k}`);
}

// ---- the whole length of the map ----

const luge = of('chute').reduce((s, q) => s + lengthOf(q.points.slice(1, -1).map(p => [p.x, p.z])), 0);
const mapped = readLuges().reduce((s, q) => s + lengthOf(q.points), 0);
assert(luge > mapped * .96 && luge < mapped * 1.01, `${luge.toFixed(0)} of ${mapped.toFixed(0)} m of luge`);
const lines = readLuges();
for (const s of of('chute')) for (const p of s.points.slice(1, -1)) assert(lines.some(l => l.points.some((q, i) => i && fromSegment(p.x, p.z, l.points[i - 1], q) < 1.2)), `${s.k} leaves the line of the map`);
assert(of('chute').every(s => s.points.every(p => p.lift >= 0 && p.lift < 3.1)) && of('chute').some(s => s.points.some(p => p.lift > 2.8)), 'tracks cross on decks');
assert(of('chute').some(s => s.points.some(p => p.sides !== 3)), 'kerbs stop where tracks run together');
assert(HALF === 1.5);
assert(of('track').length > 100 && readTracks().length === 7 && !countTracks()['not decided']);

const count = sites.reduce((c, s) => ({ ...c, [s.kind]: (c[s.kind] || 0) + 1 }), {});
console.log(`[PASS] ${sites.length} things in ${new Set(all.map(r => r.tile)).size} tiles, ${(luge / 1000).toFixed(1)} km of luge:`, JSON.stringify(count));
