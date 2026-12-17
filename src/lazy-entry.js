import { FLEET_ORDER, setFleetSpecs } from './fleet/specs.js';
import * as FleetModels from './fleet/models.js';
import { loadFleetPack, loadFleetFull } from './fleet/models.js';
import { steerRoad } from './fleet/handling.js';
import { fleetBrake, fleetNight } from './fleet/exterior.js';
import { createRooftopProps, loadRooftopProps } from './props/rooftop-props.js';
import { createAllStreetProps } from './street-props-bundle.js';
import { createSubwaySystem, loadSubwayMeta } from './subway.js';
import './npc/npc.css';
import { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } from 'three';
import { wanted, lifeText } from './traffic/street-life.js';
import { FleetSpecs } from './fleet/specs.js';
import './mobile-touch.css';
import './avatar/avatar.css';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createSearchManager, parseExternalMapInput } from './search/index.js';
import { createTrafficManager, loadTrafficPack } from './traffic/index.js';
import { createStreetlights } from './props/streetlights.js';
import { createBusStops } from './props/bus-stops.js';
import * as THREE from './three-ns.js';
import './community.css';
import { fmt, segProj, getSh, mkEl, ldJ, svJ, makeGeo, colGeo, assetUrl, n3, lruG, heightAt as sHeightAt, sampleTri, bounds, nightUniform, axes } from './streamer.js';
import { disposeObject3D, warmObj, dropCpu } from './zero-hitch.js';
import earcut from './earcut.js';
import { loadGlbGeometries } from './glb-lite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as Dist from './districts.js';

// 레이싱, 퀘스트는 번들 밖 모듈(public/racing, public/quests). 쓰는 번들 함수는 여기서 한 번 넘겨 준다.
const extMod = n => (globalThis.__koopLib ||= { THREE, GLTFLoader, lruG, fmt, segProj, getSh, mkEl, ldJ, svJ, makeGeo, colGeo, loadGlbGeometries, mergeGeometries, Dist, pem: parseExternalMapInput, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, n3, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } }, import(/* @vite-ignore */ new URL(`${n}/${n}.js`, document.baseURI).href));
export { createKoreaStreamer } from './korea-stream.js';
// 번들 밖으로 옮긴 큰 기능(public/app-ext: 구역 로더, 날씨, 차량,항공 플릿; 번들 줄이기 2026-12-13): URL로 한 번 불러 의존성을 넘긴다.
// 의존성은 예전 src 모듈이 가져오던 것과 같은 것(모듈 범위 이름: streamer.js 의 heightAt,assetUrl 등). node 테스트는 src 의 같은 이름 파일이 같은 make 를 부른다
const APP_DEPS = {
  zones: () => ({ THREE, GLTFLoader, mergeGeometries, heightAt: sHeightAt, sampleTri, assetUrl, bounds, nightUniform, disposeObject3D, warmObj, dropCpu, loadGlbGeometries, earcut }),
  weather: () => ({ THREE, SEOUL_ORIGIN: Dist.SEOUL_ORIGIN }),
  decks: () => ({ THREE, GLTFLoader, assetUrl }),
  fleet: () => ({ THREE, FleetSpecs, FLEET_ORDER, setFleetSpecs, steerRoad, fleetBrake, fleetNight, FleetModels, getFleetMeta: FleetModels.getFleetMeta, disposeObject3D, getSh, axes, fmt, makeGeo, lifeText }),
  'road-arrows': () => ({ THREE, assetUrl }),
}, appExtP = {};
const appExt = n => (appExtP[n] ||= import(/* @vite-ignore */ new URL(`app-ext/${n}.js`, document.baseURI).href).then(m => m.default(APP_DEPS[n]())));

const { min: Mn, max: Mx, abs: Ma, round: Mr, hypot: Mh, sin: Ms, cos: Mc, tan: Mtan, atan: Matan, PI } = Math;

export function createLazy(A) {
  const [
    scene, camera, renderer, sun, manifest, st, keys, coll, map, env, streamer, zeroHitch, labels, clock, skins, R,
    worldStatic, O, T, bridges, detectSeoulDistrictStrict, heightAt, sampleTerrainPair, coverAt, surfaceAt,
    clampW, isLow, toast, getPerson, setSkinMode, setMode, toggleCar, triggerActionG, teleport, safeTeleport,
    mergeSubwayStations, getRoofProgress, updateCamera, updateHud, fleet, traffic, avatar, weather, subway,
    quests, zones, landmarks, getOnline, ensureFleet, setStreetProps, getStreetProps,
    assetUrl, getSubway, toXZ, WB, velVec, _shotP, setPhoto,
  ] = A;
  const base = { scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec: isLow, renderer };

  // [BLDG-A] V69 shot eye clearance SHOT_CLR m from walls and prop colliders taller than the eye (gpu-a shots: Suwon 37.2762,127.0180 and
  //   37.2778,127.0160 the camera 1 m from a wall, Gangneung 37.7560,128.8975 a pillar 1 m away); closer spots move out like blocked ones
  const SHOT_CLR = 1.2;
  const shotBlocked = (x, z, eye) => { const y = heightAt(x, z) + eye, w = coll.push(_shotP.set(x, y, z), SHOT_CLR, y); return coll.roofAt(x, z, Infinity) > y || !!(w && !w.b?._landmark); };
  // [BLDG-A] V73 tree trunks have no collider (gpu-a shots-1214-l Chuncheon 37.87925,127.7299: the camera stood next to a trunk). Trunk
  //   instances of the streamer tree pools (street, forest, park and yard trees: the trunk material) within SHOT_TRUNK m of the eye
  const SHOT_TRUNK = 2;
  const shotTrunk = (x, z) => {
    const tm = streamer.mats?.trunk; if (!tm) return false;
    for (const c of streamer.root?.children || []) if (c.isInstancedMesh && c.material === tm) {
      const A = c.instanceMatrix.array;
      for (let i = 0; i < c.count; i++) if (Mh(A[i * 16 + 12] - x, A[i * 16 + 14] - z) < SHOT_TRUNK) return true;
    }
    return false;
  };
  // [BLDG-A] V73 an eye on a parking stall (gpu-a shots-1214-l Cheongju 36.63502,127.48869: no road within the 20 m snap, the camera stood
  //   in a yard lot among stalls and trees): the stalls of the yards and apartment grounds handed to the traffic (scene.userData.aptStalls)
  const SHOT_STALL = 3;
  const shotLot = (x, z) => {
    for (const L of scene.userData.aptStalls?.values() || []) for (const s of L) if (Mh(s.x - x, s.z - z) < SHOT_STALL) return true;
    return false;
  };
  // [BLDG-A] V74 props and structures without a collider (gpu-a shots-1214-p Sokcho 38.20472,128.58883 facing 90: the eye inside a thick
  //   pillar): world boxes [x0, y0, z0, x1, y1, z1] of the instances of every instanced mesh in the scene within R m of (x, z) that stand at
  //   eye height (bottom under eye + 0.3, top over eye - 0.3: poles, pillars, kiosks, not bollards or benches) and are at most SHOT_BOX m across (no merged ground pads or whole blocks).
  //   Traffic (parked slots are cleared by the traffic, V68), people, animals, tree crowns (trunks: shotTrunk) and hidden instances
  //   (y < -1000, zero scale) are left out.
  //   Gathered once after the shot settles; shotStruct: the eye within SHOT_PAD m of one
  const SHOT_PAD = .5, SHOT_BOX = 12, SHOT_SKIP = /^traffic-|npc|crowd|walker|cyclist|bird|person|avatar|people|pedestrian-/i;
  const shotProps = (x, z, y, R = 40) => {
    const out = [], A = [0, 0, 0];
    scene.traverse(o => {
      if (!o.isInstancedMesh || !o.visible || !o.count || SHOT_SKIP.test(o.name || '') || o.material === streamer.mats?.tree0 || o.material === streamer.mats?.tree1) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb || bb.isEmpty()) return;
      const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hy = (bb.max.y - bb.min.y) / 2, hz = (bb.max.z - bb.min.z) / 2;
      const W = o.matrixWorld.elements, I = o.instanceMatrix.array, wId = W[0] === 1 && W[5] === 1 && W[10] === 1 && !W[12] && !W[13] && !W[14] && !W[1] && !W[2] && !W[4] && !W[6] && !W[8] && !W[9];
      for (let i = 0; i < o.count; i++) {
        let e = I.subarray(i * 16, i * 16 + 16);
        if (!wId) { const m = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) m[c * 4 + r] = W[r] * e[c * 4] + W[4 + r] * e[c * 4 + 1] + W[8 + r] * e[c * 4 + 2] + W[12 + r] * e[c * 4 + 3]; e = m; }
        const px = e[12], py = e[13], pz = e[14];
        if (py < -1000 || (px - x) ** 2 + (pz - z) ** 2 > (R + SHOT_BOX) ** 2) continue;
        // centre and half extents of the transformed box
        for (let r = 0; r < 3; r++) A[r] = Ma(e[r]) * hx + Ma(e[4 + r]) * hy + Ma(e[8 + r]) * hz;
        if (A[0] + A[2] < 1e-3 || A[0] > SHOT_BOX / 2 || A[2] > SHOT_BOX / 2) continue;
        const qx = e[0] * cx + e[4] * cy + e[8] * cz + px, qy = e[1] * cx + e[5] * cy + e[9] * cz + py, qz = e[2] * cx + e[6] * cy + e[10] * cz + pz;
        if (qy - A[1] > y + .3 || qy + A[1] < y - .3 || (qx - x) ** 2 + (qz - z) ** 2 > R * R) continue;
        out.push([qx - A[0], qy - A[1], qz - A[2], qx + A[0], qy + A[1], qz + A[2]]);
      }
    });
    return out;
  };
  const shotStruct = (L, x, z) => L.some(b => x > b[0] - SHOT_PAD && x < b[3] + SHOT_PAD && z > b[2] - SHOT_PAD && z < b[5] + SHOT_PAD);
  // a prop box on the view line (heading h, as shotClear) within SHOT_FRONT m in front of the eye
  const SHOT_FRONT = 4;
  const shotFront = (L, x, z, h) => { const fx = Ms(h), fz = -Mc(h); for (let d = .5; d <= SHOT_FRONT; d += .5) { const px = x + fx * d, pz = z + fz * d; if (L.some(b => px > b[0] && px < b[3] && pz > b[2] && pz < b[5])) return true; } return false; };
  // [BLDG-A] V75 on a rail track or next to a viaduct pier (gpu-a shots-1214-q Daejeon 36.3313,127.4348 on the tracks, 36.33178,127.43411
  //   under the piers 1 m away): drawn track points and piers of public/props-ext/railways.js (scene.userData.railNear, sign-extras.js)
  //   within SHOT_RAIL m (a track's bed is 2.3 m to each side of its centre)
  const SHOT_RAIL = 3;
  const shotRail = (x, z) => { const R = scene.userData.railNear; return !!R && (!!R.track(x, z, SHOT_RAIL) || R.piers(x, z, SHOT_RAIL).length > 0); };
  // [BLDG-A] V77 under a viaduct (gpu-a shots-1214-s Cheonan-Asan 36.7940,127.1040: piers right over the spot): within SHOT_DECK m of a
  //   drawn bridge track point (a double-track deck and its pier caps reach about 5 m to each side); a wall in the view (Pyeongtaek
  //   36.9910,127.0850: the spot inside the station block moved out 1 m from its wall, facing it): a building within SHOT_VIEW m ahead
  //   at the view's middle or 20 degrees either side
  const SHOT_DECK = 8, SHOT_VIEW = 6;
  const shotDeck = (x, z) => !!scene.userData.railNear?.deck?.(x, z, SHOT_DECK);
  const shotView = (x, z, eye, h) => { const y = heightAt(x, z) + eye; for (const a of [h - .35, h, h + .35]) { const fx = Ms(a), fz = -Mc(a); for (let d = .5; d <= SHOT_VIEW; d += .5) if (coll.roofAt(x + fx * d, z + fz * d, Infinity) > y) return true; } return false; };
  // [BLDG-A] V83 a drawn rail platform over the spot or a platform side in the view (gpu-a shots-1214-y Mokpo ms3 34.7915,126.3872:
  //   the eye 8 cm under the top of a platform drawn 1.8 m over the ground, its slab and yellow edge lines read as a car park ceiling,
  //   its side as a grey wall): railNear.slab of public/props-ext/railways.js ([platform top, roof top] or null). Over the spot: a top more
  //   than SHOT_SLAB m over the ground or a roof; ahead within SHOT_VIEW m: a top over the eye (the view's middle and 20 degrees either side)
  const SHOT_SLAB = .3;
  const shotSlab = (x, z, eye, h) => {
    const S = scene.userData.railNear?.slab; if (!S) return false;
    const g = heightAt(x, z), o = S(x, z); if (o && (o[0] > g + SHOT_SLAB || o[1] > 0)) return true;
    const y = g + eye; for (const a of [h - .35, h, h + .35]) { const fx = Ms(a), fz = -Mc(a); for (let d = .5; d <= SHOT_VIEW; d += .5) { const q = S(x + fx * d, z + fz * d); if (q && q[0] > y) return true; } }
    return false;
  };
  const shotClear = (x, z, eye, h, p = 0, fov = 65) => {
    const y = heightAt(x, z) + eye, hf = Matan(Mtan(fov * PI / 360) * camera.aspect), tp = Mtan(p);
    for (let k = -2; k <= 2; k++) {
      const a = h + k * hf * .5, fx = Ms(a), fz = -Mc(a);
      for (let d = 3; d <= 15; d += 3) { const px = x + fx * d, pz = z + fz * d, ry = y + d * tp; if (ry < heightAt(px, pz)) break; if (coll.roofAt(px, pz, Infinity) > ry) return false; }
    }
    return true;
  };
  // [BLDG-A] V81 a wall or a prop close in front anywhere across the view (gpu-a shots-1214-v Pohang yi0 36.0560,129.3780, inside a
  //   29.5 m beach-front building: the move-out stopped SHOT_CLR m from its corner, which filled the left of the 270 frame as a pole 1 m
  //   ahead and the left edge of the 0 frame as a dark band; shotClear looks from 3 m out, shotFront only along the centre line).
  //   shotNear: a collider roof over the eye on 9 rays across the horizontal field of view (edges included) within SHOT_NEAR m, or a prop
  //   box (shotProps) whose nearest side is within SHOT_NEAR m and whose angular span overlaps the field of view
  const SHOT_NEAR = 2.5;
  const shotNear = (L, x, z, eye, h, fov) => {
    const y = heightAt(x, z) + eye, hf = Matan(Mtan(fov * PI / 360) * camera.aspect);
    for (let k = -4; k <= 4; k++) { const a = h + k * hf * .245, fx = Ms(a), fz = -Mc(a); for (let d = .5; d <= SHOT_NEAR; d += .5) if (coll.roofAt(x + fx * d, z + fz * d, Infinity) > y) return true; }
    for (const b of L) {
      const dx = Mx(b[0] - x, 0, x - b[3]), dz = Mx(b[2] - z, 0, z - b[5]);
      if (dx * dx + dz * dz > SHOT_NEAR * SHOT_NEAR) continue;
      if (!dx && !dz) return true;
      let lo = Infinity, hi = -Infinity;
      for (const [cx, cz] of [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]]]) { let d = Math.atan2(cx - x, z - cz) - h; d -= Mr(d / (2 * PI)) * 2 * PI; lo = Mn(lo, d); hi = Mx(hi, d); }
      if (hi - lo < PI && hi > -hf && lo < hf) return true;
    }
    return false;
  };

  // A shot and a GPU memory sample both need the prop layers as well as the chunk queues to settle.
  const settle = async (timeout = 8e3) => {
    let settled = 0;
    for (const t0 = performance.now(); settled < 2 && performance.now() - t0 < timeout;) {
      streamer.update(st.pos, null, true, camera); streamer.flushCommits(0);
      const sp = getStreetProps();
      for (let i = 30; i--; await 0) for (const p of sp) p.update(.05, st.pos);
      R.busStops?.update(.05, st.pos, env.tod);
      R.rooftops?.update(.05, st.pos, env.tod); R.mountainDecks?.update(.05, st.pos, env.tod);
      const s = streamer.stats(), zs = s.zeroHitch;
      const busy = s.inFlight || s.queued || s.commitQueueLen || zs.signQueue || zs.pendingDisposals || zs.signFetching
        || R.rooftops?.busy || R.busStops?.busy || sp.some(p => p.busy);
      settled = busy ? 0 : settled + 1;
      if (settled < 2) await new Promise(r => setTimeout(r, 50));
    }
    return settled;
  };

  return {
    settle,
    fleet: async () => {
      setFleetSpecs(worldStatic.fleetSpecs); const [{ createFleetManager }] = await Promise.all([appExt('fleet'), loadFleetPack(assetUrl('models/fleet-pack.fmb'))]);
      const f = R.fleet = createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld: clampW, onToast: toast, onModeChange: a => { if (a === 'summon') toggleCar(true); else if (a === 'wreck') setMode('walk'); } });
      f.root.position.copy(st.car.pos); f.root.rotation.y = st.car.yaw;
      if (!isLow()) setTimeout(() => loadFleetFull().catch(() => {}), 45e3); // 데스크톱은 첫 화면이 다 받힌 뒤 다른 차들을 미리 받아 둔다(폰은 필요할 때)
      return f;
    },
    avatar: async () => {
      const { createAvatarManager, setAvatarUi, loadAvatarMeta } = await extMod('avatar');
      await loadAvatarMeta(); setAvatarUi(worldStatic.avatarUi);
      return (R.avatar = createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast: toast }));
    },
    traffic: async () => {
      setFleetSpecs(worldStatic.fleetSpecs);
      // 터널,지하차도 차로(scripts/add-tunnel-map-roads.mjs)를 mapRoads 뒤에 붙여 AI 차량이 터널로 지나간다
      // 그 뒤에 끊긴 지도 도로선을 그려진 차도를 따라 잇는 선(scripts/link-map-road-gaps.mjs)을 붙인다: 차가 길 조각 위에서 제자리 유턴을 되풀이하지 않는다
      const [, tr, lk] = await Promise.all([loadTrafficPack(assetUrl('models/traffic-pack.fmb')), fetch(assetUrl('data/tunnel-roads.json')).then(r => r.json()).catch(() => []),
        fetch(assetUrl('data/road-links.json')).then(r => r.json()).then(j => (Array.isArray(j?.roads) && j.ow?.length === j.roads.length ? j : null)).catch(() => null)]);
      const trafficManifest = tr.length || lk ? { ...manifest, mapRoads: manifest.mapRoads.concat(tr, lk?.roads || []), mapOW: lk && manifest.mapOW ? manifest.mapOW + '0'.repeat(tr.length) + lk.ow : manifest.mapOW } : manifest;
      R.traffic = createTrafficManager({ ...base, surfaceAt, manifest: trafficManifest, sampleTerrainPair, st, onToast: toast, busLines: worldStatic.busLines, onRideChange: r => {
        getPerson().visible = !r && st.mode !== 'drive';
        if (r && !R.city) import(/* @vite-ignore */ new URL('journey/bus-ride-ui.js', document.baseURI).href)
          .then(m => m.ridePanel(window.__game, toast).start())
          .catch(e => console.warn('[bus] ride panel', e.message));
      } });
      map.addRoadLinks(tr.concat(R.traffic.graph.restored));
      R.streetlights = createStreetlights({ ...base, zones, getPoles: () => window.__game.streetPoles?.items });
      setStreetProps(createAllStreetProps(base, window.__game));
      R.traffic.setBreakableLayers([window.__game.alleyPots, window.__game.boards]);
      R.busStops = createBusStops({ ...base, graph: R.traffic.graph, streetlights: R.streetlights });
      // 보행 카메라 보정은 주변 정류장과 건물이 준비된 뒤에만 적용한다.
      import(/* @vite-ignore */ new URL('structs/walk-camera.js', document.baseURI).href).then(m => { R.walkCam = m.createWalkCamera(coll); }).catch(() => {});
      // 터널,지하차도 통과와 이름판, 진입로 땅 파기: 번들 밖 모듈(public/structs)
      import(/* @vite-ignore */ new URL('structs/tunnels.js', document.baseURI).href).then(m => (R.tunnels = m.createTunnels({ assetUrl, st, streamer, surfaceAt, traffic: R.traffic, teleport, velVec, toast, THREE, scene }))).catch(() => {});
      // 한강 선착장 부잔교와 한강버스,유람선 운항: 번들 밖 모듈(public/hanriver)
      import(/* @vite-ignore */ new URL('hanriver/han-water.js', document.baseURI).href).then(m => (R.hw = m.createHanWater({ THREE, scene, assetUrl }))).catch(() => {});
      // 서울 실측 노면 방향표시(T-GIS A055_P): 번들 밖 모듈(public/app-ext/road-arrows.js)
      appExt('road-arrows').then(m => { R.roadArrows = m.createRoadArrows({ scene, heightAt, assetUrl, streamer, isLowSpec: isLow }); getStreetProps().push(R.roadArrows); }).catch(() => {});
      return R.traffic;
    },
    weather: async () => { const { createWeatherSystem } = await appExt('weather'); return (R.weather = createWeatherSystem({ scene, origin: O, streamer, onToast: toast, autoFetch: true })); },
    subway: async () => {
      const [, stationsRaw] = await Promise.all([loadSubwayMeta(), getSubway()]);
      R.subway = createSubwaySystem({ scene, origin: O, heightAt, sampleTerrainPair, mapRoads: manifest.mapRoads, mapW: manifest.mapW, streamer, onTeleport: (x, z) => { const km = Mh(x - st.pos.x, z - st.pos.z) / 1e3; teleport(x, z); if (km > .3) R.npc?.advClock?.(Math.round(5 + km * 1.2 / 32 * 60)); }, onToast: toast, stationsRaw }); // 지하철로 간 만큼 깃든 시민 시계: 기다리고 걷는 5분 + 선로 거리(직선 x 1.2) / 표정속도 32 km/h (추정)
      mergeSubwayStations(R.subway.stations); return R.subway;
    },
    quests: async () => {
      const { loadQuestMeta, setPhotoSpots, createQuestManager } = await extMod('quests');
      await loadQuestMeta(); setPhotoSpots(worldStatic.photoSpots, worldStatic.questStatic);
      return (R.quests = createQuestManager({ scene, manifest, st, fleet, traffic, zones, online: getOnline(), env, heightAt, assetUrl, teleport, onToast: toast, getRoofProgress, renderNow: () => renderer.render(scene, camera), renderer }));
    },
    mobile: async () => (R.mobile = (await extMod('mobile')).createMobileTouch({
      renderer, sun, env, st, keys, vehicles: fleet, subway, map,
      quests: { togglePanel: () => quests.toggle(), toggle: () => quests.toggle() },
      avatar: { toggleModal: () => avatar.toggleWardrobe(true), openModal: () => avatar.toggleWardrobe(true), setShadowCast: v => avatar.setShadowCast(v) },
      onToggleCar: () => toggleCar(), onActionG: triggerActionG, onToast: toast,
    })),
    rooftops: async () => {
      // 번들 밖 본체: 산악 데크(app-ext/decks.js), 옥상 소품과 안내표지판(app-ext/rooftops.js, guide-signs.js; 자료 받기는 src/props 쪽)
      const [{ createMountainDecks }] = await Promise.all([appExt('decks'), loadRooftopProps()]);
      R.rooftops = createRooftopProps(base); R.mountainDecks = createMountainDecks(base);
      await Promise.all([R.rooftops.readyPromise, R.mountainDecks.readyPromise]);
      R.rooftops.update(1, st.pos, env.tod); R.mountainDecks.update(1, st.pos, env.tod); return R.rooftops;
    },
    racing: async () => { const { loadRacingMeta, createRacingManager } = await extMod('racing'); await loadRacingMeta(); return (R.racing = createRacingManager({ scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport, assetUrl, onToast: toast })); },
    zones: async () => {
      const { createZoneManager } = await appExt('zones');
      R.zones = createZoneManager(scene, manifest.zones, (c, n, t) => { const b = document.body.classList; b.toggle('zl', n < t); clearTimeout(R.zlT); R.zlT = setTimeout(() => b.remove('zl'), 2e4); } /* 캠퍼스 불러오기는 알림 대신 위치판의 작은 돌림표 (6차) */, { origin: O, coll, isCutaway: () => !!env?.cutaway, addTrees: streamer.addTrees });
      await R.zones.ready; R.zones.update(st.pos); return R.zones;
    },
    npc: async () => {
      R.npc = (await extMod('npc')).createNpcManager(scene, camera, detectSeoulDistrictStrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLow, toast);
      await R.npc.readyPromise; return R.npc;
    },
    search: () => (R.search = createSearchManager({ manifest, st, teleport: safeTeleport, onToast: toast, bridges, map, streamer })),
    community: async () => (R.community = (await extMod('community')).createCommunityManager({ manifest, st, streamer, map, teleport: safeTeleport, onToast: toast })),
    async shot(lat, lon, heading = 0, eye = 2.2, pitch = 0, fov = 75, snap = 20) {
      let [x, z] = toXZ(lat, lon);
      if (st.mode === 'drive') setMode('walk');
      fleet.stowParachute(true);
      x = Mn(WB.x1 - 5, Mx(WB.x0 + 5, x)); z = Mn(WB.z1 - 5, Mx(WB.z0 + 5, z));
      if (Mh(x - st.pos.x, z - st.pos.z) > 1800) streamer.preempt(x, z);
      st.pos.set(x, heightAt(x, z), z); st.vy = 0; st.flyVel.set(0, 0, 0); velVec.set(0, 0, 0); getPerson().position.copy(st.pos);
      await streamer.ensureInitial(x, z);
      if (snap) { const r = streamer.nearestRoad(x, z, snap); if (r) { x = r.x; z = r.z; } }
      await teleport(x, z);
      const ph = { x, z, h: heading * PI / 180, eye, p: pitch * PI / 180 }, syncS = () => { updateCamera(1 / 60); landmarks.update(st.pos, camera, clock.elapsedTime); zeroHitch.updateLabels(labels, camera, true); };
      setPhoto(ph);
      if (Ma(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      getPerson().visible = false; updateCamera(1 / 60); await R.landmarks?.ensureNear?.(st.pos);
      syncS(); updateHud(1); map.drawMini(st, camera, true);
      let movedOut = 0;
      if (shotBlocked(x, z, eye) || (snap && !shotClear(x, z, eye, ph.h, ph.p, fov))) {
        let free = null;
        for (let r = 2; r <= 60 && !free; r += 2) for (let i = 0, n = Mx(8, Mr(r * 1.6)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (!shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut = Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); }
      }
      // the trees are placed while the shot settles, so the trunk check runs after it (and the shot settles again after a move)
      let settled = await settle();
      if (shotTrunk(x, z) || shotLot(x, z)) {
        // next to a trunk or on a stall: the nearest road within 60 m if it is clear (a lot), else rings of 2 m out to 30 m
        const ok = (px, pz) => !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        if (snap && shotLot(x, z)) { const r = streamer.nearestRoad(x, z, 60); if (r && ok(r.x, r.z)) free = { x: r.x, z: r.z }; }
        for (let r = 2; r <= 30 && !free; r += 2) for (let i = 0, n = Mx(8, Mr(r * 1.6)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      // [BLDG-A] V74 inside or against a prop or structure (pillar, pole, kiosk) or one filling the view within SHOT_FRONT m: rings of 1 m
      //   out to 30 m, clear of props (and the view line), trunks, stalls and walls
      const PL = shotProps(x, z, heightAt(x, z) + eye);
      if (shotStruct(PL, x, z) || shotFront(PL, x, z, ph.h)) {
        const ok = (px, pz) => !shotStruct(PL, px, pz) && !shotFront(PL, px, pz, ph.h) && !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        for (let r = 1; r <= 30 && !free; r += 1) for (let i = 0, n = Mx(8, Mr(r * 3.2)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      // [BLDG-A] V75 on a track or by a pier: rings of 1 m out to 30 m, clear of tracks, piers, props, trunks, stalls and walls
      if (shotRail(x, z)) {
        const PR = shotProps(x, z, heightAt(x, z) + eye);
        const ok = (px, pz) => !shotRail(px, pz) && !shotStruct(PR, px, pz) && !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        for (let r = 1; r <= 30 && !free; r += 1) for (let i = 0, n = Mx(8, Mr(r * 3.2)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      // [BLDG-A] V77 under a viaduct deck or facing a wall within SHOT_VIEW m: rings of 1 m out to 40 m, clear of every rule above too
      if (shotDeck(x, z) || shotView(x, z, eye, ph.h)) {
        const PR = shotProps(x, z, heightAt(x, z) + eye);
        const ok = (px, pz) => !shotDeck(px, pz) && !shotView(px, pz, eye, ph.h) && !shotRail(px, pz) && !shotStruct(PR, px, pz) && !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        for (let r = 1; r <= 40 && !free; r += 1) for (let i = 0, n = Mx(8, Mr(r * 3.2)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      // [BLDG-A] V81 a wall or a prop within SHOT_NEAR m across the view: rings of 1 m out to 30 m, clear of it and of all the above (V77 deck and view included)
      const PN = shotProps(x, z, heightAt(x, z) + eye);
      if (shotNear(PN, x, z, eye, ph.h, fov)) {
        const ok = (px, pz) => !shotNear(PN, px, pz, eye, ph.h, fov) && !shotDeck(px, pz) && !shotView(px, pz, eye, ph.h) && !shotRail(px, pz) && !shotStruct(PN, px, pz) && !shotFront(PN, px, pz, ph.h) && !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        for (let r = 1; r <= 30 && !free; r += 1) for (let i = 0, n = Mx(8, Mr(r * 3.2)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      // [BLDG-A] V83 in, under or facing a drawn rail platform: rings of 1 m out to 60 m, clear of it and of every rule above
      if (shotSlab(x, z, eye, ph.h)) {
        const PS = shotProps(x, z, heightAt(x, z) + eye);
        const ok = (px, pz) => !shotSlab(px, pz, eye, ph.h) && !shotNear(PS, px, pz, eye, ph.h, fov) && !shotDeck(px, pz) && !shotView(px, pz, eye, ph.h) && !shotRail(px, pz) && !shotStruct(PS, px, pz) && !shotFront(PS, px, pz, ph.h) && !shotTrunk(px, pz) && !shotLot(px, pz) && !shotBlocked(px, pz, eye) && shotClear(px, pz, eye, ph.h, ph.p, fov);
        let free = null;
        for (let r = 1; r <= 60 && !free; r += 1) for (let i = 0, n = Mx(8, Mr(r * 3.2)); i < n; i++) {
          const a = i / n * PI * 2, px = x + Mc(a) * r, pz = z + Ms(a) * r;
          if (ok(px, pz)) { free = { x: px, z: pz }; break; }
        }
        if (free) { movedOut += Mr(Mh(free.x - x, free.z - z)); x = ph.x = free.x; z = ph.z = free.z; await teleport(x, z); syncS(); settled = await settle(); }
      }
      return { x: Mr(x), z: Mr(z), ground: +heightAt(x, z).toFixed(1), insideBuilding: shotBlocked(x, z, eye), movedOut, settled: settled > 1 };
    },
  };
}
