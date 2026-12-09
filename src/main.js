// 서울 오픈월드 RPG — 500m 바이너리 청크 · 2-Tier 타일형 DEM · Web Worker · 3-Tier LOD · S-Map 환경 · T22 플릿
import * as THREE from './three-ns.js';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  assetUrl, initTerrainOverview, heightAt, sampleTerrainPair, coverAt, buildTerrainOverview,
  createChunkStreamer, bounds, setStreamerShaders, KOREA_WORLD_BOUNDS,
} from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_DONGS_URL, setSeoulDongs, WORLD_STATIC_URL, setSeoulHeroLandmarks, setSeoulDistricts, setLandmarkDemY, SEOUL_DISTRICT_BOUNDARIES_URL, setSeoulDistrictBoundaries, detectSeoulDistrict, detectSeoulDistrictStrict } from './districts.js';
import { createEnvironment, setTodPresets, setSkyFrag } from './environment.js';
import { makeMap } from './map.js';
import { makeSuit, setThrust, capsuleGeo } from './suit.js';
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
const CAMERA_NEAR = 0.3;
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, CAMERA_NEAR, 24000);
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

const getJ = (u, m = 'json') => fetch(u).then(r => { if (!r.ok) throw Error(u + ' HTTP ' + r.status); return r[m](); });
let spawn;
try {
  await step('서울 월드 매니페스트 불러오는 중…', 0.12);
  [manifest] = await Promise.all([
    getJ(assetUrl('chunks/manifest.json')),
    getJ(SEOUL_DONGS_URL).then(setSeoulDongs),
    getJ(WORLD_STATIC_URL).then(j => {
      worldStatic = j;
      setSeoulDistricts(j.districts);
      setLandmarkDemY(j.landmarkDemY);
      setSeoulHeroLandmarks(j.heroLandmarks);
      setTodPresets(j.todPresets);
      setHanBridgeNames(j.hanBridgeNames);
    }),
    getJ(HAN_RIVER_URL).then(setHanRiverData),
    getJ(SEOUL_DISTRICT_BOUNDARIES_URL).then(setSeoulDistrictBoundaries).catch(e => console.warn('Seoul district boundary fallback:', e)),
  ]);

  await step('전역 지형 개요 · 원거리 스카이라인(HLOD) 수신 중…', 0.35);
  const [overviewBuf, hlodBuf] = await Promise.all([
    getJ(assetUrl(manifest.terrain.overview), 'arrayBuffer'),
    manifest.hlod?.file ? fetch(assetUrl(manifest.hlod.file)).then(r => r.arrayBuffer()) : Promise.resolve(null),
    getJ(assetUrl('data/streamer-shaders.json')).then(s => { setStreamerShaders(s); setHanWaterShader(s.hanWater); setSkyFrag(s.skyFrag); }),
  ]);

  initTerrainOverview(manifest.grid, overviewBuf);
  await step('지형 스커트 · 한강 교량 27개 생성 중…', 0.50);
  const terrainOverview = buildTerrainOverview(scene);
  hanRiver = buildHanRiverSystem(scene, manifest.origin);

  await step('Web Worker 스트리머 초기화 중…', 0.60);
  streamer = createChunkStreamer(scene, manifest, overviewBuf, hlodBuf, zeroHitch);
  coll = streamer.collider;
  for (const z of manifest.zones || []) {
    const out = [];
    for (const a of z.b || []) {
      const h = a[0], name = a[1], n = (a.length - 2) / 2, pts = new Float32Array(n * 2);
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0;
      for (let i = 0; i < n; i++) {
        const x = a[2 + i * 2], z2 = a[3 + i * 2];
        pts[i * 2] = x; pts[i * 2 + 1] = z2;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (z2 < z0) z0 = z2; if (z2 > z1) z1 = z2;
        cx += x; cz += z2;
      }
      out.push({ pts, x0, z0, x1, z1, top: heightAt(cx / n, cz / n) + h + 1, name });
    }
    coll.addExtra(out);
  }

  spawn = manifest.places.find(p => p.name === '서울대입구') || { x: 0, z: 0 };
  await step('주변 1000m DEM · 3×3 청크 오프스레드 빌드 중…', 0.72);
  await streamer.ensureInitial(spawn.x + 18, spawn.z + 6, f => setP(0.72 + f * 0.16));

  await step('지도 · 4대 캠퍼스 · 환경 컨트롤러 연결 중…', 0.90);
  map = makeMap(manifest, streamer);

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

// 서울 25구 코어 바운딩 박스(B) + 대한민국 전역 스트리밍 월드 경계(KOREA_WORLD_BOUNDS)
const B = bounds();
const inSeoulCore = (x, z) => x >= B.x0 + 1500 && x <= B.x1 - 1500 && z >= B.z0 + 1500 && z <= B.z1 - 1500;
const WORLD_BOUNDS = KOREA_WORLD_BOUNDS;

function clampWorld(p) {
  p.x = Math.min(WORLD_BOUNDS.x1 - 50, Math.max(WORLD_BOUNDS.x0 + 50, p.x));
  p.z = Math.min(WORLD_BOUNDS.z1 - 50, Math.max(WORLD_BOUNDS.z0 + 50, p.z));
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
  const torso = new THREE.Mesh(capsuleGeo(0.26, 0.5, 4, 10), shirt); torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.68;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b1612 })); hair.position.y = 1.7;
  const limb = (mat, len, rad) => { const p = new THREE.Group(); const m = new THREE.Mesh(capsuleGeo(rad, len, 3, 8), mat); m.position.y = -len / 2 - rad; m.castShadow = true; p.add(m); return p; };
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

let fleetReal = null, avatarReal = null, trafficReal = null, weatherReal = null, subwayReal = null, questsReal = null, mobileReal = null, landmarksReal = null, zonesReal = null;
let streetlightsReal = null, streetProps = [], busStopsReal = null, rooftopsReal = null, mountainDecksReal = null, racingReal = null, npcReal = null, searchReal = null, univOnline = null;
const touchParams = new URLSearchParams(location.search);
const isLow = () => touchParams.get('lowspec') === '1' || !!mobileReal?.lowSpecActive;
const noop = () => {}, noF = () => false, noN = () => null;
const mkProxy = (get, ensure, def = {}, af = '') => {
  const aset = new Set(af ? af.split(',') : []);
  return new Proxy(def, {
    get: (t, k) => {
      const r = get();
      if (r) { const v = r[k]; return typeof v === 'function' ? v.bind(r) : v; }
      if (k in t) return t[k];
      if (k === 'ensureReady') return ensure;
      if (aset.has(k)) return (...a) => ensure().then(m => m[k](...a));
    },
  });
};
const once = fn => { let p; return () => (p ||= fn()); };

const getLazy = once(() => import('./lazy-entry.js'));
const ensureFleet = once(() => getLazy().then(async ({ createFleetManager, setFleetSpecs, loadFleetPack }) => {
  setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetPack(assetUrl('models/fleet-pack.fmb'));
  fleetReal = createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld, onToast: toast, onModeChange: a => { if (a === 'summon') toggleCar(true); } });
  fleetReal.root.position.copy(st.car.pos); fleetReal.root.rotation.y = st.car.yaw;
  return fleetReal;
}));
const ensureAvatar = once(() => getLazy().then(async ({ createAvatarManager, setAvatarUi, loadAvatarMeta }) => {
  await loadAvatarMeta();
  setAvatarUi(worldStatic.avatarUi);
  return (avatarReal = createAvatarManager({ st, camera, coll, skins, getPerson: () => person, setSkinMode, setMode: m => setMode(m), assetUrl, onToast: toast }));
}));
const ensureTraffic = once(() => import('./traffic/index.js').then(async ({ createTrafficManager, createStreetlights, createBusStops, setFleetSpecs, loadTrafficPack }) => {
  setFleetSpecs(worldStatic.fleetSpecs);
  await loadTrafficPack(assetUrl('models/traffic-pack.fmb'));
  trafficReal = createTrafficManager({ scene, manifest, heightAt, sampleTerrainPair, coll, st, onToast: toast, busLines: worldStatic.busLines, onRideChange: r => { person.visible = !r && st.mode !== 'drive'; } });
  streetlightsReal = createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec: isLow });
  getLazy().then(({ createAllStreetProps }) => { streetProps = createAllStreetProps({ scene, manifest, heightAt, streamer, coll, isLowSpec: isLow }, window.__game); });
  busStopsReal = createBusStops({ scene, manifest, graph: trafficReal.graph, heightAt, coverAt, streamer, coll, streetlights: streetlightsReal, isLowSpec: isLow });
  return trafficReal;
}));
const ensureWeather = once(() => getLazy().then(({ createWeatherSystem }) => (
  weatherReal = createWeatherSystem({ scene, origin: manifest.origin, streamer, onToast: toast, autoFetch: true })
)));
const ensureSubway = once(() => Promise.all([getLazy().then(async m => (await m.loadSubwayMeta(), m)), getJ('data/subway-stations.json')]).then(([{ createSubwaySystem }, stationsRaw]) => {
  subwayReal = createSubwaySystem({ scene, origin: manifest.origin, heightAt, sampleTerrainPair, mapRoads: manifest.mapRoads, streamer, onTeleport: (x, z) => teleport(x, z), onToast: toast, stationsRaw });
  mergeSubwayStations(subwayReal.stations);
  return subwayReal;
}));
const ensureQuests = once(() => getLazy().then(async ({ createQuestManager, setPhotoSpots, loadQuestMeta }) => {
  await loadQuestMeta();
  setPhotoSpots(worldStatic.photoSpots, worldStatic.questStatic);
  return (questsReal = createQuestManager({ scene, manifest, st, fleet: fleetProxy, traffic: trafficProxy, zones, online: univOnline, env, heightAt, assetUrl, teleport, onToast: toast, getRoofProgress, renderNow: () => renderer.render(scene, camera), renderer }));
}));
const ensureMobile = once(() => getLazy().then(({ createMobileTouch }) => (
  mobileReal = createMobileTouch({
    renderer, sun, env, st, keys, vehicles: fleetProxy, subway: subwayProxy, map,
    quests: { togglePanel: () => questsProxy.toggle(), toggle: () => questsProxy.toggle() },
    avatar: { toggleModal: () => avatarProxy.toggleWardrobe(true), openModal: () => avatarProxy.toggleWardrobe(true), setShadowCast: v => avatarProxy.setShadowCast(v) },
    onToggleCar: () => toggleCar(), onActionG: triggerActionG, onToast: toast,
  })
)));
const ensureLandmarks = once(() => Promise.all([import('./landmarks/index.js'), streamer.ensurePbrTextures()]).then(([{ createLandmarkManager }]) => {
  landmarksReal = createLandmarkManager({ scene, origin: manifest.origin, heightAt, hasTerrainAt: streamer.hasTerrainAt, coll, zeroHitch, pbrSource: streamer, onToast: toast });
  env?.syncLandmarks?.();
  return landmarksReal.ensureNear(st.pos);
}).then(() => (landmarksReal.update(st.pos, camera, typeof clock !== 'undefined' ? clock.elapsedTime : 0), landmarksReal)));
const ensureRooftops = once(() => getLazy().then(async ({ createRooftopProps, createMountainDecks }) => {
  rooftopsReal = createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec: isLow });
  mountainDecksReal = createMountainDecks({ scene, manifest, heightAt, streamer, isLowSpec: isLow });
  await Promise.all([rooftopsReal.readyPromise, mountainDecksReal.readyPromise]);
  rooftopsReal.update(1, st.pos, env.tod);
  mountainDecksReal.update(1, st.pos, env.tod);
  return rooftopsReal;
}));
const ensureRacing = once(() => getLazy().then(async ({ createRacingManager, loadRacingMeta }) => {
  await loadRacingMeta();
  return (racingReal = createRacingManager({ scene, st, env, streamer, heightAt, surfaceAt, ensureFleet, setMode, teleport, assetUrl, onToast: toast }));
}));
const ensureZones = once(() => getLazy().then(async ({ createZoneManager }) => {
  zonesReal = createZoneManager(scene, manifest.zones, (cfg, n, all) => {
    if (n === 0) toast(`🏫 ${cfg.name} 불러오는 중…`);
    if (n === all) toast(`🏫 ${cfg.name} 준비 완료`);
  }, { origin: manifest.origin, coll, isCutaway: () => !!env?.cutaway });
  await zonesReal.ready;
  zonesReal.update(st.pos);
  return zonesReal;
}));

const landmarksProxy = mkProxy(() => landmarksReal, ensureLandmarks, { entries: [], setTod: noop, setCutaway: noop, update: noop, stats: () => ({ total: 0, nearVis: 0, farVis: 0 }), get: noN, ensureNear: () => Promise.resolve([]) });
const fleetProxy = mkProxy(() => fleetReal, ensureFleet, { root: { position: new THREE.Vector3(), rotation: { y: 0 } }, currentId: 'avante', currentSpec: { id: 'avante', name: '현대 아반떼', kind: 'car', icon: '🚙' }, isAircraft: false, paraOpen: false, garageOpen: false, sirenOn: false, order: [], specs: {}, deployParachute: (p, f) => (ensureFleet().then(x => x.deployParachute(p, f)), false), stowParachute: noF, updateParachuteMotion: noF, update: noop }, 'selectVehicle,toggleGarage,toggleSiren');
const avatarProxy = mkProxy(() => avatarReal, ensureAvatar, { presets: [], parts: [], clip: 'idle', wardrobeOpen: false, ensureReady: async () => (await ensureAvatar()).ensureReady(), setShadowCast: noop, update: noop }, 'toggleWardrobe,apply');
const trafficProxy = mkProxy(() => trafficReal, ensureTraffic, { riding: null, agents: [], graph: null, stats: () => ({ activeBuses: 0, activeCars: 0, lights: 0, busStops: 0 }), toggleBusRide: f => (ensureTraffic().then(t => t.toggleBusRide(f)), false), onTeleport: noop, update: noop });
const weatherProxy = mkProxy(() => weatherReal, ensureWeather, { mode: 'clear', cycleWeather: () => (ensureWeather().then(w => w.cycleWeather()), 'clear'), update: noop }, 'setWeather');
const subwayProxy = mkProxy(() => subwayReal, ensureSubway, { stations: [], modalOpen: false, interactAtEntrance: noF, toggleModal: f => (ensureSubway().then(s => s.toggleModal(f)), false), getNearestStation: noN, refreshHeights: noop, update: noop });
const questsProxy = mkProxy(() => questsReal, ensureQuests, { open: false, toggle: f => (ensureQuests().then(q => q.toggle(f)), false), onTeleport: noop, visitDistrictAt: noN, stats: () => ({ visitedDistricts: 0 }), update: noop });
const mobileProxy = mkProxy(() => mobileReal, ensureMobile, { enabled: false, lowSpecActive: false, elements: null, refreshContextLabels: noop, update: noop }, 'setEnabled');
const zonesProxy = mkProxy(() => zonesReal, ensureZones, { entries: [], get ready() { return ensureZones().then(z => z.ready); }, sharedAssets: noop, heightAt: noop, contains: noF, clamp: noop, activeAt: noN, update: noop, setTod: noop, setCutaway: noop, get: noN, dispose: noop }, 'ensureAt');

const fleet = fleetProxy, traffic = trafficProxy, weather = weatherProxy, subway = subwayProxy, mobile = mobileProxy, landmarks = landmarksProxy;
avatar = avatarProxy; zones = zonesProxy; let quests = questsProxy;
const ensureAll = () => Promise.all([ensureZones(), ensureFleet(), ensureAvatar(), ensureTraffic(), ensureRooftops(), ensureWeather(), ensureSubway(), ensureQuests(), ensureMobile(), ensureLandmarks()]);

let npcPromise = null;
const ensureNpc = () => (npcReal ? Promise.resolve(npcReal) : (npcPromise ||= getLazy().then(async ({ createNpcManager }) => { npcReal = createNpcManager(scene, camera, detectSeoulDistrictStrict, manifest, heightAt, coverAt, streamer, coll, st, env, weather, isLow, toast); await npcReal.readyPromise; return npcReal; })));
const openNpc = id => ensureNpc().then(n => n.openDrawer(id)), disposeNpc = () => { npcReal?.dispose(); npcReal = npcPromise = null; };
let commReal = null;
const ensureCommunity = once(() => getLazy().then(({ createCommunityManager }) => (
  commReal = createCommunityManager({ manifest, st, streamer, map, teleport: safeTeleport, onToast: toast })
)));
const openCommunity = tab => ensureCommunity().then(c => c.openModal(tab));
const ensureSearch = once(() => getLazy().then(({ createSearchManager }) => (
  searchReal = createSearchManager({ manifest, st, teleport: safeTeleport, onToast: toast, bridges: HAN_BRIDGES, map, streamer })
)));
const openSearch = q => ensureSearch().then(s => s.openModal(q));
const searchTeleport = q => ensureSearch().then(s => s.teleportByInput(q));
map.onSearch = q => { if (map.bigOpen) map.toggleBig(st); openSearch(q); };
for (const [id, fn] of [
  ['search-btn', () => openSearch()],
  ['fleet-btn', () => ensureFleet().then(f => f.toggleGarage())],
  ['race-btn', () => ensureRacing().then(r => r.toggleModal())],
  ['quest-btn', () => ensureQuests().then(q => q.toggle())],
  ['npc-btn', () => openNpc()],
  ['oss-btn', () => openCommunity()],
]) { const b = $(id); if (b) b.onclick = () => { fn(); b.blur(); }; }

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

const closeModals = (all) => {
  if (commReal?.open) commReal.close();
  if (searchReal?.open) searchReal.close();
  if (subway.modalOpen) subway.toggleModal(false);
  if (map.bigOpen) map.toggleBig(st);
  if (quests?.open) quests.toggle(false);
  if (npcReal?.open) npcReal.closeDrawer();
  if (all) {
    racingReal?.handleKey('Escape');
    if (fleet.garageOpen) fleet.toggleGarage(false);
    if (avatar.wardrobeOpen) avatar.toggleWardrobe(false);
  } else if (racingReal?.modalOpen) racingReal.toggleModal(false);
};
const keyActions = {
  KeyE: () => (npcReal?.open ? npcReal.closeDrawer() : ensureNpc().then(n => n.interactNearest())),
  KeyF: () => toggleCar(),
  KeyB: () => traffic.toggleBusRide(),
  KeyV: () => fleet.toggleGarage(),
  KeyY: () => ensureRacing().then(r => r.toggleModal()),
  KeyU: () => subway.toggleModal(),
  KeyJ: () => quests.toggle(),
  KeyO: () => (commReal?.open ? commReal.close() : openCommunity()),
  KeyN: () => !st.car.raceMode && weather.cycleWeather(),
  KeyL: () => fleet.toggleSiren(),
  KeyP: () => {
    if (st.mode !== 'walk') return;
    if (fleet.paraOpen) fleet.stowParachute();
    else ensureFleet().then(f => { if (!f.deployParachute(person)) toast('🪂 고도 6m 이상 공중에서 펼칠 수 있어요'); });
  },
  KeyG: triggerActionG,
  KeyM: () => map.toggleBig(st),
  KeyK: e => (e.shiftKey ? avatar.toggleWardrobe() : swapSkin()),
  KeyT: () => env.cycleTod(),
  KeyX: () => env.toggleCutaway(),
  KeyQ: () => env.cycleQuality(),
  F3: e => { e.preventDefault(); env.togglePerf(); },
  KeyH: () => { $('keys').style.display = $('keys').style.display === 'none' ? '' : 'none'; },
  Escape: () => closeModals(1),
};

addEventListener('keydown', e => {
  if (e.repeat) return;
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
    if (e.code === 'Escape') { document.activeElement.blur(); closeModals(0); }
    return;
  }
  if ((e.key === '/' || e.code === 'Slash') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openSearch(); return; }
  keys.add(e.code);
  if (e.code === 'KeyR' && racingReal?.handleKey(e.code)) return;
  if (e.code === 'Space' && st.mode === 'walk' && !st.onGround && coyoteT <= 0 && !fleet.paraOpen && st.vy < -2) fleet.deployParachute(person);
  keyActions[e.code]?.(e);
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
  updateHud(1);
  await ensureZones();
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
  const tx = tmp.x, tz = tmp.z;
  if (!inSeoulCore(tx, tz)) await streamer.ensureInitial(tx, tz);
  await teleport(tx, tz);
  if (st.mode !== 'fly') {
    const g = surfaceAt(st.pos.x, st.pos.z), roof = coll.roofAt(st.pos.x, st.pos.z, Infinity);
    if (roof > g + 0.5) {
      const r = streamer.nearestRoad(st.pos.x, st.pos.z, 55);
      if (r) st.pos.set(r.x, surfaceAt(r.x, r.z), r.z); else st.pos.y = roof;
    } else st.pos.y = g;
    if (coverAt(st.pos.x, st.pos.z) === 3 && st.pos.y < 4.2) st.pos.y = 4.2;
    person.position.copy(st.pos); updateCamera(1 / 60);
  }
  const O = manifest.origin;
  toast(`📍 ${label || '이동 완료'} (${(lat ?? (O.lat - st.pos.z / O.kz)).toFixed(4)}, ${(lon ?? (O.lon + st.pos.x / O.kx)).toFixed(4)})`);
}
map.onPick = (x, z) => { safeTeleport(x, z); };

// 바로 가기 (서울 25개 구 핵심 거점 & 수도권·전국 스트리밍 거점)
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
  const hdr = document.createElement('div'); hdr.className = 'h'; hdr.textContent = '수도권 · 전국 스트리밍';
  J.appendChild(hdr);
  for (const [label, lat, lon] of worldStatic.koreaJumpSpots || []) {
    const x = (lon - manifest.origin.lon) * manifest.origin.kx, z = -(lat - manifest.origin.lat) * manifest.origin.kz;
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = () => { safeTeleport(x, z, label, lat, lon); b.blur(); };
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

const RSK = 'seoulworld.rooftops.v1', RHK = 'seoulworld.roofhop.best.v1', TK = 'seoulworld.tanks.v1', NK = 'seoulworld.nightspot.v1', RTK = 'seoulworld.rooftops.top.v1';
let roofStamps = null, hopN = 0, hopY = NaN, hopB = null, hopBest = null, hopDrop = 0, nightStamps = null, roofRecords = null, roofTitles = null;
const stores = {};
const loadStore = (k, arr) => { try { const v = JSON.parse(localStorage.getItem(k)); if (arr ? Array.isArray(v) : v && typeof v === 'object' && !Array.isArray(v)) return v; } catch {} return arr ? [] : {}; };
const saveStore = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const loadHopBest = () => { try { return +localStorage.getItem(RHK) || 0; } catch { return 0; } };
const kd = (a, b) => keys.has(a) || (b && keys.has(b));

function checkRoofTitle(gu, rel) {
  const { x, z } = st.pos;
  (roofRecords ||= fetch('data/roof-records.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))).then(rec => {
    const r = rec[gu];
    if (!r || Math.abs(rel - r[0]) > 3 || Math.hypot(x - r[1], z - r[2]) > 40) return;
    const got = (roofTitles ??= loadStore(RTK));
    if (got[gu]) return;
    got[gu] = 1; saveStore(RTK, got);
    toast(`👑 ${gu} 최고 옥상 정복! (${Math.round(r[0])}m) · 칭호 ${Object.keys(got).length}/25 — 360° 전망`);
    vistaT = VISTA_S;
  });
}

function recordRoofLanding(roof, terrain) {
  const b = coll.lastRoof;
  if (b?.ledge) return;
  if (!(hopN && b && hopB && (b.bx ?? b.x0) === (hopB.bx ?? hopB.x0) && (b.bz ?? b.z0) === (hopB.bz ?? hopB.z0))) {
    if (hopY > roof) hopDrop += hopY - roof;
    hopY = roof; hopB = b;
    if (++hopN >= 2) {
      hopBest ??= loadHopBest();
      const rec = hopN > hopBest;
      if (rec) { hopBest = hopN; saveStore(RHK, String(hopN)); }
      toast(`🦘 옥상 연속 착지 ×${hopN} ↓${Math.round(hopDrop)}m${rec ? (hopN >= 3 ? ' · 최고 기록!' : '') : ` (최고 ×${hopBest})`}`);
    }
  }
  const rel = roof - terrain;
  if (rel >= 8) {
    const gu = detectDistrictName(st.pos.x, st.pos.z);
    if (gu) {
      roofStamps ??= loadStore(RSK);
      checkRoofTitle(gu, rel);
      const prev = roofStamps[gu] || 0, h = Math.round(rel);
      if (h > prev) {
        roofStamps[gu] = h; saveStore(RSK, roofStamps);
        toast(prev ? `🏙️ ${gu} 옥상 최고 기록 경신 ${prev}m → ${h}m` : `🏙️ 옥상 착지! ${gu} 첫 옥상 도장 (${h}m) · ${Object.keys(roofStamps).length}/25구`);
      }
    }
  }
  if (b?.tank || b?.gw) {
    const g = b.gw, K = g ? 'seoulworld.giwa.v1' : TK, s = g ? '🏯 한옥 지붕' : '🛢️ 물탱크';
    const tanks = (stores[K] ||= loadStore(K, true)), key = Math.round(b.x0) + ',' + Math.round(b.z0);
    if (!tanks.includes(key)) {
      tanks.push(key); if (tanks.length > 500) tanks.shift(); saveStore(K, tanks);
      toast(tanks.length % 10 ? `${s} 정복! · ${tanks.length}개째` : `${s} ${tanks.length}개 돌파! 🎉`);
    }
  }
  if (env.tod === 'night' && b?.win) {
    let top = 1;
    for (const l of coll.byChunk.values()) for (const e of l) if (e.win > b.win) { top = 0; break; }
    if (top) {
      const got = (nightStamps ||= loadStore(NK, true)), key = Math.round(b.x0) + ',' + Math.round(b.z0);
      if (!got.includes(key)) { got.push(key); saveStore(NK, got); toast(`🌃 야경 명당! 주변에서 창이 가장 많은 건물 (창 ${b.win}칸) · 도장 ${got.length}개`); }
    }
  }
}

const getRoofProgress = () => ({
  roofs: (roofStamps ??= loadStore(RSK)), titles: (roofTitles ??= loadStore(RTK)),
  hopBest: (hopBest ??= loadHopBest()), tankN: (stores[TK] ||= loadStore(TK, true)).length,
});

function updateWalk(dt) {
  if (fleet.paraOpen) {
    const y0 = st.pos.y;
    if (fleet.updateParachuteMotion(person, keys, dt, velVec)) {
      const roof = coll.roofAt(st.pos.x, st.pos.z, y0), road = coll.roadAt ? coll.roadAt(st.pos.x, st.pos.z, y0 + 0.6) : -Infinity, top = roof > road ? roof : road;
      if (top > -Infinity && st.pos.y <= top) {
        st.pos.y = top; st.vy = 0; st.onGround = true; fleet.stowParachute(true); person.position.copy(st.pos);
        if (top === roof) recordRoofLanding(roof, heightAt(st.pos.x, st.pos.z));
      } else if (!fleet.paraOpen) { hopN = 0; hopY = NaN; hopDrop = 0; }
      return;
    }
  }
  const fwd = +kd('KeyW', 'ArrowUp') - +kd('KeyS', 'ArrowDown'), side = +kd('KeyD', 'ArrowRight') - +kd('KeyA', 'ArrowLeft');
  const run = kd('ShiftLeft', 'ShiftRight'), sp = run ? 9 : 4.2, moving = fwd || side;
  velVec.set(0, 0, 0);
  if (moving) {
    const a = st.camYaw + Math.PI - Math.atan2(side, fwd), tx = Math.sin(a), tz = Math.cos(a), d = a - st.yaw;
    st.pos.x += tx * sp * dt; st.pos.z += tz * sp * dt; velVec.set(tx * sp, 0, tz * sp);
    st.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12);
    st.walkPhase += dt * sp * 1.7;
  } else st.walkPhase *= 0.85;
  coll.push(st.pos, 0.35, st.pos.y + 0.5);
  const terrain = heightAt(st.pos.x, st.pos.z), road = coll.roadAt ? coll.roadAt(st.pos.x, st.pos.z, st.pos.y + 0.85) : -Infinity;
  const deck = Math.max(road, surfaceAt(st.pos.x, st.pos.z, st.pos.y, 1.2));
  const roof = st.pos.y > terrain + 1 ? coll.roofAt(st.pos.x, st.pos.z, st.pos.y) : -Infinity, g = roof > deck ? roof : deck, wasAir = !st.onGround;
  coyoteT = st.onGround ? 0.12 : Math.max(0, coyoteT - dt);
  if (keys.has('Space') && (st.onGround || coyoteT > 0)) {
    st.vy = g === roof && (coll.lastRoof?.tank || coll.lastRoof?.gw) ? 10 : coll.roofAt(st.pos.x, st.pos.z, st.pos.y + 3.6) > st.pos.y + 0.5 && coll.lastRoof.ledge ? 12 : 7;
    st.onGround = false; coyoteT = 0;
  }
  const prevY = st.pos.y;
  st.vy -= 20 * dt; st.pos.y += st.vy * dt;
  if (st.vy > 0 && coll.roadCeilAt) {
    const ceil = coll.roadCeilAt(st.pos.x, st.pos.z, prevY, st.pos.y + 1.7);
    if (st.pos.y + 1.7 > ceil) { st.pos.y = Math.max(g, ceil - 1.7); st.vy = 0; }
  }
  if (st.pos.y <= g) {
    st.pos.y = g; st.vy = 0; st.onGround = true; coyoteT = 0.12;
    if (wasAir && g === roof && roof - terrain > 2) recordRoofLanding(roof, terrain);
    if (g !== roof) { hopN = 0; hopY = NaN; hopDrop = 0; }
  } else if (st.onGround && st.vy <= 0 && st.pos.y > g + 0.3) st.onGround = false;
  clampWorld(st.pos);
  person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
  const u = person.userData, s = Math.sin(st.walkPhase) * (moving ? (run ? 0.9 : 0.6) : 0);
  setThrust(person, st.onGround ? 0 : 0.25, performance.now() / 1000);
  u.la.rotation.x = s; u.ra.rotation.x = -s; u.ll.rotation.x = -s * 0.9; u.rl.rotation.x = s * 0.9; u.la.rotation.z = u.ra.rotation.z = 0;
}

function updateFly(dt) {
  const fwd = +keys.has('KeyW') - +keys.has('KeyS'), side = +keys.has('KeyD') - +keys.has('KeyA');
  const upd = +keys.has('Space') - +kd('KeyC', 'ControlLeft'), sp = keys.has('ShiftLeft') ? 140 : 40, cp = Math.cos(st.camPitch);
  _flyDir.set(-Math.sin(st.camYaw) * cp, -Math.sin(st.camPitch), -Math.cos(st.camYaw) * cp);
  _flyRight.set(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw));
  _flyWant.set(0, upd, 0).addScaledVector(_flyDir, fwd).addScaledVector(_flyRight, side);
  if (_flyWant.lengthSq() > 0) _flyWant.normalize().multiplyScalar(sp);
  st.flyVel.lerp(_flyWant, Math.min(1, dt * 3));
  const prevY = st.pos.y;
  st.pos.addScaledVector(st.flyVel, dt); velVec.copy(st.flyVel);
  const g = surfaceAt(st.pos.x, st.pos.z, prevY, 1.2);
  if (st.pos.y < g + 1) { st.pos.y = g + 1; if (st.flyVel.y < 0) st.flyVel.y = 0; }
  const ceil = coll.roadCeilAt(st.pos.x, st.pos.z, prevY - 1, st.pos.y + 0.8);
  if (st.pos.y + 0.8 > ceil) { st.pos.y = Math.max(g + 1, ceil - 0.8); if (st.flyVel.y > 0) st.flyVel.y = 0; }
  if (st.pos.y < 200) coll.push(st.pos, 0.6, st.pos.y);
  st.pos.y = Math.min(st.pos.y, 2500); clampWorld(st.pos);
  const hv = Math.hypot(st.flyVel.x, st.flyVel.z);
  if (hv > 1) st.yaw = Math.atan2(st.flyVel.x, st.flyVel.z);
  person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0); person.rotateX(Math.min(1.3, hv / 30));
  const u = person.userData, k = Math.min(1, st.flyVel.length() / 60);
  if (u.suit) { u.la.rotation.set(0.25 + k * 0.2, 0, -0.18); u.ra.rotation.set(0.25 + k * 0.2, 0, 0.18); u.ll.rotation.x = 0.05; u.rl.rotation.x = 0.15; }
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
    mountainDecksReal?.update(.05, st.pos, env.tod);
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
  const near = streamer?.archNear(camera, CAMERA_NEAR) ?? CAMERA_NEAR;
  if (camera.near !== near) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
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
  return detectSeoulDistrictStrict(lat, lon)?.name || null;
}

const shelV = new THREE.Vector3();
function updateHud(dt) {
  if ((hudT += dt) < 0.25) return; hudT = 0;
  const { x, z } = st.pos;
  const lat = manifest.origin.lat - z / manifest.origin.kz, lon = manifest.origin.lon + x / manifest.origin.kx;
  const guName = detectSeoulDistrictStrict(lat, lon)?.name || null;
  let ns = null, nd = Infinity;
  for (const p of stations) { const d = Math.hypot(p.x - x, p.z - z); if (d < nd) { nd = d; ns = p; } }
  if (guName) {
    let best = null, bd = Infinity, bestGu = null, bdGu = Infinity;
    for (const p of dong) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) { bd = d; best = p; }
      if (p.gu === guName && d < bdGu) { bdGu = d; bestGu = p; }
    }
    const chosen = (bestGu && bdGu < 3500) ? bestGu : (best && bd < 3000 ? best : null);
    $('where').textContent = '서울 ' + guName + ' ' + (chosen ? chosen.name : '');
  } else {
    const krR = streamer.korea?.detectRegion(lat, lon);
    $('where').textContent = krR ? krR.label : '대한민국';
    if (krR?.nearPlace && krR.nearDistM < nd) {
      const np = krR.nearPlace;
      ns = { name: np.name.split('·')[0].replace(/역$/, ''), regional: np.kind !== 's' };
      nd = krR.nearDistM;
    }
  }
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
  const nearLbl = ns ? `${ns.regional ? '📍 ' + ns.name : '🚇 ' + ns.name + '역'} ${nd < 1000 ? Math.round(nd) + 'm' : (nd / 1000).toFixed(1) + 'km'}` : '';
  $('near').textContent = shel + (nearName ? '🏢 ' + nearName + ' · ' : '') + nearLbl;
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
  void ensureZones();
  void ensureSubway();
  void ensureTraffic();
  void ensureRooftops();
  void ensureFleet();
  void ensureLandmarks();
  toast('📍 서울 25구 전역 개통 — U 지하철 · J 퀘스트·도감 · V 차고·항공 · N 날씨·바람길 · M 큰지도');
};
const clock = { elapsedTime: 0, _t: performance.now(), getDelta() { const n = performance.now(), d = (n - this._t) * 1e-3; this._t = n; this.elapsedTime += d; return d; } };
let fpsT = 0, frames = 0;
univOnline = createUnivOnline({ scene, st, onToast: toast });

function stepWorld(dt, fdt, live) {
  mobile.update(dt, fdt);
  if (st.mode === 'walk' && !traffic.riding) updateWalk(dt);
  else if (st.mode === 'fly') updateFly(dt);
  fleet.update(dt, keys, velVec);
  racingReal?.update(dt, env.tod);
  traffic.update(dt, st.pos, st.car.pos);
  avatar.update(dt, st, fleet, velVec);
  if (live && st.mode === 'drive') $('spd').textContent = Math.abs(Math.round(st.car.speed * 3.6));
  updateCamera(dt);
  streamer.update(st.pos, velVec, false, camera);
  zones.update(st.pos);
  landmarks.update(st.pos, camera, clock.elapsedTime);
  if (live) hanRiver?.update(clock.elapsedTime, su.sunPosition.value, env.tod, isLow());
  streetlightsReal?.update(dt, st.pos, env.tod);
  for (const p of streetProps) p.update(dt, st.pos);
  busStopsReal?.update(dt, st.pos, env.tod);
  rooftopsReal?.update(dt, st.pos, env.tod);
  mountainDecksReal?.update(dt, st.pos, env.tod);
  subway.update(dt, st.pos, env.tod);
  weather.update(dt, st.pos, env.tod);
  if (live) univOnline.update(dt);
  quests?.update(dt);
  npcReal?.update(dt, st.pos, env.tod, weather.mode);
}

function loop() {
  requestAnimationFrame(loop);
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05), frameDt = Math.min(rawDt, 1);
  stepWorld(dt, frameDt, 1);
  updateHud(dt);
  map.drawMini(st, camera);
  renderer.render(scene, camera);
  env.recordFrame(frameDt);
  frames++; if ((fpsT += frameDt) > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; }
}
loop();

const tick = (n = 1, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) stepWorld(dt, dt, 0);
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
  get mountainDecks() { return mountainDecksReal; },
  get racing() { return racingReal; },
  get npc() { return npcReal; },
  get search() { return searchReal; },
  get community() { return commReal; },
  get zones() { return zonesReal || zonesProxy; },
  streamer, env, hanRiver, map,
  ensureZones, ensureFleet, ensureAvatar, ensureTraffic, ensureRooftops, ensureSubway, ensureWeather, ensureQuests, ensureMobile, ensureLandmarks, ensureRacing, ensureNpc, openNpc, disposeNpc, ensureSearch, openSearch, searchTeleport, ensureCommunity, openCommunity, ensureAll,
  startRace: (id, opts) => ensureRacing().then(r => r.startRace(id, opts)),
  stopRace: silent => racingReal?.stopRace(silent) || false,
  setSkinMode, zeroHitch, online: univOnline, manifest, st,
  teleport, shot, endShot, setMode, heightAt, surfaceAt, coverAt, bounds,
  renderer, scene, camera, keys, tick,
};
