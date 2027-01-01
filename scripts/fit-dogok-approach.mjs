// Dogok-ro at the west side of Jamsil detention basin. OSM ways
// 59228760, 59228763, 1384102028, 259580239, 1384102031, 1384102033,
// 1384102034 and 259580242 (OpenStreetMap contributors, ODbL).
// The westbound bridge and the one-way loop use separate levels.
// Rebuild link-map-road-gaps, build-side-roads, build-roundabouts and
// build-turn-links after an append. Refit bank heights, deck ends,
// deck profiles, pier vetoes and road paint after a surface change.
import assert from 'node:assert/strict';
import {editSeoulRoads} from './lib/edit-seoul-roads.mjs';
const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const {tile,append,save,map}=editSeoulRoads();
const r=tile(17,13).roads;
function join(a,b,first,last) {
  const u=r[a],v=r[b];
  assert.equal(u.c,4);
  assert.equal(u.flags,2);
  const end=Array.from(u.pts.slice(-2)),start=Array.from(v.pts.slice(b===22?-4:0,b===22?-2:2));
  assert.deepEqual(start.map(Math.round),last);
  if(Math.hypot(end[0]-start[0],end[1]-start[1])<.01)return;
  assert.deepEqual(end.map(Math.round),first);
  u.pts=Float32Array.from([...u.pts,...start]);
}
join(29,81,[8548,6974],[8564,6979]);
join(82,22,[8638,6955],[8656,6927]);

const rounded=r=>Array.from(r.pts,Math.round);
function path(parts) {
  const pts=[];
  for(const row of parts) {
    assert.ok(row.flags&2);
    const p=rounded(row);
    if(pts.length)assert.deepEqual(pts.slice(-2),p.slice(0,2));
    pts.push(...p.slice(pts.length?2:0));
  }
  return pts;
}
// The two approaches used to be modelled as bridges all the way
// through the fork. Use the original road at the split and move the
// estimated abutments clear of both the slip lane and the underpass.
const [inbound,outbound]=[r[20],r[22]];
const detached=inbound.pts.length===6;
assert.equal(outbound.pts.length,detached?6:4);
const westEnd=rounded(inbound).slice(0,4);
const eastEnd=rounded(outbound).slice(-4);
function end(a,side,pt) {
  assert.deepEqual((side===0?rounded(a).slice(0,2):rounded(a).slice(-2)),pt.map(Math.round));
}
if(!detached){
  end(r[2],0,[8652,6914]);end(r[3],-2,[8656,6927]);
  inbound.pts=Float32Array.from([...inbound.pts,8620.2,6944]);
  outbound.pts=Float32Array.from([8624,6955.8,...outbound.pts]);
  r[2].pts.set(inbound.pts.slice(-2));
  r[3].pts.set(outbound.pts.slice(0,2),r[3].pts.length-2);
}
assert.deepEqual(rounded(r[2]).slice(0,2),rounded(inbound).slice(-2));
assert.deepEqual(rounded(r[3]).slice(-2),rounded(outbound).slice(0,2));
const west=[...westEnd.slice(-2),...path([r[2],tile(17,14).roads[13],tile(16,14).roads[16]]).slice(2)];
assert.deepEqual(map.mapRoads[13397].slice(-2),rounded(r[20]).slice(0,2));
assert.deepEqual(west.slice(-2),map.mapRoads[13103].slice(2,4));
assert.deepEqual(map.mapRoads[13394].slice(-2),eastEnd.slice(0,2));
// Estimate the speed categories, leaving lane counts for the lane survey.
append(2,12.6,westEnd,'5');
append(2,9,west,'5');
append(4,7.8,path([r[23],r[27],r[25],r[29]]),'3');
append(4,5.8,path([r[81],r[82]]),'3');

// Follow the existing surfaces through the two junctions at either end.
// Bundang-Suseo-ro above the bridge must not become a traffic node.
const east=tile(18,13).roads,approach=tile(15,14).roads[55];
assert.equal(approach.flags,0);
assert.deepEqual(rounded(approach).slice(0,2),map.mapRoads[13103].slice(-2));
assert.deepEqual(rounded(approach).slice(-2),map.mapRoads[13079].slice(2,4));
assert.deepEqual(rounded(r[38]).slice(0,2),map.mapRoads[13395].slice(-2));
assert.deepEqual(rounded(east[110]).slice(-2),map.mapRoads[13334].slice(2,4));
append(2,18,rounded(approach),'5',false);
append(2,12.3,path([r[38],r[50]]),'5');
append(2,12.3,path([r[61]]),'5');
append(2,12.3,path([r[59]]),'5');
append(2,13.1,path([r[67],east[106],east[110]]),'5');
save(write);
