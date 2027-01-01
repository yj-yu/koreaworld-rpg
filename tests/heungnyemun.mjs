// Physical and visible Heungnyemun opening, including both approaches.
// node tests/heungnyemun.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Group, Mesh, Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { createWalking } from '../src/walking.js';

const root = new URL('../public/', import.meta.url), id = 'palace-gyeongbokgung';
const catalog = JSON.parse(fs.readFileSync(new URL('data/landmarks-meta.json', root)));
catalog.meta = catalog.meta.filter(o => o.id === id);
const bytes = fs.readFileSync(new URL(catalog.meta[0].glb, root));
const stats = verifyGlbBuffer(bytes);
assert.ok(stats.passed && stats.bytes <= 1203108 && stats.tris <= 99434, 'palace signature and budget');
const { Request, fetch } = globalThis;
globalThis.Request = class extends Request { constructor(u, o) { super(new URL(u, root), o); } };
globalThis.fetch = async request => {
  const u = typeof request === 'string' ? request : request.url;
  if (u.endsWith('landmarks-meta.json')) return Response.json(catalog);
  if (u.startsWith('blob:')) return fetch(request);
  if (u.endsWith(id + '.glb')) return new Response(bytes);
  if (u.includes('tex/palace-')) {
    const file = new URL('models/heroes/' + u.slice(u.indexOf('tex/palace-')), root);
    return new Response(fs.readFileSync(file), { headers: { 'content-type': 'image/jpeg' } });
  }
  throw Error('unexpected request ' + u);
};
globalThis.document = { baseURI: root.href, createElement: () => ({ getContext: () => ({
  fillRect(){}, createLinearGradient: () => ({ addColorStop(){} })
}) }) };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close(){} });
globalThis.ProgressEvent = class { constructor(t, d) { Object.assign(this, d); } };
globalThis.self = globalThis;
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const cameraColl = new ChunkCollider();
const lm = createLandmarkManager({ scene: new Scene(), heightAt, coll: cameraColl });
const entry = lm.get(id), angle = .03885, c = Math.cos(angle), s = Math.sin(angle);
// Upright from the named gate record in the game's palace frame, not the
// direction of Gwanghwamun or of the coincident lower roof polygons.
const X = entry.x + 12.01, Z = entry.z + 335.08;
const point = (u, v, y = 0) => new Vector3(X + c*u - s*v, y, Z + s*u + c*v);
await lm.ensureNear(entry);
lm.update({ x: X, z: Z });
const group = entry.nearGroup;
group.updateMatrixWorld(true);
assert.equal(group.children.length, 3);
const far = catalog.farShapes[id].filter(o => Math.abs(o[1] - 12) < 2 && Math.abs(o[3] - 335) < 2);
assert.deepEqual(far.map(o => o[0]).sort(), ['b','f'], 'only one far body and roof');

// Restrict the ray test to triangles near the gate. Do not depend on the
// order the palace was exported or the position/number of colliders.
const near = group.children.map(mesh => {
  const g = mesh.geometry.clone(), pos = g.attributes.position, a = g.index.array, keep = [];
  const vertex = new Vector3(), flags = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; ++i) {
    const {x,z} = vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    flags[i] = (x < X-22 ? 1 : x > X+22 ? 2 : 0) | (z < Z-22 ? 4 : z > Z+22 ? 8 : 0);
  }
  for (let j = 0; j < a.length; j += 3) {
    if (!(flags[a[j]] & flags[a[j+1]] & flags[a[j+2]])) keep.push(a[j],a[j+1],a[j+2]);
  }
  g.setIndex(keep);
  const local = new Mesh(g, mesh.material);
  local.matrixWorld.copy(mesh.matrixWorld);
  return local;
});
const ray = new Raycaster(), down = new Vector3(0,-1,0), north = new Vector3(s,0,-c);
const hits = (p, d, distance) => {
  ray.set(p, d); ray.far = distance;
  return ray.intersectObjects(near, false);
};
const height = (x, z, y, step, npc) => Math.max(heightAt(x, z), lm.platformAt(x, z, y, step, npc));
const landing = height(X, Z);
for (const u of [-.84,0,.84]) {
  assert.equal(hits(point(u,9,landing+1), north, 18).length, 0, 'visible passage');
}
for (const u of [-2.9,2.9]) assert.ok(hits(point(u,9,landing+1), north, 18).length, 'side leaves');
for (const v of [-7.49,-7.1,-6.71,-6.32,-5.93,-5.54,-5.15,0,5.15,5.54,5.93,6.32]) {
  const p = point(0,v,landing+1.4), floor = hits(p,down,4)[0];
  assert.ok(floor, 'missing stone surface ' + v);
  const y = Math.max(heightAt(p.x,p.z), floor.point.y);
  for (const npc of [false,true]) {
    assert.ok(Math.abs(height(p.x,p.z,heightAt(p.x,p.z),1.4,npc)-y) < .012, 'walking height ' + v);
  }
}
// The roofs on the two sides of the courtyard adjoin Heungnyemun.
// A ray beside either gallery used to pass through their entire seam.
for (const u of [-12,12,12.25]) {
  assert.ok(hits(point(u,9,landing+1.2), north, 18).length, 'open gallery seam ' + u);
}
// Night accents must be up against real panels, not the wider lower
// footprint of the storey below. Check in both directions.
const lights = near.find(o => o.material.name === 'Night_Emissive');
const { position } = lights.geometry.attributes, indices = lights.geometry.index.array;
const sides = new Set();
for (let j = 0; j < indices.length; j += 3) {
  const p = new Vector3();
  for (let i=0; i<3; ++i) p.add(new Vector3().fromBufferAttribute(position, indices[j+i]));
  p.divideScalar(3).applyMatrix4(lights.matrixWorld);
  const side = Math.sign((p.z-Z)*c - (p.x-X)*s);
  if (Math.abs(p.x-X) > 10 || Math.abs(p.z-Z) > 6) continue;
  sides.add(side);
  const backing = hits(p, north.clone().multiplyScalar(side), .09).some(h => h.object !== lights);
  assert.ok(backing, 'floating light');
}
assert.equal(sides.size, 2);
const coll = new ChunkCollider();
coll.addExtra(entry.footprints);
const noop = () => {};
let maxRise = 0;
function traverse(u, v, side, run, blocked = false) {
  const person = new Group(), pos = point(u,v);
  for (const k of ['la','ra','ll','rl']) person.userData[k] = new Group();
  pos.y = height(pos.x,pos.z);
  const st = { pos, vy: 0, yaw: Math.PI, walkPhase: 0, onGround: true, mode: 'walk' };
  const keys = new Set(['KeyW']);
  if (run) keys.add('ShiftLeft');
  const { updateWalk } = createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,height,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
  for (const dir of [-1,1]) {
    st.camYaw = (dir < 0 ? 0 : Math.PI) - angle + (side ? Math.PI/2 : 0);
    let progress;
    for (let i=0; i<450; ++i) {
      const y = pos.y;
      updateWalk(1/30);
      maxRise = Math.max(maxRise, Math.abs(pos.y-y));
      assert.ok(st.onGround && maxRise < .202, `excessive step at ${u},${v}, run=${run} step=${maxRise}`);
      const x = c*(pos.x-X) + s*(pos.z-Z), z = c*(pos.z-Z) - s*(pos.x-X);
      assert.ok(Math.abs(side ? z-v : x-u) < .02, 'lateral displacement');
      progress = side ? x : z;
      if (dir*progress >= (side ? u : v)) break;
    }
    if (blocked) {
      assert.ok(progress > 5.2 && progress < 5.5, 'closed leaf collision');
      return;
    }
    assert.ok(dir*progress >= (side ? u : v), 'blocked gate');
  }
}
for (const run of [false,true]) {
  for (const u of [-.84,0,.84]) traverse(u,9,false,run);
  for (const v of [-5.65,5.65]) traverse(5.2,v,true,run);
}
for (const u of [-2.9,2.9]) traverse(u,9,false,false,true);
// Follow the same approach as the live tour. Both walking directions
// must reach the top of the central passage without clipping its plinth.
for (const dir of [-1, 1]) {
  let y = heightAt(entry.x+15.5, entry.z+249+dir*10);
  for (let i=0; i<=80; ++i) {
    const v = dir*(10-i*.25), z = entry.z+249+v;
    const next = height(entry.x+15.5, z, y, 1.2, false);
    assert.ok(Math.abs(next-y)<.35, 'Geunjeongmun stair transition');
    if (Math.abs(v)<5) assert.ok(next>=entry.y+.33, 'walk above stone deck');
    y = next;
  }
}
// The approach starts less than one metre west of the boundary wall.
const fit = createWalkCamera(cameraColl);
const focus = new Vector3(entry.x-41, entry.y+1.5, entry.z+31);
const eye = focus.clone().add(new Vector3(6.7,-.8,.67));
fit(eye,focus,1/60);
assert.ok(eye.x < entry.x-40.2 && eye.x > focus.x, 'stay west of Gyeonghoeru wall');
focus.x -= 11;
eye.copy(focus).add(new Vector3(7,0,0));
fit(eye,focus,1/60);
assert.equal(eye.x,focus.x+7,'normal distance away from the wall');
lm.dispose();
console.log('Heungnyemun OK, max step', maxRise.toFixed(3), 'm');
