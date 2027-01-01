// The north drive, four outdoor steps, sloping sides and closed office doors.
// Run node tests/jeju-office-entrance.mjs after generating the marked GLB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { id, plan, officeAccess } from '../scripts/lib/jeju-office.mjs';

const raw = readFileSync('public/models/heroes/'+id+'.glb');
const doc = JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
const nodes = doc.nodes.filter(n => n.mesh != null);
assert.equal(nodes.length,1);
const [node] = nodes, parts = doc.meshes[node.mesh].primitives;
assert.equal(parts.length,1);
const {standardCount,detailWithin,everyDevice} = node.extras;
const count = doc.accessors[parts[0].indices].count;
assert.ok(standardCount>0 && standardCount<count && standardCount<=3800*3);
assert.ok(count<=10300*3 && raw.length<=555000 && detailWithin===225 && everyDevice);
assert.ok(doc.materials[parts[0].material].emissiveTexture);

const {site,e,lm,coll,world,ray,heightAt,floor,load,walk,probe,citizen} =
  await approach(id,-42360,452320,7,13);
const changes = officeAccess();
const override = JSON.parse(readFileSync('scripts/patches/honam-overrides.json'))[id];
for (const [key,value] of Object.entries(changes)) {
  assert.deepEqual(site[key],value,'Runtime placement '+key);
  assert.deepEqual(override.meta[key],value,'Source placement '+key);
}
assert.equal(override.demY,100.56);
assert.equal(site.ry,3.0866);

// Processed terrain in decimetres, 10 m spacing. Both frames cover the
// north street and southern entrance. No edit to the surrounding terrain.
const live = [
  940,941,944,948,953,954,954,
  942,942,942,946,950,952,952,
  949,949,949,949,952,957,959,
  957,958,956,955,957,966,970,
  965,969,966,964,967,972,973,
  971,973,975,976,978,979,980,
  974,978,981,983,985,985,985,
  975,983,983,985,987,987,987,
  980,982,985,986,988,988,988,
  981,984,986,986,987,987,987,
  983,984,987,987,988,987,987,
  984,985,990,988,988,987,987,
  984,986,990,990,990,990,987,
];
const offline = [
  892,894,895,897,898,900,901,
  896,897,898,900,901,903,905,
  899,900,902,903,905,907,908,
  902,904,905,907,908,910,912,
  905,907,909,910,912,913,915,
  909,910,912,914,915,917,918,
  912,914,915,917,919,920,922,
  916,917,919,920,922,924,925,
  919,921,922,924,926,927,929,
  923,924,926,927,929,931,932,
  926,928,929,931,932,934,936,
  929,931,933,934,936,937,939,
  933,934,936,938,939,941,942,
];
const doors = [-.6,1.4,3.4,5.4].map(x=>[x,22.18,0,1,plan.sill]);
const southDoors = [3.1,4.7].map(x=>[x,-25.13,0,-1,.09]);
const southPosts = [.3,7.5].map(x=>[x,-27.1,0,-1,.09]);
const posts = plan.posts.slice(0,4).map(([x,z])=>[x,z,0,1,-1.52]);
for (const values of [live,offline,live]) {
  const stats = load(values,values===live ? 98.68 : 92.48);
  function roundTrip(a,b,h) {
    walk(a,[...b,h]);
    walk(b,a,true);
  }
  // Follow the paved centre from the kerb. Walk in, run out, then turn
  // from either side across the upper landing to the closed lobby.
  for (const x of [1.4,2.4,3.4]) roundTrip([x,65],[x,22.59],plan.sill);
  for (const x of [-8.35,13.15]) {
    roundTrip([x,40],[x,24.1],plan.sill);
    roundTrip([x,24.1],[2.4,24.1],plan.sill);
  }
  // Outer leaves are reached by turning after the pillar line.
  for (const x of [-.6,5.4]) roundTrip([2.4,24.1],[x,22.59],plan.sill);
  roundTrip([-19,37.5],[21,37.5],null);
  for (const [u] of southDoors) {
    roundTrip([u,-35],[u,-25.6],null);
    const [x,z]=world(u,-25.06);
    assert.ok(coll.push({x,z},.35,floor(x,z)+.5),'Crossed south door '+u);
  }
  for (const [x,z] of [[-8.35,36.5],[13.15,36.5],[2.4,36.5]]) {
    const p=world(x,z);
    assert.equal(floor(...p),heightAt(...p),'The apron ends on the ground');
  }
  for (const u of [-8.35,-2.5,2.4,7.15,13.15]) {
    for (let i=0;i<30;i++) {
      const v=24.12+.43*i;
      citizen(u,v);
      for (const far of [false,true]) probe(u,v,far);
    }
  }
  for (let i=0;i<4;i++) {
    const z=26.25+i*.5, p=world(2.4,z);
    assert.ok(Math.abs(floor(...p)-e.y-plan.sill+.17*(i+1))<.003,'missing step '+i);
  }
  for (const [u,v] of [...plan.posts,[-6.6,22.96],[13.39,22.99],
                          [-7.3,28],[14.2,30.5],[12.1,27],[-12,24],[15.4,31],[.3,-27.1]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x:x+.02,z},.3,floor(x,z)+.5),'Missing support '+[u,v]);
  }
  for (const [u,v] of doors) {
    const [x,z]=world(u,v-.06);
    assert.ok(coll.push({x,z},.35,e.y+plan.sill+.5),'Crossed closed door '+u);
    for (const far of [false,true]) {
      const d=ray(u,plan.sill-site.yOff+1.42,v+1.5,0,0,-1,far);
      assert.ok(Math.abs(d-1.5)<.13,'Missing front glass '+[u,v,far,d]);
    }
  }
  for (const far of [false,true]) {
    const h=plan.sill-site.yOff;
    // Keep the dial and the structural front of the piers in the far range.
    assert.ok(Math.abs(ray(3.4,16.56,25,0,0,-1,far)-.86)<.025,'Clock lost at distance');
    assert.ok(Math.abs(ray(-6.596,11,26,0,0,-1,far)-2.79)<.025,'Front pillar');
    for (const [u] of southDoors) {
      const rear=ray(u,h+1.67,-26.6,0,0,1,far);
      assert.ok(Math.abs(rear-1.552)<.02,'Missing south door '+[u,far,rear]);
    }
    // The two slender supports previously vanished in the distant range.
    // A roof without a column would otherwise pass the headroom test.
    for (const [u] of southPosts) {
      const d=ray(u,7.3,-28,0,0,1,far);
      assert.ok(Math.abs(d-.79)<.01,'South canopy support '+[u,far,d]);
    }
    assert.ok(Math.abs(ray(3.9,7.3,-26.9,0,1,0,far)-1.8)<.01,'South canopy');
    assert.ok(Math.abs(ray(10.1,12,-28,0,0,1,far)-3.5)<.01,'South pier');
    const underside=ray(2.4,h+1.7,28.7,0,1,0,far);
    assert.ok(underside>2.21 && underside<2.58,'Portico underside '+[far,underside]);
    assert.ok(ray(2.4,h+1.67,23.25,0,0,1,far)>12,'Walk under open canopy');
    for (const [u,v] of [[1.4,22.65],[2.4,24.1],[2.4,29.4],[3.9,-25.6]]) probe(u,v,far);
  }
  assert.ok(stats.gap<.015 && stats.clear>2.18,JSON.stringify(stats));
  console.log(id,e.y.toFixed(3),stats);
}
lm.dispose();
await checkCameras({[id]:{doors,posts,distance:2.25,open:{roof:[.76,1.13]}}});
await checkCameras({[id]:{doors:southDoors,posts:southPosts,distance:2.25,open:{roof:[1.2,1.35]}}});
