// Storm drain grates and manhole covers in the road (public/props-ext/road-covers.js)
//  1. grates on both edges of class 1 to 5 ways about every 25 m, against the kerb, along the road
//  2. manholes about every 45 m inside the carriageway, a square vault cover at about one in four
//  3. nothing on bridges, tunnels, footways, or within 5 m of a segment end
// Run: node tests/road-covers.mjs
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { coverSpots, KIND, bollardLine, BOLLARD_SHARE } = await import('../public/props-ext/road-covers.js');

let gr = 0, mh = 0, vt = 0;
for (let seed = 0; seed < 300; seed++) {
  const w = { c: 3, w: 10, pts: [[0, 0], [500, 0]] };
  for (const [x, z, yaw, k, l] of coverSpots(w, seed)) {
    assert.ok(x >= 5 && x <= 495, 'away from the ends ' + x);
    assert.ok(Math.abs(yaw) < 1e-9 || Math.abs(Math.abs(yaw) - Math.PI) < 1e-9 || Math.abs(yaw) < 1e-6, 'along the road');
    if (k === 1) { gr++; assert.ok(Math.abs(Math.abs(z) - (5 - .34)) < 1e-6, 'grate against the kerb ' + z); }
    else { k ? vt++ : mh++; assert.ok(Math.abs(z) <= 5 - 1.1 + 1e-9, 'cover inside the carriageway ' + z); }
  }
  for (const c of [6, 7, 0]) assert.equal(coverSpots({ c, w: 6, pts: [[0, 0], [300, 0]] }, seed).length, 0, 'class ' + c);
  assert.equal(coverSpots({ c: 2, w: 12, bridge: 1, pts: [[0, 0], [300, 0]] }, seed).length, 0, 'bridge');
  assert.equal(coverSpots({ c: 2, w: 12, ys: [1, 1], pts: [[0, 0], [300, 0]] }, seed).length, 0, 'tunnel or deck');
}
// per 500 m way: grates 2 x 20 x 0.88 = about 35, manholes + vaults about 11
assert.ok(gr / 300 > 30 && gr / 300 < 40, 'grates per 500 m ' + (gr / 300).toFixed(1));
assert.ok((mh + vt) / 300 > 9 && (mh + vt) / 300 < 12.5, 'covers per 500 m ' + ((mh + vt) / 300).toFixed(1));
assert.ok(vt / (mh + vt) > .18 && vt / (mh + vt) < .32, 'vault share');
assert.equal(KIND.length, 5);
// no square repair patches, and no tar lines lying on top of the snow: a road gets iron covers only
for (const [c, w] of [[1, 20], [3, 10], [4, 6], [5, 5]]) for (let k = 0; k < 200; k++)
  for (const q of coverSpots({ c, w, pts: [[0, 0], [350, 0]] }, k * 7919 + 3)) assert.ok(q[3] <= 2, 'iron covers only, class ' + c);
// tactile paving: a straight crossing (axis +x, half length 5, zebra 3.6 wide) with pavement beyond |x| > 5.2
{
  const { tactileEnd } = await import('../public/props-ext/road-covers.js');
  const paved = (x, z) => Math.abs(x) > 5.2 && Math.abs(x) < 12 ? .15 : null, bar = { x: 0, z: 0, ux: 1, uz: 0, w: 5, depth: 3.6 };
  const [pad, guide] = tactileEnd(bar, 1, paved);
  assert.equal(pad[4], 3); assert.ok(Math.abs(pad[0] - 5.9) < .11 && Math.abs(pad[1]) < 1e-6, 'pad 0.3 m behind the kerb, 0.6 m deep');
  assert.ok(Math.abs(pad[6] - 3.2) < 1e-6, 'pad about as wide as the zebra');
  assert.equal(guide[4], 4); assert.ok(guide[5] >= .9 && guide[5] <= 2.4 + 1e-6 && guide[0] > pad[0], 'guide strip leads into the pavement');
  const [p2] = tactileEnd(bar, -1, paved); assert.ok(p2[0] < -5.5, 'other end');
  assert.equal(tactileEnd(bar, 1, () => null), null, 'no pavement, no pad');
  assert.equal(tactileEnd(bar, 1, paved, () => false).length, 1, 'no guide strip into an obstacle');
}
// night ground fill (street realism round 20): covers take the same after-dark lift as the road, scaled by their own shade
{
  const src = (await import('node:fs')).readFileSync(new URL('../public/props-ext/road-covers.js', import.meta.url), 'utf8');
  assert.ok(src.includes('uFill * (min(c / .17, vec3(1.)) + vec3(3., 2.9, 2.2) * c)'), 'covers get the ground fill');
  assert.ok(src.includes('uFill.value.copy(sr.mats.road.emissive)'), 'fill follows the road material');
}
// lying snow: same amount as on the road, all of it behind one uniform test, and derivatives stay outside that branch
{
  const src = (await import('node:fs')).readFileSync(new URL('../public/props-ext/road-covers.js', import.meta.url), 'utf8');
  assert.match(src, /uSnow\.value = groundSnow\.value/);
  const branch = src.slice(src.indexOf('if (uSnow > .01) {'), src.indexOf('diffuseColor.rgb = c;'));
  assert.ok(branch.length > 200 && !/fwidth|dFd/.test(branch), 'snow on covers, no derivative inside the branch');
}
{
  const { groundSnow } = await import('../public/props-ext/road-covers.js'), at = w => { globalThis.__game = { weather: w }; const v = groundSnow.value; delete globalThis.__game; return v; };
  assert.deepEqual([at({ snow: 1, lying: 0 }), at({ snow: 0, lying: .6 }), at({ snow: .3, snowCover: .5 }), at(undefined)], [0, .6, .5, 0], 'lying snow, not falling snow');
}
// bollards: about 55 % of crossing landings, on the kerb side of the warning pad, 1.5 m apart or closer, across the pad width
{
  let lines = 0;
  for (let k = 0; k < 2000; k++) {
    const L = bollardLine([10, 0, 0, 0, 3, .6, 3.6], k * 7919 + 1);
    if (!L.length) continue;
    lines++;
    for (const [x, z] of L) { assert.ok(Math.abs(x - (10 - .35)) < 1e-6, 'kerb side of the pad ' + x); assert.ok(Math.abs(z) <= 1.8 + 1e-6); }
    for (let i = 1; i < L.length; i++) assert.ok(Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) <= 1.5 + 1e-6);
  }
  assert.ok(Math.abs(lines / 2000 - BOLLARD_SHARE) < .04, 'share ' + lines / 2000);
}
// after dark: humps, school zone markings and leaves take the light the road and its paint take (they were black)
{
  const fs = await import('node:fs');
  for (const f of ['speed-humps', 'school-zone', 'fallen-leaves']) {
    const s = fs.readFileSync(new URL(`../public/props-ext/${f}.js`, import.meta.url), 'utf8');
    assert.ok(/uniforms\.uFill = groundFill/.test(s) && /totalEmissiveRadiance \+= /.test(s), f + ' has the night ground light');
  }
}
// no cover under a speed hump: 3.6 m along the road, its full width across
{
  const { onHump } = await import('../public/props-ext/road-covers.js');
  for (const a of [0, .7, Math.PI / 2, 3]) {
    const s = Math.sin(a), c = Math.cos(a), at = (u, v) => onHump([[10, 0, 20, a, 5]], 10 + s * u + c * v, 20 + c * u - s * v);
    assert.deepEqual([at(0, 0), at(2, 2.3), at(-2, -2.3), at(3, 0), at(0, 4)], [true, true, true, false, false], 'yaw ' + a);
  }
}
// ground lamps: between the kerb line and the bollards, whole 0.3 m units, no wider than the warning blocks behind them
{
  const { groundLamp, bollardShape } = await import('../public/props-ext/road-covers.js');
  for (const yaw of [0, .7, Math.PI, -2]) for (const across of [1.2, 3.2, 4.2]) {
    const [x, z, , along, wide] = groundLamp([10, 5, 0, yaw, 3, .6, across]), t = (x - 10) * Math.cos(yaw) - (z - 5) * Math.sin(yaw);
    assert.ok(t - along / 2 > -.6 && t + along / 2 < -.35 - .0755, 'kerb side of the bollards ' + t);
    assert.ok(wide <= across + 1e-9 && wide > across - .3 && Math.abs(wide / .3 - Math.round(wide / .3)) < 1e-6, 'units ' + wide);
  }
  const THREE = await import('three'), near = bollardShape(THREE), far = bollardShape(THREE, true);
  near.computeBoundingBox(); far.computeBoundingBox();
  assert.ok(far.attributes.position.count < near.attributes.position.count / 4 && Math.abs(near.boundingBox.max.y - far.boundingBox.max.y) < .02, 'the far bollard is plain and as tall');
}
console.log('road-covers: PASS', { grates: gr, manholes: mh, vaults: vt });

// subway exits: dots before the first step and where the guide strip meets the back wall
{
  const { exitTiles } = await import('../public/props-ext/road-covers.js');
  const e = { x: 0, z: 0, yaw: 0, mx: 0, mz: -2.6 }, flat = () => 1;
  const [front, back, more] = exitTiles(e, x => x + 2.6, flat);
  assert.ok(!more && Math.abs(front[2] + 3.62) < .01 && front[0] === 0 && front[6] === 2.4, 'before the stairs');
  assert.ok(Math.abs(back[0] + .25) < .11 && back[2] > 3.2, 'on the strip behind the shelter');
  assert.equal(exitTiles(e, () => null, flat).length, 1, 'no strip');
  assert.equal(exitTiles(e, x => x + 2.6, () => null).length, 0, 'no paving');
  assert.equal(exitTiles(e, () => null, x => Math.abs(x) < .8 ? 1 : null)[0][6], 1.2, 'a narrow landing');
}

// yellow carpet at a crossing near a school: from the pad at the kerb to before the guide strip
{
  const { carpet } = await import('../public/props-ext/road-covers.js');
  const pad = [.6, 0, 1, 0, 3, .6, 2.4], c = carpet(pad, () => 1);
  assert.ok(Math.abs(c[0] - 1.2) < 1e-6 && c[4] === 8 && Math.abs(c[0] + c[5] / 2 - 2.1) < 1e-6 && c[1] < 1.012, 'under the tiles, off the strip');
  assert.equal(carpet(pad, x => x < 1.5 ? 1 : null), null, 'no room');
}
