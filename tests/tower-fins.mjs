// The bars of public/props-ext/tower-fins.js must sit on the grid that the glass shader paints.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACE, wallFaces } from '../public/props-ext/facade-relief.js';
import { CAP, POST, STYLES, between, crownOf, doorAmong, doorPlace, edgeParts, entranceLight, entranceRow, faceFins, lobbyParts, lobbyWall, stoneSurface, towerEdges, towerStyle } from '../public/props-ext/tower-fins.js';

const shader = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url))).px[1][1];
for (const s of ['ch.g>.35?1:ch.b>.49?4:ch.r>=.285?3:ch.r>=.25?2:0', 'fract(vMapUv.x*.5)-.5', 'abs(pu.y-.27)', '.055,.195', 'mod(fl,3.)'])
  assert.ok(shader.includes(s), 'glass shader changed: ' + s);
const TINT = [[.2, .3, .4], [.2, .4, .3], [.3, .3, .3].map((v, i) => [.27, .34, .39][i]), [.31, .33, .36], [.2, .3, .55]];
TINT.forEach((c, i) => assert.equal(towerStyle(...c), i));

// A wall of 16 m and 10 bays, 8 storeys of 3.8 m, facing +z, as the chunk worker writes it.
function wall(tint, flip) {
  const v = 3 * 512 + 16, u = flip ? [10, 0] : [0, 10];
  const pack = { pos: [0, 50, 7, 16, 50, 7, 0, 80.4, 7, 16, 80.4, 7], norm: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], uv: [u[0], v, u[1], v, u[0], v + 8, u[1], v + 8], col: [tint, tint, tint, tint].flat(), idx: [0, 3, 1, 0, 2, 3], detail: new Float32Array(4) };
  const it = wallFaces(pack, null);
  let r;
  do r = it.next(); while (!r.done);
  assert.equal(r.value.length, FACE);
  return r.value;
}
// Two rows of one wall become one face only when their storeys are equally high. The row above a shop front can be lower.
for (const [mid, n] of [[53.8, 1], [52.6, 2]]) {
  const q = (y0, y1, v) => ({ pos: [0, y0, 7, 16, y0, 7, 0, y1, 7, 16, y1, 7], uv: [0, v, 10, v, 0, v + 1, 10, v + 1] }), a = q(50, mid, 1552), b = q(mid, mid + 3.8, 1553);
  const it = wallFaces({ pos: [...a.pos, ...b.pos], norm: Array(8).fill([0, 0, 1]).flat(), uv: [...a.uv, ...b.uv], col: Array(24).fill(.3), idx: [0, 3, 1, 0, 2, 3, 4, 7, 5, 4, 6, 7], detail: new Float32Array(8) }, null);
  let r;
  do r = it.next(); while (!r.done);
  assert.equal(r.value.length / FACE, n, 'faces of two rows');
}
const fins = (F, x, z, range = 84) => { const out = []; faceFins(F, 0, x, z, range, (...b) => out.push(b)); return out; };
STYLES.forEach((s, i) => {
  for (const flip of [false, true]) {
    const all = fins(wall(TINT[i], flip), 8, 20), up = all.filter(b => b[8] > 10), across = all.filter(b => b[8] < 10);
    for (const [x, y, z, , , nx, nz, w, , d] of all) {
      assert.ok(x - w / 2 > -.001 && x + w / 2 < 16.001 && y > 50 && y < 80.4 && Math.abs(z - 7) < .001, 'inside the wall');
      assert.ok(nz === 1 && !nx && d > 0 && d <= .25);
    }
    if (s.up) { assert.ok(up.length >= 9 / s.up[0] - 1); for (const b of up) assert.ok(Math.abs(b[0] / (1.6 * s.up[0]) - Math.round(b[0] / (1.6 * s.up[0]))) < 1e-4, 'upright on a bay line'); } else assert.equal(up.length, 0);
    assert.equal(across.length, Math.floor(7 / s.across[0]));
    for (const b of across) { const f = (b[1] - 50) / 3.8; assert.ok(Math.abs(f - Math.floor(f) - s.across[1]) < 1e-3, 'bar at the painted height'); }
  }
});
assert.equal(fins(wall(TINT[0]), 8, -30).length, 0, 'nothing on a wall seen from behind');
assert.equal(fins(wall(TINT[0]), 8, 120).length, 0, 'nothing out of range');
const some = fins(wall(TINT[0]), -80, 9, 84).filter(b => b[8] > 10);
assert.ok(some.length > 0 && some.every(b => b[0] < 5), 'only the near end of a long wall');
// A board 4 m wide on the bronze tower: the piers behind it stop below and above, the others run through.
{
  const at = signs => { const out = []; faceFins(wall(TINT[2]), 0, 8, 20, 84, (...b) => out.push(b), signs); return out.filter(b => b[8] > 1 && b[7] < 1); };
  const plain = at([]), cut = at([[6.4, 7.2, 60, 61, 2, 0, 1]]), other = at([[6.4, 7.2, 60, 61, 2, 0, -1]]);
  const crosses = b => b[1] - b[8] / 2 < 61 && b[1] + b[8] / 2 > 60;
  assert.ok(plain.filter(crosses).some(b => Math.abs(b[0] - 6.4) < 2));
  assert.ok(!cut.filter(crosses).some(b => Math.abs(b[0] - 6.4) < 2), 'no pier through the name');
  assert.ok(cut.length > plain.length && cut.filter(crosses).length > 0);
  assert.deepEqual(other, plain, 'a board on another wall changes nothing');
  assert.deepEqual(between(0, 10, [[4, 5], [.2, 1]]), [[1, 4], [5, 10]]);
  assert.deepEqual(between(0, 10, [[4, 5], [70, 75], [-9, -7]]), [[0, 4], [5, 10]], 'a board on the next building stretches nothing');
}
// The ground storey: foot, band, piers and one entrance, on the same bays.
{
  const F = wall(TINT[0]), w = lobbyWall(F, 0, () => 50.1), door = doorPlace(w, true), parts = (d, boards = [], detail = true) => { const out = []; lobbyParts(w, d, boards, detail, (...b) => out.push(b)); return out; };
  assert.ok(Math.abs(w.top - 53.8) < 1e-3 && Math.abs(w.bay - 1.6) < 1e-6);
  assert.deepEqual(door.map(v => +v.toFixed(3)), [8, 4]);
  assert.equal(doorPlace(w, false)[1], 2, 'swing doors away from the road');
  assert.equal(doorPlace(w, true, s => s > 9)[0].toFixed(1), '12.8', 'moves aside for things in front');
  assert.equal(doorPlace(w, true, () => false), null);
  const near = (...f) => doorAmong(w, true, f, () => true)?.map(v => typeof v === 'number' ? +v.toFixed(1) : v);
  assert.deepEqual(near([5, 7.4, true]), [4.8, 4, true], 'under the canopy that is there');
  assert.deepEqual(near([4, 7, false], [90, 7, false]), [12.8, 2], 'beside a shop awning');
  assert.deepEqual(near([8, 30, false]), [8, 4], 'an awning on another wall changes nothing');
  assert.ok(parts([8, 4, true]).length === parts(door).length - 8, 'no second canopy');
  assert.equal(lobbyWall(F, 0, () => 40), null, 'a wall high above the street');
  assert.equal(lobbyWall(F, 0, () => 54), null, 'a lobby storey under the ground');
  const all = parts(door);
  assert.ok(all.length > 50 && all.length < 110, 'boxes of an entrance: ' + all.length);
  assert.ok(all.every(b => b.every(Number.isFinite) && b[7] > 0 && b[8] > 0 && b[9] > 0));
  for (const [x, y, z, , , , , bw, h, d] of all) assert.ok(x - bw / 2 > -.01 && x + bw / 2 < 16.01 && y + h / 2 < 54.21 && y - h / 2 > 49.6 && z >= 6.99 && z + d < 9.3, 'on its own wall');
  assert.ok(parts(null).length < 12 && parts(door, [], false).length < 20, 'little without the door or far away');
  const board = parts(null, [[4, 1, 53.7, 54]]).filter(b => Math.abs(b[8] - .62) < .001);
  assert.ok(board.length === 2 && board.every(b => Math.abs(b[0] - 4) > b[7] / 2 + .99), 'the band leaves a name board free');
  // A board on the same plane but on another building (here 44 m past the end of the 16 m wall) used to stretch the band to itself.
  assert.deepEqual(between(0, 16, [[58, 62]]), [[0, 16]]);
  assert.deepEqual(between(0, 16, [[-9, -5], [4, 5], [58, 62]]), [[0, 4], [5, 16]]);
  for (const far of [[[60, 2, 53.7, 54]], [[3, 1, 53.7, 54], [60, 2, 53.7, 54]], [[-40, 2, 53.7, 54]]])
    for (const [x, , , , , , , bw] of parts(door, far)) assert.ok(x - bw / 2 > -.01 && x + bw / 2 < 16.01, 'a board on another building does not stretch the band');
  // a street that climbs 10 cm a metre: a level landing with steps, and one level top of the foot from pier to pier
  const hill = lobbyWall(F, 0, x => 50 + x * .1), up = doorPlace(hill, false), on = [];
  lobbyParts(hill, up, [], true, (...b) => on.push(b));
  const floor = 50 + (up[0] + up[1] * .8) * .1, slab = on.find(b => Math.abs(b[9] - 1.15) < .001 && Math.abs(b[7] - up[1] * 1.6) < .01);
  assert.ok(slab && Math.abs(slab[1] + slab[8] / 2 - floor) < .02, 'the landing is level with the highest ground at the door');
  assert.equal(doorPlace(lobbyWall(F, 0, x => 48 + x * .28), false), null, 'no door on a street too steep for a landing');
  const feet = on.filter(b => Math.abs(b[9] - .21) < .001);
  assert.ok(feet.length <= 5 && feet.every(b => b[1] + b[8] / 2 > 50 + (b[0] + b[7] / 2) * .1 + .3), 'the foot covers the higher end of each piece');
  // the lowest storey half under the ground: the door frame reaches above the band, and the band stops beside it
  const deep = lobbyWall(F, 0, () => 52), door2 = doorPlace(deep, true), all2 = [];
  lobbyParts(deep, door2, [], true, (...b) => all2.push(b));
  assert.equal(door2[1], 2);
  assert.ok(all2.some(b => b[1] + b[8] / 2 > 54.85 && Math.abs(b[0] - door2[0]) < .01), 'a lintel over the tall door');
  assert.ok(all2.filter(b => Math.abs(b[8] - .62) < .001).every(b => Math.abs(b[0] - door2[0]) > b[7] / 2 + 1.6), 'no band across the door');
  const sh = { vertexShader: '#include <beginnormal_vertex>', fragmentShader: '#include <color_fragment>#include <roughnessmap_fragment>#include <metalnessmap_fragment>' };
  stoneSurface(sh);
  assert.ok(sh.vertexShader.includes('vStP =') && ['stoneOn = step', 'roughnessFactor = mix', 'metalnessFactor *='].every(s => sh.fragmentShader.includes(s)));
}
// After dark: the shader finds canopy, lamps and plate by size, so exactly one box each may have those sizes, and the row for the light map.
{
  const w = lobbyWall(wall(TINT[0]), 0, () => 50.1);
  for (const [grand, lamps] of [[true, 4], [false, 2]]) {
    const door = doorPlace(w, grand), all = [];
    lobbyParts(w, door, [], true, (...b) => all.push(b));
    const slab = all.filter(b => b[9] > 1.2 && Math.abs(b[8] - .1) < .002);
    assert.equal(slab.length, 1, 'one canopy');
    assert.equal(slab[0][9] > 2, grand);
    const lit = all.filter(b => b[10] > 1.2);
    assert.equal(lit.length, lamps);
    for (const b of lit) assert.ok(Math.abs(b[0] - door[0]) + .09 < slab[0][7] / 2 && b[1] < slab[0][1] && Math.abs(b[2] - 7 - slab[0][9] * .55) < .01, 'a lamp under the canopy, where the shader paints its light');
    assert.equal(all.filter(b => Math.abs(b[9] - .006) < .0008).length, 3);
    assert.equal(all.filter(b => Math.abs(b[9] - .025) < .0008).length, 1);
    const row = entranceRow(w, door);
    assert.deepEqual([row[0], row[1], row[5], row[6], row[7]].map(v => +v.toFixed(3)), [+door[0].toFixed(3), 7, 0, 1, 1]);
    assert.ok(Math.abs(row[2] - 53) < 1e-6 && row[8] > 0 && row[8] < 2);
  }
  STYLES.forEach((s, i) => assert.ok(fins(wall(TINT[i]), 8, 20).every(b => b[9] < 1 && b[10] < 1.2 && Math.abs(b[9] - .006) > .001 && Math.abs(b[9] - .025) > .001), 'no bar is taken for a lamp'));
  const sh = { uniforms: {}, fragmentShader: '#include <emissivemap_fragment>' }, night = { value: 1 };
  entranceLight(sh, night);
  assert.ok(sh.uniforms.uStNight === night && sh.fragmentShader.includes('totalEmissiveRadiance += glow') && !/undefined|NaN/.test(sh.fragmentShader));
}
// The outline: caps that meet at the corners and a cover on each outer corner.
{
  // an L shaped plan, 16 m by 16 m with an 8 m notch: five outer corners and one inner corner
  const P = [[0, 0], [0, 16], [8, 16], [8, 8], [16, 8], [16, 0]], rows = [];
  P.forEach((a, i) => { const b = P[(i + 1) % 6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = new Array(FACE).fill(0); [f[0], f[1], f[2], f[3], f[4], f[5]] = [...a, ...b, 50, 80.4]; f[7] = L / 1.6; f[8] = 1552; f[9] = 1560; f[12] = -(b[1] - a[1]) / L; f[13] = (b[0] - a[0]) / L; f[17] = .2; f[18] = .3; f[19] = .4; rows.push(f); });
  const F = new Float32Array(rows.flat()), run = (F, solid) => { const it = towerEdges(F, solid); let r; do r = it.next(); while (!r.done); return r.value; }, boxes = (list, signs) => { const out = []; for (const w of list) edgeParts(F, w, (...b) => out.push(b), signs); return out; };
  const all = run(F), out = boxes(all), post = out.filter(b => Math.abs(b[9] - POST) < 1e-6);
  assert.equal(all.length, 6);
  assert.equal(post.length, 10, 'two sides on each outer corner, none on the inner one');
  assert.equal(out.length, 22);
  assert.ok(all.every(w => w[2] < 1.01 && w[3] < 1.01));
  for (const b of out) assert.ok(b.every(Number.isFinite) && b[1] - b[8] / 2 > 49.99 && b[1] + b[8] / 2 < 81.33, 'between the ground and the roof');
  const cap = out.filter(b => Math.abs(b[9] - CAP) < 1e-6);
  assert.equal(cap.length, 6);
  assert.ok(Math.abs(Math.max(...cap.map(b => b[7])) - 16 - 2 * CAP) < 1e-6, 'caps meet at the corner');
  // no cap where a taller part of the building continues, no cover against a neighbour
  assert.ok(run(F, () => 120).every(w => !w[1]), 'a wall under a tower part');
  assert.equal(run(F, x => x > 16 ? 90 : -Infinity).filter(w => w[1]).length, 5, 'a neighbour against one side');
  // a round tower of 24 pieces has caps and no corner covers
  const R = new Float32Array(Array.from({ length: 24 }, (_, i) => { const f = [...rows[0]], a = i / 12 * Math.PI, b = (i + 1) % 24 / 12 * Math.PI; f[0] = -20 * Math.cos(a); f[1] = 20 * Math.sin(a) * -1; f[2] = -20 * Math.cos(b); f[3] = 20 * Math.sin(b) * -1; const L = Math.hypot(f[2] - f[0], f[3] - f[1]); f[12] = -(f[3] - f[1]) / L; f[13] = (f[2] - f[0]) / L; if (f[12] * f[0] + f[13] * f[1] < 0) { [f[0], f[1], f[2], f[3]] = [f[2], f[3], f[0], f[1]]; f[12] *= -1; f[13] *= -1; } return f; }).flat());
  assert.ok(run(R).every(w => w[1] && !w[4].length && w[2] < .2));
  assert.equal(run(R).length, 24);
  // a board over a corner interrupts the cover
  const west = post.filter(b => b[5] < -.9).length, cut = boxes(all, [[0, 1, 60, 61, 1.5, -1, 0]]).filter(b => Math.abs(b[9] - POST) < 1e-6 && b[5] < -.9).length;
  assert.equal(cut, west + 1);
  // the solid storey at the top: about half of the towers, the same on every wall, gone at the end of the range, never on a low block
  {
    const block = n => { const G = rows[0].slice(); G[8] = n * 512 + 16; G[9] = G[8] + 8; return G; }, high = Array.from({ length: 60 }, (_, i) => crownOf(block(2 * i + 1), 0));
    const share = high.filter(h => h > 0).length / 60;
    assert.ok(share > .4 && share < .6 && high.every(h => h >= 0 && h < 3.9), 'solid storeys: ' + share);
    const low = block(1); low[9] = low[8] + 4; assert.equal(crownOf(low, 0), 0);
    const F = block(1), cap = crown => { const out = []; edgeParts(F, [0, true, 0, 0, []], (...b) => out.push(b), [], crown); return out[0]; };
    assert.ok(Math.abs(cap(1)[8] - cap(0)[8] - high[0]) < 1e-9 && Math.abs(cap(1)[1] + cap(1)[8] / 2 - cap(0)[1] - cap(0)[8] / 2) < 1e-9, 'grows down from the cap');
  }
  const board = [0, 1, 60, 61, 1.5, -1, 0];
  assert.deepEqual(boxes(all, [Float32Array.from(board)]), boxes(all, [board]));
  assert.deepEqual(boxes(all, [Float32Array.from([1, ...board.slice(1)])]), out, 'one metre off the wall');
  const short = [[0, false, 0, 0, [[false, 50, 50.5, 0]]]];
  assert.deepEqual(boxes(short, []), [], 'skip short uncut posts too');
  STYLES.forEach(s => assert.ok([s.up?.[2], s.across[3]].every(d => !d || Math.abs(d - CAP) > .002 && Math.abs(d - POST) > .002), 'no bar is taken for a cap'));
}
// At the high end of a slope the first floor bar can pass through the
// shop door, including on green glass which has no vertical mullions.
for (const style of [0, 1]) {
  const F = wall(TINT[style]), rows = [];
  const y = 50 + 3.8 * (1 + STYLES[style].across[1]);
  const door = [8, 7, 52.5, 55.1, .66, 0, 1, true];
  faceFins(F, 0, 8, 11, 30, (...b) => rows.push(b), [door]);
  const on = x => rows.some(b => Math.abs(y - b[1]) < .01 && Math.abs(x - b[0]) < b[7] / 2);
  assert.ok(!on(8) && on(6) && on(10), 'the floor bar must break at the door');
  assert.ok(rows.some(b => b[1] > 56 && b[7] > 15.99), 'keep the rail on the floor above');
}

// A glazed wall can get a ground-floor tenant after the stone and the
// vertical bars. Standing still must be enough to see the entrance clear.
{
  const THREE = await import('three');
  const { createTowerFins } = await import('../public/props-ext/tower-fins.js');
  const scene = new THREE.Scene(), tile = { tx: 0, tz: 0, key: '0,0' };
  const relief = { tiles: new Map([['0,0', tile]]) };
  const old = globalThis.__game, before = globalThis.__towerFins;
  globalThis.__game = { camera: { position: { x: 8, z: 11 } }, streamer: { relief }, heightAt: () => 50.1 };
  const fins = createTowerFins({ THREE }, scene);
  try {
    const F = wall(TINT[0]);
    fins.faces.set(tile, F);
    const coveredBy = m => {
      const a = m.instanceMatrix.array;
      const rows = [];
      for (let j = 0; j < m.count * 16; j += 16) {
        const x = a[j + 12], y = a[j + 13], w = Math.abs(a[j]), h = a[j + 5];
        if (y + h / 2 > 50.14 && y - h / 2 < 52.4) rows.push([x, w]);
      }
      return x => rows.some(([c, w]) => Math.abs(c - x) < w / 2 + .49);
    };
    const cuts = (ticks = 1) => {
      for (let i = 0; i < ticks; i++) fins.tick(100);
      return coveredBy(scene.getObjectByName('tower-fins'));
    };
    assert.ok(cuts(12)(3.2));
    scene.userData.shopFrames = [[3.2, 7, 49.84, 52.41, .66, 0, 1], [8, 7, 49.84, 52.41, .66, 0, 1]];
    const covered = cuts();
    assert.ok(!covered(3.2) && !covered(8), 'no masonry, posts or second doors in either opening');
    assert.ok(covered(1.5) && covered(14.5), 'keep the rest of the wall');
    scene.userData.shopFrames = [];
    fins.tick(0); // A sliced job to close the opening is in progress.
    scene.userData.shopFrames = [[3.2, 7, 49.84, 52.41, .66, 0, 1]];
    const replaced = cuts();
    assert.ok(!replaced(3.2) && replaced(8), 'the stale pass cannot close a new tenant in');
    scene.userData.shopFrames = [];
    assert.ok(cuts()(3.2), 'when the tenant leaves, restore the wall');
    // Three batches of shop glass come in while the wall list is still being read.
    // That list depends only on the buildings. It must get its turns too.
    const pass = changes => {
      scene.userData.shopFrames = [[3.2, 7, 49.84, 52.41, .66, 0, 1]];
      const before = scene.getObjectByName('tower-fins').instanceMatrix.version;
      for (let i = 1; i <= 40; i++) {
        if (i <= changes) scene.userData.shopFrames = [[i === changes ? 3.2 : 7 + i, 7, 49.84, 52.41, .66, 0, 1]];
        fins.tick(0); // one generator step
        if (scene.getObjectByName('tower-fins').instanceMatrix.version !== before) return i;
      }
      assert.fail('no progress building the wall');
    };
    const one = pass(0);
    const streamed = pass(3);
    assert.equal(streamed, one, 'keep the same wall work while the shops arrive');
    assert.ok(!cuts(0)(3.2) && cuts(0)(8), 'cut only the new door');
    scene.userData.shopFrames = [];
    for (let i = 1; i < one; i++) fins.tick(0);
    scene.userData.shopFrames = [[8, 7, 49.84, 52.41, .66, 0, 1]];
    assert.ok(!cuts()(8), 'discard a pass that already cut the old doors');

    // The room behind this wall has an ordinary roof and a taller tank.
    // Both have bounds. Only the roof counts as another building.
    const block = { x0: 0, x1: 16, z0: 0, z1: 7, pts: [0, 0, 16, 0, 16, 7, 0, 7], top: 80.4 };
    const here = [{ ...block, tank: true, top: 99 }, block];
    const all = [...here, { ...block, x0: 150, x1: 166 }];
    const collider = globalThis.__game.streamer.collider = { byChunk: new Map([['0,0', all]]) };
    const geometry = () => {
      fins.faces.set(tile, F.slice());
      scene.userData.shopFrames = [];
      cuts();
      const mesh = scene.getObjectByName('tower-fins');
      return mesh.instanceMatrix.array.slice(0, mesh.count * 16);
    };
    const full = geometry();
    let looked = 0;
    collider._bc = (list, p, radius) => {
      assert.equal(list, all);
      assert.equal(radius, 0);
      looked++;
      return here;
    };
    assert.deepEqual(geometry(), full, 'keep the same roof and stone with the collision cells');
    assert.ok(looked > 0, 'use the existing building index');

    // A new view next to a shop. The roof and the next wall should
    // arrive in the same mesh, without delaying the first clear doorway.
    const street = new THREE.Scene(), fresh = createTowerFins({ THREE }, street);
    try {
      const both = new Float32Array(FACE * 2);
      both.set(F); both.set(F, FACE);
      both[FACE] += 24; both[FACE + 2] += 24; both[FACE + 9] += 512;
      fresh.faces.set(tile, both);
      street.userData.shopFrames = [[3.2, 7, 49.84, 52.41, .66, 0, 1]];
      const mesh = () => street.getObjectByName('tower-fins');
      for (let i = 0; i < 40 && !mesh()?.count; i++) fresh.tick(0);
      const first = mesh();
      assert.ok(first?.count, 'show the nearby entrance');
      const n = first.count;
      assert.ok(!coveredBy(first)(3.2) && coveredBy(first)(8));
      assert.ok(globalThis.__towerFins.busy, 'show the near wall before the rest');
      fresh.tick(100);
      assert.equal(mesh(), first);
      assert.ok(!coveredBy(first)(3.2) && coveredBy(first)(32));
      assert.ok(mesh().count > n && !globalThis.__towerFins.busy, 'finish both walls');
    } finally {
      fresh.dispose();
    }
  } finally {
    fins.dispose();
    globalThis.__game = old;
    globalThis.__towerFins = before;
  }
}
console.log('tower fins: five styles follow the painted grid, caps and corner covers meet');
