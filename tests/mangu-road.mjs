// Four surveyed parcels, five towers and six independent destinations.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { roofStop } from '../public/interact/city-interact.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['sangbong-amco-a',{
    tile:'19_-7',index:632,center:[9851.40625,-3489.524902],floors:43,
    address:[9851,-3490],inward:[-.025091,-.999685],landing:[11.93,15.35,159],
  }],
  ['sangbong-amco-b',{
    tile:'19_-8',index:668,center:[9965.475,-3527.431],floors:43,
    inward:[-.003705,-.999993],landing:[11.93,15.35,159],
  }],
  ['sangbong-amco-c',{
    tile:'20_-8',index:345,center:[10040.292,-3542.475],floors:48,
    address:[10026,-3532],inward:[-.019731,-.999805],landing:[3.9,2.6,184.7],
  }],
  ['sangbong-duotris',{
    tile:'20_-7',index:114,center:[10089.016,-3429.674],floors:41,
    inward:[.474561,-.880223],landing:[-22.2,-17.4,155],
  }],
]);

const bearing=Math.atan2(37,114);
const xAxis=Math.cos(bearing),zAxis=Math.sin(bearing);
const street=(u,v,y)=>new Vector3(9965+u*xAxis+v*zAxis,y,-3527+v*xAxis-u*zAxis);

// Follow both sides of the mid-level garden. Test the rail openings
// and transitions between separately rooted models, in both directions.
function checkPaths(coll){
  const paths=[
    [[-57,9.6],[-93.6,9.6],[-98,13.7],[-102,20.1]],
    [[-57,9.6],[-23,9.6],[-20.65,11.65],[-21.7,15],[-11,24.8],[0.4,34.72],[14.8,24.3],[24.7,13.6],[36.8,13.6]],
  ];
  for(const route of paths){
    for(const stops of [route,[...route].reverse()]){
      let y=50.62;
      for(let i=1;i<stops.length;i++){
        const a=street(...stops[i-1],0),b=street(...stops[i],0);
        const steps=Math.ceil(a.distanceTo(b)*4);
        for(let j=0;j<=steps;j++){
          const p=a.clone().lerp(b,j/steps);
          const h=coll.roofAt(p.x,p.z,y);
          assert.ok(Math.abs(50.57-h)<.15,'missing terrace at '+p.toArray()+' got '+h);
          assert.ok(!coll.push(p,.35,h+.5),'blocked gallery at '+p.toArray());
          y=h;
        }
      }
    }
  }
}

await checkFittedTowers(sites,'9_-4',({site,u,v,h,roof,point,coll,close,ray,checkProbes})=>{
  function extraLift(x,z,a,b,stop,n){
    const dir=point(a,b).sub(point(0,0)).normalize();
    for(const d of [-1,0,1]){
      const door=point(x,z).add(new Vector3(-dir.z*d,0,dir.x*d));
      const gy=heightAt(door.x,door.z);
      door.y=gy+1.55;
      const ride=roofStop(coll,door.x,door.z,door.y);
      assert.equal(ride?.n,n);
      checkProbes(coll,door,dir,ride);
      close(ride.x,stop.x);
      close(ride.z,stop.z);
      close(ride.top,stop.y);
      const down=new Vector3(0,-1,0);
      close(ray(door.clone().setY(gy+5.07),down).y,gy+4.27,.08);
      for(let step=-13;step<=2;step++){
        const p=door.clone().addScaledVector(dir,step/4);
        assert.ok(!coll.push(p,.35,p.y));
      }
    }
  }
  if(site.floors===43){
    roof(12,0,h-1.29);
    roof(-2,3,152.82);
    roof(22.8,21.81,152.82);
    roof(-12,2.65,50.46-point(0,0).y);
    if(site.index===668){
      extraLift(-25.531,55.855,-.689386,-.724394,street(-57,9.6,50.673),7);
      const angle=bearing+25.6*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      const check=(a,b,y)=>roof(a*c+b*s,b*c-a*s,y);
      check(-57,9.6,24.563);
      check(-74,9.6,24.51);
      check(32,13.6,24.51);
      // Avoid an invisible ground wall under the gallery.
      for(let i=-8;i<=23;i++){
        const p=street(-68,i,0);
        const y=heightAt(p.x,p.z)+1.6;
        assert.ok(!coll.push(p,.4,y));
        assert.ok(coll.roofAt(p.x,p.z,y)<y);
      }
    }
  }else if(site.floors===48){
    roof(-4,13,179.08);
    roof(-15,12,49.64);
    roof(16,7,182.51);
  }else{
    extraLift(-13.455,30.585,.47458,-.880212,point(10.49,27.19,h),41);
    for(const x of [-4,0,4])for(const z of [-4,0,4])roof(10.49+x,27.19+z,h);
    for(const [x,z]of [[u,v],[10.49,27.19]]){
      for(const dx of [-1,1]){
        roof(x+dx*11,z,h-1.03);
        roof(x+dx*9,z,147.8);
      }
    }
    roof(-3,4,20.08);
    checkPaths(coll);
  }
},['10_-4']);
console.log('[PASS] Manguro towers, five roofs, six lifts, garden paths and ground passage');
