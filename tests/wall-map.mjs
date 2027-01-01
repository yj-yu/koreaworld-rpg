import { readFileSync } from 'node:fs';
// Distance to the nearest wall for the shade along the foot of buildings (src/wall-map.js).
import assert from 'node:assert/strict';
import { wallMap, layWalls } from '../src/wall-map.js';
import { runAll } from '../src/frame-work.js';

const lay = (tx, tz, list) => layWalls(tx, tz, list, runAll);
const box = (x, z, w, d, deg = 0) => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pts = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(x + c * u * w / 2 - s * v * d / 2, z + s * u * w / 2 + c * v * d / 2);
  const xs = pts.filter((_, i) => !(i % 2)), zs = pts.filter((_, i) => i % 2);
  return { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};
// Read as the graphics card does: blended between the middles of the texels, repeating every 2 km
const at = (x, z) => {
  const { data, width: N } = wallMap.image, m = v => ((v % N) + N) % N, u = x / 2 - .5, v = z / 2 - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, t = (a, b) => data[m(j + b) * N + m(i + a)];
  return ((t(0, 0) * (1 - f) + t(1, 0) * f) * (1 - g) + (t(0, 1) * (1 - f) + t(1, 1) * f) * g) / 31.875 - 2;
};
const near = (v, want, off, what) => assert.ok(Math.abs(v - want) < off, `${what}: ${v.toFixed(2)}, expected ${want}`);

// A wall stays where it is at any angle, east and west of the origin
for (const deg of [0, 17, 45, 73]) for (const [tx, tz] of [[3, 2], [-5, -1]]) {
  const X = tx * 500 + 250.7, Z = tz * 500 + 249.4, a = deg * Math.PI / 180;
  lay(tx, tz, [box(X, Z, 20, 14, deg)]);
  for (const out of [-1, 0, 1, 3]) near(at(X + Math.cos(a) * (10 + out), Z + Math.sin(a) * (10 + out)), out, .3, `${deg} degrees, ${out} m`);
  near(at(X, Z), -2, .01, 'inside');
  near(at(X + 60, Z), 6, .01, 'open ground');
}
// The shade crosses the border between two tiles, whichever loads first
for (const first of [0, 1]) {
  const list = [[box(995, 1250, 8, 10)], []], order = first ? [1, 0] : [0, 1];
  for (const k of order) lay(1 + k, 2, list[k]);
  near(at(1001, 1250), 2, .3, 'over the border');
}
// Leaving clears the ground. A tile 2 km away that has taken the square over keeps it.
lay(1, 2);
near(at(995, 1250), 6, .01, 'cleared');
lay(1, 2, [box(700, 1250, 10, 10)]);
lay(5, 2, [box(2800, 1250, 10, 10)]);
lay(1, 2);
near(at(2800, 1250), -2, .01, 'the later tile stays');
near(at(2700, 1250), 6, .01, 'the older tile is gone');
// Rooms inside a building and slivers cast nothing
lay(0, 0, [{ ...box(100, 100, 20, 20), in: 1 }, box(200, 200, 3, 3)]);
near(at(100, 100), 6, .01, 'inner room');
near(at(200, 200), 6, .01, 'sliver');
// Tiles that arrive faster than they are drawn wait in one job, and only the newest houses of a square are drawn
const jobs = [];
for (let k = 0; k < 50; k++) layWalls(k % 2 * 4, 0, [box(k % 2 * 2000 + 60 + 4 * k, 300, 6, 10)], steps => jobs.push(steps));
assert.equal(jobs.length, 1, 'one job');
runAll(jobs[0]);
near(at(2256, 300), -2, .01, 'newest houses');
near(at(60, 300), 6, .01, 'older houses');
// Woods and lawn end at a paved strip round the house. The shader reads the same distances with the same scale (d + 2) / 8,
// and the strip has to stay inside the 6 m that the map knows.
const ground = readFileSync(new URL('../data/shaders/streamer-shaders/terrain.1.glsl', import.meta.url), 'utf8');
const strip = ground.slice(ground.indexOf('float apron=0.'), ground.indexOf('float groundRough'));
const wide = +strip.match(/float edge=([\d.]+)-wallD/)?.[1];
assert.ok(wide > 2 && wide < 5, 'strip of ' + wide + ' m');
assert.match(strip, /wallAt\.r\*8\.-2\./, 'scale of the wall map');
assert.match(strip, /tG-=apron/, 'no grass or leaves on the strip');
console.log('[PASS] wall map: angles, tile borders, eviction, small parts, one job for many tiles');
