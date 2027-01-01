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
import { suncheonPad } from '../scripts/lib/suncheon-terminal.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'terminal-suncheon', floor = 1.68;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
const prim=model.meshes[0].primitives[0];
assert.ok(model.accessors[prim.indices].count/3<=11636 && glb.length<=655360);
assert.ok(model.nodes[0].extras.standardCount>0 && model.nodes[0].extras.standardCount<model.accessors[prim.indices].count);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);
const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Suncheon override');


const frame = [45220,290490,17,17];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = suncheonPad();
assert.equal(new Set(suncheonPad()[3].map(([offset])=>offset)).size,26);
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[suncheonPad()]);
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y,c])=>[x+z*1e6,[y,c]])) : null;
const h = new Float32Array(105**2), cover = new Uint8Array(h.length);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // No raw DEM in source control. Default to two slopes either side of
  // the building, or pass the in-game 10 m pre-grade sample window.
  const [y,c] = source ? source.get(x0+10*i+(z0+10*j)*1e6) :
    [11.4+.11*(j-8)+.15*Math.max(0,8-i)-.09*Math.max(0,i-8),0];
  h[cell(i,j)] = y;
  cover[cell(i,j)] = c;
}
for (const [offset] of suncheonPad()[3]) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,h,cover,new Uint8Array(h.length),pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);


// Both doors really have openings. Aim the camera boom at a fixed pane,
// a pilaster and the open apron past the façade.
const doors=[[22.49,9.75,0,1,floor],[26.49,9.75,0,1,floor],[17.02,-7.6,0,-1,floor]];
const posts=[[18.39,10.03,0,1,floor],[21.44,10.02,0,1,floor]];
await checkCameras({[id]:{doors,posts,distance:2.21}});
const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface} = await approach(id,...frame);

const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees=JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles=blockYards({THREE}).siteEx(trees,origin);
for (const p of [[17.3,18],[24.5,15],[24.5,0],[19,-21],[-9,-23]]) {
  const [x,z]=world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-2),'yard on route '+p);
}

// Turn, wait and descend again in one run without resetting the position.
function visit(route,run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const path=route.map(p=>world(...p));
  const [start]=path;
  pos.set(start[0],surface(...start),start[1]);
  for(const [x,z] of path.slice(1).concat(path.slice(0,-1).reverse())) {
    const length = Math.hypot(x-pos.x,z-pos.z), speed = run?5:1.4;
    st.camYaw = Math.atan2(x-pos.x,z-pos.z)-Math.PI;
    keys.add('KeyW');
    if (run) keys.add('ShiftLeft');
    for (let dt=length/speed;dt>0;dt-=1/20) {
      const y=pos.y;
      updateWalk(Math.min(dt,1/20));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.195,'lost footing '+[x,z]);
    }
    keys.clear();
    for (let i=0;i<40;i++) updateWalk(1/20);
    assert.ok(st.onGround && Math.hypot(pos.x-x,pos.z-z)<.015 && Math.abs(pos.y-surface(x,z))<.001,
      'arrival and departure '+[x,z,pos.x,pos.y,pos.z]);
  }
}

// A through hall needs both camera directions in addition to the oblique
// exterior jamb checks. Sweep the actual boom, not just a point at the door.
function interiorCameras() {
  const c=Math.cos(e.ry), s=Math.sin(e.ry);
  let nearest=Infinity, count=0;
  for (const [u,v] of [[24.5,10.9],[24.5,6],[21.6,.2],[19,-5.2],[19,-9.9]]) {
    const [x,z]=world(u,v);
    const head=new THREE.Vector3(x,e.y+floor+1.6,z);
    for(const pitch of [.18,.65]) for(let k=0;k<8;k++) {
      const a=k*Math.PI/4, dx=Math.sin(a)*Math.cos(pitch), dz=Math.cos(a)*Math.cos(pitch);
      const eye=head.clone().addScaledVector(new THREE.Vector3(c*dx+s*dz,Math.sin(pitch),c*dz-s*dx),7);
      createWalkCamera(coll)(eye,head,1/30);
      const line=eye.sub(head), length=line.length();
      line.normalize();
      for(const far of [false,true]) {
        const hit=ray(u,1.5+floor+1.6,v,c*line.x-s*line.z,line.y,s*line.x+c*line.z,far);
        nearest=Math.min(nearest,hit-length);
        count++;
        assert.ok(length>.4&&hit-length>.08,'concourse camera '+[u,v,pitch,k,far,length,hit]);
      }
    }
  }
  console.log('walking camera',count,'rays on both ranges, minimum gap',nearest.toFixed(3));
}

// Stairs and the sloping side entrance, through the hall to the apron.
// Repeat after loading a different terrain and again on return.
for (const grid of [detail,offline,detail]) {
  const stats=load(grid,grid[8*nx+8]/10);
  interiorCameras();
  for (const dx of [-1.08,0,1.08]) {
    const front=24.5+dx, rear=19+dx;
    const through=[[front,10.88,floor],[front,7.06,floor],[rear,-4.88,floor],
      [rear,-10.4,floor],[rear,-16,1.63],[rear,-22.6,1.63],[rear,-25.7]];
    const stairs=[[front,20],[front,12.5,1.52],...through];
    const ramp=[[18.56+dx,20],[18.56+dx,11.42,floor],...through];
    for (const run of [false,true]) for(const route of [stairs,ramp]) {
      for(let i=1;i<route.length;i++) {
        walk(route[i-1],route[i],run);
        walk(route[i],route[i-1],run);
      }
      if (!dx) visit(route,run);
    }
    for(const [x,z] of through.slice(0,-1)) {
      citizen(x,z);
      for(const low of [false,true]) probe(x,z,low);
    }
    for (const low of [false,true]) {
      assert.ok(ray(front,1.5+floor+1.57,11.35,0,0,-1,low)>9,'blocked front');
      assert.ok(ray(rear,1.5+floor+1.57,-11.1,0,0,1,low)>8,'blocked rear');
      const fascia=ray(front,1.5+floor+.37,10.54,0,1,0,low);
      const canopy=ray(rear,1.5+floor+.37,-10.2,0,1,0,low);
      assert.ok(fascia>2.45&&fascia<2.55,'missing fascia '+fascia);
      assert.ok(canopy>3.38&&canopy<4.87,'missing vault '+canopy);
    }
    for(let i=0;i<2;i++) for(const d of [.022,.18,.34]) {
      const z=12.15+.36*i+d;
      citizen(front,z);
      for(const low of [false,true]) probe(front,z,low);
    }
    for(let i=1;i<=34;i++) {
      const x=18.56+dx, z=12.15+i*.17;
      citizen(x,z);
      for(const low of [false,true]) probe(x,z,low);
    }
  }
  for(const [u,v] of [[22.45,9.4],[26.33,9.4],[17.02,-7.4],[20.9,-7.4],[20.12,13.7],[17,14]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.31,e.y+floor+.45),'no jamb or rail '+[u,v]);
  }
  // The original two roof boxes used to reach all the way through the
  // new hall. Cover both sides of each doorway and the riser ends.
  for (const [u,v] of [[23.7,9.36],[24.95,4.6],[18.41,-7.4],[25.25,9.46]]) {
    const [x,z]=world(u,v);
    assert.ok(!coll.push({x,z},.35,e.y+floor+.5),'roof blocked the hall '+[u,v]);
  }
  for (const [u,v] of [[17,11.1],[28.18,11.64],[-10.8,-10.8],[20.55,-8.23]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.35,e.y+floor+.5),'unguarded ledge '+[u,v]);
  }
  // The row at the back of the hall must be supported, solid at the
  // observer's knee and out of the cross aisle, even in the short mesh.
  for(let i=0;i<6;i++) {
    const u=22.55+.647*i, [x,z]=world(u,-5.95);
    assert.ok(coll.push({x,z},.35,e.y+floor+.5),'chair '+i);
    for(const far of [false,true]) {
      const seat=ray(u,1.5+floor+1.1,-5.95,0,-1,0,far);
      assert.ok(seat>.6 && seat<.72,'seat height '+[i,seat]);
    }
  }
  for(const run of [false,true]) {
    walk([21.18,-5.12],[26.32,-5.12,floor],run);
    walk([26.32,-5.12],[21.18,-5.12,floor],run);
  }
  // Test both outside edges where the public surface meets the bays.
  for(const run of [false,true]) for(const z of [-12.2,-13,-14,-17,-20,-21.97,-23.18,-23.54]) {
    for(const [a,b] of [[-12.95,-9.75],[22.72,19.32]]) {
      walk([a,z],[b,z,1.63],run);
      walk([b,z],[a,z],run);
    }
  }
  for(const a of [-3.7,9.5]) {
    for(const z of [-13.1,-17.7,-22.9]) {
      const u=a+.235*(z+11.6), p=world(u,z);
      assert.ok(Math.abs(surface(...p)-e.y-1.63)<.012,'apron under coach '+p);
      assert.ok(coll.push({x:p[0],z:p[1]},.32,e.y+2),'coach missing '+p);
    }
  }
  console.log(id,grid===offline?'offline':'detailed',e.y,stats);
  assert.ok(stats.gap<.024 && stats.peak<.198 && stats.clear>2.65,JSON.stringify(stats));
}
lm.dispose();
