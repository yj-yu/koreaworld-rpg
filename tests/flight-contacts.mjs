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
  return { st, pos, flyVel, velocity, step };
}

// What one step without input leaves of a velocity: the suit glides on and sheds little.
// Above the speed limit of its height it brakes harder.
const kept = (v, over = false, fps = 20) => {
  const s = Math.hypot(...v);
  return 1 - Math.min(2.2 * s, over ? Math.max(60, 40 + .35 * s) : 18 + .2 * s) / fps / s;
};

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
    // The blow throws the suit back a little, never by more than 9 m/s.
    assert.ok(f.pos.z <= -495);
    assert.ok(f.flyVel.z > -12 && f.flyVel.z <= 9, 'no hidden boost against the wall: ' + [fps, d, f.pos.z, f.flyVel.z]);
    assert.deepEqual(f.velocity, f.flyVel);
    const atWall = f.pos.z;
    for (let k = 0; k < fps; k++) f.step([-1,0,true,0]);
    assert.ok(f.pos.z > atWall, 'can back away within a second');
    trials++;
  }
}

// Oblique contact takes the inward component, gives a little back and drags on the rest. A surface behind
// the obstacle must not lift the pilot or start a water skim.
{
  const c = new ChunkCollider();
  c.propObstacles = [box(90,70)];
  const f = fly(c, [90,5,71], [120,15,-180], 20, (x,z) => z < 70 ? 52 : 0, (x,z) => z < 70 ? 3 : 0);
  const frame = f.step();
  const k = kept([120,15,-180]);
  close(f.pos.x, 90 + 120*k/20);
  close(f.pos.z, 70.61);
  close(f.pos.y, 5 + 15*k/20);
  close(f.flyVel.y, 15*k);
  close(f.flyVel.z, 9);
  close(f.flyVel.x, 120*k - 45*k);
  assert.equal(frame.nz, 1);
  assert.ok(frame.hit > 100, 'the wall is felt');
  assert.equal(frame.skim,null);
}

// Crossing a raised landmark can be legal below or above it. Use the
// interpolated height at the face, even while descending from above.
{
  const c = new ChunkCollider();
  const sign = { ...box(90,70,.25,16), low:13 };
  c.addExtra([sign]);
  const pass = (y, vy) => fly(c,[90,y,75],[0,vy,-200]).step();
  for (const [y,vy] of [[12,0],[18,0],[12,-50],[15,120]]) close(pass(y,vy).speed,200*kept([0,vy,-200]));
  for (const [y,vy] of [[14,0],[17,-100],[12,90]]) close(pass(y,vy).speed,9);
  c.removeExtra([sign]);
  close(pass(14,0).speed,200*kept([0,0,-200]));

  // A real roof can catch a descending pilot without ejecting them
  // through the closest facade. Preserve deliberate landings with C.
  const roof = box(90,70,18,16);
  c.setChunk('0,0',[roof]);
  const f = fly(c,[90,17,72],[0,-80,-130]);
  f.touch = f.step().touch;
  close(f.pos.y,17);
  close(f.pos.z,72-130*kept([0,-80,-130])/20);
  assert.ok(f.touch > 50, 'the roof is felt');
  close(f.flyVel.y,0);
  // The last metre is a slow settle onto the roof, not a drop.
  const land = fly(c,[90,17.01,66],[0,-5,-4]);
  let touch = land.step([0,0,false,-1]), steps = 1;
  while (touch.land === null && steps < 30) { touch = land.step([0,0,false,-1]); steps++; }
  assert.equal(touch.land,16);
  assert.ok(steps > 1 && touch.touch < 5, 'soft: ' + touch.touch);
  close(land.pos.y,16);
  assert.ok(land.pos.z > 65 && land.pos.z < 66);
  const up = fly(c,[90,14,72],[0,30,-130]);
  up.step();
  close(up.pos.z,70.61);
  close(up.flyVel.y,30*kept([0,30,-130]));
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
  const open = 83 - 200*kept([0,0,-200])/20;
  close(pass(5),77.61);
  close(pass(10),open);
  c.setRoad('0,0',null);
  close(pass(5),open);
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
  close(f.flyVel.length(),9);
  setHanBridgePacked([]);
}

// A thin stretch crosses negative cell boundaries and sits directly
// below a second one. Changing or clearing the data drops old owners.
{
  const deck = (x,y) => [0,12, x,-256, 1,0, 0,570, y,0,y,5,565,570,y];
  // Rows 0 and 2 to 5 belong to bridges with a surveyed profile (src/han-survey.js), so the test decks take rows without one.
  const away = deck(1e5,14);
  setHanBridgePacked([away,deck(-520,14),away,away,away,away,deck(-520,26)]);
  for (const x of [-512.01,-512,-256.01,-256,-.01,0]) {
    assert.equal(bridgeSurfaceAt(x,-256),26);
    assert.equal(bridgeSurfaceAt(x,-256,1,18),14);
    close(bridgeCeilAt(x,-256,17,27),23.8);
  }
  assert.ok(nearDeckWalls(-528,-256,8));
  assert.ok(!nearDeckWalls(-529,-256,8));
  assert.ok(nearDeckWalls(-529,-256,9));
  setHanBridgePacked([away,deck(800,19)]);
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
  close(air.pos.z,220-.1*FLY_TOP*kept([0,0,-FLY_TOP],true,10));
}
// Meeting a wall: at a slant the view turns along it and the flight goes on,
// head on the suit is thrown back and falls short of grip, then recovers.
for (const fps of [20,60,120]) {
  const meet = (deg, keys = [1,0,false,0]) => {
    const c = new ChunkCollider(); c.setChunk('0,0',[box(210,150,2,400)]);
    const a = deg * Math.PI / 180, f = fly(c,[210,60,175],[40*Math.sin(a),0,-40*Math.cos(a)],fps);
    f.st.camYaw = -a; let shock = 0;
    for (let i = 0; i < 3 * fps; i++) shock = Math.max(shock, f.step(keys).shock);
    return { ...f, shock };
  };
  const slant = meet(50), head = meet(0), firm = meet(50,[1,-1,false,0]);
  assert.ok(slant.st.camYaw < -1.45 && slant.st.camYaw > -1.8, 'turns along the wall: ' + slant.st.camYaw);
  assert.ok(slant.flyVel.x > 34 && slant.pos.z > 150.6, 'flies on: ' + slant.flyVel.x);
  assert.ok(head.shock > .8 && head.st.camYaw === 0 && head.pos.z < 153, 'head on: ' + [head.shock, head.st.camYaw, head.pos.z]);
  assert.ok(Math.abs(head.st.flight.tilt) < .4, 'upright at the wall');
  assert.ok(firm.st.camYaw > slant.st.camYaw, 'the stick has the last word');
}
// The suit has weight. These are the numbers a pilot feels.
{
  const c = new ChunkCollider(), P = [0,250,0];
  const fly250 = (v = [0,0,0]) => fly(c, P, v, 60);
  const many = (f, keys, n, each) => { let r; for (let i = 0; i < n; i++) { r = f.step(keys); each?.(r, f); } return r; };
  // Letting go at 500 km/h: still moving after 2 s, hanging still in the end.
  const glide = fly250([0,0,-139]);
  many(glide, idle, 120);
  assert.ok(glide.flyVel.length() > 40 && glide.flyVel.length() < 100, 'glides: ' + glide.flyVel.length());
  many(glide, idle, 600); assert.equal(glide.flyVel.length(), 0);
  // The air brake stops far shorter, and never throws the suit backwards.
  const stop = fly250([0,0,-139]), free = glide.pos.z;
  many(stop, [-1,0,false,0], 90);
  assert.ok(Math.abs(stop.flyVel.z) < 40 && stop.pos.z > free * .5, 'brakes');
  // A right turn banks right, leads the camera, and keeps its height.
  const turn = fly250([0,0,-139]); let bank = 0;
  const r = many(turn, [1,1,true,0], 90, q => { bank = Math.max(bank, q.bank); });
  assert.ok(bank > .7 && r.bank > .5 && turn.pos.x > 20, 'turns right');
  assert.ok(Math.abs(turn.pos.y - 250) < .5);
  many(turn, forward, 180, q => { bank = q.bank; }); assert.ok(Math.abs(bank) < .05, 'levels out');
  // Upright when hanging, flat at speed, feet first when braking.
  assert.ok(Math.abs(many(fly250(), idle, 60).tilt) < .02);
  assert.ok(many(fly250(), forward, 300).tilt > 1.25);
  const flare = fly250([0,0,-139]); many(flare, forward, 60); assert.ok(many(flare, [-1,0,false,0], 60).tilt < .8);
  // Whatever the frame rate, the same second of flight ends in about the same place.
  const ends = [30,60,144].map(fps => { const f = fly(c, P, [0,0,-60], fps); for (let i = 0; i < fps * 2; i++) f.step(i < fps ? [1,1,true,0] : idle); return f.pos.clone(); });
  for (const e of ends) assert.ok(e.distanceTo(ends[1]) < ends[1].length() * .05, 'frame rate ' + ends.map(q => q.toArray().map(Math.round)).join(' | '));
}
{
  // Stick, landings and wind.
  const c = new ChunkCollider(), go = (f, keys, n) => { let r; for (let i = 0; i < n; i++) { r = f.step(keys); if (r.land !== null) break; } return r; };
  const half = fly(c, [0,250,0], [0,0,0], 60); go(half, [.5,0,false,0], 300); close(half.flyVel.length(), 20, .1);
  const turn = fly(c, [0,250,0], [0,0,-60], 60); go(turn, [.01,1,false,0], 60); assert.ok(turn.pos.x > 5 && turn.flyVel.length() > 35, 'sideways alone turns a fast flight');
  // The usual view from behind and above flies level, further down dives.
  const pos = new Vector3(0,250,0), st = { pos, flyVel: new Vector3(), camPitch: .2, camYaw: 0 };
  const step = createFlightStep(st, new Vector3(), c, flat, flat, flat, () => {});
  for (let i = 0; i < 120; i++) step(1/60, forward, pos.y); close(pos.y, 250);
  st.camPitch = .6; for (let i = 0; i < 60; i++) step(1/60, forward, pos.y); assert.ok(pos.y < 230);
  // With force, softly, running, and into the water.
  assert.ok(go(fly(c, [0,60,0], [0,0,0], 60), [0,0,true,-1], 600).touch > 40);
  assert.ok(go(fly(c, [0,60,0], [0,0,0], 60), [0,0,false,-1], 900).touch < 6);
  const run = go(fly(c, [0,9,0], [0,0,-30], 60), [1,0,false,-1], 400); assert.ok(run.land === 0 && run.run > 5 && run.run < 14, 'runs on: ' + run.run);
  const sea = fly(c, [0,5,0], [0,0,0], 60, flat, () => 3); assert.equal(go(sea, [0,0,false,-1], 40).land, null); assert.equal(go(sea, [0,0,false,-1], 60).land, 0); close(sea.pos.y, 3.55);
  // Wind: still air leaves the hover alone, a tower to windward makes it rough, ground level is calm.
  const blow = (y, wall, w) => { const p = new Vector3(0,y,0), s = { pos: p, flyVel: new Vector3(), camPitch: 0, camYaw: 0 }, r = { roofAt: (x, z) => wall && x < -8 ? 300 : -1e9, roadCeilAt: () => Infinity, push() {}, lastRoof: 'kept' };
    const a = createFlightStep(s, new Vector3(), r, flat, flat, flat, () => {}); let most = 0; for (let i = 0; i < 900; i++) { s.flight.wind.x = w; most = Math.max(most, a(1/60, idle, p.y).gust.length()); } assert.equal(r.lastRoof, 'kept'); assert.ok(p.length() - y < 20); return most; };
  assert.equal(blow(60, false, 0), 0); assert.ok(blow(60, true, 8) > blow(60, false, 8) && blow(1, false, 8) < blow(60, false, 8) * .4);
}
console.log('[PASS] Flight wall approaches',trials,'glancing, passage, roof, road, Han rail and mountain');
