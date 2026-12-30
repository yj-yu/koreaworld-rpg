import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {unpack} from '../scripts/asset-mark.mjs';

const id='cheongju-bokdae-west';
// A repeated pattern used to light the whole 13th row, and left three
// other rows entirely dark. Check occupancy in the exported night map.
const {doc,bin}=unpack(readFileSync('public/models/heroes/'+id+'.glb'));
const texture=doc.textures[doc.materials[0].emissiveTexture.index];
const view=doc.bufferViews[doc.images[texture.source].bufferView];
const start=view.byteOffset||0;
const image=PNG.sync.read(bin.subarray(start,start+view.byteLength));
for(let row=0;row<45;row++){
  const occupied=new Set();
  for(let i=0;i<32;i++){
    const q=((128+row*8+3)*image.width+i*8+2)*4;
    const [r,g,b]=image.data.subarray(q,q+3);
    if(Math.max(r,g,b)>55)occupied.add(Math.floor((i+1)/3));
  }
  assert.ok(occupied.size>=2&&occupied.size<=4,'lit rooms on row '+(45-row)+' = '+occupied.size);
}
const near=(a,b,what,tol=.045)=>assert.ok(Math.abs(a-b)<tol,what+' actual '+a+' expected '+b);
const roofs=[
  [-150,-180,-7.30,147],[-72,-183,-7.19,147],[-152,-101,-4.34,147],
  [-70,-62,-2.58,147],[-152,-21,-1.33,137],[0,0,0,147],
  [-141,63,1.89,121],[-75,96,3.34,121],[-2,71,2.64,137],
];
// Wall centre, outward normal and the local terrain at the front door.
const doors=[
  [-139.8,-167.35,.09334,.99563,-6.777],[-64.05,-161.35,.07298,.99733,-6.328],
  [-132.05,-100.95,.70711,.70711,-4.226],[-85.15,-61.25,-.99955,.03001,-2.637],
  [-129.55,-22.75,.7166,.69749,-1.298],[-11.85,-18.7,-.52034,-.85396,-.762],
  [-117.85,61.45,.70711,.70711,1.924],[-94.2,96.05,-.99975,.02227,3.282],
  [-18.35,53.5,-.68917,-.7246,1.928],
];
function crossing(sample){
  for(let i=0;i<=170;i++)for(const x of [-78.08,-76,-73.9])sample(x,-33+i*.5);
  for(let i=0;i<=178;i++)for(const z of [-2.25,-.5,1.19])sample(-123+i*.5,z);
}
function paths(blocked){
  crossing((x,z)=>assert.ok(!blocked(x,z,.035+.00326*x+.03756*z+.18),'garden walk '+[x,z]));
  for(const [x,z,y,h] of roofs){
    assert.ok(blocked(x,z,y+.5)&&blocked(x,z,y+h-9.44),'tower '+[x,z]);
    assert.ok(blocked(x,z,y+h-2.47)&&!blocked(x,z,y+h+.5),'roof '+[x,z]);
  }
  for(const [x,z,u,v,y] of doors){
    assert.ok(blocked(x-u,z-v,y+1.42),'threshold '+[x,z]);
    for(let i=0;i<=15;i++){
      const t=.8+.33*i;
      assert.ok(!blocked(x+u*t,z+v*t,y+1.42),'lobby clearance '+[x,z,t]);
    }
    for(const k of [-3.41,3.41]){
      assert.ok(blocked(x+3.6*u+k*v,z+3.6*v-k*u,y+1.14),'column '+[x,z,k]);
    }
  }
  // Paths alongside the mall, the green court and the south service wing.
  for(let x=-186;x<=-27;x++)assert.ok(!blocked(x,-146,-4.78),'north '+x);
  for(let z=-211;z<=107;z++)assert.ok(!blocked(-104,z,.036*z+.69),'west '+z);
  for(let z=-39;z<=103;z++)assert.ok(!blocked(34,z,.039*z+1),'mall '+z);
  for(let x=-44;x<=31;x++)assert.ok(!blocked(x,105,4.14),'south '+x);
  assert.ok(blocked(60,16,1.5),'neighbouring mall loaded');
  assert.ok(blocked(-60,65,4.1)&&blocked(-27,87,4.5),'both arms');
  assert.ok(!blocked(-47,66,4.1),'inside the L');
  assert.ok(!blocked(-132.16,-113.01,-3.48),'clear corner by neighbouring building');
}
await checkHighrise({
  id,x:39523,z:102390,dem:63.5,top:147,
  neighbours:['cheongju-gwell-city'],
  replaced:[[-150,-180],[-151,-97],[-151,-17],[-141,67],[-72,-183],[-70,-62],[-74,101],
    [-44,74],[-1,-4],[-2,77]].map(([x,z])=>[39523+x,102390+z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),
  inspect(m,far){
    assert.equal(m.coll.filter(p=>p.low===-11.63).length,9);
    assert.equal(far.length,20);
    for(const [x,z,y,h] of roofs){
      const frames=far.filter(p=>p[1]===x&&p[3]===z);
      assert.equal(frames.length,2);
      near(Math.max(...frames.map(p=>p[2]+p[5])),y+h,'distant deck');
    }
  },
  walk:paths,
  visit({blocked,raycast,platformAt}){
    crossing((x,z)=>{
      const y=.035+.00326*x+.03756*z;
      near(platformAt(x,z,y),y,'garden platform',.009);
      near(y+.82-raycast(x,z,y+.82),y,'path surface',.03);
    });
    paths(blocked);
    for(const [x,z,y,h] of roofs)near(161-raycast(x,z,161),y+h-.07,'landing H');
    for(const [x,z,u,v,y] of doors){
      near(raycast(x+2.14*u,z+2.14*v,y+.4,[0,1,0]),2.99,'canopy');
      near(raycast(x+3.01*u+v*.81,z+3.01*v-u*.81,y+1.59,[-u,0,-v]),2.586,'glass');
    }
    for(const [x,z] of [[-61,64],[-30,88]]){
      near(12-raycast(x,z,12),9.15,'annex deck');
    }
  },
});
console.log('[PASS] Cheongju west towers, nine lobbies and helipads, south annex and mall clearance');
