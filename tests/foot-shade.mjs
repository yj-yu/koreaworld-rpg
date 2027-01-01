import assert from 'node:assert/strict';
import * as T from 'three';
import { footShade } from '../public/npc/foot-shade.js';

// The shade under nearby vehicles. The people bring their own (public/people/ground.js).
const scene = new T.Scene(), sun = new T.DirectionalLight(), player = {x:0,y:4,z:0};
scene.add(sun);
const shade = footShade(T,scene), mesh = scene.getObjectByName('vehicle-contact');
const geo = mesh.geometry, mat = mesh.material, {position:xyz,color} = geo.attributes;
assert.ok(!mesh.visible && !mesh.castShadow && !mat.depthWrite && mat.depthTest);
assert.equal(mat.map.image.data[3],0);
shade.update(player,false,{});
assert.ok(!mesh.visible,'an empty street has none');

const matrix = new T.Matrix4().makeRotationX(.25).setPosition(1,4,2);
const car = { parked:true, len:4.8, wid:1.87, slot:0, im:{instanceMatrix:{array:matrix.elements}} };
const cars = { parked:[car], agents:[] }, game = { traffic:cars };
shade.update(player,false,game);
assert.ok(mesh.visible);
assert.equal(geo.drawRange.count,12,'a soft surround and a dark core between the tyres');
assert.ok(xyz.getY(0) > xyz.getY(2),'shadow follows the vehicle pitch');
assert.ok(color.getX(0) > color.getY(0) && color.getY(0) > color.getZ(0) && color.getW(0) > .4,'a neutral shade, not the blue of the material');
function checkUploads(quads) {
  for (const a of [xyz, color]) {
    const count = quads * 4 * a.itemSize;
    assert.deepEqual(a.updateRanges, count === a.array.length ? [] : [{start:0, count}]);
  }
}
checkUploads(2);
const near = color.getW(0);
shade.update({x:33,y:4,z:2},false,game);
assert.equal(geo.drawRange.count,6,'no core further away');
assert.ok(color.getW(0) < near);
checkUploads(1); // supersede a pending two-quad upload
for (const p of [{x:40,y:4,z:2},{x:0,y:20,z:0}]) { shade.update(p,false,game); assert.ok(!mesh.visible,'too far, or another level'); }
// Shadow maps already carry the broad penumbra.
assert.equal(mat.opacity,1);
sun.castShadow = true; shade.update(player,false,game); assert.ok(mat.opacity < 1); sun.castShadow = false;
// Without the second layer, the 32 x 32 footprint still has two tyre
// contacts on each side. Sample its positive half in model coordinates.
const alpha = (u,v) => mat.map.image.data[4*(64*Math.floor((1+v/.72)*16)+Math.floor((1+u/.92)*16))+3];
assert.ok(alpha(.44,.29) > 225 && alpha(.44,.29) > alpha(.44,0));
assert.ok(alpha(.91,.29) < 4 && alpha(.44,.71) < 4);
sun.castShadow = true;
shade.update({x:25.1,y:4,z:2},false,game);
assert.equal(geo.drawRange.count,6,'one footprint across the street');
const mid = color.getW(0);
shade.update({x:46,y:4,z:2},false,game);
assert.ok(mesh.visible && color.getW(0) < mid && color.getW(0) > .3,'the distant contact fades');
shade.update({x:60,y:4,z:2},false,game);
assert.ok(!mesh.visible);
const far = { ...car, im:{ instanceMatrix:{ array: new T.Matrix4().setPosition(42,4,2).elements } } };
shade.update(player,false,{traffic:{parked:Array(160).fill(far),agents:[car]}});
assert.equal(geo.drawRange.count,geo.index.count);
assert.ok(xyz.getX(0) < 4 && xyz.getX(8) > 40,'a nearby vehicle gets both layers before distant parking');
sun.castShadow = false;
car.skid = { height:.4 };
shade.update(player,false,game);
assert.ok(!mesh.visible,'not under a car in the air');
car.skid = null;
const own = new T.Object3D(), fleet = { root:own, currentSpec:{width:1.9,length:4.7} };
shade.update(player,false,{ fleet, st:{car:{}} });
assert.equal(geo.drawRange.count,12,'the car the player drives');
shade.update(player,false,{ fleet, st:{car:{vy:3}} });
assert.ok(!mesh.visible);
cars.parked = Array(160).fill(car);
shade.update(player,false,game);
assert.equal(geo.drawRange.count,geo.index.count,'a full car park stays within the batch');
assert.equal(geo.attributes.position,xyz);
checkUploads(geo.index.count / 6);
cars.parked = [car];
shade.update(player,false,game);
checkUploads(2);
shade.hide(); assert.ok(!mesh.visible);
let freed = 0;
for (const obj of [mat,mat.map,geo]) obj.addEventListener('dispose',()=>freed++);
shade.dispose();
assert.equal(freed,3);
assert.equal(scene.children.length,1);
console.log('[PASS] vehicle shade: pitch, distance, level, budget and cleanup');
