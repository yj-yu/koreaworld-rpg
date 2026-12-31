// Cloth canopies in the same local wall frame at every relief level.
import assert from 'node:assert/strict';
import { front, writer, S } from '../public/props-ext/storefront-kit.js';
import { front as hillside } from '../public/props-ext/itaewon.js';

function draw(lv, open, rise, h = 4.2, style) {
  const W = writer(), w = 4;
  W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: h / 4.2 });
  const o = style ? { k: 'shop', style } : { k: 'cafe', out: [], hood: lv === 1 ? 'stripes' : 'cloth' };
  const grade = (a, d, overhead) => overhead ? rise * a / (w - .04) : 0;
  (style ? hillside : front)(W, o, w, 1, lv, () => true, open, h, grade);
  return W;
}

// The upper edge of the patterned valance and the bottom of the roof
// fascia must meet without drawing two different colours at the same depth.
function edge(W, depth) {
  const faces = [];
  for (let j = 0; j < W.P.length; j += 12) {
    if (W.N[j + 2] !== 1 || W.P[j + 2] !== depth || W.P[j + 3] - W.P[j] < 1) continue;
    faces.push([W.P[j + 1], W.P[j + 7], W.F[j]]);
  }
  assert.equal(faces.length, 2);
  const [lip, cloth] = faces;
  assert.ok(cloth[2] === S.cloth || cloth[2] === S.stripes);
  assert.equal(cloth[1], lip[0]);
  assert.ok(cloth[1] > cloth[0]);
  return cloth[0];
}
for (const lv of [0, 1, 2]) for (const open of [true, false]) {
  const flat = draw(lv, open, 0);
  assert.ok(Math.abs(edge(flat, 1) - 2.36) < 1e-6);
  for (const [rise, height] of [[.96, 4.2], [.6, 4.2], [0, 2.9]]) {
    const W = draw(lv, open, rise, height);
    assert.ok(edge(W, 1) >= rise + 1.979);
    for (let j = 0; j < W.P.length; j += 3) {
      if (W.P[j + 2] > .35) assert.ok(W.P[j + 1] >= rise + 1.97, 'low cloth or hanging light');
      assert.ok(W.P[j + 2] <= 1, 'longer projection');
    }
    assert.ok(W.triangles <= flat.triangles);
  }
  const rolled = draw(lv, open, 1.05);
  assert.ok(rolled.P.every((v, i) => i % 3 !== 2 || v <= .35));
  assert.ok(rolled.triangles < flat.triangles);
  for (const style of ['B', 'T']) edge(draw(lv, open, 0, 4.2, style), .61);
}

// At the bakery the black cloth meets the next bay. At the cake shop each
// window has its own shade. Both still roll up on a steep approach.
for (const hood of ['continuous', 'inset']) for (const lv of [0, 1, 2]) {
  const canopy = rise => {
    const W = writer();
    W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 });
    front(W, { k: 'cafe', hood, out: [] }, 4, 1, lv, () => true, true, 4.2, () => rise);
    return W;
  };
  const flat = canopy(0), margin = hood === 'continuous' ? 0 : .23;
  const xs = flat.P.filter((x, i) => i % 3 === 0 && flat.P[i + 2] === 1);
  assert.deepEqual([Math.min(...xs), Math.max(...xs)], [margin, 4 - margin]);
  assert.ok(edge(flat, 1) > 2.3);
  assert.ok(edge(canopy(.96), 1) >= 2.939);
  assert.ok(canopy(1.05).P.every((v, i) => i % 3 !== 2 || v <= .35));
}
console.log('storefront awnings OK');
