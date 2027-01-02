import assert from 'node:assert/strict';
import { site, grounds, coordinate, footprint, axes, count, mask } from '../public/journey/kiln/excavation/sites.js';
import { evidence, hypothesis, choices, possible, distribution, progress } from '../public/journey/kiln/excavation/deduction.js';
import { complete, decode, expedition, restore, summary } from '../public/journey/kiln/excavation/field.js';
import { archive } from '../public/journey/kiln/excavation/archive.js';

assert.equal(site(6), null);
assert.equal(site(1, 10000), null);
assert.equal(coordinate(5, 24), 'E5');
assert.deepEqual(footprint(4, 'cross', 0), [0, 1, 4]);
assert.deepEqual(footprint(4, 'diagonal', 3), [3, 6]);
assert.deepEqual(footprint(4, 'square', 15), [15]);

// Brute force every small grid independently of the row search.
const masks = new Map();
for (let bits = 0; bits < 65536; bits++) {
  if (count(bits) !== 4) continue;
  const { rows, cols } = axes(4, bits);
  const key = JSON.stringify({ rows, cols });
  if (!masks.has(key)) masks.set(key, []);
  masks.get(key).push(bits);
}
const scan = { area: mask([0, 1, 4, 5]), total: 2 };
for (const [key, maps] of masks) {
  const data = { size: 4, ...JSON.parse(key) };
  assert.deepEqual(possible(data).sort((a, b) => a - b), maps);
  const subset = maps.filter(bits => (bits & 3) === 1 && count(bits & scan.area) === 2);
  assert.deepEqual(possible(data, [scan], 3, 1).sort((a, b) => a - b), subset);
}
const conflict = hypothesis([1, 2, 4], { yes: 3, no: 4 });
assert.deepEqual(conflict.filtered, []);
assert.deepEqual(conflict.conflict, [0, 1]);

const memory = new Map();
const storage = { getItem: k => memory.get(k), setItem: (k, v) => memory.set(k, v) };
const book = archive(storage);
let layers = 0;
for (const index of grounds.keys()) {
  const place = site(index);
  const game = expedition(place);
  const initial = game.state;
  assert.ok(!game.act('next'));
  assert.ok(!game.act('brush', -1));
  assert.ok(!game.act('mark', 0.5));
  for (let n = 0; n < 80 && !game.state.finished; n++) {
    const { depth } = game.state;
    const layer = place.layers[depth];
    const track = game.state.layers[depth];
    const remaining = progress(layer, track);
    assert.equal(remaining.row.reduce((s, r) => s + r.needed, 0), layer.pieces - count(track.recovered));
    if (complete(game.state)) {
      assert.ok(game.act('next'));
      layers++;
      continue;
    }
    const { maps, guaranteed } = evidence(layer, track);
    assert.ok(maps.includes(layer.buried));
    if (guaranteed.length) {
      const i = guaranteed[0].i;
      assert.ok(game.act('mark', i));
      assert.ok(game.act('brush', i));
      assert.ok(!game.act('brush', i));
    } else {
      const options = choices(layer.size, place.ground.tools, maps, track.scans);
      const next = options[0];
      assert.ok(next);
      assert.ok(options.every(row => row.worst >= next.worst));
      assert.equal(distribution(maps, next.area).totals.reduce((a, b) => a + b, 0), maps.length);
      assert.ok(game.act(next.tool, next.cell));
      assert.ok(!game.act(next.tool, next.cell));
      const later = evidence(layer, game.state.layers[depth]);
      assert.ok(later.maps.length <= next.worst);
    }
    assert.deepEqual(restore(game.code).state, game.state);
  }
  assert.equal(summary(game.state).stars, 3);
  assert.equal(initial.layers[0].exposed, 0);
  assert.ok(!game.act('brush', 0));
  assert.ok(game.undo());
  assert.ok(!game.state.finished);
  assert.ok(game.redo());
  assert.ok(book.load(game.code));
  assert.ok(book.saved);
  assert.equal(archive(storage).code(index), game.code);
  assert.equal(decode(game.code + '00'), null);
}
assert.equal(layers, 13);
assert.equal(book.stars, 18);
for (const bad of ['KEX1/00/0/', 'KEX1/0/1/50', 'KEX1/0/0/01a', 'KEX1/0/0/gg', 'KEX1/0/0/20', 'KEX1/0/0/0000']) {
  assert.ok(!book.load(bad));
}
for (const index of grounds.keys()) {
  for (const variant of [1, 111, 7291, 9999]) {
    for (const layer of site(index, variant).layers) {
      assert.equal(count(layer.buried), layer.pieces);
      assert.ok(possible(layer).includes(layer.buried));
    }
  }
}
const long = expedition(site(0));
for (let i = 0; i < 1500; i++) assert.ok(long.act('mark', i % 16));
assert.deepEqual(restore(long.code).state, long.state);
const offline = archive({ setItem() { throw Error('No storage'); } });
assert.ok(offline.load(book.code(5)));
assert.equal(offline.stars, 3);
assert.equal(offline.saved, false);
console.log('Kiln grounds verified', layers, 'layers and', masks.size, 'sets of margins');
