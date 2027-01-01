// A clear road centre is insufficient near the corner of a glass lobby.
// Use the full paved width, even when both ends of a long service road
// belong to a neighbouring chunk. Roof equipment and bridges are not walls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { CONFLICT_CELL_M, conflictCellKey, indexConflictBounds } from '../scripts/lib/conflict-geometry.mjs';
import { intersects } from '../scripts/lib/rail-obstacles.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { roadWorker } from '../scripts/lib/seoul-road-worker.mjs';

const { chunks, roofParts } = JSON.parse(readFileSync('public/chunks/manifest.json'));
const read = (key, roadsOnly = false) => decodeChunk(Uint8Array.from(
  readFileSync('public/chunks/' + chunks[key].file)).buffer, roadsOnly);

function wall(points, label) {
  const x = points.filter((_, i) => !(i % 2)), z = points.filter((_, i) => i % 2);
  return { p:points, label, x0:Math.min(...x), x1:Math.max(...x), z0:Math.min(...z), z1:Math.max(...z) };
}

const grid = new Map(), sites = new Map();
for (const [key, parts] of Object.entries(roofParts)) {
  const { buildings } = read(key);
  for (const [index, part] of Object.entries(parts)) {
    if (!part.fitted) continue;
    const label = key + '/' + index;
    const site = wall(buildings[index].pts, label);
    sites.set(label, site);
    indexConflictBounds(grid, site);
  }
}

for (const id of ['-1,1/298', '-1,1/272', '-19,8/27', '-19,9/346', '20,12/26', '8,15/96', '0,-1/237']) {
  assert.ok(sites.has(id), 'Missing fitted footprint '+id);
}

function segments(road, inspect) {
  const p = road.pts;
  for (let i = 2; i < p.length; i += 2) {
    inspect({ x:p[i-2], z:p[i-1] }, { x:p[i], z:p[i+1] }, i / 2);
  }
}

// Index the lots, then stream every road once. A chunk only owns a line,
// it does not constrain the line's extent.
const hits = new Set(), cell = x => Math.floor(x / CONFLICT_CELL_M);
let streets = 0;
for (const key of Object.keys(chunks)) {
  const { roads } = read(key, true);
  for (const [index, road] of roads.entries()) {
    if (road.c > 5 || (road.flags & RFLAG_BRIDGE)) continue;
    streets++;
    const r = road.w / 2;
    segments(road, (a,b,k) => {
      const x1 = cell(Math.max(a.x,b.x)+r), z1 = cell(Math.max(a.z,b.z)+r);
      for (let x = cell(Math.min(a.x,b.x)-r); x <= x1; x++) {
        for (let z = cell(Math.min(a.z,b.z)-r); z <= z1; z++) {
          const sitesHere = grid.get(conflictCellKey(x,z));
          if (!sitesHere) continue;
          for (const site of sitesHere) {
            if (intersects(a,b,site,r)) hits.add(site.label+' meets road '+key+'/'+index+' segment '+k);
          }
        }
      }
    });
  }
}
assert.deepEqual([...hits], [], 'Pavement inside fitted buildings');

// Preserve street connections, including the two ends that become paths.
function joint(a, endpoint, b) {
  const x = a.pts.at(endpoint * 2), z = a.pts.at(endpoint * 2 + 1);
  assert.ok(b.pts.some((u,i) => !(i%2) && u === x && b.pts[i+1] === z), 'Missing joint at '+[x,z]);
}
const west = read('-19,8'), east = read('-19,9'), park = read('20,12'), station = read('8,15');
joint(west.roads[5], 0, west.roads[49]);
joint(west.roads[5], -1, west.roads[4]);
joint(east.roads[42], 0, east.roads[44]);
joint(east.roads[42], -1, east.roads[43]);
joint(park.roads[54], -1, park.roads[49]);
joint(station.roads[111], 0, station.roads[112]);
joint(station.roads[111], -1, station.roads[110]);

// Outside neighbours, the walk to the door and the parallel service lane
// must also remain clear. These are independent of the fitted roof list.
function clear(road, outline) {
  segments(road,(a,b) => assert.ok(!intersects(a,b,outline,road.w/2), outline.label));
}
clear(west.roads[5], wall(west.buildings[26].pts,'SBS north neighbour'));
// A footway ends with a flat edge at the front wall. Check both
// corners and the full end face, including the small projecting pier.
const walk = east.roads[43], shop = sites.get('-19,9/346');
assert.equal(walk.pts.length, 4);
segments(walk, (a,b) => {
  const dx = b.x-a.x, dz = b.z-a.z, k = walk.w / (2*Math.hypot(dx,dz));
  const side = (p,s) => ({x:p.x+s*dz*k,z:p.z-s*dx*k});
  const rim = [side(a,1),side(b,1),side(b,-1),side(a,-1)];
  for (let i=0; i<4; i++) assert.ok(!intersects(rim[i],rim[(i+1)%4],shop,0), 'Path enters the wall');
  assert.ok(intersects(rim[1],rim[2],shop,.2), 'Gap at the end of the path');
});
clear(park.roads[54], wall(park.buildings[24].pts,'Galleria north neighbour'));
clear(station.roads[112], sites.get('8,15/96'));
const [adjacent, drive] = park.roads.slice(53,55);
assert.ok(drive.w >= 3 && adjacent.w >= 5);
segments(adjacent,(a,b) => {
  const strip = wall([a.x,a.z,b.x,b.z],'one-way service road');
  segments(drive,(u,v) => assert.ok(!intersects(u,v,strip,(drive.w+adjacent.w)/2), strip.label));
});

// Sejong-daero 7-gil. Preserve the two cross paths, the junction
// across the tile edge and both branches of the fork at the bank.
const {roads:sunhwa, buildings:block} = read('-1,1'), north = read('-2,1');
const street = sunhwa[111], path = sunhwa[1];
joint(street, 0, north.roads[36]);
joint(sunhwa[107], -1, street);
joint(sunhwa[109], -1, street);
joint(street, -1, sunhwa[77]);
joint(street, -1, sunhwa[94]);
joint(path, 0, north.roads[30]);
assert.ok(street.w >= 7 && path.w >= 2.5);
clear(path, wall(block[158].pts, 'opposite side of the office street'));
segments(street, (a,b) => {
  const route = wall([a.x,a.z,b.x,b.z], 'east footway');
  segments(path, (u,v) => {
    assert.ok(!intersects(u,v,route,(street.w+path.w)/2), route.label);
  });
  for (const id of [298,272]) {
    const [x,z] = roofParts['-1,1'][id].porch;
    const door = wall([x,z,x,z], 'porch '+id);
    assert.ok(!intersects(a,b,door,street.w/2+1),door.label);
  }
});

// Gongdeok Station. The one-way parking aisles share two forks with
// through traffic and four crossings with the station walk.
const {roads:mapo} = read('-5,4');
const parking = [8,10,14,205,207,209];
for (const i of parking) {
  const {flags,w,c} = mapo[i];
  assert.equal(flags,RFLAG_ONEWAY);
  assert.ok(c === 5 && w >= 3.2 && w <= 3.6);
}
for (const [i,end,j] of [
  [8,0,11],[8,2,15],[9,-1,8],[10,0,8],[10,0,9],[13,0,10],[12,-1,10],
  [10,-1,6],[10,-1,9],[14,0,11],[14,1,15],[205,0,202],[205,0,203],
  [205,0,206],[205,3,15],[204,-1,205],[207,0,205],[207,-1,205],
  [209,0,205],[205,-2,15],[205,-1,11],
]) joint(mapo[i],end,mapo[j]);

const { roads: mullae } = read('-14,10');
const footway = mullae[16];
assert.equal(footway.c,7);
assert.equal(footway.w,2.6);
clear(footway,sites.get('-14,10/159'));
for (const [point, next] of [[1,62],[1,63],[-1,23],[-1,31]]) {
  joint(footway,point,mullae[next]);
}

// Keep the shared approach, turnoff and court access fixed. Leave room at
// the south-east corner even for the slight chord cuts between tangents.
const court = read('0,-1').roads[143];
assert.equal(court.w, 5.2);
const xy = Array.from(court.pts, n => Math.round(n * 10) / 10);
assert.deepEqual([...xy.slice(0,6), ...xy.slice(-2)], [508,-89.9,488,-121.3,482.6,-118.5,484.9,-136]);
segments(court,(a,b) => assert.ok(!intersects(a,b,sites.get('0,-1/237'),court.w/2+.65)));

// Check the actual near mesh as well. At the bends the shoulder can
// disappear even if consecutive nodes are connected in the source.
const world = new ChunkCollider();
const build = await roadWorker({ observePavement() {} });
let probes = 0;
const stationMesh = await build(-5,4,true);
for (const [tx,tz,index] of [[-1,1,111],[8,15,111],[0,-1,143],[-19,8,5],[-19,9,42],[20,12,54],
  ...parking.map(i => [-5,4,i])]) {
  const { roads, road, roadSegs } = tx === -5 && tz === 4 ? stationMesh : await build(tx,tz,true);
  world.setRoad(tx+','+tz,road,roadSegs);
  const source = roads[index], edge = source.w/2 - .1;
  assert.ok(source.pts.length >= 4 && source.c <= 5 && source.w >= 3 && !(source.flags & RFLAG_BRIDGE));
  segments(source,(a,b) => {
    const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz);
    assert.ok(length > 0, 'Duplicate access road node');
    const steps = Math.ceil(length*5);
    for (let i=0; i<steps; i++) {
      const t = (i+.5)/steps;
      for (const offset of [0, 1.05, -1.05, edge, -edge]) {
        const x = a.x+t*dx+offset*dz/length, z = a.z+t*dz-offset*dx/length;
        assert.ok(world.roadAt(x,z), 'Pavement gap at '+[x,z]);
        probes++;
      }
    }
  });
}
console.log('[PASS] Fitted building clearance', sites.size, 'lots,', streets, 'ground roads,', probes, 'pavement probes');
