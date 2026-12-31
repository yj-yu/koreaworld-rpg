// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Mesh, Raycaster, Scene, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainTile, fineHeight } from '../src/chunk-decode.js';
import { access, doors, local, plan } from '../public/sites/jamsil-plan.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { stadiumSeats } from '../src/landmarks/jamsil-seats.js';
import { runAll } from '../src/frame-work.js';
import { visitWorldcup } from '../src/landmarks/worldcup.js';
import layout from '../src/landmarks/worldcup-layout.json' with { type: 'json' };

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const pack = JSON.parse(read('data/landmarks-meta.json'));
const { meta } = pack;
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const inside = (p, q) => q.reduce((s, a, i) => {
  const b = q[(i + 1) % q.length];
  return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !s : s;
}, false);

for (const [id, field, width, eave] of [['jamsil-stadium', .36, 240, 36], ['worldcup', 1.4, 270, 31]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= (id === 'worldcup' ? 18000 : 15000) && row.approxDims);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const down = (x, z) => new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  assert.ok(Math.abs(down(-6, 6) - field) < .06, id + ' pitch lies open to the sky');
  assert.ok(stats.max[0] - stats.min[0] >= width, id + ' mapped width');
  assert.ok(row.r >= Math.max(...[...row.coll, ...(row.plat || [])].flatMap(c => c.pts.map(p => Math.hypot(...p)))), 'platforms inside the hero radius');
  const stands = row.coll.filter(c => c.h > 20);
  assert.equal(stands.length, id === 'worldcup' ? layout.rings.length : 24);
  assert.ok(!row.coll.some(c => inside([-6, 6], c.pts)), 'pitch is free');
  if (id === 'jamsil-stadium') {
    // Check both straights, the turns and the turf against the walking surface.
    const angle = 6.5 * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
    const at = (across, along) => [.5 + c * across + s * along, 2.5 - s * across + c * along];
    for (const z of [...doors, 0]) {
      const [x0, z0] = at(108, z);
      const ray = new Raycaster(new Vector3(x0, 1.7, z0), new Vector3(-c, 0, s), 0, 8);
      assert.equal(ray.intersectObject(scene, true).length > 0, z === 0, 'open doors and a solid centre pier');
    }
    const floor = row.plat.find(p => p.h === field);
    const { origin } = JSON.parse(read('chunks/manifest.json'));
    const tile = decodeTerrainTile(read('chunks/height_8_5.bin'));
    const base = JSON.parse(read('data/world-static.json')).landmarkDemY[id];
    for (const [u, v] of [[-31, 49], [30, -50], [-43, 22], [45, -19], [-5, -82], [9, 82], [12, 99], [22, 93]]) {
      const pos = at(u, v);
      assert(inside(pos, floor.pts) && !row.coll.some(w => inside(pos, w.pts)), 'clear field at ' + pos);
      assert(Math.abs(down(...pos) - floor.h) < .04, 'walkable surface meets the model at ' + pos);
      const x = (row.lon - origin.lon) * origin.kx + pos[0], z = (origin.lat - row.lat) * origin.kz + pos[1];
      const ground = fineHeight(tile, x, z) ?? sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
      assert(ground < base + floor.h, 'terrain below apron at ' + pos);
    }
    const torch = at(58.5, 0);
    assert(down(...torch) > 22 && row.coll.some(w => inside(torch, w.pts)), 'cauldron at east stand');
    for (const end of [-1, 1]) {
      const net = down(...at(0, end * 53.1)), gap = down(...at(.09, end * 53.18));
      assert(Math.abs(net - field - 2.44) < .02, 'cord behind the crossbar');
      assert(Math.abs(gap - field) < .02, 'open mesh between net cords');
      for (const side of [-1, 1]) {
        const [x, z] = at(side * 34, end * 52.5);
        const pole = new Raycaster(new Vector3(x, field + 1.45, z - .5), new Vector3(0, 0, 1), 0, 1);
        assert(pole.intersectObject(scene, true).length > 0, 'flag at pitch corner');
      }
    }
    for (const u of [-53.85, 53.85]) {
      const [x, z] = at(u, 19.5);
      const hits = new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(scene, true);
      assert(hits.length === 1 && Math.abs(hits[0].point.y - field) < .01, 'jump runway flush with apron');
    }
    assert.equal(down(...at(0, 150)), undefined, 'no cauldron on the neighbouring roof');
    assert(down(...at(108, 0)) > down(...at(0, 126)) + 2, 'roof rises over the straights');
  }
  for (const { pts } of stands) {
    const x = pts.reduce((s, p) => s + p[0], 0) / 4, z = pts.reduce((s, p) => s + p[1], 0) / 4;
    assert.ok(down(x, z) > 8, 'stand above each wall');
    const out = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    assert.ok(down(...out) > eave - 3, 'roof over the outer wall');
  }
  for (const { pts, h } of (row.plat || []).filter(p => p.h > 3)) {
    const x = pts[0][0] * .1 + pts[1][0] * .9, z = pts[0][1] * .1 + pts[1][1] * .9;
    const y = down(x, z);
    assert.ok(Math.abs(y - h) < .06 || y > 28, 'deck height');
  }
  if (id === 'worldcup') {
    const c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12);
    const at = (u, v) => [-5.6 + u*c - v*s, 2.2 + u*s + v*c];
    const step = row.plat.find(p => p.slope && inside(at(0, -180), p.pts));
    const [base, dz, z0, dx, x0, rise] = step.slope;
    // All three walking lines, including the first and last tread and the road crossing.
    for (const u of [-16, 3, 16]) {
      for (let i = 0; i < 40; i++) {
        const [x, z] = at(u, -187 + (i+.5)*.52);
        const y = base + rise*Math.floor((dz*(z+z0) + dx*(x+x0))/rise);
        assert.ok(inside([x,z], step.pts) && Math.abs(down(x,z) - y) < .03, 'north stair tread');
      }
      const crossing = at(u, -158);
      const slab = row.coll.find(p => inside(crossing, p.pts));
      assert.ok(slab.low > 4 && Math.abs(down(...crossing) - slab.h) < .04, 'open service road under bridge');
    }
    const floor = (u,v,y) => {
      const [x,z] = at(u,v);
      const ray = new Raycaster(new Vector3(x,y,z), new Vector3(0,-1,0));
      return ray.intersectObject(scene,true)[0]?.point.y;
    };
    for (const u of [-4,0,4]) {
      const [a,b] = at(u,-122);
      const path = new Raycaster(new Vector3(a,6.5,b), new Vector3(-s,0,c),0,64);
      assert.equal(path.intersectObject(scene,true).length,0,'open north gate and tunnel');
      for (let v=-121;v<-57;v+=.2) {
        const p = at(u,v);
        assert.ok(!row.coll.some(o => o.h>5.1 && (o.low??0)<7 && inside(p,o.pts)), 'unblocked entrance');
        assert.ok(row.plat.some(o => inside(p,o.pts)), 'continuous floor');
      }
      for (const [v,count] of [[-70.8,15],[-64.36,7]]) {
        const flight = row.plat.find(o => o.slope && inside(at(u,v-1),o.pts));
        const [y,dz,z0,dx,x0,h] = flight.slope;
        for (let i=0;i<count;i++) {
          const t = v-(i+.5)*.52, [x,z] = at(u,t);
          const tread = y+h*Math.floor((dz*(z+z0)+dx*(x+x0))/h);
          assert.ok(Math.abs(floor(u,t,7)-tread)<.03, 'inner stair tread');
        }
      }
    }
    for (const u of [-12,12]) {
      assert.ok(stands.some(o => inside(at(u,-87),o.pts)), 'solid stand');
      assert.ok(!row.coll.some(o => inside(at(u,-69),o.pts)), 'open cross aisle');
      assert.ok(Math.abs(floor(u,-69,6)-2.55)<.01, 'first row access');
    }

    const e = { nearGroup:new Group() };
    const eye = new Vector3(0,0,450);
    visitWorldcup(e,eye,0,true);
    assert.equal(e.nearGroup.children.length,0);
    const [a,b] = at(8,-69);
    eye.set(a,4,b);
    visitWorldcup(e,eye,0,true);
    const group = e.nearGroup.children[0];
    const blocks = group.children.filter(o => o.isInstancedMesh);
    const tags = group.children.filter(o => o.material.isMeshBasicMaterial);
    assert.equal(blocks.length,3,'single batch per seat detail level');
    assert.equal(tags.length,1,'one sheet of seat numbers');
    assert.equal(group.children.length,5,'bounded draw count for the entire bowl');
    const label = tags[0].geometry;
    const activeUV = label.attributes.uv.array.subarray(0,label.drawRange.count*8/6);
    assert.ok(activeUV.length && activeUV.every(n => n>0 && n<1));
    const staircase = group.children[0];
    const risers = 2*layout.lowerRows;
    for (let i=0;i<layout.rings.length;i+=4) {
      const [,,x,z,xx,zz] = layout.rings[i];
      const flight = row.plat.find(o => o.slope && inside([(x+xx)/2,(z+zz)/2],o.pts));
      const [y,dz,z0,dx,x0,h] = flight.slope;
      for (const tread of [0,12,31,risers-1]) {
        const t = (tread+.5)/risers, u = x+(xx-x)*t, v = z+(zz-z)*t;
        const height = y+h*Math.floor((dz*(v+z0)+dx*(u+x0))/h);
        const ray = new Raycaster(new Vector3(u,height+.4,v),new Vector3(0,-1,0),0,.8);
        const drawn = ray.intersectObject(staircase)[0]?.point.y;
        assert.ok(Math.abs(height-drawn)<.01,'seating aisle '+i+' step '+tread);
        assert.ok(!row.coll.some(o => o.h>12 && inside([u,v],o.pts)), 'stairway clear');
      }
    }
    const m = new Matrix4();
    assert.equal(blocks.reduce((n,o) => n+o.count,0),66704);
    assert.equal(new Set(blocks.map(o => o.geometry)).size,3,'near, middle and far shells');
    const detail = blocks.find(o => o.geometry.index.count>300);
    detail.geometry.computeBoundingBox();
    const size = detail.geometry.boundingBox.getSize(new Vector3());
    assert.ok(size.y>.85 && size.z>.43 && size.x>.4, 'full height backs, pans and feet');
    for (const block of blocks) {
      for (let i=0;i<block.count;i++) {
        block.getMatrixAt(i,m);
        const x = m.elements[12]+5.6, y = m.elements[13], z = m.elements[14]-2.2;
        assert.ok(Number.isFinite(x+y+z));
        assert.ok(y>9.65 || z*c-x*s>-64 || Math.abs(x*c+z*s)>5.4, 'seats clear of stairs');
        assert.ok(m.elements[8]*x+m.elements[10]*z<0,'faces pitch');
      }
    }
    // Check the same positions and colours after a full rebucket. A swap must
    // preserve every seat even if its old slot was the last one in the batch.
    const seats = () => {
      const byPosition = new Map();
      for (const mesh of blocks) {
        assert.ok(mesh.count<=mesh.instanceMatrix.count);
        const rgb = mesh.instanceColor.array;
        for (let j=0;j<mesh.count;j++) {
          mesh.getMatrixAt(j,m);
          const [x,y,z] = m.elements.slice(12,15).map(v => Math.round(v*100));
          byPosition.set((x*4000+y)*30000+z,rgb[j*3]+rgb[j*3+1]+rgb[j*3+2]);
        }
      }
      assert.equal(byPosition.size,66704);
      return byPosition;
    };
    const original = seats();
    for (const [x,y,z] of [[100,16,0],[-52,26,70],[0,200,0],[a,4,b]]) {
      visitWorldcup(e,eye.set(x,y,z),0,true);
      assert.deepEqual(seats(),original);
      assert.ok(label.drawRange.count<=label.index.count);
    }
    assert.ok(label.drawRange.count>0,'seat numbers return');
    let released=0;
    blocks.forEach(o => o.addEventListener('dispose', () => released++));
    visitWorldcup(e,eye.set(400,0,0),0,true);
    assert.equal(released,blocks.length);
    assert.equal(e.nearGroup.children.length,0);
    visitWorldcup(e,eye.set(a,4,b),1,true);
    assert.equal(e.nearGroup.children.length,1);
    visitWorldcup(e,eye,1,false);
    assert.equal(e.nearGroup.children.length,0);

    const binary = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;
    const {buildings} = decodeChunk(binary('c_-15_-1'));
    assert.ok(!buildings.some(({pts}) => inside([-7082.3, -360.6],
      Array.from({length:pts.length/2}, (_,i) => [pts[2*i], pts[2*i+1]]))), 'no shop over the stairs');
    const {heights, cover, n, cell, x0: ox, z0: oz} = decodeTerrainTile(binary('height_-8_-1'));
    const {origin} = JSON.parse(read('chunks/manifest.json'));
    const {heroLandmarks, landmarkDemY} = JSON.parse(read('data/world-static.json'));
    const {lat, lon} = heroLandmarks.find(l => l.id === id);
    const x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
    const deck = row.coll.filter(p => p.h === 5).map(p => p.pts[1]);
    assert.equal(deck.length, layout.rings.length);
    // Forest terrain rises up to 7 m in flight, even where individual tree models are excluded.
    heights.forEach((h, k) => {
      const a = ox + (k%n)*cell - x + 5.6, b = oz + Math.floor(k/n)*cell - z - 2.2;
      if (cover[k] === 1)
        assert.ok(!inside([a-5.6,b+2.2], deck), 'forest canopy above the stadium');
      if (Math.abs(a*c+b*s) < 44 && Math.abs(b*c-a*s) < 65)
        assert.ok(h < landmarkDemY[id] + field - .06, 'soil above the pitch');
    });
    // At flight distances a second surface under the grass can show through the pitch.
    for (const u of [-32, 7, 30]) {
      const [a, b] = at(u, 21);
      const ray = new Raycaster(new Vector3(a, field + .2, b), new Vector3(0, -1, 0), 0, .4);
      assert.equal(ray.intersectObject(scene, true).length, 1, 'one turf surface');
    }
    for (const v of [-52.5, 52.5]) {
      assert.ok(Math.abs(down(...at(0, v)) - (field+2.56)) < .04, 'crossbar');
    }
  }
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.59], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}

// The GLB is the distant view. Check the actual seats used inside it, both
// tiers, their hollow handles and the release path on leaving the stadium.
{
  const aborted = stadiumSeats(() => false);
  assert.equal(aborted.next().value, null);
  const detail = runAll(stadiumSeats());
  const { bowl, seats } = detail;
  assert.equal(detail.count, 65599);
  assert.ok(bowl.geometry.index.count / 3 >= detail.count * 6);
  assert.ok(seats.isInstancedMesh && seats.geometry.index.count / 3 > 100);
  const single = new Mesh(seats.geometry, seats.material);
  const hit = (y, z = 1, dy = 0, dz = -1) =>
    new Raycaster(new Vector3(0, y, z), new Vector3(0, dy, dz)).intersectObject(single, false)[0]?.point;
  assert.ok(hit(.65).z < -.1 && hit(.8).z < -.15, 'backrest leans away from the field');
  assert.equal(hit(.766), undefined, 'open hand grip');
  assert.ok(Math.abs(hit(1, .09, -1, 0).y - .435) < .02, 'moulded pan');
  assert.ok(hit(.22).z < 0, 'steel support');
  for (const eye of [[-69, 10, 11], [-90, 25, 15], [0, 12, -107], [64, 5, -6]]) {
    detail.update(new Vector3(...eye));
    assert.ok(seats.visible && seats.count > 500 && seats.count <= seats.instanceMatrix.count);
    const matrix = new Matrix4(), facing = new Vector3(), pos = new Vector3();
    const seen = new Set();
    for (let i = 0; i < seats.count; i++) {
      seats.getMatrixAt(i, matrix);
      pos.setFromMatrixPosition(matrix);
      facing.set(0, 0, 1).transformDirection(matrix);
      assert.ok(facing.dot(pos) < 0 && Math.abs(matrix.determinant() - 1) < 1e-5, 'faces the pitch');
      assert.ok(seats.geometry.attributes.numberId.getX(i) < 64);
      const target = detail.seatAt(i);
      assert.ok(pos.distanceTo(target) < .001);
      assert.equal(target.number, 1 + seats.geometry.attributes.numberId.getX(i));
      const foot = detail.floors.at(pos.x, pos.z, pos.y);
      assert.ok(foot && Math.abs(foot.y - target.y) < .002, 'footing matches this instance');
      assert.deepEqual(detail.nearestSeat(foot, pos.x, pos.z), target);
      seen.add(pos.toArray().join(','));
    }
    assert.equal(seen.size, seats.count, 'unique chair positions');
  }
  // Use continuous walking frames from outside. Check ascending and
  // descending the overlapping flights, the step to a row and the exit.
  function visit(z, upper) {
    const route = access({ x: 0, y: 0, z: 0, seating: detail });
    const p = { ...local(111, z), y: .09 };
    function go(x, z) {
      const leavingRow = route.foot?.seats;
      const q = local(x, z), n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .247);
      const dx = (q.x - p.x) / n, dz = (q.z - p.z) / n;
      for (let i = 0; i < n; i++) {
        const { x: ox, z: oz } = p;
        p.x += dx; p.z += dz;
        const next = route.walk(p, ox, oz) ?? .09;
        assert.ok(Math.abs(p.y - next) <= .51, 'no jump between levels');
        p.y = next;
      }
      // The footwell centres the walker in the front half of a tread.
      const tolerance = leavingRow || route.foot?.seats ? .32 : .01;
      assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < tolerance, 'walk to ' + [x, z] + ' from ' + JSON.stringify(plan(p.x, p.z)));
    }
    go(98, z);
    assert.ok(route.foot?.hall);
    const side = Math.sign(z);
    const path = upper
      ? [[98,-17], [94,-17], [94,11.8], [97.8,11.8], [97.8,-17], [101.6,-17], [101.6,7.45],
        [94.35,7.45], [91.5,7.2], [91.5,9.5]]
      : [[98,5.6*side], [71.75,5.6*side], [68.75,5.41*side], [68.75,8*side]];
    for (const pos of path) go(...pos);
    const seat = detail.nearestSeat(route.foot, p.x, p.z);
    assert.ok(seat?.row && (upper ? seat.y > 22 : seat.y < 7), 'sit facing the pitch');
    for (const pos of path.reverse().slice(1)) go(...pos);
    go(98, z); go(111, z);
    assert.ok(!route.foot, 'back on the pavement');
    assert.equal(route.walk({ ...local(108, 0), y: .12 }, p.x, p.z), undefined);
  }
  for (const z of doors) visit(z, Math.abs(z) > 10);
  detail.update(new Vector3(0, 2, 0));
  assert.ok(!seats.visible && seats.count === 0, 'only the cores remain across the pitch');
  const released = [];
  for (const resource of [seats, seats.material, seats.geometry, bowl.material, bowl.geometry])
    resource.addEventListener('dispose', () => released.push(resource));
  detail.dispose();
  assert.equal(new Set(released).size, 5);
  console.log('[PASS] Jamsil seats', detail.count, 'on stepped terraces');
}

// At Gocheok the north pavement sits roughly 5.4 m above the stadium datum.
// A low plinth used to bury the entry, and a full-height wall blocked the stairs.
await import('../scripts/lib/world-static.mjs');
const row = meta.find(m => m.id === 'gocheok-dome'), bytes = read(row.glb);
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
const { fetch, document } = globalThis;
let lm;
try {
  globalThis.fetch = async url => {
    assert.equal(url, 'data/landmarks-meta.json');
    return Response.json({ ...pack, meta: [row] });
  };
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({
    getContext: () => ({fillRect(){}, createLinearGradient: () => ({addColorStop(){}})}),
  }) };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  lm = createLandmarkManager({scene:new Scene(), coll, heightAt:() => 12});
  const [{ x, y, z, plat }] = lm.entries;
  assert.equal(plat.length, 16);
  const down = new Vector3(0,-1,0);
  for (let bay = 0; bay < 6; bay++) {
    let last = 5.1;
    for (const step of [...plat].reverse()) {
      const pts = [bay, bay+1, 12-bay, 13-bay].map(j => step.pts[j]);
      const [u,v] = [0,1].map(k => pts.reduce((s,p) => s+p[k]/4, 0));
      const drawn = new Raycaster(new Vector3(u, 9.5, v), down).intersectObject(scene,true)[0]?.point.y;
      const floor = lm.platformAt(x+u,z+v,y+last,.25)-y;
      assert.ok(Math.abs(drawn-floor) < .025 && floor >= last-.001, 'every tread matches the walking surface');
      assert.equal(coll.push({x:x+u,z:z+v},.35,y+floor+.7),null,'clear approach to each door');
      last = floor;
    }
    assert.ok(Math.abs(last-7.7) < .01);
  }
  assert.ok(coll.push({x:x+3,z:z-97},.35,y+8),'closed door');
  assert.ok(coll.push({x,z:z-104},.35,y+6.5),'handrail');
  assert.ok(coll.push({x:x+3,z:z-104},.35,y+25),'overhanging shell');
  assert.equal(coll.push({x:x+3,z:z-110},.35,y+6),null,'public pavement');
  console.log('[PASS] Gocheok north stair, six door approaches, rails and dome');
} finally {
  lm?.dispose();
  globalThis.fetch=fetch;
  globalThis.document=document;
}
