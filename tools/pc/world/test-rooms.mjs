// Exercise the actual page functions in an isolated scope, as Playwright
// does. A small set of section groups keeps the unit test off the asset pack.
import assert from 'node:assert/strict';
import * as THREE from '../../../src/three-ns.js';
import { installRooms, readRoom, roomMesh } from './rooms.mjs';

const browser = {};
const local = fn => Function('window','return ('+fn.toString()+')')(browser);
const game = browser.__game = { THREE, renderer:{render(){}}, camera:{}, scene:new THREE.Scene(),
  interact:{inside:false}, home:{active:true} };
const scene = new THREE.Scene(), group = new THREE.Group();
scene.add(group);
group.position.set(2005,1,-3993);
const material = new THREE.MeshBasicMaterial({color:0xeccd9b,side:THREE.DoubleSide});
function zone(y,visible) {
  const layer = new THREE.Group();
  layer.position.y = y;
  layer.visible = visible;
  layer.add(new THREE.Mesh(new THREE.BoxGeometry(),material));
  group.add(layer);
  return { group:layer };
}
const floors = [0,30].map(y=>({ ...zone(y,!y), rooms:[zone(y,!y),zone(y,!y)] }));
const bulb = new THREE.PointLight(0xffeedd,1,3);
floors[0].group.add(bulb);
game.home.room = { scene, built:{ group,layout:{floors} },lightsOn:true };
local(installRooms)();
const read = local(readRoom);
const sample = (serial,x=2)=>read([x,-4,serial]);
const foyer = await sample(0);
assert.equal(foyer.room.serial,1);
const first = await roomMesh(foyer);
assert.equal(first.readUInt32LE(4),72);
assert.equal(first.readUInt32LE(8),216);
assert.deepEqual(foyer.room.lights[0].slice(0,3),[5,1,7]);
bulb.intensity = 2;
const still = await sample(1);
assert.equal(still.mesh,undefined);
assert.equal(still.room.lights[0][6],2);
floors[0].rooms[1].group.visible=false;
const hall = await sample(1);
assert.equal(hall.room.serial,2);
assert.equal((await roomMesh(hall)).readUInt32LE(4),48);
assert.equal((await sample(2)).mesh,undefined);
for (const f of floors) for (const z of [f,...f.rooms]) z.group.visible=f===floors[1];
const up = await sample(2);
assert.equal(up.room.serial,3);
assert.deepEqual(up.room.lights,[]);
const upper = await roomMesh(up);
for (let i=0;i<72;i++) assert.equal(upper.readFloatLE(24+56*i),first.readFloatLE(24+56*i)+3000);
assert.deepEqual((await roomMesh(await sample(3,3))).readFloatLE(20),upper.readFloatLE(20)-100000);

// No forum layout in a shop. A partial range, mirrored first instance,
// per-instance colours, spare buffer capacity and repeated local indices.
game.home.active=false;
game.renderer.render(game.scene,game.camera);
assert.equal(await sample(4),null);
assert.equal(browser.__koopRoom.group,null);
game.interact.inside=true;
const shop = new THREE.Scene(), fittings = new THREE.Group();
const box = new THREE.BoxGeometry(), copies = 2400;
box.setDrawRange(0,12);
box.clearGroups();
box.addGroup(0,6,0);
box.addGroup(6,30,1);
const many = new THREE.InstancedMesh(box,[material,material],copies);
many.setMatrixAt(0,new THREE.Matrix4().makeScale(-1,1,1));
many.setColorAt(0,new THREE.Color(0,0,0));
fittings.add(many);
shop.add(fittings);
game.renderer.render(shop,game.camera);
const full = await sample(0);
assert.equal(full.compressed,true);
const bytes = await roomMesh(full);
assert.equal(bytes.readUInt32LE(4),copies*8);
assert.equal(bytes.readUInt32LE(8),copies*24);
assert.equal(bytes.readFloatLE(16+40),0);
assert.ok(bytes.readFloatLE(16+8*56+40)>0);
const index = new Uint32Array(bytes.buffer,bytes.byteOffset+16+copies*8*56,copies*24);
assert.deepEqual([...index.slice(0,3)],[0,1,2]);
assert.deepEqual([...index.slice(6,9)],[0,2,1]);
assert.equal(index[12],4);
assert.equal(index[24],8);
assert.equal((await sample(full.room.serial)).mesh,undefined);
await assert.rejects(roomMesh({mesh:full.mesh.slice(0,-12),compressed:true}));
await assert.rejects(roomMesh({mesh:foyer.mesh.slice(4)}));
console.log('[PASS] Visible foyer, hall, lift, lights, tile, exit and compressed shop instances');
