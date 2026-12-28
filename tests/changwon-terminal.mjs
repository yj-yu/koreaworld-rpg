// Walk the real Changwon GLB's approach and 13 boarding islands in both
// directions with the production controller and collider, without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { terminalGrade } from '../scripts/lib/changwon/grade-terminal.mjs';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { bayCentres, terminalWalk } from '../scripts/lib/changwon/busterm-walk.mjs';

const id = 'terminal-changwon';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(e => e.id === id);
assert.equal(catalog.meta.length, 1);
const [site] = catalog.meta;
assert.deepEqual(site, terminalWalk(site), 'stale terminal platforms');
const base = WORLD_STATIC.landmarkDemY[id];
assert.equal(base,2.9);
const {cfg:{pads}} = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const graded = pads.filter(([x,z,q]) => x===146 && z===258 && q===5941);
assert.equal(graded.length,1,'missing or duplicate terminal pad');
const [pad] = graded;
assert.equal(pad[4],1,'ignore fixed heights without the DEM');
assert.equal(pad[7],base);
// A local ungraded 10 m survey can additionally check the generator and
// every outer seam. The committed profile covers all movement tests itself.
const survey = process.argv[2] && JSON.parse(readFileSync(process.argv[2]));
if (survey) assert.deepEqual(terminalGrade(survey),pad);
const mesh = new Float32Array(105*105).fill(NaN);
const cover = new Uint8Array(mesh.length);
if (survey) for (const [x,z,y,k] of survey.points) {
  const i = (z-257980)/10*105+(x-145980)/10;
  mesh[i]=y;
  cover[i]=k;
}
const natural = survey && mesh.slice();
const noDem = new Uint8Array(mesh.length);
for (const height of [1,31]) {
  const overview = new Float32Array(mesh.length).fill(height);
  terracePads(146,258,overview,cover,noDem.fill(1),graded);
  assert.ok(overview.every(y => y===height),'overview terrain changed');
}
terracePads(146,258,mesh,cover,noDem.fill(0),pads);
let seam = 0;
for (const [offset,rise] of pad[3]) {
  const i = pad[2]+offset;
  assert.ok(Math.abs(mesh[i]-base-rise/10)<.001,'wrong grade at '+i);
  for (const j of [i-1,i+1,i-105,i+105]) {
    if (!survey && !Number.isFinite(mesh[j])) continue;
    seam = Math.max(seam,Math.abs(mesh[i]-mesh[j]));
  }
}
assert.ok(seam<1.001,'terrain step '+seam);
const sample = (grid,x,z) => sampleTri(grid,105,105,145980,257980,10,x,z,cover);
const heightAt = (x,z) => sample(mesh,x,z);
if (survey?.houses) for (const {pts} of survey.houses) for (const [x,z] of pts) {
  if (Math.hypot(x-survey.x,z-survey.z)>145) continue;
  assert.ok(Math.abs(sample(natural,x,z)-heightAt(x,z))<.04,'neighbouring building '+[x,z]);
}
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = { createElement: () => ({getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({addColorStop() {}})
})}) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene: new Scene(), heightAt, coll});
const e = lm.get(id);
assert.equal(e.y, base);
const yaw = 34*Math.PI/180, s = Math.sin(yaw), c = Math.cos(yaw);
const local = (u, v, y = 0) => new Vector3(c*u-s*v, y, s*u+c*v);
const anchor = new Vector3(e.x,e.y,e.z);
const world = (u,v,h = 0) => local(u,v,h).add(anchor);
const frame = p => [(p.x-e.x)*c + (p.z-e.z)*s, (p.z-e.z)*c - (p.x-e.x)*s];
const floor = (x,z,y,step) => Math.max(heightAt(x,z), lm.platformAt(x,z,y,step));
const ground = (u,v) => {
  const p = world(u,v);
  return heightAt(p.x,p.z);
};
assert.ok(Math.abs(ground(0,0)-base)<.001,'terminal datum');
for (const [l,r,v] of [[-20,24,14.56],[-28.6,32.6,12.4],[-36,43,-17.4],[-34,41,-25]])
  for (let u=l; u<=r; u+=.125) assert.ok(Math.abs(ground(u,v)-base)<.001,'buried or floating '+[u,v]);

// Check both carriageways abreast of the stairs and boarding apron. Measure
// the crossfall from kerb to kerb and the running grade along the centre.
let grade = 0, camber = 0;
for (const [lo,hi,w,at] of [
  [-38,40,13,(u,d) => ground(u,76.647+.04039*u+d)],
  [-35,38,7,(v,d) => ground(-73.03+.01545*v+d,v)]
]) for (let k=lo; k<hi; k+=.5) {
  grade = Math.max(grade,Math.abs(at(k,0)-at(k+.5,0))*2);
  camber = Math.max(camber,Math.abs(at(k,w)-at(k,-w))/(2*w));
}
assert.ok(grade<.055 && camber<.04, 'adjacent roads '+[grade,camber]);
const noop = () => {};
let walks = 0, peak = 0, faces = 0;
function traverse(u,v,du,dv,distance,run,fps,onDeck,wall,bike=false) {
  const start = onDeck ? 1.02 : ground(u,v)-base;
  const pos = world(u,v,start), person = new Group();
  for (const joint of ['la','ra','ll','rl']) person.userData[joint] = new Group();
  const heading = Math.atan2(-du,-dv) - yaw;
  const st = {bike,pos,vy:0,yaw:heading,walkPhase:0,onGround:true,mode:'walk',camYaw:heading};
  const keys = new Set(['KeyW']);
  if (run) keys.add('ShiftLeft');
  const { updateWalk } = createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
  for (const back of [false, true]) {
    st.camYaw = heading + (back ? Math.PI : 0);
    const stop = back ? 0 : distance;
    let along, across;
    for (let tick=0; tick<Math.ceil((distance+2)*fps/(run ? 5 : 1.4)); tick++) {
      const y = pos.y;
      const [cu,cv] = frame(pos);
      const left = Math.abs(stop - ((cu-u)*du+(cv-v)*dv));
      updateWalk(bike ? Math.min(1/fps,left/10.5) : 1/fps);
      const [x,z] = frame(pos);
      along = (x-u)*du+(z-v)*dv;
      across = (x-u)*dv-(z-v)*du;
      const step = Math.abs(pos.y-y);
      peak = Math.max(peak, step);
      assert.ok(st.onGround && step < .201, 'discontinuous floor '+[u,v,x,z,y,pos.y]);
      assert.ok(Math.abs(across) < .06, 'sideways push '+[u,v,x,z,across]);
      if (back ? along <= stop+.001 : along >= stop-.001) break;
    }
    if (wall != null) {
      // The capsule should stop one radius before the real vertical face.
      assert.ok(Math.abs(wall-.35-along)<.065, 'wrong kerb '+[u,v,along,wall]);
      assert.ok(Math.abs(pos.y-heightAt(pos.x,pos.z))<.015, 'climbed a side wall');
      faces++;
      return;
    }
    assert.ok(Math.abs(along-stop)<.18, 'blocked approach '+[u,v,along,stop]);
    const expected = back && !onDeck ? heightAt(pos.x,pos.z) : base+1.02;
    assert.ok(Math.abs(pos.y-expected)<.015, 'wrong deck '+[u,v,pos.y]);
    walks++;
  }
}
for (const fps of [30,60]) for (const run of [false,true]) {
  for (const u of [-.5,4.5]) for (const side of [-.8,0,.8])
    traverse(u+side,64,0,-1,55.75,run,fps,false);
  for (const u of bayCentres) for (const side of [-.23,0,.23])
    traverse(u+side,-39,0,1,24.25,run,fps,false);
  traverse(-35.45,-14.75,1,0,77.9,run,fps,true);
  for (const u of bayCentres.slice(2,11).filter((_,i)=>i%2===0))
    traverse(u,-14.75,0,1,2.7,run,fps,true);
}

for (const u of [-.5,4.5]) for (const x of [-.6,0,.6])
  traverse(u+x,64,0,-1,55.75,true,20,false,null,true);

// The outer two lines of the six-step flight are still usable. Beside it
// the stone plinth rises by 1.02 m and a player should walk round the end.
for (const u of [-19.8,23.5]) traverse(u,16,0,-1,5.5,true,30,false);
for (const run of [false,true]) {
  for (const u of [-26,-21,25,31]) traverse(u,16,0,-1,6,run,30,false,3.6);
  for (const [u,v,dx,dz] of [[-38,-14.75,1,0],[45,-14.75,-1,0],
    [-31,-9,0,-1],[34,-9,0,-1],[-22,13.08,1,0],[26,13.08,-1,0]])
    traverse(u,v,dx,dz,3,run,30,false,2);
  for (const x of bayCentres) for (const side of [-1,1])
    traverse(x+side*2,-19.7,-side,0,2,run,30,false,1.2);
}

// Confirm actual blocking for every column, lamp, sign support, bench,
// rail and the closed hall. Check the faces of all posts in the GLB below.
const posts = [[-4.6,12.3,.17],[8.6,12.3,.17],[-24,14.07,.07],[28,14.07,.07]];
for (let i=0; i<9; i++) posts.push([-18+i*5,8.9,.30],[-34+i*9.4,-17.9,.30]);
const obstacles = [[4.5,7.68],...posts];
for (const [i,x] of bayCentres.entries()) {
  obstacles.push([x-.745,-17.35]);
  if (i) {
    const mid = (x+bayCentres[i-1])/2;
    obstacles.push([mid,-12.6],[mid,-17.26]);
  }
}
for (const [u,v] of obstacles) {
  const p = world(u,v,1.02);
  assert.ok(coll.push(p,.35,p.y+.5), 'missing obstacle '+[u,v]);
}

// Measure the actual triangles of both draw ranges, including reduced quality.
// Start below the entrance canopy to pick the tread under the avatar.
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc = await io.read('public/'+site.glb);
const node = doc.getRoot().listNodes().find(n=>n.getName()===id+'_panel');
const prim = node.getMesh().listPrimitives()[0];
const positions = prim.getAttribute('POSITION');
const matrix = new Matrix4().fromArray(node.getWorldMatrix());
const vertices = Array.from({length:positions.getCount()},(_,i) =>
  new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(matrix));
const index = prim.getIndices().getArray(), hit = new Vector3();
let samples = 0;
for (const count of [index.length, node.getExtras().standardCount]) {
  function check(u,v,expected) {
    const p = world(u,v), y = lm.platformAt(p.x,p.z,base,1.2,true)-base;
    const ray = new Ray(local(u,v,2),new Vector3(0,-1,0));
    let h = -Infinity;
    for (let i=0;i<count;i+=3) {
      if (ray.intersectTriangle(vertices[index[i]],vertices[index[i+1]],vertices[index[i+2]],false,hit))
        h = Math.max(h, hit.y + site.yOff);
    }
    assert.ok(Math.abs(y-expected)<.002 && Math.abs(h-y)<.025,'walk mesh mismatch '+[u,v,y,h,expected]);
    samples++;
  }
  for (const [u,v,width] of posts) {
    const ray = new Ray(local(u+.6,v,1.7),local(-1,0));
    let entry = Infinity;
    for (let i=0;i<count;i+=3) {
      if (ray.intersectTriangle(vertices[index[i]],vertices[index[i+1]],vertices[index[i+2]],false,hit))
        entry = Math.min(entry,hit.distanceTo(ray.origin));
    }
    assert.ok(Math.abs(.6-entry-width)<.008,'column mesh mismatch '+[u,v,width,entry]);
    samples++;
  }
  for (let i=0;i<6;i++) check(.6,12.4+(i+.5)*.36,1.02-(i+1)*.17);
  check(1,10.52,1.02);
  check(0,-14.75,1.02);
  for (const u of bayCentres) for (const t of [.16,.46,.86])
    check(u, -25+7.6*t, .19+.78*t);
}
// The walking camera uses a different wall list. Check it against the
// actual hall, frontage columns and projecting roof. An unobstructed shot
// above the stair must retain the requested seven-metre distance.
for (const [u,v,du,dv,pitch,open] of [
  [-.5,8.25,0,-1,.28],[4.5,8.25,0,-1,.28],[2.3,-12.25,0,1,.28],
  [0,8.95,-1,0,.28],[-13,8.25,0,1,.8],[-.5,8.25,0,1,.38],[-.5,10.2,0,1,.28,true],
]) {
  const target = world(u,v,1.02+1.6), d = 7*Math.cos(pitch);
  const eye = target.clone().add(local(du*d,dv*d,7*Math.sin(pitch)));
  createWalkCamera(coll)(eye,target,1/30);
  const dir = eye.clone().sub(target), reach = dir.length();
  const ray = new Ray(local(u,v,1.02+1.6-site.yOff),dir.normalize());
  let first = Infinity;
  for (let i=0;i<index.length;i+=3) {
    if (ray.intersectTriangle(vertices[index[i]],vertices[index[i+1]],vertices[index[i+2]],false,hit))
      first = Math.min(first,hit.distanceTo(ray.origin));
  }
  assert.ok(reach < first && (open ? reach > 6.99 : first < 7), 'camera obstruction '+[u,v,reach,first]);
}
lm.dispose();
console.log('Changwon terminal', walks, 'traversals,', faces, 'vertical faces, 7 camera rays,', obstacles.length, 'obstacles,', samples, 'mesh samples', {peak,seam,grade,camber});
