// Storm drain grates and manhole covers in the road (public/props-ext/road-covers.js)
//  1. grates on both edges of class 1 to 5 ways about every 25 m, against the kerb, along the road
//  2. manholes about every 45 m inside the carriageway, a square vault cover at about one in four
//  3. nothing on bridges, tunnels, footways, or within 5 m of a segment end
// Run: node tests/road-covers.mjs
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { coverSpots, KIND, bollardLine, BOLLARD_SHARE } = await import('../public/props-ext/road-covers.js');

let gr = 0, mh = 0, vt = 0, cs = 0, csx = 0;
for (let seed = 0; seed < 300; seed++) {
  const w = { c: 3, w: 10, pts: [[0, 0], [500, 0]] };
  for (const [x, z, yaw, k, l] of coverSpots(w, seed)) {
    if (k === 6) { cs++; if (Math.abs(Math.sin(yaw)) > .5) csx++; assert.ok(Math.abs(z) <= 5 && x - l / 2 >= 0 && x + l / 2 <= 500, 'crack seal inside'); continue; }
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
assert.equal(KIND.length, 7);
// crack seals on main roads: about one per 30 m x 70 %, a third of them across the lane
assert.ok(cs / 300 > 9 && cs / 300 < 14, 'crack seals per 500 m ' + cs / 300);
assert.ok(csx / cs > .25 && csx / cs < .45, 'share across ' + csx / cs);
// repair patches: c4/c5 ways only, about one per 35 m x 55 %, inside the carriageway
{
  let n = 0, bad = 0;
  for (let k = 0; k < 200; k++) for (const q of coverSpots({ c: 5, w: 5, pts: [[0, 0], [350, 0]] }, k * 7919 + 3)) if (q[3] === 5) { n++; if (Math.abs(q[1]) + q[5] / 2 > 2.5 + 1e-6) bad++; }
  assert.ok(n / 200 > 3.5 && n / 200 < 7, 'patches per 350 m alley ' + n / 200);
  assert.equal(bad, 0, 'patch inside the road');
  assert.equal(coverSpots({ c: 2, w: 12, pts: [[0, 0], [300, 0]] }, 5).filter(q => q[3] === 5).length, 0, 'no patches on arterials');
}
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
// night ground fill (street realism round 20): covers take the same after-dark lift as the road, scaled by their own shade and never above it
{
  const src = (await import('node:fs')).readFileSync(new URL('../public/props-ext/road-covers.js', import.meta.url), 'utf8');
  assert.ok(src.includes('totalEmissiveRadiance += uFill * min(c / .17, vec3(1.));'), 'covers get the ground fill');
  assert.ok(src.includes('uFill.value.copy(sr.mats.road.emissive)'), 'fill follows the road material');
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
console.log('road-covers: PASS', { grates: gr, manholes: mh, vaults: vt });
