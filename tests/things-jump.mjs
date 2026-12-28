// The list of things to do in the help tab: every place a row jumps to is a real place of the game inside the country, and a ride of the
// regional sights lets go of a player who jumps away instead of pulling them back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THINGS } from '../public/ui/things-to-do.js';
import { PLACES } from '../public/visit/places.js';
import { startRide } from '../public/visit/east/ride.js';

// A merge can leave both the plain help text and a second copy with
// destinations. Count all rows, including the ones that have no jump.
const activities = THINGS.flatMap(([, list]) => list);
const descriptions = new Set();
for (const [what, where] of activities) {
  const key = JSON.stringify([what, where]);
  assert.ok(!descriptions.has(key), `Duplicate help activity: ${what}`);
  descriptions.add(key);
}
const retreat = activities.find(([what]) => what === '족욕, 야영데크, 모닥불');
assert.deepEqual(retreat?.[2]?.map(([label]) => label), ['유성온천', '수안보온천', '동래온천', '망상 캠핑장']);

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
{ const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'); assert.ok(read('ui/menu.js').includes('data-jump=') && read('ui/menu.js').includes('goThing('));
  // the phone's activity app and the quest book show the same list and jump the same way
  assert.ok(read('phone/phone.js').includes('TD.goThing(') && JSON.parse(read('data/phone.json')).apps.some(a => a[0] === 'play')); assert.ok(read('quests/quests.js').includes('td.goThing(')); }
// ---- the jump itself: a kind of shop opens the search, a seat that would pull back refuses, a place id and a point go through search.visit
{ const { goThing } = await import('../public/ui/things-to-do.js'), went = [], said = []; let left = 0;
  const g = { st: { seat: null }, ensureSearch: async () => ({ openModal: q => went.push(['search', q]), visit: row => went.push(row) }) }, o = { toast: s => said.push(s), leave: () => left++ };
  assert.equal(await goThing(g, '볼링', ['볼링장', '?'], o), true); assert.deepEqual(went.pop(), ['search', '볼링장']); assert.equal(left, 1);
  g.st.seat = () => true; assert.equal(await goThing(g, '서핑', ['', 37.9754, 128.7596], o), false); assert.equal(left, 1); assert.equal(said.length, 1); assert.equal(went.length, 0);
  g.st.seat.jump = true; assert.equal(await goThing(g, '서핑', ['', 37.9754, 128.7596], o), true); { const r = went.pop(); assert.equal(r[0], '서핑'); assert.equal(r[1], ''); assert.ok(Math.abs(r[3] - (128.7596 - 126.978) * 88237.38) < 1 && Math.abs(r[4] - (37.5665 - 37.9754) * 110950) < 1); }
  g.st.seat = null; assert.equal(await goThing(g, '집라인', ['', 'zip'], o), true); { const r = went.pop(), p = PLACES.find(p => p.id === 'zip'); assert.equal(r[3], p.x); assert.equal(r[4], p.z); } assert.equal(left, 3);
  assert.equal(await goThing(g, '스키, 스노보드', ['용평', 37.6442, 128.6805], o), true); { const r = went.pop(); assert.deepEqual(r.slice(0, 2), ['용평', '스키, 스노보드']); }
  assert.equal(await goThing(g, 'x', ['', 'no-such-place'], o), false); }

// ---- a ride: holds the player, follows its own path, and lets go on a jump
{ const pos = { x: 0, y: 3, z: 0, set(x, y, z) { pos.x = x; pos.y = y; pos.z = z; } }, st = { pos, mode: 'walk', yaw: 0 }, G = { st, keys: new Set() }, S = { G: () => G, ride: null }; let left = 0;
  const r = startRide(S, { free: Infinity, place(dt, o) { o.x += 10 * dt; return true; }, leave(o) { left++; pos.set(-5, 3, -5); } });
  assert.ok(r && st.seat && st.seat.jump); for (let i = 0; i < 20; i++) assert.equal(st.seat(.05), true); assert.ok(Math.abs(pos.x - 10) < 1e-9);
  pos.set(5000, 12, -300); assert.equal(st.seat(.05), false); assert.equal(st.seat, null); assert.equal(S.ride, null); assert.equal(left, 1);
  assert.deepEqual([pos.x, pos.y, pos.z], [5000, 12, -300], 'stays where the jump put them'); }
console.log('things-jump ok:', rows, 'rows,', n, 'places');
