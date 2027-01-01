// 서울 버스정류장 쉘터 + BIS 안내판, traffic busStops(실제 서울 정류장, Overture ODbL; 로드 전 역,구청 임시 53곳) 연동 보도 정렬, 추가 Draw Call ≤ 2
import { uploadPrefix } from '../instance-prefix.js';
import { stepPlacement } from '../street-props.js';
import * as THREE from '../three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHELTER_LEN, SHELTER_DEPTH, SIGN_DX, SIGN_DV, SIDEWALK_LIFT, stopAnchors, placeBusStops, placeBusStopsSteps, fitFixedStops } from './bus-stop-placement.js';
import { placeBoulevardTrees } from './sidewalk-props-placement.js';
import { loadStreetTrees } from '../street-trees.js';
import { createPropBlocker, createTiltPool, stepTodGlow, makePoolMesh, makePoolMat, colorPart, getTrafficMeta, patchShader, SHELTER_LAMP, dressRoad } from './streetlights.js';
import { warmHidden } from '../zero-hitch.js';
import { GATEWAYS } from '../../public/grounds/construction/seoul-zones.js';

export { stopAnchors, placeBusStops };

export const CANOPY_DX = 2;
const MAX_SHELTERS = 160; // 반경 420 m 안 간선 정류장 상한 (도심 최대 약 60곳)
const POOL_SCALE = [SHELTER_LEN * 0.6, SHELTER_DEPTH * 1.1]; // out to the kerb: the roof strips hang 2.5 m up and spill past the canopy
const POOL_PTS = [-.75, 0, .75].flatMap(u => [-.4, 0, .4].map(v => [u, v]));

export function buildShelterGeometry(TM = getTrafficMeta()) {
  if (!TM.shelterSpecs) return new THREE.BoxGeometry(1, 1, 1);
  const PAL = TM.shelterPal, H = 2.62, sz = -SHELTER_DEPTH / 2 + SIGN_DV;
  const parts = [
    [[0, SHELTER_LEN + .28, .12, H + .05, 3], ...(TM.roofRibs || [])].map(([x, w, h, y, ci]) => colorPart(new THREE.BoxGeometry(w, h, SHELTER_DEPTH + .31).rotateX(-.05), x, y, -.1, PAL[ci], 0)),
    colorPart(new THREE.CylinderGeometry(0.045, 0.055, 3.4, 8), SIGN_DX, 1.25, sz, PAL[1], 0),
    ...TM.shelterSpecs.map(([w, h, d, x, y, z, ci, k]) => colorPart(
      k === 6 ? new THREE.CylinderGeometry(w / 2, w / 2, d, 24).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, d), x, y, z, PAL[ci], k)),
  ].flat();
  const merged = mergeGeometries(parts, false);
  // The glass panes close the list. Sunlight passes through them.
  const kind = merged.attributes.aKind, index = merged.index;
  let solid = 0;
  while (solid < index.count && kind.getX(index.getX(solid)) !== 1) solid++;
  merged.userData.solid = solid;
  parts.forEach(g => g.dispose());
  return merged;
}

function buildShelterMaterial(uGlow) {
  // Keep depth writes for all the solids. The last two parts in each instance are glass.
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45, transparent: true });
  mat.onBeforeCompile = s => {
    const TM = getTrafficMeta();
    if (!TM.shelterVert) return;
    s.uniforms.uGlow = uGlow;
    s.vertexShader = patchShader(s.vertexShader, [['common', TM.shelterVert[0]], ['begin_vertex', TM.shelterVert[1]]]);
    s.fragmentShader = patchShader(s.fragmentShader, TM.shelterFrag.map((v, i) => [['common', 'roughnessmap_fragment', 'metalnessmap_fragment', 'emissivemap_fragment', 'color_fragment'][i], v]));
    // 눈, 빗물은 다른 소품과 함께 public/app-ext/snow-cover.js가 얹는다(유리는 빼고)
  };
  return mat;
}

export function createBusStops({ scene, manifest, graph, heightAt, coverAt, streamer, coll, isLowSpec, streetlights = null }) {
  streamer.setTreePlacer?.(placeBoulevardTrees);
  loadStreetTrees(manifest?.streetTreesUrl || 'data/seoul-street-trees.bin').then(g => !disposed && g && streamer.setTreeGrid?.(g));
  let anchors = stopAnchors(graph), anchorVersion = graph?.busStopsVersion || 0, xsV = 0, fixed = [];
  const maxCount = MAX_SHELTERS;
  const uGlow = { value: 0 };
  const geo = buildShelterGeometry(), mat = buildShelterMaterial(uGlow);
  const shelters = new THREE.InstancedMesh(geo, mat, maxCount);
  shelters.name = 'bus-stops'; shelters.count = 0; shelters.receiveShadow = shelters.castShadow = true;
  if (geo.userData.solid) {
    shelters.onBeforeShadow = () => geo.setDrawRange(0, geo.userData.solid);
    shelters.onAfterShadow = () => geo.setDrawRange(0, Infinity);
  }
  shelters.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const TM = getTrafficMeta();
  const poolMat = makePoolMat(uGlow, TM.canopyLed || [1, 0.9, 0.78], TM.busPoolFrag);
  const { poolGeo, pools } = makePoolMesh(maxCount, poolMat, 'bus-stop-pools');
  scene.add(shelters, pools); dressRoad(scene, shelters, 'shelter', true); warmHidden(pools);

  const matrix = new THREE.Matrix4();
  const isBlocked = createPropBlocker({ manifest, streamer, coll, heightAt }), tiltPool = createTiltPool({ streamer, heightAt, coverAt });
  let bx, bz, lastCommit, lastLampVersion, compactKey = '', placedKey = '', cityKey = '', placed = [], sinceRebuild = Infinity, disposed = false, radius = 0;

  // 다시 놓기는 정류장 닻 하나씩 여러 프레임(프레임당 3 ms)에 나눠 계산하고, 다 되면 한 프레임에 바꿔 단다.
  // 차 속도로 달리면 0.5 초마다 다시 놓아 한 번에 50 ~ 90 ms씩 멈췄다. requestAnimationFrame이 없으면(node 시험) 바로 끝낸다
  let job = null;
  // What a layout reads: the roads, buildings and ground of the tiles in reach. A tile that arrives farther away changes none of them,
  // yet every arrival used to lay out all stops again (4 MB of garbage a second on a run through Gangnam).
  let around = [];
  function sameAround(x, z, r) {
    const now = [streamer.rail?.version || 0];
    if (!streamer.roadsOfChunk) return false;
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
      const R = streamer.roadsOfChunk(tx, tz);
      now.push(tx * 1e5 + tz, R[0], R.length, coll?.byChunk?.get(tx + ',' + tz), streamer.hasTerrainAt(tx * 500 + 250, tz * 500 + 250));
    }
    const same = now.length === around.length && now.every((v, i) => v === around[i]);
    around = now;
    return same;
  }
  function rebuild(x, z, lowSpec, sync) {
    const roads = Array.from(streamer.roadWaysAround(x, z, radius + 60));
    const g = placeBusStopsSteps({ anchors, roads, cx: x, cz: z, R: radius, heightAt, coverAt, isBlocked, avoid: [...(streetlights?.lamps || []), ...GATEWAYS] });
    job = { g, x, z, lowSpec, roads };
    stepJob(sync ? Infinity : 3);
  }
  function stepJob(ms) {
    const r = stepPlacement(job.g, ms);
    if (!r.done) return;
    const { x, z, lowSpec, roads } = job; job = null;
    apply(r.value, x, z, lowSpec, roads);
  }
  function apply(pl, x, z, lowSpec, roads) {
    placed = pl; const nCity = pl.length;
    // 서울 밖: 빌드 때 자리를 정한 쉘터(가운데 x,z, 길 방향 tx,tz, 정류장 쪽 = (-tz, tx)). 마을 정류장(v, korea-stops.js)은 public/props/rural-stops.js 몫
    //   발자국이 건물,차도,물에 걸리면 길 따라 6 m까지 밀고, 겹치는 같은 정류장은 하나만(fitFixedStops). 안 맞는 정류장은 scene.userData.xsK(xsKV)로 넘겨 rural-stops가 작은 쉘터(또는 표지 기둥)를 세움
    //   그려진 차도 면(충돌체: 옆길 어귀, 모퉁이 곡선, 횡단보도)도 발자국 밖으로. 땅에서 1.5 m 넘게 뜬 고가 아래는 차도로 보지 않는다
    const onDrawn = (px, pz) => { if (coll?.kindAt?.(px, pz) !== 1) return false; const h = heightAt(px, pz); return coll.roadAt(px, pz, h + 1.5) > h - 1.5; };
    const fit = fitFixedStops(fixed, { cx: x, cz: z, R: radius, roads, isBlocked, coverAt, taken: placed, ready: (px, pz) => streamer.hasTerrainAt(px, pz), onDrawn });
    for (const { f, x: fx, z: fz } of fit.placed) {
      const fy = heightAt(fx, fz);
      if (!Number.isFinite(fy)) continue;
      const nx = -f.tz, nz = f.tx;
      placed.push({ regionalStop: f, name: f.name, c: 1, x: fx, z: fz, sx: fx + f.tx * SIGN_DX + nx * (SIGN_DV - SHELTER_DEPTH / 2), sz: fz + f.tz * SIGN_DX + nz * (SIGN_DV - SHELTER_DEPTH / 2), y: fy + SIDEWALK_LIFT[1], yaw: Math.atan2(-f.tz, f.tx), flipped: false });
    }
    const ck = fit.compact.map(c => `${c.x.toFixed(1)},${c.z.toFixed(1)},${c.k}`).join(';');
    if (ck !== compactKey) { compactKey = ck; scene.userData.xsK = fit.compact; scene.userData.xsKV = (scene.userData.xsKV | 0) + 1; }
    // [BLDG-B] the fitted city shelters (centre, road direction) for the people waiting there (public/npc/regional-crowd.js createShelterWait)
    const pk = fit.placed.map(p => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(';');
    if (pk !== placedKey) { placedKey = pk; scene.userData.xsP = fit.placed.map(p => ({ x: p.x, z: p.z, tx: p.f.tx, tz: p.f.tz })); scene.userData.xsPV = (scene.userData.xsPV | 0) + 1; }
    // Seoul shelters (placed by the worker) for the people waiting there too, same shape (road direction from the shelter yaw)
    const md0 = (scene.userData.md || []).filter(m => Math.hypot(m.x - x, m.z - z) < Math.min(radius, 300)), sk = placed.slice(0, nCity).concat(md0).map(p => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(';');
    if (sk !== cityKey) { cityKey = sk; scene.userData.xsS = placed.slice(0, nCity).map(p => ({ name: p.name, x: p.x, z: p.z, tx: Math.cos(p.yaw), tz: -Math.sin(p.yaw) })).concat(md0); scene.userData.xsSV = (scene.userData.xsSV | 0) + 1; }
    // Stand on the pavement that is drawn. The placement takes the lowest terrain under the 8 m footprint, which buried the bench and the
    // display up to 28 cm on a slope. The low end stays within 10 cm of the ground; the posts reach 45 cm down.
    for (const p of placed) {
      const at = o => coll?.sidewalkAt?.(p.x + o * Math.cos(p.yaw), p.z - o * Math.sin(p.yaw), 2) ?? NaN, lo = Math.min(at(-3.5), at(0), at(3.5), at(SIGN_DX));
      if (Math.abs(lo - p.y) < .6) p.y = Math.min(at(0), lo + .1);
    }
    // 중앙버스전용차로 정류소(public/props-ext/median-stops.js가 scene.userData.md로 넘김): 실측 승강장 위라 자리를 다시 맞추지 않는다
    for (const m of md0) if (streamer.hasTerrainAt(m.x, m.z)) placed.push({ name: '', c: 1, x: m.x, z: m.z, sx: m.x + m.tx * SIGN_DX, sz: m.z + m.tz * SIGN_DX, y: coll.surfaceAt(m.x, m.z, heightAt(m.x, m.z) + .5), yaw: Math.atan2(-m.tz, m.tx), flipped: false });
    if (placed.length > maxCount) placed.length = maxCount;
    let poolCount = 0;
    placed.forEach((p, i) => {
      shelters.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const pm = lowSpec ? null : tiltPool(p.x, p.z, p.yaw, 1, SIDEWALK_LIFT[p.c], POOL_SCALE[0], POOL_SCALE[1], POOL_PTS, 0.08, 0.03);
      if (pm) pm.elements[13] = p.y + .05, pools.setMatrixAt(poolCount++, pm);
    });
    // Keep the original regional record aligned to the final instance
    // order, after sliding, terrain checks and truncation. Share the
    // placement array already held by this layer with bus-boards.js.
    shelters.userData.busLabels = placed;
    shelters.count = placed.length; pools.count = poolCount;
    uploadPrefix(shelters.instanceMatrix, shelters.count);
    uploadPrefix(pools.instanceMatrix, pools.count);
    shelters.computeBoundingSphere(); pools.computeBoundingSphere();
    streamer.setTreeAvoid?.(placed);
    // The canopy lights the people waiting under it: two points along the roof join the lamp list.
    streetlights?.shelterLamps?.(lowSpec ? [] : placed.flatMap(p => [-CANOPY_DX, CANOPY_DX].map(o => ({ hx: p.x + o * Math.cos(p.yaw), hz: p.z - o * Math.sin(p.yaw), y: p.y, h: SHELTER_LAMP[0], dim: SHELTER_LAMP[1] }))));
    // A late road or pavement can move a shelter while the player stands
    // still. Refresh at commit. Low-spec also needs the last position for
    // a late module load because it skips the rooftop batch.
    scene.userData.busLabelView = lowSpec ? { x, z } : null;
    scene.userData.refreshBusLabels?.(x, z);
    bx = x; bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
    dt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const lowSpec = isLowSpec(), nextRadius = lowSpec ? 280 : 420;
    const commit = streamer.committedCount + (streamer.rail?.version || 0), lampVersion = streetlights?.version;
    sinceRebuild += dt;
    // 서울 밖 정류장 자리(public/props-ext/korea-stops.js가 scene.userData.xs, xsV로 넘김)
    const ud = scene.userData, xv = (ud.xsV | 0) + (ud.mdV | 0);
    if ((graph?.busStopsVersion || 0) !== anchorVersion || xv !== xsV) { anchorVersion = graph?.busStopsVersion || 0; xsV = xv; anchors = stopAnchors(graph); fixed = ud.xs || []; bx = Infinity; job = null; }
    if (job) stepJob(3);
    else if (!streamer?.isFastFlight?.() && (nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 110) || lampVersion !== lastLampVersion || (commit !== lastCommit && sinceRebuild >= 0.5))) {
      const only = nextRadius === radius && Math.hypot(p.x - bx, p.z - bz) < 110 && lampVersion === lastLampVersion;
      lastCommit = commit; lastLampVersion = lampVersion; sinceRebuild = 0; radius = nextRadius;
      // The circle of the layout that stands, not of the player: walking on must not look like a change.
      if (!(sameAround(only ? bx : p.x, only ? bz : p.z, radius + 110) && only)) rebuild(p.x, p.z, lowSpec, typeof requestAnimationFrame === 'undefined');
    }
    stepTodGlow(uGlow, tod, dt);
    shelters.visible = shelters.count > 0;
    pools.visible = pools.count > 0 && uGlow.value > 0.01;
  }

  return {
    shelters, pools, update,
    get busy() { return !!job; },
    get stops() { return placed; },
    get anchors() { return anchors.length; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true; job = null; scene.remove(shelters, pools);
      for (const o of [shelters, pools, geo, poolGeo, mat, poolMat]) o.dispose();
      shelters.count = pools.count = 0; shelters.visible = pools.visible = false;
      delete shelters.userData.busLabels;
      placed = []; streamer.setTreeAvoid?.([]);
      delete scene.userData.busLabelView;
      if (scene.userData.xsK?.length) { scene.userData.xsK = []; scene.userData.xsKV = (scene.userData.xsKV | 0) + 1; }
      if (scene.userData.xsP?.length) { scene.userData.xsP = []; scene.userData.xsPV = (scene.userData.xsPV | 0) + 1; }
    },
  };
}
