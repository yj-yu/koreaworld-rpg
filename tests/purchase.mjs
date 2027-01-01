// What customers carry out of a shop (public/npc/purchase.js): every thing has a shape and a name of its own, the shares add up, and
// the shop kinds are the ones the game knows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEAVES, purchase } from '../public/npc/purchase.js';
import { shopAtFront } from '../public/interact/doorway.js';
import { HELD } from '../public/people/props.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), kinds = JSON.parse(read('public/data/city-interact.json')).rooms;
const shapes = new Set();
for (const [kind, list] of Object.entries(LEAVES)) {
  assert.ok(kinds[kind], kind + ' is a shop kind'); const sum = list.reduce((n, x) => n + x[0], 0); assert.ok(sum > 5 && sum <= 90, `${kind}: ${sum} percent carry something, never everybody`);
  for (const [, id, colour, code] of list) { assert.ok(HELD[id], id); shapes.add(id + colour); if (id !== 'cup') assert.equal(code < 4, HELD[id][0] === 'hang', id + ': a bag hangs, the rest lies in the hand'); }
  const n = 4000, got = Array.from({ length: n }, (_, i) => purchase(kind, (i + .5) / n, false)); assert.ok(Math.abs(got.filter(Boolean).length / n - sum / 100) < .01, kind);
}
assert.ok(shapes.size <= 20, `${shapes.size} shapes: each one is built and kept`);
const iced = cold => { const all = Array.from({ length: 1000 }, (_, i) => purchase('cafe', i / 1000, cold)).filter(x => x?.code >= 4); return all.filter(x => x.id === 'cup-iced').length / all.length; };
assert.ok(Math.abs(iced(true) - .4) < .01 && Math.abs(iced(false) - .75) < .01, 'iced in winter too, but less');
for (const kind of ['bank', 'hosp', 'hair', 'gym', 'kara', undefined]) assert.equal(purchase(kind, 0), null);
const a = purchase('cafe', 0), b = purchase('cafe', 0); assert.notEqual(a, b, 'each has its own');
// habits.js shows the thing itself, npc.js forgets it when somebody else takes that place
assert.match(read('public/people/habits.js'), /buy \? \[buy\.id, buy\.colour\]/); assert.match(read('public/npc/npc.js'), /a\.buy\.who !== n\) a\.buy = undefined/);
// Older streets have flat glass coordinates and a separate sign. A customer
// takes the purchase from the door they walked to, even off the sign centre.
assert.match(read('public/interact/city-interact.js'), /return shopAtFront\(out, p, g\.scene\?\.userData, isOpen, customer\)/);
const sign = { name: '다방', sk: 'cafe', x: 4, z: 3, nx: 0, nz: 1, signY: 3.2 };
const front = shopAtFront([sign], { x: 5, y: 0, z: 4.6 }, { shopDoors: [3, 3, 0, -1, 5, 3.2, 0, 1] }, () => true, true);
assert.deepEqual([front.sk, front.x, front.z, front.door], [sign.sk, 5, 3.2, true]);
assert.ok(a && HELD[a.id]);
assert.deepEqual(purchase(front.sk, 0), a);
console.log('purchases ok:', Object.keys(LEAVES).length, 'shop kinds,', shapes.size, 'shapes');
