// The aquarium on Subyeon-ro, the library landing and the coach forecourt.
// Both terrain modes use the live vertical reference, not the POI height.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
const id='aqua-danyang-danuri';
const spec=JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/'+id+'.json'));
const h=.107, top=4.587;
// Optional processed height samples in overview, detailed order. The default
// uses an idealised west bank and a flat overview, then applies the site rises.
const x0=122840,z0=64370,nx=13,nz=17;
const { e,site,world,coll,lm,walk,probe,citizen,load,floor,heightAt,ray }=await approach(id,x0,z0,nx,nz);
assert.equal(site.walkSlope,1);
assert.equal(JSON.stringify(site.coll).length<1500,true);
assert.equal(spec.pads.length,2);
assert.equal(spec.pads[1].needsDem,true);
assert.ok(spec.pads.every(p=>p.level==null));
assert.deepEqual(site.groundOffset,spec.meta.groundOffset);
assert.deepEqual(spec.pads[0].nodes[0],[122920,64490,0]);
for(const {nodes} of spec.pads) for(const [x,z] of nodes)
  assert.ok(x>122020 && x<122980 && z>64020 && z<64980 && !(x%10 || z%10),'single terrain tile');
assert.ok(Math.abs(world(0,0)[0]-122892.778)<.03);
assert.ok(Math.abs(world(0,0)[1]-64471.865)<.03);
// At close range the six pulls need two mounts and a gap for a hand.
for(const [u,v,y] of [[10.5,10.47,h],[-9.7,-10.13,top],[28.58,6.6,h]]){
  for(const side of [-1,1]){
    const x=u+side*.19;
    const across=(dy,dz)=>ray(x-side*.09,y+dy,v+dz,side,0,0);
    for(const dy of [1,1.48]) for(const dz of [.039,.126])
      assert.ok(Math.abs(across(dy,dz)-.073)<.007,'missing mount '+[u,side,dy,dz]);
    assert.ok(across(1.24,.08)>.20,'filled handle '+[u,side]);
    assert.ok(Math.abs(across(1.24,.16)-.069)<.007,'missing grip '+[u,side]);
    const front=ray(x,y+1.24,v+.5,0,0,-1);
    assert.ok(Math.abs(front-.31)<.006,'grip outside door collision '+[u,side]);
  }
}

const grid=(x,z)=>(z-z0)/10*nx+(x-x0)/10;
function profile(detail) {
  const result=Array.from({length:nx*nz},(_,i)=>{
    const bank=Math.max(0,Math.min(105,Math.round((122915-x0-10*(i%nx))*2.15)));
    return detail?1558+bank:2269;
  });
  const sample=process.argv[2+Number(detail)];
  const points=sample?JSON.parse(readFileSync(sample)).points:[];
  for(const [x,z,y] of points)
    if(x>=x0 && x<x0+nx*10 && z>=z0 && z<z0+nz*10) result[grid(x,z)]=Math.round(y*10);
  for(const {nodes,needsDem} of spec.pads) {
    if(needsDem&&!detail) continue;
    const datum=result[grid(...nodes[0])];
    for(const [x,z,rise] of nodes) result[grid(x,z)]=datum+rise;
  }
  return result;
}
for(const detail of [false,true]) {
  const stats=load(profile(detail),detail?155.8:226.9);
  for(const u of [-13.58,-9.7,-4.7]) {
    for(const run of [false,true]){
      walk([u,24.27],[u,-9.42,top],run);
      walk([u,-9.42],[u,24.27,h],run);
    }
    for(let j=0;j<28;j++) {
      const v=17.9-(j+.5)*.54-(j>=14?1.17:0);
      const y=h+(j+1)*.16;
      assert.ok(Math.abs(floor(...world(u,v))-e.y-y)<.01,'stair '+[u,v,y,floor(...world(u,v))-e.y]);
      for(const x of (u===-9.7?[u,-16.1,-2.35]:[u])) {
        const p=world(x,v);
        assert.ok(Math.abs(lm.platformAt(...p,heightAt(...p),2.55,true)-e.y-y)<.01,'citizen '+[x,v,y]);
        citizen(x,v);
      }
      for(const far of [true,false]) probe(u,v,far);
    }
  }
  for(const [u,v,front] of [[10.5,10.68,24],[-9.7,-9.92,3.5],[28.58,6.81,21],[-17.35,25.72,28.14]]) {
    const y=v<0?top:h;
    walk([u,front],[u,v+.52,y],true);
    for(const far of [false,true]) for(const zz of [v+.52,v+1.5]) probe(u,zz,far);
    citizen(u,v+.52);
    const p=world(u,v+.52);
    assert.ok(Math.abs(lm.platformAt(...p,heightAt(...p),2.55,true)-e.y-y)<.01,'citizen door '+[u,v]);
    const [x,z]=world(u,v+.08);
    assert.ok(coll.push({x,z},.35,e.y+y+.5),'loose door '+[u,v]);
  }
  // The southwestern narrow yard has no road or wall. Run across the
  // terrain face that meets the back of the southern wing, in both directions.
  const back=[-38.88,-18.48256];
  const a=world(...back);
  assert.ok(Math.abs(a[0]-122871)<.01 && Math.abs(a[1]-64509)<.01);
  if(detail) {
    const h=(x,z)=>heightAt(x,z);
    const east=h(122880,64510), north=h(122880,64500), west=h(122870,64510);
    const corner=h(122870,64500);
    for(const apex of [east,corner]) assert.ok(Math.hypot(apex-north,apex-west)/10<.205);
  }
  for(const run of [false,true]){
    walk([-32,-18.48256],[-48,-18.48256,null],run);
    walk([-48,-18.48256],[-32,-18.48256,null],run);
    walk([-38.88,-25],[-38.88,-11.1,null],run);
    walk([-38.88,-11.1],[-38.88,-25,null],run);
  }
  // Pass beneath the enclosed bridge, between the three real columns.
  for(const u of [-27.5,-25,-20.7]) {
    walk([u,17.82],[u,8.34,null],true);
    for(const far of [true,false]) for(const v of [8.4,9.6,11.39]) probe(u,v,far);
  }
  for(const [x,z] of [[122916.1,64404],[122954.6,64413.1],[122943.3,64385.1],
               [122907.2,64406.8],[122908.9,64386.6],[122907.6,64400.9]]) {
    assert.ok(!coll.push({x,z},.35,heightAt(x,z)+.5),'bus stop '+[x,z]);
  }
  for(const run of [false,true]){
    // From 단양시외버스터미널, use the free side of the north wing.
    walk([66.1,8.77],[31,14],run);
    walk([31,14],[24.82,21.14],run);
    walk([24.82,21.14],[10.5,21.14,h],run);
    walk([10.5,21.14],[10.5,11.09,h],run);
  }
  console.log(detail?'detail':'overview',stats);
  assert.ok(stats.gap<.03 && stats.clear>2.2);
}
await checkCameras({[id]:{
  distance:2.35, doors:[[10.5,10.68,0,1,h],[-9.7,-9.92,0,1,top],[28.58,6.81,0,1,h],[-17.35,25.72,0,1,h]],
  posts:[[-16.72,.92,1,0,top],[-2.56,.92,-1,0,top],[-16.72,-8.7,1,0,top],[-2.56,-8.7,-1,0,top]]
}});
