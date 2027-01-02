// Short viaducts fitted to the survey (scripts/lib/viaduct-ends.mjs): decks that meet stay level with each other, an end that
// a street joins lies on it, grades stay drivable and a car passes under every crossing.
import assert from 'node:assert/strict';
import { roadWorker, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { inspectProfile } from '../scripts/lib/deck-grades.mjs';
import { applyGrades } from '../scripts/lib/han-approaches.mjs';
import { viaductControls } from '../scripts/lib/viaduct-controls.mjs';

const { abs, floor, hypot, min } = Math, build = await roadWorker();
const nameOf = P => [...P[0], ...P.at(-1)].map(v => Math.round(v*10)/10).join(','), met = new Set();
// The Banpo loop meets a surveyed ramp at 17.61 m. The raw terrain at
// that vertex is several decimetres higher. See build-deck-profiles.mjs.
const loop = '1589.4,5144,1539.6,5155.6';
const ramp = '1507.2,5182.6,1589.4,5144';
const tie = viaductControls.get(ramp)[1];
{
  // Resolve the shared vertex in either order. Unshared ends keep
  // their own terrain samples, even when both controls use null.
  const controls = new Map([
    ['0,0,10,0', [16,17,[]]],
    ['10,0,20,0', [null,null,[]]]
  ]);
  for (const flip of [false,true]) {
    const a = { P:[[0,0],[10,0]], d:[0,10], Y:[16,17.3] };
    const b = { P:[[10,0],[20,0]], d:[0,10], Y:[17.3,18] };
    applyGrades(flip ? [b,a] : [a,b],controls);
    assert.deepEqual(a.Y,[16,17]);
    assert.deepEqual(b.Y,[17,18]);
  }
}
const seogang = '-4476.4,2905.2,-4452.9,2860.3';
const bad = [];
let decks = 0, joints = 0, ends = 0, crossings = 0, lowest = Infinity;
// Work through the 500 m chunks around the ends of the decks.
const cells = new Map();
for (const key of viaductControls.keys()) {
  const [a, b, c, d] = key.split(',').map(Number), mark = floor(a/1500)+','+floor(b/1500), at = cells.get(mark) || cells.set(mark, new Set()).get(mark);
  // The short eastbound link starts 95 m outside its owner's tile.
  if (key===seogang) at.add('-10,6');
  for (const [x, z] of [[a, b], [c, d], [(a+c)/2, (b+d)/2]]) for (const u of [-60, 60]) for (const v of [-60, 60]) at.add(floor((x+u)/500)+','+floor((z+v)/500));
}
for (const [name, chunks] of cells) {
  const rows = [], streets = [], seen = new Set();
  for (const chunk of chunks) for (const s of build(...chunk.split(',').map(Number), true)?.roadSegs || []) {
    const P = s.pts, key = [...P[0], ...P.at(-1), s.w].map(v => v.toFixed(1)).join();
    if (s.c > 4 || seen.has(key)) continue;
    seen.add(key);
    if (!s.ys) streets.push(s);
    else if (s.f&128) rows.push(s);
  }
  for (const r of rows) {
    if (!viaductControls.has(nameOf(r.pts))) continue;
    if (!met.has(nameOf(r.pts))) decks++;
    met.add(nameOf(r.pts));
    const { pts:P, ys:Y } = r, d = [0];
    if (nameOf(P)===loop) assert.ok(abs(Y[0]-tie)<.002,'Banpo loop surface');
    if (nameOf(P)===ramp) assert.ok(abs(Y.at(-1)-tie)<.002,'Banpo approach surface');
    for (let i = 1; i < P.length; i++) d.push(d[i-1]+hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]));
    if (!(inspectProfile(d, Array.from(Y)).peak <= .10)) bad.push(name+' grade at '+P[0]);
    for (const k of [0, -1]) {
      const [x, z] = P.at(k);
      for (const q of rows) for (const j of [0, -1]) if (q !== r && hypot(q.pts.at(j)[0]-x, q.pts.at(j)[1]-z) < .6) {
        if (!(abs(q.ys.at(j)-Y.at(k)) < .2)) bad.push(`${name} step ${q.ys.at(j)-Y.at(k)} at ${x},${z}`);
        joints++;
      }
      if (streets.some(s => [0, -1].some(j => hypot(s.pts.at(j)[0]-x, s.pts.at(j)[1]-z) < .6))) {
        // Jamsil north: a loop leaves the approach and passes below it 8 m beside its own start. The 10 m grid holds one of the two.
        if (hypot(x-9733.7, z-4182.6) < 2) continue;
        if (!(abs(terrainY(x, z)-Y.at(k)) < .5)) bad.push(`${name} end ${Y.at(k)-terrainY(x, z)} above the street at ${x},${z}`);
        ends++;
      }
    }
    // Transverse streets: at grade or with room for a car.
    const X0 = min(...P.map(p => p[0])), X1 = Math.max(...P.map(p => p[0])), Z0 = min(...P.map(p => p[1])), Z1 = Math.max(...P.map(p => p[1]));
    const crossed = streets.filter(s => s.pts.some(([x, z]) => x > X0-60 && x < X1+60 && z > Z0-60 && z < Z1+60));
    for (let i = 1; i < P.length; i++) for (const s of crossed) for (let j = 1; j < s.pts.length; j++) {
      const [ax, az] = P[i-1], dx = P[i][0]-ax, dz = P[i][1]-az, [bx, bz] = s.pts[j-1], ex = s.pts[j][0]-bx, ez = s.pts[j][1]-bz, det = dx*ez-dz*ex;
      if (abs(det) < .3*hypot(dx, dz)*hypot(ex, ez)) continue;
      const u = ((bx-ax)*ez-(bz-az)*ex)/det, v = ((bx-ax)*dz-(bz-az)*dx)/det;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const x = ax+u*dx, z = az+u*dz, gap = Y[i-1]+(Y[i]-Y[i-1])*u-terrainY(x, z);
      if (gap < .5) continue;
      crossings++;
      lowest = min(lowest, gap);
      if (!(gap > 3.9)) bad.push(`${name} gap ${gap.toFixed(2)} at ${x.toFixed()},${z.toFixed()}`);
    }
  }
}
for (const line of bad) console.error('BAD', line);
assert.equal(bad.length, 0);
assert.ok(met.has(loop) && met.has(ramp) && met.has(seogang));
const gone = [...viaductControls.keys()].filter(k => !met.has(k));
if (gone.length) console.warn('Decks redrawn since the fit, fit them again:', gone.join(' / '));
assert.ok(gone.length <= viaductControls.size*.05, gone.length+' decks not found');
console.log(`Viaduct ends ${decks} decks, ${joints} joints, ${ends} street ends, ${crossings} crossings, lowest ${lowest.toFixed(2)} m`);
