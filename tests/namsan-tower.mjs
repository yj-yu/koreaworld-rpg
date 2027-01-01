// node tests/namsan-tower.mjs
// Silhouette, size and collision of two one-material heroes: N Seoul Tower and the National Assembly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Scene, Texture, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const { meta, farShapes } = catalog;
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));

// Test the two approaches on the streamed ground, with the same landmark
// surfaces and movement controller that the player uses.
async function plazaWalks(row,hit,hits) {
  const prev = globalThis.fetch;
  globalThis.fetch = async () => Response.json({...catalog,meta:[row]});
  let lm;
  try {
    const {createLandmarkManager} = await import('../src/landmarks/index.js');
    lm = createLandmarkManager({scene:new Scene(),heightAt});
  } finally {
    globalThis.fetch = prev;
  }
  const entry = lm.get(row.id);
  const coll = new ChunkCollider();
  coll.addExtra(entry.footprints);
  const surface = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
  const point = (x,z) => new Vector3(entry.x+x,0,entry.z+z);
  const noop = () => {};
  let samples=0, frames=0, largest=0, error=0;
  // The endpoints are independent of the generated stair polygons.
  const length = Math.hypot(2.3,7.5);
  const east = Math.hypot(3.6,20.3);
  const stairs = (u,t) => [-21.4 + u*.96646 + 2.3*t/length, -35.1 - u*.25680 + 7.5*t/length];
  const portal = (u,t) => [35.9 + (-3.6*u+20.3*(2.56-t))/east, -.85 + (-20.3*u-3.6*(2.56-t))/east];
  let stones=0, minClearance=Infinity, maxClearance=0;
  function stone(x,z) {
    const p=point(x,z), dem=heightAt(p.x,p.z)-entry.y;
    // A single paver directly above the DEM, with no buried tread or
    // walkable slab underneath. Include both sides of the 10 m grid cuts.
    const faces=hits([x,dem+.35,z],[x,dem-.35,z]);
    assert.equal(faces.length,1,'expected one surface '+[x,z,dem,faces.length]);
    const gap=faces[0].point.y-dem;
    assert(Math.abs(gap-.016)<.004,'paving height '+[x,z,dem,gap]);
    minClearance=Math.min(minClearance,gap);
    maxClearance=Math.max(maxClearance,gap);
    stones++;
  }
  for (let i=0;i<=30;i++) {
    const d=i/30;
    for(const v of [3.1,4.75,7.8,10.1,14,17.28]) stone(...portal(d*17-8.5,2.56-v));
    for(const dist of [1.01,4.9,8.1]) stone(...stairs(d*22-2.51,-dist));
    stone(-34.2+d*67.4,-62.15);
    stone(-24.61+d*59.4,-74.1);
  }
  for(const [x,z] of [[59,6],[34,-19.71],[-33.2,-38.55],[22.5,-53.4]]) {
    const p=point(x,z), dem=heightAt(p.x,p.z)-entry.y;
    assert(!hit([x,dem+.1,z],[x,dem-.1,z]),'paving beyond mapped edge '+[x,z]);
  }
  function check(location,count,run,widths) {
    for(const u of widths) for(let i=0;i<count;i++) {
      const [x,z] = location(u,(i+.5)*run/count);
      const start = location(u,0), end = location(u,run);
      const p = point(x,z);
      const y = lm.platformAt(p.x,p.z) - entry.y;
      const terrain = heightAt(p.x,p.z)-entry.y;
      // Unequal widths follow the sloping plaza. Verify the missing and
      // visible portions independently, including the mesh under the ground.
      const expected = location===stairs ? 5.61 + Math.min(i,2)*.13 + Math.max(i-2,0)*.19 : .93+i*.16;
      const paved = location===stairs ? u < ([.43,-1.13][i] ?? -2.65) : u > [-1.92,-.72,.49,1.7,3.08][i];
      if (paved) {
        assert.equal(y,-Infinity,'hidden floor '+[u,i]);
        assert(terrain>expected-.09,'missing exposed tread '+[u,i]);
        stone(x,z);
        continue;
      }
      assert(Math.abs(y-expected)<.001,'missing or wrong stair level '+[u,i,y,expected]);
      assert(terrain < y-.008,'ground through tread '+[u,i,terrain,y]);
      const stop = hit([x,y+.30,z],[x,y-.30,z]);
      assert.ok(stop,'missing tread '+[u,i]);
      error = Math.max(error,Math.abs(stop.point.y-y));
      assert.ok(error<.006,'step mismatch '+error);
      assert.ok(!coll.push(p,.35,entry.y+y+.5),'blocked at '+[u,i,start,end]);
      samples++;
    }
  }
  check(stairs,30,length,[-2.16,-1.9,-1.5,-1,0,.55,1,1.9,2.16]);
  check(portal,5,1.6,[-2.68,-2.5,-1.95,-1.85,-1,-.73,0,.47,1,1.68,2.5,2.7]);
  // The solid rail follows the terrace right up to the break for the
  // stairs. Sample the long south and north sides from the inside.
  for(const [x,z] of [[4.15,22.74],[-3.9,-39.49]]) {
    const p = point(x,z);
    assert(coll.push(p,.35,entry.y+11.5), 'missing terrace rail');
    assert.equal(surface(p.x,p.z),entry.y+11,'rail should keep a walker on the terrace');
    assert(!coll.push(point(x,z),.35,entry.y+13), 'rail blocks a jump over it');
  }
  function traverse(location,u,run,sprint,returningAt,hz) {
    const [x,z] = location(u,0);
    const [x1,z1] = location(u,1);
    const dx=x1-x,dz=z1-z;
    const pos = point(...location(u,-1));
    pos.y = surface(pos.x,pos.z);
    const progress = () => (pos.x-entry.x-x)*dx+(pos.z-entry.z-z)*dz;
    const yaw = Math.atan2(-dx,-dz);
    const st = {pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
    const person = new Group();
    for(const name of ['la','ra','ll','rl']) person.userData[name] = new Group();
    const keys = new Set(['KeyW']);
    if(sprint) keys.add('ShiftLeft');
    const {updateWalk} = createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    for(const reverse of [false,true]) {
      st.camYaw = yaw + (reverse?Math.PI:0);
      for(let i=0;i<9*hz;i++) {
        const old=pos.y;
        updateWalk(1/hz);
        frames++;
        largest=Math.max(largest,Math.abs(old-pos.y));
        assert(st.onGround && largest<.26,'discontinuity '+[u,progress(),old-pos.y,largest]);
        if(reverse?progress()<=-.85:progress()>=run) break;
      }
      assert(reverse?progress()<=-.85:progress()>=run,'path ends at '+progress());
      if(!reverse) assert(Math.abs(pos.y-entry.y-returningAt)<.05,'arrival height '+pos.y);
    }
    // A jump, a falling player and walking off a ledge must keep their
    // vertical velocity even when the horizontal position is over a step.
    if(location===stairs && u===0) {
      const reset=(gap,onGround)=>{
        pos.copy(point(...location(0,length*.5+.01)));
        pos.y = surface(pos.x,pos.z)+gap;
        st.onGround=onGround; st.vy=0;
        return pos.y;
      };
      st.camYaw=yaw+Math.PI;
      keys.add('Space');
      let y=reset(0,true);
      updateWalk(1/60);
      assert(!st.onGround && pos.y>y && st.vy>0,'jump');
      keys.delete('Space');
      y=reset(0,false);
      updateWalk(1/60);
      assert(!st.onGround && pos.y>y-.01 && st.vy<0,'airborne above next step');
      y=reset(.6,true);
      updateWalk(1/60);
      assert(!st.onGround && pos.y>y-.01 && st.vy<0,'dropping over a ledge');
    }
  }
  for(const hz of [20,30,60]) for(const sprint of [false,true]) {
    for(const u of [-2.16,-1.8,-1.14,-1,0,.42,.44,1.8,2.16]) traverse(stairs,u,length+1,sprint,11,hz);
    for(const u of [-2.6,-2,-1.3,0,1.1,2,2.6]) traverse(portal,u,1.87,sprint,1.73,hz);
  }
  lm.dispose();
  console.log('Paving',stones,'points, clearance',minClearance,maxClearance);
  console.log('Tower plaza',samples,'treads sampled,',frames,'frames, largest step',largest,'mesh gap',error);
}

async function load(id, tris) {
  const row = meta.find(m => m.id === id);
  assert.equal(row.glb, 'models/heroes/' + id + '.glb');
  assert.ok(row.approxDims && row.approxFacade, 'estimates stay flagged');
  const bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.equal(stats.drawCalls, 1, id + ' is one draw');
  assert.ok(stats.tris <= tris);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  scene.traverse(o => o.isMesh && assert.equal(o.material.userData.receiveShadow, true, id + ' takes shadows'));
  const hits = (a, b) => {
    const p = new Vector3(...a), d = new Vector3(...b).sub(p), n = d.length();
    return new Raycaster(p, d.normalize(), 0, n).intersectObject(scene, true);
  };
  return { row, stats, hits, hit:(a,b)=>hits(a,b)[0] };
}

{
  const { row, stats, hit, hits } = await load('namsan-tower', 20000);
  const cx = 2, cz = .3;
  assert.ok(Math.abs(stats.max[1] - 236.7) < .05, 'published height');
  assert.ok(stats.min[1] <= -19.9, 'foundation reaches the falling slope');
  // Outer radius at a height, from eight sides between the mullions.
  const radius = y => Math.max(...Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4 + .07, d = [Math.sin(a), Math.cos(a)];
    const h = hit([cx + 40 * d[0], y, cz + 40 * d[1]], [cx, y, cz]);
    return h ? 40 - h.distance : 0;
  }));
  assert.ok(radius(80) > 4.6 && radius(80) < 5.2, 'shaft about 10 m across');
  assert.ok(radius(113) > 12 && radius(113) < 15, 'widest storeys under 30 m across');
  assert.ok(radius(113) - radius(128) > 2, 'upper drum is set back');
  assert.ok(radius(137.5) < 3.2 && radius(180) < 3.6, 'steel mast above 135.7 m');
  // Collision follows the drawn walls, and the terrace can be stood on.
  const [plaza, , shaft] = row.coll;
  assert.ok(Math.abs(hit([20, 30, 0], [20, 0, 0]).point.y - row.plat[0].h) < .05);
  assert.ok(plaza.h < row.plat[0].h && shaft.h === 135.7);
  for (let i = 0; i < plaza.pts.length; i++) {
    const [a, b] = [plaza.pts[i], plaza.pts[(i + 1) % plaza.pts.length]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o = [(b[1] - a[1]) / n * 2, (a[0] - b[0]) / n * 2];
    const p = [m[0] + o[0], 5.3, m[1] + o[1]], q = [m[0] - o[0], 5.3, m[1] - o[1]];
    assert.ok(hit(p, q) || hit(q, p), 'wall ' + i);
  }
  const [shaftFar, drumFar, mastFar] = farShapes['namsan-tower'];
  assert.ok(Math.abs(mastFar[2] + mastFar[8] - 236.7) < .01 && drumFar[2] === shaftFar[2] + shaftFar[8]);
  await plazaWalks(row,hit,hits);
  console.log('[PASS] N Seoul Tower', stats.tris, 'triangles');
}

{
  const { row, stats, hit } = await load('assembly', 20000);
  const ry = .6628, at = (u, y, v) => [-3.9 + u * Math.cos(ry) + v * Math.sin(ry), y, -10.5 - u * Math.sin(ry) + v * Math.cos(ry)];
  assert.ok(stats.max[1] > 70 && stats.max[1] < 75, 'dome top');
  // Eight columns stand clear of the front wall.
  let columns = 0, inside = false;
  for (let u = -76; u <= 76; u += .5) {
    const h = hit(at(u, 20, 60), at(u, 20, 48.5));
    if (h && !inside) columns++;
    inside = !!h;
  }
  assert.equal(columns, 8, 'front colonnade');
  assert.ok(Math.abs(hit(at(0, 9, 66), at(0, 0, 66)).point.y - 5) < .05, 'terrace is where the walkway is');
  assert.ok(row.plat.length >= 6 && row.coll.every(c => c.h < 5 || c.h > 40));
  console.log('[PASS] National Assembly', stats.tris, 'triangles');
}
