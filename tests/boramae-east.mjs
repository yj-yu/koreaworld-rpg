// Match the door, the setback and the actual landing surface of each
// building. The open frame on Nasan must remain open in the collision map.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pointInPoly } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['boramae-academy',{
    tile:'-10_16',index:66,center:[-4751.436,8350.85],floors:41,
    inward:[.000376,-1],landing:[-19.08,-3.49,141.9],
  }],
  ['boramae-oval',{
    tile:'-10_16',index:65,center:[-4766.144,8416.893],floors:37,
    address:[-4770,8438],inward:[.999869,-.01621],landing:[-1.68,-24.75,133],
  }],
  ['boramae-terrace',{
    tile:'-10_16',index:70,center:[-4674.952,8407.855],floors:36,
    address:[-4678,8418],inward:[.003718,-.999993],landing:[2.92,2.48,138],
  }],
]);

const {meta}=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
for(const {id,coll} of meta.filter(t=>sites.has(t.id))){
  const ground=coll[0];
  const tower=coll.find(t=>t.h>120 && t.low<60);
  // Check individual corners. Checking only the centre would allow a
  // support to hang over the cut-out beside a shop or off a rooftop.
  for(const part of coll){
    const bear=part.low===ground.h?ground:part.low===tower.h&&part.h-part.low>1?tower:null;
    if(!bear)continue;
    for(const p of part.pts)
      assert.ok(pointInPoly(...p,bear.pts.flat()),id+' unsupported at '+p);
  }
}

const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
for(const {center:[cx,cz]} of sites.values())
  assert.ok(!labels.some(([x,z])=>Math.hypot(cx-x,cz-z)<11),'duplicate elevation label');

await checkFittedTowers(sites,'-5_8',({site,roof,point,ray,coll,close})=>{
  const [,,,,X,Z]=site.pin;
  const [a,b]=site.inward;
  const dir=point(a,b,0).sub(point(0,0,0)).normalize();
  const entrance=point(0,0,0).set(X,heightAt(X,Z)+1.71,Z);
  // Compare both ends of the nameplate at the height of the actual door.
  const letters={66:6,65:5,70:3}[site.index];
  for(const sign of [-1,1]){
    const edge=entrance.clone().addScaledVector(dir,-4);
    edge.y=heightAt(X,Z)+3.73;
    edge.x+=dir.z*sign*(letters*.455-.12);
    edge.z-=dir.x*sign*(letters*.455-.12);
    close(edge.distanceTo(ray(edge,dir)),1.95,.067);
    edge.x+=dir.z*sign*.29;
    edge.z-=dir.x*sign*.29;
    assert.ok(edge.distanceTo(ray(edge,dir))>3,'end of nameplate');
  }
  for(const s of [-1,1]){
    const post=entrance.clone();
    post.x+=dir.z*5.92*s;
    post.z-=dir.x*5.92*s;
    const hit=ray(post,dir);
    assert.ok(hit.distanceTo(post)<1.19);
    assert.ok(coll.push(hit.clone().addScaledVector(dir,-.04),.31,hit.y),'entrance pier');
  }
  function face(x,z,y=47){
    const p=point(x,38,y);
    const hit=ray(p,point(x,0,y).sub(p).normalize());
    close(hit.distanceTo(p),38-z,.49);
    const out=point(x,z+.9,y),wall=point(x,z-.46,y);
    assert.ok(!coll.push(out,.2,out.y));
    assert.ok(coll.push(wall,.27,wall.y));
  }
  if(site.index===66){
    face(-19,19.52);
    face(8,19.52);
    face(-5,-6.24);
    roof(-5,5,20.9);
    roof(-5,-11,140.04);
    roof(7,-22,140.17);
    roof(-20,11,136.32);
  }else if(site.index===65){
    face(-7,-5.84);
    face(-7,-1.26,19);
    // Rim, horizontal beam and the opening immediately alongside it.
    roof(20.76,-24.75,132.54);
    roof(16.4,-24.75,132.35);
    roof(16.4,-23.67,125.68);
    roof(-2,-37,128.28);
    roof(-19,-49,24.21);
  }else{
    face(12,27.83);
    face(12,34.16,18);
    roof(3,14,133.62);
    roof(-5,19,131.06);
    roof(14,17,128.5);
    roof(-25,-2,24.78);
  }
});
console.log('[PASS] Boramae Academy, oval frame and terraced apartment lifts, doors and roofs');
