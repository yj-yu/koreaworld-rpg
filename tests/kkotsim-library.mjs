import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { make as blockYards } from '../public/props/block-yards.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { kkotsimPad } from '../scripts/lib/kkotsim-library.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'lib-jeonju-kkotsim', floor = .90;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
const prim=model.meshes[0].primitives[0];
assert.ok(model.accessors[prim.indices].count/3<=11070 && glb.length<=655360);
assert.ok(model.nodes[0].extras.standardCount>0 && model.nodes[0].extras.standardCount/3<=4627);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);

// The 5 by 7 entrance window shares one sky reflection. A single tint
// repeated across each pane used to break it at every mullion.
function checkReflection() {
  const start=28+glb.readUInt32LE(12);
  function channel(name) {
    const a=model.accessors[prim.attributes[name]], view=model.bufferViews[a.bufferView];
    return i=>start+(view.byteOffset||0)+(a.byteOffset||0)+view.byteStride*i;
  }
  const pos=channel('POSITION'), colour=channel('COLOR_0'), tex=channel('TEXCOORD_0');
  const [unit]=model.nodes[0].scale, joints=new Map();
  const count=model.accessors[prim.attributes.POSITION].count;
  for (let i=0;i<count;i++) {
    const u=glb[tex(i)], v=glb[tex(i)+1];
    if(u<64 || u>=192 || v>=64) continue;
    const x=unit*glb.readInt16LE(pos(i)), y=unit*glb.readInt16LE(pos(i)+2), z=unit*glb.readInt16LE(pos(i)+4);
    if(x<1.05 || x>10.25 || y<10.9 || y>21.87 || z< -12.33 || z> -12.18) continue;
    const key=Math.round(10*x)+1000*Math.round(10*y);
    const group=joints.get(key)||[];
    group.push(glb[colour(i)]);
    joints.set(key,group);
  }
  const tint=[...joints.values()], range=t=>Math.max(...t)-Math.min(...t);
  assert.ok(tint.length>=48,'missing curtain wall');
  assert.ok(range(tint.flat())>=85,'flat glazing');
  const drift=tint.reduce((s,g)=>s+range(g),0)/tint.length;
  assert.ok(drift<15,'repeated panes');
  console.log('glazing joints',tint.length,'mean tint difference',drift.toFixed(2));
}
checkReflection();

const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Kkotsim override');

const frame = [12800,193680,13,13];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = kkotsimPad();
assert.equal(new Set(kkotsimPad()[3].map(([offset])=>offset)).size,13);
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[kkotsimPad()]);
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y,c])=>[x+z*1e6,[y,c]])) : null;
const h = new Float32Array(105**2), cover = new Uint8Array(h.length);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // Use a synthetic slope in addition to the offline terrain, or pass
  // a 10 m pre-grade game sample. No raw DEM in source control.
  const [y,c] = source ? source.get(x0+10*i+(z0+10*j)*1e6) :
    [54.2-.9*(j-6)-.23*(i-6),0];
  h[cell(i,j)] = y;
  cover[cell(i,j)] = c;
}
for (const [offset] of kkotsimPad()[3]) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,h,cover,new Uint8Array(h.length),pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);

// Confirm that the fixed central pane and supports stop the actual camera.
// The two open passages are probed directly through the GLB below.
const doors=[[5.48,-12.52,0,-1,floor]];
const posts=[[2.06,-12.52,0,-1,floor],[8.65,-12.52,0,-1,floor],[9.89,-15.09,0,-1,floor],[.97,-15.09,0,-1,floor]];
await checkCameras({[id]:{doors,posts,distance:2.04}});
const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface}=await approach(id,...frame);

const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees=JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles=blockYards({THREE}).siteEx(trees,origin);
for (const p of [[4,-18],[6.88,-16],[8,-2.5],[18,-9.7],[28,-2]]) {
  const [x,z]=world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-1),'yard on route '+p);
}

// Turn, wait and descend again in one run without resetting the position.
function visit(route,run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const path=route.map(([u,v,h])=>[...world(u,v),h]);
  const [start]=path;
  pos.set(start[0],surface(...start),start[1]);
  for(const [x,z,h] of path.slice(1).concat(path.slice(0,-1).reverse())) {
    const length = Math.hypot(x-pos.x,z-pos.z), speed = run?5:1.4;
    st.camYaw = Math.atan2(x-pos.x,z-pos.z)-Math.PI;
    keys.add('KeyW');
    if (run) keys.add('ShiftLeft');
    for (let dt=length/speed;dt>0;dt-=1/20) {
      const y=pos.y;
      updateWalk(Math.min(dt,1/20));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.195,'lost footing '+[x,z,pos.x,pos.z,pos.y,y]);
    }
    keys.clear();
    for (let i=0;i<40;i++) updateWalk(1/20);
    assert.ok(st.onGround && Math.hypot(pos.x-x,pos.z-z)<.015 && Math.abs(pos.y-(h==null?heightAt(x,z):e.y+h))<.001,
      'arrival and departure '+[x,z,pos.x,pos.y,pos.z,pos.y-e.y,h]);
  }
}

// Sweep the camera boom behind the walking player, including below the
// gallery and on the landing. An isolated point cannot catch a clipped turn.
function interiorCameras() {
  let nearest=Infinity, count=0;
  const points=[[4.09,-13.41,.9],[6.88,-10,.9],[8,-2.5,.9],[20,-2.55,.9],
    [24.02,-9.71,.9],[18.01,-9.74,2.77],[4.11,-12.52,.9],[20.94,-9.8,1.92],
    [18.11,-8.43,2.94],[18.11,-6.4,3.96],[18.11,-2.48,4.64],[27.21,-2.25,4.64]];
  for (const [u,v,h] of points) {
    const [x,z]=world(u,v);
    const head=new THREE.Vector3(x,e.y+h+1.6,z);
    for(const pitch of [.16,.56]) for(let k=0;k<8;k++) {
      const a=k*Math.PI/4, dx=Math.sin(a)*Math.cos(pitch), dz=Math.cos(a)*Math.cos(pitch);
      const eye=head.clone().addScaledVector(new THREE.Vector3(dx,Math.sin(pitch),dz),7);
      createWalkCamera(coll)(eye,head,1/30);
      const line=eye.sub(head), length=line.length();
      line.normalize();
      for(const far of [false,true]) {
        const hit=ray(u,6.5+h+1.6,v,line.x,line.y,line.z,far);
        nearest=Math.min(nearest,hit-length);
        count++;
        assert.ok(length>.39&&hit-length>.08,'gallery camera '+[u,v,h,pitch,k,far,length,hit]);
      }
    }
  }
  console.log('camera rays at both ranges',count,'minimum gap',nearest.toFixed(3));
}

// Each route ascends both flights, turns on the gallery and exits on foot.
// A terrain replacement must move the walls, supports and camera together.
for (const grid of [detail,offline,detail]) {
  const [wx,wz]=world(0,0), sx=(wx-x0)/10, sz=(wz-z0)/10;
  const k=Math.floor(sz)*nx+Math.floor(sx), a=sx%1, b=sz%1;
  const y=((a+b-1)*grid[k+nx+1]+(1-a)*grid[k+nx]+(1-b)*grid[k+1])/10;
  assert.ok(a+b>1,'origin moved off the reference terrain triangle');
  const stats=load(grid,y);
  interiorCameras();
  for (const x of [4.09,6.88]) for(const dx of [-.44,0,.44]) {
    const u=x+dx;
    const route=[[u,-20.5],[u,-14.5,floor],[u,-2.41,floor],[24.03,-2.41,floor],
      [24.03,-9.71+dx,floor],[18.12+dx,-9.71+dx,2.77],
      [18.12+dx,-2.22,4.64],[28.03,-2.22,4.64]];
    for(const run of [false,true]) {
      visit(route,run);
      walk(route[0],route[1],run);
      walk(route[1],route[0],run);
      walk(route[4],route[5],run);
      walk(route[5],route[4],run);
      walk(route[5],route[6],run);
      walk(route[6],route[5],run);
    }
    for(const far of [false,true]) {
      assert.ok(ray(u,6.5+floor+1.56,-16.3,0,0,1,far)>9,'closed glass entrance');
      for(const v of [-15.69,-13.32]) {
        const h=ray(u,6.5+floor+.4,v,0,1,0,far);
        assert.ok(v<-15.16 ? h>5 : h>2.8 && h<3,'porch '+h);
      }
      for(let i=0;i<11;i++) {
        probe(22.64-.32*i,-9.71+dx,far);
        probe(18.12+dx,-8.44+.32*i,far);
      }
      for (const v of [-16.03,-15.5,-13,-12,-9,-7,-3,-1.2]) probe(u,v,far);
    }
    for(let i=0;i<82;i++) citizen(u,-18+.2*i);
    for(let i=0;i<=109;i++) citizen(4+i*.19,-2.41);
  }
  for(const run of [false,true]) {
    walk([-7.4,-15.67],[32.42,-15.67,floor],run);
    walk([32.42,-15.67],[-7.4,-15.67,floor],run);
  }
  for(const [u,v,h] of [[19.281,-9.71,2.77],[19.279,-9.71,2.77],
    [18.12,-5.081,4.64],[18.12,-5.079,4.64]]) {
    const [x,z]=world(u,v);
    assert.ok(Math.abs(surface(x,z,e.y+h)-e.y-h)<.002,'flight end '+[u,v,h]);
  }
  for(const [u,v,h] of [[1,-14,.9],[2.44,-12.5,.9],[8.6,-12.5,.9],
    [22.62,-6.47,.9],[23.33,-5.06,4.64],[20.43,-8.63,2.26],
    [19.21,-6.66,3.85],[16.81,-2.18,4.64]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.31,e.y+h+.45),'missing jamb or rail '+[u,v]);
  }
  for(const [u,v,h] of [[18,-2.3,.9],[18,-2.3,4.64],[20.4,-2.32,.9],
    [29,-2.23,4.64],[26,-8,.9],[26,-2.5,.9],[23.94,-9.73,.9]]) {
    const [x,z]=world(u,v);
    assert.ok(!coll.push({x,z},.35,e.y+h+.5),'blocked landing '+[u,v,h]);
    assert.ok(Math.abs(surface(x,z,e.y+h)-e.y-h)<.02,'wrong level '+[u,v,h]);
    for (const far of [false,true]) {
      const leg=ray(u,6.5+h+.2,v,0,-1,0,far);
      assert.ok(Math.abs(leg-.2)<.016,'floor gap '+[u,v,h,leg]);
      const clearance=.2+ray(u,6.5+h+.2,v,0,1,0,far);
      assert.ok(clearance>3.1,'low ceiling '+[u,v,h,clearance]);
    }
  }
  console.log(id,grid===offline?'offline':'detailed',e.y,stats);
  assert.ok(stats.gap<.024 && stats.peak<.198 && stats.clear>2.6,JSON.stringify(stats));
}
lm.dispose();
