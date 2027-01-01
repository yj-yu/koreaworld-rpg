import * as entrances from '../public/metro/metro-entrance.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ChunkCollider, pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import make from '../public/app-ext/subway.js';
import { sites } from '../public/metro/metro-sites.js';

const json = file => JSON.parse(fs.readFileSync('public/' + file));
const { origin, mapRoads, mapW } = json('chunks/manifest.json');
const stationsRaw = json('data/subway-stations.json');
assert.ok(stationsRaw.stations.every(s => s.signEn && !/^ov[- ]/i.test(s.signEn)));
assert.equal(stationsRaw.stations.find(s => s.name === '종각').signEn, 'Jonggak');
const M = json('data/subway-meta.json');
const mkEl = () => ({style:{}, querySelector:mkEl, appendChild(){}, remove(){}});
const mkCv = () => [{},new Proxy({},{get: (o,k) => o[k] ?? (() => {})})];
globalThis.document = {body:mkEl()};
const metro = make({entrances,THREE,mergeGeometries,SEOUL_ORIGIN:origin,pip,quadsOf,fmt,segProj,getSh,colGeo,mkCv,mkEl,n3,
  J:{'data/subway-meta.json':async()=>({ok:true,json:async()=>M})}});
await metro.loadSubwayMeta();
const scene = new THREE.Scene(), streamer = {};
const original = JSON.stringify(stationsRaw);
const system = metro.createSubwaySystem({scene,stationsRaw,origin,mapRoads,mapW,streamer});
// Independent exhaustive reference. Check every padded segment in manifest
// order, including its lane width, after moving the origin and back.
function checkRoads(o) {
  assert.deepEqual(system.stations.map(s => s.id), stationsRaw.stations.map(s => s.id));
  for (const s of system.stations) {
    const [lat,lon] = s.exits?.[0] ?? [s.lat,s.lon];
    const x = (lon-o.lon)*o.kx, z = (o.lat-lat)*o.kz, expected = [];
    for (let j=0; j<mapRoads.length; j++) {
      const road = mapRoads[j], c = road[0], w = road[1];
      if (c>4) continue;
      for (let i=2; i+3<road.length; i+=2) {
        const ax=road[i], az=road[i+1], bx=road[i+2], bz=road[i+3];
        if (Math.min(ax,bx)>x+95 || Math.max(ax,bx)<x-95 || Math.min(az,bz)>z+95 || Math.max(az,bz)<z-95) continue;
        expected.push({c,w,ax,az,bx,bz,laneW:mapW[j]});
      }
    }
    assert.deepEqual(s._ns,expected,s.name);
  }
}
checkRoads(origin);
const shifted = {...origin,lon:origin.lon+.003,lat:origin.lat-.002};
system.setOrigin(shifted);
checkRoads(shifted);
system.setOrigin(origin);
checkRoads(origin);
const moved = [], bad = [];
for (const s of system.stations) {
  const ex = s.exits?.[0];
  if (!ex) continue;
  const d = Math.hypot(s.exitX-(ex[1]-origin.lon)*origin.kx,s.exitZ+(ex[0]-origin.lat)*origin.kz);
  assert.ok(Number.isFinite(d) && d <= 6, s.name);
  if (s.name === '화랑대') assert.equal(d, 0, s.name);
  assert.equal(s.exitYaw, ex[2]*Math.PI/180);
  for(const [x,z,f] of [[s.totemX,s.totemZ,3.8],[s.spawnX,s.spawnZ,3.2]]) {
    assert.ok(Math.hypot(x-s.exitX+Math.sin(s.exitYaw)*f,z-s.exitZ+Math.cos(s.exitYaw)*f)<1e-7);
  }
  if(d>.01) moved.push([s.name,d]);
  for (const [j,r] of mapRoads.entries()) if (r[0]<=4) for (let i=2;i+3<r.length;i+=2) {
    const ax=r[i],az=r[i+1],bx=r[i+2],bz=r[i+3];
    if (Math.min(ax,bx)>s.exitX+60||Math.max(ax,bx)<s.exitX-60||Math.min(az,bz)>s.exitZ+60||Math.max(az,bz)<s.exitZ-60) continue;
    for (const [x,z,pad] of [[s.exitX,s.exitZ,1.8],[s.totemX,s.totemZ,1.5],[s.spawnX,s.spawnZ,.5]]) {
      if(Math.sqrt(segProj(x,z,ax,az,bx,bz)[3])<(mapW[j] || r[1])/2+pad) bad.push(s.name);
    }
  }
}
assert.deepEqual(bad,[]);
// The fitted entrances of elevated stations replace the snapped place without looking at the roads again (subway.js sitePin), and only
// once the rail network is there. Hoegi exit 1 stood turned with its sign 1.4 m inside the carriageway.
let fitted = 0;
for (const s of system.stations) {
  const pin = sites[s.id]?.pins?.[0], ex = s.exits?.[0];
  if (!pin || !ex) continue;
  fitted++;
  const x = (ex[1]-origin.lon)*origin.kx+pin[0], z = (origin.lat-ex[0])*origin.kz+pin[1], yaw = ex[2]*Math.PI/180+pin[2];
  for (const [j,r] of mapRoads.entries()) if (r[0]<=4) for (let i=2;i+3<r.length;i+=2)
    for (const [d,pad] of [[0,1.8],[3.8,1.5]])
      if (Math.sqrt(segProj(x-Math.sin(yaw)*d,z-Math.cos(yaw)*d,r[i],r[i+1],r[i+2],r[i+3])[3])<(mapW[j] || r[1])/2+pad) bad.push(s.name+(d ? ' sign' : ' canopy'));
}
assert.ok(fitted > 20, 'fitted entrances '+fitted);
assert.deepEqual(bad,[]);
assert.equal(JSON.stringify(stationsRaw),original);
console.log('main exits',system.stations.length,'moved',moved.length,'max',Math.max(...moved.map(r=>r[1])));
// The actual Near worker includes class 5 roads absent from the overview.
const chunkOf = await createRealChunkReader();
// Hapjeong checks the opposite case. There the original exit sits in a building.
for (const name of ['시청','화랑대','서울대입구','합정','혜화','도봉산','불암산','태릉입구','가산디지털단지']) {
  const s = system.stations.find(a=>a.name===name);
  const x = s._rx, z = s._rz;
  const segs = [];
  streamer.collider = {byChunk:new Map()};
  n3((dx,dz)=>{
    const c = chunkOf(Math.floor(x/500)+dx,Math.floor(z/500)+dz);
    if(c) streamer.collider.byChunk.set([Math.floor(x/500)+dx,Math.floor(z/500)+dz].join(','),c.coll);
    for(const r of c?.roads || []) if(r.c<=5) for(let i=1;i<r.pts.length;i++) {
      const [ax,az]=r.pts[i-1], [bx,bz]=r.pts[i];
      if(segProj(x,z,ax,az,bx,bz)[3] <= 85**2) segs.push({ax,az,bx,bz,w:r.w});
    }
  });
  assert.ok(segs.length);
  streamer.isChunkLoaded = (tx,tz) => tx===Math.floor(x/500) && tz===Math.floor(z/500);
  streamer.roadSegsAround = () => segs;
  system.refreshHeights();
  assert.ok(s._cs);
  if (s.id === 'gasan') {
    assert.equal(s.signEn, 'Gasan Digital Complex');
    assert.deepEqual(s.lines, ['1','7']);
    assert.deepEqual(s.exits.map(e => e[3]), ['10','2','3','4','5','6','7','8','9','11']);
    system.refreshHeights({x:s.x,z:s.z});
    const probe = new ChunkCollider();
    for (const [key, blocks] of streamer.collider.byChunk) probe.setChunk(key, blocks);
    for (const [lat,lon,angle,ref] of s.exits) {
      const x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
      const yaw = angle*Math.PI/180, dx = Math.sin(yaw), dz = Math.cos(yaw);
      assert.equal(system.getNearestStation(x,z,1)?.station.id, s.id, ref);
      for (const off of [-.4,0,.4]) for (let j=13; j<=24; j++) {
        const p = { x:x-dx*j/5+dz*off, z:z-dz*j/5-dx*off };
        assert.ok(!probe.push(p,.35), 'Gasan exit '+ref+' blocked at '+j/5+' m');
      }
    }
  }
  console.log(name, Math.hypot(x-s.exitX,z-s.exitZ));
  if (name === '화랑대' || name === '혜화') assert.equal(Math.hypot(x-s.exitX,z-s.exitZ), 0, name);
  if (name === '태릉입구') {
    // Exit 2 to the driveway crossing on Dongil-ro (OSM node 10301311875).
    // Test the Near worker walls with the walking radius, including both sides
    // of the footway centre line. The spawn and station sign alone were clear.
    const probe = new ChunkCollider();
    for (const [key, blocks] of streamer.collider.byChunk) probe.setChunk(key, blocks);
    assert.equal(s.exits[0][3], '2');
    const { roads } = chunkOf(17,-12);
    const segment = (c, x, z) => {
      const road = roads.find(r => r.c === c && r.pts.length > 1 &&
        Math.hypot(r.pts[1][0]-x,r.pts[1][1]-z) < .1);
      assert.ok(road, 'missing Dongil-ro segment');
      const [[a,b],[u,v]] = road.pts, length = Math.hypot(u-a,v-b);
      assert.ok(length > 17);
      const dx = (u-a)/length, dz = (v-b)/length;
      return { width: road.w, point: (d, offset) => [u-dx*d+dz*offset, v-dz*d-dx*offset] };
    };
    const { point: sidewalk } = segment(7, 8586, -5737.1);
    const clear = ([x,z],[x1,z1]) => {
      const n = Math.ceil(Math.hypot(x1-x,z1-z)*5);
      for (let j=0; j<=n; j++) {
        const p = { x: x+(x1-x)*j/n, z: z+(z1-z)*j/n };
        assert.ok(!probe.push(p,.35), 'blocked Dongil-ro approach at '+p.x+','+p.z);
      }
    };
    // Step across the front of the stair rails before turning south.
    const apron = [s.spawnX+3*Math.cos(s.exitYaw), s.spawnZ-3*Math.sin(s.exitYaw)];
    const corner = sidewalk(17,-1.55);
    clear([s.spawnX,s.spawnZ],apron);
    clear(apron,corner);
    for (const offset of [-.35,0,.35]) {
      clear(corner,sidewalk(14,offset));
      clear(sidewalk(14,offset),sidewalk(0,offset));
    }
    // The same wall projected into the 11 m carriageway. Probe its west edge.
    const { point: street, width } = segment(1, 8593.2, -5738.7);
    const edge = .35 - width/2;
    clear(street(12,edge),street(0,edge));
  }
  if (name === '혜화') {
    for (const ref of ['3','4']) {
      const [lat,lon] = s.exits.find(e => e[3] === ref);
      const ex = (lon-origin.lon)*origin.kx, ez = (origin.lat-lat)*origin.kz;
      for (const blocks of streamer.collider.byChunk.values()) for (const block of blocks)
        for (const b of quadsOf(block)) assert.ok(!pip(ex,ez,b.pts), name+' '+ref+' blocked by building');
    }
  }
  for(const blocks of streamer.collider.byChunk.values()) for(const block of blocks) for(const b of quadsOf(block)) {
    for(const [u,v] of [[s.exitX,s.exitZ],[s.totemX,s.totemZ],[s.spawnX,s.spawnZ]]) assert.ok(!pip(u,v,b.pts), name+" inside building");
  }
  for(const g of segs) for(const [a,b,p] of [[s.exitX,s.exitZ,1.8],[s.totemX,s.totemZ,1.5],[s.spawnX,s.spawnZ,.5]])
    assert.ok(segProj(a,b,g.ax,g.az,g.bx,g.bz)[3]>=(g.w/2+p)**2,name);
}
const links = system.stations.flatMap(s => s.exits.filter(e => e[4] === 0).map(e => [s.name,e[3]]));
assert.deepEqual(links.sort(), [['제기동','4'],['청량리','2']]);
assert.equal(scene.userData.mxSeoul().length, system.stations.reduce((n,s) => n+s.exits.length,0)-links.length);
system.dispose();
