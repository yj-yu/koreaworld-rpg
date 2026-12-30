import assert from 'node:assert/strict';
import {aircraftSleeve,bridgeFloor} from '../public/airports/bridge-detail.js';
import {jetX,elbow,sill} from '../public/airports/boarding.js';

// In the bridge frame forward is -X when boarding and +X on arrival.
// The cabin aisle runs towards -Z and the hall is back towards +Z.
const pt=(x,z,h)=>({x,z:z-elbow,h});
const floor=[],moving=[];
const batch=list=>({quad(a,b,c,d,color){list.push({v:[a,b,c,d],color});}});
const sleeve=batch(moving);
let boxFaces=0;
function box(x,z,w,l,y,h,color,target){
  assert.equal(target,sleeve);
  boxFaces+=y>0?6:5;
}
bridgeFloor(batch(floor),pt,elbow);
aircraftSleeve(sleeve,pt,box,elbow,jetX,sill);
// Original deck and moving sleeve together used 223 quads.
assert.ok(floor.length+moving.length+boxFaces<=223);
assert.equal(moving.filter(q=>q.color===0xffffff&&q.v.every(p=>p.h>2.3)).length,6);

function checkSign(face,background){
  const panel=moving.find(q=>q.color===background);
  assert.ok(panel);
  const plane=panel.v[0].x;
  assert.ok(panel.v.every(p=>p.x===plane&&p.h>=1.96&&p.h<=2.34));
  // The arrows must read right from their own side, not be mirrored.
  const strokes=moving.filter(q=>q.v.every(p=>Math.abs((p.x-plane)*face-.006)<1e-6));
  const head=strokes.filter(q=>q.v.every(p=>-face*p.z>.28));
  assert.equal(head.length,2);
  for(const {v:[a,b,c,d]} of head){
    assert.ok((b.z-a.z)*face<0);
    assert.ok(Math.abs((b.h+c.h)/2-2.196)<1e-6);
    assert.ok(Math.abs((a.h+d.h)/2-2.196)>.09);
  }
  return plane;
}
const aircraft=checkSign(1,0x183756);
const terminal=checkSign(-1,0x075744);
assert.ok(aircraft>jetX+2.39&&aircraft<jetX+2.42);
assert.ok(terminal> -2&&terminal< -1.4);

const returning=floor.filter(q=>q.color===0x65e0bf);
assert.equal(returning.length,4);
for(const {v:[a,b,c,d]} of returning){
  assert.ok(c.z+d.z>a.z+b.z);
  assert.ok([a,b,c,d].every(p=>p.x<0&&p.x> -1.05&&p.z>0&&p.z<1.28));
}
const outbound=floor.filter(q=>q.color===0xf6bd47);
assert.equal(outbound.length,4);
for(const {v:[a,b,c,d]} of outbound){
  assert.ok(c.x+d.x<a.x+b.x,'boarding arrows point left toward the aircraft');
  assert.ok([a,b,c,d].every(p=>p.z<0&&p.z>-.96),'opposite the return lane');
}

// The moving section carries the guide marks so they retract with the floor.
const pairs=new Map();
for(const {color,v} of moving) {
  if(![0x65e0bf,0xf6bd47].includes(color)||v.some(p=>p.h!==.029))continue;
  const dir=color===0x65e0bf?1:-1, [a,b,c,d]=v;
  assert.ok((c.x+d.x-a.x-b.x)*dir>0,'point along the matching lane');
  const bay=Math.floor(a.x);
  assert.ok(v.every(p=>p.z*dir>0&&Math.abs(p.z)<.96&&p.x>bay+.04&&p.x<bay+.96),
    'stay inside the curb and between the silver deck joints');
  const pair=pairs.get(bay)||[];
  pair.push(dir);
  pairs.set(bay,pair);
}
assert.equal(pairs.size,2);
for(const pair of pairs.values())assert.deepEqual(pair.sort(),[-1,-1,1,1]);
console.log('[PASS] Aircraft and terminal turns, deck clearance and bridge geometry budget');
