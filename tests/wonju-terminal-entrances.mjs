// Optional local arguments: game terrain windows from detailed and offline worlds.
// The default pass needs no external terrain and also exercises a ground-height swap.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sampleTri} from '../src/streamer.js';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {inspectGlb,checkGlbStats} from '../public/contribute/asset-checks.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';

const id='terminal-wonju', model='models/heroes/'+id+'.glb';
const bytes=readFileSync('public/'+model), info=inspectGlb(bytes);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(bytes,{blind}).passed);
assert.equal(info.drawCalls,1);
assert.ok(info.tris<=14992&&bytes.length<=822320);
assert.deepEqual(checkGlbStats(info,'landmark',id).errors,[]);
const doorX=[-12.4,-6.75,-4.5,-2.25,3.4], H=1.64;
const northX=[-26,-22.15,-18], zBay=i=>-75.5+69.4*i/18;
const doors=doorX.map(x=>[x,37.73,0,1,H]).concat(northX.map(x=>[x,-76.3,0,-1,1.62]));
const posts=[...[-9.65,.65].map(x=>[x,39.53,0,1,H]),
  ...[-28.95,-15.35].map(x=>[x,-78.74,0,-1,1.62])];
for(let i=0;i<=18;i+=2)posts.push([14.7,zBay(i),-1,0,1.04]);
await checkCameras({[id]:{doors,posts}});

const x0=83940,z0=24460,size=30;
const {e,lm,site,coll,load,ray,walk,world,floor,heightAt,probe,citizen}=await approach(id,x0,z0,size,size);
assert.equal(site.ry,-.137);
assert.equal(site.yOff,3.57);
for(const plane of site.plat){
  for(const [x,z] of plane.pts){
    const v=Math.sin(site.ry)*x+Math.cos(site.ry)*z;
    assert.ok(v> -84.31&&v<54.26,'keep steps clear of both carriageways');
    assert.ok(Math.hypot(x,z)<=site.r,'apron exceeds platform lookup radius');
  }
}
assert.ok(Math.hypot(e.x-84084.224,e.z-24602.941)<.02);

const fixtures=process.argv.slice(2);
function windowFor(f) {
  if(typeof f==='number')return Array(size*size).fill(f*10);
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
for(const f of fixtures.length?[...fixtures,fixtures[0]]:[138.5,140.75,138.5]){
  const values=windowFor(f),grid=Float32Array.from(values,v=>v/10);
  const y=sampleTri(grid,size,size,x0,z0,10,e.x,e.z,new Uint8Array(size*size));
  const stats=load(values,y);
  for(const run of [false,true]){
    function both(a,b){
      walk(a,b,run);
      walk(b,a,run);
    }
    for(const x of doorX)both([x,55,null],[x,38.17,H]);
    for(const x of northX)both([x,-85,null],[x,-76.74,1.62]);
    both([-46,-77.35,null],[-22.15,-77.35,1.62]);
    both([-.96,-77.35,null],[-22.15,-77.35,1.62]);
    // The original city and coach stops on the terminal side of Seowon-daero.
    both([-2.4,55,null],[40.2,54.5,null]);
    both([40.2,54.5,null],[40.2,42,1.81]);
    both([-2.4,55,null],[-4.5,38.18,H]);
    both([45.62,-11,null],[45.62,53,null]);
    for(const v of [43.33,43.79,44.27,44.7,44.86])both([20.65,v,null],[55.7,v,null]);
    both([11.6,-90,null],[11.6,-6.5,1.04]);
    for(const i of [6.5,8.5,12.5,16.5])both([44,zBay(i),null],[11.6,zBay(i),1.04]);
    for(let i=0;i<18;i++)both([11.6,zBay(i+.5),1.04],[10.3,zBay(i+.5),1.04]);
  }
  for(const [u,v] of [[45.64,-5.41],[45.62,-4.6],[31.1,44.77],[46.1,44.77],
      ...doorX.map(x=>[x,38.19]),...northX.map(x=>[x,-76.78]),
      [11.6,-66],[11.6,-9],[40.2,43.72]]){
    citizen(u,v);
    for(const low of [false,true]) probe(u,v,low);
  }
  for(const [u,a,b] of [[-4.5,38.2,54.2],[-22.15,-96,-76.9],[11.6,-89,-6],[40.2,41.9,51.8]]){
    for(let v=a;v<b;v+=.73){
      probe(u,v,false);
      citizen(u,v);
    }
  }
  for(const [u,v] of [[-4.5,37.57],[-22.15,-76.22],[9.72,-46]]){
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.35,e.y+2.11),'unsealed waiting hall '+[u,v]);
  }
  for(let i=1;i<18;i+=2){
    const [x,z]=world(13.35,zBay(i+.5));
    assert.ok(coll.push({x,z},.35,e.y+1.54),'missing bench in bay '+(18-i));
  }
  for(const i of [7,10,14]){
    const v=zBay(i+.5);
    // The old reversed parked coaches cut through the wall, benches and platform.
    const gap=ray(11.6,2.48-site.yOff,v,1,0,0);
    assert.ok(gap>=5.14&&gap<=5.49,'coach nose '+[i,gap]);
    const [x,z]=world(18,v);
    assert.ok(coll.push({x,z},.35,e.y+1.25));
    assert.ok(!coll.push({x:world(11.6,v)[0],z:world(11.6,v)[1]},.35,e.y+1.54));
  }
  for(const [u,v] of [[-2.4,55],[40.2,54.5]]){
    const [x,z]=world(u,v);
    assert.ok(!coll.push({x,z},.35,heightAt(x,z)+.5));
    assert.equal(floor(x,z),heightAt(x,z));
  }
  assert.ok(stats.gap<.032&&stats.clear>2.6,JSON.stringify(stats));
  console.log(id,y.toFixed(3),stats);
}
lm.dispose();
