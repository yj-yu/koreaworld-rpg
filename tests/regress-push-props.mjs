import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../src/three-ns.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';

const fileGroups = [
  ['roof-helipad', 'roof-hvac-tower', 'roof-crown-frame'],
  ['apt-gable-crown', 'building-glass-canopy', 'commercial-awning', 'hanok-gate'],
  ['highway-gantry', 'curve-chevron', 'road-delineator'],
  ['seoul-bollard-fence', 'seoul-hydrant', 'seoul-tree-grate', 'ddareungi-station'],
  ['park-pavilion', 'park-bench-lamp', 'apt-gate', 'villa-stair-entry'],
  ['seoul-convenience-front', 'seoul-rooftop-sign', 'seoul-subway-totem', 'seoul-crosswalk-shade'],
  ['bike-rack', 'parcel-locker', 'sedge-planter', 'seoul-vent-illustrative-side-louvers-drip-groove', 'seoul-signal-box', 'seoul-postbox'],
  ['hanriver-railing', 'hanriver-shade-pergola', 'hanriver-ramen-kiosk'],
  ['school-yard', 'school-clock-tower', 'alley-bags-3', 'alley-bags-2', 'alley-bags-3m', 'alley-bags-2m', 'apt-playground'],
  ['stream-stepping-stones', 'stream-promenade-lamp'],
  ['market-stall-awning', 'alley-convex-mirror', 'market-standing-sign'],
  ['park-drinking-fountain-illustrative-drain-grid', 'seoul-park-waist-twister-illustrative-tapered-tread', 'park-parallel-bars-illustrative-formed-feet', 'seoul-trail-dust-station-illustrative', 'seoul-bike-pump-illustrative-molded-grips', 'yeouido-phone-booth'],
  ['seoul-grit-bin-illustrative-fitted-badge', 'seoul-market-stool-illustrative-carry-grip', 'seoul-alley-gas-meter-illustrative', 'seoul-pedestrian-railing-illustrative-recessed-inserts-vc', 'seoul-wall-hip-rest-illustrative-anchor-washers'],
  ['park-situp-bench-illustrative-foot-bar-plugs', 'park-pull-up-bar-illustrative', 'park-table-tennis-illustrative-eased-deck', 'park-rain-shelter-illustrative-split-clamps-vc', 'park-litter-bin-illustrative-service-hinges'],
  ['market-counter-scale-illustrative-formed-tray', 'seoul-market-crate-illustrative-tapered-handholds', 'seoul-market-hand-truck-illustrative-dished-hubs', 'seoul-storefront-chalkboard-illustrative-molded-foot-caps'],
  ['seoul-alley-condenser-illustrative', 'seoul-alley-wall-light-illustrative-mounting-washers', 'seoul-umbrella-stand-illustrative-molded-feet'],
  ['seoul-park-picnic-table-illustrative-slat-fasteners', 'trail-boot-scraper-illustrative-chamfered-cheeks-vc', 'seoul-bike-pump-illustrative-rounded-hose', 'seoul-park-seat-block-illustrative-tapered-supports', 'park-bag-dispenser-illustrative-folded-bag'],
  ['seoul-facade-downspout-illustrative-split-clamps', 'seoul-alley-service-box-illustrative', 'seoul-alley-conduit-illustrative', 'seoul-hose-bib-illustrative', 'seoul-hose-reel-illustrative-grooved-collar'],
  ['seoul-parking-hoop-illustrative-retained-pivots', 'seoul-parking-corner-guard-illustrative-anchor-washers', 'seoul-wheel-stop-illustrative', 'seoul-utility-cover-illustrative-worn-tread'],
  ['seoul-stream-path-light-illustrative-aperture-hood', 'seoul-trail-rope-barrier-illustrative-flanged-ferrules', 'park-scoreboard-illustrative-wind-retainers'],
  ['seoul-onggi-illustrative-shoulder-band', 'seoul-eave-rain-chain-illustrative-rounded-rims', 'seoul-rainwater-hopper-illustrative-wall-lugs', 'seoul-splash-block-illustrative-dished-channel', 'seoul-wall-weep-illustrative-runoff-stain', 'seoul-dock-bumper-illustrative-anchor-washers'],
  ['seoul-curb-inlet-illustrative-worn-bars', 'seoul-curb-ramp-illustrative', 'seoul-trench-drain-illustrative-lift-slots', 'seoul-tactile-warning-tile-illustrative', 'seoul-tactile-directional-tile-illustrative', 'seoul-stream-stepping-stone-illustrative-mottled-tread'],
  ['seoul-alley-electric-meter-bank-illustrative-drip-hood', 'seoul-market-foam-box-illustrative-molded-drain', 'seoul-spring-rider-illustrative', 'seoul-wall-wash-sink-illustrative-swept-waste', 'seoul-door-wedge-illustrative-recessed-heel', 'seoul-trail-water-bar-illustrative', 'seoul-tree-brace-illustrative-through-bolts', 'park-trail-sign-illustrative-frame-fasteners'],
  ['seoul-market-foam-lid-illustrative-raised-panel', 'seoul-market-shutter-illustrative-bottom-rail-lock', 'seoul-market-canopy-illustrative', 'seoul-tree-grate-illustrative-slotted', 'seoul-hydrant-marker-illustrative', 'park-lantern-illustrative-drip-edge', 'park-pavilion-illustrative-tile-ends', 'seoul-trail-deck-illustrative'],
  ['seoul-tree-watering-bag-illustrative-lifting-straps', 'seoul-alley-threshold-illustrative', 'seoul-concrete-wheel-stop-illustrative-recessed-anchors', 'seoul-downspout-guard-illustrative-eased-folds', 'seoul-round-downspout-shoe-illustrative-rolled-rim', 'seoul-entry-drainage-mat-illustrative-raised-sole', 'seoul-rooftop-clothesline-illustrative-sagged', 'seoul-roof-drain-illustrative-clamp-bolts'],
  ['market-trestle-illustrative-molded-feet', 'seoul-roof-access-hatch-illustrative-pintle-hinges', 'seoul-rooftop-turbine-illustrative-turned-crown', 'seoul-roof-gooseneck-illustrative-retained-screen', 'seoul-bus-terminal-illustrative'],
  ['seoul-market-cable-ramp-illustrative-approach-tread', 'seoul-market-floor-squeegee-illustrative-hanging-eye', 'seoul-market-twig-broom-illustrative-eased-handle', 'seoul-park-valve-box-illustrative-rounded-grip-ribs', 'seoul-service-dustpan-illustrative-hanging-eye', 'seoul-trail-culvert-illustrative-smooth-bore'],
  ['seoul-market-pallet-illustrative-foot-recesses', 'seoul-stair-nosing-illustrative', 'seoul-stair-handrail-illustrative-rounded-transitions', 'seoul-bicycle-runnel-illustrative-folded-lugs'],
  ['seoul-park-timber-bollard-illustrative-shaft-grain', 'seoul-roof-scupper-illustrative-rounded-flange', 'seoul-survey-marker-illustrative-raised-datum', 'seoul-wheel-chock-illustrative-cored-grip'],
  ['park-baduk-table-illustrative-bearing-pads-vc', 'seoul-market-basin-illustrative-foot-ring', 'seoul-market-wet-floor-sign-illustrative', 'seoul-park-soil-rake-illustrative-vc', 'seoul-market-strainer-illustrative-draining-base'],
  ['seoul-trail-waymarker-illustrative-vc', 'seoul-market-grain-scoop-illustrative', 'seoul-market-serving-tongs-illustrative', 'seoul-market-cutting-board-illustrative', 'seoul-market-cleaning-bucket-illustrative-pour-spout-vc', 'park-bench-illustrative-front-stretcher-gussets-vc'],
];
const propCatalog = JSON.parse(await readFile(new URL('../public/data/rooftop-props-meta.json', import.meta.url), 'utf8'));
const names = propCatalog.files;
for (const name of fileGroups.flat()) assert.ok(names.includes(name), `catalog must retain ${name}`);
const pts = [[-70, 0], [70, 0], [140, 40]];
const road = { c: 1, w: 18, pts };
const roadSegs = pts.slice(1).map(([bx, bz], i) => ({ c: 1, w: 18, ax: pts[i][0], az: pts[i][1], bx, bz }));
const manifest = { origin: { lat: 37.56, lon: 126.98, kx: 88000, kz: 111000 } };
const coll = new ChunkCollider();
// the hydrant baked at (36, -10.1) is on asphalt, with paving round it
const kindAt = coll.kindAt; coll.kindAt = (x, z, ...a) => { const d = Math.hypot(x - 36, z + 10.1); return d < .9 ? 1 : d < 4 ? 2 : kindAt.call(coll, x, z, ...a); };
const scene = new THREE.Scene();
const camera = { x: 0, z: 0 };
let low = false;
const opts = {
  scene, manifest, coll, heightAt: () => 0, isLowSpec: () => low,
  streamer: { committedCount: 1, roadSegsAround: () => roadSegs, roadWaysAround: () => [road] },
};
const originalFetch = globalThis.fetch, originalWarn = console.warn;
// 도로변,입면 소품(7~12,22~24,27 등)도 빌드 단계(scripts/bake-street-props.mjs), 이 장면에서 옛 런타임 판정(scripts/lib/street-props-place.mjs)이 놓던 자리를 bake 행으로(A50 반올림)
const streetRows = [[7, 0, 0, 0, 1.57, 0.97], [8, 72.6, 0, -9.7, -1.98], [9, 109.9, 0, 11.4, -0.52], [10, -59, 0.5, -9.6, 0], [10, -59, 0.5, 9.6, 3.14], [10, 77.3, 0.5, -6.8, -0.52], [10, 96.4, 0.5, 4.1, -0.52], [10, 87, 0.5, 20.7, 2.62], [10, 115.5, 0.5, 15, -0.52], [10, 106.1, 0.5, 31.6, 2.62], [10, 134.6, 0.5, 25.9, -0.52], [10, 125.2, 0.5, 42.5, 2.62], [11, -42, 0.5, 10.1, 3.14], [11, 36, 0.5, -10.1, 0], [11, 113.2, 0.5, 13.1, -0.52], [12, -56, 0.5, -10.4, 0], [12, -56, 0.5, 10.4, 3.14], [12, -36, 0.5, -10.4, 0], [12, -36, 0.5, 10.4, 3.14], [12, -16, 0.5, -10.4, 0], [12, -16, 0.5, 10.4, 3.14], [12, 4, 0.5, -10.4, 0], [12, 4, 0.5, 10.4, 3.14], [12, 24, 0.5, -10.4, 0], [12, 24, 0.5, 10.4, 3.14], [12, 44, 0.5, -10.4, 0], [12, 44, 0.5, 10.4, 3.14], [12, 64, 0.5, -10.4, 0], [12, 64, 0.5, 10.4, 3.14], [12, 87.3, 0.5, -2.1, -0.52], [12, 104.7, 0.5, 7.8, -0.52], [12, 94.3, 0.5, 25.9, 2.62], [12, 122.1, 0.5, 17.7, -0.52], [12, 111.7, 0.5, 35.9, 2.62], [12, 139.4, 0.5, 27.6, -0.52], [12, 129.1, 0.5, 45.8, 2.62], [22, -24, 0.5, -10.6, 0], [22, 118.5, 0.5, 40, 2.62], [23, 95.1, 0.5, 27.4, 2.62], [24, -46, 0.5, -11.1, 0], [24, -46, 0.5, 11.1, 3.14], [24, -12, 0.5, 11.1, 3.14], [24, -12, 0.5, -11.1, 0], [24, 56, 0.5, -11.1, 0], [24, 56, 0.5, 11.1, 3.14], [24, 92.8, 0.5, 0.3, -0.52], [24, 81.9, 0.5, 19.5, 2.62], [27, 45.1, 0.5, 10.3, 3.14], [27, 132.4, 0.5, 23.8, -0.52]];
// A parcel locker and a post box stand where rooftops.js keeps one (it draws the share of them that Seoul really has).
const bakeRows = [[23, 90.5, 0.5, 24.7, 2.62], [27, 50, 0.5, 10.3, 3.14], [15, 0, 0, 60, 0], [28, -20, 0, -60, 0], [29, 0, 0, -60, 0], [30, 20, 0, -60, 0], ...streetRows], tileOf = r => Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3);
for (const [i,slot] of [15,69,148,148,148,148].entries()) bakeRows.push([slot,121+i*3,0,60,0]);
bakeRows.push([names.indexOf('roof-hvac-tower'), 100, 20, 96, .37]);
const warnings = [];
let props, pending;
try {
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async path => {
    // 공원 벤치(15),한강공원 난간,파고라,매점(28~30)은 빌드 단계 배치(scripts/bake-bike-parks.mjs), 옛 데이터 목(seoul-parks,hanriver-parks)과 같은 자리를 bake 행으로
    // 런타임은 bake 행을 1km 타일로 받음: 행 있는 타일 키 목록(chunks/bake-tiles.json) → bake_{tx}_{tz}.json, 같은 행을 타일로 나눠 줌
    if (path.endsWith('chunks/bake-tiles.json')) return Response.json([...new Set(bakeRows.map(tileOf))]);
    const tile = path.match(/chunks\/bake_(-?\d+_-?\d+)\.json$/);
    // 깨진 JSON 격리(경고 1건) 경로: 런타임이 받는 데이터가 이제 bake 타일뿐, 타일 하나(-1_0: 소화전,보도블록,펜스,화분만, 같은 종류가 다른 타일에도 있음)를 깨진 JSON으로
    if (tile) return tile[1] === '-1_0' ? new Response('{ invalid JSON') : Response.json(bakeRows.filter(r => tileOf(r) === tile[1]));
    if (path.endsWith('.glb')) {
      const data = await readFile(new URL('../public/models/' + path.split('/').at(-1), import.meta.url));
      return new Response(data);
    }
    return new Response(await readFile(new URL('../public/' + path, import.meta.url)));
  };
  props = createRooftopProps(opts);
  await props.readyPromise;
  // 준비 단계에 받는 선택 데이터는 이제 bake 타일 목록뿐(지하철역 JSON 로드가 런타임에서 빠짐) → 깨진 JSON 격리 경고는 타일을 받은 뒤(아래)에서 1건
  assert.equal(warnings.length, 0);
  assert.deepEqual(scene.children.map(mesh => mesh.name).sort(), [...names, 'docked-bikes-near', 'docked-bikes-far'].sort());
  for (const mesh of scene.children) {
    assert.ok(mesh.isInstancedMesh && mesh.geometry.index.count > 0, mesh.name);
    assert.ok(mesh.geometry.getAttribute('color').count === mesh.geometry.getAttribute('position').count, mesh.name);
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius), mesh.name);
  }

  props.update(1, camera, 'night');
  await new Promise(r => setTimeout(r, 20)); props.update(1, camera, 'night'); // bake 타일 도착 뒤 다시 rebuild
  assert.equal(warnings.length, 1, 'broken bake tile is isolated: one warning, other tiles still placed'); //
  const gantry = scene.getObjectByName('highway-gantry');
  const guardrail = scene.getObjectByName('road-delineator');
  assert.ok(gantry.count > 0 && guardrail.count > 0);
  assert.equal(coll.push({ x: 0, z: 0 }, .3, .5), null, 'gantry lane must stay open');
  assert.ok(coll.push({ x: .1, z: 10.2 }, .3, .5), 'gantry leg blocks movement');
  const origin = new THREE.Vector3(), matrix = new THREE.Matrix4();
  const plant = scene.getObjectByName('roof-hvac-tower');
  assert.ok(plant.count > 0 && plant.visible);
  plant.getMatrixAt(0, matrix);
  origin.set(-.825, 0, 0).applyMatrix4(matrix);
  assert.equal(coll.push(origin, .35, .5), null, 'no machinery wall on a lower floor');
  assert.equal(coll.hits(origin, .35), false, 'no street footprint for rooftop machinery');
  assert.equal(coll.footingAt(origin, 20, 25), 23.6, 'mechanical room roof');
  assert.ok(coll.push(origin, .35, 20.5), 'the room stops someone on the roof');
  guardrail.getMatrixAt(0, matrix);
  origin.set(.1, 0, 0).applyMatrix4(matrix);
  assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), 'guardrail blocks movement');
  assert.ok(scene.getObjectByName('park-bench-lamp').visible);
  assert.ok(coll.push({ x: -.28, z: 59.9 }, .3, .5), 'park bench blocks movement');
  assert.equal(coll.footingAt({ x: -.28, z: 60 }, 0, 2), .47, 'feet on the seat below the backrest');
  for (const name of ['parcel-locker', 'seoul-postbox']) assert.equal(scene.getObjectByName(name).count, 1, `${name}: only the drawn share stands`);
  { const m = scene.getObjectByName('seoul-hydrant'), at = Array.from({ length: m.count }, (_, i) => (m.getMatrixAt(i, matrix), Math.hypot(matrix.elements[12] - 36, matrix.elements[14] + 10.1))).filter(d => d < 4);
    assert.ok(at.length === 1 && at[0] >= 1.2 && at[0] < 2.5, 'a hydrant baked on the asphalt moves to the paving beside it'); }
  for (const name of ['bike-rack', 'parcel-locker', 'sedge-planter', 'seoul-postbox', 'hanriver-railing', 'hanriver-shade-pergola', 'hanriver-ramen-kiosk']) {
    const m = scene.getObjectByName(name);
    assert.ok(m.count > 0 && m.visible, `${name} should place cleanly`);
    m.getMatrixAt(0, matrix);
    origin.set(0, 0, 0).applyMatrix4(matrix);
    assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), `${name} blocks movement`);
    const b = coll.propObstacles.find(b => b.kind === name);
    const top = name === 'sedge-planter' ? b.base + (b.top - b.base) * .36 / .78 : b.top;
    assert.ok(Math.abs(coll.footingAt(origin, 0, Infinity) - top) < .001, `${name} carries the player`);
  }
  for (let i = 0; i < 4; i++) props.update(1, { x: 170 * (i % 2), z: 0 }, 'night');
  assert.equal(scene.children.length, names.length + 2, 'rebuild reuses instance batches');
  assert.ok(scene.children.every(mesh => mesh.count <= 200 && mesh.visible === (mesh.count > 0)));
  low = true;
  props.update(1, camera, 'night');
  assert.equal(scene.children.filter(mesh => mesh.visible).length, 0);
  assert.equal(coll.propObstacles, null, 'hidden low-spec props cannot block movement');
  const seats = () => scene.children.filter(m=>m.visible).flatMap(m=>
    Array.from({length:m.count},(_,i)=>[m.name,m.instanceMatrix.array[i*16+12]]));
  const close = {x: 120, z: 60};
  props.update(.2,close,'night');
  assert.deepEqual(seats().map(r=>r[1]).sort(),[121,124,127,130]);
  assert.equal(new Set(seats().map(r=>r[0])).size,3,'only the three park seat models');
  assert.ok(coll.hits({x:121,z:60},.29) && !coll.hits({x:136,z:60},.29));
  const saved=globalThis.__game;
  try {
    globalThis.__game={npc:{crowd:[{st:{x:136,z:60,trail:[1,2]}}]}};
    props.update(.2,{x:115,z:60},'night');
    assert.deepEqual(seats().map(r=>r[1]).sort(),[121,124,127,136],'do not hide the occupied seat');
    assert.ok(coll.hits({x:136,z:60},.29) && !coll.hits({x:130,z:60},.29));
  } finally { globalThis.__game=saved; }
  props.update(.2,camera,'night');
  assert.equal(seats().length,0);
  assert.equal(coll.propObstacles,null);
  low = false;
  props.update(1, camera, 'night');
  assert.ok(coll.propObstacles.length > 0);
  assert.ok(gantry.visible && coll.hits({x:130,z:60},.29), 'full batch restored');

  const disposed = new Map();
  const resources = new Set(scene.children.flatMap(mesh => [mesh, mesh.geometry, mesh.material]));
  for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(coll.propObstacles, null);
  assert.equal(disposed.size, resources.size);
  assert.ok([...disposed.values()].every(count => count === 1));

  const load = globalThis.fetch;
  globalThis.fetch = async path => path.endsWith('highway-gantry.glb') ? new Response(null, { status: 404 }) : load(path);
  const partial = createRooftopProps(opts);
  try {
    await partial.readyPromise;
    assert.equal(scene.getObjectByName('highway-gantry'), undefined);
    assert.ok(scene.getObjectByName('road-delineator'));
  } finally {
    partial.dispose();
  }
  pending = createRooftopProps(opts);
  pending.dispose();
  await pending.readyPromise;
  assert.equal(scene.children.length, 0, 'late GLB completions must not attach to the scene');
} finally {
  props?.dispose();
  pending?.dispose();
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
}
console.log('[PASS] Push7/9/10 and R04-R06 GLBs, failure isolation, instance lifecycle and collision footprints');
