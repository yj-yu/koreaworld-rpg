// Four Trapalace towers in three streamed chunks. The two shorter
// sites had neither a high-rise proxy nor a pin before this fit.
import assert from 'node:assert/strict';
import { roofStop } from '../public/interact/city-interact.js';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites = new Map([
  ['mokdong-trapalace-a',{tile:'-19_8',index:53,center:[-9492.038,4450.931],
    meshes:3,inward:[0,-1],landing:[-11.9,14.15,185.67],floors:49,roof:170.38}],
  ['mokdong-trapalace-b',{tile:'-20_9',index:109,center:[-9503.093,4500.072],
    inward:[-1,0],landing:[-11.9,14.15,162.76],floors:42,roof:147.47,noHlod:true}],
  ['mokdong-trapalace-c',{tile:'-19_8',index:55,center:[-9406.938,4467.931],
    meshes:3,inward:[0,-1],landing:[-11.9,14.15,182.49],floors:48,roof:167.2}],
  ['mokdong-trapalace-d',{tile:'-19_9',index:346,center:[-9418.014,4517.1],
    inward:[1,0],landing:[-11.9,14.15,159.58],floors:41,roof:144.29,noHlod:true}],
]);

await checkFittedTowers(sites,'-10_4',({site,u,v,h,roof,point,coll,dest,checkProbes})=>{
  // From the square landing to a strut and then the open space either
  // side of it. The ring must not become a solid walkable disc.
  roof(u+8,v,h-.27);
  const a=Math.PI/32,r=10.1*Math.cos(a)-.14;
  roof(u+r*Math.cos(a),v+r*Math.sin(a),h-.078);
  for(const sign of [-1,1]){
    const gap=point(u+8,v+sign*1.67,h);
    assert.ok(coll.roofAt(gap.x,gap.z,Infinity)<dest.y-3);
  }
  if(!site.noHlod){
    // Crossing below the parking levels must stay at street level,
    // including where the top-down lift search would see the link.
    // The side entrances go to a covered walk, not the rooftop.
    const base=point(0,0).y;
    const at=(s,v,y=116.48)=>point(-19.34+(v-s)*Math.SQRT1_2,21.64+(v+s)*Math.SQRT1_2,y);
    const target=at(4.18,0);
    for(let n=-3;n<=3;n++){
      const entrance=point(11.88,10.04+n*.51,1.55);
      assert.ok(!coll.push(entrance,.36,entrance.y));
      const stop=roofStop(coll,entrance.x,entrance.z,entrance.y);
      assert.equal(stop?.n,34);
      const inside=point(10.88,10.04+n*.51,1.55);
      checkProbes(coll,entrance,inside.sub(entrance),stop);
      assert.ok(Math.hypot(stop.x-target.x,stop.z-target.z,stop.top-target.y)<.01);
    }
    // Check both glass guards, both end walls, the ceiling and the
    // actual walking surface above the separate parking structure.
    for(let j=0;j<=32;j++){
      const s=1.57+j*.164;
      for(const v of [-1.23,0,1.23]){
        const p=at(s,v);
        assert.ok(Math.abs(coll.roofAt(p.x,p.z,p.y)-p.y)<.005);
        assert.ok(!coll.push(p,.35,p.y+.74));
        assert.ok(coll.push(p,.35,p.y+3.44));
        assert.equal(roofStop(coll,p.x,p.z,base+1.67),undefined);
      }
      for(const v of [-1.91,1.91]){
        const q=at(s,v);
        assert.ok(coll.push(q,.35,q.y+1));
      }
    }
    for(const u of [1.02,7.45]){
      const p=at(u,0);
      assert.ok(coll.push(p,.35,p.y+1));
    }
    const middle=at(4.18,0);
    assert.ok(Math.abs(coll.roofAt(middle.x,middle.z,Infinity)-base-120.14)<.01);
    for(let j=-4;j<=4;j++){
      const p=point(-24.25+j*.6,21.6+j*.6,1.67);
      assert.equal(roofStop(coll,p.x,p.z,p.y),undefined);
      assert.ok(!coll.push(p,.4,p.y));
      assert.ok(coll.roofAt(p.x,p.z,p.y)<p.y+.02);
    }
  }
  roof(-1,2,site.roof+5.92);
  roof(5,-5.2,site.roof+1.804);
});
console.log('[PASS] Mokdong Trapalace, four entrances, two restored map pins and open rooftop rings');
