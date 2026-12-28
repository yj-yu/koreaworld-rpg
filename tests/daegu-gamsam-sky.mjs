import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Vector3} from 'three';
import {unpack} from '../scripts/asset-mark.mjs';

const id='daegu-gamsam-sky';
const {doc,bin}=unpack(readFileSync('public/models/heroes/'+id+'.glb'));
const texture=doc.textures[doc.materials[0].emissiveTexture.index];
const view=doc.bufferViews[doc.images[texture.source].bufferView],start=view.byteOffset||0;
const night=PNG.sync.read(bin.subarray(start,start+view.byteLength));
const lit=(x,y)=>{
  const q=4*(x+y*night.width);
  return Math.max(...night.data.subarray(q,q+3))>64;
};
for(let row=0;row<42;row++){
  let occupied=0;
  for(let unit=0;unit<16;unit++){
    const x=unit*16+3,y=128+row*8+4;
    assert.equal(lit(x,y),lit(x+8,y),'neighbouring panes '+[row,unit]);
    occupied+=Number(lit(x,y));
  }
  assert.ok(occupied>=3&&occupied<=7,'apartment lighting '+[row,occupied]);
}
const towers=[[10,-32.7,172.1],[-17.5,29.29,169.7],[27.1,32.1,169.7]];
const gates=[[-30.5,-39.95,-.325,-.7506,-.6608,.00993,.00977],
  [2.5,48.67,.167,-.0777,.997,.00067,.0013],[-40.4,-5.75,-.323,-.9996,-.0295,.0058,.00102]];
const near=(a,b,k,tol=.044)=>assert.ok(Math.abs(a-b)<tol,k+' actual '+a+' expected '+b);
// Inspect the actual window mapping. The atlas alone can vary even when
// two towers reuse every single column, blind and lit room from each other.
function checkWindows(group){
  const local=group.matrixWorld.clone().invert(),p=new Vector3();
  const stacks=towers.map(()=>[]);
  group.traverse(o=>{
    if(!o.isMesh)return;
    const {position,uv}=o.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      // One top left corner per glazing strip, above the refuge floor.
      const u=uv.getX(i)*night.width-.5,v=uv.getY(i)*night.height-.5;
      if(Math.abs(v-128)>.02||Math.abs(u/16-Math.round(u/16))>.002)continue;
      p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).applyMatrix4(local);
      const j=towers.findIndex(([x,z])=>Math.hypot(p.x-x,p.z-z)<17);
      assert.ok(j>=0,'glass above the podium');
      const [x,z]=towers[j];
      stacks[j].push([Math.atan2(p.z-z,p.x-x),Math.round(u/16)]);
    }
  });
  const faces=stacks.map(w=>{
    assert.equal(w.length,12,'three window strips per facade');
    return w.sort(([a],[b])=>a-b).map(([,col])=>col);
  });
  for(let i=0;i<faces.length;i++)for(let j=0;j<i;j++){
    assert.ok(faces[i].every((v,k)=>v!==faces[j][k]),'repeated window stacks '+[101+j,101+i]);
  }
}
await checkHighrise({
  id,x:137643,z:190508,dem:37.53,top:172.1,
  replaced:[[137625,190539],[137653,190475],[137671,190541]],
  inspect(m,far){
    assert.equal(m.plat.length,3);
    assert.equal(far.length,9);
    for(const [a,d,height] of towers){
      const peak=far.find(q=>q[1]===a&&q[3]===d&&q[2]>160);
      near(peak[2]+peak[5],height,'far roof');
      near(peak[7],39.64*Math.PI/180,'orientation');
    }
  },
  walk(blocked){
    for(const [a,d,h] of towers){
      for(const y of [1,18,75,137,h-1.5])assert.ok(blocked(a,d,y),'inside '+[a,d,y]);
      assert.ok(!blocked(a,d,h+.58),'clear pad');
    }
    for(const [a,d,y,dx,dz] of gates){
      assert.ok(blocked(a-dx,d-dz,y+.21),'inside glass');
      for(let k=1;k<=5;k++)assert.ok(!blocked(a+k*dx,d+k*dz,y+.21),'public threshold');
    }
    for(const [a,d] of [[49.8,-21.77],[49.23,-1.72],[10,54.4]]){
      assert.ok(!blocked(a,d,2),'east neighbours or southern street '+[a,d]);
    }
    assert.ok(!blocked(0,1,18.03)&&!blocked(-22,-16,18.03),'deck and pergola path');
    assert.ok(blocked(-22,-13.63,17.8)&&blocked(-13,-1,17.82),'seating and planter');
  },
  visit({raycast,platformAt,blocked,cameraArm,group}){
    checkWindows(group);
    for(const [a,d,h] of towers){
      near(181-raycast(a,d,181),h,'landing pad');
      const t=-39.64*Math.PI/180;
      const x=a+9.55*Math.cos(t)+2.16*Math.sin(t);
      const z=d+9.55*Math.sin(t)-2.16*Math.cos(t);
      near(181-raycast(x,z,181),h-5.31+1.245,'solar panel',.11);
    }
    for(const [a,d,y,dx,dz,gx,gz] of gates){
      for(const distance of [1.5,3,4.6]){
        const x=a+distance*dx,z=d+distance*dz;
        const eye=platformAt(x,z,y+.12)+1.6;
        for(const pitch of [0,.28,.62]){
          const {length,gap}=cameraArm(x,z,eye,-dx,-dz,pitch);
          assert.ok(length>.4&&length<7&&Number.isFinite(gap)&&gap>.05,'camera in facade '+[a,d,distance,pitch,length,gap]);
        }
        near(cameraArm(x,z,eye,dx,dz).length,7,'unobstructed street view');
      }
      near(raycast(a+2.83*dx+.64*dz,d+2.83*dz-.64*dx,y+2.16,[-dx,0,-dz]),2.49,'glass front');
      near(raycast(a+2.51*dx,d+2.51*dz,1.63,[0,1,0]),2.42,'underside');
      for(let j=2;j<=12;j++)for(const off of [-3.6,-1.26,0,1.26,3.6]){
        const x=a+dx*j*.41+dz*off,z=d+dz*j*.41-dx*off;
        const foot=y+.069+gx*(x-a)+gz*(z-d);
        near(platformAt(x,z,foot+.04),foot,'ramp height',.007);
        near(foot+1-raycast(x,z,foot+1),foot,'ramp face',.055);
        assert.ok(!blocked(x,z,foot+.08),'ramp clear '+[a,d,j,off]);
      }
    }
    near(21-raycast(3,36,21),17.704,'south lawn');
    near(23-raycast(-22,-16,23),21.19,'pergola');
  },
});
console.log('[PASS] Three VILLIV roofs, mixed-use podium, lights, garden and three approaches');
