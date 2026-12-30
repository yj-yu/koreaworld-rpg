// Walk up from the patterned court, across both links and back down.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { createWalking } from '../src/walking.js';
import { Group, Vector3 } from 'three';
import { factorySite } from '../scripts/gen-seongsu-yeonbang.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkShopSigns } from './helpers/fitted-towers.mjs';
import { planChunkSigns, setSignBrands } from '../src/signs.js';
import { pointInPoly } from '../src/streamer.js';
import { visitLandmark, landmarkRay, file } from './helpers/landmark-visit.mjs';

const id = 'seongsu-yeonbang';
const tag = '13_5';
const site = factorySite(), { x, z, dem, p } = site;
const { far, mesh, glb, stats, coll, manager, loadRoads, paving, data, built } = await visitLandmark({
  id, x, z, dem, tag, gu: '성동구', name: '성수연방', english: 'Seongsu Yeonbang',
  triangles: 19500, kib: 950, atlas: [512, 256],
});
assert.ok(far.length === 2);
const { geometry, material } = mesh;
assert.equal(material.map.source, material.emissiveMap.source);
const geometryBytes = Object.values(geometry.attributes).reduce((sum, a) => sum + a.array.byteLength,
  geometry.index.array.byteLength);
let bytes = geometryBytes;
for (let { w, h } of stats.textures) {
  for (;;) {
    bytes += w * h * 4;
    if (w === 1 && h === 1) break;
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
  }
}
assert.ok(bytes < 2e6, 'mesh and RGBA atlas with mip levels, bytes ' + bytes);
console.log('Geometry and shared atlas bytes', geometryBytes, bytes);

const parcels = [site.east,site.south,site.annex,p];
const bodies = parcels.map(poly=>{
  const b = built.coll.find(b=>b.pts && b.pts[0]===poly[0][0] && b.pts[1]===poly[0][1]);
  assert.ok(b);
  assert.deepEqual(Array.from(b.pts),poly.flat());
  return b;
});
assert.deepEqual(bodies.map(b=>b.open), [false,true,true,false]);
const [dx,dz] = p[2].map((v,i)=>v-p[3][i]);
const c = dx/Math.hypot(dx,dz), s = dz/Math.hypot(dx,dz);
const at = (u,h,v) => new Vector3(p[3][0] + u*c - v*s - x,h,p[3][1] + u*s + v*c - z);
const down = new Vector3(0,-1,0);
const noop = () => {};
const aim = ([u,v]) => at(u,0,v).add(new Vector3(x,0,z));
const floorAt = (u,v,y,step) => Math.max(heightAt(u,v), manager.platformAt(u,v,y,step),
  coll.surfaceAt(u,v,y,step));
const ray = landmarkRay(mesh);
// A clear path for the feet did not keep the camera out of the next
// flight. Aim back at the player through the actual factory triangles.
{
  const origin=new Vector3(x,dem,z);
  function sight(u,v,h,du,dv,pitch=.28,fit=createWalkCamera(coll)){
    const head=at(u,h+1.6,v).add(origin);
    const d=7*Math.cos(pitch);
    const eye=head.clone().add(new Vector3((c*du-s*dv)*d,7*Math.sin(pitch),(s*du+c*dv)*d));
    fit(eye,head,1/20);
    const arm=head.clone().sub(eye),length=arm.length();
    const hit=ray(eye.sub(origin),arm.normalize(),length);
    assert.ok(!hit,'obstructed view '+[u,v,h,du,dv,pitch,length,hit?.distance]);
    return length;
  }
  // Also press against each rail. Use the same radius and sampling
  // height as the live walk, so the camera follows the corrected feet.
  let shortest=Infinity;
  for(const lane of [2.55,2.77,2.98,3.16,3.39])for(const dir of [1,-1]){
    const fit=createWalkCamera(coll);
    for(let i=0;i<25;i++){
      const n=dir>0?24-i:i;
      const u=8.82+(n+.5)*.288,h=.128+(n+1)*(4.68-.128)/25;
      const feet=aim([u,lane]),before=feet.clone();
      coll.push(feet,.35,dem+h+.5);
      const shift=feet.sub(before);
      const v=lane+shift.z*c-shift.x*s;
      if (lane===2.77||lane===3.16)assert.equal(v,lane);
      else assert.ok(v>=2.64&&v<=3.32,'inside the rails '+[n,lane,v]);
      const length=sight(u+shift.x*c+shift.z*s,v,h,dir,0,.28,fit);
      shortest=Math.min(shortest,length);
      assert.ok(length>2.5,'keep room behind the walker '+[n,v,dir,length]);
    }
  }
  console.log('Shortest camera arm on the stairs',shortest);
  // Both bridges, the lower girder and a clear view across the court.
  for(const u of [3.13,21.66,2.33]){
    const point=aim([u,7.4]);
    const h=heightAt(point.x,point.z)-dem+.033;
    const length=sight(u,7.4,h,0,1,.8);
    assert.ok(length>2.5 && length<4.25,'underpass '+[u,length]);
  }
  assert.ok(sight(7.71,7.4,.1,0,1,.8)<6,'tree canopy');
  assert.ok(sight(7.71,7.4,.1,1,0,.28)>6.99,'open courtyard');
  assert.ok(sight(21.7,-4.525,11.94,-1,0)<.8,'greenhouse gable');
  assert.ok(sight(7.4,1.06,4.68,1,0)<6.57,'upper gallery');
}

// Reserve the front of every worker sign, in branded and unbranded modes.
{
  const shops=JSON.parse(file('chunks/s_'+tag+'.json'));
  const {brands}=JSON.parse(file('data/sign-brands.json'));
  const {matrixWorld,geometry}=mesh;
  const world=matrixWorld.clone();
  world.setPosition(new Vector3().setFromMatrixPosition(world).add(new Vector3(x,dem,z)));
  const map=JSON.parse(file('chunks/manifest.json'));
  const key='13,5';
  for(const style of [{},brands]){
    setSignBrands(style);
    const signs=planChunkSigns(shops,{blds:built.coll,shop:built.shop,pip:pointInPoly,heightAt,
      maxSigns:1200,signFaces:data.signFaces.get(key),signMountCm:map.signMountCm[key]});
    const attached=signs.filter(([f])=>bodies.includes(f[11]));
    assert.ok(attached.length>=9 && attached.some(s=>s[6]===5),'keep the blade and all boards');
    checkShopSigns(id,[{matrixWorld:world,geometry}],attached);
  }
}

// Exercise both sides of the lantern, not just the flat factory roof.
let gap=0,count=0;
for(let u=.47;u<36.4;u+=1.13)for(let v=-10.38;v<-.26;v+=.635){
  const point=at(u,18,v);
  const hit=ray(point);
  assert.ok(hit);
  const y=Math.max(coll.roofAt(point.x+x,point.z+z,Infinity),
    manager.platformAt(point.x+x,point.z+z))-dem;
  gap=Math.max(gap,Math.abs(y-hit.point.y));
  count++;
}
assert.ok(count>490&&gap<.064,'landing discrepancy '+gap);
// A walking-height view must see the cross beam but the centre stays clear.
const up=new Vector3(0,1,0);
for(const v of [6.54,7.72,8.19]){
  for(let u=.14;u<23;u+=.131){
    assert.ok(!ray(at(u,.61,v),up,2.011),'obstructed lane '+[u,v]);
  }
  const bridge=ray(at(3.18,1,v),up);
  assert.ok(bridge&&Math.abs(bridge.point.y-4.475)<.004);
}
const lantern=ray(at(8,15.42,-4.525));
assert.ok(lantern&&lantern.point.y>14.77);

const end = 20 + glb.readUInt32LE(12);
const gltf = JSON.parse(glb.toString('utf8', 20, end));
const view = gltf.bufferViews[gltf.images[0].bufferView];
const offset = end + 8 + (view.byteOffset ?? 0);
const { data: pixels, info } = await sharp(glb.subarray(offset, offset + view.byteLength))
  .removeAlpha().raw().toBuffer({ resolveWithObject: true });
function colour(coord) {
  const i = info.channels * (Math.floor(coord.x * info.width) + info.width * Math.floor(coord.y * info.height));
  return Array.from(pixels.subarray(i, i + 3));
}

// Fixed light on the floor and first steps. The treads above the
// pendants must be darker. The anti-slip strip reflects more than the
// concrete behind it. None of this light is cut into the daytime colour.
function reflected(x,y,z) {
  const surface=ray(at(x,y,z),down,.8);
  assert.ok(surface&&surface.uv1,'night floor at '+[x,z]);
  const [r,g,b]=colour(surface.uv1);
  assert.ok(r>=g&&g>=b,'warm lamps');
  return r;
}
const lightLine=reflected(10.47,.62,7.8);
assert.ok(lightLine>30&&lightLine<160);
// The cable above the sixth tread used to pass between the walking
// camera and the player. Keep the fixtures, but outside the flight.
assert.ok(!ray(at(10.47,2.9,2.98),up,1.8));
for(const u of [10.47,15.98]){
  const fixture=ray(at(u,3.7,4.438),up,1);
  assert.ok(fixture&&colour(fixture.uv1)[0]>191,'pendant by the stair at '+u);
}
assert.ok(reflected(8.84,.62,2.94)>reflected(8.96,.62,2.94));
assert.ok(reflected(8.96,.62,2.94)>reflected(15.93,5.02,2.94));
const lamp=ray(at(9.41,2,.67),up);
assert.ok(lamp&&Math.abs(lamp.point.y-4.403)<.005);
assert.ok(colour(lamp.uv1)[0]>191);
const towardsNorth=new Vector3(s,0,-c);
const brick=ray(at(-3,7.6,-3),new Vector3(c,0,s));
assert.ok(brick&&colour(brick.uv1).every(v=>v<5));
const light=ray(at(8.3,12.84,.12),towardsNorth);
assert.ok(light&&colour(light.uv1)[0]>0);
console.log('Roof samples',count,'maximum landing gap',gap);

// Walking and running in both directions. Use the live walk solver,
// including the turn on the landing and a full circuit on the second floor.
let moved=0,maxStep=0,steps=0,mismatch=0;
function walk(hz,run,points){
  const pos = aim(points[0]);
  pos.y = floorAt(pos.x,pos.z,heightAt(pos.x,pos.z),.4);
  const state = {pos,onGround:true,vy:0,yaw:0,walkPhase:0};
  const person = new Group();
  for (const part of ['la','ra','ll','rl']) person.userData[part] = new Group();
  const keys = new Set(['KeyW']);
  if (run) keys.add('ShiftLeft');
  const {updateWalk} = createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floorAt,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for (const [a,b,h] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    const target=aim([a,b]);
    const distance=()=>Math.hypot(pos.x-target.x,pos.z-target.z);
    let n=0;
    while(distance()>.0001){
      const {x,y,z}=pos;
      state.camYaw=Math.atan2(x-target.x,z-target.z);
      updateWalk(Math.min(1/hz,distance()/(run?5:1.4)));
      const change=Math.abs(pos.y-y);
      moved+=Math.hypot(pos.x-x,pos.z-z);
      steps++;
      maxStep=Math.max(maxStep,change);
      assert.ok(++n<hz*19 && change<.21 && state.onGround,'step '+[a,b,n,x,y-dem,z,change]);
      if(n%9===1){
        const q=new Vector3(pos.x-site.x,pos.y-dem+.224,pos.z-site.z);
        const hit=ray(q,down,.61);
        const visible=Math.max(paving(pos.x,pos.z),hit?hit.point.y+dem:-Infinity);
        mismatch=Math.max(mismatch,Math.abs(visible-pos.y));
      }
    }
    if(h!=null)assert.ok(Math.abs(pos.y-dem-h)<.008,'deck height '+[a,b,h,pos.y-dem]);
    else assert.ok(Math.abs(pos.y-paving(pos.x,pos.z))<.065);
  }
}
for(const paved of [false,true]){
  if(paved)loadRoads();
  for(const [hz,run] of [[60,false],[20,true]]){
    for(const v of [6.52,7.4,8.19])walk(hz,run,[[-.4,v],[22.54,v]]);
    for(const v of [2.77,3.16])walk(hz,run,[
      [7.71,5.85],[7.71,v],[16.77,v,4.68],[16.77,1.065,4.68],[21.66,1.065,4.68],
      [21.66,13.5,4.68],[3.13,13.5,4.68],[3.13,1.065,4.68],[16.77,1.065,4.68],
      [16.77,v,4.68],[7.7,v],[7.71,5.85],
    ]);
  }
}
console.log(id,stats.drawCalls,'draw',stats.tris,'triangles',stats.bytes,
  'bytes',Math.round(moved),'m',steps,'steps',maxStep,'max step',mismatch,'max surface error');
assert.ok(moved>1500 && mismatch<.024);
