// Individual shop fronts (public/props-ext/storefronts.js, storefront-kit.js) and their data. Run: node tests/storefronts.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DISTRICTS, FILES, LIMIT, RANGE, around, wallIndex } from '../public/props-ext/storefronts.js';
import { FITTINGS, doorOf, front, KINDS, OUT, writer } from '../public/props-ext/storefront-kit.js';
import { areaOf, check, small, src } from '../scripts/snu-station/fronts.mjs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// data: valid, in its own area, and the short copy is up to date
const files = FILES.map(a => { const j = JSON.parse(readFileSync(src(a), 'utf8')); assert.deepEqual(check(a, j), [], a); assert.equal(read(`public/data/storefronts/${a}.json`), small(j), `run node scripts/snu-station/fronts.mjs (${a})`); return j; });
assert.equal(areaOf(-2039, 9735), 'sharosu'); assert.equal(areaOf(0, 0), 'mugyo'); assert.equal(areaOf(0, 60000), null);
assert.equal(areaOf(-4622, 1112), 'hongdae-red-road'); assert.equal(areaOf(-4450, 2200), 'hongdae-club');
assert.equal(areaOf(590, 420), 'myeongdong'); assert.equal(areaOf(1000, 200), 'jongno-euljiro');
// Nearby disjoint districts must stream together. Every district covers its box.
DISTRICTS.forEach(({ box: b, tiles: t, group }, i) => {
  assert.ok(Math.floor(b[0] / 500) >= t[0] && Math.floor(b[1] / 500) <= t[1] && Math.floor(b[2] / 500) >= t[2] && Math.floor(b[3] / 500) <= t[3], 'tiles ' + i);
  for (const { box: c, pad, files: [name], group: other } of DISTRICTS.slice(i + 1)) {
    const gap = Math.max(c[0] - b[1], b[0] - c[1], c[2] - b[3], b[2] - c[3]);
    if (group && group === other) assert.ok(gap > 0, 'grouped districts must have distinct walls');
    else if (name !== 'myeongdong' || i !== 2) assert.ok(gap > 400, 'districts too close');
    // Myeongdong lies in the corner of the Jongno box: no Jongno front may be near enough to be missed there
    else for (const f of DISTRICTS[2].files) for (const { at: [x, z] } of files[FILES.indexOf(f)].walls) assert.ok(Math.max(c[0] - x, x - c[1], c[2] - z, z - c[3]) > pad + RANGE, `${f} ${x}, ${z}: too near to Myeongdong`);
  }
});
// Cross Daeheung to Eunhaeng, including the tile boundary at x = 39500.
assert.deepEqual(around(39375, 137560).files, ['daeheung-culture']);
for (const x of [39495, 39500, 39520]) {
  const both = around(x, 137560);
  assert.deepEqual(both.files, ['eunhaeng-skyroad', 'daeheung-culture']);
  assert.deepEqual(both.tiles, [[79, 79, 274, 275], [78, 78, 275, 275]]);
}
assert.deepEqual(around(39620, 137560).files, ['eunhaeng-skyroad']);
assert.ok(check('sharosu', { walls: [{ at: [-2039, 9735], face: 10, bays: [{ k: 'cafe', c: 'red' }], note: 'x' }] }).length === 1, 'a colour that is not one');

// a wall is found by its middle and by the way it faces, not from behind
const find = wallIndex(files), w = files[0].walls[0], f = w.face * Math.PI / 180;
assert.equal(find(w.at[0] + .3, w.at[1], Math.sin(f), -Math.cos(f)), w);
assert.equal(find(w.at[0], w.at[1], -Math.sin(f), Math.cos(f)), null);
assert.equal(find(w.at[0] + 900, w.at[1], Math.sin(f), -Math.cos(f)), null);

// A shop that turns the corner on a sloping street. Sample the same
// pavement under every foot, including both sides of the door.
{
  const drawOn = (out, bay, ground) => {
    const W = writer();
    W.put({ x: -5, y: 12, z: 9, rx: 0, rz: 1, nx: -1, nz: 0, ky: 1, ground });
    front(W, { k: 'clean', out, s: 1 }, 4.5, bay);
    return W.P;
  };
  for (const bay of [0, 1]) {
    const bare = drawOn([], bay, () => 12).length;
    const slope = (x, z) => 12 + .085 * (z - 11) - .12 * (x + 5);
    for (const item of ['crates', 'bench', 'board', 'planter', 'chairs', 'stools']) {
      const level = drawOn([item], bay, () => 12), hill = drawOn([item], bay, slope);
      assert.equal(hill.length, level.length);
      const feet = new Set();
      let rise;
      for (let i = bare; i < level.length; i += 3) {
        const [x, y, z] = hill.slice(i, i + 3);
        if (level[i + 1] !== 12) {
          rise ??= y - level[i + 1];
          assert.ok(Math.abs(y - level[i + 1] - rise) < 1e-6, item + ' tilts above its feet');
          continue;
        }
        assert.ok(Math.abs(y - slope(x, z)) < 1e-6, item + ' floats or sinks');
        feet.add(x + ',' + z);
      }
      assert.ok(feet.size >= 4, item + ' needs supports on both sides');
      if (item === 'crates') {
        const heights = level.slice(bare).filter((_, i) => i % 3 === 1);
        assert.equal(new Set(heights).size, 4, 'three stacked crates touch at two shared heights');
      }
    }
    // A long window box can be stepped between shrubs on a hill.
    const row = drawOn(['hedge'], bay, slope), flat = drawOn(['hedge'], bay, () => 12);
    assert.ok(flat.length > bare && row.length > flat.length, 'keep the shrubs on a stepped footing');
    const ends = new Set(), rims = new Map();
    for (let i = bare; i < row.length; i += 3) {
      const [x, y, z] = row.slice(i, i + 3);
      if (Math.min(Math.abs(x + 5.39), Math.abs(x + 5.73)) > 1e-6) continue;
      const h = y - slope(x,z);
      if (h < .07) {
        assert.ok(Math.abs(h) < 1e-6, 'hedge base follows the slope');
        ends.add(x + ',' + z);
      } else {
        if (!rims.has(y)) rims.set(y, new Set());
        rims.get(y).add(x + ',' + z);
      }
    }
    assert.ok(ends.size >= 6 && rims.size >= 2 && [...rims.values()].every(r => r.size === 4));
    const step = (x, z) => 12 + (x < -5.32 ? .15 : 0);
    assert.equal(drawOn(['bench'], bay, step).length, bare, 'no bench straddles a step');
  }
}

const draw = (o, width, bay, lv = 2, can) => { const W = writer(); W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 }, 5); front(W, { s: 5, ...o }, width, bay, lv, can); return W; };
// A stepped entrance falls back to a single tread or an unobstructed walk.
for (const [room, expected] of [[1, .66], [.45, .33], [.2, 0]]) {
  const W = draw({ k: 'grill', hood: 'none', lamp: null, out: ['terrace'] }, 4, 0, 2, (a, d) => d < room);
  const steps = W.P.filter((v, i) => i % 3 === 2 && v >= .32 && W.P[i - 1] <= .12);
  assert.equal(Math.max(0, ...steps), expected);
}
// Dunsan grill. The walk drops from .206 to .409 m below the doorway.
for (const bay of [0, 1]) {
  const W = writer();
  W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 });
  front(W, { k: 'grill', hood: 'none', out: ['terrace'] }, 4.76, bay, 2, () => true, true, 4.2, a => -.206 - .203 * a / 4.76);
  const edge = W.P.filter((y, i) => i % 3 === 1 && W.P[i + 1] === .915);
  assert.ok(edge.length && Math.max(...edge) < 0 && Math.min(...edge) >= -.15);
  assert.ok(W.P.some((z, i) => i % 3 === 2 && z === .64 && W.P[i - 1] === .012));
}
// The planted bed remains outside the opening for either door orientation.
for (const width of [2.7, 4.13, 6.2]) for (const bay of [0, 1]) {
  const opts = { k: 'cafe', win: 'pastry', hood: 'inset', out: ['hedge'] };
  const W = draw(opts, width, bay), [a, b] = doorOf(width, bay);
  assert.ok(W.triangles < 900);
  const plants = W.P.filter((x, i) => i % 3 === 0 && W.P[i + 1] < 1 && W.P[i + 2] > .38);
  assert.ok(plants.length && plants.every(x => x <= a || x >= b));
  const tight = draw(opts, width, bay, 2, () => false);
  assert.equal(tight.triangles, draw({ ...opts, out: [] }, width, bay, 2, () => false).triangles);
}
let most = 0;
for (const k of Object.keys(KINDS)) for (const width of [2.7, 3.6, 4.5, 6.2]) for (const bay of [0, 1, -3]) {
  const W = draw({ k, out: OUT }, width, bay), [a, b] = doorOf(width, bay), at = i => W.P.slice(i * 3, i * 3 + 3);
  most = Math.max(most, draw({ k }, width, bay).triangles);
  assert.ok([...W.P, ...W.N, ...W.C, ...W.U].every(Number.isFinite), `${k}: not a number`);
  for (let i = 0; i < W.I.length; i += 3) {
    const T = [0, 1, 2].map(j => at(W.I[i + j])), n = W.N.slice(W.I[i] * 3, W.I[i] * 3 + 3), lo = Math.min(...T.map(p => p[0])), hi = Math.max(...T.map(p => p[0]));
    // the door stays free from the ground to its top, up to a metre in front of it. The low step and the deck lie in front of every shop
    const y0 = Math.min(...T.map(p => p[1])), y1 = Math.max(...T.map(p => p[1]));
    // A single sign can span two shop finishes. Even the shallow 7.5 cm trays need a clear face.
    if (y1 > 3.3 && y0 < 4.12) assert.ok(T.every(p => p[2] <= .06), `${k} covers the sign tray`);
    if (hi > a + .06 && lo < b - .06 && y0 < 2.1 && y1 > .12) assert.fail(`${k} ${width} ${bay}: something stands before the door at ${T}`);
    const [p, q, r] = T, u = q.map((v, j) => v - p[j]), v = r.map((e, j) => e - p[j]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (W.F[W.I[i] * 3] !== 10 && Math.hypot(...c) > 1e-6) assert.ok(c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0, `${k}: a face turned inside out`);
  }
  // nothing on the carriageway
  const road = draw({ k, out: OUT }, width, bay, 2, (x, d) => d < .3); assert.ok(road.P.every((v, i) => i % 3 !== 2 || v < .75), `${k}: reaches over the road`);
  assert.ok(draw({ k }, width, bay, 0).triangles <= 120, `${k}: far version`);
}
assert.ok(most < 900, `a front of ${most} triangles`); assert.ok(LIMIT < 20000);
// The circular courtyard opening stays clear at each distance. Check the
// recess and the entire door span, including the opposite door hand.
for (const width of [2.7, 4.88, 6.2]) for (const bay of [0, 1]) {
  const [a, b] = doorOf(width, bay);
  const centre = a < width / 2 ? (b + .05 + width - .19) / 2 : (.19 + a - .05) / 2;
  for (const lv of [0, 1, 2]) {
    const W = draw({ k: 'clean', win: 'oculus', out: [], lamp: null, hood: null }, width, bay, lv);
    let radius = Infinity, recessed = false;
    for (let i = 0; i < W.P.length; i += 3) {
      const [x, y, z] = W.P.slice(i, i + 3);
      if (y > .12 && y < 2.1) assert.ok(x <= a + .01 || x >= b - .01);
      const r = Math.hypot(x - centre, y - 1.38);
      radius = Math.min(radius, r);
      if (r <= .721 && Math.abs(z - .01) < .001) recessed = true;
    }
    assert.equal(recessed, lv > 0);
    if (width >= 4) assert.ok(Math.abs(radius - (lv === 2 ? .696 : .72)) < .001);
    else assert.ok(radius > .12);
  }
}
// Street-specific windows. Window displays leave both door
// positions free and disappear with the closed or distant display.
for (const win of ['books', 'sofa', 'taps', 'florist', 'bowls', 'copier', 'photobooth', 'noodles', 'onggi', 'livewell', 'scuba', 'eomuk', 'roaster', 'propeller', 'press', 'brazier', 'cycle', 'loaves', 'espresso', 'produce', 'dryfish', 'floats', 'pastry', 'tank', 'bags', 'surf', 'steamer', 'gallery', 'vintage', 'jewels', 'textiles', 'stationery', 'tteok', 'claw', 'banchan', 'laundry', 'desktop', 'tyres', 'tools', 'optics', 'bed', 'chest', 'herbs', 'mackerel', 'waffle', 'piano', 'twists', 'paintcans', 'sot', 'rods', 'gelato', 'butcher', 'lattice', 'aquarium', 'denim', 'shoes', 'quilts', 'lobby', 'capsule', 'lanternRack', 'bamboo', 'blinds', 'brickarch']) for (const width of [2.7, 3.6, 4.5, 6.2]) for (const bay of [0, 1]) {
  const o = { k: 'shop', win, out: [], hood: null };
  const plain = { ...o, win: 'big' }, [l, r] = doorOf(width, bay);
  const count = (opts, lv, open, can = () => true) => {
    const W = writer();
    W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 }, 5);
    front(W, opts, width, bay, lv, can, open);
    for (let i = 0; i < W.P.length; i += 3) {
      const [x, y, z] = W.P.slice(i, i + 3);
      assert.ok(Number.isFinite(x + y + z));
      if (y > .12 && y < 2.1) assert.ok(x <= l + .01 || x >= r - .01);
    }
    return W.triangles;
  };
  if (win === 'brickarch') {
    const distant = count(o, 0, true), close = count(o, 2, true);
    assert.equal(count(o, 2, false), close);
    assert.ok(close > distant && close < 180);
    continue;
  }
  assert.equal(count(o, 0, true), count(plain, 0, true));
  assert.equal(count(o, 2, false), count(plain, 2, false));
  if (win === 'bamboo' || win === 'lanternRack' || win === 'aquarium' || win === 'tank' || win === 'livewell' || win === 'steamer') assert.equal(count(o, 2, true, () => false), count(plain, 2, true));
  const middle = count(o, 1, true), close = count(o, 2, true);
  assert.ok(middle > count(plain, 1, true) && close > middle && close < 900);
}
// Include the awning and its folds in the cost of a full produce stall.
for (const width of [3.6, 4.5, 6.2]) for (const bay of [0, 1]) {
  assert.ok(draw({ k: 'old', win: 'produce', hood: 'tarp', deep: .65, out: [] }, width, bay).triangles < 900);
}
// City Hall grill fronts with all fittings. The upper rail stays above the sign.
for (const width of [2.7, 3.6, 4.5, 6.2]) for (const bay of [0, 1]) {
  const W = draw({ k: 'grill', win: 'lowfold', out: [] }, width, bay);
  for (let j = 0; j < W.I.length; j += 3) {
    const t = W.I.slice(j, j + 3).map(i => W.P.slice(3 * i, 3 * i + 3));
    if (t.some(p => p[1] > 3.3) && t.some(p => p[1] < 4.12)) assert.ok(t.every(p => p[2] <= .06));
  }
  const grill = { k: 'grill', win: 'brazier', lamp: 'bulbs', sill: .28, hood: 'tarp', deep: .71, out: [] };
  assert.ok(draw(grill, width, bay).triangles < 900);
}
for (const fit of FITTINGS) for (const w of [2.3, 2.7, 3.6, 6.2]) for (const bay of [0, 1]) {
  const opts = { k: 'shop', win: 'big', fit, hood: null, out: [] };
  const W = draw(opts, w, bay), [l, r] = doorOf(w, bay);
  assert.ok(W.triangles < 900 && W.P.every(Number.isFinite), fit);
  assert.deepEqual(draw(opts, w, bay, 0).P, draw({ ...opts, fit: null }, w, bay, 0).P);
  for (let i = 0; i < W.P.length; i += 3) {
    const [x, y, d] = W.P.slice(i, i + 3);
    if (y > .12 && y < 2.1) assert.ok(x <= l + .01 || x >= r - .01, fit);
    if (y > 3.3 && y <= 4.12) assert.ok(d <= .06, fit);
  }
}
console.log('storefronts ok: at most', most, 'triangles a front,', files.map((j, i) => FILES[i] + ' ' + j.walls.length).join(', '), 'walls');
