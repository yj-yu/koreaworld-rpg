// Shop-front clutter (public/props-ext/street-clutter.js) and power cabinet wear (public/props-ext/cabinet-wear.js): which shops put out
// boards, parcels, crates and scooters, at what hours, which board design a shop gets, and that the cabinet decal plans stay on the door.
// Run: node tests/street-clutter.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { shopSpace, nearbyShopSigns, bagsFit, scooterFits, motorbikeFits, clutterParts, clutterOf, designOf, bannerOf, PART, DESIGNS, BANNERS } from '../public/props-ext/street-clutter.js';
import { cellPlan, CELLS, FACE_L, FACE_H } from '../public/props-ext/cabinet-wear.js';

// At Hajung the retained B3 crossing is walkable. Neither a delivery
// bike nor a board can use the striped pad or its approach as a kerb.
{
  const { keepClear } = await import('../public/app-ext/keep-clear.js');
  const { inMouth } = await import('../public/npc/crosswalk.js');
  const x = -4204.613, z = 2338.208;
  const bars = [{ x: -4202.837, z: 2337.732, ux: .98715, uz: .15981, w: 3.1, depth: 1.5 }];
  let live = false;
  const coll = { kindAt: () => 2, sidewalkAt: () => 12.69,
    inCrossingMouth: (a, b) => live && inMouth(bars, a, b) };
  const clear = keepClear({ userData: {} }, coll), open = () => false;
  const bike = () => motorbikeFits(coll, clear, x, z, 12.56, 1.973, open);
  assert(bike());
  live = true;
  assert(!bike());
  assert.equal(clear.back(x, z, 1, 0, .3, 0), null);
  live = false;
  assert(bike());
  // A narrow lane clips a tyre but leaves the centre and the guide
  // clear. Test both directions, including the small parked lean.
  for (const yaw of [.16, -.17, 1.188, Math.PI, -2.8]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const sign of [-1, 1]) {
      const deep = (a, b) => sign * (c * a - s * b) > .96;
      coll.inTrafficLane = (a, b, y) => y === 5 && deep(a, b);
      assert(!motorbikeFits(coll, clear, 0, 0, 5, yaw, open));
      assert(motorbikeFits(coll, clear, 0, 0, 10, yaw, open));
      // A diagonal curb clears the wheels and clips a handlebar.
      coll.inTrafficLane = (a, b) => sign * (c * a - s * b + s * a + c * b) > 1.2;
      assert(!motorbikeFits(coll, clear, 0, 0, 5, yaw, open));
      coll.inTrafficLane = (a, b) => Math.abs(c * a - s * b) < .12;
      assert(!motorbikeFits(coll, clear, 0, 0, 5, yaw, open));
    }
  }
}

// A handlebar can cross the yellow guide even when both tyres miss it.
// A fallen scooter reaches across the path in its own +z direction.
{
  const { keepClear } = await import('../public/app-ext/keep-clear.js');
  for (const yaw of [0, .57, Math.PI / 2, -2.2]) {
    const s = Math.sin(yaw), c = Math.cos(yaw), depth = (x, z) => s * x + c * z;
    const coll = { kindAt: () => 2, walkEdge: depth, inTrafficLane: (x, z, y) => y === 5 && depth(x, z) < 0 };
    const scene = { userData: {} }, clear = keepClear(scene, coll);
    const fits = (d, tipped = false, y = 5) => scooterFits(coll, clear, s*d, c*d, y, yaw, tipped);
    assert(fits(1.5));
    assert(!fits(2.02));
    assert(!fits(1.5, true));
    assert(fits(.75, true));
    assert(!fits(.2));
    assert(fits(.2, false, 9));
    scene.userData.roadCoverRows = () => [[s*.75, 5, c*.75, yaw, 3, .3, .3]];
    assert(!fits(.75), 'crossing');
    scene.userData.roadCoverRows = () => [];
    scene.userData.mxSeoul = () => [{ x: 0, z: 0, yaw }];
    assert(!fits(.75), 'station exit');
  }
}

// Entrance-relative positions at Gangnam Exit 11 and a rotated regional stop.
{
  const { entranceSpace } = await import('../public/props-ext/street-clutter.js');
  const x = 4370, z = 7515.1, y = 27.14;
  for (const yaw of [.3577925, 0, Math.PI/2, Math.PI, -2.2]) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const pin = { x, z, y, yaw, mx:x-2.6*s, mz:z-2.6*c };
    const far = { x:x+500, z, get y() { throw Error('distant terrain read'); } };
    for (const lists of [[[pin,far],undefined], [undefined,[pin]]]) {
      const free = entranceSpace(x,z,170,...lists);
      const test = (across, along, part = PART.xbanner, up = 0) =>
        free(x+across*c+along*s, z-across*s+along*c, y+up, part);
      for (const part of Object.values(PART)) {
        assert(!test(0,0,part) && !test(-1.6,-2.8,part) && !test(1.7,2.9,part));
        assert(!test(0,-4.7,part), 'leave a clear approach');
        assert(test(4,0,part) && test(-4,0,part) && test(0,5,part), 'keep adjacent shops');
      }
      assert(test(0,0,PART.board,5), 'separate upper level');
      assert(test(2.8,0,PART.xbanner) && !test(2.8,0,PART.moto), 'bike wheels');
      assert(!test(2.64,0,PART.crates) && test(2.8,0,PART.crates), 'crate edge');
      assert(test(3.1,0,PART.scooter) && !free(x+3.1*c,z-3.1*s,y,PART.scooter,true), 'fallen scooter stem');
    }
  }
  assert(entranceSpace(x,z,170)(x,z,y,PART.board));
  console.log('PASS shop and kerb displays clear both ends of the station stairs');
}

// A customer reaches the sign before any glass is fitted. Reproduce a
// parked motorbike straight across the approach, including an oblique wall.
{
  const x = -8.01, z = 16.01, y = 29, yaw = -2.765;
  const nx = Math.sin(yaw), nz = Math.cos(yaw);
  const sign = [x, z, y + 2.19, '가게', 1, nx, nz, 1];
  const at = (a, b, h = 0) => [x + a * nz + b * nx, z - a * nx + b * nz, y + h, PART.moto];
  const bike = at(.025, 1.958, .012);
  const high = [...sign], far = [...sign], back = [...sign], street = sign.slice(0, 7);
  high[7] = 2; far[0] += 500; back[0] -= 7; street[1] += 8;
  const data = { signInfo: [high, sign, far] };
  const streamer = { root: { children: [{ children: [{ userData: data }] }] } };
  const collect = prev => nearbyShopSigns(streamer, [street, high], x, z, prev);
  const signs = collect();
  assert.deepEqual(signs, [sign, street]);
  data.signInfo[2] = [...far];
  assert.equal(collect(signs), signs, 'distant changes leave the paving alone');
  data.signInfo[1] = back;
  const other = collect(signs);
  assert.deepEqual(other, [back, street]);
  assert(shopSpace([], other)(...bike), 'old shop left the street');
  assert(!shopSpace([], other)(street[0] + nx, street[1] + nz, y, PART.moto), 'street name board');
  const free = shopSpace([], signs);
  assert(!free(...bike), 'keep the approach usable even without glass');
  assert(free(...at(2, 1.958)), 'keep parking along the wall');
  assert(free(...at(0, 2.8)), 'leave the far kerb alone');
  assert(free(...at(0, 1, -3)), 'pavement below the shop');
  assert(free(...at(0, 1, 3)), 'walkway above the shop');
  assert(!free(...at(.38, 1).slice(0, 3), PART.board), 'the route also clears boards');
}

// A full opening and the last step back must survive a change of shop,
// including either side of a street cell boundary and a lower pavement.
{
  const x = -8.01, z = 16.01, y = 61;
  assert(shopSpace()(x, z, y, PART.board));
  for (const yaw of [0, Math.PI / 2, -2.33]) {
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const free = shopSpace([{x, y, z, nx, nz}]);
    const at = (a, b, h, part, tipped) => free(x + a * nz + b * nx, z - a * nx + b * nz, y + h, part, tipped);
    assert(!at(.6, .74, 0, PART.xbanner));
    assert(!at(-.62, 1.12, .3, PART.board));
    assert(at(.99, 1.12, .3, PART.board));
    assert(at(.12, 1.12, 2.9, PART.board));
    assert(at(0, 2.15, 0, PART.scooter, false));
    assert(!at(0, 2.15, 0, PART.scooter, true));
    assert(at(0, -.7, 0, PART.board));
  }
  // Crossfall can put only the cardboard side of the box into the road.
  const street = { inTrafficLane: (x, z, h) => h === y && z > .55 };
  assert(bagsFit(street, 0, 0, y, 0));
  assert(!bagsFit(street, 0, 0, y, .26));
  assert(bagsFit(street, 0, 0, y + 4, .26));
  assert(bagsFit(street, 0, -.2, y, .26));
  assert(!bagsFit({ inTrafficLane: (x, z) => x < -.45 }, 0, 0, y, -Math.PI / 2));
}

// board designs follow the shop name first, then the category
assert.equal(designOf(0, '골목 커피'), 0);
assert.equal(designOf(0, '바삭 치킨'), 2);
assert.equal(designOf(2, '라온 헤어'), 4);
assert.equal(designOf(2, '행복 공인중개사'), 6);
assert.equal(designOf(1, '스마트 모바일'), 5);
for (let c = 0; c < 6; c++) for (let r = 0; r < 1; r += .1) { const d = designOf(c, '', r); assert.ok(d >= 0 && d < DESIGNS); }

// rates over many shops (estimates, kept within sane bounds) and opening hours
const count = (cat, h) => { const n = Array(9).fill(0); for (let s = 0; s < 4000; s++) for (const it of clutterOf(cat, '', s * 7919 + 13, h)) n[it[0]]++; return n.map(v => v / 4000); };
const food = count(0, 12), shop = count(1, 13), night = count(0, 4), early = count(1, 8);
assert.ok(food[PART.board] > .45 && food[PART.board] < .65, 'food boards ' + food[PART.board]);
assert.ok(shop[PART.board] > .27 && shop[PART.board] < .43, 'shop boards ' + shop[PART.board]);
assert.equal(night[PART.board], 0, 'no boards at 04:00');
assert.equal(early[PART.board], 0, 'shops have no board out before 10:00');
assert.equal(food[PART.parcels], 0, 'restaurants get crates, not parcels');
assert.ok(shop[PART.parcels] > .14 && shop[PART.parcels] < .26);
assert.ok(food[PART.crates] > .16 && food[PART.crates] < .28);
assert.ok(food[PART.scooter] > .08 && food[PART.scooter] < .2, 'scooters ' + food[PART.scooter]);
// rubbish bags mostly out at night, delivery motorbikes by restaurants at meal times, banners in the day, inlets always
const eve = count(0, 21), shopNight = count(1, 4), food16 = count(0, 16);
assert.ok(eve[PART.bags] > .38 && eve[PART.bags] < .52 && food[PART.bags] < .12, 'bags ' + eve[PART.bags] + ' ' + food[PART.bags]);
assert.ok(shopNight[PART.bags] > .24 && shopNight[PART.bags] < .36);
assert.ok(food[PART.moto] > .4 && food[PART.moto] < .55 && food16[PART.moto] < .2 && shop[PART.moto] === 0 && night[PART.moto] === 0, 'motorbikes ' + food[PART.moto]);
assert.ok(shop[PART.xbanner] > .24 && shop[PART.xbanner] < .36 && night[PART.xbanner] === 0);
assert.ok(night[PART.standpipe] > .2 && night[PART.standpipe] < .3);
assert.ok(eve[PART.lightbox] > .3 && eve[PART.lightbox] < .46 && night[PART.lightbox] === 0, 'light boxes ' + eve[PART.lightbox]);
for (const it of clutterOf(0, '', 4242, 21)) if (it[0] === PART.bags || it[0] === PART.moto) assert.equal(it[7], 1, 'kerb items measure from the kerb');
assert.equal(bannerOf(2, '맑은 피부과의원'), 0); assert.equal(bannerOf(2, '수학의 정석 학원'), 1); assert.equal(bannerOf(2, '바디 피트니스'), 2); assert.equal(bannerOf(0, ''), 3);
for (let r = 0; r < 1; r += .1) { const d = bannerOf(1, '', r); assert.ok(d >= 0 && d < BANNERS); }
// deterministic per shop
assert.deepEqual(clutterOf(0, '', 123457, 13), clutterOf(0, '', 123457, 13));

// cabinet decals: every cell has the warning sticker, everything stays on the door face
for (let k = 0; k < CELLS; k++) {
  const p = cellPlan(k);
  assert.ok(p.some(d => d.t === 'warn'), 'warning sticker on cell ' + k);
  for (const d of p) assert.ok(d.x >= 0 && d.y >= 0 && d.x + (d.w || 0) <= FACE_L + .05 && d.y + (d.h || d.w || 0) <= FACE_H + .05, `cell ${k} ${d.t} off the face`);
}
// generic text only: no phone numbers or web addresses in the atlas sources
for (const f of ['street-clutter.js', 'cabinet-wear.js']) {
  const src = readFileSync(new URL('../public/props-ext/' + f, import.meta.url), 'utf8');
  assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|www\.|https?:\/\//.test(src.replace(/^\s*\/\/.*$/gm, '')), f + ' has a phone number or address');
}
console.log('PASS street-clutter', { food: food.map(v => +v.toFixed(2)), shop: shop.map(v => +v.toFixed(2)) });
{
  const { treeClutterOf } = await import('../public/props-ext/street-clutter.js');
  const n = Array(9).fill(0), d = Array(9).fill(0);
  for (let s = 0; s < 4000; s++) { for (const it of treeClutterOf(s * 31 + 7, 21)) n[it[0]]++; for (const it of treeClutterOf(s * 31 + 7, 13)) d[it[0]]++; }
  assert.ok(n[PART.bags] / 4000 > .24 && n[PART.bags] / 4000 < .36 && d[PART.bags] / 4000 < .19, 'tree bags');
  assert.ok(d[PART.xbanner] / 4000 > .1 && n[PART.xbanner] === 0 && d[PART.standpipe] / 4000 > .3 && d[PART.standpipe] / 4000 < .4);
  console.log('PASS tree clutter', { night: n.map(v => +(v / 4000).toFixed(2)) });
}
{
  // the delivery motorbikes are a mesh of their own: both wheels stay on the pavement and two of them fit beside each other
  const { clutterOf: items } = await import('../public/props-ext/street-clutter.js'), WHEELS = [.98, .92], WIDTH = .74;
  let pairs = 0;
  for (let s = 0; s < 4000; s++) {
    const bikes = items(0, '', s * 7919 + 13, 12).filter(it => it[0] === PART.moto);
    for (const b of bikes) assert.ok(b[2] >= Math.max(...WHEELS), 'a wheel over the kerb');
    if (bikes.length === 2) { pairs++; assert.ok(Math.abs(bikes[0][1] - bikes[1][1]) > WIDTH + .1, 'two motorbikes in each other'); }
  }
  assert.ok(pairs > 300, 'pairs ' + pairs);
  console.log('PASS motorbikes', { pairs });
}
{
  const { frontageOf, FRONT_SLOTS } = await import('../public/props-ext/street-clutter.js');
  let day = 0, night = 0, boardsNight = 0;
  for (let s = 0; s < 2000; s++) { day += frontageOf(s * 13 + 5, 13).length; const n = frontageOf(s * 13 + 5, 3); night += n.length; boardsNight += n.filter(i => i[0] === PART.board || i[0] === PART.xbanner || i[0] === PART.lightbox).length; }
  assert.ok(day / 2000 > 2 && day / 2000 < 3.2, 'frontage items per 27 m by day ' + day / 2000);
  assert.equal(boardsNight, 0, 'no boards or banners out at 03:00');
  for (const it of frontageOf(77, 13)) assert.ok(FRONT_SLOTS.includes(it[1]) && it[7] === 4);
  console.log('PASS frontage', { day: day / 2000, night: night / 2000 });
}
{
  // Each thing draws its own part only: nine geometries, empty only for the motorbikes (a model of their own).
  const parts = clutterParts(THREE), tris = parts.map(g => g.attributes.position.count / 3);
  assert.equal(parts.length, 9);
  assert.ok(tris.every((n, k) => k === PART.moto ? n === 0 : n > 0 && Number.isInteger(n)), 'parts ' + tris);
  assert.ok(Math.max(...tris) < tris.reduce((a, b) => a + b) * .6, 'one part holds most of the kit ' + tris);
  for (const g of parts) assert.deepEqual(Object.keys(g.attributes), ['position', 'normal', 'uv', 'color']);
  console.log('PASS clutter parts', tris.join());
}

{
  // One entrance is in the next tile. A tree, streetlight or shop there can
  // propose the same spot as one beside the door itself.
  const { porchTest } = await import('../public/props-ext/street-clutter.js');
  const blocked = porchTest({ '0,0': { 81: { porch: [501, -.25, 6.5] }, 82: { height: 64 } },
    '-1,0': { 0: { porch: [-31, 1, 2.55] } } });
  assert.ok(blocked(499, 0, PART.xbanner));
  assert.ok(blocked(-34, 1, PART.moto));
  assert.ok(!blocked(-36, 1, PART.moto));
  assert.ok(!blocked(508.4, -.25, PART.board));
  assert.ok(blocked(508.4, -.25, PART.scooter, true));
  assert.ok(!porchTest()(0, 0, PART.board));
  // The centre alone would leave a wheel, a corner or a carton over the threshold.
  for (const [part, mesh] of clutterParts(THREE).entries()) {
    const p = mesh.attributes.position;
    let span = 0;
    for (let i = 0; i < p.count; i++) span = Math.max(span, Math.hypot(p.getX(i), p.getZ(i)));
    if (part === PART.moto) span = 1;
    assert.ok(blocked(507.5 + span - .001, -.25, part), 'part crosses entrance ' + part);
    assert.ok(!blocked(507.5 + span + .1, -.25, part), 'outside entrance ' + part);
    mesh.dispose();
  }
}

// Placed things live in a Map of 1.25 m cells: every reader goes through the cell helpers (a leftover list read threw on each rebuild).
{ const src = readFileSync(new URL('../public/props-ext/street-clutter.js', import.meta.url), 'utf8');
  assert.ok(!/\bused\.(some|find|filter|forEach|length|push)\b/.test(src), 'used is a Map of cells, not a list');
  assert.match(src, /taken: \(x, z\) => near08\(used, x, z\)/); }
