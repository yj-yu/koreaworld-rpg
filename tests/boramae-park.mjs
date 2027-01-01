// Check the park-facing profiles against render triangles, collision
// volumes and airborne landings, including the drop between both points.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['boramae-twin-wings',{
    tile:'-10_16',index:63,center:[-4824.7,8335.819],floors:49,
    inward:[-0.022238,-0.999753],landing:[11.19,9.72,163],
  }],
  ['boramae-arch',{
    tile:'-10_16',index:64,center:[-4840.911,8410.517],floors:32,
    inward:[-0.005191,-0.999987],landing:[-20.84,-2.1,118.4],
  }],
  ['boramae-omni',{
    tile:'-10_16',index:61,center:[-4794.554,8202.146],floors:29,
    inward:[-0.003881,-0.999992],landing:[6.29,-1.09,116],
  }],
  ['boramae-park-square',{
    tile:'-10_16',index:62,center:[-4806.694,8261.453],floors:25,
    inward:[0.000539,-1],landing:[-14.23,-0.5,101],
  }],
  ['boramae-construction-hall',{
    tile:'-10_16',index:67,center:[-4741.475,8255.625],floors:30,
    inward:[-1,-0.000216],landing:[0.62,2.16,126],
  }],
]);

const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
for(const {center:[cx,cz]} of sites.values())
  assert.ok(!labels.some(([x,z])=>Math.hypot(cx-x,cz-z)<11),'duplicate elevation label');

await checkFittedTowers(sites,'-5_8',({site,roof,point,ray,coll,close})=>{
  const [,,,,X,Z]=site.pin;
  const [a,b]=site.inward;
  const dir=point(a,b,0).sub(point(0,0,0)).normalize();
  const entrance=point(0,0,0).set(X,heightAt(X,Z)+1.71,Z);
  // On this slope the signs must track the canopy rather than the
  // ground under the centre of the high-rise. Check the width of the
  // location name and verify that an open approach remains below it.
  const letters={63:3,64:5,61:4,62:5,67:6}[site.index];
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
    post.x+=dir.z*5.98*s;
    post.z-=dir.x*5.98*s;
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
  if(site.index===63){
    face(-9,8.67);
    face(11.19,24.29);
    face(-28.92,24.29);
    const gap=point(-9,4,144);
    assert.ok(!coll.push(gap,.3,gap.y));
    roof(-9,4,135.753);
    roof(-9,0,138.362);
    roof(-28.92,13,157.88);
    roof(11,-6,161.93);
    roof(11,-1,161.52);
  }else if(site.index===64){
    face(-7,17.81);
    face(12,11.69);
    roof(0,13,108.85);
    roof(-5,0,113.27);
    roof(-5,2.5,112.97);
    roof(-7.195,17.5,110.91);
    roof(6.22,8.28,110.862);
  }else if(site.index===61){
    face(-1,22.75);
    face(-1,29.24,17);
    roof(-11,11,108.99);
    // Sample the stone lip outside the soft foliage.
    roof(-8.81,25.41,30.72);
    roof(-2,13,104.32);
    roof(3,12,108.04);
  }else if(site.index===62){
    face(0,21.52,22);
    face(0,18.63);
    face(0,16.92,87);
    roof(0,0,97.2);
    roof(0,11,96.76);
    roof(0,15,96.412);
    roof(-4,20,32.86);
  }else{
    face(0,20.01);
    face(0,21.64,15);
    roof(-11.25,1,122.28);
    roof(-2,-8.4,122.58);
    roof(28,2,22.04);
  }
});
console.log('Boramae park, five entrances, lift pads, circular roofs, terraces and Shervill notch');
