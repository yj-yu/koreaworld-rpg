// node tests/naepo-porch.mjs
// Drive the registered mesh and real walking code on both versions of the
// terrain, including a late change of height, then probe the packed triangles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terracePads } from '../src/korea-stream.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'civic-chungnam-office';
const atlas = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const data = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/'+id+'.json'));
const x0 = -27020, z0 = 99980, nx = 105, nz = 105;
const cell = (x,z) => (x-x0)/10 + nx*((z-z0)/10);
const keys = data.pads.map(s => cell(...s.nodes[0]));
const rows = atlas.cfg.pads.filter(([x,z,q]) => x === -27 && z === 100 && keys.includes(q));
assert.equal(rows.length,2);
assert.deepEqual(rows.map(r => r[2]),keys);
assert.deepEqual(rows.map(r => r[4]),[0,1]);
assert.ok(rows.every(r => r[7] == null));
for (const [i,row] of rows.entries()) {
  const nodes = data.pads[i].nodes;
  assert.deepEqual(row[3],nodes.map(([x,z,h]) => [cell(x,z)-keys[i],h]));
  for (const [x,z] of nodes) {
    assert.ok(x > -26980 && x < -26020 && z > 100020 && z < 100980);
  }
}

const parts = await readParts(id);
assert.equal(parts.length,1);
const [mesh] = parts;
assert.ok(mesh.indices.length <= 13500*3 && mesh.standardCount <= 7500*3);
const venue = await approach(id,x0,z0,nx,nz);
const { world, e, coll, floor, heightAt, probe, ray, walk } = venue;
assert.equal(venue.site.r,288);
assert.ok(data.hero.excludeYards);
assert.deepEqual(data.hero.yardFootprints,[]);
const manifest = JSON.parse(readFileSync('public/data/world-static.json'));
assert.deepEqual(manifest.heroLandmarks.find(h => h.id === id),data.hero);
assert.equal(venue.site.plat.length,4);
assert.ok(mesh.vertices.every(v => Math.hypot(v.x,v.z)<venue.site.r));

const doors = [], posts = [];
const wings = [[76.4,27.3,-36,[-68,-48,-24,-5]], [50,51,36,[7,24,48,62]]];
for (const offline of [true,false,true]) {
  // Local approximations to the measured game surfaces before grading.
  // Absolute elevations are deliberately different. The original coarse
  // surface runs uphill across both doors and the western underpass.
  const y = Float32Array.from({length:nx*nz}, (_,k) => offline
    ? 62.4-.053*(x0+k%nx*10+26880)-.0126*(z0+Math.floor(k/nx)*10-100620)
    : 39.3);
  const noDem = new Uint8Array(y.length).fill(+offline);
  terracePads(-27,100,y,new Uint8Array(y.length),noDem,rows);
  const grid = Float32Array.from(y,h => Math.round(h*10));
  const stats = venue.load(grid,offline ? 63.5 : 39.3);
  function clear([u,v]) {
    venue.citizen(u,v);
    const [x,z] = world(u,v);
    assert.ok(!coll.push({x,z},.35,floor(x,z)+.5),'blocked '+[u,v]);
    for (const far of [false,true]) probe(u,v,far);
  }
  function solid([u,v]) {
    const [x,z] = world(u,v);
    assert.ok(coll.push({x,z},.3,heightAt(x,z)+.5),'missing obstacle '+[u,v]);
  }
  for (const [dx,dz,mid,pillars] of wings) {
    const L = Math.hypot(dx,dz), c = dx/L, s = dz/L;
    const p = (u,v) => [-29.3+u*c+v*s,-.4+u*s-v*c];
    for (const shift of [-2.04,0,2.04]) {
      const u = mid+shift;
      const road = [...p(u,25),null], at = [...p(u,.79),.0625];
      for (const run of [false,true]) {
        walk(road,at,run);
        walk(at,road,run);
      }
      for (let i=0;i<=32;i++) clear(p(u,.79+.73*i));
      const [x,z] = p(u+.4,2.63);
      for (const far of [false,true]) {
        assert.ok(Math.abs(ray(x,1.9,z,-s,0,c,far)-2.46)<.086);
        assert.ok(Math.abs(ray(x,2,z,0,1,0,far)-2.56)<.16);
      }
      if (!offline) doors.push([...p(u,.21),s,-c,.0625]);
    }
    for (const u of pillars) {
      solid(p(u,4.31));
      if (!offline) posts.push([...p(u,4.31),s,-c,0]);
    }
    solid(p(mid,.11));
    solid(p(Math.sign(mid)*17.1,10.54));
    // Pass the outer post under the long terrace.
    for (const u of [mid-10,mid+10]) clear(p(u,2));
  }
  // Cross the centre of each existing footbridge at ground level.
  for (const [x,z,u,v] of [[-136,-48,-104,-25],[18,48,58,-2],[49,-66,76,-36]]) {
    const L = Math.hypot(u-x,v-z);
    const point = (t,h) => [x+(u-x)*t+(v-z)*h/L,z+(v-z)*t-(u-x)*h/L];
    const a = point(.5,-6), b = point(.5,6);
    walk(a,b);
    walk(b,a,true);
    for (const h of [-1.34,0,1.34]) clear(point(.5,h));
    for (const t of [.25,.75]) solid(point(t,0));
  }
  assert.ok(stats.peak<.145 && stats.gap<.034 && stats.clear>2.25,JSON.stringify(stats));
  console.log(id,e.y,stats);
}
venue.lm.dispose();
await checkCameras({[id]:{doors,posts,open:{roof:[.8,.95]}}});
