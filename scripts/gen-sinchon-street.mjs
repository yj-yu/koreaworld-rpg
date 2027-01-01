// East side of Yeonsero. Source for the three horizontal rails, gutter
// and rectangular pavers:
// https://mediahub.seoul.go.kr/archives/2013301 (January 2025, second photo).
// Road width from c_-8_2. Colors, fixture positions and sizes are estimated.
// The original street generator is shared by many streets. Preserve the
// existing local furniture and append to its first quantized draw batch.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {heightAt} from './bake-props.mjs';
import {decodeChunk} from '../src/chunk-format.js';
import {watermarkGlbBuffer} from './lib/glb-watermark.mjs';

const file='public/models/heroes/sinchon-street.glb';
const baseline='d75a3df41872bc48954be18dc6927e9f9ccf479b';
const base=execFileSync('git',['show',baseline+':'+file]);
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.readBinary(base);
const root=doc.getRoot();
for(const ext of root.listExtensionsUsed()) {
  if(ext.extensionName==='EXT_meshopt_compression') ext.dispose();
}
const chunk=decodeChunk(readFileSync('public/chunks/c_-8_2.bin'));
const [X,Z]=[-3627,1096];
const ground=(x,z)=>heightAt(X+x,Z+z,resolve('public/chunks'))-28.83;
const road=chunk.roads[86];
assert.equal(road.w,12.9);
function curb(z) {
  for(let i=2;i<road.pts.length;i+=2) {
    const [x0,z0,x1,z1]=road.pts.slice(i-2,i+2);
    if(z0>=Z+z && z1<=Z+z) return x0-X+(x1-x0)*(Z+z-z0)/(z1-z0)+road.w/2;
  }
  throw Error('Outside Yeonsero road 86');
}

function batch(mesh){
  const node=root.listNodes().find(n=>n.getMesh()===mesh);
  const primitive=mesh.listPrimitives()[0], pos=primitive.getAttribute('POSITION');
  const translation=node.getTranslation(), scale=node.getScale();
  const xyz=[], normals=[], colors=[], indices=[];
  function quad(points,color) {
    const start=pos.getCount()+xyz.length/3;
    const [a,b,c]=points;
    const [x,y,z]=b.map((v,i)=>v-a[i]), [u,v,w]=c.map((n,i)=>n-a[i]);
    const n=[y*w-z*v,z*u-x*w,x*v-y*u], len=Math.hypot(...n);
    assert.ok(len>0);
    const rgb=[16,8,0].map(shift=>Math.round(255*((((color>>shift)&255)/255+.055)/1.055)**2.4));
    for(const p of points) {
      assert.ok(p[0]>curb(p[2])+.10,'Road intrusion');
      xyz.push(...p.map((val,i)=>Math.round((val-translation[i])*32767/scale[i])));
      normals.push(...n.map(f=>Math.round(127*f/len)));
      colors.push(...rgb,255);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish(){
    assert.ok(pos.getCount()+xyz.length/3<65536);
    for(const [name,values] of [['POSITION',xyz],['NORMAL',normals],['COLOR_0',colors],['',indices]]){
      const a=name?primitive.getAttribute(name):primitive.getIndices(), before=a.getArray();
      const joined=new before.constructor(before.length+values.length);
      joined.set(before);
      joined.set(values,before.length);
      a.setArray(joined);
    }
    console.log(mesh.getName(),xyz.length/3,'new vertices',indices.length/3,'new triangles');
  }
  return {quad,finish};
}
const stone=batch(root.listMeshes()[0]);

// The painted shopfronts that used to be laid over four buildings here are gone: the city walls have real shops now
// (scripts/patches/sinchon-frontage.mjs took them off the delivered file).

// Pavement and rail stay on the building side of the road edge. Avoid the
// side-street mouths and keep at least 2 m clear between rail and fascia.
for(const [begin,end] of [[-36,-12],[22,34],[43,49]]) {
  const p=(z,offset,h)=>[curb(z)+offset,ground(curb(z)+offset,z)+h,z];
  for(let z=begin;z<end;z++){
    for(let row=0;row<4;row++){
      const a=.24+.47*row,b=a+.455;
      const palette=[0xaaa69b,0xbab6ae,0xb0aca5,0xc0bdb5];
      stone.quad([p(z,a,.235),p(z+.98,a,.235),p(z+.98,b,.235),p(z,b,.235)],palette[(row+z+40)%4]);
    }
    stone.quad([p(z,.125,.24),p(z+1,.125,.24),p(z+1,.22,.24),p(z,.22,.24)],0x4b4a48);
    for(let j=0;j<4;j++){
      const t=z+.25*j;
      stone.quad([p(t,.13,.255),p(t+.04,.13,.255),p(t+.04,.22,.255),p(t,.22,.255)],0x86857e);
    }
  }
  for(let z=begin;z<=end;z+=2){
    const rail=(u,v,h,d,rise)=>{
      const a=p(u,.34-d,h),b=p(v,.34-d,h),c=p(v,.34+d,h),e=p(u,.34+d,h);
      const up=q=>[q[0],q[1]+rise,q[2]];
      const loop=[a,b,c,e];
      for(let i=0;i<4;i++){
        const q=loop[i],r=loop[(i+1)%4];
        stone.quad([q,r,up(r),up(q)],0x384043);
      }
      stone.quad(loop.map(up),0x727a7c);
    };
    rail(z,z+.08,.13,.04,1);
    if(z<end) for(const level of [.35,.69,1.08])rail(z+.08,z+2,level,.027,.052);
  }
}
stone.finish();
root.listMeshes()[0].setExtras({approxDims:true});
const raw=Buffer.from(await io.writeBinary(doc));
writeFileSync(file,watermarkGlbBuffer(raw,file.slice(7)).buffer);
