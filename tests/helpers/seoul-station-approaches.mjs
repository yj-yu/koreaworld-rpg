// Use the actual Near meshes and the walking integrator. Build the former
// terrain in memory to compare both sides of the fitted landing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { destinations, walkingPoint } from '../../public/npc/outing.js';
import { createWalking } from '../../src/walking.js';
import { createDeckSampler, pickY, sampleTri } from '../../src/streamer.js';
import { decodeTerrainTile, decodeTerrainOverview } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { forecourtGrade, stationGrade, severancePaving } from '../../scripts/fit-seoul-station.mjs';
import { heightAt } from '../../scripts/bake-props.mjs';

const file = name => Uint8Array.from(readFileSync('public/chunks/' + name + '.bin')).buffer;
const sample = (t, x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);

function checkRail(old, current, rail) {
  let samples = 0;
  for (const lines of Object.values(rail.t)) for (const [, path] of lines) {
    let x = 0, z = 0;
    for (let i = 0; i < path.length; i += 3) {
      const u = x, v = z;
      x += path[i] / 10;
      z += path[i + 1] / 10;
      if (!i || Math.max(x,u) < -704 || Math.min(x,u) > -589 || Math.max(z,v) < 1214 || Math.min(z,v) > 1388) continue;
      const count = Math.ceil(Math.hypot(x-u, z-v));
      for (let j = 0; j <= count; j++) for (const dx of [-2,0,2]) {
        const a = u + (x-u)*j/count + dx, b = v + (z-v)*j/count;
        assert.equal(sample(old,a,b), sample(current,a,b), 'rail grade changed at ' + [a,b]);
        samples++;
      }
    }
  }
  assert.ok(samples > 100);
  return samples;
}

// The 5.86 m pavement under the balcony in (-2,2) has three cross
// sections of six vertices each, including the kerb and its markings.
const balconyPavement = 3 * 6;
// Cleared houses in Manri-dong (x -999 to -926, z 1094 to 1246) no longer cut
// into the pavement, so it runs on past them. The carriageways are the same.
const clearedPavement = 186;
// A street that widens step by step keeps its pavement: four more cross sections
// in (-2,2) and seven in (-1,2).
const taperPavement = 4 * 6, taperPavementEast = 7 * 6;
// Two houses found missing in Namchang-dong (x -57, z 1070 and 1081) stand at the edge of a
// 4.3 m alley, so nine cross sections of its pavement end in front of them.
const alleyHouses = -9 * 6;

// One corner of a 2.6 m pedestrian path in chunk (-2,2) touches the
// affected triangles. The carriageways and their index buffers must match.
function compareRoads(old, now, tx) {
  const a = old.road, b = now.road;
  assert.deepEqual(old.coll, now.coll, 'station loop and neighbouring building collisions');
  assert.equal(a.pos.length, b.pos.length);
  assert.deepEqual(a.idx, b.idx);
  // Count the drivable surface separately from the estimated crossing
  // panels. Two bends and a split-level arm used to get a panel each.
  const panels=b.detail.reduce((n,d)=>n+(d===2),0);
  assert.equal(b.pos.length/3-panels,tx===-2 ? 16082 + balconyPavement + clearedPavement + taperPavement : 25843 + taperPavementEast + alleyHouses);
  assert.equal(panels,tx===-2 ? 420 : 648);
  if (tx === -2) {
    // Check the outer edge at both ends and in the middle. Extra geometry
    // elsewhere must not hide a gap in this pavement.
    for (const [x,z] of [[-931.673,1100.278], [-928.766,1100.651], [-925.859,1101.025]]) {
      assert.ok(b.pos.some((v,i) => i % 3 === 0 && Math.abs(v-x) < .01 && Math.abs(b.pos[i+2]-z) < .01),
        'missing pavement under balcony at ' + [x,z]);
    }
  }
  const removed=tx===-2 ? [[-875.3,1001.4],[-993.1,1343.8]] : [[-97.1,1158.8]];
  for(let i=0;i<b.detail.length;i++)if(b.detail[i]===2 && !b.uv[i*2] && !b.uv[i*2+1])
    for(const [x,z] of removed)assert.ok(Math.hypot(b.pos[i*3]-x,b.pos[i*3+2]-z)>.1);
  const changed = [];
  for (let i = 0; i < a.pos.length; i++) if (a.pos[i] !== b.pos[i]) changed.push(i);
  if (tx === -1) assert.deepEqual(changed, []);
  else {
    const path = now.roadSegs.find(r => r.c === 7 && Math.abs(r.pts[0][0]+581.4) < .01 && Math.abs(r.pts[0][1]-1282.8) < .01);
    assert.ok(path && Math.abs(path.w-2.6) < .01);
    assert.equal(changed.length, 1);
    const [i] = changed, delta = a.pos[i] - b.pos[i];
    assert.ok(i % 3 === 1 && delta > .053 && delta < .0532);
    const [[x,z],[u,v]] = path.pts, k = path.w / (2*Math.hypot(u-x,v-z));
    assert.ok(Math.hypot(b.pos[i-1]-x-k*(v-z), b.pos[i+1]-z+k*(u-x)) < .003);
    const terrain = heightAt(b.pos[i-1],b.pos[i+1]);
    assert.ok(Math.abs(b.pos[i]-terrain-.065) < .001, 'path lip must stay on terrain');
    let adjacent = 0;
    for (let j = 0; j < b.idx.length; j += 3) {
      const tri = b.idx.subarray(j,j+3);
      if (!tri.includes((i-1)/3)) continue;
      for (const p of tri) {
        const off = 3*p+1, gap = Math.abs(b.pos[off]-b.pos[i]);
        assert.ok(gap <= Math.abs(a.pos[off]-a.pos[i]) && gap < .017);
      }
      adjacent++;
    }
    assert.equal(adjacent, 2, 'two pedestrian triangles meet here');
  }
  return a.pos.length / 3;
}

// Check all three doors across the full width of the historic stairs. A
// threshold alone did not catch the terrain covering the lowest tread.
function checkForecourt(station, lm, before, after) {
  assert.deepEqual(before.cover, after.cover);
  let points = 0;
  for (let i = 0; i < before.heights.length; i++) {
    if (before.heights[i] === after.heights[i]) continue;
    const x = after.x0 + (i % after.n) * after.cell;
    const z = after.z0 + Math.floor(i / after.n) * after.cell;
    assert.ok(x >= -550 && x <= -520 && z >= 1140 && z <= 1190, 'outside old station apron');
    assert.ok(Math.abs(after.heights[i] - before.heights[i]) <= .501, 'excessive station terrain correction');
    points++;
  }
  assert.equal(points, 18);
  for (let i = -72; i <= 72; i++) {
    const z = station.z + i / 10;
    const riser = lm.platformAt(station.x + 40.1, z) - sample(after, station.x + 40.31, z);
    assert.ok(riser > .04 && riser < .19, 'lowest tread buried or too high at ' + z);
  }
}

export async function checkApproaches(station, lm, coll, rail) {
  const bytes = file('height_-1_1'), plain = forecourtGrade(bytes, true);
  const former = stationGrade(plain, true);
  assert.ok(forecourtGrade(plain).equals(Buffer.from(bytes)), 'apply the historic forecourt');
  checkForecourt(station, lm, decodeTerrainTile(plain), decodeTerrainTile(bytes));
  assert.ok(stationGrade(bytes).equals(Buffer.from(bytes)), 'apply the five landing elevations');
  const lawn = severancePaving(bytes, true), paved = severancePaving(lawn);
  assert.ok(paved.equals(Buffer.from(bytes)), 'apply the Severance apron outside the station');
  const t = decodeTerrainTile(lawn), current = decodeTerrainTile(paved);
  assert.deepEqual(current.heights, t.heights);
  assert.equal(paved.filter((v, i) => lawn[i] !== v).length, 8, 'only eight cover values');
  for (const [x, z] of [[-420,1040], [-420,1050], [-420,1060], [-410,1050],
                        [-410,1060], [-410,1070], [-400,1060], [-400,1070]]) {
    const i = (x-t.x0)/t.cell + (z-t.z0)/t.cell*t.n;
    assert.equal(t.cover[i], 2);
    assert.equal(current.cover[i], 0);
  }
  const railSamples = checkRail(decodeTerrainTile(former), decodeTerrainTile(bytes), rail);
  const loaded = new Map(), saved = globalThis.self;
  let message, vertices = 0;
  try {
    const worker = new URL('../../src/chunk-worker.js', import.meta.url);
    globalThis.self = { postMessage: r => { message = r; }, location: { href: worker.href } };
    await import(worker.href);
    self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(file('terrain_overview')) } });
    assert.equal(message.type, 'ready');
    for (const tx of [-2,-1]) {
      const x = tx === -2 ? -2 : 0;
      const extraDemBufs = [file('height_'+x+'_1'), file('height_-1_0'), file('height_'+x+'_0')];
      const build = demBuf => {
        self.onmessage({ data: { type: 'build', buffer: file('c_'+tx+'_2'), lod: 'near', demBuf, extraDemBufs } });
        assert.equal(message.type, 'built', message.message);
        return message;
      };
      const old = build(former), now = build(bytes), key = tx + ',2';
      vertices += compareRoads(old, now, tx);
      loaded.set(key, { tx, tz: 2, lod: 'near', rs: now.roadSegs });
      coll.setChunk(key, now.coll, now.bounds);
      coll.setRoad(key, now.road, now.roadSegs);
    }
  } finally { globalThis.self = saved; }
  // The eleven flat Seoullo paths accounted for 364 vertices. The worker
  // count before and after their removal is verified by seoullo-walks.mjs.
  assert.equal(vertices, 43393 - 364 - 3*12 + balconyPavement + clearedPavement + taperPavement + taperPavementEast + alleyHouses, 'review road mesh changes at Seoul Station');
  const deck = createDeckSampler(loaded, () => loaded.size);
  const surface = (x,z,y,step = 1.2) => {
    const g = heightAt(x,z), r = coll.roadAt(x,z,y+step,y);
    return Math.max(g, lm.platformAt(x,z,y,step), pickY(pickY(g,r,y),deck(x,z,y,step),y));
  };
  const person = { position: new Vector3(), rotation: { set() {} },
    userData: Object.fromEntries(['la','ra','ll','rl'].map(k => [k,{ rotation:{} }])) };
  let frames = 0;
  for (const z of [-5.2,0,5.2,100,110,120,130,140]) {
    const old = z < 40, x = old ? 39.05 : -3.75;
    const target = new Vector3(station.x+x, 0, station.z+z);
    const apron = new Vector3(station.x+(old ? 84 : 86), 0, station.z+(old ? -18 : 148));
    const straight = new Vector3(station.x+(old ? 69 : 35), 0, station.z+z);
    const stop = target.clone();
    stop.x -= .25;
    assert.ok(coll.push(stop,.35,heightAt(stop.x,stop.z)+.5), 'closed wall at ' + z);
    for (const [from,to,speed] of [[apron,target,1.4],[apron,target,5],[straight,target,1.4],[straight,target,5],[target,apron,5]]) {
      const pos = from.clone(), v = to.clone().sub(from);
      pos.y = surface(pos.x,pos.z,Infinity);
      const st = { pos, vy:0, onGround:true, yaw:0, walkPhase:0, camYaw:Math.atan2(v.x,v.z)-Math.PI };
      const keys = new Set(speed === 5 ? ['KeyW','ShiftLeft'] : ['KeyW']);
      const { updateWalk } = createWalking([coll,st,{},{},keys,new Vector3()], [heightAt,surface,()=>{},()=>person], {});
      const duration = v.length()/speed, n = Math.ceil(duration*30);
      for (let i = 0; i < n; i++) {
        const y = pos.y;
        updateWalk(duration/n);
        assert.ok(st.onGround && Math.abs(pos.y-y) <= .201, 'step at ' + [z, i]);
        assert.ok(Math.hypot(pos.x-from.x-v.x*(i+1)/n,pos.z-from.z-v.z*(i+1)/n) < .002, 'blocked at ' + [z, i]);
      }
      frames += n;
    }
  }
  // Follow the two live outing targets, from the new east entrance to the
  // old clock. Their saved pin coordinates lie behind a wall and in traffic.
  const json = path => JSON.parse(readFileSync('public/'+path+'.json','utf8'));
  const { origin:o } = json('chunks/manifest');
  const local = json('data/npc/seoul-citizens').citizens.find(n => n.anchors.leisure.label === '서울역');
  const { first,street } = destinations(local,json('data/world-static').heroLandmarks);
  const [pos,goal] = [first,street].map(stop => {
    const { lat,lon } = walkingPoint(stop);
    return new Vector3((lon-o.lon)*o.kx,0,(o.lat-lat)*o.kz);
  });
  assert.ok(Math.hypot(pos.x+577,pos.z-1297) < 1 && Math.hypot(goal.x+530,goal.z-1178) < 1);
  const v = goal.clone().sub(pos);
  pos.y = surface(pos.x,pos.z,Infinity);
  const st = { pos, vy:0, onGround:true, yaw:0, walkPhase:0, camYaw:Math.atan2(v.x,v.z)-Math.PI };
  const { updateWalk } = createWalking([coll,st,{},{},new Set(['KeyW']),new Vector3()], [heightAt,surface,()=>{},()=>person], {});
  const duration = v.length()/1.4, n = Math.ceil(duration*30);
  for (let i = 0; i < n; i++) {
    updateWalk(duration/n);
    assert.ok(st.onGround && !coll.inTrafficLane(pos.x,pos.z,pos.y), 'station outing at frame ' + i);
  }
  assert.ok(Math.hypot(pos.x-goal.x,pos.z-goal.z) < .002, 'reachable old clock');
  frames += n;
  console.log('[PASS] Station access', { vertices, railSamples, frames });
}
