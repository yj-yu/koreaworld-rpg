// Exercise both shipped terrain and an optional local map pack. --all
// probes every 25 cm. --detail requires the verified optional source GLB.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gyeongjuAsset,gyeongjuBase} from '../tools/pc/world/gyeongju-base.mjs';
import {fitsLandmark,landmarkFitInputs} from '../tools/pc/world/landmark-fit-inputs.mjs';
import {openGround} from '../tools/pc/world/ground.mjs';
import {locations} from '../tools/pc/world/landmarks.mjs';
import {openMap} from '../tools/pc/world/terrain.mjs';
import {surfaceAt} from '../tools/pc/surface.mjs';
import {readModel} from '../tools/pc/gltf.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {surfaceCoordinates} from '../tools/pc/ue-textures.mjs';

const all=process.argv.includes('--all');
const entry=locations.find(v=>v.row.asset===gyeongjuAsset);
assert(entry);
const {row,site}=entry,original=JSON.stringify(entry);
assert.equal(fitsLandmark(site),false,'Do not apply the generic fit to the tower');
const inputs=new Set(landmarkFitInputs(fileURLToPath(new URL('../',import.meta.url))));
for(const layer of ['lc','r','sg'])for(const z of [11,12])
  assert(inputs.has('public/korea/'+layer+'_12_'+z+'.bin'),'Missing tower terrain dependency');
const source={base:readFileSync(new URL('../public/'+site.glb,import.meta.url))};
const path=new URL('../out/pc/detail/'+site.glb,import.meta.url);
if(existsSync(path))source.detail=readFileSync(path);
if(process.argv.includes('--detail'))assert(source.detail,'Install the optional Gyeongju art first');

const blocked=()=>assert.fail('An unrecognised owner or source opened the map');
const skipped=async(s,b)=>assert.equal((await gyeongjuBase(s,b,blocked)).size,0);
await skipped([],source);
await skipped([entry,entry],source);
await skipped(locations,{});
await skipped(locations,{detail:source.detail});
await skipped(locations,{base:Buffer.from('unverified')});
await skipped(locations,{...source,detail:Buffer.from('unsupported detail')});
await skipped(locations,{...source,ultra:source.base});
for(const change of [{x:row.x+1},{ry:.1},{asset:'other'},{id:'elsewhere'}])
  await skipped([{row:{...row,...change},site}],source);
await skipped([{row,site:{...site,plat:[{}]}}],source);

let tile;
const map=await openMap();
try{tile=await map.mesh(...row.tile);}finally{map.restore();}
let closed=0;
const using=grid=>async()=>({
  async mesh(...coords){assert.deepEqual(coords,row.tile);return grid;},
  restore(){closed++;}
});
const fits=await gyeongjuBase(locations,source,using(tile));
assert.deepEqual([...fits.keys()],Object.keys(source));
const base=await gyeongjuBase(locations,{base:source.base},using(tile));
assert.equal(base.size,1);
assert.equal(base.get('base').hash,fits.get('base').hash);
assert.equal((await gyeongjuBase(locations,source,using(null))).size,0);
const moved={...tile,pos:tile.pos.slice()};
for(let i=0;i<moved.pos.length;i+=3)
  if(Math.hypot(moved.pos[i]-row.x,moved.pos[i+2]-row.z)<12)moved.pos[i+1]+=.03;
const changed=await gyeongjuBase(locations,source,using(moved));
const unique=new Set(Object.values(source).map(b=>createHash('sha256').update(b).digest('hex')));
assert.equal(new Set([...fits.values()].map(f=>f.hash)).size,unique.size);
for(const [tier,fit]of fits)assert.notEqual(changed.get(tier).hash,fit.hash);
assert.equal(closed,4);

const anchor=surfaceAt(tile)(row.x,row.z)+row.yOff;
const digest=b=>createHash('sha256').update(b).digest('hex');
// Rays from above see the highest strip, even where the underlying
// stone comes first in the index buffer. Keep all overlapping faces.
function visible(pos,idx) {
  const entries=[];
  for(let i=0;i<idx.length;i+=3) {
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2],x=pos[a],z=pos[a+2];
    const X=pos[b]-x,Z=pos[b+2]-z,U=pos[c]-x,V=pos[c+2]-z,D=X*V-Z*U;
    if(Math.abs(D)<1e-12)continue;
    entries.push((u,v)=>{
      const s=((u-x)*V-(v-z)*U)/D,t=((v-z)*X-(u-x)*Z)/D;
      return s>=-1e-7&&t>=-1e-7&&s+t<=1.0000001?
        pos[a+1]*(1-s-t)+pos[b+1]*s+pos[c+1]*t:-Infinity;
    });
  }
  return (x,z)=>{
    let y=-Infinity;
    for(const level of entries)y=Math.max(y,level(x,z));
    return y;
  };
}
function capture(doc,expected) {
  let triangles=0,count=0,size=0,fixtures=[],body=0;
  const upper=[],parts=[],lights=[],paint=new Set(),floor=[];
  const pos=[],idx=[];
  for(const n of doc.getRoot().listNodes())for(const p of n.getMesh()?.listPrimitives()??[]) {
    const mesh=encodeMesh(n,p,true,surfaceCoordinates(p)),nv=mesh.readUInt32LE(4),ni=mesh.readUInt32LE(8);
    const f=new Float32Array(mesh.buffer,mesh.byteOffset+16,nv*14);
    const indices=new Uint32Array(mesh.buffer,mesh.byteOffset+16+nv*56,ni);
    assert(f.every(Number.isFinite));
    triangles+=ni/3;size+=mesh.length;count+=nv;
    parts.push([n.getName(),p.getMaterial()]);
    const v=i=>[f[14*i+1]/100,-f[14*i]/100,f[14*i+2]/100];
    const colour=i=>[10,11,12].map(k=>Math.round(f[i*14+k]*255)).join(',');
    for(let i=0;i<nv;i++) {
      const [x,z,y]=v(i);
      if(n.getName().endsWith('_panel'))paint.add(colour(i));
      if(y<=1.4 && Math.abs(Math.abs(x)-10.6)<.16 && Math.abs(z-Math.round(z/14)*14)<.16 && Math.abs(z)<15) {
        const target=n.getName().endsWith('_glow')?lights:fixtures;
        target.push([x,z,y,colour(i)]);
      }
      if(y<3.4&&Math.abs(Math.abs(z)-19.5)<.1 &&
         Math.min(Math.abs(Math.abs(x)-12.7),Math.abs(Math.abs(x)-16.5))<.25)
        floor.push([x,z,y]);
    }
    for(let i=0;i<ni;i+=3) {
      const face=[indices[i],indices[i+1],indices[i+2]],points=face.map(v);
      if(points.every(q=>q[2]>1.2)) {
        const packed=Buffer.concat(face.map(j=>mesh.subarray(16+56*j,16+56*(j+1))));
        if(expected && !packed.equals(expected[body]??Buffer.alloc(0))) {
          // On the high corner, new paving also crosses this height.
          // It must be on the original DEM, no source face may disappear.
          for(const [x,z,y]of points) {
            const offset=y+anchor-ground.heightAt(row.x+x,row.z+z);
            assert(offset>.007 && offset<.021);
          }
        }else {
          upper.push(packed);
          body++;
        }
      }
      if(!n.getName().endsWith('_panel') || !face.every(j=>f[14*j+5]>.9))continue;
      const tint=colour(face[0]);
      if(!['118,111,96','121,114,99','103,96,82','72,67,57'].includes(tint))continue;
      if(points.some(q=>q[2]>3.35))continue;
      for(const [x,z,y]of points) {idx.push(pos.length/3);pos.push(x,y,z);}
    }
  }
  assert(body>5000&&idx.length>0);
  return {upper,parts,paint,triangles,count,size,fixtures,lights,floor,
    sample:visible(pos,idx)};
}

const ground=await openGround();
try {
  await ground.load(row.x,row.z);
  const soil=(x,z)=>ground.heightAt(row.x+x,row.z+z);
  const walk=(x,z)=>ground.surfaceAt(row.x+x,row.z+z);
  const contact=(x,z)=>!!ground.collider.push({x:row.x+x,z:row.z+z},.35,walk(x,z)+.5);
  const samples=[];
  const step=all?.25:1;
  for(let x=-10;x<=10;x+=step)for(let z=-17;z<=17;z+=step) {
    assert(!contact(x,z));
    samples.push([x,z]);
  }
  for(const side of [-1,1]) {
    for(let z=-8.75;z<=8.75;z+=step)for(let tread=0;tread<7;tread++) {
      const x=side*(23.4+.38*(tread+.5));
      assert(!contact(x,z));
      samples.push([x,z]);
    }
    for(const z of [-22,-20,18,22])for(let x=-10;x<=10;x+=step)samples.push([x,z]);
    for(const x of [-20,-15,-10,-5,0,5,10,15,20])samples.push([x,side*21]);
    for(const x of [11.6,15,17.8])for(let z=-17.5;z<=17.5;z+=step)assert(contact(side*x,z));
  }
  const inspect=view=>{
    let buried=0,maximum=0,sole=0;
    for(const [x,z] of samples) {
      const y=view.sample(x,z);
      assert(Number.isFinite(y),'Missing podium at '+x+','+z);
      const actual=walk(x,z),gap=y+anchor-actual;
      if(gap>.10)buried++;
      if(gap>.45)sole++;
      maximum=Math.max(maximum,gap);
      if(view.fitted)assert(y+anchor-soil(x,z)>.007);
      // Existing road surfacing always wins over the fitted paving.
      if(walk(x,z)>soil(x,z)+.04 && view.fitted)assert(gap<0);
    }
    return {buried,maximum,sole};
  };
  for(const [tier,fit]of fits) {
    const hash=digest(source[tier]),doc=await readModel(source[tier],gyeongjuAsset);
    const before=capture(doc);
    const start=performance.now();
    fit.apply(doc);
    const editMS=performance.now()-start;
    const after=capture(doc,before.upper);
    after.fitted=true;
    assert.equal(digest(source[tier]),hash);
    assert.equal(before.upper.length,after.upper.length,'Upper silhouette, winding or paint changed');
    assert.deepEqual(after.parts,before.parts);
    assert.deepEqual(after.paint,before.paint);
    assert.equal(after.fixtures.length,before.fixtures.length);
    assert.equal(after.lights.length,before.lights.length);
    const off=(x,z)=>soil(Math.sign(x)*10.6,Math.round(z/14)*14)+.008-anchor-77/256;
    for(const name of ['fixtures','lights'])for(const [i,[x,z,y,c]]of before[name].entries()) {
      const [X,Z,Y,C]=after[name][i];
      assert.deepEqual([X,Z,C],[x,z,c]);
      assert(Math.abs(Y-y-off(x,z))<.0001,'Broken bollard or light');
    }
    assert.equal(after.floor.length,before.floor.length);
    const bases=new Set();
    for(const [i,[x,z,y]]of before.floor.entries()) {
      const [X,Z,Y]=after.floor[i];
      assert.equal(x,X);assert.equal(z,Z);
      if(Math.abs(y-77/256)<.0001) {
        assert(Y+anchor<=soil(x,z)+.001);
        bases.add(Math.sign(x)+','+(Math.abs(x)<15?'in':'out')+','+Math.sign(z));
      }else assert.equal(Y,y);
    }
    assert.equal(bases.size,8);
    const old=inspect(before),fitted=inspect(after);
    assert(old.sole>samples.length/2);
    assert.equal(fitted.buried,0);
    assert(fitted.maximum>.019 && fitted.maximum<=.021);
    assert(after.triangles<=before.triangles && after.size<=before.size);
    assert.throws(()=>fit.apply(doc),/Wrong Gyeongju/);
    console.log(tier,{samples:samples.length,editMS:+editMS.toFixed(2),
      oldAboveAnkle:old.buried,newAboveAnkle:fitted.buried,peakMM:+(1000*fitted.maximum).toFixed(2),
      triangles:after.triangles-before.triangles,vertices:after.count-before.count,bytes:after.size-before.size});
  }
}finally{ground.close();}
assert.equal(JSON.stringify(entry),original);
if(!source.detail)console.log('Optional Gyeongju GLB absent, verified base fallback.');
