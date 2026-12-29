// node tests/busan-city-entry.mjs
// Walk up, turn under the awning and come down with either terrain profile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { settleArrival, canLeave } from '../src/arrival.js';
import { createWalking } from '../src/walking.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const id = 'civic-busan-city-hall';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(row => row.id === id);
assert.equal(catalog.meta.length, 1);
const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async path => (path.url ?? path) === 'data/landmarks-meta.json' ? Response.json(catalog) : local(path);
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const [site] = catalog.meta;
const collider = new ChunkCollider(), camera = createWalkCamera(collider);
const c = Math.cos(-59*Math.PI/180), s = Math.sin(-59*Math.PI/180);
const offset = (u,v,y=0) => new Vector3(c*u-s*v,y,s*u+c*v);
let overview = true;
function ground(x,z) {
  const u=c*(x-hall.x)+s*(z-hall.z), v=c*(z-hall.z)-s*(x-hall.x);
  return overview ? 31.45-.0475*v : 14.3+Math.max(0, Math.min(4.7, -.04-.022*u+Math.max(0,-u-87)*.077));
}
const lm = createLandmarkManager({scene:new Scene(), coll:collider, heightAt:ground, nearScale:()=>.6});
const hall = lm.get(id);
const floor = (x,z,y,step) => Math.max(ground(x,z), lm.platformAt(x,z,y,step));
const point = (u,v) => {
  const p=offset(u,v);
  p.x+=hall.x; p.z+=hall.z; p.y=floor(p.x,p.z);
  return p;
};
const noop=()=>{};
function walk(u,v,x,z) {
  const pos=point(u,v), goal=point(x,z), person=new Group();
  for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
  const state={pos,vy:0,yaw:0,camYaw:Math.atan2(pos.x-goal.x,pos.z-goal.z),walkPhase:0,onGround:true,mode:'walk'};
  const {updateWalk}=createWalking([collider,state,{},{},new Set(['KeyW']),new Vector3()],
    [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for (let i=0; i<580 && Math.hypot(pos.x-goal.x,pos.z-goal.z)>.057; ++i) {
    const y=pos.y;
    updateWalk(.05);
    assert.ok(state.onGround && Math.abs(y-pos.y)<.19 && Math.abs(pos.y-floor(pos.x,pos.z))<.15,'step at '+[u,v,x,z]);
  }
  assert.ok(pos.distanceTo(goal)<.095,'blocked '+[u,v,x,z]);
}
function sight(u,v,x,z,rise) {
  const aim=point(u,v);
  aim.y+=1.61;
  const lens=aim.clone().add(offset(x,z,rise));
  camera(lens,aim,1);
  const ray=new Raycaster(aim,lens.clone().sub(aim).normalize(),0,aim.distanceTo(lens)+.09);
  assert.equal(ray.intersectObject(hall.nearGroup,true).length,0,'camera intersects '+[u,v,x,z]);
}
try {
  let walks=0;
  for (overview of [true,false,true]) {
    for (let i=0; i<32; ++i) lm.update(point(5.5,40));
    await hall.nearPromise;
    hall.nearGroup.updateMatrixWorld(true);
    const foot=point(5.5,35.7);
    assert.ok(Math.abs(hall.y-ground(foot.x,foot.z))<.001);
    assert.equal(hall.detailParts.length,1);
    assert.equal(hall.detailParts[0].geometry.drawRange.count,Infinity);
    assert.equal(hall.footprints.length,site.coll.length);
    const target=point(0,0);
    settleArrival(collider,target,floor);
    assert.ok(canLeave(collider,target,floor));
    const v=c*(target.z-hall.z)-s*(target.x-hall.x);
    assert.ok(v>29.15 && v<29.4,'map arrival ended inside the glass');
    for (const u of [2.5,5.5,8.5]) {
      walk(u,40,u,29.4);
      walk(u,29.4,u,40);
      assert.ok(Math.abs(point(u,29.4).y-hall.y-.60)<.001);
      const door=point(u,28.78);
      assert.ok(collider.push(door,.35,door.y+.52));
      sight(u,31,0,2.4,3.85);
      walks+=2;
    }
    for (const u of [-16.3,27.4]) {
      walk(u,30.34,5.5,30.34);
      walk(5.5,30.34,u,30.34);
      walks+=2;
    }
    walk(-129,36,-129,26.65);
    walk(-129,26.65,-129,36);
    sight(-129,27.68,0,2.21,3.2);
    walks+=2;
    for (const u of [-6.5,1.5,9.5,17.5,-136.5,-121.5]) {
      const v=u< -100 ? 29.5 : 33.15, post=point(u,v);
      assert.ok(collider.push(post,.35,post.y+.52),'missing pier '+u);
      sight(u-1.6,v,4,0,.15);
    }
  }
  console.log(id,walks,'walks');
} finally {
  lm.dispose();
  restore();
}
