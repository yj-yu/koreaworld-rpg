// The bars of public/props-ext/tower-fins.js must sit on the grid that the glass shader paints.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACE, wallFaces } from '../public/props-ext/facade-relief.js';
import { STYLES, between, doorAmong, doorPlace, entranceLight, entranceRow, faceFins, lobbyParts, lobbyWall, stoneSurface, towerStyle } from '../public/props-ext/tower-fins.js';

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
console.log('tower fins: five styles follow the painted grid');
