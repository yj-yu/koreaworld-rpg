// Match each live placement to the source buildings and check both LOD
// transitions, the night channels and the clear space under the overhangs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Box3, Group, Scene, Vector3 } from 'three';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const heights = new Map([
  ['jeju-dream-tower', 169],
  ['daegu-the-arc', 19.8], ['yeosu-sky-tower', 67],
  ['busan-maritime-museum', 34.9],
  ['gangneung-skybay', 91.64], ['busan-nurimaru', 24.6], ['gyeongju-jungdo-tower', 68],
  ['incheon-g-tower', 145.8], ['sokcho-expo-tower', 73.4], ['yeosu-sonocalm', 100.2],
]);
const json = path => JSON.parse(readFileSync(path));
const { origin } = json('public/chunks/manifest.json');
const catalog = json('public/data/landmarks-meta.json');
catalog.meta = catalog.meta.filter(m => heights.has(m.id));
const en = json('public/i18n/en.json');

function checkSite(e) {
  const { id, x, z } = e;
  const sites = WORLD_STATIC.heroLandmarks.filter(s => s.id === id);
  assert.equal(sites.length, 1);
  const site = sites[0];
  assert.ok(site.est && site.kr && e.approxFacade && e.approxDims && en[site.name]);
  const spec = json('contributions/assets/' + id + '.json');
  assert.deepEqual([e.lon, e.lat], spec.origin);
  assert.deepEqual(spec.files, [e.glb]);
  const glb = inspectGlb(readFileSync('public/' + e.glb));
  const museum = id === 'busan-maritime-museum';
  const [triangles, kib] = {
    'jeju-dream-tower': [12000, 450],
    'busan-maritime-museum': [14000, 500],
    'gangneung-skybay': [14000, 490],
    'busan-nurimaru': [15000, 510],
    'gyeongju-jungdo-tower': [17000, 620],
    'incheon-g-tower': [14500, 510],
    'sokcho-expo-tower': [16000, 575],
    'yeosu-sonocalm': [16000, 580],
  }[id] ?? [12000, 350];
  assert.ok(glb.drawCalls <= 4 && glb.tris <= triangles && glb.bytes < kib * 1024, id);
  assert.ok(glb.min[1] < 0 && Math.abs(glb.max[1] - heights.get(id)) < .05, id);
  const exclusion = heroLandmarkExclusion(site,
    lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz);
  const entrance = {
    'busan-maritime-museum': [11.5, 75],
    'gangneung-skybay': [19, 18],
    'busan-nurimaru': [0, -35],
    'gyeongju-jungdo-tower': [0, 17],
    'incheon-g-tower': [12, 21],
    'sokcho-expo-tower': [-4.5, 9],
    'yeosu-sonocalm': [-7.5, 16],
  }[id];
  if (entrance) {
    assert.ok(site.excludeYards && exclusion.poly, 'keep procedural parking and lamps off the model');
    const [u, v] = entrance;
    const c = Math.cos(e.ry), s = Math.sin(e.ry);
    assert.ok(pointInPoly(x + u*c + v*s, z - u*s + v*c, exclusion.poly), id + ' entrance within yard mask');
  }
  // Include the neighbours across the junction in Jeju. Expanding the mask into either would erase real blocks.
  const bounds = [x - 180, z - 180, x + 180, z + 180].map(String);
  const buildings = JSON.parse(execFileSync(process.execPath,
    ['scripts/palaces/dump-korea-buildings.mjs', ...bounds]));
  const hits = buildings.filter(({ pts }) => {
    let cx = 0, cz = 0;
    for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
    return heroLandmarkHitsBuilding(exclusion, pts, cx * 2 / pts.length, cz * 2 / pts.length);
  });
  assert.equal(hits.length, museum ? 2 : 1, id + ' changed neighbours');
  assert.equal(hits.filter(b => pointInPoly(x, z, b.pts)).length, 1, id + ' anchor outside source building');
  if (museum) {
    // Address each source footprint separately. They overlap near the wing's centre.
    // The source heights are estimates, independent of the model's roof and walking surfaces.
    const heightsAt = (u, v) => hits.filter(b => pointInPoly(x + u, z + v, b.pts)).map(b => b.h);
    assert.deepEqual(heightsAt(0, 0), [35], 'exhibition hall at the museum anchor');
    assert.deepEqual(heightsAt(-10, -84), [13], 'linked wing north of the hall');
  }
}

// Start facing inward from a local approach and use the real walking capsule.
function approach(e, coll, lateral, distance, base, yaw = e.ry) {
  const c = Math.cos(yaw), s = Math.sin(yaw), foot = e.y + base;
  const pos = new Vector3(e.x + lateral*c + distance*s, foot, e.z - lateral*s + distance*c);
  const state = { pos, camYaw: yaw, yaw, onGround: true, vy: 0, walkPhase: 0 };
  const actor = new Group();
  for (const k of ['la','ra','ll','rl']) actor.userData[k] = new Group();
  const keys = new Set(['KeyW']);
  const surface = (x, z, y, step) => Math.max(foot, manager.platformAt(x, z, y, step));
  const walk = createWalking([coll, state, {}, {}, keys, new Vector3()],
    [() => foot, surface, () => {}, () => actor], { t: [], lsK: [] });
  const depth = () => (pos.x - e.x)*s + (pos.z - e.z)*c;
  return { pos, walk, keys, depth };
}

function walkToMuseum(e, coll) {
  const { pos, walk, keys, depth } = approach(e, coll, 11.5, 77, 0);
  const levels = new Set();
  for (let i = 0; i < 370; i++) {
    walk.updateWalk(.1);
    levels.add(Math.round((pos.y - e.y) * 1000));
  }
  assert.equal(levels.size, 33, 'all 32 risers accessible without jumping');
  assert.ok(Math.abs(pos.y - e.y - 5.6) < .01, 'terrace elevation');
  assert.ok(depth() > 30 && depth() < 30.4, 'stop outside the glass doors');
  keys.clear();
  keys.add('KeyS');
  for (let i = 0; i < 355; i++) walk.updateWalk(.1);
  assert.ok(depth() > 78 && Math.abs(pos.y - e.y) < .01, 'return to the plaza');
}

function walkFlight(e, coll, side, lateral, from, base, target, top, doorway = false) {
  const { pos, walk, keys, depth } = approach(e, coll, lateral, from, base, e.ry + side*Math.PI/2);
  const label = e.id + ' approach ' + side;
  for (let i = 0; i < 265 && (doorway || depth() > target); i++) walk.updateWalk(.05);
  assert.ok(Math.abs(depth() - target) < .09, label + ' clearance');
  assert.ok(Math.abs(pos.y - e.y - top) < .01, label + ' landing');
  keys.clear();
  keys.add('KeyS');
  for (let i = 0; i < 265 && depth() < from; i++) walk.updateWalk(.05);
  assert.ok(depth() >= from && Math.abs(pos.y - e.y - base) < .01, label + ' descent');
}

// The Daejeon tower and the Cheongju hall are built by scripts/regional-landmarks/chungcheong/big-buildings.mjs. Their files are
// checked by tests/bespoke-landmarks.mjs, here they must replace one building each and keep the neighbours and the plaza.
for (const [id, check] of [
  ['daejeon-expo-tower', ({ solid, h }) => {
    assert.equal(h, 193);
    assert.ok(solid(0, 0, 1.6) && solid(20, 0, 180) && !solid(-20, 0, 180) && !solid(5, 23, 1.6), 'tapering tower, open doors');
  }],
  ['cheongju-culture-factory', ({ solid, hits, buildings }) => {
    assert.equal(hits[0].h, 36, 'replace only the stepped hall');
    assert.ok(buildings.some(b => b.h === 41.5 && !hits.includes(b)), 'preserve the adjacent art museum');
    assert.ok(solid(-30, 38, 1.6) && !solid(10, 38, 1.6), 'open west lawn');
    assert.ok(!solid(-7, 19, 1.6) && solid(-7, 16, 1.6), 'atrium doors');
  }],
]) {
  const { hero, meta: m } = json('scripts/regional-landmarks/bespoke/' + id + '.json');
  const x = (hero.lon - origin.lon) * origin.kx, z = (origin.lat - hero.lat) * origin.kz;
  const area = heroLandmarkExclusion(hero, lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz);
  const buildings = JSON.parse(execFileSync(process.execPath, ['scripts/palaces/dump-korea-buildings.mjs', ...[x - 180, z - 180, x + 180, z + 180].map(String)]));
  const hits = buildings.filter(({ pts }) => {
    let cx = 0, cz = 0;
    for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
    return heroLandmarkHitsBuilding(area, pts, cx * 2 / pts.length, cz * 2 / pts.length);
  });
  assert.equal(hits.length, 1, id + ' changed neighbours');
  assert.ok(pointInPoly(x, z, hits[0].pts), id + ' anchor outside source building');
  const solid = (u, v, y) => m.coll.some(c => u >= c[0] && u <= c[1] && v >= c[2] && v <= c[3] && y <= c[4] && y >= (c[6] ?? -Infinity)); // c[6]: lower edge of a canopy
  check({ solid, hits, buildings, h: hero.h });
}

const restore = localLandmarkFiles();
const local = globalThis.fetch;
globalThis.fetch = async url => url === 'data/landmarks-meta.json' ? Response.json(catalog) : local(url);
let manager, scale = 1;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  let sampling = false;
  const museum = WORLD_STATIC.heroLandmarks.find(l => l.id === 'busan-maritime-museum');
  const mx = (museum.lon - origin.lon) * origin.kx, mz = (origin.lat - museum.lat) * origin.kz;
  const atApron = (x,z) => Math.hypot(x - mx + 61.84, z - mz - 45.65) < .1;
  const atBridge = (x,z) => Math.hypot(x - 191790.51, z - 267819.12) < .15;
  manager = createLandmarkManager({ scene: new Scene(), origin, coll, nearScale: () => scale,
    hasTerrainAt: (x,z) => sampling && (atApron(x,z) || atBridge(x,z)),
    heightAt: (x,z) => atApron(x,z) ? 3.2 : atBridge(x,z) ? 23.4 : 7.23 });
  assert.deepEqual(new Set(manager.entries.map(e => e.id)), new Set(heights.keys()));
  for (const e of manager.entries) {
    checkSite(e);
    const at = d => manager.update({ x: e.x, z: e.z + d });
    const solid = (x, z, y) => {
      const c = Math.cos(e.ry), s = Math.sin(e.ry);
      return e.footprints.some(f => (f.low ?? -Infinity) <= e.y + y && f.top >= e.y + y &&
        pointInPoly(e.x + x*c + z*s, e.z - x*s + z*c, f.pts));
    };
    // The map anchor of the U-shaped hotel falls just outside the lobby.
    const lobbyZ = e.id === 'yeosu-sonocalm' ? -4 : 0;
    assert.ok(solid(0, lobbyZ, 1.6), e.id);
    if (e.id === 'busan-maritime-museum') {
      sampling = true;
      at(250);
      await e.nearPromise;
      assert.equal(e.y, 3.2, 'terrain sample belongs at stair foot');
      assert.ok(!solid(-85, -22, 1.6) && solid(-85, -22, 9), 'under the glazed bridge');
      walkToMuseum(e, coll);
      at(4000);
    }
    if (e.id === 'gangneung-skybay') {
      assert.ok(solid(29, 0, 40) && solid(-29, 0, 40) && !solid(0, 0, 40) && solid(0, 0, 75), 'sky bridge');
      for (const x of [-19, 19]) {
        assert.ok(!solid(x, 17, 1.6) && solid(x, 17, 5) && solid(x, 14.5, 1.6), 'recessed hotel doors');
        walkFlight(e, coll, 0, x, 22, 0, 15, 0, true);
      }
    }
    if (e.id === 'busan-nurimaru') {
      sampling = true;
      at(250);
      await e.nearPromise;
      assert.ok(Math.abs(e.y - 12.4) < .01, 'align the upper bridge with the hillside');
      assert.ok(!solid(0, 14, 1.6) && solid(0, 14, 5) && !solid(0, 14, 7), 'open sea-facing galleries');
      const bx = e.x - 30*Math.sin(e.ry), bz = e.z - 30*Math.cos(e.ry);
      assert.equal(manager.platformAt(bx, bz, 23.4), 23.4, 'bridge deck');
      assert.ok(!solid(0, -30, 7) && solid(0, -30, 10.7), 'clear below the bridge');
      walkFlight(e, coll, 2, 0, 36, 11, 21.9, 11, true);
      walkFlight(e, coll, 0, 0, 35, -4.76, 22, 0);
      walkFlight(e, coll, 3, 19.65, 11, 0, -2, 5.5);
      at(4000);
    }
    if (e.id === 'gyeongju-jungdo-tower') {
      // Allow for the slope just beyond the bottom treads on the two low sides.
      for (const [side, base] of [-1.49, 1.5, .38, -1.73].entries()) {
        walkFlight(e, coll, side, 0, 20, base, 11.52, 1.9, true);
      }
      assert.ok(!solid(14, 0, 5) && solid(14, 0, 8) && !solid(14, 0, 48), 'tapering roofs');
    }
    if (e.id === 'incheon-g-tower') {
      assert.ok(solid(17.5, 16.75, 1.6) && solid(6, 16.75, 1.6), 'portico columns');
      assert.ok(!solid(12, 12, 1.6) && solid(12, 12, 16), 'under sloping glazing');
      walkFlight(e, coll, 0, 12, 21, 0, 4, 0);
    }
    if (e.id === 'sokcho-expo-tower') {
      // The lower treads merge into the hillside on detailed terrain.
      for (const base of [0, 2.1]) walkFlight(e, coll, 2, 5.65, 10, base, -4, 4.42);
      assert.ok(!solid(-4.5, 9, 1.6) && solid(-4.5, 8, 1.6), 'round lobby');
    }
    if (e.id === 'yeosu-sonocalm') {
      assert.ok(!solid(-10, 3, 3) && solid(-10, 3, 11.5), 'porte cochere');
      walkFlight(e, coll, 0, -10, 12, 0, -1.27, 0, true);
      for (let i = 0; i < 48; i++) {
        const angle = i * Math.PI / 24;
        const x = -7.5 + 12.3 * Math.cos(angle), z = 16 + 12.3 * Math.sin(angle);
        const c = Math.cos(e.ry), s = Math.sin(e.ry);
        const car = { x: e.x + x*c + z*s, z: e.z - x*s + z*c };
        assert.ok(!coll.push(car, 1.3, e.y + 1.1), 'drop-off loop');
      }
    }
    if (e.id === 'daegu-the-arc') {
      assert.ok(!solid(0, -16, 1.6) && solid(0, -16, 8) && solid(0, -12, 1.6), 'recessed entrance');
    }
    if (e.id === 'yeosu-sky-tower') {
      assert.ok(!solid(0, 10, 1.6) && solid(0, 10, 12), 'walk under organ');
    }
    if (e.id === 'jeju-dream-tower') {
      assert.ok(!solid(-18, -20, 100) && solid(30, -34, 100) && solid(-8, 27, 100), 'separate towers');
    }
    for (scale of [1, .6]) {
      const d = scale * e.nearRadius;
      at(4000);
      assert.ok(e.farMesh.visible && !e.nearLoaded);
      at(d - 1);
      assert.ok(e.farMesh.visible, e.id + ' must stay visible while loading');
      await e.nearPromise;
      at(d - 1);
      assert.ok(e.nearGroup.visible && !e.farMesh.visible, e.id);
      const box = new Box3().setFromObject(e.nearGroup);
      assert.ok(Math.abs(box.max.y - e.y - e.h) < .05 && box.min.y < e.y);
      e.farMesh.geometry.computeBoundingBox();
      assert.ok(Math.abs(e.farMesh.geometry.boundingBox.max.y - e.h) < .01);
      const glow = [...e.glbMats].filter(m => m._em);
      assert.ok(glow.length > 0);
      if (e.id === 'sokcho-expo-tower') {
        assert.ok(glow.some(m => m.emissiveMap), 'shaft lighting follows the game clock');
      }
      for (const id of ['night', 'noon']) {
        manager.setTod({ id });
        assert.ok(glow.every(m => m.emissiveIntensity === (id === 'night' ? e.emissiveNight : 0)));
      }
      at(d + 1);
      assert.ok(!e.nearGroup.visible && e.farMesh.visible);
      at(4000);
      assert.ok(!e.nearLoaded && !e.nearPromise);
    }
  }
} finally {
  manager?.dispose();
  restore();
}
console.log('[PASS] Regional landmarks, neighbours, stairs, clearances, lighting, streaming and eviction');
