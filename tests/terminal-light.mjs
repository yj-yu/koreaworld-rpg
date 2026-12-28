// Sample the asset exactly as shipped. Daytime shadows, a dim forecourt and
// warm entry glass need to survive the ordinary as well as the close mesh.
import assert from 'node:assert/strict';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import { PNG } from 'pngjs';
import { terminalAngle } from '../scripts/lib/changwon/busterm-walk.mjs';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of ['terminal-changwon','terminal-gangneung']) {
  const doc=await io.read('public/models/heroes/'+id+'.glb');
  const cw=id==='terminal-changwon', a=cw?terminalAngle*Math.PI/180:0;
  const c=Math.cos(a), s=Math.sin(a);
  const parts=doc.getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(parts.flatMap(n=>n.getMesh().listPrimitives()).length,2);
  const node=parts.find(n=>n.getName()===(cw?id+'_panel':'matte'));
  const mx=new Matrix4().fromArray(node.getWorldMatrix());
  const [p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'), uv=p.getAttribute('TEXCOORD_0');
  const m=p.getMaterial(), tex=m.getEmissiveTexture(), info=m.getEmissiveTextureInfo();
  assert.ok(m.getExtras().receiveShadow && tex && uv,id+' unlit in the dark or missing day shadows');
  assert.equal(info.getWrapS(),33071);
  assert.equal(info.getWrapT(),33071);
  assert.deepEqual(m.getEmissiveFactor(),[1,1,1]);
  assert.equal(uv.getCount(),pos.getCount());
  const pix=PNG.sync.read(Buffer.from(tex.getImage()));
  assert.ok(pix.width*pix.height<=1024);
  const index=p.getIndices().getArray();
  for (const n of [node.getExtras().standardCount,index.length]) {
    const area=(x,y,z)=>{
      if(cw) {
        if(Math.abs(x-2)<5 && z>7.2 && z<7.8 && y>.4 && y<3)return 'entry';
        if(z>8 && z<10 && y>4.1 && y<10)return 'blue';
        if(z>=12 && y<1 && y>=0)return 'paving';
      } else {
        const dx=Math.abs(x+.7);
        if(dx>14 && dx<15 && z>15 && z<22 && y>1.3 && y<4)return 'entry';
        if(x>-3 && x<1.4 && z>12.7 && z<13.4 && y>2.1 && y<3.7)return 'counter';
        if(dx<11 && z>29 && y<=1.2 && y>=.5)return 'paving';
      }
    };
    const samples={};
    for(const v of new Set(index.subarray(0,n))) {
      const {x,y,z}=new Vector3().fromArray(pos.getElement(v,[])).applyMatrix4(mx);
      const part=area(c*x+s*z,y,c*z-s*x);
      if(!part)continue;
      const [u,t]=uv.getElement(v,[]);
      assert.ok(u>0 && u<1 && t>0 && t<1);
      const k=4*(Math.floor(t*pix.height)*pix.width+Math.floor(u*pix.width));
      const [r,g,b]=pix.data.subarray(k,k+3);
      const a=samples[part]??={warm:0,cool:0,peak:0};
      if(r>b+12 && g>b && r>85)a.warm++;
      if(b>g && g>r+8 && b>40)a.cool++;
      a.peak=Math.max(a.peak,r);
    }
    const tag=id+' '+n+' '+JSON.stringify(samples);
    assert.ok(samples.entry?.warm>=4 && samples.entry.peak>140,tag);
    assert.ok(samples.paving?.peak>20 && samples.paving.peak<samples.entry.peak*.65,tag);
    assert.ok(cw?samples.blue?.cool>=8:samples.counter?.warm>=4,tag);
    console.log(tag);
  }
}
