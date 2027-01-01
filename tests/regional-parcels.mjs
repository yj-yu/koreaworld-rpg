// The floor plates are in world metres. Tests use exact intersections,
// including cases in which neither polygon contains a vertex of the other.
import assert from 'node:assert/strict';
import { crossesFootprint, footprintOverlap, parcelIndex } from '../public/app-ext/korea-stream.js';
import { pointInPoly } from '../src/streamer.js';

function ring(pts) {
  const xs=pts.filter((_,i)=>!(i%2)), zs=pts.filter((_,i)=>i%2);
  const mean=v=>v.reduce((a,b)=>a+b)/v.length;
  return {pts, x0:Math.min(...xs), z0:Math.min(...zs), x1:Math.max(...xs), z1:Math.max(...zs), cx:mean(xs), cz:mean(zs)};
}
const box=(x,z,w,d)=>ring([x,z,x+w,z,x+w,z+d,x,z+d]);
function area(a,b,expected) {
  for (const [u,v] of [[a,b],[b,a]]) {
    const n=footprintOverlap(u.pts,v.pts,Math.max(u.z0,v.z0),Math.min(u.z1,v.z1));
    assert.ok(Math.abs(n-expected)<1e-6, n+' vs '+expected);
  }
}
const hall=box(-4,-4,8,8), diamond=ring([0,-6,6,0,0,6,-6,0]);
area(hall,diamond,56);
area(hall,box(4,0,8,8),0);
area(box(0,0,20,5),box(10,-5,4,15),20);
area(hall,box(-1,-1,2,2),4);
area(diamond,diamond,72);
const wing=ring([0,0,0,20,4,20,4,4,16,4,16,20,20,20,20,0]);
area(wing,box(0,7,20,6),48);
area(wing,box(5,5,10,12),0);
const court=parcelIndex([box(5,5,10,12)],pointInPoly);
assert.equal(court.occupied(wing),false,'the wing surrounds a separate building in its courtyard');

for (const [x,z] of [[-32,64],[123004,330004],[-93024,490006]]) {
  const shift=b=>ring(b.pts.map((v,i)=>v+(i%2?z:x)));
  area(shift(hall),shift(diamond),56);
  const original=shift(box(0,0,8,8));
  const copy=structuredClone(original);
  const grid=parcelIndex([original],pointInPoly);
  assert.ok(grid.occupied(shift(box(5,-2,9,8))),'overlapping corner with both centres outside');
  assert.ok(!grid.occupied(shift(box(7.95,0,7,8))),'quantised party wall');
  assert.ok(!grid.occupied(shift(box(7.5,0,7,8))),'small displacement of two independent maps');
  const neighbour=shift(box(8,0,4,8));
  assert.ok(!grid.occupied(neighbour));
  grid.add(neighbour);
  assert.ok(grid.occupied(neighbour),'repeat from the next vector buffer');
  assert.deepEqual(original,copy);
}
const terraces=parcelIndex([box(-4,-2,4,4)],pointInPoly);
assert.ok(!terraces.occupied(box(0,-2,4,4)),'two homes with centres in one 5 m cell');
const row=Array.from({length:20},(_,i)=>box(i*10,0,9,8));
const street=parcelIndex(row,pointInPoly);
for (let i=0;i<row.length;i++) {
  assert.ok(street.occupied(box(i*10+1,1,2,2)));
  assert.ok(!street.occupied(box(i*10,8,9,8)));
}
console.log('PASS regional floor plates, party walls, courtyards, rotations and tile buffers');


// The grid assigns buildings to parcels in world coordinates. Neither
// road direction nor a split at a parcel corner should affect a crossing.
function checkCrossing(building, a, b, expected, core = false) {
  const footprint = { ...building, a: (building.x1 - building.x0) * (building.z1 - building.z0) };
  for (const [start, end] of [[a, b], [b, a]]) {
    assert.equal(crossesFootprint(footprint, ...start, ...end, core, pointInPoly), expected);
  }
}
checkCrossing(hall, [-7, 3], [-2, 8], false);
checkCrossing(hall, [-8, 0], [0, 8], false);
checkCrossing(hall, [-8, -.3], [0, 7.7], true);
checkCrossing(hall, [-4, -10], [-4, 10], false);
checkCrossing(hall, [0, 0], [0, 0], false);
checkCrossing(hall, [-5, -5], [5, 5], true);
checkCrossing(hall, [0, 0], [1, 1], true);
checkCrossing(hall, [-5, 3.9], [5, 3.9], false, true);
checkCrossing(hall, [-5, 3.5], [5, 3.5], true, true);
checkCrossing(wing, [5, 4], [15, 4], false);
checkCrossing(wing, [5, 4], [17, 4], true);
checkCrossing(wing, [5, 8], [15, 8], false);
checkCrossing(diamond, [-6, 0], [0, -6], false);
checkCrossing(diamond, [-6, 0], [6, 0], true);
