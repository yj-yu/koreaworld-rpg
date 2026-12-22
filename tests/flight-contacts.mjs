// Sky suit contacts use the same collider in the client and the PC session.
// Each approach starts outside the body radius. The old endpoint query
// could leave the pilot on the far side of a wall even at 120 Hz.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { createFlightStep, FLY_MAX, FLY_TOP } from '../src/autofly.js';
import { ChunkCollider } from '../src/streamer.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES, deckYAt, bridgeSurfaceAt, bridgeCeilAt, nearDeckWalls } from '../src/han-geo.js';

const close = (actual, expected, eps = 1e-7) =>
  assert.ok(Math.abs(actual - expected) <= eps, actual + ' vs ' + expected);
const flat = () => 0, idle = [0,0,false,0], forward = [1,0,true,0];
const box = (x, z, width = .12, top = 40) => {
  const x0 = x - 60, x1 = x + 60, z0 = z - width;
  return { x0, x1, z0, z1:z, top, pts:[x0,z0,x1,z0,x1,z,x0,z] };
};
function fly(coll, start, v, fps = 20, ground = flat, cover = flat) {
  const pos = new Vector3(...start), flyVel = new Vector3(...v), velocity = new Vector3();
  const st = { pos, flyVel, camPitch:0, camYaw:0 };
  const update = createFlightStep(st, velocity, coll, flat, cover, ground, () => {});
  function step(input = idle) {
    const f = update(1/fps, input, pos.y - ground(pos.x,pos.z));
    assert.ok([...pos, ...flyVel, ...velocity, f.speed].every(Number.isFinite));
    return f;
  }
  return { pos, flyVel, velocity, step };
}

let trials = 0;
for (const fps of [20,30,60,120,240]) for (const width of [.12,2,16]) {
  const c = new ChunkCollider();
  // Include a negative tile seam and force the spatial index path.
  const wall = box(-84, -500, width);
  c.setChunk('-1,-2', [wall,...Array.from({ length:48 }, (_,i) => box(-400,-600-i))]);
  for (const d of [.601,1,1.4,1.8]) {
    const f = fly(c, [-84,15,-500+d], [0,0,-FLY_MAX], fps);
    for (let k = 0; k < 10; k++) {
      f.step(forward);
      assert.ok(f.pos.z >= -499.4, [fps,width,d,k,f.pos.z].join(','));
    }
    // At 240 Hz a single acceleration step is shorter than the 1 cm separation.
    assert.ok(f.pos.z <= -499.39 + 1e-7);
    assert.ok(Math.abs(f.flyVel.z) < 4, 'no hidden boost against the wall');
    assert.deepEqual(f.velocity, f.flyVel);
    const atWall = f.pos.z;
    f.step([-1,0,true,0]);
    assert.ok(f.pos.z > atWall, 'can back away immediately');
    trials++;
  }
}

// Oblique contact consumes only the inward component. A surface behind
// the obstacle must not lift the pilot or start a water skim.
{
  const c = new ChunkCollider();
  c.propObstacles = [box(90,70)];
  const f = fly(c, [90,5,71], [120,15,-180], 20, (x,z) => z < 70 ? 52 : 0, (x,z) => z < 70 ? 3 : 0);
  const frame = f.step();
  close(f.pos.x, 90 + 120*.85/20);
  close(f.pos.z, 70.61);
  close(f.pos.y, 5 + 15*.85/20);
  close(f.flyVel.y, 15*.85);
  close(f.flyVel.z, 0);
  close(frame.speed, 120*.85);
  assert.equal(frame.skim,null);
}

// Crossing a raised landmark can be legal below or above it. Use the
// interpolated height at the face, even while descending from above.
{
  const c = new ChunkCollider();
  const sign = { ...box(90,70,.25,16), low:13 };
  c.addExtra([sign]);
  const pass = (y, vy) => fly(c,[90,y,75],[0,vy,-200]).step();
  for (const [y,vy] of [[12,0],[18,0],[12,-50],[15,120]]) close(pass(y,vy).speed,170);
  for (const [y,vy] of [[14,0],[17,-100],[12,90]]) close(pass(y,vy).speed,0);
  c.removeExtra([sign]);
  close(pass(14,0).speed,170);

  // A real roof can catch a descending pilot without ejecting them
  // through the closest facade. Preserve deliberate landings with C.
  const roof = box(90,70,18,16);
  c.setChunk('0,0',[roof]);
  const f = fly(c,[90,17,72],[0,-80,-130]);
  f.step();
  close(f.pos.y,17);
  close(f.pos.z,72-130*.85/20);
  close(f.flyVel.y,0);
  const land = fly(c,[90,17.01,66],[0,-5,-4]);
  assert.equal(land.step([0,0,false,-1]).land,16);
  close(land.pos.y,17);
  close(land.pos.z,66-4*.85/20);
  const up = fly(c,[90,14,72],[0,30,-130]);
  up.step();
  close(up.pos.z,70.61);
  close(up.flyVel.y,25.5);
}

// A road wall lives in a separate spatial index. The start and end
// need not share a road cell, and detaching a tile must drop its wall.
{
  const c = new ChunkCollider();
  c.setRoad('0,0',{
    pos:[68,3,77, 75,3,77, 75,6,77],
    norm:[0,0,1, 0,0,1, 0,0,1], idx:[0,1,2], detail:[-1,-1,-1]
  });
  const pass = y => {
    const f = fly(c,[72,y,83],[0,0,-200]);
    f.step();
    return f.pos.z;
  };
  close(pass(5),77.61);
  close(pass(10),74.5);
  c.setRoad('0,0',null);
  close(pass(5),74.5);
}

// The Han's guardrails do not belong to either the building or road grid.
{
  const { packed, rail } = JSON.parse(readFileSync(new URL('../public/data/han-river.json',import.meta.url)));
  setHanBridgePacked(packed,rail);
  const b = HAN_BRIDGE_PROFILES[0], d = b.decks[0], s = (d.sa + d.sb) / 2;
  const x = b.x1 + s*b.ux, z = b.z1 + s*b.uz, a = d.w/2 - 2;
  const f = fly(new ChunkCollider(),[x-b.uz*a,deckYAt(d,s)+1,z+b.ux*a],[-200*b.uz,0,200*b.ux]);
  f.step();
  close((f.pos.z-z)*b.ux - (f.pos.x-x)*b.uz, d.w/2-.61,.0001);
  close(f.flyVel.length(),0);
  setHanBridgePacked([]);
}

// A thin stretch crosses negative cell boundaries and sits directly
// below a second one. Changing or clearing the data drops old owners.
{
  const deck = (x,y) => [0,12, x,-256, 1,0, 0,570, y,0,y,5,565,570,y];
  setHanBridgePacked([deck(-520,14),deck(-520,26)]);
  for (const x of [-512.01,-512,-256.01,-256,-.01,0]) {
    assert.equal(bridgeSurfaceAt(x,-256),26);
    assert.equal(bridgeSurfaceAt(x,-256,1,18),14);
    close(bridgeCeilAt(x,-256,17,27),23.8);
  }
  assert.ok(nearDeckWalls(-528,-256,8));
  assert.ok(!nearDeckWalls(-529,-256,8));
  assert.ok(nearDeckWalls(-529,-256,9));
  setHanBridgePacked([deck(800,19)]);
  assert.equal(bridgeSurfaceAt(0,-256),null);
  assert.equal(bridgeSurfaceAt(1050,-256),19);
  setHanBridgePacked([]);
  assert.ok(!nearDeckWalls(1050,-256,8));
}

// High terrain still needs local contacts above 700 m sea level.
// A long dive after high altitude must not run out of contact steps.
{
  const c = new ChunkCollider();
  c.setChunk('0,0',[box(210,150,.12,850)]);
  const f = fly(c,[210,805,220],[0,0,-FLY_TOP],10,() => 780);
  f.step();
  close(f.pos.z,150.61);
  const air = fly(c,[210,1600,220],[0,0,-FLY_TOP],10,() => 780);
  c.slideFlight = () => assert.fail('wall query above skyline');
  air.step();
  close(air.pos.z,220-.07*FLY_TOP);
}
console.log('[PASS] Flight wall approaches',trials,'glancing, passage, roof, road, Han rail and mountain');
