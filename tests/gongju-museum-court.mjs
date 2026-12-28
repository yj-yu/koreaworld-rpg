// Test both deliveries of the plaza. Follow the real outdoor path and the
// uphill route, through the exact seams between planar collision surfaces.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';

const id='gongju-national-museum';
const read=filename=>JSON.parse(readFileSync(filename,'utf8'));
const src=read('scripts/regional-landmarks/bespoke/'+id+'.json');
const data=readFileSync('public/models/heroes/'+id+'.glb');
const glb=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
const nodes=glb.nodes.filter(n=>n.mesh!=null);
assert.equal(nodes.length,1);
const {mesh,extras}=nodes[0], primitives=glb.meshes[mesh].primitives;
assert.equal(primitives.length,1);
const count=glb.accessors[primitives[0].indices].count;
assert.ok(extras.everyDevice && extras.detailWithin===240 && extras.standardCount>0);
assert.ok(extras.standardCount<count && extras.standardCount<=2458*3);
assert.ok(count<=10364*3 && data.length<=683700);
const surface=glb.materials[primitives[0].material];
assert.ok(surface.emissiveTexture && surface.pbrMetallicRoughness.metallicRoughnessTexture);
assert.equal(read('public/data/world-static.json').landmarkDemY[id],33.45);
const album=read('public/data/korea-atlas.json').cfg.pads.filter(([x,z])=>x===11&&z===122);
const key=([x,z])=>((z-122000)/10+2)*105+(x-11000)/10+2;
const pads=src.pads.map(({nodes,needsDem})=>{
  const i=key(nodes[0]);
  const rows=album.filter(row=>row[2]===i&&row[3].length);
  assert.deepEqual(rows,[[11,122,i,nodes.map(p=>[key(p)-i,p[2]]),+!!needsDem,[],[],null]]);
  return rows[0];
});

// Small regression windows of the processed game grid in decimetres,
// before the grade corrections. No source imagery or raster tile required.
const detailed=[
  276,276,276,276,278,288,294,299,300,303,
  271,271,271,271,274,288,295,299,300,304,
  270,270,270,271,277,293,298,300,300,306,
  271,273,277,281,288,301,303,303,303,309,
  274,281,291,300,306,309,310,310,310,314,
  286,297,306,315,320,317,317,317,317,317,
  300,313,321,327,331,324,323,323,323,323,
  314,326,334,338,338,331,330,330,330,330,
  331,339,344,346,345,337,336,336,336,336
];
const fallback=[
  572,571,571,571,571,571,570,570,570,570,
  572,572,571,571,571,571,570,570,570,570,
  572,572,572,571,571,571,571,570,570,570,
  572,572,572,571,571,571,571,571,570,570,
  572,572,572,572,571,571,571,571,571,570,
  573,572,572,572,572,571,571,571,571,571,
  573,572,572,572,572,572,571,571,571,571,
  573,573,572,572,572,572,572,571,571,571,
  573,573,573,572,572,572,572,572,571,573
];
const x0=11760,z0=122080,nx=10,nz=9;
function corrected(sample) {
  const values=sample.slice();
  const cell=q=>{
    const x=11000+10*(q%105-2),z=122000+10*(Math.floor(q/105)-2);
    assert.ok(x>=x0 && x<x0+nx*10 && z>=z0 && z<z0+nz*10);
    return (x-x0)/10+nx*(z-z0)/10;
  };
  for(const [,,key,offsets,required] of pads){
    if(required&&sample===fallback)continue;
    const datum=values[cell(key)];
    for(const [i,h] of offsets)values[cell(key+i)]=datum+h;
  }
  return values;
}

const {site,e,load,walk,probe,citizen,coll,world,lm,floor,heightAt,ray}=await approach(id,x0,z0,nx,nz);
for(const k of ['coll','groundOffset','plat','walkSlope','viewColl'])assert.deepEqual(site[k],src.meta[k]);
const doors=[2.34,6.78];
for(const sample of [detailed,fallback,detailed]) {
  const stats=load(corrected(sample),sample===detailed?33.35:59.45);
  for(const run of [false,true]){
    for(const d of doors){
      walk([d,54],[d,14.83,0],run);
      walk([d,14.83],[d,54,null],run);
    }
    // Start at 52 to hit the ramp-to-landing seam at z=19.8 exactly.
    walk([9.97,52],[9.97,17,0],run);
    walk([9.97,17],[2.34,17,0],run);
    walk([9.97,17],[9.97,52,null],run);
    walk([9.9,58],[9.9,68],run);
    walk([17,68],[17,58],run);
  }
  for(const u of [...doors,9.97]) {
    let prev;
    for(let j=0;j<=120;j++){
      const v=14.75+j*.33;
      if(j%4===0)citizen(u,v);
      if(j%2===0)for(const low of [true,false])probe(u,v,low);
      const h=floor(...world(u,v));
      if(u>9 && j>0)assert.ok(Math.abs(h-prev)<.033,'unexpected ramp grade '+[v,h,prev]);
      prev=h;
    }
  }
  for(const [x,z] of [[2.34,14.28],[6.78,14.28],[8.13,23],[11.84,38],[-8.45,30],[13.5,63.5],[-22.5,28]]){
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,floor(u,v)+.5),'missing wall '+[x,z]);
  }
  // Art and feet agree beside the guardian and at the two door leaves.
  for(const low of [false,true]){
    for(const x of doors){
      const d=ray(x,1.55,15.7,0,0,-1,low);
      assert.ok(d>1.29 && d<1.55,'closed glass '+[x,d]);
    }
    for(let j=0;j<20;j++){
      const x=13.5+3.3*Math.cos(j*Math.PI/10),z=63.5+3.3*Math.sin(j*Math.PI/10);
      probe(x,z,low);
      citizen(x,z);
      const p=world(x,z);
      assert.ok(floor(...p)-heightAt(...p)<.16);
    }
  }
  assert.ok(stats.gap<.022 && stats.clear>3.4 && stats.peak<=.181,JSON.stringify(stats));
  console.log(id,stats);
}
lm.dispose();
await checkCameras({[id]:{doors:doors.map(x=>[x,14.28,0,1,0]),open:{roof:[.8]}}});
