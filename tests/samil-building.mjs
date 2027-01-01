// Preserve the address, surveyed parcel and all four displays while
// exercising the approach from Cheonggyecheon in both detail ranges.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {PNG} from 'pngjs';
import {parseGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {decodeChunk,decodeHLOD} from '../src/chunk-format.js';
import {signMount} from '../src/signs.js';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const id='samil-building';
const site={
  tile:'1_-1',index:32,address:[806,-244],surveyHeight:110.8,
  center:[805.6875,-243.7125],landing:[-2.34,-5.3,110.8],
  floors:31,inward:[0,-1],detail:true,
};
const read=f=>readFileSync('public/'+f);
const raw=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const {pts}=decodeChunk(raw('c_1_-1')).buildings[site.index];
const mean=axis=>pts.reduce((sum,v,i)=>sum+(i%2===axis?v:0),0)*2/pts.length;
const x=mean(0),z=mean(1);
assert.ok(Math.hypot(x-805.6625,z+243.15)<.001);
// The legacy box is 56 cm north of the vertex mean. There must be
// exactly one box here, with the original centre and lobby height.
const boxes=decodeHLOD(raw('hlod')).filter(b=>Math.hypot(b.cx-x,b.cz-z)<.6);
assert.equal(boxes.length,1);
const [box]=boxes;
assert.ok(Math.hypot(box.cx-site.center[0],box.cz-site.center[1])<.001);
assert.equal(box.kind,3);
assert.equal(box.h,6.5);
const {meta}=JSON.parse(read('data/landmarks-meta.json'));
const entries=meta.filter(e=>e.id===id || e.name==='31빌딩' || e.name==='삼일빌딩');
assert.deepEqual(entries.map(e=>[e.id,e.name]),[[id,'31빌딩']]);
const names=JSON.parse(read('i18n/en.json'));
assert.deepEqual(Object.keys(names).filter(k=>names[k]==='Samil Building'),['31빌딩']);
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

// Sample the GLB as shipped. The bronze office glass, cool street lobby
// and warm upper-storey lights have independent colour ranges.
{
  const {json,bin}=parseGlbBuffer(read('models/heroes/'+id+'.glb'));
  const view=json.bufferViews[json.images[0].bufferView];
  const {data,width,height}=PNG.sync.read(bin.subarray(view.byteOffset,view.byteOffset+view.byteLength));
  assert.deepEqual([width,height],[1024,512]);
  function sample(x0,y0,w,h){
    let red=0,green=0,blue=0,lit=0;
    for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
      const i=(y*width+x)*4;
      red+=data[i];green+=data[i+1];blue+=data[i+2];
      if(data[i]+data[i+1]+data[i+2]>280)lit++;
    }
    return {red,green,blue,on:lit/(w*h)};
  }
  const day=sample(2,13,420,319),night=sample(514,13,420,319);
  const lobby=sample(2,414,372,96);
  assert.ok(day.red>day.green && day.green>day.blue);
  assert.ok(lobby.blue>lobby.red);
  assert.ok(night.on>.08 && night.on<.36 && night.red>night.blue);
}

const shops=[
  ['탭샵바청계천삼일빌딩',7,2.7,2.4,1,0],
  ['7그램',7,6.6,1.15,1,0],
  ['천년동안도',5,13.558,1.55,1,5],
  ['삼일빌딩',1,1.55,1.05,7,5],
];
const down=new Vector3(0,-1,0);
await checkFittedTowers(new Map([[id,site]]),'0_-1',ctx=>{
  const {point,coll,ray,roof,close}=ctx;
  checkRoofStairs(ctx,[-.45,.36],[0,1],103.3);
  // The cooling banks share a clear path beneath the stairs.
  for(let i=-48;i<=56;i++){
    const x=i/4,p=point(x,6.19,103.3);
    close(coll.roofAt(p.x,p.z,p.y),p.y);
    assert.ok(!coll.push(p,.35,p.y+.5),'service path '+x);
    if(x>-1.9 && x<1){
      const eye=point(x,6.19,104.9);
      close(ray(eye,new Vector3(0,1,0)).y,p.y+2.7,.01);
      assert.ok(coll.push(eye,.1,p.y+2.71),'soffit '+x);
    }
  }
  const [,,,,X,Z]=site.pin;
  assert.deepEqual([X,Z],[807.329,-223.45]);
  close(point(0,0).y,34.86,.008);
  const walk=heightAt(X,Z);
  close(walk,33.618,.008);
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,shops.length);
    for(const [name,edge,s,half,floor,category] of shops){
      const slot=slots.find(r=>r[8]===name);
      assert.ok(slot,name);
      const [f,t,w,,bottom,,fl,cat]=slot;
      assert.deepEqual([fl,cat],[floor,category]);
      assert.deepEqual(f[11].porch,[X,Z,3.2]);
      close(f[0],pts[edge*2]);
      close(f[1],pts[edge*2+1]);
      close(t,s);
      close(w,half);
      close(signMount(slot),.08);
      const x=f[0]+f[8]*t+f[6]*.86,z=f[1]+f[9]*t+f[7]*.86;
      const y=heightAt(x,z);
      assert.ok(bottom-y>2.3 && bottom-y<4,name);
      assert.ok(!coll.push({x,z},.34,y+.6),name);
    }
  }

  const dir=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(a,d,h)=>new Vector3(X,walk+h,Z).addScaledVector(side,a).addScaledVector(dir,d);
  const depth=a=>{
    const p=at(a,0,1.24);
    return ray(p,dir).distanceTo(p);
  };
  // On this cross slope, sampling only the middle misses the eastern
  // leaf. Keep each pair of handles beside the meeting stiles.
  for(let i=-3;i<3;i++){
    const a=(i+.5)*1.08;
    for(let d=-4;d<=.5;d+=.25){
      const p=at(a,d,0);
      assert.ok(!coll.push(p,.34,heightAt(p.x,p.z)+.55),'door '+i);
    }
    for(const dx of [-.39,0,.39]){
      const p=at(a+dx,.9,.55);
      close(ray(p,down).y,heightAt(p.x,p.z)+.071,.012);
    }
    close(depth(a),.94,.012);
    close(depth(a+(i%2?.347:-.347)),.79,.012);
  }

  // Check physical flange projection and the recessed spandrels at
  // floors 3, 17 and 31. The glazing must lie behind both.
  const front=(a,h)=>{
    const p=point(a,21,h);
    return 21-19.34-ray(p,dir).distanceTo(p);
  };
  for(const n of [0,14,28]){
    const y=7.1+n*3.3;
    for(const bay of [1,22,42]){
      const a=-18.11+bay*.9;
      close(front(a,y+2),.226,.012);
      close(front(a+.45,y+2),0,.012);
      close(front(a+.45,y+.98),.036,.012);
    }
  }
  // Follow the lower service walk past the cooling units. The common
  // landing probes cover the upper lift enclosure separately.
  for(const x of [-12.3,2.25,14.7])roof(x,6.19,103.3);
  for(const x of [-12.3,14.7])roof(x,3.73,105.06);
  roof(1.7,19.22,103.92);
});
