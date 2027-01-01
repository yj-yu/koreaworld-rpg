// Who walks north of the border and what they wear.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { sleeveShare } from '../public/npc/walk-style.js';
import { castLooks } from '../public/people/walkers.js';
import { wardrobe, dressWalker } from '../public/npc/north-wardrobe.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const base = 'models/citizens/';
const ids = JSON.parse(read(base+'manifest.json')).archetypes.map(a => a.id);
const usable = ids.map((_,i) => i);
const py = wardrobe(true, sleeveShare(21)), province = wardrobe(false, sleeveShare(21));
assert.equal(wardrobe(true, sleeveShare(undefined, 12)), wardrobe(true, sleeveShare(-3)));
assert.equal(wardrobe(false, sleeveShare(undefined, 8)), wardrobe(false, sleeveShare(27)));
const seen = new Set();
let workers = 0, regional = 0;
for (let i = 0; i < 1024; i++) {
  const cityId = ids[py.pick(ids, usable, i, i % 7 === 0, false, 13)];
  seen.add(cityId);
  workers += cityId === 'kr-worker';
  regional += ids[province.pick(ids, usable, i, i % 7 === 0, false, 13)] === 'kr-worker';
  assert.ok(!ids[py.pick(ids, usable, i, false, true, 13)].includes('child'));
  assert.ok(!ids[py.pick(ids, usable, i, false, false, 18)].includes('child'));
  assert.ok([1,3].includes(py.pick(ids, [1,3], i, false, false, 13)));
  const look = py.look(cityId,i);
  assert.deepEqual(look, py.look(cityId,i));
  assert.ok([look.hs, look.wf, look.c, ...look.lk].every(Number.isFinite));
}
assert.deepEqual(seen, new Set(ids));
assert.ok(regional > workers);
const top = (capital, t) => wardrobe(capital, sleeveShare(t)).look('kr-office-f', 232).c;
assert.notEqual(top(true, -3), top(true, 26));
assert.notDeepEqual(py.look('kr-office-m',3), province.look('kr-office-m',3));

for(const id of ['kr-child-boy','kr-child-girl']){
  const palette=t=>new Set(Array.from({length:128},(_,i)=>wardrobe(true,sleeveShare(t)).look(id,i).c));
  const cold=palette(-3);
  assert.ok(cold.size>4);
  assert.deepEqual(cold,palette(7.9));
  assert.ok([...palette(8),...palette(25)].every(c=>!cold.has(c)));
}

// Realistic walkers borrow one body and keep its outfit as the view
// moves in. Colours are chosen when a walker is spawned, including
// whether the outermost visible layer is a light shirt or a dark coat.
const archs = ids.map(id => ({ id }));
for (const share of [1, .6]) for (const [season, t] of [['s', 29], ['m', 16], ['w', -6]]) {
  const air = { season, temp: t }, original = castLooks(archs, share, air);
  const cast = castLooks(archs, share, air, dressWalker);
  const identity = m => [m.arch, m.k, m.age, m.look.sex, m.look.face, m.look.hair, m.look.shape];
  assert.deepEqual(cast.map(identity), original.map(identity));
  assert.deepEqual(cast, castLooks(archs, share, air, dressWalker));
  assert.deepEqual(original, castLooks(archs, share, air), 'a return south must keep the original wardrobe');
  const city = wardrobe(true, sleeveShare(t)), coast = wardrobe(false, sleeveShare(t));
  for (const { arch, look, k, denim, blue } of cast) {
    assert.ok(!denim && !blue);
    assert.ok(look.wear.some(w => w.name === look.dye.top));
    assert.ok(look.wear.some(w => w.name === look.dye.bottom));
    assert.ok(!look.props.some(p => p.name === 'tie'));
    const names = look.wear.map(w => w.name);
    const pupil = arch.startsWith('kr-child');
    assert.equal(look.props.some(p => p.name === 'neckerchief'), pupil && season !== 'w');
    if (pupil) {
      assert.ok(names.some(n => n === 'shirt' || n === 'shirt-short'));
      assert.ok(names.includes('skirt-school') || names.includes('slacks'));
      const bag = look.props.find(p => p.name === 'backpack');
      if (bag) assert.ok(bag.narrow && bag.colour !== '#f4c422');
    }
    if (season === 'w') assert.ok(names.some(n => /^(puffer|coat|jacket-work)/.test(n)));
    if (names.includes('blazer')) assert.ok(names.some(n => /shirt|blouse/.test(n)));
    for (const item of [...look.wear, look.shoes]) {
      assert.ok(item.tint.length === 3 && item.tint.every(Number.isFinite));
      assert.ok(existsSync(new URL('../public/people-packs/' + item.name + '-' + look.sex + '.kpl', import.meta.url)), item.name);
    }
    for (const place of [city, coast]) {
      const { c, lk } = place.look(arch, k, look.dye.top);
      assert.equal(lk[2], place.look(arch, k).lk[2]);
      if (pupil && season === 's') assert.ok((c >>> 16) > 190 && (c & 255) > 190);
    }
  }
  const workers = cast.filter(m => m.arch === 'kr-worker');
  assert.ok(workers.some(m => m.look.wear.every(w => !w.name.startsWith('work-vest'))));
  if (season === 'm') {
    assert.ok(workers.some(m => m.look.dye.top === 'jacket-work'));
    assert.notEqual(city.look('kr-office-m', 1, 'blazer').c, coast.look('kr-office-m', 1, 'blazer').c);
  }
}

console.log('[PASS] KP anonymous street clothing', ids.length, 'kinds');
