import { motionClock } from './motion-clock.js';
import { cgcWalks } from './cheonggyecheon.js';
import { FLEET_ORDER, setFleetSpecs, FleetSpecs } from './fleet/specs.js';
import * as FleetModels from './fleet/models.js';
import { fleetBrake, fleetNight } from './fleet/exterior.js';
import { createRooftopProps, loadRooftopProps } from './props/rooftop-props.js';
import { streetPropsSteps, shopLayer } from './street-props-bundle.js';
import { createSubwaySystem, loadSubwayMeta } from './subway.js';
import './npc/npc.css';
import { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } from 'three';
import { wanted, lifeText } from './traffic/street-life.js';
import './mobile-touch.css';
import './avatar/avatar.css';
import { GLTFLoader } from './gltf-lazy.js';
import { createSearchManager, parseExternalMapInput, loadSearchBody } from './search/index.js';
import { work } from './frame-work.js';
import { trafficSteps, loadTrafficPack } from './traffic/index.js';
import { createStreetlights } from './props/streetlights.js';
import { createBusStops } from './props/bus-stops.js';
import * as THREE from './three-ns.js';
import './community.css';
import { tracePass } from './street-surfaces.js';
import { fmt, segProj, getSh, mkEl, ldJ, svJ, makeGeo, colGeo, assetUrl, n3, lruG, getCachedT, heightAt as sHeightAt, sampleTri, bounds, nightUniform, axes } from './streamer.js';
import { disposeObject3D, warmObj } from './zero-hitch.js';
import earcut from './earcut.js';
import { loadGlbGeometries } from './glb-lite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as Dist from './districts.js';

// 레이싱, 퀘스트는 번들 밖 모듈(public/racing, public/quests). 쓰는 번들 함수는 여기서 한 번 넘겨 준다.
const extMod = n => (globalThis.__koopLib ||= { THREE, GLTFLoader, lruG, fmt, segProj, getSh, mkEl, ldJ, svJ, makeGeo, colGeo, loadGlbGeometries, mergeGeometries, Dist, pem: parseExternalMapInput, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, n3, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } }, import(/* @vite-ignore */ new URL(`${n}/${n}.js`, document.baseURI).href));
import { koreaStreamDeps } from './korea-stream-deps.js';
import { modelModule, modelTask } from './model-module.js';
// 전국 스트리머 본체는 번들 밖(public/app-ext/korea-stream.js, 2026-12-22): 서울 밖으로 처음 나갈 때 URL로 한 번 불러 의존성을 넘긴다
// One lost download must not close the country outside Seoul, or the garage, for the whole visit.
const lateModule = (file, deps) => { const body = modelModule(file); return modelTask(() => body().then(m => m.default(deps()))); };
export const loadKoreaStream = lateModule('app-ext/korea-stream.js', koreaStreamDeps);
// 번들 밖으로 옮긴 큰 기능(public/app-ext: 구역 로더, 날씨, 차량,항공 플릿; 번들 줄이기 2026-12-13): URL로 한 번 불러 의존성을 넘긴다.
// 의존성은 예전 src 모듈이 가져오던 것과 같은 것(모듈 범위 이름: streamer.js 의 heightAt,assetUrl 등). node 테스트는 src 의 같은 이름 파일이 같은 make 를 부른다
const propLevels = () => import(/* @vite-ignore */ new URL('app-ext/prop-levels.js', document.baseURI).href); // 소품 세 버전 전환
const APP_DEPS = {
  zones: () => ({ THREE, GLTFLoader, mergeGeometries, heightAt: sHeightAt, sampleTri, assetUrl, bounds, nightUniform, disposeObject3D, warmObj, loadGlbGeometries, earcut }),
  weather: () => ({ THREE, SEOUL_ORIGIN: Dist.SEOUL_ORIGIN }),
  decks: () => ({ THREE, GLTFLoader, assetUrl, propLevels }),
  fleet: () => ({ THREE, FleetSpecs, FLEET_ORDER, setFleetSpecs, fleetBrake, fleetNight, FleetModels, getFleetMeta: FleetModels.getFleetMeta, disposeObject3D, getSh, axes, fmt, makeGeo, lifeText }),
}, appExtP = {};
const appExt = n => (appExtP[n] ||= lateModule(`app-ext/${n}.js`, APP_DEPS[n]))();

const { min: Mn, max: Mx, abs: Ma, hypot: Mh, PI } = Math;

export function createLazy(A) {
  const [
    scene, camera, renderer, sun, manifest, st, keys, coll, map, env, streamer, zeroHitch, labels, clock, skins, R,
    worldStatic, O, bridges, detectSeoulDistrictStrict, heightAt, sampleTerrainPair, coverAt, surfaceAt,
    clampW, isLow, toast, getPerson, setSkinMode, setMode, toggleCar, triggerActionG, teleport, safeTeleport,
    mergeSubwayStations, getRoofProgress, updateCamera, updateHud, fleet, traffic, avatar, weather, subway,
    quests, zones, landmarks, getOnline, ensureFleet, setStreetProps, getStreetProps,
    assetUrl, getSubway, toXZ, WB, velVec, setPhoto, border, canMove, move,
  ] = A;
  motionClock(clock, () => canMove() && !document.hidden && !window.__loopHook &&
    (st.mode !== 'walk' || keys.size || R.mobile?.moveVector?.mag), move);
  const base = { scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec: isLow, renderer };
  // The first walk can start long before the road graph is ready. The camera
  // reads streamed walls immediately and gets stops from main as they arrive.
  modelModule('structs/walk-camera.js')().then(m => { R.walkCam = m.createWalkCamera(coll, getPerson); })
    .catch(e => console.warn('[walk camera]', e.message));

  // Glass, shutters and their hit targets only need the street underfoot.
  // The same doors join the full street when the road graph is ready.
  const shopFronts = shopLayer(base);
  setStreetProps([shopFronts]);

  // Camera shots and GPU samples both wait for the props and chunk queues.
  const settle = async (timeout = 8e3) => {
    let settled = 0, frame = -1;
    for (const t0 = performance.now(); settled < 2 && performance.now() - t0 < timeout;) {
      streamer.update(st.pos, null, true, camera); streamer.flushCommits(0);
      const rails = scene.userData.railNear;
      rails?.prepare?.(st.pos.x, st.pos.z);
      const sp = getStreetProps();
      let shading;
      for (let i = 30; i--; await 0) { for (const p of sp) p.update(.05, st.pos); shading = scene.userData.blockShade?.prepare(streamer.collider); }
      R.busStops?.update(.05, st.pos, env.tod);
      R.rooftops?.update(.05, st.pos, env.tod); R.mountainDecks?.update(.05, st.pos, env.tod);
      const s = streamer.stats(), zs = s.zeroHitch;
      // Paused photo mode may have no draw calls to release staged tiles.
      // Leave the live renderer in charge whenever its frame number advances.
      const pending = streamer.pendingUploads;
      if (pending && frame === renderer.info.render.frame && !streamer.advanceUploads(renderer, camera)) zeroHitch.renderFrame();
      frame = renderer.info.render.frame;
      const busy = pending || s.inFlight || s.queued || s.commitQueueLen || zs.signQueue || zs.pendingDisposals || zs.signFetching
        || shading || rails?.busy || R.rooftops?.busy || R.busStops?.busy || sp.some(p => p.busy);
      settled = busy ? 0 : settled + 1;
      if (settled < 2) await new Promise(r => setTimeout(r, 50));
    }
    R.subway?.refreshHeights(st.pos);
    // A host can become visible on the last upload with the clock stopped.
    landmarks.update(st.pos, camera, clock.elapsedTime);
    return settled;
  };

  return {
    settle,
    fleet: async () => {
      setFleetSpecs(worldStatic.fleetSpecs); const [{ createFleetManager }] = await Promise.all([appExt('fleet'), FleetModels.loadFleetPack(assetUrl('models/fleet-pack.fmb'))]);
      const f = R.fleet = createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld: clampW, onToast: toast, onModeChange: a => { if (a === 'summon') toggleCar(true); else if (a === 'wreck') setMode('walk'); } });
      f.root.position.copy(st.car.pos); f.root.rotation.y = st.car.yaw;
      if (!isLow()) setTimeout(() => FleetModels.loadFleetFull().catch(() => {}), 45e3); // 데스크톱은 첫 화면이 다 받힌 뒤 다른 차들을 미리 받아 둔다(폰은 필요할 때)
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
      // 그 뒤에 동네 간선(c3, scripts/build-side-roads.mjs)을 붙인다: 좌회전 포켓이 실제로 꺾어 드는 길
      const lj = u => fetch(u).then(r => r.json()).then(j => (Array.isArray(j?.roads) && j.ow?.length === j.roads.length ? j : null)).catch(() => null);
      const [, tr, lk0, sd, tl] = await Promise.all([loadTrafficPack(assetUrl('models/traffic-pack.fmb')), fetch(assetUrl('data/tunnel-roads.json')).then(r => r.json()).catch(() => []), lj(assetUrl('data/road-links.json')), lj(assetUrl('data/side-roads.json')), lj(assetUrl('data/turn-links.json'))]);
      // 마지막에 정밀도로지도 좌회전 연결선(scripts/build-turn-links.mjs)
      const lk = lk0 && sd ? [sd, tl].reduce((a, b) => b ? { roads: a.roads.concat(b.roads), ow: a.ow + b.ow } : a, lk0) : lk0;
      const trafficManifest = tr.length || lk ? { ...manifest, mapRoads: manifest.mapRoads.concat(tr, lk?.roads || []), mapOW: lk && manifest.mapOW ? manifest.mapOW + '0'.repeat(tr.length) + lk.ow : manifest.mapOW } : manifest;
      const { x: x0, z: z0 } = st.pos, manager = await work.run(trafficSteps({ ...base, surfaceAt, manifest: trafficManifest, sampleTerrainPair, st, onToast: toast, busLines: worldStatic.busLines, onRideChange: r => {
        getPerson().visible = !r && st.mode !== 'drive';
        if (r && !R.city) import(/* @vite-ignore */ new URL('journey/bus-ride-ui.js', document.baseURI).href)
          .then(m => m.ridePanel(window.__game, toast).start())
          .catch(e => console.warn('[bus] ride panel', e.message));
        if (r) import(/* @vite-ignore */ new URL('traffic-ext/bus-cabin.js', document.baseURI).href)
          .then(m => m.start(window.__game, toast))
          .catch(e => console.warn('[bus] cabin', e.message));
      } }));
      // The rest one at a time too. R.traffic is set last: main.js starts to update everything here from that frame on.
      await work.turn(); const lamps = createStreetlights({ ...base, zones, getPoles: () => window.__game.streetPoles?.items });
      const props = await work.run(streetPropsSteps({ ...base, shopFronts }, window.__game));
      FleetModels.trimTraffic();
      await work.turn(); R.traffic = manager; R.streetlights = lamps; setStreetProps(props);
      if (Mh(st.pos.x - x0, st.pos.z - z0) > 300) manager.onTeleport(st.pos, 1); // moved on while it was being made
      map.addRoadLinks(tr.concat(R.traffic.graph.restored), (lk0?.roads || []).concat(sd?.roads || []), '0'.repeat(tr.length) + '1'.repeat(R.traffic.graph.restored.length) + (lk0?.ow || '') + (sd?.ow || ''));
      R.traffic.setBreakableLayers([window.__game.alleyPots, window.__game.boards]);
      await work.turn();
      R.busStops = createBusStops({ ...base, graph: R.traffic.graph, streetlights: R.streetlights });
      // 터널,지하차도 통과와 이름판, 진입로 땅 파기: 번들 밖 모듈(public/structs)
      import(/* @vite-ignore */ new URL('structs/tunnels.js', document.baseURI).href).then(m => (R.tunnels = m.createTunnels({ assetUrl, st, streamer, surfaceAt, traffic: R.traffic, teleport, velVec, toast, THREE, scene }))).catch(() => {});
      // 한강 선착장 부잔교와 한강버스,유람선 운항: 번들 밖 모듈(public/hanriver)
      import(/* @vite-ignore */ new URL('hanriver/han-water.js', document.baseURI).href).then(m => (R.hw = m.createHanWater({ THREE, scene, assetUrl, getMeter:(i,j)=>getCachedT(i*50+25,j*50+25)?.fine?.get(i*2048+j) }))).catch(() => {});
      return R.traffic;
    },
    weather: async () => { const { createWeatherSystem } = await appExt('weather'); return (R.weather = createWeatherSystem({ scene, origin: O, streamer, onToast: toast, autoFetch: true })); },
    subway: async () => {
      const [, stationsRaw] = await Promise.all([loadSubwayMeta(), getSubway()]);
      await work.turn();
      R.subway = createSubwaySystem({ scene,
        walk: { tracePass, quality: () => isLow() ? 'low' : env.quality, st, keys, velVec, camera, renderer, getPerson, surfaceAt,
          citizens: () => R.npc, interact: () => R.interact, riding: () => traffic.riding || R.cj?.busy || R.npc?.open },
        isDriving: () => st.mode === 'drive', origin: O, heightAt, sampleTerrainPair, mapRoads: manifest.mapRoads, mapW: manifest.mapW, streamer, onJourney: (from, to, brand, rideSeconds, timetabled) => {
          const km = Mh(to.x - from.x, to.z - from.z) / 1e3;
          // Intercity running times include intermediate stops. Urban rail uses its timetable where there is one
          // (provincial lines, journey/metro-times.js), otherwise its distance estimate.
          const minutes = brand ? rideSeconds / 60 : timetabled ?? km * 1.2 / 32 * 60;
          if (km > .3) R.npc?.advClock?.(Math.round(5 + minutes));
        }, onToast: toast, stationsRaw });
      map.drawExits = R.subway.drawExits;
      mergeSubwayStations(R.subway.stations);
      for(const s of R.subway.rail.stations) {
        map.addStation({name:s.name+' '+s.lines.map(id=>R.subway.lineLabel(id).split(' ')[0])
          .filter((brand,i,all)=>all.indexOf(brand)===i).join('/'),kind:'station',x:s.exitX,z:s.exitZ});
      }
      return R.subway;
    },
    quests: async () => {
      const { loadQuestMeta, setPhotoSpots, createQuestManager } = await extMod('quests');
      await loadQuestMeta(); setPhotoSpots(worldStatic.photoSpots, worldStatic.questStatic);
      return (R.quests = createQuestManager({ scene, manifest, st, fleet, traffic, zones, online: getOnline(), env, heightAt, assetUrl, teleport: (x, z) => safeTeleport(x, z), onToast: toast, getRoofProgress, renderNow: () => renderer.render(scene, camera), renderer }));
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
      await work.turn(); R.rooftops = createRooftopProps(base); await work.turn(); R.mountainDecks = createMountainDecks(base);
      await Promise.all([R.rooftops.readyPromise, R.mountainDecks.readyPromise]); await work.turn();
      R.rooftops.update(1, st.pos, env.tod); R.mountainDecks.update(1, st.pos, env.tod); return R.rooftops;
    },
    racing: async () => { const { loadRacingMeta, createRacingManager } = await extMod('racing'); await loadRacingMeta(); return (R.racing = createRacingManager({ scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport: (x, z) => safeTeleport(x, z), assetUrl, onToast: toast })); },
    zones: async () => {
      const { createZoneManager } = await appExt('zones');
      R.zones = createZoneManager(scene, manifest.zones, (c, n, t) => { const b = document.body.classList; b.toggle('zl', n < t); clearTimeout(R.zlT); R.zlT = setTimeout(() => b.remove('zl'), 2e4); } /* 캠퍼스 불러오기는 알림 대신 위치판의 작은 돌림표 (6차) */, { origin: O, coll, isCutaway: () => !!env?.cutaway, addTrees: streamer.addTrees });
      await R.zones.ready; R.zones.update(st.pos); return R.zones;
    },
    npc: async current => {
      const { createNpcManager } = await extMod('npc');
      if (!current()) return null;
      const npc = R.npc = createNpcManager(scene, camera, detectSeoulDistrictStrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLow, toast, null, cgcWalks());
      await npc.readyPromise;
      return current() ? npc : null;
    },
    search: async () => (await loadSearchBody(), R.search = createSearchManager({ manifest, st, teleport: safeTeleport, onToast: toast, bridges, map, streamer })),
    community: async () => (R.community = (await extMod('community')).createCommunityManager({ manifest, st, streamer, map, teleport: safeTeleport, onToast: toast })),
    async shot(lat, lon, heading = 0, eye = 2.2, pitch = 0, fov = 75, snap = 20) {
      const { correctShot } = await import(/* @vite-ignore */ new URL('app-ext/shot.js', document.baseURI).href);
      let [x, z] = toXZ(lat, lon);
      if (border?.needed(x,z) && !await border.travel(x,z)) return false;
      if (st.mode === 'drive') setMode('walk');
      fleet.stowParachute(true);
      x = Mn(WB.x1 - 5, Mx(WB.x0 + 5, x)); z = Mn(WB.z1 - 5, Mx(WB.z0 + 5, z));
      if (Mh(x - st.pos.x, z - st.pos.z) > 1800) streamer.preempt(x, z);
      st.pos.set(x, heightAt(x, z), z); st.vy = 0; st.flyVel.set(0, 0, 0); velVec.set(0, 0, 0); getPerson().position.copy(st.pos);
      await streamer.ensureInitial(x, z);
      if (snap) { const r = streamer.nearestRoad(x, z, snap); if (r) { x = r.x; z = r.z; } }
      // traffic and the crowd keep new arrivals out of the player's view (st.camYaw): face the shot's heading before the teleport fills the street
      st.camYaw = -heading * PI / 180;
      await teleport(x, z);
      const ph = { x, z, h: heading * PI / 180, eye, p: pitch * PI / 180 }, syncS = () => { updateCamera(1 / 60); landmarks.update(st.pos, camera, clock.elapsedTime); zeroHitch.updateLabels(labels, camera, true); };
      setPhoto(ph);
      if (Ma(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      getPerson().visible = false; updateCamera(1 / 60); await R.landmarks?.ensureNear?.(st.pos);
      syncS(); updateHud(1); map.drawMini(st, camera, true);
      return correctShot({ scene, streamer, camera, heightAt, coll, teleport, settle, syncS }, ph, fov, snap);
    },
  };
}
