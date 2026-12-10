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
const scene = new THREE.Scene();
const camera = { x: 0, z: 0 };
let low = false;
const opts = {
  scene, manifest, coll, heightAt: () => 0, isLowSpec: () => low,
  streamer: { committedCount: 1, roadSegsAround: () => roadSegs, roadWaysAround: () => [road] },
};
const originalFetch = globalThis.fetch, originalWarn = console.warn;
const bakeRows = [[15, 0, 0, 60, 0], [28, -20, 0, -60, 0], [29, 0, 0, -60, 0], [30, 20, 0, -60, 0]], tileOf = r => Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3);
const warnings = [];
let props, pending;
try {
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async path => {
    // [BLDG-C103] 공원 벤치(15),한강공원 난간,파고라,매점(28~30)은 빌드 단계 배치(scripts/bake-bike-parks.mjs) — 옛 데이터 목(seoul-parks,hanriver-parks)과 같은 자리를 bake 행으로
    // [BLDG-C103] 깨진 JSON 격리(경고 1건) 경로: 옛 ddareungi-parks.json 로드가 런타임에서 빠져, 런타임이 계속 받는 subway-stations.json으로 같은 실패를 줌
    if (path === 'data/subway-stations.json') return new Response('{ invalid JSON');
    // [BLDG-A51] 런타임은 bake 행을 1km 타일로 받음: 행 있는 타일 키 목록(chunks/bake-tiles.json) → bake_{tx}_{tz}.json — 같은 행을 타일로 나눠 줌
    if (path.endsWith('chunks/bake-tiles.json')) return Response.json([...new Set(bakeRows.map(tileOf))]);
    const tile = path.match(/chunks\/bake_(-?\d+_-?\d+)\.json$/);
    if (tile) return Response.json(bakeRows.filter(r => tileOf(r) === tile[1]));
    if (path.endsWith('.glb')) {
      const data = await readFile(new URL('../public/models/' + path.split('/').at(-1), import.meta.url));
      return new Response(data);
    }
    return new Response(await readFile(new URL('../public/' + path, import.meta.url)));
  };
  props = createRooftopProps(opts);
  await props.readyPromise;
  assert.equal(warnings.length, 1);
  assert.deepEqual(scene.children.map(mesh => mesh.name).sort(), [...names].sort());
  for (const mesh of scene.children) {
    assert.ok(mesh.isInstancedMesh && mesh.geometry.index.count > 0, mesh.name);
    assert.ok(mesh.geometry.getAttribute('color').count === mesh.geometry.getAttribute('position').count, mesh.name);
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius), mesh.name);
  }

  props.update(1, camera, 'night');
  await new Promise(r => setTimeout(r, 20)); props.update(1, camera, 'night'); // [A51] bake 타일 도착 뒤 다시 rebuild
  const gantry = scene.getObjectByName('highway-gantry');
  const guardrail = scene.getObjectByName('road-delineator');
  assert.ok(gantry.count > 0 && guardrail.count > 0);
  assert.equal(coll.push({ x: 0, z: 0 }, .3, .5), null, 'gantry lane must stay open');
  assert.ok(coll.push({ x: .1, z: 10.2 }, .3, .5), 'gantry leg blocks movement');
  const origin = new THREE.Vector3(), matrix = new THREE.Matrix4();
  guardrail.getMatrixAt(0, matrix);
  origin.set(.1, 0, 0).applyMatrix4(matrix);
  assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), 'guardrail blocks movement');
  assert.ok(scene.getObjectByName('park-bench-lamp').visible);
  assert.ok(coll.push({ x: -.28, z: 59.9 }, .3, .5), 'park bench blocks movement');
  for (const name of ['bike-rack', 'parcel-locker', 'sedge-planter', 'seoul-postbox', 'hanriver-railing', 'hanriver-shade-pergola', 'hanriver-ramen-kiosk']) {
    const m = scene.getObjectByName(name);
    assert.ok(m.count > 0 && m.visible, `${name} should place cleanly`);
    m.getMatrixAt(0, matrix);
    origin.set(0, 0, 0).applyMatrix4(matrix);
    assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), `${name} blocks movement`);
  }
  for (let i = 0; i < 4; i++) props.update(1, { x: 170 * (i % 2), z: 0 }, 'night');
  assert.equal(scene.children.length, names.length, 'rebuild reuses instance batches');
  assert.ok(scene.children.every(mesh => mesh.count <= 200 && mesh.visible === (mesh.count > 0)));
  low = true;
  props.update(1, camera, 'night');
  assert.equal(scene.children.filter(mesh => mesh.visible).length, 0);
  assert.equal(coll.propObstacles, null, 'hidden low-spec props cannot block movement');
  low = false;
  props.update(1, camera, 'night');
  assert.ok(coll.propObstacles.length > 0);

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
console.log('[PASS] Push7/9/10 and R04–R06 GLBs, failure isolation, instance lifecycle and collision footprints');
