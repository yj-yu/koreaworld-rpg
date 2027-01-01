// Ikseon-dong rules: node tests/visit-ikseon.mjs
import assert from 'node:assert/strict';
import * as C from '../public/visit/ikseon-core.js';

// somebody who follows the smell: turns at 1, eats when both sides are brown
const five = () => Array.from({ length: 5 }, (_, i) => C.newPiece(i));
function meal(at) { const L = five(), marks = []; for (let t = 0; t < 120 && marks.length < 5; t += .1) { for (const p of L) C.cook(p, .1); for (const p of L) if (p.state === 'grill' && p.heat[p.side] >= at) { if (p.turns) { marks.push(C.taste(p)); p.state = 'eaten'; } else C.turn(p); } } return marks; }
assert.deepEqual(meal(1), [3, 3, 3, 3, 3]); assert.equal(C.stars(meal(1)), 3);
assert.deepEqual(meal(1.6), [1, 1, 1, 1, 1]); assert.equal(C.stars(meal(1.6)), 1);
assert.deepEqual(meal(.5), [0, 0, 0, 0, 0]);
{ // left alone it turns black on one side and stays raw on the other
  const p = C.newPiece(0); for (let i = 0; i < 300; i++) C.cook(p, .1); assert(C.burnt(p) && !C.done(p)); assert.equal(C.taste(p), 0);
}
assert.equal(C.next(five())[0], 'wait');
{ const L = five(); for (const p of L) C.cook(p, 8); assert.deepEqual(C.next(L), ['turn', 1]); for (const p of L) { C.turn(p); C.cook(p, 8); } assert.deepEqual(C.next(L), ['eat', 1]); for (const p of L) p.state = 'eaten'; assert.equal(C.next(L)[0], 'end'); }
{ // one thumb on the E key, always at once what it offers at .85 or more: five pieces are done before any is black
  const L = five(), marks = []; let busy = 0; for (let t = 0; t < 200 && marks.length < 5; t += .1) { for (const p of L) C.cook(p, .1); if ((busy -= .1) > 0) continue; const [w, i] = C.next(L); if (w === 'eat') { marks.push(C.taste(L[i])); L[i].state = 'eaten'; busy = 2; } else if (w === 'turn' && L[i].heat[L[i].side] >= .85) { C.turn(L[i]); busy = .7; } }
  assert.equal(marks.length, 5); assert(marks.every(m => m > 0), marks.join()); assert(C.stars(marks) >= 2, marks.join());
}
// the claw
let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, T = C.toys(rnd);
assert(T.length >= 6); assert(T.every(t => Math.abs(t.u) <= C.BOX && Math.abs(t.v) <= C.BOX));
assert.deepEqual(C.grab({ u: T[2].u, v: T[2].v }, T, .99), { toy: 2, lift: 1 }); assert.equal(C.grab({ u: 9, v: 9 }, T, 0).toy, -1);
{ const g = C.grab({ u: T[1].u + .06, v: T[1].v }, T, .9); assert(g.lift < 1); T[1].gone = 1; assert.notEqual(C.grab({ u: T[1].u, v: T[1].v }, T, .5).toy, 1); }
{ const c = { u: 0, v: 0 }; for (let i = 0; i < 100; i++) C.steer(c, 1, 0, .1); assert.equal(c.u, C.BOX); }
assert(C.open('cafe', 12) && !C.open('cafe', 9) && !C.open('meat', 10));
for (const [n, w, ...P] of C.LANES) { assert(w > 1.5 && P.length > 1, n); for (const [x, z] of P) assert(x > 1000 && x < 1140 && z > -830 && z < -700); }
console.log('visit-ikseon ok');
