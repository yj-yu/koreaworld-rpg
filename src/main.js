// 서울 오픈월드 RPG — 500m 바이너리 청크 · 2-Tier 타일형 DEM · Web Worker · 3-Tier LOD · S-Map 환경 · T22 플릿
import * as THREE from './three-ns.js';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  assetUrl, initTerrainOverview, heightAt, sampleTerrainPair, coverAt, buildTerrainOverview,
  createChunkStreamer, bounds, setStreamerShaders,
} from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_DONGS_URL, setSeoulDongs, WORLD_STATIC_URL, setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY, SEOUL_DISTRICT_BOUNDARIES_URL, setSeoulDistrictBoundaries, detectSeoulDistrict } from './districts.js';
import { createEnvironment, setTodPresets } from './environment.js';
import { makeMap } from './map.js';
import { makeSuit, setThrust } from './suit.js';
import { createZoneManager, zoneFootprints } from './zones.js';
import { buildHanRiverSystem, setHanBridgeNames, setHanWaterShader, HAN_RIVER_URL, setHanRiverData, HAN_BRIDGES } from './hanriver.js';
import { createUnivOnline } from './univ-online.js';
import { createZeroHitch } from './zero-hitch.js';

const $ = id => document.getElementById(id);
const bar = $('bar').firstElementChild;
const setP = v => { bar.style.width = Math.min(100, Math.round(v * 100)) + '%'; };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ── 렌더러 · 장면 ─────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.56;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 24000);
const zeroHitch = createZeroHitch({ renderer, scene, camera });
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const sky = new Sky(); sky.scale.setScalar(50000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 3.8; su.rayleigh.value = 1.35; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(195));
su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xb7c7d6, 950, 11500);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a5444, 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3de, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.14;
scene.add(sun, sun.target);

// 그림자 맵 텍셀 스냅 단위 (280m / 2048 ≈ 0.1367m) — 그림자 울렁임(swimming) 제거
const SHADOW_TEXEL = 280 / 2048;
const snapTexel = v => Math.round(v / SHADOW_TEXEL) * SHADOW_TEXEL;

// ── 스트리밍 부팅 (2-Tier 타일형 DEM + 초기 3×3 청크 + HLOD) ─────
let manifest, streamer, coll, map, zones, env, hanRiver;
let worldStatic = null; // [JS-DIET] public/data/world-static.json (히어로 랜드마크·TOD·포토 스팟·워커 팔레트)
const step = async (msg, v) => { $('lmsg').textContent = msg; setP(v); await nextFrame(); };
const bootT0 = performance.now();

let spawn;
try {
  await step('서울 월드 매니페스트 불러오는 중…', 0.12);
  [manifest] = await Promise.all([
    fetch(assetUrl('chunks/manifest.json')).then(r => {
      if (!r.ok) throw new Error('manifest.json HTTP ' + r.status);
      return r.json();
    }),
    fetch(SEOUL_DONGS_URL).then(r => {
      if (!r.ok) throw new Error('seoul-dongs.json HTTP ' + r.status);
      return r.json();
    }).then(setSeoulDongs),
    fetch(WORLD_STATIC_URL).then(r => {
      if (!r.ok) throw new Error('world-static.json HTTP ' + r.status);
      return r.json();
    }).then(j => {
      worldStatic = j;
      setSeoulDistricts(j.districts);
      setLandmarkDemY(j.landmarkDemY);
      setSeoulHeroLandmarks(j.heroLandmarks);
      setTodPresets(j.todPresets);
      setHanBridgeNames(j.hanBridgeNames);
    }),
    fetch(HAN_RIVER_URL).then(r => {
      if (!r.ok) throw new Error('han-river.json HTTP ' + r.status);
      return r.json();
    }).then(setHanRiverData),
    fetch(SEOUL_DISTRICT_BOUNDARIES_URL).then(r => {
      if (!r.ok) throw new Error('seoul-district-boundaries.json HTTP ' + r.status);
      return r.json();
    }).then(setSeoulDistrictBoundaries).catch(error => console.warn('Seoul district boundary fallback:', error)),
  ]);

  await step('전역 지형 개요 · 원거리 스카이라인(HLOD) 수신 중…', 0.35);
  const [overviewBuf, hlodBuf] = await Promise.all([
    fetch(assetUrl(manifest.terrain.overview)).then(r => {
      if (!r.ok) throw new Error('terrain_overview.bin HTTP ' + r.status);
      return r.arrayBuffer();
    }),
    manifest.hlod?.file ? fetch(assetUrl(manifest.hlod.file)).then(r => r.arrayBuffer()) : Promise.resolve(null),
    fetch(assetUrl('data/streamer-shaders.json')).then(r => {
      if (!r.ok) throw new Error('streamer-shaders.json HTTP ' + r.status);
      return r.json();
    }).then(s => { setStreamerShaders(s); setHanWaterShader(s.hanWater); }),
  ]);

  initTerrainOverview(manifest.grid, overviewBuf);
  await step('지형 스커트 · 한강 교량 27개 생성 중…', 0.50);
  const terrainOverview = buildTerrainOverview(scene);
  hanRiver = buildHanRiverSystem(scene, manifest.origin);

  await step('Web Worker 스트리머 초기화 중…', 0.60);
  streamer = createChunkStreamer(scene, manifest, overviewBuf, hlodBuf, zeroHitch);
  coll = streamer.collider;
  for (const z of manifest.zones || []) coll.addExtra(zoneFootprints(z));

  spawn = manifest.places.find(p => p.name === '서울대입구') || { x: 0, z: 0 };
  await step('주변 1000m DEM · 3×3 청크 오프스레드 빌드 중…', 0.72);
  await streamer.ensureInitial(spawn.x + 18, spawn.z + 6, f => setP(0.72 + f * 0.16));

  await step('지도 · 4대 캠퍼스 · 환경 컨트롤러 연결 중…', 0.90);
  map = makeMap(manifest);
  zones = createZoneManager(scene, manifest.zones, (cfg, n, all) => {
    if (n === 0) toast(`🏫 ${cfg.name} 불러오는 중…`);
    if (n === all) toast(`🏫 ${cfg.name} 준비 완료`);
  }, { origin: manifest.origin, coll, isCutaway: () => !!env?.cutaway });

  env = createEnvironment({
    renderer, scene, sky, sun, sunDir, hemi, streamer, overviewMaterial: terrainOverview?.mat,
    landmarks: {
      setTod: p => landmarksReal?.setTod?.(p),
      setCutaway: on => landmarksReal?.setCutaway?.(on),
    },
    onToast: toast,
  });
} catch (e) {
  $('lmsg').textContent = '불러오지 못했어요: ' + e.message; console.error(e); throw e;
}

// 서울 25개 자치구 전역 바운딩 박스 합집합 (lat 37.41..37.71, lon 126.75..127.20)
const B = bounds();
const seoulX0 = (126.75 - manifest.origin.lon) * manifest.origin.kx;
const seoulX1 = (127.20 - manifest.origin.lon) * manifest.origin.kx;
const seoulZ0 = -(37.71 - manifest.origin.lat) * manifest.origin.kz;
const seoulZ1 = -(37.41 - manifest.origin.lat) * manifest.origin.kz;
const WORLD_BOUNDS = {
  x0: Math.min(B.x0, seoulX0),
  x1: Math.max(B.x1, seoulX1),
  z0: Math.min(B.z0, seoulZ0),
  z1: Math.max(B.z1, seoulZ1),
};

function clampWorld(p) {
  p.x = Math.min(WORLD_BOUNDS.x1 - 5, Math.max(WORLD_BOUNDS.x0 + 5, p.x));
  p.z = Math.min(WORLD_BOUNDS.z1 - 5, Math.max(WORLD_BOUNDS.z0 + 5, p.z));
}
function surfaceAt(x, z, curY = Infinity, maxStep = 2.8) {
  return Math.max(heightAt(x, z), coll?.roadAt?.(x, z, curY + maxStep) ?? -Infinity, streamer?.deckHeightAt?.(x, z, curY, maxStep) ?? -Infinity, hanRiver?.deckHeightAt?.(x, z, curY, maxStep) ?? -Infinity);
}

// ── 캐릭터 · 차량/항공 플릿 ───────────────────────────────
function makePerson() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 10), shirt); torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.68;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b1612 })); hair.position.y = 1.7;
  const limb = (mat, len, rad) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 3, 8), mat); m.position.y = -len / 2 - rad; m.castShadow = true; p.add(m); return p; };
  const la = limb(shirt, 0.5, 0.075), ra = limb(shirt, 0.5, 0.075), ll = limb(pants, 0.62, 0.1), rl = limb(pants, 0.62, 0.1);
  la.position.set(-0.33, 1.42, 0); ra.position.set(0.33, 1.42, 0); ll.position.set(-0.13, 0.86, 0); rl.position.set(0.13, 0.86, 0);
  for (const m of [torso, head, hair]) m.castShadow = true;
  g.add(torso, head, hair, la, ra, ll, rl);
  g.userData = { la, ra, ll, rl };
  return g;
}

// ── 이름표 (공유 아틀라스 1 텍스처로 통합 — 지연 GPU 업로드 0건) ──
const { labels, atlasTextures: labelAtlasTextures } = zeroHitch.createPlaceLabels(manifest.places, heightAt);

// ── 상태 ─────────────────────────────────────────────
const skins = { suit: makeSuit(), casual: makePerson() };
skins.suit.name = 'player';
skins.casual.name = 'player';
let person = skins.suit; scene.add(person);
let avatar = null;
function setSkinMode(mode, silent = false) {
  const wantCasual = mode === 'casual' || mode === 'avatar';
  const next = wantCasual ? skins.casual : skins.suit;
  if (next !== person) {
    next.position.copy(person.position);
    next.quaternion.copy(person.quaternion);
    next.visible = person.visible;
    scene.remove(person);
    scene.add(next);
    person = next;
  }
  if (wantCasual) avatar?.ensureReady();
  if (!silent) toast(person === skins.suit ? '🛡 스카이 슈트' : '👕 모듈러 아바타');
  return person === skins.suit ? 'suit' : 'avatar';
}
function swapSkin() {
  const mode = setSkinMode(person === skins.suit ? 'avatar' : 'suit', false);
  try { localStorage.setItem('seoulworld.skin.v1', mode); } catch {}
}

const st = {
  mode: 'walk',
  pos: new THREE.Vector3(spawn.x + 18, 0, spawn.z + 6), vy: 0, yaw: Math.PI, onGround: true,
  camYaw: Math.PI * 0.95, camPitch: 0.28, camDist: 7, lastMouse: 0,
  car: { id: 'avante', pos: new THREE.Vector3(spawn.x + 10, 0, spawn.z + 14), yaw: Math.PI / 2, speed: 0, steer: 0, pitch: 0, roll: 0, vy: 0 },
  walkPhase: 0, flyVel: new THREE.Vector3(),
};
st.pos.y = heightAt(st.pos.x, st.pos.z);
st.car.pos.y = heightAt(st.car.pos.x, st.car.pos.z);

let fleetReal = null, fleetPromise = null;
let avatarReal = null, avatarPromise = null;
let trafficReal = null, trafficPromise = null;
let weatherReal = null, weatherPromise = null;
let subwayReal = null, subwayPromise = null;
let questsReal = null, questsPromise = null;
let mobileReal = null, mobilePromise = null;
let landmarksReal = null, landmarksPromise = null;
let streetlightsReal = null;
let streetProps = []; // [B7·BLDG-A5o] 거리 소품 8종(전봇대·간판·실외기·옥상·첨탑·화분·입간판·동 번호, 지연 청크) — 순서 = update 순서 = 공용 프레임 예산 우선순위, __game getter는 번들이 붙임
let busStopsReal = null;
let rooftopsReal = null, rooftopsPromise = null;
let racingReal = null, racingPromise = null;
let univOnline = null;

const landmarksProxy = {
  get entries() { return landmarksReal ? landmarksReal.entries : []; },
  setTod: p => landmarksReal?.setTod?.(p),
  setCutaway: on => landmarksReal?.setCutaway?.(on),
  update: (pos, cam, t) => landmarksReal?.update?.(pos, cam, t),
  stats: () => (landmarksReal ? landmarksReal.stats() : { total: 0, nearVis: 0, farVis: 0 }),
  get: id => landmarksReal?.get?.(id) || null,
  ensureReady: () => ensureLandmarks(),
  ensureNear: pos => landmarksReal?.ensureNear?.(pos) || Promise.resolve([]),
};

const fleetProxy = {
  root: { position: new THREE.Vector3(), rotation: { y: 0 } },
  get currentId() { return fleetReal ? fleetReal.currentId : 'avante'; },
  get currentSpec() { return fleetReal ? fleetReal.currentSpec : { id: 'avante', name: '현대 아반떼', kind: 'car', icon: '🚙' }; },
  get isAircraft() { return fleetReal ? fleetReal.isAircraft : false; },
  get paraOpen() { return fleetReal ? fleetReal.paraOpen : false; },
  get garageOpen() { return fleetReal ? fleetReal.garageOpen : false; },
  get sirenOn() { return fleetReal ? fleetReal.sirenOn : false; },
  get order() { return fleetReal ? fleetReal.order : []; },
  get specs() { return fleetReal ? fleetReal.specs : {}; },
  selectVehicle: (id, silent) => (fleetReal ? fleetReal.selectVehicle(id, silent) : ensureFleet().then(f => f.selectVehicle(id, silent))),
  toggleGarage: force => (fleetReal ? fleetReal.toggleGarage(force) : ensureFleet().then(f => f.toggleGarage(force))),
  toggleSiren: () => (fleetReal ? fleetReal.toggleSiren() : ensureFleet().then(f => f.toggleSiren())),
  deployParachute: (p, force) => {
    if (fleetReal) return fleetReal.deployParachute(p, force);
    ensureFleet().then(f => f.deployParachute(p, force));
    return false;
  },
  stowParachute: silent => (fleetReal ? fleetReal.stowParachute(silent) : false),
  updateParachuteMotion: (p, k, dt, v) => (fleetReal ? fleetReal.updateParachuteMotion(p, k, dt, v) : false),
  update: (dt, k, v) => fleetReal?.update(dt, k, v),
  ensureReady: () => ensureFleet(),
};

const avatarProxy = {
  get presets() { return avatarReal ? avatarReal.presets : []; },
  get parts() { return avatarReal ? avatarReal.parts : []; },
  get clip() { return avatarReal ? avatarReal.clip : 'idle'; },
  get wardrobeOpen() { return avatarReal ? avatarReal.wardrobeOpen : false; },
  ensureReady: async () => (await ensureAvatar()).ensureReady(),
  toggleWardrobe: async force => (await ensureAvatar()).toggleWardrobe(force),
  apply: async (...a) => (await ensureAvatar()).apply(...a),
  setShadowCast: v => avatarReal?.setShadowCast?.(v),
  update: (dt, s, fl, vv) => avatarReal?.update(dt, s, fl, vv),
};

const trafficProxy = {
  get riding() { return trafficReal ? trafficReal.riding : null; },
  get agents() { return trafficReal ? trafficReal.agents : []; },
  get graph() { return trafficReal ? trafficReal.graph : null; },
  stats: () => (trafficReal ? trafficReal.stats() : { activeBuses: 0, activeCars: 0, lights: 0, busStops: 0 }),
  toggleBusRide: force => (trafficReal ? trafficReal.toggleBusRide(force) : (ensureTraffic().then(t => t.toggleBusRide(force)), false)),
  onTeleport: pos => trafficReal?.onTeleport?.(pos),
  update: (dt, p, cp) => trafficReal?.update(dt, p, cp),
  ensureReady: () => ensureTraffic(),
};

const weatherProxy = {
  get mode() { return weatherReal ? weatherReal.mode : 'clear'; },
  cycleWeather: () => (weatherReal ? weatherReal.cycleWeather() : (ensureWeather().then(w => w.cycleWeather()), 'clear')),
  setWeather: (m, silent) => (weatherReal ? weatherReal.setWeather(m, silent) : ensureWeather().then(w => w.setWeather(m, silent))),
  update: (dt, p, tod) => weatherReal?.update(dt, p, tod),
  ensureReady: () => ensureWeather(),
};

const subwayProxy = {
  get stations() { return subwayReal ? subwayReal.stations : []; },
  get modalOpen() { return subwayReal ? subwayReal.modalOpen : false; },
  interactAtEntrance: pos => (subwayReal ? subwayReal.interactAtEntrance(pos) : false),
  toggleModal: force => (subwayReal ? subwayReal.toggleModal(force) : (ensureSubway().then(s => s.toggleModal(force)), false)),
  getNearestStation: (x, z) => subwayReal?.getNearestStation?.(x, z) || null,
  refreshHeights: () => subwayReal?.refreshHeights?.(),
  update: (dt, p, tod) => subwayReal?.update(dt, p, tod),
  ensureReady: () => ensureSubway(),
};

const questsProxy = {
  get open() { return questsReal ? questsReal.open : false; },
  toggle: force => (questsReal ? questsReal.toggle(force) : (ensureQuests().then(q => q.toggle(force)), false)),
  onTeleport: pos => questsReal?.onTeleport?.(pos),
  visitDistrictAt: (x, z) => questsReal?.visitDistrictAt?.(x, z) || null,
  stats: () => (questsReal ? questsReal.stats() : { visitedDistricts: 0 }),
  update: dt => questsReal?.update(dt),
  ensureReady: () => ensureQuests(),
};

const mobileProxy = {
  get enabled() { return mobileReal ? mobileReal.enabled : false; },
  get lowSpecActive() { return mobileReal ? mobileReal.lowSpecActive : false; },
  get elements() { return mobileReal ? mobileReal.elements : null; },
  setEnabled: (v, q) => (mobileReal ? mobileReal.setEnabled(v, q) : ensureMobile().then(m => m.setEnabled(v, q))),
  refreshContextLabels: () => mobileReal?.refreshContextLabels?.(),
  update: (dt, fdt) => mobileReal?.update(dt, fdt),
  ensureReady: () => ensureMobile(),
};

async function ensureFleet() {
  if (fleetReal) return fleetReal;
  if (!fleetPromise) {
    fleetPromise = import('./fleet/index.js').then(async ({ createFleetManager, setFleetSpecs, loadFleetPack }) => {
      setFleetSpecs(worldStatic.fleetSpecs);
      await loadFleetPack(assetUrl('models/fleet-pack.fmb'));
      fleetReal = createFleetManager({
        scene, st, coll, heightAt, surfaceAt, clampWorld, onToast: toast,
        onModeChange: act => { if (act === 'summon') toggleCar(true); },
      });
      fleetReal.root.position.copy(st.car.pos);
      fleetReal.root.rotation.y = st.car.yaw;
      return fleetReal;
    });
  }
  return fleetPromise;
}

async function ensureAvatar() {
  if (avatarReal) return avatarReal;
  if (!avatarPromise) {
    avatarPromise = import('./avatar/index.js').then(({ createAvatarManager, setAvatarUi }) => {
      setAvatarUi(worldStatic.avatarUi);
      avatarReal = createAvatarManager({
        st, camera, coll, skins,
        getPerson: () => person,
        setSkinMode,
        setMode: m => setMode(m),
        assetUrl,
        onToast: toast,
      });
      return avatarReal;
    });
  }
  return avatarPromise;
}

async function ensureTraffic() {
  if (trafficReal) return trafficReal;
  if (!trafficPromise) {
    trafficPromise = import('./traffic/index.js').then(async ({ createTrafficManager, createStreetlights, createBusStops, setFleetSpecs, loadTrafficPack }) => {
      setFleetSpecs(worldStatic.fleetSpecs);
      await loadTrafficPack(assetUrl('models/traffic-pack.fmb'));
      trafficReal = createTrafficManager({
        scene, manifest, heightAt, sampleTerrainPair, coll, st, onToast: toast, busLines: worldStatic.busLines,
        onRideChange: riding => { person.visible = !riding && st.mode !== 'drive'; },
      });
      streetlightsReal = createStreetlights({
        scene, manifest, heightAt, coverAt, streamer, coll,
        isLowSpec: () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive,
      });
      import('./street-props-bundle.js').then(({ createAllStreetProps }) => { // [B7] 거리 소품 지연 청크 1개 — [BLDG-A5o] 생성·getter는 번들에서(totalJS 절감)
        streetProps = createAllStreetProps({ scene, manifest, heightAt, streamer, coll, isLowSpec: () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive }, window.__game);
      });
      busStopsReal = createBusStops({
        scene, manifest, graph: trafficReal.graph, heightAt, coverAt, streamer, coll, streetlights: streetlightsReal,
        isLowSpec: () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive,
      });
      return trafficReal;
    });
  }
  return trafficPromise;
}

async function ensureWeather() {
  if (weatherReal) return weatherReal;
  if (!weatherPromise) {
    weatherPromise = import('./weather.js').then(({ createWeatherSystem }) => {
      weatherReal = createWeatherSystem({
        scene, origin: manifest.origin, streamer, onToast: toast, autoFetch: true,
      });
      return weatherReal;
    });
  }
  return weatherPromise;
}

async function ensureSubway() {
  if (subwayReal) return subwayReal;
  if (!subwayPromise) {
    // [SENTINEL-08] 역 테이블(JSON)과 모듈 청크를 병렬 수신
    subwayPromise = Promise.all([
      import('./subway.js'),
      fetch('data/subway-stations.json').then(r => {
        if (!r.ok) throw new Error('subway-stations.json HTTP ' + r.status);
        return r.json();
      }),
    ]).then(([{ createSubwaySystem }, stationsRaw]) => {
      subwayReal = createSubwaySystem({
        scene, origin: manifest.origin, heightAt, sampleTerrainPair,
        mapRoads: manifest.mapRoads, streamer,
        onTeleport: (x, z) => teleport(x, z),
        onToast: toast,
        stationsRaw,
      });
      mergeSubwayStations(subwayReal.stations);
      return subwayReal;
    });
  }
  return subwayPromise;
}

async function ensureQuests() {
  if (questsReal) return questsReal;
  if (!questsPromise) {
    questsPromise = import('./quests/index.js').then(({ createQuestManager, setPhotoSpots }) => {
      setPhotoSpots(worldStatic.photoSpots, worldStatic.questStatic);
      questsReal = createQuestManager({
        scene, manifest, st, fleet: fleetProxy, traffic: trafficProxy, zones, online: univOnline, env,
        heightAt, assetUrl, teleport, onToast: toast,
        getRoofProgress,
        renderNow: () => renderer.render(scene, camera), renderer,
      });
      return questsReal;
    });
  }
  return questsPromise;
}

async function ensureMobile() {
  if (mobileReal) return mobileReal;
  if (!mobilePromise) {
    mobilePromise = import('./mobile-touch.js').then(({ createMobileTouch }) => {
      mobileReal = createMobileTouch({
        renderer, sun, env, st, keys,
        vehicles: fleetProxy, subway: subwayProxy, map,
        quests: { togglePanel: () => questsProxy.toggle(), toggle: () => questsProxy.toggle() },
        avatar: { toggleModal: () => avatarProxy.toggleWardrobe(true), openModal: () => avatarProxy.toggleWardrobe(true), setShadowCast: v => avatarProxy.setShadowCast(v) },
        onToggleCar: () => toggleCar(),
        onActionG: triggerActionG,
        onToast: toast,
      });
      return mobileReal;
    });
  }
  return mobilePromise;
}

async function ensureLandmarks() {
  if (landmarksReal) return landmarksReal;
  if (!landmarksPromise) {
    landmarksPromise = Promise.all([
      import('./landmarks/index.js'),
      streamer.ensurePbrTextures(), // [BLDG-A37] 늘 정의된 메서드·늘 Promise 반환 — ?.·|| Promise.resolve() 제거(동작 동일)
    ]).then(([{ createLandmarkManager }]) => {
      landmarksReal = createLandmarkManager({
        scene,
        origin: manifest.origin,
        heightAt,
        hasTerrainAt: streamer.hasTerrainAt,
        coll,
        zeroHitch,
        pbrSource: streamer,
        onToast: toast,
      });
      env?.syncLandmarks?.();
      return landmarksReal.ensureNear(st.pos);
    }).then(() => {
      landmarksReal.update(st.pos, camera, typeof clock !== 'undefined' ? clock.elapsedTime : 0);
      return landmarksReal;
    });
  }
  return landmarksPromise;
}

async function ensureRooftops() {
  if (rooftopsReal) return rooftopsReal;
  if (!rooftopsPromise) {
    rooftopsPromise = import('./props/rooftop-props.js').then(async ({ createRooftopProps }) => {
      rooftopsReal = createRooftopProps({
        scene, manifest, heightAt, streamer, coll,
        isLowSpec: () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive,
      });
      await rooftopsReal.readyPromise;
      rooftopsReal.update(1, st.pos, env.tod);
      return rooftopsReal;
    });
  }
  return rooftopsPromise;
}

async function ensureRacing() {
  if (racingReal) return racingReal;
  return (racingPromise ||= import('./racing/index.js').then(({ createRacingManager }) => (
    racingReal = createRacingManager({
      scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport, assetUrl, onToast: toast,
    })
  )));
}

function ensureAll() {
  return Promise.all([
    ensureFleet(), ensureAvatar(), ensureTraffic(), ensureRooftops(),
    ensureWeather(), ensureSubway(), ensureQuests(), ensureMobile(), ensureLandmarks(),
  ]);
}

const fleet = fleetProxy;
avatar = avatarProxy;
const traffic = trafficProxy;
const weather = weatherProxy;
const subway = subwayProxy;
let quests = questsProxy;
const mobile = mobileProxy;
const landmarks = landmarksProxy;

let npcReal = null, npcPromise = null;
const ensureNpc = () => (npcReal ? Promise.resolve(npcReal) : (npcPromise ||= import('./npc/index.js').then(async ({ createNpcManager }) => { npcReal = createNpcManager(scene, camera, detectSeoulDistrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive, toast); await npcReal.readyPromise; return npcReal; })));
const openNpc = id => ensureNpc().then(n => n.openDrawer(id)), disposeNpc = () => { npcReal?.dispose(); npcReal = npcPromise = null; };
let searchReal = null, searchPromise = null;
const ensureSearch = () => (searchReal ? Promise.resolve(searchReal) : (searchPromise ||= import('./search/index.js').then(({ createSearchManager }) => (
  searchReal = createSearchManager({ manifest, st, teleport: safeTeleport, onToast: toast, bridges: HAN_BRIDGES, map })
))));
const openSearch = q => ensureSearch().then(s => s.openModal(q));
const searchTeleport = q => ensureSearch().then(s => s.teleportByInput(q));
map.onSearch = q => { if (map.bigOpen) map.toggleBig(st); openSearch(q); };
{
  $('search-btn')?.addEventListener('click', e => { openSearch(); e.currentTarget.blur(); });
  const fb = $('fleet-btn');
  if (fb) fb.onclick = () => { ensureFleet().then(f => f.toggleGarage()); fb.blur(); };
  const rb = $('race-btn');
  if (rb) rb.onclick = () => { ensureRacing().then(r => r.toggleModal()); rb.blur(); };
  const qb = $('quest-btn');
  if (qb) qb.onclick = () => { ensureQuests().then(q => q.toggle()); qb.blur(); };
  $('npc-btn')?.addEventListener('click', e => { openNpc(); e.currentTarget.blur(); });
}

const touchParams = new URLSearchParams(location.search);
const isCoarseLow = touchParams.get('touch') === '1' || touchParams.get('lowspec') === '1' || (touchParams.get('touch') !== '0' && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
if (touchParams.get('npc') === '1') void ensureNpc();
else if (!isCoarseLow && touchParams.get('npc') !== '0') setTimeout(() => void ensureNpc(), 1500);
if (isCoarseLow) void ensureMobile();

const keys = new Set();
let coyoteT = 0;
const triggerActionG = () => {
  if (st.mode === 'walk' && subway.interactAtEntrance(st.pos)) return;
  setMode(st.mode === 'fly' ? 'walk' : 'fly');
};

addEventListener('keydown', e => {
  if (e.repeat) return;
  if (document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
    if (e.code === 'Escape') {
      document.activeElement.blur();
      if (searchReal?.open) searchReal.close();
      if (subway.modalOpen) subway.toggleModal(false);
      if (map.bigOpen) map.toggleBig(st);
      if (quests?.open) quests.toggle(false);
      if (racingReal?.modalOpen) racingReal.toggleModal(false);
      if (npcReal?.open) npcReal.closeDrawer();
    }
    return;
  }
  if ((e.key === '/' || e.code === 'Slash') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); openSearch(); return;
  }
  keys.add(e.code);
  if (e.code === 'KeyE') { if (npcReal?.open) npcReal.closeDrawer(); else ensureNpc().then(n => n.interactNearest()); }
  if (e.code === 'KeyF') toggleCar();
  if (e.code === 'KeyB') traffic.toggleBusRide();
  if (e.code === 'KeyV') fleet.toggleGarage();
  if (e.code === 'KeyY') ensureRacing().then(r => r.toggleModal());
  if (e.code === 'KeyR' && racingReal?.handleKey(e.code)) return;
  if (e.code === 'KeyU') subway.toggleModal();
  if (e.code === 'KeyJ') quests.toggle();
  if (e.code === 'KeyN' && !st.car.raceMode) weather.cycleWeather();
  if (e.code === 'KeyL') fleet.toggleSiren();
  if (e.code === 'KeyP') {
    if (st.mode === 'walk') {
      if (fleet.paraOpen) fleet.stowParachute();
      else if (fleetReal && !fleetReal.deployParachute(person)) toast('🪂 고도 6m 이상 공중에서 펼칠 수 있어요');
      else if (!fleetReal) ensureFleet().then(f => { if (!f.deployParachute(person)) toast('🪂 고도 6m 이상 공중에서 펼칠 수 있어요'); });
    }
  }
  if (e.code === 'Space' && st.mode === 'walk' && !st.onGround && coyoteT <= 0 && !fleet.paraOpen && st.vy < -2) {
    fleet.deployParachute(person);
  }
  if (e.code === 'KeyG') triggerActionG();
  if (e.code === 'KeyM') map.toggleBig(st);
  if (e.code === 'KeyK') {
    if (e.shiftKey) avatar.toggleWardrobe();
    else swapSkin();
  }
  if (e.code === 'KeyT') env.cycleTod();
  if (e.code === 'KeyX') env.toggleCutaway();
  if (e.code === 'KeyQ') env.cycleQuality();
  if (e.code === 'F3') { e.preventDefault(); env.togglePerf(); }
  if (e.code === 'KeyH') $('keys').style.display = $('keys').style.display === 'none' ? '' : 'none';
  if (e.code === 'Escape') {
    if (searchReal?.open) searchReal.close();
    racingReal?.handleKey(e.code);
    if (fleet.garageOpen) fleet.toggleGarage(false);
    if (map.bigOpen) map.toggleBig(st);
    if (avatar.wardrobeOpen) avatar.toggleWardrobe(false);
    if (subway.modalOpen) subway.toggleModal(false);
    if (quests?.open) quests.toggle(false);
    if (npcReal?.open) npcReal.closeDrawer();
  }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const canvas = renderer.domElement;
canvas.addEventListener('click', () => {
  if (!document.pointerLockElement && !searchReal?.open && !avatar.wardrobeOpen && !subway.modalOpen && !quests?.open && !racingReal?.modalOpen && !npcReal?.open) {
    canvas.requestPointerLock?.()?.catch?.(() => {});
  }
});
let drag = null;
canvas.addEventListener('mousedown', e => { drag = [e.clientX, e.clientY]; });
addEventListener('mouseup', () => { drag = null; });
addEventListener('mousemove', e => {
  let dx = 0, dy = 0;
  if (document.pointerLockElement === canvas) { dx = e.movementX; dy = e.movementY; }
  else if (drag) { dx = e.clientX - drag[0]; dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; }
  else return;
  st.camYaw -= dx * 0.0025; st.camPitch = Math.min(1.45, Math.max(-0.6, st.camPitch + dy * 0.0025));
  st.lastMouse = performance.now();
});
document.addEventListener('pointerlockchange', () => { $('cross').style.display = document.pointerLockElement ? 'block' : 'none'; });
canvas.addEventListener('wheel', e => {
  st.camDist = Math.min(st.mode === 'walk' ? 40 : 120, Math.max(2.5, st.camDist * (e.deltaY > 0 ? 1.12 : 0.89)));
}, { passive: true });

let toastT;
function toast(msg) {
  const t = $('toast'); if (!t) return;
  t.textContent = msg; t.style.opacity = 1;
  clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, 1800);
}

function setMode(m) {
  if (m === st.mode) return;
  if (m !== 'walk') {
    fleet.stowParachute(true);
    traffic.toggleBusRide(true);
  }
  let bailedOut = false;
  if (st.mode === 'drive') {
    const c = st.car;
    c.drift = 0;
    const g = surfaceAt(c.pos.x, c.pos.z, c.pos.y);
    if (fleet.isAircraft && c.pos.y > g + 6) {
      st.pos.set(c.pos.x - Math.cos(c.yaw) * 2.5, c.pos.y - 1.5, c.pos.z + Math.sin(c.yaw) * 2.5);
      st.onGround = false;
      st.vy = -2;
      c.speed = 0;
      bailedOut = m === 'walk';
    } else {
      st.pos.set(c.pos.x - Math.cos(c.yaw) * 2.2, 0, c.pos.z + Math.sin(c.yaw) * 2.2);
      coll.push(st.pos, 0.4, (st.pos.y = surfaceAt(st.pos.x, st.pos.z, c.pos.y)) + 0.5); c.speed = 0;
    }
    if (m !== 'drive' && Math.abs(camera.fov - 65) > 1e-3) { camera.fov = 65; camera.updateProjectionMatrix(); }
  }
  if (m === 'fly') { st.flyVel.set(0, 0, 0); st.pos.y += 3; st.camDist = Math.max(st.camDist, 12); toast('🕊 날기 — Space 위로, C 아래로, Shift 빠르게'); }
  if (m === 'walk') {
    st.camDist = 7;
    if (st.onGround) st.vy = 0;
    if (bailedOut) fleet.deployParachute(person, true);
    else if (st.mode === 'fly') toast('🚶 걷기');
  }
  if (m === 'drive') {
    const sp = fleet.currentSpec;
    st.camDist = fleet.isAircraft ? 18 : sp.kind === 'bus' ? 16 : 11;
    if (sp.kind === 'plane') toast(`✈️ ${sp.name} — W 가속·이륙, Space 기수 올림, A/D 선회`);
    else if (sp.kind === 'heli') toast(`🚁 ${sp.name} — Space 상승, C 하강, WASD 비행`);
    else toast(`${sp.icon} ${sp.name} — W 가속, S 브레이크, Shift 부스트, V 차고`);
  }
  st.mode = m;
  $('mode').textContent = { walk: '걷기', drive: fleet.isAircraft ? '항공' : '운전', fly: '비행' }[m];
  $('mode').style.background = { walk: '#3b82f6', drive: fleet.isAircraft ? '#0ea5e9' : '#e11d48', fly: '#16a34a' }[m];
  $('speed').style.display = m === 'walk' ? 'none' : 'block';
  person.visible = m !== 'drive';
}

function toggleCar(forceSummon = false) {
  if (!fleetReal) { ensureFleet().then(() => toggleCar(forceSummon)); return; }
  if (st.mode === 'drive' && !forceSummon) return setMode('walk');
  const c = st.car;
  if (forceSummon || c.pos.distanceTo(st.pos) > 9) {
    const r = streamer.nearestRoad(st.pos.x, st.pos.z, 60);
    if (r) { c.pos.set(r.x, 0, r.z); c.yaw = Math.atan2(-r.dx, -r.dz); }
    else { c.pos.set(st.pos.x + Math.sin(st.yaw) * 3, 0, st.pos.z + Math.cos(st.yaw) * 3); c.yaw = st.yaw; }
    coll.push(c.pos, 1.6, (c.pos.y = surfaceAt(c.pos.x, c.pos.z, st.pos.y + 2)) + 0.6);
    if (!forceSummon) toast(`${fleet.currentSpec.icon} ${fleet.currentSpec.name} 호출!`);
  }
  c.speed = 0; setMode('drive');
}

async function teleport(x, z) {
  if (st.mode === 'drive') setMode('walk');
  fleet.stowParachute(true);
  if (Math.hypot(x - st.pos.x, z - st.pos.z) > 1800) {
    streamer.preempt(x, z);
  }
  const snapY = () => {
    const y = surfaceAt(st.pos.x, st.pos.z);
    coll.push(st.pos, 0.4, y + 0.5);
    st.pos.y = surfaceAt(st.pos.x, st.pos.z) + (st.mode === 'fly' ? 40 : 0);
  };
  st.pos.set(x, 0, z);
  snapY();
  st.vy = 0;
  velVec.set(0, 0, 0);
  person.position.copy(st.pos);
  updateCamera(1 / 60);
  streamer.update(st.pos, null, true, camera);
  zones.update(st.pos);
  traffic.onTeleport(st.pos);
  quests?.onTeleport?.(st.pos);
  subway.refreshHeights?.();
  snapY();
  person.position.copy(st.pos);
  updateCamera(1 / 60);
  if (zones?.ensureAt && zones?.activeAt?.(x, z)) {
    await zones.ensureAt(x, z);
    st.pos.y = surfaceAt(st.pos.x, st.pos.z) + (st.mode === 'fly' ? 40 : 0);
    person.position.copy(st.pos);
    updateCamera(1 / 60);
  }
  await ensureLandmarks();
  await landmarksReal?.ensureNear?.(st.pos); // [SENTINEL-08] 근접 히어로 빌더 청크 도착 대기
  landmarks.update(st.pos, camera, typeof clock !== 'undefined' ? clock.elapsedTime : 0);
  if (typeof updateHud === 'function') updateHud(1);
  map.drawMini(st, camera, true);
}
async function safeTeleport(x, z, label, lat, lon) {
  tmp.set(x, 0, z); clampWorld(tmp);
  await teleport(tmp.x, tmp.z);
  if (st.mode !== 'fly') {
    const g = surfaceAt(st.pos.x, st.pos.z), roof = coll.roofAt(st.pos.x, st.pos.z, Infinity);
    if (roof > g + 0.5) {
      const r = streamer.nearestRoad(st.pos.x, st.pos.z, 45);
      if (r) st.pos.set(r.x, surfaceAt(r.x, r.z), r.z); else st.pos.y = roof;
    } else st.pos.y = g;
    if (coverAt(st.pos.x, st.pos.z) === 3 && st.pos.y < 4.2) st.pos.y = 4.2;
    person.position.copy(st.pos); updateCamera(1 / 60);
  }
  const O = manifest.origin;
  toast(`📍 ${label || '이동 완료'} (${(lat ?? (O.lat - st.pos.z / O.kz)).toFixed(4)}, ${(lon ?? (O.lon + st.pos.x / O.kx)).toFixed(4)})`);
}
map.onPick = (x, z) => { safeTeleport(x, z); };

// 바로 가기 (서울 25개 구 핵심 거점 & 4대 대학 캠퍼스)
{
  const J = $('jump');
  J.innerHTML = '<div class="h">서울 전역 바로 가기</div>';
  for (const [label, name, lon, lat] of worldStatic.jumpSpots || []) {
    let x, z;
    if (name) { const p = manifest.places.find(q => q.name === name); if (!p) continue; x = p.x; z = p.z; }
    else { x = (lon - manifest.origin.lon) * manifest.origin.kx; z = -(lat - manifest.origin.lat) * manifest.origin.kz; }
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = () => { teleport(x + 4, z + 4); toast('📍 ' + label); b.blur(); };
    J.appendChild(b);
  }
}

// ── Zero-GC 스크래치 벡터 & 갱신 루프 ─────────────────────
const tmp = new THREE.Vector3();
const velVec = new THREE.Vector3();
const _flyDir = new THREE.Vector3();
const _flyRight = new THREE.Vector3();
const _flyWant = new THREE.Vector3();
const _camFwd = new THREE.Vector3(0, 0, -1);

// [FUN-01] 옥상 착지 도장: 기본 건물 옥상(지면 +8m 이상)에 처음 내려선 자치구마다 도장 + 최고 높이 기록
const ROOF_STAMP_KEY = 'seoulworld.rooftops.v1';
const ROOF_STAMP_MIN = 8;
let roofStamps = null;
// [T49] 저장 값이 유효한 JSON이어도 타입이 다르면 기본값(예: tanks에 {}가 저장된 경우)
function loadStore(key, isArr) {
  try { const v = JSON.parse(localStorage.getItem(key)); if (isArr ? Array.isArray(v) : v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* 손상 값은 무시 */ }
  return isArr ? [] : {};
}
function landedOnRoof(roof, ground) {
  const rel = roof - ground;
  if (rel < ROOF_STAMP_MIN) return;
  const gu = detectDistrictName(st.pos.x, st.pos.z);
  if (!gu) return;
  if (!roofStamps) {
    roofStamps = loadStore(ROOF_STAMP_KEY);
  }
  checkRoofTitle(gu, rel);
  const prev = roofStamps[gu] || 0, h = Math.round(rel);
  if (h <= prev) return;
  roofStamps[gu] = h;
  try { localStorage.setItem(ROOF_STAMP_KEY, JSON.stringify(roofStamps)); } catch { /* 저장 불가 환경은 세션 내 기록만 */ }
  const n = Object.keys(roofStamps).length;
  toast(prev ? `🏙️ ${gu} 옥상 최고 기록 경신 ${prev}m → ${h}m` : `🏙️ 옥상 착지! ${gu} 첫 옥상 도장 (${h}m) · ${n}/25구`);
}

// [FUN-05] 옥상 연속 착지 콤보: 지면을 밟지 않고 '다른' 옥상(높이 0.25m+ 차이 또는 6m+ 떨어진 지점)에 연달아 착지할 때마다 +1
const ROOF_HOP_KEY = 'seoulworld.roofhop.best.v1';
let hopN = 0, hopY = NaN, hopB = null, hopBest = null, hopDrop = 0;
function roofHop(roof) {
  // [T49·T52] 같은 건물(그 위 물탱크 포함: tank.bx,bz = 소속 건물 x0,z0)로 다시 내려앉으면 콤보 아님 — 물탱크↔자기 옥상 왕복 누적 방지
  const b = coll.lastRoof, h = hopB;
  if (hopN && b && h && (b.bx ?? b.x0) === (h.bx ?? h.x0) && (b.bz ?? b.z0) === (h.bz ?? h.z0)) return;
  if (hopY > roof) hopDrop += hopY - roof; // [FUN-12] 옥상→옥상 누적 낙차
  hopY = roof; hopB = b;
  if (++hopN < 2) return;
  hopBest ??= loadRoofHopBest();
  const rec = hopN > hopBest;
  if (rec) { hopBest = hopN; try { localStorage.setItem(ROOF_HOP_KEY, String(hopN)); } catch { /* 세션 내 기록만 */ } }
  toast(`🦘 옥상 연속 착지 ×${hopN} ↓${Math.round(hopDrop)}m${rec ? (hopN >= 3 ? ' · 최고 기록!' : '') : ` (최고 ×${hopBest})`}`);
}

// [FUN-07] 옥상 물탱크 정복: 처음 올라선 물탱크마다 1개(위치 키로 구분, 최대 500개 저장)
// [BLDG-C33] 한옥 지붕 밟기: 기와 한옥 지붕(워커 gw)도 같은 규칙으로 따로 모음(seoulworld.giwa.v1) — 처음 밟은 한옥 지붕마다 1채
const TANK_KEY = 'seoulworld.tanks.v1';
const stores = {};
function tankCheck() {
  const b = coll.lastRoof, g = b?.gw, K = g ? 'seoulworld.giwa.v1' : TANK_KEY, s = g ? '🏯 한옥 지붕' : '🛢️ 물탱크';
  if (!b?.tank && !g) return;
  const tanks = stores[K] ||= loadStore(K, true);
  const key = Math.round(b.x0) + ',' + Math.round(b.z0);
  if (tanks.includes(key)) return;
  tanks.push(key);
  if (tanks.length > 500) tanks.shift();
  try { localStorage.setItem(K, JSON.stringify(tanks)); } catch { /* 세션 내 기록만 */ }
  toast(tanks.length % 10 ? `${s} 정복! · ${tanks.length}개째` : `${s} ${tanks.length}개 돌파! 🎉`);
}

// [FUN-06] 야경 명당: 밤 TOD에 근거리(Near 청크) 기본 건물 중 창 수(점등 창 기대값 비례)가 가장 많은 건물 옥상에 처음 오르면 도장
const NIGHT_KEY = 'seoulworld.nightspot.v1';
let nightStamps = null;
function nightSpot() {
  const b = coll.lastRoof;
  if (env.tod !== 'night' || !b?.win) return;
  for (const l of coll.byChunk.values()) for (const e of l) if (e.win > b.win) return;
  const got = (nightStamps ||= loadStore(NIGHT_KEY, true)), key = Math.round(b.x0) + ',' + Math.round(b.z0);
  if (got.includes(key)) return;
  got.push(key);
  try { localStorage.setItem(NIGHT_KEY, JSON.stringify(got)); } catch { /* 세션 내 기록만 */ }
  toast(`🌃 야경 명당! 주변에서 창이 가장 많은 건물 (창 ${b.win}칸) · 도장 ${got.length}개`);
}

function recordRoofLanding(roof, terrain) {
  if (coll.lastRoof?.ledge) return;
  roofHop(roof);
  landedOnRoof(roof, terrain);
  tankCheck();
  nightSpot();
}

// [FUN-03] 구 최고층 기본 건물 옥상 칭호 (public/data/roof-records.json — scripts/build-roof-records.mjs 생성, 첫 착지 때 1회 지연 로드)
const ROOF_TITLE_KEY = 'seoulworld.rooftops.top.v1';
let roofRecords = null;
let roofTitles = null;

function loadRoofHopBest() {
  try { return +localStorage.getItem(ROOF_HOP_KEY) || 0; } catch { return 0; }
}

function getRoofProgress() {
  return {
    roofs: roofStamps ??= loadStore(ROOF_STAMP_KEY),
    titles: roofTitles ??= loadStore(ROOF_TITLE_KEY),
    hopBest: hopBest ??= loadRoofHopBest(),
    tankN: (stores[TANK_KEY] ||= loadStore(TANK_KEY, true)).length, // [BLDG-A5bv] 병합: 통합본은 tanks 변수 대신 stores[키](C33 한옥과 공용)
  };
}

function checkRoofTitle(gu, rel) {
  const x = st.pos.x, z = st.pos.z;
  (roofRecords ||= fetch('data/roof-records.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))).then(rec => {
    const r = rec[gu];
    if (!r || Math.abs(rel - r[0]) > 3 || Math.hypot(x - r[1], z - r[2]) > 40) return;
    const got = roofTitles ??= loadStore(ROOF_TITLE_KEY);
    if (got[gu]) return;
    got[gu] = 1;
    try { localStorage.setItem(ROOF_TITLE_KEY, JSON.stringify(got)); } catch { /* 세션 내 표시만 */ }
    toast(`👑 ${gu} 최고 옥상 정복! (${Math.round(r[0])}m) · 칭호 ${Object.keys(got).length}/25 — 360° 전망`);
    vistaT = VISTA_S;
  });
}

function updateWalk(dt) {
  if (fleet.paraOpen) {
    const y0 = st.pos.y;
    if (fleet.updateParachuteMotion(person, keys, dt, velVec)) {
      // 낙하산 하강 중 기본 건물 옥상이나 고가도로·교량 상판을 통과하면 그 자리에 착지
      const roof = coll.roofAt(st.pos.x, st.pos.z, y0);
      const road = coll.roadAt ? coll.roadAt(st.pos.x, st.pos.z, y0 + 0.6) : -Infinity;
      const top = roof > road ? roof : road;
      if (top > -Infinity && st.pos.y <= top) {
        st.pos.y = top; st.vy = 0; st.onGround = true;
        fleet.stowParachute(true);
        person.position.copy(st.pos);
        if (top === roof) recordRoofLanding(roof, heightAt(st.pos.x, st.pos.z));
      } else if (!fleet.paraOpen) { hopN = 0; hopY = NaN; hopDrop = 0; } // [T49] 낙하산 지면 착지도 콤보 종료
      return;
    }
  }
  const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const sp = run ? 9 : 4.2;
  const moving = fwd || side;
  velVec.set(0, 0, 0);
  if (moving) {
    const a = st.camYaw + Math.PI - Math.atan2(side, fwd);
    const tx = Math.sin(a), tz = Math.cos(a);
    st.pos.x += tx * sp * dt; st.pos.z += tz * sp * dt;
    velVec.set(tx * sp, 0, tz * sp);
    let d = a - st.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); st.yaw += d * Math.min(1, dt * 12);
    st.walkPhase += dt * sp * 1.7;
  } else st.walkPhase *= 0.85;
  coll.push(st.pos, 0.35, st.pos.y + 0.5);
  const terrain = heightAt(st.pos.x, st.pos.z);
  const road = coll.roadAt ? coll.roadAt(st.pos.x, st.pos.z, st.pos.y + 0.85) : -Infinity;
  const deck = Math.max(road, typeof surfaceAt === 'function' ? surfaceAt(st.pos.x, st.pos.z, st.pos.y, 1.2) : terrain);
  // 기본 건물 옥상도 지면으로 취급 (현재 발 높이 기준 0.6m 이내 단차까지 올라섬)
  const roof = st.pos.y > terrain + 1 ? coll.roofAt(st.pos.x, st.pos.z, st.pos.y) : -Infinity;
  const g = roof > deck ? roof : deck;
  const wasAir = !st.onGround;
  coyoteT = st.onGround ? 0.12 : Math.max(0, coyoteT - dt);
  // [FUN-13] 물탱크 위 점프는 도약력 10(최고점 2.5m) · [BLDG-C39] 한옥 기와지붕(gw) 위도 같은 도약 — 북촌 지붕 건너뛰기(놀이 규칙, 실물 근거 아님)
  // [FUN-10] 아파트 발코니 디딤판 띠(벽~0.6m) 안에서 3.6m 안쪽 위층 난간이 있으면 외벽 오르기 도약 12(최고점 3.6m)
  // [FUN-58] 지면 점프 6 → 7(최고 0.9 → 1.225m — 1.5m 골목 담 윗면 착지 가능 최소 6.33 위) · 120ms 코요테 타임
  if (keys.has('Space') && (st.onGround || coyoteT > 0)) { st.vy = g === roof && (coll.lastRoof?.tank || coll.lastRoof?.gw) ? 10 : coll.roofAt(st.pos.x, st.pos.z, st.pos.y + 3.6) > st.pos.y + 0.5 && coll.lastRoof.ledge ? 12 : 7; st.onGround = false; coyoteT = 0; } // [BLDG-A5bv] 병합: 물탱크·gw 10 · FUN-10 디딤판 12 · 그 밖 FUN-58 7
  const prevY = st.pos.y;
  st.vy -= 20 * dt; st.pos.y += st.vy * dt;
  if (st.vy > 0 && coll.roadCeilAt) {
    const ceil = coll.roadCeilAt(st.pos.x, st.pos.z, prevY, st.pos.y + 1.7);
    if (st.pos.y + 1.7 > ceil) { st.pos.y = Math.max(g, ceil - 1.7); st.vy = 0; }
  }
  if (st.pos.y <= g) {
    st.pos.y = g; st.vy = 0; st.onGround = true; coyoteT = 0.12;
    if (wasAir && g === roof && roof - terrain > 2) recordRoofLanding(roof, terrain); // [FUN-58] 지면 2m 미만 착지(골목 담 1.5m)는 옥상 콤보·도장·물탱크·야경 판정 제외(담 조각 사이 점프 콤보 부풀리기 방지) — 콤보를 끊지도 않음 · [BLDG-A5bv] 병합: main recordRoofLanding으로
    if (g !== roof) { hopN = 0; hopY = NaN; hopDrop = 0; }
  } else if (st.onGround && st.vy <= 0 && st.pos.y > g + 0.3) st.onGround = false;
  clampWorld(st.pos);
  person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
  const u = person.userData, s = Math.sin(st.walkPhase) * (moving ? (run ? 0.9 : 0.6) : 0);
  setThrust(person, st.onGround ? 0 : 0.25, performance.now() / 1000);
  u.la.rotation.x = s; u.ra.rotation.x = -s; u.ll.rotation.x = -s * 0.9; u.rl.rotation.x = s * 0.9; u.la.rotation.z = u.ra.rotation.z = 0;
}

function updateFly(dt) {
  const fwd = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  const side = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const upd = (keys.has('Space') ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') ? 1 : 0);
  const sp = keys.has('ShiftLeft') ? 140 : 40;
  const cp = Math.cos(st.camPitch);
  _flyDir.set(-Math.sin(st.camYaw) * cp, -Math.sin(st.camPitch), -Math.cos(st.camYaw) * cp);
  _flyRight.set(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw));
  _flyWant.set(0, upd, 0).addScaledVector(_flyDir, fwd).addScaledVector(_flyRight, side);
  if (_flyWant.lengthSq() > 0) _flyWant.normalize().multiplyScalar(sp);
  st.flyVel.lerp(_flyWant, Math.min(1, dt * 3));
  const prevY = st.pos.y;
  st.pos.addScaledVector(st.flyVel, dt);
  velVec.copy(st.flyVel);
  const g = surfaceAt(st.pos.x, st.pos.z, prevY, 1.2);
  if (st.pos.y < g + 1) { st.pos.y = g + 1; if (st.flyVel.y < 0) st.flyVel.y = 0; }
  const ceil = coll.roadCeilAt(st.pos.x, st.pos.z, prevY - 1, st.pos.y + 0.8);
  if (st.pos.y + 0.8 > ceil) { st.pos.y = Math.max(g + 1, ceil - 0.8); if (st.flyVel.y > 0) st.flyVel.y = 0; }
  if (st.pos.y < 200) coll.push(st.pos, 0.6, st.pos.y);
  st.pos.y = Math.min(st.pos.y, 2500);
  clampWorld(st.pos);
  const hv = Math.hypot(st.flyVel.x, st.flyVel.z);
  if (hv > 1) st.yaw = Math.atan2(st.flyVel.x, st.flyVel.z);
  person.position.copy(st.pos);
  person.rotation.set(0, st.yaw, 0);
  person.rotateX(Math.min(1.3, hv / 30));
  const u = person.userData;
  const k = Math.min(1, st.flyVel.length() / 60);
  if (person.userData.suit) { u.la.rotation.set(0.25 + k * 0.2, 0, -0.18); u.ra.rotation.set(0.25 + k * 0.2, 0, 0.18); u.ll.rotation.x = 0.05; u.rl.rotation.x = 0.15; }
  else { u.la.rotation.set(0, 0, -1.3); u.ra.rotation.set(0, 0, 1.3); u.ll.rotation.x = u.rl.rotation.x = 0.1; }
  setThrust(person, 0.3 + k * 0.7, performance.now() / 1000);
  $('spd').textContent = Math.round(st.flyVel.length() * 3.6);
}

// 거리뷰 · S-Map 대조용 사진 카메라 (real-world-reconstruction 호환)
let photo = null;
async function shot(lat, lon, heading = 0, eye = 2.2, pitch = 0, fov = 75, snap = 20) {
  let x = (lon - manifest.origin.lon) * manifest.origin.kx;
  let z = -(lat - manifest.origin.lat) * manifest.origin.kz;
  if (st.mode === 'drive') setMode('walk');
  fleet.stowParachute(true);
  x = Math.min(WORLD_BOUNDS.x1 - 5, Math.max(WORLD_BOUNDS.x0 + 5, x));
  z = Math.min(WORLD_BOUNDS.z1 - 5, Math.max(WORLD_BOUNDS.z0 + 5, z));
  if (Math.hypot(x - st.pos.x, z - st.pos.z) > 1800) {
    streamer.preempt(x, z);
  }
  st.pos.set(x, heightAt(x, z), z);
  st.vy = 0;
  st.flyVel.set(0, 0, 0);
  velVec.set(0, 0, 0);
  person.position.copy(st.pos);
  await streamer.ensureInitial(x, z);
  if (snap) {
    const r = streamer.nearestRoad(x, z, snap);
    if (r) { x = r.x; z = r.z; }
  }
  await teleport(x, z);
  photo = { x, z, h: heading * Math.PI / 180, eye, p: pitch * Math.PI / 180 };
  if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
  person.visible = false;
  updateCamera(1 / 60);
  await landmarksReal?.ensureNear?.(st.pos);
  landmarks.update(st.pos, camera, clock.elapsedTime);
  zeroHitch.updateLabels(labels, camera, true);
  if (typeof updateHud === 'function') updateHud(1);
  map.drawMini(st, camera, true);
  // [T34] 카메라 지점이 건물 풋프린트 안이거나 벽 0.3m 이내면 그 건물 벽이 후면 컬링돼 지붕·옥상 소품만 '부유'처럼 찍힌다 → 감사 경고 플래그
  // [T37] 감사 시점 좌표는 역 단위 근사치라 건물 안에 떨어질 수 있다 → 화각 앞이 트인 가장 가까운 바깥 지점(2~60m 나선 탐색)으로 옮기고 movedOut(m)로 보고
  let movedOut = 0;
  // [T49] snap=0(정확한 대조 좌표)이면 건물 안일 때만 이동
  if (shotBlocked(x, z, eye) || (snap && !shotViewClear(x, z, eye, photo.h, photo.p, fov))) {
    const free = nearestFreeSpot(x, z, eye, photo.h, photo.p, fov);
    if (free) {
      movedOut = Math.round(Math.hypot(free.x - x, free.z - z));
      x = free.x; z = free.z;
      await teleport(x, z);
      photo.x = x; photo.z = z;
      updateCamera(1 / 60);
      landmarks.update(st.pos, camera, clock.elapsedTime);
      zeroHitch.updateLabels(labels, camera, true);
    }
  }
  // [BLDG-A5ca] 대조 촬영은 스트리밍이 끝난 화면이어야 한다: ensureInitial은 시작 링만 기다려 중거리 청크·간판이 촬영 뒤 프레임에 커밋되면
  //   사진·draw call·GPU 메모리 스냅샷이 실행마다 달라짐(perf 아바타 geometry 146→148·texture 54→55 간헐 실패의 원인)
  //   → 워커·커밋 큐·간판 다운로드·래스터화 큐·지연 해제가 모두 빈 상태를 연속 2회 볼 때까지(사이에 강제 갱신 — 지연 간판 복구 요청은 update에서만 나감),
  //   실제 경과 8초 상한. 상한에 걸리면 settled: false
  //   [BLDG-A58] + 거리 소품 층(간판·입간판 등) 계산 끝까지 — 프레임당 3ms 분할이라 큐가 비어도 상가 간판이 촬영 뒤에 나타나 survey2 '간판 깜빡임'(영등포구-res3·중랑구-res1)
  //   [BLDG-A56] + bake 1km 타일(운동장 판·시계탑·소화전·봉투·따릉이) 받기와 그 뒤 rebuild까지
  let settled = 0;
  for (const t0 = performance.now(); settled < 2 && performance.now() - t0 < 8000;) {
    streamer.update(st.pos, null, true, camera);
    streamer.flushCommits(0);
    for (let i = 30; i--; await 0) for (const p of streetProps) p.update(.05, st.pos); // [BLDG-A58] 대기 반복마다 소품 층 계산 3ms × 30조각(공용 예산 F.end는 마이크로태스크마다 풀림) — 헤드리스 swiftshader처럼 fps가 낮아도 촬영 전에 끝나게
    // [BLDG-A5cs] rooftop도 대기 루프가 직접 돌림(rAF가 멈춘 숨긴 탭에서 타일 도착 뒤 rebuild가 안 돌아 busy가 안 풀리고 8초 상한까지 가던 것 — A5cq nit 4)
    rooftopsReal?.update(.05, st.pos, env.tod);
    const s = streamer.stats(), z = s.zeroHitch;
    settled = s.inFlight + s.queued + s.commitQueueLen + z.signQueue + z.pendingDisposals + z.signFetching + (rooftopsReal?.busy || 0) + streetProps.some(p => p.busy) ? 0 : settled + 1; // 전부 개수 → 합 0 = 모두 빔
    if (settled < 2) await new Promise(r => setTimeout(r, 50));
  }
  const ground = heightAt(x, z);
  return { x: Math.round(x), z: Math.round(z), ground: +ground.toFixed(1), insideBuilding: shotBlocked(x, z, eye), movedOut, settled: settled > 1 };
}
function shotBlocked(x, z, eye) {
  const eyeY = heightAt(x, z) + eye;
  _shotProbe.set(x, eyeY, z);
  const wallHit = coll.push(_shotProbe, 0.3, eyeY); // 랜드마크 풋프린트(온실 내부 등 의도된 실내 시점)는 제외
  return coll.roofAt(x, z, Infinity) > eyeY || !!(wallHit && !wallHit.b?._landmark);
}
function shotViewClear(x, z, eye, h, p = 0, fov = 65, D = 15) { // 실제 수평 화각 부채꼴 앞 D m 안에 눈높이보다 높은 건물이 없어야 '보이는' 시점
  // [T52] 각 방향 시선(실제 pitch)의 높이보다 높은 지붕이 있으면 막힘, 시선이 지면 아래로 가면 그 방향 종료
  const eyeY = heightAt(x, z) + eye, hf = Math.atan(Math.tan(fov * Math.PI / 360) * camera.aspect), tp = Math.tan(p);
  for (let k = -2; k <= 2; k++) {
    const a = h + k * hf * 0.5, fx = Math.sin(a), fz = -Math.cos(a);
    for (let d = 3; d <= D; d += 3) {
      const px = x + fx * d, pz = z + fz * d, ry = eyeY + d * tp;
      if (ry < heightAt(px, pz)) break;
      if (coll.roofAt(px, pz, Infinity) > ry) return false;
    }
  }
  return true;
}
function nearestFreeSpot(x, z, eye, h, p, fov) {
  for (let r = 2; r <= 60; r += 2) {
    const n = Math.max(8, Math.round(r * 1.6));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!shotBlocked(px, pz, eye) && shotViewClear(px, pz, eye, h, p, fov)) return { x: px, z: pz };
    }
  }
  return null;
}
const _shotProbe = new THREE.Vector3();
function endShot() {
  photo = null;
  if (Math.abs(camera.fov - 65) > 1e-3) { camera.fov = 65; camera.updateProjectionMatrix(); }
  person.visible = st.mode !== 'drive';
  zeroHitch.updateLabels(labels, camera, false, 8);
}

function updateSunShadow(tx, ty, tz) {
  const sx = snapTexel(tx), sy = snapTexel(ty), sz = snapTexel(tz);
  sun.target.position.set(sx, sy, sz);
  sun.position.set(sx + sunDir.x * 400, sy + sunDir.y * 400, sz + sunDir.z * 400);
}

function updateCameraFog(heightAboveGround) {
  const alt = Math.max(0, heightAboveGround);
  scene.fog.near = (env?.fogNear ?? 260) + alt * 2.5;
  scene.fog.far = (env?.fogFar ?? 5800) + alt * 6;
  const targetFar = Math.max(24000, alt * 10);
  if (Math.abs(camera.far - targetFar) > 25) {
    camera.far = targetFar;
    camera.updateProjectionMatrix();
  }
}

const VISTA_S = 6;
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
let vistaT = 0, camSmoothY = NaN;
function updateCamera(dt) {
  if (photo) {
    const y = heightAt(photo.x, photo.z) + photo.eye;
    camera.position.set(photo.x, y, photo.z);
    const fx = Math.sin(photo.h) * Math.cos(photo.p);
    const fy = Math.sin(photo.p);
    const fz = -Math.cos(photo.h) * Math.cos(photo.p);
    _camFwd.set(fx, 0, fz);
    camera.lookAt(photo.x + fx, y + fy, photo.z + fz);
    sky.position.set(photo.x, 0, photo.z);
    updateSunShadow(photo.x, y, photo.z);
    updateCameraFog(photo.eye);
    return;
  }
  const drivingCar = st.mode === 'drive' && !fleet.isAircraft;
  if (st.mode === 'drive' && performance.now() - st.lastMouse > 1200) {
    const leadYaw = st.car.yaw - (drivingCar ? (st.car.drift || 0) * 0.42 : 0);
    let d = leadYaw - st.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    st.camYaw += d * Math.min(1, dt * (drivingCar ? 3.2 : 2.5));
    const tgtPitch = 0.22 + (drivingCar ? THREE.MathUtils.clamp(-(st.car.pitch || 0) * 0.45, -0.08, 0.10) : 0);
    st.camPitch += (tgtPitch - st.camPitch) * Math.min(1, dt * 2.2);
  }
  const sprinting = st.mode === 'walk' && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && velVec.lengthSq() > 16;
  const tgtFov = drivingCar
    ? 65 + THREE.MathUtils.clamp((Math.abs(st.car.speed) * 3.6 - 55) / 125, 0, 1) * 14 + (st.car.boosting ? 5 : 0)
    : sprinting ? 69.5 : 65;
  if (Math.abs(camera.fov - tgtFov) > 0.02) {
    camera.fov += (tgtFov - camera.fov) * Math.min(1, dt * (drivingCar ? 4.5 : 7));
    camera.updateProjectionMatrix();
  } else if (camera.fov !== tgtFov) {
    camera.fov = tgtFov; camera.updateProjectionMatrix();
  }
  // [FUN-04] 구 최고 옥상 칭호 직후 6초 360° 전망 회전 (이동 키 입력 시 즉시 종료)
  if (vistaT > 0) {
    vistaT = MOVE_KEYS.some(k => keys.has(k)) ? 0 : vistaT - dt;
    st.camYaw += dt * Math.PI * 2 / VISTA_S;
  }
  const target = tmp.copy(st.pos);
  const rawY = st.pos.y + (st.mode === 'drive' ? 1.8 : 1.6);
  camSmoothY = drivingCar && Number.isFinite(camSmoothY) && Math.abs(rawY - camSmoothY) < 12
    ? camSmoothY + (rawY - camSmoothY) * Math.min(1, dt * 11) : rawY;
  target.y = camSmoothY;
  const d = st.camDist;
  const cp = Math.cos(st.camPitch);
  const camX = target.x + Math.sin(st.camYaw) * cp * d;
  const camY = target.y + Math.sin(st.camPitch) * d;
  const camZ = target.z + Math.cos(st.camYaw) * cp * d;
  camera.position.set(camX, camY, camZ);
  const g = surfaceAt(camera.position.x, camera.position.z, st.pos.y, 1.5) + 0.8;
  if (camera.position.y < g) camera.position.y = g;
  camera.lookAt(target);
  _camFwd.set(target.x - camera.position.x, 0, target.z - camera.position.z);
  sky.position.set(camera.position.x, 0, camera.position.z);
  updateSunShadow(st.pos.x, st.pos.y, st.pos.z);

  updateCameraFog(camera.position.y - heightAt(camera.position.x, camera.position.z));
}

// HUD (서울 25개 자치구 동적 판별)
let hudT = 0;
const dongGu = new Map((SEOUL_DONGS || []).map(d => [d.name, d.gu]));
const dong = [
  ...(SEOUL_DONGS || []).map(d => ({
    name: d.name,
    gu: d.gu,
    x: (d.lon - manifest.origin.lon) * manifest.origin.kx,
    z: -(d.lat - manifest.origin.lat) * manifest.origin.kz,
  })),
  ...(manifest.places || [])
    .filter(p => p.kind === 'place' && /동$/.test(p.name) && !dongGu.has(p.name))
    .map(p => ({ ...p, gu: dongGu.get(p.name) || '' })),
];
const stations = (manifest.places || []).filter(p => p.kind === 'station');
const stationSeen = new Set(stations.map(s => s.name));
function mergeSubwayStations(list) {
  for (const s of list || []) {
    if (stationSeen.has(s.name)) continue;
    stationSeen.add(s.name);
    stations.push({ name: s.name, kind: 'station', x: s.x, z: s.z });
  }
}
const namedB = manifest.namedBuildings || [];

function detectDistrictName(x, z) {
  const lat = manifest.origin.lat - z / manifest.origin.kz;
  const lon = manifest.origin.lon + x / manifest.origin.kx;
  return detectSeoulDistrict(lat, lon)?.name || null;
}

const shelV = new THREE.Vector3();
function updateHud(dt) {
  if ((hudT += dt) < 0.25) return; hudT = 0;
  const { x, z } = st.pos;
  const guName = detectDistrictName(x, z);
  let best = null, bd = Infinity, bestGu = null, bdGu = Infinity;
  for (const p of dong) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) { bd = d; best = p; }
    if (guName && p.gu === guName && d < bdGu) { bdGu = d; bestGu = p; }
  }
  const chosen = (bestGu && bdGu < 3500) ? bestGu : (best && bd < 3000 ? best : null);
  $('where').textContent = (guName ? '서울 ' + guName + ' ' : '서울 ') + (chosen ? chosen.name : '');
  let ns = null, nd = Infinity;
  for (const p of stations) { const d = Math.hypot(p.x - x, p.z - z); if (d < nd) { nd = d; ns = p; } }
  let nearName = '';
  for (const b of namedB) {
    if (Math.abs(b[0] - x) < 28 && Math.abs(b[1] - z) < 28) { nearName = b[3]; break; }
  }
  // [FUN-11] 필로티 건물 1.2m 안 지면에 서 있으면 비·햇빛 피함 표시 (필로티는 입면 표현이라 내부 대신 면 앞 기준)
  let shel = '';
  if (st.mode === 'walk' && st.onGround && st.pos.y < heightAt(x, z) + 0.5 && coll.push(shelV.copy(st.pos), 1.2, st.pos.y + 0.5)?.b?.pil) {
    const wm = weather.mode;
    shel = wm === 'rain' ? '☂️ 비 피함 · ' : wm === 'snow' ? '☃️ 눈 피함 · ' : env.tod === 'night' ? '' : '⛱️ 햇빛 피함 · ';
  }
  $('near').textContent = shel + (nearName ? '🏢 ' + nearName + ' · ' : '') + (ns ? `🚇 ${ns.name}역 ${nd < 1000 ? Math.round(nd) + 'm' : (nd / 1000).toFixed(1) + 'km'}` : '');
  $('alt').textContent = `해발 ${Math.round(st.pos.y)}m`;
  zeroHitch.updateLabels(labels, camera, !!photo, vistaT > 0 ? 10 : 8);
}

// ── 처음 놓기 & 셰이더 사전 워밍업 ──────────────────────────
{
  const c = st.car, r = streamer.nearestRoad(spawn.x, spawn.z, 80);
  if (r) { c.pos.set(r.x + r.dx * 12, 0, r.z + r.dz * 12); c.yaw = Math.atan2(-r.dx, -r.dz); }
  coll.push(c.pos, 1.7); c.pos.y = heightAt(c.pos.x, c.pos.z);
  fleet.root.position.copy(c.pos); fleet.root.rotation.y = c.yaw;
  coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z);
  person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
  updateCamera(1 / 60);
  zeroHitch.updateLabels(labels, camera, false, 8);
}

// 셰이더 사전 컴파일 + 공용 PBR/아틀라스 텍스처 예열 (첫 프레임·카메라 회전 히치 제거 + Cutaway 변형 예열)
await step('WebGL 셰이더·PBR 텍스처 사전 워밍업 중…', 0.96);
await streamer.ensurePbrTextures(); // [BLDG-A37] 늘 정의된 스트리머 메서드(createChunkStreamer 반환) — ?.·|| [] 제거(동작 동일)
const campusAssets = zones.sharedAssets?.();
zeroHitch.prewarmShaders([
  streamer.mats.wall, streamer.mats.glass, streamer.mats.shop,
  streamer.mats.road,
  streamer.mats.tree0, streamer.mats.tree1, streamer.mats.trunk,
  streamer.hlod?.mat, campusAssets?.bldgMat,
], [
  ...labelAtlasTextures,
  ...streamer.getPbrTextures(),
  streamer.mats.wall.map, streamer.mats.wall.emissiveMap,
  streamer.mats.glass.map, streamer.mats.glass.emissiveMap,
  streamer.mats.shop.map, streamer.mats.shop.emissiveMap,
  campusAssets?.bldgMat?.map, campusAssets?.bldgMat?.emissiveMap,
], [
  streamer.mats.wall, streamer.mats.glass, streamer.mats.shop,
  streamer.hlod?.mat, campusAssets?.bldgMat,
]);
streamer.update(st.pos, null, true, camera);
zones.update(st.pos);
updateHud(1);

setP(1);
const bootMs = Math.round(performance.now() - bootT0);
const initKB = Math.round((manifest.stats?.initialBootBytes || manifest.stats?.initial3x3Bytes || 0) / 1024);
$('lmsg').textContent = `건물 ${manifest.stats.buildings.toLocaleString()}채 · ${manifest.stats.chunkCount}청크 준비 완료 (초기 ${initKB}KB, ${bootMs}ms)`;
$('start').style.display = 'block';

// ── 시작 · 루프 ────────────────────────────────────────
$('start').onclick = () => {
  $('loading').style.display = 'none';
  canvas.requestPointerLock?.()?.catch?.(() => {});
  try {
    if (localStorage.getItem('seoulworld.skin.v1') === 'avatar') setSkinMode('avatar', true);
    else if (localStorage.getItem('seoulworld.avatar.v1')) avatar.ensureReady();
  } catch {}
  void ensureSubway();
  void ensureTraffic();
  void ensureRooftops();
  void ensureFleet();
  void ensureLandmarks();
  toast('📍 서울 25구 전역 개통 — U 지하철 · J 퀘스트·도감 · V 차고·항공 · N 날씨·바람길 · M 큰지도');
};
const clock = new THREE.Clock();
let fpsT = 0, frames = 0;
univOnline = createUnivOnline({ scene, st, onToast: toast });

function loop() {
  requestAnimationFrame(loop);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  const frameDt = Math.min(rawDt, 1.0);
  mobile.update(dt, frameDt);
  if (st.mode === 'walk' && !traffic.riding) updateWalk(dt);
  else if (st.mode === 'fly') updateFly(dt);
  fleet.update(dt, keys, velVec);
  racingReal?.update(dt, env.tod);
  traffic.update(dt, st.pos, st.car.pos);
  avatar.update(dt, st, fleet, velVec);
  if (st.mode === 'drive') $('spd').textContent = Math.abs(Math.round(st.car.speed * 3.6));
  updateCamera(dt);
  streamer.update(st.pos, velVec, false, camera);
  zones.update(st.pos);
  landmarks.update(st.pos, camera, clock.elapsedTime);
  hanRiver?.update(clock.elapsedTime, su.sunPosition.value, env.tod, touchParams.get('lowspec') === '1' || mobileProxy.lowSpecActive);
  streetlightsReal?.update(dt, st.pos, env.tod);
  for (const p of streetProps) p.update(dt, st.pos); // [B7·BLDG-A5o] 거리 소품 8종(순서 유지)
  busStopsReal?.update(dt, st.pos, env.tod);
  rooftopsReal?.update(dt, st.pos, env.tod);
  subway.update(dt, st.pos, env.tod);
  weather.update(dt, st.pos, env.tod);
  univOnline.update(dt);
  quests?.update(dt);
  npcReal?.update(dt, st.pos, env.tod, weather.mode);
  updateHud(dt);
  map.drawMini(st, camera);
  renderer.render(scene, camera);
  env.recordFrame(frameDt);
  frames++; if ((fpsT += frameDt) > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; }
}
loop();

const tick = (n = 1, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) {
    mobile.update(dt, dt);
    if (st.mode === 'walk' && !traffic.riding) updateWalk(dt);
    else if (st.mode === 'fly') updateFly(dt);
    fleet.update(dt, keys, velVec);
    racingReal?.update(dt, env.tod);
    traffic.update(dt, st.pos, st.car.pos);
    avatar.update(dt, st, fleet, velVec);
    updateCamera(dt);
    streamer.update(st.pos, velVec, false, camera);
    zones.update(st.pos);
    landmarks.update(st.pos, camera, clock.elapsedTime);
    streetlightsReal?.update(dt, st.pos, env.tod);
    for (const p of streetProps) p.update(dt, st.pos); // [B7·BLDG-A5o] 거리 소품 8종(순서 유지)
    busStopsReal?.update(dt, st.pos, env.tod);
    rooftopsReal?.update(dt, st.pos, env.tod);
    subway.update(dt, st.pos, env.tod);
    weather.update(dt, st.pos, env.tod);
    quests?.update(dt);
    npcReal?.update(dt, st.pos, env.tod, weather.mode);
  }
  zeroHitch.updateLabels(labels, camera, !!photo, 8);
};

window.__game = {
  get snu() { return zones.get('snu'); },
  get perf() { return env.perf; },
  get fleet() { return fleetReal || fleetProxy; },
  get traffic() { return trafficReal || trafficProxy; },
  get avatar() { return avatarReal || avatarProxy; },
  get quests() { return questsReal || questsProxy; },
  get subway() { return subwayReal || subwayProxy; },
  get weather() { return weatherReal || weatherProxy; },
  get mobile() { return mobileReal || mobileProxy; },
  get landmarks() { return landmarksReal || landmarksProxy; },
  get streetlights() { return streetlightsReal; },
  get busStops() { return busStopsReal; },
  get rooftops() { return rooftopsReal; },
  get racing() { return racingReal; },
  get npc() { return npcReal; },
  get search() { return searchReal; },
  zones, streamer, env, hanRiver, map,
  ensureFleet, ensureAvatar, ensureTraffic, ensureRooftops, ensureSubway, ensureWeather, ensureQuests, ensureMobile, ensureLandmarks, ensureRacing, ensureNpc, openNpc, disposeNpc, ensureSearch, openSearch, searchTeleport, ensureAll,
  startRace: (id, opts) => ensureRacing().then(r => r.startRace(id, opts)),
  stopRace: silent => racingReal?.stopRace(silent) || false,
  setSkinMode, zeroHitch, online: univOnline, manifest, st,
  teleport, shot, endShot, setMode, heightAt, surfaceAt, coverAt, bounds,
  renderer, scene, camera, keys, tick,
};
