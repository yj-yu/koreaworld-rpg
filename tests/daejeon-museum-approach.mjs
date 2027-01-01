// Test both deliveries of the plaza. Follow the real outdoor path and the
// curving route, through the exact seams between planar collision surfaces.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {readFileSync} from 'node:fs';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';

const id='daejeon-museum-of-art';
const read=filename=>JSON.parse(readFileSync(filename,'utf8'));
const src=read('scripts/regional-landmarks/bespoke/'+id+'.json');
const data=readFileSync('public/models/heroes/'+id+'.glb');
const glb=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
const nodes=glb.nodes.filter(n=>n.mesh!=null);
assert.equal(nodes.length,1);
const {mesh,extras}=nodes[0], primitives=glb.meshes[mesh].primitives;
assert.equal(primitives.length,1);
const count=glb.accessors[primitives[0].indices].count;
assert.ok(extras.everyDevice && extras.detailWithin>=220 && extras.detailWithin<=245 && extras.standardCount>0);
assert.ok(extras.standardCount<count && extras.standardCount<=3282*3);
assert.ok(count<=9282*3 && data.length<=658120);
const surface=glb.materials[primitives[0].material];
assert.ok(surface.emissiveTexture && surface.pbrMetallicRoughness.metallicRoughnessTexture);
assert.equal(read('public/data/world-static.json').landmarkDemY[id],49.94);

// Two small windows of processed game heights, in decimetres. The old
// fixed offset left the porch above one surface and under the other.
const detailed=[421,421,424,426,426,424,422,420,417,415,415,
  417,416,416,416,416,416,416,416,415,415,418,
  417,416,416,416,416,416,416,416,415,415,418,
  417,417,418,420,421,422,422,422,421,420,423,
  417,417,419,422,425,426,427,427,426,423,427,
  417,417,420,423,427,430,431,432,430,428,471,
  417,418,421,425,456,460,461,462,433,433,473];
const fallback=[511,511,512,512,512,513,513,513,513,512,512,
  511,512,512,512,512,513,513,513,513,513,512,
  511,512,512,512,513,513,513,514,513,513,512,
  511,512,512,512,513,513,513,514,513,513,512,
  512,512,512,513,513,513,513,514,513,513,512,
  512,512,512,513,513,513,514,514,513,513,513,
  512,512,512,513,513,513,514,514,514,513,513];
const {site,e,load,walk,probe,citizen,coll,world,lm,floor,heightAt,ray}=
  await approach(id,35930,133110,11,7);
for(const k of ['coll','groundOffset','plat','walkSlope','viewColl','viewWalls'])assert.deepEqual(site[k],src.meta[k]);
const doors=[5.68,10.13], stairs=[19,22.29];
function point(r,a) {return [5-r*Math.sin(a),81-r*Math.cos(a)];}
for(const sample of [detailed,fallback,detailed]) {
  const stats=load(sample,sample===detailed?41.6:51.3);
  const pass=(line,run)=>{
    for(let i=1;i<line.length;i++)walk(line[i-1],line[i],run);
    for(let i=line.length-1;i>0;i--)walk(line[i],line[i-1],run);
  };
  for(const u of [17.97,19,22.29,23]){
    const step=floor(...world(u,29.69))-floor(...world(u,29.71));
    assert.ok(step>.06 && step<.18,'bottom step '+[u,step]);
  }
  for(const run of [false,true])for(let i=0;i<2;i++){
    const x=doors[i],r=i?48.52:54.65,t=stairs[i];
    // Pick up one gate via each handrail lane, then use both return
    // flights. Follow the same route back to the park without crossing posts.
    const ramp=Array.from({length:17},(_,j)=>point(r,.8-j*.05));
    pass([[...point(r,.91),null],...ramp,[x,26,2.24],[x,19.27,2.24]],run);
    pass([[t,35,null],[t,21.85,2.24],[x,21.85,2.24],[x,19.27,2.24]],run);
  }
  for(const r of [46.52,49.6,53.15,56.53]) {
    let prev;
    for(let j=0;j<=135;j++){
      const [u,v]=point(r,.90-j/150);
      if(j%4===0)citizen(u,v);
      if(j%2===0)for(const low of [true,false])probe(u,v,low);
      const h=floor(...world(u,v));
      if(j)assert.ok(Math.abs(h-prev)<.036,'ramp step '+[u,v,h,prev]);
      prev=h;
    }
  }
  for(const x of [...doors,...stairs])for(let j=0;j<60;j++){
    const z=18.97+j*.223;
    if(j%3===0)citizen(x,z);
    if(j%2===0)for(const low of [false,true])probe(x,z,low);
  }
  for(const [x,z] of [[5.68,18.32],[10.13,18.32],[14.1,23.65],[20.67,25.9],[27,18.7],
      [-41,34.5],[-34.5,31.2],[-14,21],point(51.56,.44),point(45.25,.52),point(57.8,.33)]){
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,floor(u,v)+.5),'missing wall '+[x,z]);
  }
  for(const low of [false,true])for(const x of doors) {
    const d=ray(x,3.81,19.87,0,0,-1,low);
    assert.ok(d>1.43 && d<1.74,'closed glass '+[x,d]);
  }
  // At the foot of the east steps a shallow reversed boom used to
  // cross the top tread. Check the real camera, including the lobby
  // mullions above the stairs. Both draw ranges must stay clear.
  let nearest=Infinity;
  for(const x of stairs) for(const [z,pitch] of
      [[23.15,.25],[29.4,.08],[29.73,.08],[30.2,.08],[30.82,.08],[31.25,.08],[29.71,.12]]){
    const [u,v]=world(x,z), y=floor(u,v)+1.6;
    const head=new Vector3(u,y,v);
    const eye=head.clone().addScaledVector(new Vector3(0,Math.sin(pitch),-Math.cos(pitch)),7);
    createWalkCamera(coll)(eye,head,1/30);
    const dir=eye.sub(head), len=dir.length();
    dir.normalize();
    assert.ok(len>4 && len<=7.001);
    for(const low of [true,false]){
      const gap=ray(x,y-e.y,z,...dir.toArray(),low)-len;
      assert.ok(gap>.08,'camera through upper step '+[x,z,gap]);
      nearest=Math.min(nearest,gap);
    }
  }
  stats.camera=nearest;
  assert.ok(stats.gap<.025 && stats.clear>3.19 && stats.peak<=.181,JSON.stringify(stats));
  console.log(id,stats);
}
lm.dispose();
await checkCameras({[id]:{doors:doors.map(x=>[x,18.36,0,1,2.24]),
  posts:[[27.275,23.68,0,-1,2.24]],open:{roof:[.65,.8]}}});
