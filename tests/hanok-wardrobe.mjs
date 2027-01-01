// Hanbok visitors in Jeonju Hanok Village (public/npc/hanok-wardrobe.js): who wears one, that every piece is in the packs, colours, and the edge.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { castLooks } from '../public/people/walkers.js';
import { PLACES, near, wears, dressWalker, colour } from '../public/npc/hanok-wardrobe.js';

const ids = JSON.parse(readFileSync(new URL('../public/models/citizens/manifest.json', import.meta.url))).archetypes;
const pack = (name, sex) => ['', '-' + sex].some(s => existsSync(new URL(`../public/people-packs/${name}${s}.kpl`, import.meta.url)));
for (const season of ['w', 'm', 's']) {
  const plain = castLooks(ids, 1, { season }), cast = castLooks(ids, 1, { season }, dressWalker), hanbok = cast.filter(m => m.look.wear.some(w => w.name === 'jeogori'));
  assert.equal(cast.length, plain.length, 'the same number of shapes, so the same cost');
  assert.ok(hanbok.length / cast.length > .1 && hanbok.length / cast.length < .3, season + ' ' + hanbok.length);
  for (const m of hanbok) {
    assert.ok(wears(m.arch, m.k));
    assert.match(m.look.dye.top, /^(jeogori|durumagi)$/); assert.equal(m.look.dye.bottom, m.female ? 'chima' : 'baji');
    for (const w of [...m.look.wear, m.look.shoes]) assert.ok(pack(w.name, m.look.sex), w.name + ' ' + m.look.sex);
  }
  assert.ok(new Set(hanbok.map(m => m.female)).size === 2);
}
const got = { hs: 1, c: 0x101010, lk: [1, 2, 3] };
assert.equal(colour(got, 'kr-youth-f', 7, 'puffer'), got);
const seen = new Set(Array.from({ length: 200 }, (_, i) => colour(got, 'kr-youth-f', i * 977, 'jeogori').lk[2]));
assert.ok(seen.size > 6); assert.deepEqual(got.lk, [1, 2, 3]);
const at = PLACES[0], toX = lo => (lo - at[2]) * 9e4, toZ = la => -(la - at[1]) * 111e3;
assert.ok(near(0, 0, toX, toZ)); assert.ok(!near(1000, 0, toX, toZ)); assert.ok(near(1000, 0, toX, toZ, true)); assert.ok(!near(1400, 0, toX, toZ, true));
console.log('PASS hanok wardrobe');
