// Upper floor tenant signs (public/props-ext/floor-signs.js): who gets one, on which wall, and that none overlap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { cellsOf, createRays } from '../public/props-ext/ray-cells.js';
import { tenantAt, wallBlocked, BOARD_H, LETTER, SIDE, clearOf, faded, inside, isChannel, isTenant, layout, lines, streetWall, upstairs, allBoards, facesMain, otherFronts, tradeShare, trades } from '../public/props-ext/floor-signs.js';

// A shop belongs to the first matching footprint. A projecting board must
// still see the wall across the tile boundary, even in another owner's list.
{
  const collider = new ChunkCollider();
  const block = (x, z, w = 4) => ({ x0: x, z0: z, x1: x + w, z1: z + w, top: 20, pts: [x, z, x + w, z, x + w, z + w, x, z + w] });
  const far = Array.from({ length: 80 }, (_, i) => block(80 + i, 200));
  const front = block(-35, -3), back = block(-36, -4, 6), next = block(-31, -3);
  const list = [...far, { ...front, ledge: true }, { ...front, tank: true }, { ...front, bx: 0 }, front, back];
  const tiles = [{ blds: [...far, front] }, { blds: [...far, next] }];
  for (const c of [collider, {}]) {
    assert.equal(tenantAt(c, list, -32, 0), front);
    assert.equal(tenantAt(c, list, -29, 0), undefined);
    assert.equal(wallBlocked(c, tiles, front, 10, -32, 0), false);
    assert.equal(wallBlocked(c, tiles, front, 10, -31, 0), false);
    assert.equal(wallBlocked(c, tiles, front, 10, -30, 0), true);
    assert.equal(wallBlocked(c, tiles, front, 15, -30, 0), false);
  }
  list.push(next);
  assert.equal(tenantAt(collider, list, -30, 0), next);
}

const shop = (cat, name) => [0, 0, 0, cat, name];
assert.ok(isTenant(shop(2, '가나성형외과의원')) && isTenant(shop(3, '다라영어학원')));
for (const no of [shop(2, '마바온누리약국'), shop(0, '사아김밥'), shop(6, '자차빌딩의원'), shop(2, '카타동물병원')]) assert.ok(!isTenant(no), no[4]);
assert.deepEqual(lines('가나성형외과의원'), ['가나', '성형외과의원']);
assert.deepEqual(lines('의원'), ['의원'], 'nothing left over stays on one line');

// The wall that carries the street signs wins, for both windings of the outline.
const box = [0, 0, 20, 0, 20, 10, 0, 10], front = [[5, 10.1, 4, 'a', 2, 0, 1, 1], [9, 10.1, 4, 'b', 2, 0, 1, 1]];
for (const pts of [box, [0, 0, 0, 10, 20, 10, 20, 0]]) {
  const w = streetWall({ pts }, front);
  assert.ok(w.nz > .999 && Math.abs(w.len - 20) < 1e-9);
  // Seen from the street the wall runs from left to right.
  assert.ok(Math.abs(w.rx - w.nz) < 1e-9 && Math.abs(w.rz + w.nx) < 1e-9);
  assert.ok(!inside(w.ax + w.rx * 10 + w.nx * .3, w.az + w.rz * 10 + w.nz * .3, pts), 'outward is outside');
}
assert.equal(streetWall({ pts: box }, []), null, 'no street signs, no guess');
assert.ok(streetWall({ pts: box, tops: { 0: 4 } }, []), 'a wall with a shop front will do');
{ // Shops of the building without a board at street level go upstairs, but not a kind that needs the street door or a cut off name
  const up = (name, cat = 0) => upstairs([0, 0, 0, cat, name], new Set(['가나식당']));
  assert.ok(up('다라포차') && up('마바상사', 1)); for (const [n, c] of [['가나식당'], ['사아약국', 1], ['GS25자차점', 1], ['카타빌딩', 6], ['열한글자로잘린상호이름', 0]]) assert.ok(!up(n, c), n);
}

assert.ok(allBoards(Array(950), Array(1000)) && !allBoards(Array(400), Array(1200)) && !allBoards(undefined, []), 'a phone that draws 400 of 1,200 boards sends no shop upstairs');

const wall = { len: 20 }, names = ['가의원', '나다치과', '라마피부과의원', '바사안과', '아자학원', '차카한의원', '타파내과', '하거네일'];
const taken = [[2, 9, 3.2, 4], [.2, 1, 4.7, 8]], start = taken.length, out = layout(wall, 40, names, taken);
assert.ok(out.length >= names.length, 'every tenant fits on a tall wall');
assert.equal(new Set(out.map(s => s.name)).size, names.length);
taken.forEach((a, i) => taken.forEach((b, j) => {
  if (i < j && j >= start) assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], `${a} over ${b}`);
}));
for (const s of out) assert.ok(s.y >= 4.2 && s.y + s.h <= 39.2, 'above the shops, below the roof');
// Seoul's sign rules: outer end within 1 m of the wall, 3.5 m long, 30 cm thick, boards 80 cm and letters 45 cm high.
assert.ok(SIDE.gap + SIDE.w <= 1 && SIDE.gap <= .3 && SIDE.half * 2 <= .3 && BOARD_H <= .8 && LETTER <= .45);
const boxes = out.filter(s => s.side), stacked = boxes.filter(s => s.link !== undefined);
assert.ok(boxes.every(s => s.w === SIDE.w && s.h <= 3.5), 'outer ends in one line');
assert.ok(stacked.length && stacked.every(s => s.link < s.y && boxes.some(o => o.t === s.t && Math.abs(o.y + o.h - s.link) < 1e-9)), 'the pipe joins two boxes of one stack');
const shares = Array.from({ length: 2000 }, (_, i) => isChannel('가' + i)).filter(Boolean).length / 2000;
assert.ok(shares > .4 && shares < .6, `channel letters ${shares}`);
assert.deepEqual(faded([.5, .1, .1], 0), [.5, .1, .1], 'new paint keeps its colour');
assert.deepEqual(layout(wall, 40, names, []), layout(wall, 40, names, []), 'same signs on every visit');
assert.equal(layout(wall, 6, names, []).length, 0, 'no upper floor');
assert.ok(layout(wall, 40, names, [], t => t > 10).every(s => s.t > 10), 'nothing behind a neighbour');

// A board behind a ledge moves up until it is clear. No ledge, or one well below: it stays. It never rises past the roof.
assert.ok(Math.abs(clearOf(10.2, 10, 10.95, 40) - .55) < 1e-9);
assert.equal(clearOf(-Infinity, 10, 10.95, 40), 0);
assert.equal(clearOf(9.5, 10, 10.95, 40), 0);
assert.equal(clearOf(39.9, 38, 38.95, 40), 0);

// A miss should not walk a large mesh just to discover it lies outside
// the ray. Two first hits can share scratch space while a grid is built.
{
  const rays = createRays(THREE), g = new THREE.BoxGeometry(2, 2, 2, 32, 32, 32);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  g.computeBoundingBox();
  const ray = x => new THREE.Raycaster(new THREE.Vector3(x, 0, 3), new THREE.Vector3(0, 0, -1), 0, 5);
  assert.deepEqual(rays.first(ray(4), m).next(), { done: true, value: null });
  const first = rays.first(ray(.25), m);
  assert.equal(first.next().done, false);
  assert.equal(rays.first(ray(5), m).next().value, null);
  let result;
  do result = first.next(); while (!result.done);
  assert.equal(result.value.distance, 2);
  assert.ok(result.value.point.distanceTo(new THREE.Vector3(.25, 0, 1)) < 1e-7);
  assert.equal(rays.first(ray(-.25), m).next().value.distance, 2);
  const survey = (reuse, budget = 1024 * 1024) => {
    rays.endBatch(budget);
    const gen = rays.first(ray(.25), m);
    let hit = gen.next();
    assert.equal(hit.done, reuse);
    while (!hit.done) hit = gen.next();
    assert.equal(hit.value.distance, 2 - m.position.z);
  };
  m.position.z = 1; m.updateMatrixWorld();
  survey(true);
  g.attributes.position.needsUpdate = true;
  survey(false);
  g.index.needsUpdate = true;
  survey(false);
  g.setIndex(g.index.clone());
  survey(false);
  survey(false, 1);
  survey(true);
  rays.endBatch();
  survey(false);
}

// A large mesh must keep triangle numbers greater than 65535.
{
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, .1, 0, .1, .1, 0, 0, 10, 0, 10]), 3));
  const indices = new Uint32Array(65538 * 3);
  indices.set([0, 1, 2, 0, 2, 3], indices.length - 6);
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  const cells = cellsOf(g);
  let step;
  do step = cells.next(); while (!step.done);
  assert.equal(step.value.list.at(-1), 65536);
  assert.equal(step.value.wide[0], 65537);
}

// Rays that ask only the triangles near them find what THREE.Raycaster finds: turned, scaled and mirrored meshes, all sides, with and without an index.
{
  let seed = 7, met = 0;
  const rnd = (k = 1) => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * 2 * k, rays = createRays(THREE), ray = new THREE.Raycaster();
  for (let m = 0; m < 24; m++) {
    const pos = [];
    for (let i = 0; i < 1500; i++) { const x = rnd(40), y = rnd(15), z = rnd(30), s = i % 90 ? 3 : 60; for (let k = 0; k < 3; k++) pos.push(x + rnd(s), y + rnd(s), z + rnd(s)); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    if (m & 1) g.setIndex([...Array(3000).keys()].map(i => i + 600));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: m % 3 }));
    mesh.position.set(rnd(900), rnd(5), rnd(900)); mesh.rotation.set(m % 4 ? 0 : rnd(.4), rnd(3), 0); mesh.scale.set(m % 5 ? 1 : -1.4, 1, 1);
    // Packed models count in thousandths.
    if (m % 4 === 3) { g.scale(1000, 1000, 1000); mesh.scale.multiplyScalar(.001); } mesh.updateMatrixWorld();
    for (let i = 0; i < 120; i++) {
      const down = i & 1, turn = rnd(4);
      ray.ray.origin.set(rnd(50), rnd(15), rnd(40)).applyMatrix4(mesh.matrixWorld); ray.ray.direction.set(down ? 0 : Math.cos(turn), down ? -1 : 0, down ? 0 : Math.sin(turn)); ray.far = 2 + (i % 7);
      const own = rays.first(ray, mesh); let r; do r = own.next(); while (!r.done);
      const was = ray.intersectObject(mesh, false)[0];
      assert.equal(!!r.value, !!was, `mesh ${m} ray ${i}`);
      if (was) { met++; assert.ok(Math.abs(was.distance - r.value.distance) < 1e-4 && was.point.distanceTo(r.value.point) < 1e-3, `mesh ${m} ray ${i}`); }
    }
  }
  assert.ok(met > 200, `${met} rays met something`);
}

// Shop fronts can arrive after the signs: the words on their boards are then built again.
assert.match(readFileSync(new URL('../public/props-ext/floor-signs.js', import.meta.url), 'utf8'), /shownFront\(n\[2\]\) \? 's'/);

// The planner hands over its own blade signs so that these keep clear of them.
assert.match(readFileSync(new URL('../src/signs.js', import.meta.url), 'utf8'), /signInfo, rects, spots, blades \}/);
// On a glass front every wide name fills whole fields between two uprights and lies on the panel at the foot of a storey.
{
  const bay = 1.6, wall = { len: 40 }, grid = Array.from({ length: 9 }, (_, i) => ({ y: 4 + i * 3.8, h: 3.8, u: .8, n: 24, bay, odd: 1 }));
  const wide = layout(wall, 40, ['가나다의원', '라마바치과의원', '사아자학원', '차카타헤어', '파하가내과의원', '나다라안과'], [], () => true, 0, 0, [], grid).filter(s => !s.side);
  assert.ok(wide.length > 3);
  for (const s of wide) {
    const from = (s.t - s.w / 2 - .08 - .8 - bay) / (bay * 2), fields = (s.w + .16) / (bay * 2);
    assert.ok(Math.abs(from - Math.round(from)) < 1e-6 && Math.abs(fields - Math.round(fields)) < 1e-6 && fields > .9, 'board off the uprights');
    assert.ok(grid.some(r => Math.abs(s.y + s.h / 2 - r.y - r.h * .135) < 1e-6), 'board off the floor band');
  }
}

// Trade words where the source lists no tenant: main roads and busy lanes only, plain trades, at most one a floor, the same on every visit.
{
  const quiet = tradeShare(20, false), lane = tradeShare(48, false), main = tradeShare(13, true);
  assert.equal(quiet, 0, 'a residential lane with a few shops stays as it is');
  assert.ok(lane > .4 && lane < .7 && main > .5 && main <= .75);
  const w = streetWall({ pts: box, tops: { 0: 4, 2: 4 } }, [], [{ w: 20, ax: -50, az: 24, bx: 50, bz: 24 }]);
  assert.ok(w.nz > .999, 'an unsigned building turns to the main road');
  assert.ok(facesMain(w, [{ w: 20, ax: -50, az: 24, bx: 50, bz: 24 }]) && !facesMain(w, [{ w: 6, ax: -50, az: 14, bx: 50, bz: 14 }]) && !facesMain(w, [{ w: 20, ax: -50, az: -14, bx: 50, bz: -14 }]));
  assert.deepEqual(otherFronts({ pts: box, tops: { 0: 4, 1: 4, 2: 4 } }, w).map(o => o.len), [20, 10], 'the other fronts, longest first');
  let total = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const words = trades(seed, 4, main, 4);
    total += words.length;
    assert.ok(words.length <= 4 && new Set(words).size === words.length && trades(seed, 4, main, 1).length <= 1);
    assert.ok(words.every(n => !/의원|병원|치과|약국/.test(n)), 'clinics come from the data only');
    assert.deepEqual(words, trades(seed, 4, main, 4));
  }
  assert.ok(Math.abs(total / 1600 - main) < .06, `share ${total / 1600}`);
  assert.equal(trades(5, 4, 0, 4).length, 0);
  assert.ok(new Set(Array.from({ length: 40 }, (_, i) => layout({ len: 12 }, 16, ['당구장'], [], () => true, 0, 0, [], [], n => n + i)[0].id)).size === 40, 'one word, many paints');
}

console.log(`[PASS] floor signs: ${out.length} for ${names.length} tenants, none overlapping`);
