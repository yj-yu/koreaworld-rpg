import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';

const tower='daejeon-expo-tower',mall='daejeon-expo-store';
const world=JSON.parse(fs.readFileSync('public/data/world-static.json'));
assert.equal(world.landmarkDemY[tower],49.75);
assert.equal(world.heroLandmarks.filter(h=>h.id===tower&&h.h===193).length,1);

// At both index ranges the four ledges on every floor use a single
// uniform colour per triangle, even when the window beside them is dark.
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc=await io.read('public/models/heroes/'+tower+'.glb');
const root=doc.getRoot(),prim=root.listMeshes()[0].listPrimitives()[0];
const uv=prim.getAttribute('TEXCOORD_0'),map=prim.getMaterial().getEmissiveTexture();
const pixels=PNG.sync.read(Buffer.from(map.getImage()));
assert.equal(pixels.height,4);
function colour(i){
  const [x,y]=uv.getElement(i,[]);
  const u=Math.floor(x*pixels.width),v=Math.floor(y*pixels.height);
  const offset=(u+v*pixels.width)*4;
  return [...pixels.data.subarray(offset,offset+3)].join();
}
for(const group of [prim.getIndices(),root.listAccessors().find(a=>a.getName()==='far')]){
  const I=group.getArray(),count=new Map();
  for(let j=0;j<I.length;j+=3){
    const tint=colour(I[j]);
    assert.equal(colour(I[j+1]),tint);
    assert.equal(colour(I[j+2]),tint);
    count.set(tint,(count.get(tint)??0)+1);
  }
  assert.equal(count.get('255,192,103'),35*4*2,'amber floor edges');
  assert.equal(count.get('88,198,255'),8*4*2,'blue crown');
  assert.ok(count.get('87,75,66')>0&&count.get('221,203,166')>0,'rooms and entrance');
}
await checkHighrise({
  id:mall,x:35699,z:132177,dem:50.1,top:57.28,axis:[266.6,2.7],
  neighbours:[tower],replaced:[[35669,132163]],
  inspect(m){
    assert.ok(m.walkSlope);
    assert.equal(m.plat.filter(p=>p.slope?.[5]).length,3);
    assert.equal(m.coll.filter(p=>p.low===33.12&&p.h===39.66).length,1);
  },
  walk(blocked){
    assert.ok(blocked(-43,29,1.5)&&!blocked(-43,34,1.5),'recessed front');
    assert.ok(blocked(-157,22,38)&&!blocked(-157,22,1.5),'west overhang');
    for(let a=23;a<37;a+=.5){
      for(const h of [1,6,14,31])assert.ok(!blocked(a,8,h),'passage below 7F');
      assert.ok(blocked(a,8,34),'enclosed link to hotel');
    }
    assert.ok(blocked(0,-22,12)&&blocked(90,-21,3),'store and rear wing');
    assert.ok(!blocked(-61,-16,52)&&blocked(-98,-32,55),'upper garden');
  },
  visit({blocked,raycast,platformAt}){
    const surface=(a,d)=>72-raycast(a,d,72);
    const near=(a,b,label)=>assert.ok(Math.abs(a-b)<.032,label+' at '+a+' vs '+b);
    near(surface(30,8),39.66,'hotel link');
    near(surface(-94,-31),57.28,'garden house');
    near(surface(-87,-52),53.94,'upper lawn walk');
    near(surface(-40,34),50.7,'lower walk');
    near(surface(-85.44,4.69),51.22,'reflection pool');
    assert.ok(surface(-128.37,-39)>55.9,'dinosaur');
    assert.equal(platformAt(-40,34,1),-Infinity,'no lift from street');
    near(platformAt(-110,4,50.7),50.7,'walk beneath the deck');
    near(platformAt(-110,4,53.08),53.08,'top of deck');
    function steps(n,rise,run,at){
      for(const side of [-.79,.79]){
        let last=50.7;
        for(let j=0;j<n*4;j++){
          const [a,d]=at((j+.5)*run/4,side);
          const y=platformAt(a,d,last);
          near(y,50.7+rise*(1+Math.floor(j/4)),'stair');
          near(surface(a,d),y,'mesh and feet');
          assert.ok(!blocked(a,d,y+.67),'stair clearance at '+[a,d]);
          last=y;
        }
      }
    }
    steps(18,.18,.37,(u,v)=>[-81.9+v,-14.35-u]);
    steps(14,.17,.35,(u,v)=>[-96.7-u,4.09+v]);
    steps(14,.17,.35,(u,v)=>[-148.2+v,-2.41+u]);
  },
});
console.log('[PASS] Expo store, two roof levels, deck, hotel link and 43 illuminated ledges');
