// The sports grounds outside Seoul: the data agrees with the models and the map, pitches have room, seats lie in the stands and not on the grass.
import assert from 'node:assert/strict';
import './grounds-seating.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { GROUNDS } from '../public/grounds/list.js';
import { closedWay } from '../public/grounds/laps.js';
import { PLACES } from '../public/visit/places.js';

const { grounds } = JSON.parse(readFileSync('public/data/grounds/grounds.json', 'utf8'));
const metas = new Map(JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta.map(m => [m.id, m]));
const heroes = new Map(JSON.parse(readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.map(h => [h.id, h]));

execFileSync('node', ['scripts/bake-grounds.mjs', '--check'], { stdio: 'inherit' }); // data and list follow from the models as they are now
assert.equal(GROUNDS.length, grounds.length);
assert.equal(new Set(grounds.map(g => g.id)).size, grounds.length);

const inside = (x, z, q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return (a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] ? !s : s; }, false);
for (const g of grounds) {
  const meta = metas.get(g.id);
  const place = PLACES.find(p => p.id === 'ground-' + g.id);
  assert.ok(existsSync('public/' + meta.glb), g.id);
  assert.ok(place.r > meta.r && place.r < meta.near, `${g.id}: wakes outside its walls and while the model stands`);
  const hero = heroes.get(g.id) || meta;
  assert.ok(Math.abs(place.lat - hero.lat) < 1e-5 && Math.abs(place.lon - hero.lon) < 1e-5);
  assert.ok(!(hero.lat > 37.42 && hero.lat < 37.7 && hero.lon > 126.8 && hero.lon < 127.18), `${g.id} lies outside Seoul`);
  const [cx, cy, cz] = g.at;
  // heights of the walls count from the ground, those of the model from its own zero
  const walls = (meta.coll || []).filter(c => c.pts && c.h > cy + (meta.yOff || 0) + 1.5);
  if (g.kind === 'football') {
    const a = g.dir * Math.PI / 180;
    const spot = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cz + u * Math.sin(a) + v * Math.cos(a)];
    for (const [u, v] of [[0, 0], [50, 0], [-50, 0], [0, 32], [0, -32], [50, 32], [-50, 32], [50, -32], [-50, -32]]) {
      const [x, z] = spot(u, v);
      assert.ok(!walls.some(c => inside(x, z, c.pts)), `${g.id}: a wall on the pitch at ${u}, ${v}`);
    }
    for (let i = 0; i < g.seats.length; i += 3) {
      const [dx, dz] = [g.seats[i] / 10 - cx, g.seats[i + 2] / 10 - cz];
      const [u, v] = [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)];
      assert.ok(Math.abs(u) > 52.5 || Math.abs(v) > 34, `${g.id}: a seat on the pitch at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  }
  if (g.kind === 'velodrome') {
    const { long } = closedWay(g.line);
    assert.ok(long > 240 && long < 420, `${g.id}: a lap of ${long.toFixed(0)} m`);
    for (const [x, y, z] of g.line) assert.ok(y > cy + .4 && y < cy + 2.5 && Math.hypot(x - cx, z - cz) > 20);
  }
  assert.ok(g.seats.length / 3 >= 60, `${g.id} has stands`);
  for (let i = 1; i < g.seats.length; i += 3) assert.ok(g.seats[i] / 10 > cy + .7);
}
console.log('[PASS] grounds-data:', grounds.length, 'grounds,', grounds.reduce((n, g) => n + g.seats.length / 3, 0), 'seats');
