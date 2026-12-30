// Test with the game's local terrain only. A detailed window of 10 m
// terrain samples may also be supplied to compare the full approach.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import '../scripts/lib/world-static.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { createWalking } from '../src/walking.js';
import { columns, uecoWalk } from '../scripts/lib/ulsan/ueco-walk.mjs';

const id = 'civic-ulsan-ueco';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(e => e.id === id);
assert.equal(catalog.meta.length, 1);
const [site] = catalog.meta;
assert.deepEqual(site, uecoWalk(site), 'stale UECO platforms');
const c=.8713, s=.4908, a=Math.cos(8*Math.PI/180), b=Math.sin(8*Math.PI/180);
const point = (u,v,y=0) => new Vector3(c*u-s*v,y,s*u+c*v);
const stair = (t,w) => [-9.39+t*a-w*b,-72.72+t*b+w*a];
const survey = process.argv[2] && JSON.parse(readFileSync(process.argv[2]));
let heightAt;
if (survey) {
  assert.equal(survey.id,id);
  const xs=survey.points.map(p=>p[0]), zs=survey.points.map(p=>p[1]);
  const x0=Math.min(...xs), z0=Math.min(...zs);
  const nx=(Math.max(...xs)-x0)/10+1, nz=(Math.max(...zs)-z0)/10+1;
  const mesh = new Float32Array(nx*nz).fill(NaN), cover = new Uint8Array(nx*nz);
  for (const [x,z,h,k] of survey.points) {
    const i=(x-x0)/10+(z-z0)/10*nx;
    mesh[i]=h;
    cover[i]=k;
  }
  heightAt = (x,z) => sampleTri(mesh,nx,nz,x0,z0,10,x,z,cover);
} else {
  const dm=await offlineGround(189950,223000,22,14);
  const heights=Float32Array.from(dm,n=>n/10), cover=new Uint8Array(dm.length);
  heightAt=(x,z)=>sampleTri(heights,22,14,189950,223000,10,x,z,cover);
}
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = { createElement: () => ({getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({addColorStop() {}})
})}) };
const {createLandmarkManager} = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),heightAt,coll,hasTerrainAt:()=>true});
const e = lm.get(id);
function frame(p) {
  const x=p.x-e.x,z=p.z-e.z,r=c*c+s*s;
  return [(x*c+z*s)/r,(z*c-x*s)/r];
}
e.retryAt=Infinity;
lm.update({x:e.x,z:e.z});
const base=e.y;
assert.ok(e.demSynced && Number.isFinite(base));
if(!survey)assert.ok(Math.abs(base-88.758312)<.001,'offline entrance grade '+base);
const anchor = new Vector3(e.x,base,e.z);
const world = (u,v,y=0) => point(u,v,y).add(anchor);
const floor = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const ground = p => heightAt(p.x,p.z);
let maxToe=0, maxLip=0;
for (let i=0;i<=80;i++) {
  const heel=world(...stair(0,i*.05-2),-1.97), ramp=world(14+i*.1,-76.4,1.582);
  maxToe=Math.max(maxToe,Math.abs(heel.y-ground(heel)));
  maxLip=Math.max(maxLip,Math.abs(ramp.y-ground(ramp)));
}
assert.ok(maxToe<.13 && maxLip<.04,'UECO contact '+[maxToe,maxLip]);
// The whole deck must stay above the slope, including the eastern
// service end where the coarse hillside used to rise above the rail.
for(let u=-104;u<=84;u+=.5)for(let v=-68;v< -54.4;v+=.5)
  assert.ok(ground(world(u,v))<base+1.77,'slope intersects deck '+[u,v]);
const noop=()=>{};
let walks=0, peak=0;
function walk(start,finish,run,fps,fromGround,toGround=false) {
  const pos=world(...start), target=world(...finish), person=new Group();
  const len=target.distanceTo(pos), origin=pos.clone();
  const dx=(target.x-pos.x)/len, dz=(target.z-pos.z)/len;
  const yaw=Math.atan2(-dx,-dz);
  pos.y = fromGround ? ground(pos) : base+1.77;
  const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
  const keys=new Set(['KeyW']);
  if (run) keys.add('ShiftLeft');
  for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for (const back of [false,true]) {
    st.camYaw=yaw+(back?Math.PI:0);
    const goal=back?0:len;
    let along;
    for (let tick=0;tick<Math.ceil((len+2)*fps/(run?5:1.4));tick++) {
      const y=pos.y;
      updateWalk(1/fps);
      along=(pos.x-origin.x)*dx+(pos.z-origin.z)*dz;
      const across=(pos.x-origin.x)*dz-(pos.z-origin.z)*dx;
      peak=Math.max(peak,Math.abs(pos.y-y));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.201,'jump '+[start,frame(pos),pos.y-y]);
      assert.ok(Math.abs(across)<.05,'side push '+[start,frame(pos),across]);
      if (back ? along<=.001 : along>=len-.001) break;
    }
    assert.ok(Math.abs(goal-along)<.18,'blocked approach '+[start,frame(pos),goal,along]);
    // Descending the raw hillside keeps gravity until the foot settles.
    keys.delete('KeyW');
    for (let t=0;t<fps/3;t++) updateWalk(1/fps);
    keys.add('KeyW');
    const expected=(back ? fromGround : toGround) ? ground(pos) : base+1.77;
    assert.ok(Math.abs(pos.y-expected)<.012,'wrong landing '+[start,frame(pos),pos.y,expected]);
    walks++;
  }
}
for (const fps of [30,60]) for (const run of [false,true]) {
  // Approach the side stair along the contour from the venue side of
  // the road. Walking straight west from the foot leads down a steep hill.
  for (const t of [-1.75,-1.25,-.75]) walk(stair(t,-20),stair(t,0),run,fps,true,true);
  for (const d of [-1.42,-.7,0,.7,1.42]) walk(stair(-1.75,d),stair(10.6,d),run,fps,true);
  for (const x of [14.75,16.3,18,19.7,21.25]) walk([x,-90],[x,-65.25],run,fps,true);
  walk([1.25,-71.5],[1.25,-65.25],run,fps,false);
  walk([-100,-65.25],[81,-65.25],run,fps,false);
  for (const x of [-24,-12,0,12]) for (const off of [-.75,0,.75])
    walk([x+off,-65.25],[x+off,-61.43],run,fps,false);
}
const obstacles = [...columns.map(x=>[x,-58.25]),stair(3,-2),stair(7,2),
  [14,-73],[22,-72],[-24,-60.4],[44,-68],[3.8,-70],[-40,-68],[82,-54.4],[-8,-68.5,-1.97]];
for (const [u,v,h=1.77] of obstacles) {
  const p=world(u,v,h);
  assert.ok(coll.push(p,.35,p.y+.5),'free passage through '+[u,v]);
}

// Check the saved geometry at both detail settings. Quantized panels
// include thin tactile strips and nosings up to 33 mm above the floor.
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc = await io.read('public/'+site.glb);
const nodes = doc.getRoot().listNodes().filter(n=>n.getMesh());
assert.ok(nodes.length<=3, 'draw budget');
const node = nodes.find(n=>n.getName()===id+'_panel');
assert.equal(node.getExtras().everyDevice, true, 'keep close detail on mobile');
const prim = node.getMesh().listPrimitives()[0];
const positions = prim.getAttribute('POSITION');
// Cast in the game's vertical frame so the floor, placement and ground
// can disagree independently. A translated asset must still meet the stairs.
const matrix = new Matrix4().makeTranslation(0,site.yOff,0)
  .multiply(new Matrix4().fromArray(node.getWorldMatrix()));
const vertices = Array.from({length:positions.getCount()},(_,i) =>
  new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(matrix));
const index = prim.getIndices().getArray(), hit = new Vector3();
let samples = 0;
for (const count of [index.length, node.getExtras().standardCount]) {
  assert.ok(count>0 && count<=index.length && count%3===0);
  function cast(origin,dir) {
    const ray=new Ray(origin,dir.normalize());
    let dist=Infinity;
    for (let i=0;i<count;i+=3) {
      if (ray.intersectTriangle(vertices[index[i]],vertices[index[i+1]],vertices[index[i+2]],false,hit))
        dist = Math.min(dist, origin.distanceTo(hit));
    }
    samples++;
    return dist;
  }
  // The camera can start below the B1 lip or above it on the deck.
  // Include the terrain clamp that precedes the walking camera in main.
  function boom(u,v,dx,dz,pitch,y=ground(world(u,v))-base,open=false) {
    const foot=world(u,v,y), head=foot.clone();
    assert.ok(!coll.push(foot.clone(),.35,foot.y+.5),'blocked at '+[u,v]);
    head.y+=1.6;
    const eye=head.clone().addScaledVector(point(dx,dz).normalize(),7*Math.cos(pitch));
    eye.y=Math.max(eye.y+7*Math.sin(pitch),floor(eye.x,eye.z,foot.y,1.5)+.8);
    createWalkCamera(coll)(eye,head,1/30);
    const arm=eye.sub(head), d=arm.length(), gap=cast(head.sub(anchor),arm)-d;
    assert.ok(gap>.08 && (open ? d>6.99 : d<6.99), 'UECO camera '+[u,v,pitch,d,gap]);
  }
  for (const pitch of [-.6,.12,.28,.8]) {
    boom(-98,-69.5,0,1,pitch);
    boom(-110.33,-60.3,13.6,-6.9,pitch);
  }
  boom(-98,-69.5,0,1,1.45,undefined,true);
  boom(-98,-65.25,0,-1,.12,1.77,true);
  // The stair landing is past the lip. Keep the normal downhill view.
  const turn=8*Math.PI/180+.45;
  boom(...stair(4.32,1.42),Math.cos(turn),Math.sin(turn),.28,-.10,true);
  function check(u,v,h) {
    const p=world(u,v), floor=lm.platformAt(p.x,p.z,base,2,true)-base;
    const mesh=4.5-cast(point(u,v,4.5),new Vector3(0,-1,0));
    assert.ok(Math.abs(floor-h)<.002 && Math.abs(mesh-floor)<.038,
      'floor mismatch '+[u,v,floor,mesh,h]);
    assert.ok(ground(p)<base+floor+.002,'buried floor '+[u,v,ground(p),base+floor]);
  }
  for (const w of [-1.42,0,1.42]) {
    for (let i=0;i<22;i++) check(...stair(.34*(i+.5)+(i>=11 ? 1.18 : 0),w),1.77-.17*(22-i));
    check(...stair(4.32,w),-.10);
    check(...stair(9.71,w),1.77);
  }
  for (const u of [14.62,18,21.38]) for (let j=0;j<12;j++) {
    const t=(j+.5)/12;
    check(u,-76.4+8.4*t,1.582+.188*t);
  }
  for (const u of [-100,-86,-35,-24,-12,0,12,18,35,59,81]) check(u,-65.25,1.77);
  for (const u of columns) {
    const d=cast(point(u-1,-58.25,4.3),point(1,0));
    assert.ok(Math.abs(d-.77)<.01,'column mismatch '+[u,d]);
  }
  for (const u of [-24,-12,0,12]) {
    const d=cast(point(u,-64.5,3.5),point(0,1));
    assert.ok(Math.abs(d-3.59)<.01,'door mismatch '+[u,d]);
  }
  for (const u of [-111.5,-105,-83,-54,-35]) {
    const h=ground(world(u,-68))-base+.20;
    const d=cast(point(u,-69,h),point(0,1));
    assert.ok(Math.abs(d-1)<.11,'open basement '+[u,h,d]);
  }
  // The overview hides the lowest part of the west return. Probe the
  // deep side even when the detailed terrain isn't available in CI.
  for (const [u,y] of [[-111.6,-24.6],[-104,-22.3],[-96,-20.5],[-72,-15.4]]) {
    const d=cast(point(u,-69,y),point(0,1));
    assert.ok(Math.abs(d-1)<.11,'missing retaining wall '+[u,y,d]);
  }
  for (const t of [.03,.27,.53,.8,.97]) {
    const face=point(-112+6.9*t,-68+13.6*t,-24.6+5.65*t);
    const normal=point(13.6,-6.9).normalize();
    const d=cast(face.clone().sub(normal),normal);
    assert.ok(Math.abs(d-1)<.11,'open corner '+[t,d]);
  }
}
const minY=Math.min(...vertices.map(p=>p.y))-site.yOff;
assert.ok(minY>=-20 && minY<=0,'UECO model skirt '+minY);
lm.dispose();
console.log('UECO', {walks,obstacles:obstacles.length,samples,peak,maxToe,maxLip});
