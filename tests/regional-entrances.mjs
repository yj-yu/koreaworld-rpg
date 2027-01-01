// A single painted box at the foot of a stair used to stop the player.
// Exercise the actual movement controller relative to the station datum.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { approachHeight } from '../src/landmarks/ground-reference.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { railNetwork } from '../public/metro/intercity.js';
import { railEntrances } from '../public/metro/rail-entry.js';
import { railDoors } from '../public/metro/rail-hubs.js';
import { shift } from '../public/metro/metro-rail.js';
import { entrancePoint } from '../public/metro/metro-path.js';
import { createWalking } from '../src/walking.js';

const id = 'busan-station-ktx';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(e => e.id === id);
const [site] = catalog.meta;
const base = JSON.parse(readFileSync('public/data/world-static.json')).landmarkDemY[id];
// Two small windows from the game's decoded 10 m mesh, in metres. The
// original station centre (8.41 m) left the first 3 and 4 risers underground.
const north=[10.9,10.3,9.5,8.5, 9.7,9.4,9.1,8.3, 9.1,9,8.9,8.5];
const south=[8.8,9.2,9.9,10.8, 9.1,9.5,10.1,11.1, 9.5,10.1,10.7,11.4];
let graded=false, stationMesh;
const heightAt = (x,z) => {
  if (stationMesh) return sampleTri(stationMesh,105,105,181980,270980,10,x,z);
  if (!graded) return base;
  if (x>=182050 && x<182080 && z>=271910 && z<271930)
    return sampleTri(north,4,3,182050,271910,10,x,z);
  if (x>=182030 && x<182060 && z>=271980 && z<272000)
    return sampleTri(south,4,3,182030,271980,10,x,z);
  return 8.415;
};
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),heightAt,coll});
const e = lm.get(id), c = Math.cos(site.ry), s = Math.sin(site.ry);
const point = (x,z) => new Vector3(e.x+c*x+s*z, e.y, e.z-s*x+c*z);
const localX = p => (p.x-e.x)*c-(p.z-e.z)*s;
const floor = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop = () => {};
let walks = 0, peak = 0;
function traverse() {
  e.y=approachHeight(e,heightAt);
  for (const [z,heel,top] of [[-20,-89.6,-80.35],[48,-89.3,-81.1]]) {
    for (const offset of [-2.8,0,2.8]) for (const running of [false,true]) {
      const pos=point(heel-2,z+offset), person=new Group();
      pos.y=heightAt(pos.x,pos.z);
      const foot=point(heel,z+offset);
      assert.ok(Math.abs(e.y-heightAt(foot.x,foot.z))<.2,'buried or floating stair '+[z,offset]);
      for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
      const yaw=site.ry-Math.PI/2;
      const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
      const keys=new Set(['KeyW']);
      if(running) keys.add('ShiftLeft');
      const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
        [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
      for(const back of [false,true]) {
        st.camYaw=yaw+(back?Math.PI:0);
        for(let i=0;i<310;i++) {
          const y=pos.y;
          updateWalk(1/30);
          peak=Math.max(peak,Math.abs(pos.y-y));
          assert.ok(st.onGround && Math.abs(pos.y-y)<.20,'stair jump '+[z,offset,localX(pos),y,pos.y]);
          if(back ? localX(pos)<heel-1 : localX(pos)>top+.12) break;
        }
        const x=localX(pos);
        if (back) assert.ok(x<heel-1 && Math.abs(pos.y-heightAt(pos.x,pos.z))<.02,'blocked return '+x);
        else assert.ok(x>top && x<top+1.5 && Math.abs(pos.y-e.y-7.12)<.02,'landing '+[z,x,pos.y-e.y]);
        walks++;
      }
    }
  }
}
traverse();
graded=true;
traverse();
console.log('Busan stair traversals',walks,'peak step',peak);

// Test the shipped triangles, including the simplified list the mobile
// renderer displays from a distance. Measurements are in local metres.

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});
async function surfaces(file, distance) {
  const doc = await io.read(file), root = doc.getRoot();
  const node = root.listNodes().find(n => n.getMesh());
  const p = node.getMesh().listPrimitives()[0], pos = p.getAttribute('POSITION');
  const matrix = new Matrix4().fromArray(node.getWorldMatrix());
  const xyz = Array.from({length:pos.getCount()}, (_,i) =>
    new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(matrix));
  const lists = [p.getIndices()];
  if (distance) {
    assert.equal(node.getExtras().detailRange,distance,file);
    const far = root.listAccessors().find(a=>a.getName()==='far');
    assert.ok(far && far.getCount() > 0 && far.getCount() < lists[0].getCount(),file+' far list');
    lists.push(far);
  }
  return lists.map(list => {
    const tri=list.getArray(), hit=new Vector3();
    return (x,y,z,dx,dy,dz) => {
      const ray=new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz));
      let first=Infinity;
      for(let i=0;i<tri.length;i+=3){
        if(ray.intersectTriangle(xyz[tri[i]],xyz[tri[i+1]],xyz[tri[i+2]],false,hit))
          first=Math.min(first,hit.distanceTo(ray.origin));
      }
      return first;
    };
  });
}
const [tread] = await surfaces('public/models/heroes/busan-station-ktx.glb');
for (const [z,heel,top] of [[-20,-89.6,-80.35],[48,-89.3,-81.1]]) {
  const run = (top-heel-.45)/32;
  for(let i=0;i<32;i++) {
    const x=heel+(i+.5)*run+(i<16?0:.45);
    const q=point(x,z), deckY=lm.platformAt(q.x,q.z)-e.y;
    const stairY=9-tread(x,9,z,0,-1,0);
    assert.ok(Math.abs(deckY-stairY)<.025,'Busan riser '+[z,i,deckY,stairY]);
  }
}
{
  // The current mesh sits lower than the old windows at the south flight.
  // Model the fall relative to the north stair, with and without detailed
  // terrain. Both the moving doors and the GLB have to follow the same floor.
  // Undo the synthetic legacy window before streaming the new mesh.
  e.y = base;
  const atlas = JSON.parse(readFileSync('public/data/korea-atlas.json'));
  const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  const station = railNetwork(origin).stations.find(s => s.name === '부산');
  const portal = railEntrances({}, new Scene(), null, [station], {collider:coll}, heightAt, []);
  const ground = new Float32Array(105*105);
  const padStart = (271920-270980)/10*105 + (182060-181980)/10;

  function checkBusanTerrain(missing) {
    const anchor = missing ? 14.6 : 8.7;
    ground.fill(anchor);
    // A falling plaza, not a fixed sea-level datum. Include the tile edge.
    for (let j=1; j<=8; j++) for (let i=-4; i<=2; i++)
      ground[padStart+105*j+i] = anchor-Math.min(missing ? .9 : 1.6,j*(missing ? .45 : .3));
    const boundary = ground[padStart+105*8-2];
    terracePads(182,271,ground,new Uint8Array(ground.length),
      new Uint8Array(ground.length).fill(+missing),atlas.cfg.pads);
    assert.equal(ground[padStart+105*8-2],boundary,'Busan tile seam');
    stationMesh = ground;
    e.nearPromise = Promise.resolve();
    lm.update(e,null,0,true);
    assert.ok(Math.abs(e.y-approachHeight(e,heightAt))<.001);
    traverse();

    // All five street doors share a single sill, even by the south stairs.
    const {front} = station.hub;
    station.trackVersion=null;
    portal.prepare(station,point(-120,20));
    assert.equal(station.exitX,front.x);
    assert.equal(station.exitZ,front.z);
    const doors = railDoors({...front,s:station,scale:1});
    assert.equal(doors.length,5);
    for(const door of doors) {
      const lip = shift(door,0,-2.6);
      assert.ok(Math.abs(heightAt(lip.x,lip.z)+.035-station.y)<.06,'Busan door '+door.offset);
      const walk = shift(door,0,-8);
      for(let i=0;i<=22;i++) {
        const p=shift(walk,0,i*.25);
        const foot=new Vector3(p.x,heightAt(p.x,p.z),p.z);
        assert.ok(!coll.push(foot,.35,foot.y+.5),'blocked Busan gate '+door.offset);
        if (i===22) {
          const entered=entrancePoint(door,foot);
          assert.ok(Math.abs(entered.x)<.01 && entered.z>0 && entered.z<.95);
        }
      }
      station.trackVersion=null;
      portal.prepare(station,lip);
      assert.equal(station.trackVersion,null,'do not refit on return to '+door.offset);
    }

    // Check both camera directions against the packed steps and lintel.
    for(const [z,heel,top,door] of [[-20,-89.6,-80.35,-79],[48,-89.3,-81.1,-80]]) {
      for(const v of [z-2.8,z,z+2.8]) for(const u of [heel-.7,(top+heel)/2,top-.4,door-.4]) {
        const head=point(u,v);
        head.y = Math.max(heightAt(head.x,head.z),lm.platformAt(head.x,head.z))+1.6;
        for(const pitch of [.12,.28,.55,.8]) for(const dir of [-1,1]) {
          const k=dir*Math.cos(pitch);
          const eye=head.clone().addScaledVector(new Vector3(c*k,Math.sin(pitch),-s*k),7);
          createWalkCamera(coll)(eye,head,1/30);
          const boom=eye.sub(head), length=boom.length();
          const hit=tread(u,head.y-e.y,v,(boom.x*c-boom.z*s)/length,boom.y/length,0);
          assert.ok(hit>length+.02,'Busan sightline '+[u,v,dir,pitch,length,hit]);
          // Unobstructed centreline. The camera eases around the edges at each rail.
          if(dir<0 && pitch===.12 && v===z) assert.ok(length>6.99,'clear view of plaza');
        }
      }
    }
  }
  for(const missing of [true,false,true]) checkBusanTerrain(missing);
  console.log('Busan stairs, live doors and camera on return', walks, peak);
}
// The centre of the curved overhang used to come down to 1.30 m.
// Keep the pedestrian strip clear of the granite name wall as well.
const library = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/lib-national-sejong.json')).meta;
for(const cast of await surfaces('public/models/heroes/lib-national-sejong.glb',357)) {
  for(const [start,end] of [[-6,6],[-27,-22]]) for(let x=start;x<=end;x+=.5) {
    for(let z=22.5;z<=30;z+=1) {
      const y=.4+cast(x,.4,z,0,1,0);
      assert.ok(y>2.3 && y<22,'Library overhang '+[x,z,y]);
    }
  }
}
const collides = (x,z) => library.coll.some(([l,r,a,b]) => x>=l && x<=r && z>=a && z<=b);
assert.ok(collides(-11,33.5) && !collides(-24,33.5) && !collides(-11,28),'Library marker and entry');

// With overview elevations only, level the plaza relative to the terrain.
// With the detailed tile loaded, use the fitted profiles for plaza and road.
const {cfg:{pads}}=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const {hero,pads:design}=JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/lib-national-sejong.json'));
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const x0=(hero.lon-origin.lon)*origin.kx, z0=(origin.lat-hero.lat)*origin.kz;
const cos=Math.cos(library.ry), sin=Math.sin(library.ry);
const cover=new Uint8Array(105*105);
const [plaza,road]=design;
const cell=([x,z])=>(z-117980)/10*105+(x-24980)/10;
// Sejong Convention Center uses the same tile, north of the library.
// Its upper entrance is the datum for the estimated heights on both maps.
const hall=cell([25750,118240]);
const approach=pads.find(([x,z,q])=>x===25 && z===118 && q===hall);
assert.ok(approach && !approach[4],'missing convention center approach');
assert.equal(new Set(approach[3].map(([offset])=>offset)).size,117,'convention center terrain samples');
const libraryCells=new Set(design.flatMap(pad=>pad.nodes.map(cell)));
for(const missing of [true,false]) {
  const mesh=Float32Array.from(cover,(_,i)=>31+.012*(i%105)+.018*Math.floor(i/105));
  const original=mesh.slice();
  const noDem=new Uint8Array(cover.length).fill(+missing);
  terracePads(25,118,mesh,cover,noDem,pads);
  const at=(x,z)=>sampleTri(mesh,105,105,24980,117980,10,x,z,cover);
  const surface=(u,v)=>at(x0+cos*u+sin*v,z0-sin*u+cos*v);
  if(missing) {
    const level=original[cell(plaza.nodes[0])];
    const expected=original.slice();
    for(const p of plaza.nodes) expected[cell(p)]=level;
    for(const [offset,dm] of approach[3]) {
      const i=hall+offset;
      assert.ok(!libraryCells.has(i),'convention center overlaps library terrain');
      expected[i]=original[hall]+dm/10;
    }
    assert.deepEqual(mesh,expected,'Only the plaza and convention center approach before the DEM arrives');
    assert.ok(Math.abs(surface(0,0)-level)<.001);
  } else {
    for(const [x,z,dm] of road.nodes)
      assert.ok(Math.abs(at(x,z)-road.level-dm/10)<.001,'missing library terrain '+[x,z]);
  }
  // The lower court stays one floor below the entrance. Only the
  // western edge changes grade to meet the detailed terrain.
  const datum=original[hall];
  assert.ok(Math.abs(at(25750,118240)-datum)<.001,'convention center entrance');
  assert.ok(Math.abs(at(25790,118240)-datum+3.3)<.001,'lower court');
  assert.ok(Math.abs(at(25670,118240)-datum-(missing ? .6 : 3))<.001,'west approach');
  for(const u of [-28.5,-24,-19.5,-11,0,24]) for(let v=21.8;v<=36.4;v+=.2)
    assert.ok(Math.abs(surface(u,v)-surface(0,0))<.025,'plaza under glass '+[u,v]);
  for(const u of [-26,-24,-22]) for(let v=22;v<56;v++)
    assert.ok(Math.abs(surface(u,v)-surface(u,v+1))<.06,'steep walk '+[u,v]);
  for(let u=-74;u<62;u++) for(let v=57;v<=71;v++) {
    const y=surface(u,v);
    assert.ok(Math.abs(y-surface(u+1,v))<.06,'front road grade '+[u,v]);
    if(v<71) assert.ok(Math.abs(y-surface(u,v+1))<.03,'front road camber '+[u,v]);
  }
}

const school = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/gwangju-chosun-university-hall.json')).meta;
for(const cast of await surfaces('public/models/heroes/gwangju-chosun-university-hall.glb',493)) {
  for (const i of [1,9,17]) {
    const {pts,h}=school.coll[i], [x,z]=pts[3], [u,v]=pts[2];
    const len=Math.hypot(u-x,v-z), nx=(z-v)/len,nz=(u-x)/len;
    const y=h-(i===9?21:24.5)+1;
    const walk=cast((x+u)/2+nx*7,y,(z+v)/2+nz*7,-nx,0,-nz);
    assert.ok(walk>6.6 && walk<7.25,'Chosun entrance '+[i,walk]);
  }
}
lm.dispose();
