// The three island stretches share one draw. Preserve their world positions,
// winding and independent wall ownership as terrain and neighbours change.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { assemble, survey } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';
import { joinLine } from '../public/coast/line-view.js';

const origin = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url))).origin;
const scene = new THREE.Scene(), collider = new ChunkCollider(), game = {st:{mode:'fly'},streamer:{collider}};
let created = 0, disposed = 0;
const packets = [], freed = new Set();
globalThis.__koopRest = { discard(g) {
  assert.ok(!freed.has(g));
  freed.add(g);
  for (const a of [...Object.values(g.attributes),g.index]) {
    if (a.array.byteLength) a.array.buffer.transfer?.(0);
  }
} };
scene.addEventListener('childadded', ({child}) => {
  ++created;
  for (const v of [child.geometry, child.material]) v.addEventListener('dispose', () => ++disposed);
});
const builder = new URL('../src/props/scenery-kit.js',import.meta.url).href;
const pos = [[37.4769392,126.6114356],[37.4766217,126.6018494],[37.4722243,126.5989266],[37.471897,126.6047035]];
const live = new Map();
async function add(section, level) {
  const silo = section === 'silo';
  const [lat,lon] = silo ? [37.4764053,126.6079051] : pos[section];
  const site = {id:silo?'silo':'line',section,x:(lon-origin.lon)*origin.kx,z:(origin.lat-lat)*origin.kz,origin};
  const {points} = await survey(site);
  const {value: data} = await assemble(builder, site, points.map(([x,z])=>level+Math.sin(x/200)+Math.cos(z/300)));
  // The display takes the worker arrays. Compare against independent
  // numbers but the same wall identities after the transfer.
  assert.equal(data.side,THREE.DoubleSide);
  assert.equal(data.roughness,.76);
  const reference = { ...data, pos:data.pos.slice(), indices:data.indices.slice(),
    normals:data.normals.slice(), colors:data.colors.slice() };
  const remove = install(THREE, scene, game, site, data, joinLine);
  live.set(section, {site, data:reference, remove});
  packets.push(data);
  return remove;
}
function verify() {
  assert.equal(scene.children.length,1);
  assert.equal(2*created,disposed+2);
  const [m] = scene.children, {geometry:g} = m;
  const {position,normal,color} = g.attributes;
  let at=0, count=0, walls=0;
  assert.deepEqual(m.userData.sections,[...live.keys()]);
  if (live.size>1 && ArrayBuffer.prototype.transfer) for (const original of packets) {
    for (const a of [original.pos,original.normals,original.colors,original.indices]) {
      assert.equal(a.byteLength,0,'a joined draw retains its sources');
    }
  }
  for(const {site, data} of live.values()){
    const base=at/3;
    assert.deepEqual(normal.array.subarray(at,at+data.normals.length),data.normals);
    assert.deepEqual(color.array.subarray(at,at+data.colors.length),data.colors);
    for(const j of data.indices) assert.equal(g.index.getX(count++),j+base);
    for(let j=0;j<data.pos.length;j+=3) {
      const v=new THREE.Vector3().fromBufferAttribute(position,at/3);
      assert.ok(v.distanceTo(g.boundingSphere.center) <= g.boundingSphere.radius+.001);
      v.add(m.position);
      assert.ok(Math.abs(v.x-site.x-data.pos[j])<.0002);
      assert.ok(Math.abs(v.y-data.y-data.pos[j+1])<.0002);
      assert.ok(Math.abs(v.z-site.z-data.pos[j+2])<.0002);
      at+=3;
    }
    walls+=data.walls.length;
    assert.ok(data.walls.every(q=>collider.extra.includes(q)));
  }
  assert.equal(g.index.count,count);
  assert.equal(position.count*3,at);
  assert.equal(collider.extra.length,walls);
}

const left=await add(2,9);
verify();
const old=await add(1,14);
verify();
const far=await add(3,11);
verify();
// Failing to draw a new elevation must leave the previous frame intact.
const reject=()=>{ throw new Error('simulated renderer failure'); };
scene.addEventListener('childadded',reject);
await assert.rejects(add(1,17),/simulated renderer failure/);
scene.removeEventListener('childadded',reject);
verify();
const replacement=await add(1,18);
old(); old();
verify();
if (ArrayBuffer.prototype.transfer) assert.equal(packets[1].pos.byteLength,0,'superseded terrain');
const leaving={walls:new Map(),redraw:new Set()};
const before=created;
left(leaving); far(leaving);
live.delete(2); live.delete(3);
assert.equal(leaving.walls.size,1);
assert.equal(leaving.redraw.size,1);
for (const [owner, walls] of leaving.walls) owner.removeExtra(walls);
for (const redraw of leaving.redraw) redraw();
assert.equal(created,before+1);
verify();
// The first stretch to arrive has left. The surviving mesh must stay
// bit-identical even when a new neighbour arrives at another elevation.
const steady=scene.children[0].geometry.attributes.position.array.slice();
for (let i=0;i<8;i++) {
  const other=await add(i%2 ? 2 : 3,15+i);
  verify();
  other(); live.delete(i%2 ? 2 : 3);
  verify();
  assert.deepEqual(scene.children[0].geometry.attributes.position.array,steady);
}
replacement(); replacement();
live.delete(1);
// The silo uses a raised local origin, the tracks absolute heights.
// Verify both arrival orders. Either can outlive the original anchor.
for (const order of [[0,'silo'],['silo',0]]) {
  const a=await add(order[0],8);
  verify();
  const b=await add(order[1],2);
  verify();
  assert.equal(collider.solids.list.length,1);
  a(); live.delete(order[0]);
  verify();
  assert.equal(collider.solids.list.length,Number(order[1]==='silo'));
  b(); live.delete(order[1]);
  assert.equal(collider.solids.list.length,0);
}
assert.equal(scene.children.length,0);
assert.equal(collider.extra.length,0);
assert.equal(disposed,2*created);
assert.equal(freed.size,created);
if (ArrayBuffer.prototype.transfer) for (const data of packets) {
  for (const a of [data.pos,data.normals,data.colors,data.indices]) assert.equal(a.byteLength,0);
}
delete globalThis.__koopRest;
console.log('Joined island line, late terrain, one redraw per exit and full disposal passed');
