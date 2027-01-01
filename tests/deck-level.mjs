// How a surveyed deck is set on the game's ground: only height differences count, joints meet, ramps land.
import assert from 'node:assert/strict';
import { levelDeck, shiftAt, REACH } from '../public/structs/deck-survey/level.js';
import { deckLeveller } from '../public/structs/deck-survey/worker.js';

const line = (x0, x1, step = 5) => Array.from({ length: Math.round((x1 - x0) / step) + 1 }, (_, i) => [x0 + i * step, 0]), LIFT = .1;
// a viaduct: from the ground at 0 up to 9 m over the streets, down to the ground at 600. Survey zero is 25 m off the game's.
const over = x => 9 * Math.min(1, Math.max(0, x / 150), Math.max(0, (600 - x) / 150)), Q = [];
for (let x = 0; x <= 600; x += 30) Q.push([x, 0, 125 + over(x)]);
const streets = []; for (let x = -80; x <= 680; x += 40) for (const z of [-30, 30]) streets.push([x, z, 125]);
streets.push([0, 0, 125], [600, 0, 125]);
const hill = (x, z) => 100 + 1.5 * Math.sin(x / 45) + .01 * z, level = deckLeveller({ decks: [{ Q, land: [true, true] }], anchors: streets }, hill, () => true);
const P = line(0, 600), Y = P.map(() => 0); assert.ok(level(P, Y, LIFT));
const at = x => Y[x / 5];
assert.ok(Math.abs(at(0) - hill(0, 0) - LIFT) < 1e-9 && Math.abs(at(600) - hill(600, 0) - LIFT) < 1e-9, 'both ramps meet the road');
for (let x = 200; x <= 400; x += 5) assert.ok(Math.abs(at(x) - 109.1) < 1.6, `9 m over the streets at ${x}: ${at(x)}`);
for (let i = 1; i < Y.length; i++) assert.ok(Math.abs(Y[i] - Y[i - 1]) < .65, 'no step, and no steeper than a ramp over uneven ground');
const bump = Y.slice(40, 81).map((y, i, a) => i > 1 ? Math.abs(y - 2 * a[i - 1] + a[i - 2]) : 0); assert.ok(Math.max(...bump) < .02, 'the terrain does not show in the deck');

// cut in two records, each worked out alone: same height at the joint
const two = [[0, 300, [true, false]], [300, 600, [false, true]]].map(([a, b, land]) => { const p = line(a, b), y = p.map(() => 0), q = Q.filter(v => v[0] >= a && v[0] <= b); deckLeveller({ decks: [{ Q: q, land }], anchors: streets }, hill, () => true)(p, y, LIFT); return y; });
assert.ok(Math.abs(two[0].at(-1) - two[1][0]) < 1e-4, 'the records meet');
// drawn the other way round
const back = P.slice().reverse(), yb = back.map(() => 0); level(back, yb, LIFT); yb.reverse().forEach((y, i) => assert.ok(Math.abs(y - Y[i]) < .05));

// a deck beside this one, one past its end, and a place with no ground road in reach keep the estimate
for (const p of [P.map(([x]) => [x, 9]), line(300, 700)]) { const y = p.map(() => 7); assert.equal(level(p, y, LIFT), false); assert.ok(y.every(v => v === 7)); }
assert.equal(levelDeck(P, () => 130, [[0, REACH + 1, 125, 100]], P.map(() => 100), LIFT, [true, true]), null);
assert.equal(shiftAt([], 0, 0), null);
const blind = deckLeveller({ decks: [{ Q, land: [true, true] }], anchors: streets }, hill, () => false), y0 = P.map(() => 3); assert.equal(blind(P, y0, LIFT), false, 'no terrain at hand, no guess');
// a bridge cut at a tunnel mouth stands on the ground there
const cut = line(300, 600), yc = cut.map(() => 0); level(cut, yc, LIFT, [[300, 0]]); assert.ok(Math.abs(yc[0] - hill(300, 0) - LIFT) < 1e-9);
// a mound of the terrain never swallows the deck
const mound = (x, z) => hill(x, z) + (Math.abs(x - 300) < 40 && Math.abs(z) < 20 ? 14 : 0), ym = P.map(() => 0); deckLeveller({ decks: [{ Q, land: [true, true] }], anchors: streets }, mound, () => true)(P, ym, LIFT);
P.forEach(([x], i) => assert.ok(ym[i] >= mound(x, 0) + LIFT - 1e-9));
console.log('deck-level ok');
