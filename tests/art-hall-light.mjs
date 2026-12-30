// Sample a point on each shipped GLB in local metres. A warm door, the falloff on
// the paving and cool reflections should survive the switch to the distant mesh.
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Triangle, Vector3 } from 'three';
import { PNG } from 'pngjs';
import { local } from '../scripts/lib/changwon/arthall-site.mjs';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);

function lamp(material) {
  const info=material.getEmissiveTextureInfo();
  const {width,height,data}=PNG.sync.read(Buffer.from(material.getEmissiveTexture().getImage()));
  assert.equal(info.getWrapS(),33071);
  assert.equal(info.getWrapT(),33071);
  assert.ok(material.getExtras().receiveShadow);
  assert.ok(width*height<=256*256);
  const clamp=(n,size)=>Math.min(size-1,Math.max(0,n));
  // Linear sampler on the floor maps, nearest on the individual finishes.
  return ([u,v])=>material.getEmissiveFactor().map((gain,k)=>{
    const at=(x,y)=>data[4*(clamp(y,height)*width+clamp(x,width))+k];
    if(info.getMagFilter()===9728)return gain*at(Math.floor(u*width),Math.floor(v*height));
    const x=u*width-.5, y=v*height-.5, i=Math.floor(x), j=Math.floor(y);
    const row=b=>at(i,b)*(i+1-x)+at(i+1,b)*(x-i);
    return gain*(row(j)*(j+1-y)+row(j+1)*(y-j));
  });
}

async function sample(id, probes) {
  const doc=await io.read('public/models/heroes/'+id+'.glb');
  const parts=doc.getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(parts.flatMap(n=>n.getMesh().listPrimitives()).length,1);
  const [node]=parts, [mesh]=node.getMesh().listPrimitives();
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  const p=mesh.getAttribute('POSITION'), uv=mesh.getAttribute('TEXCOORD_0');
  const read=lamp(mesh.getMaterial()), idx=mesh.getIndices().getArray();
  const verts=Array.from({length:p.getCount()},(_,i)=>{
    const q=new Vector3().fromArray(p.getElement(i,[])).applyMatrix4(matrix);
    if(id==='culture-changwon-seongsan') [q.x,q.z]=local(q.x,q.z);
    return q;
  });
  for(const count of [node.getExtras().standardCount,idx.length]) {
    const colors={}, tag=id+' '+count;
    for(const [name,point] of Object.entries(probes)) {
      const at=new Vector3(...point), face=new Triangle(), hit=new Vector3(), w=new Vector3();
      let best=Infinity;
      for(let i=0;i<count;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        face.set(verts[a],verts[b],verts[c]).closestPointToPoint(at,hit);
        const d=at.distanceTo(hit);
        if(!(d<best) || !face.getBarycoord(hit,w)) continue;
        const [s,t,u]=[a,b,c].map(j=>uv.getElement(j,[]));
        colors[name]=read(s.map((v,k)=>w.x*v+w.y*t[k]+w.z*u[k])).map(Math.round);
        best=d;
      }
      assert.ok(best<.015,tag+' missed '+name+' by '+best+' m');
    }
    const {doors,landing,upper,piers,step,dark,canopy,wood,glass}=colors;
    const warm=([r,g,b])=>r>g && g>b+5, cool=([r,g,b])=>r+8<g && g<b;
    const context=tag+' '+JSON.stringify(colors);
    assert.ok(warm(landing) && landing[0]>75,context);
    if(canopy) {
      assert.ok(cool(doors) && cool(glass) && doors[2]>80 && glass[2]>60,context);
      assert.ok(warm(canopy) && warm(wood) && wood[0]>85 && canopy[0]>wood[0],context);
    } else {
      assert.ok(warm(doors) && doors[0]>170 && upper[0]<doors[0]*.75,context);
      if(step) {
        assert.ok(doors[0]>landing[0]*1.5 && landing[0]>step[0] && step[0]>dark[0] && dark[0]>30,context);
      } else {
        assert.ok(cool(upper) && warm(piers) && piers[0]>50 && dark[0]<10,context);
      }
    }
    console.log(context);
  }
}

await sample('culture-changwon-seongsan',{
  doors:[3.5,2.1,47.35], landing:[3,.335,49.3], upper:[3.47,11,47.59],
  piers:[-22.6,15.2,43.38], dark:[3,.055,61],
});
await sample('culture-pohang-hall',{
  doors:[.64,1.6,37.84], landing:[.68,.49,39.5], step:[.7,.355,44.49],
  dark:[.69,.085,47.49], upper:[-6.72,8.4,43.22],
});
await sample('gwangyang-jeonnam-art-museum',{
  doors:[-19.35,3.85,11.68], landing:[-16.4,1.95,12.91], canopy:[-16.4,4.95,12.82],
  wood:[-3.91,3.87,3.82], glass:[-14.31,4.09,-2.68],
});
