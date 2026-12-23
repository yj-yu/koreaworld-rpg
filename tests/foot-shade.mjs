import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { footShade } from '../public/npc/foot-shade.js';

const scene = new T.Scene(), sun = new T.DirectionalLight();
scene.add(sun);
sun.position.set(10,15,0);
const shade = footShade(T,scene), mesh = scene.getObjectByName('pedestrian-contact');
const geo = mesh.geometry, mat = mesh.material;
const {position:xyz,color} = geo.attributes;
const actor = {x:1,z:-2,_gy:6,hM:1.7}, player = {x:0,y:4,z:0};
const list = [actor,{...actor,ab:true},{...actor,kdT:1},{...actor,x:18},{...actor,_gy:null}];
assert.ok(!mesh.visible && !mesh.castShadow && !mat.depthWrite && mat.depthTest);
assert.equal(mat.map.image.data[3],0);
shade.update(list,player,true,false,0);
assert.ok(mesh.visible);
assert.equal(geo.drawRange.count,24);
assert.ok((xyz.getX(12)+xyz.getX(14))/2 < actor.x);
const opacity = color.getW(8), base = xyz.getY(8);
sun.position.x = -10;
shade.update(list,player,true,false,0);
assert.ok((xyz.getX(12)+xyz.getX(14))/2 > actor.x);
// Lift the listener only. Footprint stays on the paving and softens.
actor.buskLift = .1;
actor._gy += actor.buskLift;
shade.update(list,player,true,false,0);
assert.equal(xyz.getY(8),base);
assert.ok(color.getW(8) < opacity);
for (const [night,cloud] of [[true,0],[false,1]]) {
  shade.update(list,player,false,night,cloud);
  assert.equal(geo.drawRange.count,6);
}
const crowd = Array(150).fill(actor);
shade.update(crowd,player,true,false,0);
assert.equal(geo.drawRange.count,24*12);
shade.update(crowd,player,true,true,0);
assert.equal(geo.drawRange.count,24*6);
assert.equal(geo.attributes.position,xyz);
assert.equal(geo.attributes.color,color);
// Spare quads follow the shoes, not the sun or the camera. Measured
// positions are from a 1.70 m citizen before personal width scaling.
const walk = { x:0, z:0, _gy:2, _syT:2, hM:1.7, yaw:0, p:2/16, gaitMode:1 };
function pose(overrides) {
  shade.update([{...walk,...overrides}],player,false,false,1);
  if (!mesh.visible) return [];
  return Array.from({length:geo.drawRange.count/6},(_,i)=>{
    const k = i*4;
    return [(xyz.getX(k)+xyz.getX(k+2))/2,(xyz.getZ(k)+xyz.getZ(k+2))/2,color.getW(k)];
  });
}
const close = (p,x,z) => assert.ok(Math.hypot(p[0]-x,p[1]-z)<.03, p+' off shoe');
const rain = pose({soloCanopy:{x:.2,z:.3}});
assert.equal(rain.length,3);
assert.ok(rain[0][0]>0 && rain[0][1]>0 && rain[0][2]<opacity);
close(rain[1],.08,.19);
close(rain[2],-.11,-.44);
close(pose({yaw:Math.PI/2})[1],.19,-.08);
close(pose({_av:1})[1],.08,.34);
close(pose({gaitMode:0})[2],-.06,.17);
close(pose({fadeMode:0,fadeWeight:1})[2],-.06,.17);
assert.equal(pose({gaitMode:2}).length,2);
assert.equal(pose({gaitMode:2,p:7/16}).length,1,'between running contacts');
assert.equal(pose({gaitMode:2,p:9/16,_av:1}).length,1,'right heel still up');
assert.equal(pose({gaitMode:2,p:10/16,_av:1}).length,2);
for (const state of [{_syT:undefined},{_syT:2.16},{st:{trail:true}},{ch:{wy:[]}},{buskLift:.12},{x:8.1}])
  assert.equal(pose(state).length,1,'no detail on an uncertain surface or at range');
assert.equal(pose({_gy:null}).length,0);
for (const cloud of [0,1]) for (const count of [2,11,24,74]) {
  shade.update(Array(count).fill(walk),player,true,false,cloud);
  assert.ok(geo.drawRange.count<=48*6 && geo.drawRange.count>=(1+Math.min(count,23))*6);
  assert.equal(geo.attributes.position,xyz);
  assert.equal(xyz.count,48*4);
}
sun.castShadow = true;
shade.update(list,player,true,false,0);
assert.ok(mesh.visible && mat.opacity < 1);
assert.equal(geo.drawRange.count,12,'two contacts, no duplicate directional shadow');
sun.castShadow = false;
shade.update([],player,false,false,0);
assert.ok(!mesh.visible);
let freed = 0;
for (const obj of [mat,mat.map,geo]) obj.addEventListener('dispose',()=>freed++);
shade.dispose();
assert.equal(freed,3);
assert.equal(scene.children.length,1);
console.log('[PASS] Low detail foot contacts: direction, lift, night, weather, visibility, budget and cleanup');

const matrix = new T.Matrix4().makeRotationX(.25).setPosition(1,4,2);
const car = { parked:true, len:4.8, wid:1.87, slot:0, im:{instanceMatrix:{array:matrix.elements}} };
const cars = { parked:[car], agents:[] };
const contacts = footShade(T,scene,true,true);
const batch = scene.getObjectByName('pedestrian-contact');
contacts.update([],player,false,false,0,{traffic:cars});
assert.equal(batch.geometry.drawRange.count,12, 'a soft surround and a dark core between the tyres');
const pos = batch.geometry.attributes.position;
assert.ok(pos.getY(0) > pos.getY(2), 'shadow follows the vehicle pitch');
car.skid = { height:.4 };
contacts.update([],player,false,false,0,{traffic:cars});
assert.ok(!batch.visible);
car.skid = null;
cars.parked = Array(160).fill(car);
contacts.update(crowd,player,true,false,0,{traffic:cars});
assert.equal(batch.geometry.drawRange.count,batch.geometry.index.count);
contacts.dispose();

// The realistic people draw their own ground shade. Vehicles must keep this one beside them.
{
  const npc = readFileSync(new URL('../public/npc/npc.js',import.meta.url),'utf8');
  const at = npc.indexOf('footShade(THREE,scene'), gate = npc.slice(npc.lastIndexOf('if (',at),at);
  assert.ok(at > 0 && !/^if \([^\n]*ownShade/.test(gate), 'vehicles keep their ground shade with the realistic people');
}
