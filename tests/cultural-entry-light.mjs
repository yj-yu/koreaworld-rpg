// Compare the light on the visible face, including any door frames.
// Compare linear light from the glTF map at two levels of detail. This
// excludes sunlight, renderer exposure, and separate light fixtures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3, Ray, Triangle } from 'three';
import { PNG } from 'pngjs';
import { U } from '../scripts/lib/ulsan/ueco-walk.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const registry = JSON.parse(readFileSync('data/asset-watermark-registry.json'));
function sampler(p) {
  const mat=p.getMaterial(), tex=mat.getEmissiveTexture(), uv=p.getAttribute('TEXCOORD_0');
  assert.ok(tex && uv,mat.getName()+' missing night texture');
  const {width,height,data}=PNG.sync.read(Buffer.from(tex.getImage()));
  assert.ok(width<=256 && height<=256);
  const [r,g,b]=mat.getEmissiveFactor();
  const linear=v=>v<=10 ? v/3294.6 : ((v/255+.055)/1.055)**2.4;
  function at(x,y) {
    const i=4*(Math.min(height-1,Math.max(0,y))*width+Math.min(width-1,Math.max(0,x)));
    return .2126*r*linear(data[i])+.7152*g*linear(data[i+1])+.0722*b*linear(data[i+2]);
  }
  const nearest=mat.getEmissiveTextureInfo().getMagFilter()===9728;
  return (u,v)=>{
    if (nearest) return at(Math.floor(u*width),Math.floor(v*height));
    const x=u*width-.5,y=v*height-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const row=m=>(1-a)*at(i,m)+a*at(i+1,m);
    return (1-b)*row(j)+b*row(j+1);
  };
}

// UECO heights are relative to the game anchor. Other sites use local metres.
// Door = [left, right, bottom, top, ray Z].
// Approach = [left, right, near Z, far Z, ray height].
const sites=[
  ['cheongju-culture-factory', [-9.41,-1.64,.78,3.13,18.2], [-9.35,-1.67,17.23,17.69,1], 1],
  ['iksan-jewelry-museum', [-26.29,-19.72,6.77,8.99,36.8], [-26.29,-19.72,36,38.45,7], 1],
  ['civic-ulsan-ueco', [-13.43,-10.57,2.08,4.53,-62], [-12.94,-10.85,-63.3,-61.7,2.45], 2]
];
for (const [id,door,step,draws] of sites) {
  const file='models/heroes/'+id+'.glb';
  const data=readFileSync('public/'+file);
  assert.equal(registry.assets.find(a=>a.path===file)?.sha256,
    createHash('sha256').update(data).digest('hex'),id+' stale asset registration');
  const doc=await io.readBinary(data);
  const parts=doc.getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(parts.flatMap(n=>n.getMesh().listPrimitives()).length,draws);
  const ueco=id==='civic-ulsan-ueco';
  const node=parts.find(n=>!ueco || n.getName()===id+'_panel');
  const [p]=node.getMesh().listPrimitives(), sample=sampler(p);
  const pos=p.getAttribute('POSITION'), coords=p.getAttribute('TEXCOORD_0'), idx=p.getIndices().getArray();
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  if(ueco) {
    const site=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(s=>s.id===id);
    matrix.premultiply(new Matrix4().makeRotationY(Math.atan2(U[1],U[0])).setPosition(0,site.yOff,0));
  }
  const vertices=Array.from({length:pos.getCount()},(_,i)=>new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(matrix));
  const cut=node.getExtras().standardCount;
  assert.ok(cut>0 && cut<idx.length && cut%3===0);
  for (const limit of [cut,idx.length]) {
    function light([left,right,lo,hi,from],down) {
      const tris=[];
      for (let i=0;i<limit;i+=3) {
        const indices=[idx[i],idx[i+1],idx[i+2]];
        const v=indices.map(j=>vertices[j]);
        if(v.every(q=>q.x<left)||v.every(q=>q.x>right))continue;
        const axis=down?'z':'y';
        if(v.every(q=>q[axis]<lo)||v.every(q=>q[axis]>hi))continue;
        tris.push([v,indices.map(j=>coords.getElement(j,[]))]);
      }
      const dir=down?new Vector3(0,-1,0):new Vector3(0,0,ueco?1:-1);
      const hit=new Vector3(), w=new Vector3();
      let sum=0,hits=0;
      for(let i=0;i<23;i++)for(let j=0;j<7;j++) {
        const x=left+(right-left)*(i+.5)/23, b=lo+(hi-lo)*(j+.5)/7;
        const ray=new Ray(down?new Vector3(x,from,b):new Vector3(x,b,from),dir);
        let best=Infinity, intensity=0;
        for (const [v,uv] of tris) {
          if(!ray.intersectTriangle(...v,false,hit))continue;
          const d=hit.distanceToSquared(ray.origin);
          if(d>=best)continue;
          best=d;
          Triangle.getBarycoord(hit,...v,w);
          const f=k=>w.x*uv[0][k]+w.y*uv[1][k]+w.z*uv[2][k];
          intensity=sample(f(0),f(1));
        }
        if(best<9){ sum+=intensity; hits++; }
      }
      assert.ok(hits>145,id+' '+limit+' points '+hits+' '+down);
      return sum/hits;
    }
    const entry=light(door,false), paving=light(step,true);
    // A visible path leads to the brighter doorway. An all-over wash or
    // unlit texture coordinates must both fail, on either index range.
    const tag=id+' '+limit+' entry='+entry+' approach='+paving;
    assert.ok(entry>.1 && entry<.35,tag);
    assert.ok(paving>.012 && paving<entry*.78,tag);
    console.log(id,limit,'entry',entry.toFixed(4),'approach',paving.toFixed(4));
  }
}
