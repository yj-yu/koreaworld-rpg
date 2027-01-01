// Converted brick houses: inside the areas a low brick wall without real signs on its ground floor gets brick instead of a board.
import assert from 'node:assert/strict';
import { AREAS, SHARE, PLATE, bared, bayKey, cafeFronts, cafeLook, cafePieces } from '../public/props-ext/cafe-fronts.js';
import { FACE, STRIDE, sample } from '../public/props-ext/facade-relief.js';
import { plateParts, shopFronts, isLobby } from '../public/props-ext/shop-frames.js';
import { shopWords } from '../public/props-ext/shop-words.js';

const [ax, az] = AREAS[0], tx = Math.floor(ax / 500), tz = Math.floor(az / 500);
const seed = Array.from({ length: 500 }, (_, i) => i).find(s => sample(s, -61, 1) < SHARE && [0, 1, 2].every(b => !isLobby(s, b)));
const attr = array => ({ array: new Float32Array(array) }), v = (1 + 2 * seed) * 512;
const shop = (x, z) => ({ userData: {}, attributes: { position: attr([x, 10, z, x + 13.5, 10, z, x + 13.5, 14.2, z, x, 14.2, z]), normal: attr(Array(4).fill([0, 0, 1]).flat()), uv: attr([0, v, 3, v, 3, v + 1, 0, v + 1]) } });
const face = (x, z, top, rgb) => { const F = new Float32Array(FACE); F.set([x, z, x + 13.5, z, 14.2, top, 0, 3, 0, 1, 4.2, 4.2, 0, 1, ...rgb, ...rgb, seed, 0]); return F; };
const all = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const BRICK = [.4, .133, .076], G = shop(ax, az), run = (F, rects = [], g = G) => all(cafeFronts(F, g, rects, tx, tz));

const got = run(face(ax, az, 17.4, BRICK));
assert.equal(got.bays.size, 3);
assert.equal(got.pieces.length, 5, 'one band and four piers');
assert.equal(got.spots.length, 6);
const band = got.pieces[0];
assert.ok(Math.abs(band[2] - 13.5) < 1e-3 && band[4] > 12.9 && Math.abs(band[5] - 14.2) < 1e-4);
for (const p of got.pieces.slice(1)) assert.ok(p[2] <= .41 && p[4] < 10 && Math.abs(p[5] - band[4]) < 1e-6, 'piers reach from the pavement to the band');
assert.equal(run(face(ax, az, 30, BRICK)).bays.size, 0, 'tall buildings keep their boards');
assert.equal(run(face(ax, az, 17.4, [.5, .5, .5])).bays.size, 0, 'only brick');
assert.equal(run(face(ax, az, 17.4, BRICK), [ax + 6, az + .1, 13.2, 14, 1.4, 0, 1]).bays.size, 0, 'a real shop sign keeps the wall as it was');
assert.equal(run(face(ax, az, 17.4, BRICK), [ax + 6, az + .1, 14.5, 15.3, 1.4, 0, 1]).bays.size, 3, 'a sign on an upper floor does not matter');
const far = shop(0, 0);
assert.equal(all(cafeFronts(face(0, 0, 17.4, BRICK), far, [], 0, 0)).bays.size, 0, 'elsewhere nothing changes');

const out = [];
for (let x = -2; x < 3; x++) for (let z = -1; z < 2; z++) cafePieces(got.pieces, (Math.floor(ax / 32) + x) * 32, (Math.floor(az / 32) + z) * 32, 32, (nx, nz, ...w) => out.push(w));
assert.equal(out.length, 5, 'each piece belongs to one cell');
for (const w of out) assert.ok(w.length === STRIDE && w.every(Number.isFinite) && w[6] < 0 && w[19] === 0);

// Same key on both sides: the letters on a converted front are small and lie on the wall.
const words = () => { const w = []; all(shopWords(G, [], ax + 6, az + 6, (...a) => w.push(a))); return w; }, before = words();
G.userData.cafe = got.bays;
const [f] = shopFronts(G.attributes.position.array, G.attributes.normal.array, G.attributes.uv.array, ax, az);
assert.ok(got.bays.has(bayKey(f, 0)));
const after = words();
assert.ok(before.length === 3 && before.every(w => w[8] > .45));
assert.ok(after.length >= 3 && after.every(w => w[8] < .35 && w[4] < .1));
assert.deepEqual(plateParts(4.5, 0, null), []);
for (let b = 0; b < 20; b++) for (const p of plateParts(4.5, b, cafeLook(seed, b))) assert.ok(p[2] >= PLATE.y && p[0] >= 0 && p[1] <= 4.5 && p[4] + p[5] < .8, 'over head height, less than 80 cm from the wall');

bared.set('a', got.spots);
assert.ok(bared.at(ax + 2.25, az) && !bared.at(ax + 4.5, az)); bared.set('a'); assert.ok(!bared.at(ax + 2.25, az) && bared.rev === 2);
console.log('[PASS] converted fronts: ' + got.pieces.length + ' pieces for ' + got.bays.size + ' bays');
