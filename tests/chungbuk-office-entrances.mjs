// Optional local arguments: game terrain windows from detailed and offline worlds.
// The default pass needs no external terrain and also exercises a ground-height swap.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {sampleTri} from '../src/streamer.js';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {inspectGlb,checkGlbStats} from '../public/contribute/asset-checks.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';

const id='civic-chungbuk-office', model='models/heroes/'+id+'.glb';
const bytes=readFileSync('public/'+model), info=inspectGlb(bytes);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(bytes,{blind}).passed);
assert.equal(info.drawCalls,1);
assert.ok(info.tris<=8360&&bytes.length<=615464);
assert.deepEqual(checkGlbStats(info,'landmark',id).errors,[]);
const modelHeader=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const lod=modelHeader.nodes.find(n=>n.extras?.standardCount)?.extras;
assert.ok(lod?.everyDevice&&lod.standardCount/3<=2800);
const front=[-3.83,-1.6,.63], back=[-3,-1.6,-.2];
// The two middle panels mark the doorway. Outer panes frame the reading shelves.
const doors=[-2.84,-2.35,-1.6,-.85,-.36].map(x=>[x,11.75,0,1,.08]).concat(back.map(x=>[x,-6.83,0,-1,1.34]));
const posts=[...[-5.62,2.42].map(x=>[x,16.83,0,1,-.31]),
  ...[40.62,47.52].map(x=>[x,10.39,0,1,2.67])];
await checkCameras({[id]:{doors,posts}});

const x0=45230,z0=103220,size=17;
const {e,lm,site,coll,load,ray,walk,world,floor,heightAt,probe,citizen}=await approach(id,x0,z0,size,size);
assert.equal(site.ry,.0745);
assert.equal(site.yOff,0);
assert.ok(Math.hypot(e.x-45308.307,e.z-103296.225)<.02);
const [dx,dz,off]=site.groundOffset;
assert.equal(off,0);
assert.ok(Math.hypot(e.x+dx-world(-1.6,9)[0],e.z+dz-world(-1.6,9)[1])<.001);
for(const face of site.plat)for(const [x,z] of face.pts){
  assert.ok(Math.hypot(x,z)<=site.r);
  assert.ok(face.slope);
}

const fixtures=process.argv.slice(2);
function windowFor(f) {
  if(typeof f==='number'){
    // Exercise the five risers, rising east end and flat fallback without
    // committing a terrain extract or making a network request.
    const c=Math.cos(e.ry),s=Math.sin(e.ry);
    return Array.from({length:size*size},(_,i)=>{
      const x=x0+(i%size)*10-e.x,z=z0+Math.floor(i/size)*10-e.z;
      const u=c*x-s*z,v=s*x+c*z;
      return 10*(f===52?f:f-.06*v+(f < 100 ? .055*Math.max(u,0) : 0));
    });
  }
  const {id:name,x,z,points}=JSON.parse(readFileSync(f));
  assert.equal(name,id);
  assert.ok(Math.hypot(e.x-x,e.z-z)<.01);
  const values=Array(size*size);
  for(const [x,z,h,t] of points){
    const u=(x-x0)/10,v=(z-z0)/10;
    if(u<0||v<0||u>=size||v>=size)continue;
    assert.notEqual(t,3);
    values[v*size+u]=h*10;
  }
  assert.equal(values.includes(undefined),false);
  return values;
}
for(const f of fixtures.length?[...fixtures,fixtures[0]]:[53,105.1,52,53]){
  const values=windowFor(f),grid=Float32Array.from(values,v=>v/10);
  const y=sampleTri(grid,size,size,x0,z0,10,e.x+dx,e.z+dz,new Uint8Array(size*size));
  const stats=load(values,y);
  for(const run of [false,true]){
    function both(a,b){
      walk(a,b,run);
      walk(b,a,run);
    }
    // Between the two shrubs, across the restored paving and along the fall line.
    for(const x of front)both([x,27,null],[x,12.23,.08]);
    for(const x of back)both([x,-22,null],[x,-7.29,1.34]);
    for(const v of [17.88,18.43,19.12,22])both([-23,v,null],[25,v,null]);
    for(const v of [-7.66,-8.7,-10.3,-14])both([-17,v,null],[15,v,null]);
    // Real passage in the east elevation. The right third of the terrain
    // rises about three metres above the garden in one of the samples.
    for(const x of [42.1,44.07,46.05])both([x,-16,null],[x,23,null]);
    both([-44,-10,null],[-44,26,null]);
    for(const x of [-7.16,3.96])both([x,12.19,null],[x,21.53,null]);
    both([-44,24,null],[44.07,24,null]);
    for(const [a,b] of [[-40,-14],[9.53,38]]){
      both([a,11.01,null],[b,11.01,null]);
      both([a,14.02,null],[b,14.02,null]);
    }
  }
  for(const [u,lo,hi] of [...front.map(x=>[x,12.25,22]),...back.map(x=>[x,-16,-7.29]),
      [42.21,-1,12],[44.07,-1,12],[45.91,-1,12]]){
    for(let v=lo;v<hi;v+=.31){
      citizen(u,v);
      probe(u,v,false);
      probe(u,v,true);
    }
  }
  for(const [u,v] of [[-1.6,11.78],[-1.6,-6.87],[-5.62,16.8],[2.42,16.8],
      [40.41,6.51],[47.43,6.51],[-9.92,14.76],[6.72,14.76]]){
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.35,floor(x,z)+.5),'unsealed wall '+[u,v]);
  }
  // In front of a fixed sidelight the jamb intentionally brings the
  // camera closer. Keep the player and eye clear of both the jamb and GLB.
  const c=Math.cos(e.ry),s=Math.sin(e.ry);
  for(const [u,v,a,pitch] of [[-3.83,13.25,0,0],[.63,13.25,0,0],[-.8,16.3,5,.59],
      [42.27,8.73,4,.59],[42.27,4.33,11,.09],[45.82,8.73,7,.32]]){
    const [x,z]=world(u,v),rot=a*Math.PI/6+e.ry,reach=7*Math.cos(pitch);
    const head=new Vector3(x,floor(x,z)+1.6,z);
    const eye=new Vector3(x+reach*Math.sin(rot),head.y+7*Math.sin(pitch),z+reach*Math.cos(rot));
    createWalkCamera(coll)(eye,head,1/30);
    const d=eye.sub(head),l=d.length();
    d.normalize();
    if(a===0)assert.ok(l>5&&l<7);
    for(const low of [false,true]){
      const gap=ray(u,head.y-e.y,v,d.x*c-d.z*s,d.y,d.z*c+d.x*s,low)-l;
      assert.ok(gap>.08,'camera against stone '+[u,v,a,pitch,gap]);
    }
  }
  for(const low of [false,true]){
    const y0=floor(...world(44.07,6.2))-e.y;
    const lintel=y0+.5+ray(44.07,y0+.5,6.2,0,1,0,low);
    assert.ok(Math.abs(lintel-6.84)<.018);
    const [x,z]=world(44.07,6.2);
    assert.ok(!coll.push({x,z},.35,floor(x,z)+1.74));
    assert.ok(coll.push({x,z},.35,e.y+7.1));
  }
  assert.ok(stats.gap<.032&&stats.clear>3.43,JSON.stringify(stats));
  console.log(id,y.toFixed(3),stats);
}
lm.dispose();
