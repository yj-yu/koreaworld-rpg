// Clothes shops and photo shops: every plan must stay walkable, keep its actions and stay cheap to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o, k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

// triangles that finish() in room-kit.js put behind the glass
const inGlass = (o, M) => { const ix = o.geometry.index, p = o.geometry.attributes.position; let n = 0; if (M && ix) for (let i = 0; i < ix.count; i += 3) if ([0, 1, 2].some(q => p.getComponent(ix.getX(i + q), M.axis) < M.at - .12)) n++; return n; };
function verify(kind, name, x, low) {
  const room = buildInterior(THREE, kind, name, [], kind, { real: true, low, shop: { x, z: -300 } }), at = [kind, name, x].join(' ');
  const clear = (a, b) => Math.abs(a) <= room.W / 2 - .34 && Math.abs(b) <= room.D / 2 - .34 && room.solid.every(([l, f, r, t]) => a <= l - .3 || a >= r + .3 || b <= f - .3 || b >= t + .3);
  const [sx, sz] = shopEntry(room); for (let i = 0; i <= 6; i++) assert.ok(clear(sx, sz - i / 10), at + ' blocked entry');
  const queue = [[Math.round(sx * 10), Math.round(sz * 10)]], seen = new Set();
  for (const [a, b] of queue) { const key = a * 200 + b; if (seen.has(key) || !clear(a / 10, b / 10)) continue; seen.add(key); queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  const reach = ([a, b], what) => assert.ok([0, .1, -.1].some(u => [0, .1, -.1].some(v => seen.has(Math.round((a + u) * 10) * 200 + Math.round((b + v) * 10)))), at + ' unreachable ' + what + ' ' + [a, b]);
  reach(room.door, 'door'); reach(room.counter, 'counter'); room.spots.forEach(s => reach(s, s[2])); (room.shelves || []).forEach(s => reach(s, 'shelf'));
  for (const c of room.cast) assert.ok(room.solid.every(([l, f, r, t]) => c.x < l || c.x > r || c.z < f || c.z > t), at + ' somebody stands in the furniture');
  let calls = 0, triangles = 0, mirrored = 0; room.group.traverse(o => { if (!o.isMesh) return; assert.ok(o.layers.isEnabled(LAYER)); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), at); calls++; const behind = inGlass(o, room.mirror); mirrored += behind; triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 - behind; });
  assert.ok(calls <= 12 && triangles < (low ? 100000 : 150000) && mirrored < (low ? 100000 : 150000) / 2, at + ' budget ' + [calls, triangles, mirrored]);
  const spots = room.spots.map(s => s[2]).join(), plan = JSON.stringify([room.solid, room.counter, room.spots, room.seats]); room.dispose(); return { plan, spots, staff: room.cast.filter(c => c.role === 'staff').length, triangles };
}
for (const [kind, name, spots, staff, count] of [['cloth', '동네 옷가게', 'fit,fit', 1, 3], ['photo', '하루네컷', 'booth,booth,booth,booth', 0, 3], ['photo', '하루사진관', 'booth', 1, 1]]) {
  const plans = new Set(); let most = 0;
  for (let x = 0; x < 16; x++) { const a = verify(kind, name, x * 100, true), b = verify(kind, name, x * 100, false); assert.equal(a.plan, b.plan, 'a phone has the same room'); assert.equal(a.spots, spots); assert.equal(a.staff, staff); assert.ok(a.triangles <= b.triangles); plans.add(a.plan); most = Math.max(most, b.triangles); }
  assert.ok(plans.size >= count, name + ' plans ' + plans.size); console.log(kind, name, plans.size, 'plans, at most', most, 'triangles');
}
console.log('cloth-photo-rooms ok');
