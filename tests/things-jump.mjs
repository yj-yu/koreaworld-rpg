// The list of things to do in the help tab: every place a row jumps to is a real place of the game inside the country, and a ride of the
// regional sights lets go of a player who jumps away instead of pulling them back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THINGS } from '../public/ui/things-to-do.js';
import { PLACES } from '../public/visit/places.js';
import { startRide } from '../public/visit/east/ride.js';

let n = 0, rows = 0;
for (const [title, list] of THINGS) for (const [what, where, to] of list) {
  assert.ok(what && where, title); if (!to) continue; rows++; assert.ok(Array.isArray(to) && to.length, what);
  assert.ok(to.length === 1 || to.every(t => t[0]), `${what}: several places need labels`);
  for (const [label, a, b] of to) {
    n++; assert.equal(typeof label, 'string');
    if (a === '?') { assert.ok(label, what); continue; }
    if (typeof a === 'string') { assert.equal(PLACES.filter(p => p.id === a).length, 1, `${what}: place ${a}`); continue; }
    assert.ok(a > 33 && a < 38.7 && b > 124.5 && b < 131, `${what}: ${a}, ${b}`);
  }
}
assert.ok(rows >= 20 && n >= 50, `${rows} rows, ${n} places`);
// the activities in the world all have a place
for (const what of ['집라인', '서핑', '스카이다이빙', '패러글라이딩', '스키, 스노보드', '등산']) assert.ok(THINGS.some(g => g[1].some(r => r[0] === what && r[2]?.length)), what);
// the menu draws them and jumps the way the map does
{ const menu = fs.readFileSync(new URL('../public/ui/menu.js', import.meta.url), 'utf8'); assert.ok(menu.includes('data-jump=') && menu.includes('s.visit([name') && menu.includes('st.seat.jump')); }

// ---- a ride: holds the player, follows its own path, and lets go on a jump
{ const pos = { x: 0, y: 3, z: 0, set(x, y, z) { pos.x = x; pos.y = y; pos.z = z; } }, st = { pos, mode: 'walk', yaw: 0 }, G = { st, keys: new Set() }, S = { G: () => G, ride: null }; let left = 0;
  const r = startRide(S, { free: Infinity, place(dt, o) { o.x += 10 * dt; return true; }, leave(o) { left++; pos.set(-5, 3, -5); } });
  assert.ok(r && st.seat && st.seat.jump); for (let i = 0; i < 20; i++) assert.equal(st.seat(.05), true); assert.ok(Math.abs(pos.x - 10) < 1e-9);
  pos.set(5000, 12, -300); assert.equal(st.seat(.05), false); assert.equal(st.seat, null); assert.equal(S.ride, null); assert.equal(left, 1);
  assert.deepEqual([pos.x, pos.y, pos.z], [5000, 12, -300], 'stays where the jump put them'); }
console.log('things-jump ok:', rows, 'rows,', n, 'places');
