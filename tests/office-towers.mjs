// Lotte Castle Gold is two stars with low shops between them. LS Yongsan Tower steps back towards its middle, SK Seorin stands on free columns, Gwanak Weverpolis keeps its street shops, Hana Bank turns a round corner to its crossing. Fine near by, light from 170 m on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { PLAN } from '../scripts/lib/hana-tower.mjs';
import { FRONT, REAR, SHOP } from '../scripts/lib/gwanak-weverpolis.mjs';
import {ChunkCollider} from '../src/streamer.js';
import {Raycaster,Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {landmarkMeshes} from './helpers/landmark-meshes.mjs';
import {landmarkBlock,loadLandmarks} from './helpers/landmark-block.mjs';
import { TOWERS, star, INNER } from '../scripts/lib/castle-gold.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-office-towers.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), O=json('chunks/manifest.json').origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const tower=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims&&m.approxFacade&&m.far&&!m.yOff,id); assert.equal(m.name,name); assert.equal(en[name],english);
  return {x:(m.lon-O.lon)*O.kx,z:(O.lat-m.lat)*O.kz,at:(a,b)=>m.coll.filter(c=>inside(c.pts,a,b)),top:(a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a,b)).map(c=>c.h))};
};
const lot=(tile,index)=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings[index];

const ls=tower('ls-yongsan-tower','LS용산타워','LS Yongsan Tower');
const steps=[[-35,28],[-26,24],[-15,20],[0,10]].map(p=>ls.top(...p));               // from the tip of the south wing inwards
steps.forEach((h,i)=>assert.ok(i?h-steps[i-1]>12&&h-steps[i-1]<17:h>70&&h<80,'step '+i+': '+steps));
assert.ok(ls.top(46,-16)<ls.top(41,-12)&&ls.top(41,-12)<ls.top(30,-5),'the east wing steps up too');
assert.equal(ls.top(-24,-20),0,'the low wing is no tower');

const sk=tower('sk-seorin','SK 서린빌딩','SK Seorin Building');
assert.ok(sk.top(0,0)>158&&sk.top(24.5,0)>150&&sk.top(24.5,0)<155,'roof storey stands back');
assert.ok(sk.at(24.5,0).every(c=>c.low>8),'one can walk under the edge of the tower');

const gold=tower('lotte-castle-gold','롯데캐슬골드','Lotte Castle Gold');
for(const t of TOWERS)assert.ok(gold.top(t[0],t[1])>148,'both towers stand');
assert.ok(gold.top(0,0)>30&&gold.top(0,0)<40,'low shops between the towers');
// Check the in-game slope across every glass wing, the smaller upper
// wings and the helipads. A polygon's highest point cannot check its pitch.
{
  const coll=new ChunkCollider();
  const {lm}=await loadLandmarks(coll,m=>m.id==='lotte-castle-gold',()=>29);
  try {
    const m=lm.get('lotte-castle-gold');
    const at=(x,z,h)=>{
      const y=coll.roofAt(x+m.x,z+m.z,Infinity)-m.y;
      assert.ok(Math.abs(y-h)<.04,`Castle Gold at ${x}, ${z} has floor ${y}, expected ${h}`);
    };
    for(const t of TOWERS) {
      const [x,z,points]=t;
      at(x,z,148.05);
      for(const [i,pair] of points.entries())for(const [tier,hi] of pair.entries()) {
        const ring=star(t,tier?INNER:1);
        const A=ring[2*i],B=ring[(2*i+2)%16],T=ring[2*i+1];
        for(const u of [.5,.85]) {
          const [a,b]=T.map((v,j)=>v*u+(A[j]+B[j])*.5*(1-u));
          at(a,b,hi+.06-u*(tier?6.4:8));
        }
      }
    }
    at(2,-3,38.9);
    at(2,5,38.156);
    at(7,14,33.5);
    at(0,18,27);
    at(0,25,22);
  } finally { lm.dispose(); }
}
const [east]=TOWERS, points=star(east), gap=points[2], out=[east[0]+(gap[0]-east[0])*1.15,east[1]+(gap[1]-east[1])*1.15];
assert.equal(gold.top(...out),0,'open notch between two points of the star');

// Hana Bank head office: one sheer house with a round corner to the crossing, a slot in the south wall and no shop house in front.
const hana=tower('hana-bank-hq','하나은행 본점','Hana Bank HQ'), slot=PLAN.at(-6), other=PLAN.at(-5);
assert.ok(hana.top(-10,0)>95&&hana.top(12,14)>95&&hana.top(17.5,17)===0,'round south east corner');
assert.ok(PLAN.at(-7)[1]-slot[1]>1&&PLAN.at(-4)[1]-other[1]>1&&slot[0]-other[0]>3,'the slot is deep and wide');
assert.ok(isHiddenFootprint(lot('0_0',191).pts),'the corner of the crossing is open');
assert.ok(!json('data/tower-names.json').some(r=>r[7]==='하나은행'&&Math.hypot(r[0]-hana.x,r[1]-hana.z)<60),'the model carries its own name');

// Gwanak Weverpolis: two houses with a court between them. The mapped street shops stay under them, the old dressing is gone.
const wever=tower('gwanak-weverpolis','관악위버폴리스','Gwanak Weverpolis'), local=(a,b)=>[a-wever.x,b-wever.z];
assert.ok(wever.top(...local(-2204,9317))-wever.top(...local(-2168,9274))>2,'the front house is the taller one');
assert.equal(wever.top(...local(-2187,9296)),0,'open court between the houses');
// Compare the shipped faces at both detail levels with the actual shop roofs.
// Both lots are 6.2 m tall, but they start at different heights on the slope.
{
  const {buildings,walls}=await landmarkBlock(-5,18);
  const meshes=await landmarkMeshes(catalog.meta.find(m=>m.id==='gwanak-weverpolis'));
  const ground=heightAt(wever.x,wever.z);
  for(const [index,ring] of [[367,FRONT],[368,REAR]]){
    const b=buildings[index];
    assert.ok(b.h>SHOP&&b.h<8&&b.pts.length===ring.length*2,'street shops under house '+index);
    const roof=walls.find(w=>w.pts&&w.pts[0]===b.pts[0]&&w.pts[1]===b.pts[1]).top-ground;
    for(const standard of [false,true]){
      for(const m of meshes)if(m.userData.standardCount)m.geometry.setDrawRange(0,standard?m.userData.standardCount:Infinity);
      for(const [i,[x,z]] of ring.entries()){
        const [u,v]=ring.at(i-1), dir=new Vector3(v-z,0,x-u).normalize();
        for(const t of [.09,.5,.91])for(const y of [.04,.8,1.6]){
          const [a,c]=local(u+(x-u)*t,v+(z-v)*t);
          const eye=new Vector3(a,roof+y,c).addScaledVector(dir,-1.2);
          assert.ok(new Raycaster(eye,dir,0,2).intersectObjects(meshes).length,
            `gap above shop ${index}, wall ending at ${i}, t=${t}, height=${y}, standard=${standard}`);
        }
      }
    }
  }
}
assert.ok(!json('data/apt-dong-numbers.json').some(r=>Math.hypot(r[0]-wever.x,r[1]-wever.z)<40),'no number of the old box is left in the air');

for(const [t,tile,index] of [[hana,'0_0',189],[gold,'21_11',15],[ls,'-2_8',94],[sk,'0_-1',64]]) {
  const b=lot(tile,index); assert.ok(b.h<=10,'the old block is gone');
  for(let i=0;i<b.pts.length;i+=2)assert.ok(t.top(b.pts[i]-t.x,b.pts[i+1]-t.z)>b.h,'old wall outside the model');
}
for(const [id,near,plain] of [['gwanak-weverpolis',18000,8200],['hana-bank-hq',11500,3200],['lotte-castle-gold',14600,5500],['ls-yongsan-tower',16400,7500],['sk-seorin',9000,7900]]) {
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot(), nodes=root.listNodes().filter(n=>n.getMesh());
  const total=nodes.map(n=>n.getMesh().listPrimitives()[0].getIndices().getCount()), kept=nodes.map((n,i)=>n.getExtras().standardCount??total[i]), sum=a=>a.reduce((x,y)=>x+y,0)/3;
  assert.equal(nodes.length,2); assert.ok(sum(total)>near*.8&&sum(total)<near&&sum(kept)<plain,`${id}: ${sum(total)} near, ${sum(kept)} far`);
}
console.log('office towers ok');
