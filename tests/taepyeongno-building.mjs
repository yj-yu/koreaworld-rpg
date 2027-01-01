// Exercise the edge next to the narrow path, both sides of the lobby,
// the bowed curtain wall, the circular plant room and the service walk.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='taepyeongno-building';
const site={
  tile:'-1_0',index:173,address:[-180,400],center:[-180.3,400.15],
  surveyHeight:107.7,podium:8.8,detail:true,inward:[0,-1],
  landing:[4.8,6.48,107.7],floors:26,
};
const read=f=>readFileSync('public/'+f);
assert.equal(JSON.parse(read('i18n/en.json'))['태평로빌딩'],'Taepyeongno Building');
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

// Retain each tenant, edge, position, half-width, category and blade.
const displays=[
  ['킹스빈커피',2,21.0074,1.55,0,23.0574],
  ['김가네까페',2,17.5574,1.55,0],
  ['텐퍼센트커피서울',2,25.0574,2.15,0],
  ['도로테아화원',2,13.9074,1.75,1,16.1574],
  ['도원',4,16.2683,1.1,0,17.8683],
  ['삼일아카데미',1,2.05,1.75,3,4.3],
  ['태평로빌딩',3,13.8919,1.25,5],
];
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
await checkFittedTowers(new Map([[id,site]]),'-1_0',ctx=>{
  const {point,coll,roof,close,ray}=ctx;
  const [,,h,name,X,Z]=site.pin;
  assert.deepEqual([h,name,X,Z],[108,'태평로빌딩',-162.676,392.865]);
  const walk=heightAt(X,Z);
  close(walk,44.22487,.008);
  close(point(0,0).y,44.7,.008);
  const p=site.parcel;
  // Keep the old HLOD centre. Only the northwest corner moved 30 cm.
  const mean=axis=>p.reduce((s,v,i)=>s+(i%2===axis?v:0),0)*2/p.length;
  close(mean(0),-180.3);
  close(mean(1),400.2);
  close(p[6],-190.2);
  close(p[7],374.1);
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,11);
    for(const [label,edge,t,hw,cat,blade] of displays){
      for(const floor of blade?[1,5]:[edge===3?7:1]){
        const slot=slots.find(v=>v[8]===label&&v[6]===floor);
        assert.ok(slot,label);
        const [f,u,w,,bottom,top,,category]=slot;
        assert.equal(category,cat);
        assert.deepEqual(f[11].porch,[X,Z,3.2]);
        close(f[0],p[edge*2]);
        close(f[1],p[edge*2+1]);
        close(u,floor===5?blade:t);
        close(w,floor===5?.3:hw);
        close(signMount(slot),floor===5?.14:.12);
        if(floor===5){
          assert.ok(top+.5<=f[5],label);
          continue;
        }
        const x=f[0]+u*f[8]+f[6],z=f[1]+u*f[9]+f[7],y=heightAt(x,z);
        assert.ok(bottom-y>1.81,label);
        assert.ok(!coll.push({x,z},.35,y+.5),label);
      }
    }
  }

  // Path 78 ends here. Its 1.30 m half-width, a .35 m player and .05 m
  // of clearance have to fit in front of the actual trim and mullions.
  const normal=new Vector3(p[7]-p[9],0,p[8]-p[6]).normalize();
  const end=new Vector3(-188.5,point(0,0).y,372.6);
  for(const along of [0,.11,.16,.23]){
    const a=end.clone().add(new Vector3(normal.z*along,0,-normal.x*along));
    for(const y of [1.25,2.1,4.405]){
      const b=a.clone().addScaledVector(up,y);
      assert.ok(ray(b,normal).distanceTo(b)>1.77,'frame projects into path');
    }
    const q=a.addScaledVector(normal,1.3);
    assert.ok(!coll.push(q,.35,heightAt(q.x,q.z)+.5));
  }

  const dir=point(0,-1).sub(point(0,0)).normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(a,d,y)=>new Vector3(X,walk+y,Z).addScaledVector(side,a).addScaledVector(dir,d);
  for(const t of [0,14.16]){
    for(const s of [-1,1]){
      for(const [a,d] of [[.64,.26],[.211,.41]]){
        const b=at(t+s*a,-1,1.49);
        close(2.2-ray(b,dir).distanceTo(b),d,.014);
      }
      // Check each door leaf from the forecourt to the threshold.
      // The grille and paving follow the sloping ground across the bay.
      for(let j=-18;j<=4;j++){
        const p=at(t+s*.67,j*.125,.73);
        const y=heightAt(p.x,p.z);
        assert.ok(!coll.push(p,.35,y+.5),'blocked approach');
        if(j>=-12){
          const rise=ray(p,down).y-y;
          assert.ok(rise>.012&&rise<.066,'paving above grade '+rise);
        }
      }
      const step=at(t+s*.73,.75,.65);
      close(ray(step,down).y,heightAt(step.x,step.z)+.063,.014);
      const b=at(t+s*.67,-.75,2);
      close(ray(b,up).y,heightAt(b.x,b.z)+4.04,.09);
    }
  }

  // Use all sixteen azimuths, above and below mid-height. A flat
  // replacement with the same silhouette would miss the outer rays.
  function radial(angle,y){
    const origin=point(4.8,6.48,y);
    const a=point(4.8+14*Math.sin(angle),6.48+14*Math.cos(angle),y);
    return ray(a,origin.clone().sub(a).normalize()).distanceTo(origin);
  }
  for(let i=0;i<16;i++){
    const angle=Math.PI/3*(1-(2*i+1)/16);
    for(const y of [42.8,88.7])close(radial(angle,y),8.1*Math.cos(Math.PI/48),.014);
  }
  for(const [x,z] of [[-10,10.53],[-8.82,10.885],[13.49,10.53],[15.14,10.885]]){
    const a=point(x,24,62);
    close(24-ray(a,dir).distanceTo(a),z,.014);
  }
  const deck=102.94;
  for(const i of [5,9,12,17]){
    const angle=Math.PI*(1-(2*i+1)/24);
    close(radial(angle,deck+2.33),7.36*Math.cos(Math.PI/24)+.204,.016);
  }
  checkRoofStairs(ctx,[4.8,-.629],[0,-1],deck);
  for(const s of [-1,1]){
    const plant=4.8+10.49*s;
    for(const z of [-8.74,-2.76])roof(plant,z,deck+1.62);
    roof(plant,-5.77,deck+.29);
    const path=[[0,-12.55],[0,-13.07],[14.91,-13.07],[14.91,5.31],
      [9.51,5.31],[9.51,1.04],[5.75,1.04],[4.99,-1.78],[4.99,-13.07]];
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[x,z]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.28);
      for(let j=0;j<=n;j++){
        const p=point(4.8+s*(a+(x-a)*j/n),b+(z-b)*j/n,deck);
        close(coll.roofAt(p.x,p.z,Infinity),p.y);
        assert.ok(!coll.push(p,.35,p.y+.5),'blocked roof walk');
      }
      roof(4.8+s*x,z,deck);
    }
  }
});
