// Match the surveyed road approaches, threshold, separate rooftop
// equipment and three display ranges of both Yeouido office buildings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Line3,Vector3} from 'three';
import {decodeChunk} from '../src/chunk-format.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['o2-tower',{
    index:17,center:[-4812.647,4786.261],address:[-4813,4786],floors:23,
    landing:[-.735,-.94,134.5],inward:[1,.0012],
  }],
  ['one-centinel',{
    index:12,center:[-4746.924,4621.368],address:[-4747,4621],floors:30,
    landing:[2.065,-4.225,134],inward:[0,1],
  }],
]);
const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
assert.ok(!labels.some(([x,z,,,,,,name])=>name==='신한금융투자타워'&&Math.hypot(x+4747,z-4621)<5));
for(const [id,site] of sites){
  site.tile='-10_9';
  site.surveyHeight=site.landing[2];
  site.detail=true;
  assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024);
}

const reveals=[];
await checkFittedTowers(sites,'-5_4',({site,point,coll,roof,ray,close})=>{
  if(site.index===17){
    const road=decodeChunk(readFileSync('public/chunks/c_-10_9.bin')).roads[41];
    // Three signs face the piers and six sit on the plain return.
    const blades=site.signs.filter(it=>it[6]===5 && it[0][21]);
    assert.equal(blades.length,9);
    assert.equal(blades.filter(([f])=>f[19]===.34).length,3);
    const lane=blades.filter(([f])=>f[22]);
    assert.equal(lane.length,6);
    const shops=lane.map(it=>it[8]).sort();
    assert.equal(new Set(shops).size,6);
    assert.deepEqual(site.brandedSigns.filter(it=>it[6]===5 && it[0][22]).map(it=>it[8]).sort(),shops);
    for(const [f,t,,,lo,hi,,,label] of blades){
      const shop=site.signs.find(it=>it[0]===f && it[6]===1 && it[8]===label);
      assert.ok(shop,label);
      close(Math.abs(t-shop[1])-shop[2],.5);
      assert.ok(hi+.5<=f[5]+f[21] && f[5]+f[21]<point(0,0,7.197).y);
      const normal=new Vector3(-f[6],0,-f[7]);
      if(!f[19]){
        close(f[22],.235);
        close(f[23],.34);
        assert.ok(lo>=shop[5]+.18,label);
        if([...label].length>=6)close(hi-lo,[...label].length*.34+.3);
        const tip=new Vector3(f[0]+f[8]*t,0,f[1]+f[9]*t).addScaledVector(normal,-.59);
        for(let i=2;i<road.pts.length;i+=2){
          const p=j=>new Vector3(road.pts[j],0,road.pts[j+1]);
          const line=new Line3(p(i-2),p(i));
          for(const side of [-.089,.089]){
            const end=tip.clone().addScaledVector(new Vector3(f[8],0,f[9]),side);
            assert.ok(line.closestPointToPoint(end,true,new Vector3()).distanceTo(end)>road.w/2+.1,label);
          }
        }
      }
      for(const y of [lo,hi,hi+.5]){
        const p=new Vector3(f[0]+f[8]*t,y,f[1]+f[9]*t).sub(normal);
        const depth=1-ray(p,normal).distanceTo(p);
        assert.ok(depth>.03 && depth<.12,label);
      }
    }
  }
  const [,,,,x,z]=site.pin;
  const dir=point(...site.inward).sub(point(0,0)).normalize();
  for(const d of [-2,-.45,.45,2]){
    const p=new Vector3(x-dir.z*d,0,z+dir.x*d).addScaledVector(dir,2.063);
    const y=heightAt(p.x,p.z);
    close(ray(p.setY(y+.57),new Vector3(0,-1,0)).y,y+.078,.027);
    // Test a return along the pavement with a full-size player.
    for(let s=2;s<=6;s+=.25){
      const q=p.clone().addScaledVector(dir,-s);
      assert.ok(!coll.push(q,.34,heightAt(q.x,q.z)+.63));
    }
  }
  // The rounded metal nose at 83 falls back towards both corners.
  // At 70 the straight beam has a much shallower section.
  const walk=heightAt(x,z);
  const depth=(a,h)=>{
    const p=new Vector3(x+dir.z*a,walk+h,z-dir.x*a).addScaledVector(dir,-2);
    return 4.49-ray(p,dir).distanceTo(p);
  };
  // The covers follow the paving independently of the level door
  // heads. In particular, the ends of the four leaves at 83 differ
  // in grade by almost a quarter of a metre.
  const outer=site.index===17?2.41:1.87;
  for(const a of [-outer,-.61,.61,outer]){
    const u=x+dir.z*a+2.04*dir.x,v=z-dir.x*a+2.04*dir.z;
    const foot=heightAt(u,v)-walk;
    close(depth(a,foot+.126),site.index===17?.408:.417,.011);
    close(depth(a,foot+.349),.386,.009);
  }
  // Side returns must stay narrower than the handle itself after
  // quantisation. Probe their width between the glass and each pull.
  const blue=site.index===17;
  const pulls=blue?[-1.65,1.65]:[-1.262,-.948,.948,1.262];
  const leaf=new Vector3(x,0,z).addScaledVector(dir,2.104);
  const sill=heightAt(leaf.x,leaf.z);
  for(const a of pulls)for(const h of blue?[.79,1.738]:[.613,2.073]){
    let width=.16;
    for(const side of [-1,1]){
      const t=a+side*.08;
      const p=new Vector3(x+dir.z*t,sill+h,z-dir.x*t).addScaledVector(dir,2.076);
      width-=ray(p,new Vector3(-dir.z*side,0,dir.x*side)).distanceTo(p);
    }
    close(width,blue?.032:.022,.009);
  }
  const distance=(a,b)=>ray(a,b.sub(a).normalize()).distanceTo(a);
  const pin=new Vector3(x,walk+2.7,z);
  close(ray(pin,new Vector3(0,1,0)).y-walk,site.index===17?3.565:4.071,.025);
  if(site.index===17){
    close(depth(2,4.114),3.58,.021);
    for(const a of [-4.5,4.5])close(depth(a,4.114),3.066,.03);

    // The ribbons stand forward of the straight run of cobalt glass.
    // Two metres above the roof the screen has an open upper frame.
    const run=h=>distance(point(-17,-.24,h),point(-16,-.24,h));
    for(let i=1;i<=20;i++){
      const h=15.48+(120-15.48)*i/20;
      close(run(h-.564)-run(h-.245),.145,.01);
    }
    const endPanel=h=>distance(point(-.445,30,h),point(-.445,29,h));
    assert.ok(endPanel(122.12)>endPanel(121.25)+3.8);

    // From the service path both posts and beams have an inside face.
    // Look down on the silver lip just outside the flat roof.
    for(const [x,z,post,beam,lip] of [[-9,-1.63,3.139,3.123,-12.67],[9,-.12,1.661,1.639,11.2]]){
      const across=(v,y)=>distance(point(x,v,y),point(x*2,v,y));
      close(across(z,121.55),post,.016);
      close(across(1.23,122.81),beam,.016);
      close(ray(point(lip,-1.23,124),new Vector3(0,-1,0)).y,point(0,0,120).y,.012);
    }
    // The oval does not fill either curved end of the blue outer shell.
    for(const end of [-1,1]){
      roof(-.735,-.94+end*11,132.67);
      roof(7.65*end,-.94,120);
      roof(3.31,-.94+end*19.29,123.4);
    }
    return;
  }
  // The seven bronze ribs slip behind the trim. Check from below,
  // between the light strip and the lip, in both quality settings.
  for(let i=-3;i<=3;i++){
    const a=i*3.29/3;
    const p=new Vector3(x+dir.z*a,walk+3,z-dir.x*a).addScaledVector(dir,-.685);
    close(ray(p,new Vector3(0,1,0)).y-walk,4.064,.007);
  }
  for(const a of [-3,3])close(depth(a,4.114),3.33,.02);
  assert.ok(depth(3.5,4.114)<.47);
  // The renovated shop glass forms a single plane on both sides of
  // the portal. The first two stone storeys have recessed window metal
  // and a projecting sill, including on the standard near model.
  const street=(x,y)=>distance(point(x,-24,y),point(x,-23,y));
  for(const x of [-13.77,9.38])close(street(x,1.14),street(x,4.68),.009);
  reveals.push(street(-17.937,11.16)-street(-18.052,11.16));
  for(const y of [9.16,9.16+(122.04-9.16)/28]){
    for(let j=0;j<4;j++){
      const x=-18.075+3.875*j;
      close(street(x+1.92,y+2)-street(x+.138,y+2),.224,.009);
      const above=point(x+1.92,-20.601,y+1.52);
      close(ray(above,new Vector3(0,-1,0)).y,point(0,0,y+.737).y,.01);
    }
  }
  // Sample the face of a bronze vane and the adjacent crown panel.
  const a=Math.PI/48,c=Math.cos(a),s=Math.sin(a);
  const radial=(u,d)=>point(-1.035+16.54-u*s+d*c,.575+u*c+d*s,126);
  const drum=u=>distance(radial(u,2),radial(u,1));
  close(drum(.88)-drum(.078),.168,.009);

  // The first granite row projects over the skew shopfront here.
  const corner=point(-17.62,21.671);
  corner.y=heightAt(corner.x,corner.z)+1.55;
  assert.ok(!coll.push(corner.clone(),.35,corner.y));
  close(ray(corner,new Vector3(0,1,0)).y,point(0,0,9.16).y,.012);

  // The 2025 corner display starts one full row above the shop cornice.
  // Keep the two recessed panes below its ends visible from the street.
  close(street(14.07,11.16),24-20.345-.018,.009);
  close(distance(point(24,-14.52,11.16),point(23,-14.52,11.16)),24-19.885-.018,.009);
  // Close the 242 mm stone returns where the two wings meet the chamfer.
  close(distance(point(16.755,-20.47,11.16),point(16,-20.47,11.16)),.75,.009);
  close(distance(point(20.01,-17.215,11.16),point(20.01,-16,11.16)),.75,.009);
  const bottom=9.16+(122.04-9.16)/28+.06;
  // The collision underside must follow the display, including its ends.
  // Keep the upper jambs and granite piers behind the curved face.
  for(let i=0;i<16;i++){
    const angle=((i+.5)/16-1)*Math.PI/2;
    const x=Math.cos(angle),z=Math.sin(angle);
    const p=point(12.15+x*9.24,-12.4+z*9.24,bottom-.3);
    close(ray(p,new Vector3(0,1,0)).y,p.y+.3,.009);
    assert.ok(!coll.push(p.clone(),.09,p.y));
    assert.ok(coll.push(p.clone(),.09,p.y+.6));
    for(const y of [bottom+.28,15.3,24]){
      const a=point(12.15+x*11,-12.4+z*11,y);
      const b=point(12.15,-12.4,y);
      const hit=ray(a,b.clone().sub(a).normalize());
      close(hit.distanceTo(b),9.43*Math.cos(Math.PI/64),.032);
    }
  }
  roof(-10.03,-5,133.82);
  roof(.23,5.58,133.284);
  roof(11.23,.73,131.55);
  // Lower levels project from the two upper corner setbacks.
  roof(16.94,16.83,122.04-(30-23)*(122.04-9.16)/28);
  roof(17.83,18.88,122.04-(30-7)*(122.04-9.16)/28);
});
// Coplanar joints used to flicker on these panels at walking distance.
assert.ok(reveals.some(d=>Math.abs(d)<.005)&&reveals.some(d=>d>.013&&d<.027));
console.log('[PASS] Yeouido Station offices, threshold, lift and rooftop');
