// 서울 오픈월드 RPG, 500m 바이너리 청크, 2-Tier 타일형 DEM, Web Worker, 3-Tier LOD, S-Map 환경, 플릿
import { createFrameBlock } from './frame-block.js';
import * as THREE from './three-ns.js';
import { placeSun, shadowSpan } from './sun-shadow.js';
import { taskTravel } from './task-travel.js';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  assetUrl, nightUniform, initTerrainOverview, heightAt, sampleTerrainPair, coverAt, buildTerrainOverview,
  createChunkStreamer, headStart, firstFiles, tracePass, cityLight, loadPbr, bounds, KOREA_WORLD_BOUNDS, fmt, ldJ, axes, pickY,
} from './streamer.js';
import { SEOUL_DONGS, SEOUL_HERO_LANDMARKS, detectSeoulDistrictStrict } from './districts.js';
import { work as frameWork } from './frame-work.js';
import { part, piece, fault, faults, throwFaults, steadyBody } from './steady.js';
import { chunkCoords, chunkKey } from './chunk-format.js';
import { firstStreet, firstPlaces, faceArrival, afterStartPaint, firstFrames, gpuLead, hideStandIn, startWhenReady } from './startup.js';
import { createEnvironment } from './environment.js';
import { makeMap } from './map.js';
import { createBuildingLookup, nearestStation } from './hud-proximity.js';
import { regionTravel } from './region-travel.js';
import { makeSuit, setThrust, lendJetLight, capsuleGeo } from './suit.js';
import { HAN_BRIDGES } from './hanriver.js';
import { hanRiverDeps } from './han-river-deps.js';
import { bridgeSurfaceAt } from './han-geo.js';
import { planes, inSphere } from './shell-pool.js';
import { ROOF_PALETTE, CHUNK_SIZE } from './chunk-format.js';
import { sessionTime } from './session-time.js';
import { createUnivOnline } from './univ-online.js';
import { createZeroHitch, warmHidden } from './zero-hitch.js';
import { getJ, loadSeoulBootData } from './seoul-boot.js';
import { cgcFloorAt, cgcUnder } from './cheonggyecheon.js';
import { createWalking } from './walking.js';
import { nightRoads } from './night-flight.js';
import { bufferedDecoder, landmarkModule, modelModule, modelTask } from './model-module.js';
import { createAutoFly, FLY_MAX, createFlightStep } from './autofly.js';
import { createSuitUp } from './suit-up.js';
import { cityTime } from './motion-clock.js';
import { Mn, Mx, Ma, Mr, Mh, Ms, Mc, Mat, PI } from './player-math.js';
import { claimed } from './key-claims.js';
import { awayCap, frameLimit } from '../public/lib/frame-pacer.js';
import { panelCover } from '../public/lib/panel-cover.js';
import { weakChip } from '../public/lib/weak-chip.js';
import './ui/ui.css';
import './ui/exploration.css';
import './ui/panels.css';
import './ui/map.css';

const filesModule = modelModule('app-ext/first-files.js')().catch(() => {});
headStart(filesModule);
const D = document, $ = id => D.getElementById(id), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const bar = $('bar').firstElementChild, ldEl = $('loading'), ldPct = $('ld-pct');
// 로딩 화면: 막대 너비, 퍼센트 글자, 지도 해안선이 그려진 정도(--ld-p)를 함께 올린다.
const showP = v => { const n = Mn(100, Mr(v * 100)) + '%'; bar.style.width = n; if (ldPct) ldPct.textContent = n; };
const setP = v => { showP(v); ldEl?.style.setProperty('--ld-p', Mn(1, v).toFixed(3)); };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

const qP = new URLSearchParams(location.search), forceLow = qP.get('lowspec') === '1';
// The lowest preset (public/lib/lite.js, set in index.html): a cap on the pixels drawn, plainer shaders and no multisampling.
const lite = !!globalThis.__koopLite;
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !lite, powerPreference: 'high-performance' });
if (renderer.isWebGLRenderer) { const b = renderer.frameBlock = createFrameBlock(renderer.getContext()); $('c').addEventListener('webglcontextrestored', b.reset); }
// Lite chooses its pixel budget in begin(). Don't allocate a full 1.5x viewport just to discard it.
if (!lite) { renderer.setPixelRatio(Mn(devicePixelRatio, forceLow ? .85 : 1.5)); renderer.setSize(innerWidth, innerHeight); }
// Three asks the driver for these five upload settings at the first copy between textures, unless it has set them itself. Asked in play the answer
// waits for everything the graphics card still has to do (1.5 s in the first frame on a busy Mac). They all start at 0: said once, never asked.
for (const setting of [0xcf2, 0xcf3, 0xcf4, 0x806d, 0x806e]) renderer.state?.pixelStorei?.(setting, 0); // UNPACK_ROW_LENGTH, SKIP_ROWS, SKIP_PIXELS, SKIP_IMAGES, IMAGE_HEIGHT
// The same holds for turning on an extension: the first getExtension of a name waits for the card (5 s when the people opened while the city
// still loaded). Turn on now, while the card is idle, the ones that modules ask for later; later calls get the kept object.
{ const gl = renderer.getContext(); for (const n of gl.getSupportedExtensions?.() || []) if (/compression|color_buffer_(half_)?float|parallel_shader|multi_draw|debug_renderer/.test(n)) gl.getExtension(n);
  renderer.gpuName = String(gl.getParameter?.(gl.getExtension('WEBGL_debug_renderer_info') ? 0x9246 : 0x1f01) || ''); } // public/mobile/mobile.js
// Before the first shader. Without the module (offline, an old copy) the page still runs, as Low.
if (lite || renderer.isWebGLRenderer && weakChip(renderer)) await import(/* @vite-ignore */ new URL('lib/lite.js', D.baseURI).href).then(m => m.begin(renderer)).catch(console.warn);
if (lite) renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .56;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed in three r18x (it fell back to PCF with a warning)
const CAMERA_NEAR = .3, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, CAMERA_NEAR, 24e3);
camera.userData.main = true; // the picture on screen: src/horizon.js leaves out what buildings hide from it
// A shader is made for the size of the sky's reflection, which environment.js bakes later. Without this empty one of the same size
// everything added before was made twice: 24 of the 69 shaders a phone made before the start button.
if (renderer.isWebGLRenderer) scene.environment = Object.assign(new THREE.Texture(), { isPMREMTexture: true, mapping: 301, mipmaps: [128, 64, 32, 16, 8].map(width => ({ width })) }); // CubeReflectionMapping
const zeroHitch = createZeroHitch({ renderer, scene, camera });
// 폰에서 입력칸 확대(핀치, 자동 줌) 중에 resize 가 오면 innerWidth 가 확대된 화면 크기라 캔버스가 왼쪽 위 일부로 줄어든 채 남았다. 배율을 곱해 레이아웃 크기로 맞추고 1초마다 어긋남을 다시 본다.
const fitView = () => { const k = visualViewport?.scale || 1, w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), c = renderer.domElement; if (c.clientWidth === w && c.clientHeight === h) return; globalThis.__koopLite?.refit?.(); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', fitView); visualViewport?.addEventListener('resize', fitView); setInterval(fitView, 1e3);

// 하늘 상자를 어긋나게 돌려 둔다. 수평 시선이 정확히 45도 방향이면 상자 모서리의 w가 0이 되어
// 하늘이 단색 삼각형으로 깨진다 (하늘색은 세계 방향으로만 계산하므로 돌려도 모습은 같다).
const sky = new Sky(); sky.scale.setScalar(5e4); sky.rotation.y = .4; sky.renderOrder = 1000; scene.add(sky);
const su = sky.material.uniforms, sunDir = V3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(195));
su.turbidity.value = 3.8; su.rayleigh.value = 1.35; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .8; su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xb7c7d6, 950, 11500);
let flashB = 0, flashI = -1; // 번개(weather.flash) 전 하늘빛 세기
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a5444, 1.3), sun = new THREE.DirectionalLight(0xfff3de, 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
// 폰은 mobile.js가 곧 그림자를 끈다. 처음부터 꺼 두어 그림자 켠 셰이더 수십 개를 만들었다 버리는 시작 멈춤을 없앤다.
if (/[?&](touch|lowspec)=1/.test(location.search) || !/[?&]touch=0/.test(location.search) && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) {
  renderer.shadowMap.enabled = sun.castShadow = false;
}
// Pictures take most of the graphics memory: pack them on the card once they are uploaded (?texpack=0 keeps them whole).
if (renderer.isWebGLRenderer && qP.get('texpack') !== '0') {
  const up = globalThis.__koopTexUp = [], desk = sun.castShadow, bc7 = desk || qP.get('texpack') === 'bc7'; // computers read BC7, phones ASTC
  import(/* @vite-ignore */ new URL('lib/tex-pack.js', D.baseURI).href).then(m => { renderer.texPack = m.start(renderer, up, { bc7, limit: desk ? 2e-4 : undefined }); }, () => { globalThis.__koopTexUp = undefined; });
}
// The wide building shadow has to exist before the first shader is compiled.
// The river and bridge builder lives outside the bundle (public/app-ext/han-river.js); fetch it alongside the map.
const hanUrl = new URL('app-ext/han-river.js', D.baseURI).href, hanMod = import(/* @vite-ignore */ hanUrl).catch(() => import(/* @vite-ignore */ hanUrl + '?again')).catch(e => (console.warn('[river]', e), null));
// Phones draw no shadows and take the lamp light map alone.
const farMod = (sun.castShadow || renderer.isWebGLRenderer) && qP.get('far') !== '0' && import(/* @vite-ignore */ new URL(`app-ext/${sun.castShadow ? 'far-shadow' : 'street-glow'}.js`, D.baseURI).href).catch(() => 0);
let farShadow;
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
// Keep the shadow close to the foot of signs and walls at street level.
sun.shadow.radius = 1.3;
sun.shadow.bias = -.00016; sun.shadow.normalBias = .105; scene.add(hemi, sun, sun.target, hallLight);

const bootT0 = performance.now();
const step = async (m, v) => { $('lmsg').textContent = m; setP(v); await nextFrame(); };
const R = {}, boot = {};
let manifest, streamer, coll, map, zones, env, hanRiver, UI, spawn, firstPin;
// 첫 반사광도 실제 시작 위치에서 계산한다. 이후 이동과 같은 벡터를 참조한다.
const P = V3(), toLL = (x, z) => [manifest.origin.lat - z / manifest.origin.kz, manifest.origin.lon + x / manifest.origin.kx];

try {
  setP(.12); await nextFrame();
  [manifest] = await loadSeoulBootData(boot);
  UI = boot.ui;
  const spawnAt = bs => {
    const bO = manifest.origin, bY = bs && bs.hd * PI / 180;
    // Only station exits need a setback. Reapplying it to a saved position
    // moved a returning citizen north on every load. Keep collision recovery.
    const setback = bs?.cont ? 0 : 3.2;
    return bs ? { x: (bs.lon - bO.lon) * bO.kx - Ms(bY) * setback - 18, z: (bO.lat - bs.lat) * bO.kz - Mc(bY) * setback - 6 } : manifest.places.find(p => p.name === UI.st[7]) || { x: 0, z: 0 };
  };
  firstPin = firstStreet(manifest.origin, window.__spawnPick, window.__koopResume?.go,
    (x, z) => manifest.chunks[chunkKey(...chunkCoords(x, z))]);
  if (firstPin) firstFiles(manifest, firstPin);
  else void Promise.resolve(window.__bootSpawnP).catch(() => null).then(bs => { const s = spawnAt(bs); firstFiles(manifest, { x: s.x + 18, z: s.z + 6 }); });
  // The shader pack contains the whole chunk, independent of Vite whitespace.
  if (UI.fogFragment) THREE.ShaderChunk.fog_fragment = UI.fogFragment;
  await step(UI.st[6], .35);
  const [overviewBuf, hlodBuf] = await Promise.all([
    getJ(assetUrl(manifest.terrain.overview), 'arrayBuffer'),
    manifest.hlod?.file ? getJ(assetUrl(manifest.hlod.file), 'arrayBuffer') : null,
  ]);
  initTerrainOverview(manifest.grid, overviewBuf);
  farShadow = (await farMod)?.createFarShadow?.({ THREE, scene, sun, renderer, version: () => streamer?.committedCount });
  await step(UI.st[0], .5);
  const multi = renderer.isWebGLRenderer && renderer.getContext().getExtension('WEBGL_multi_draw');
  const terrainOverview = buildTerrainOverview(scene, multi);
  hanRiver = (await hanMod)?.default(hanRiverDeps()).buildHanRiverSystem(scene, manifest.origin, undefined, renderer, camera.position) ?? null; // without it the game runs with no river
  await step(UI.st[1], .6);
  streamer = createChunkStreamer(scene, manifest, overviewBuf, hlodBuf, zeroHitch, renderer.getContextAttributes().antialias, multi);
  coll = streamer.collider;
  for (const z of manifest.zones || []) {
    coll.addExtra((z.b || []).map(a => {
      const n = (a.length - 2) / 2, pts = new Float32Array(n * 2);
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, cx = 0, cz = 0;
      for (let i = 0; i < n; i++) {
        const x = a[2 + i * 2], z2 = a[3 + i * 2]; pts[i * 2] = x; pts[i * 2 + 1] = z2;
        x0 = Mn(x0, x); x1 = Mx(x1, x); z0 = Mn(z0, z2); z1 = Mx(z1, z2); cx += x; cz += z2;
      }
      return { pts, x0, z0, x1, z1, top: heightAt(cx / n, cz / n) + a[0] + 1, name: a[1] };
    }));
  }
  // 첫 시작 기본값: 랜덤 시민 빙의 (index.html이 시작 화면의 시민 묶음 public/npc/who-deck.js에서 고른 자리). 없으면 서울대입구역
  const bs = window.__bootSpawn = await window.__bootSpawnP?.catch(() => null);
  spawn = spawnAt(bs);
  await step(UI.st[2], .72);
  if (firstPin && !firstPin.defer) P.set(firstPin.x, 0, firstPin.z);
  else P.set(spawn.x + 18, 0, spawn.z + 6);
  // The sky bakes its reflection while the first tiles arrive, ahead of their shaders in the queue of the graphics card.
  const tiles = !firstPin?.defer && streamer.ensureInitial(P.x, P.z, f => setP(.72 + f * .16));
  env = createEnvironment({
    renderer, scene, camera, sky, sun, sunDir, hemi, streamer, overviewMaterial: terrainOverview?.mat,
    landmarks: { setTod: p => R.landmarks?.setTod?.(p), setCutaway: on => R.landmarks?.setCutaway?.(on) }, onToast: toast, here: () => toLL(P.x, P.z),
  });
  // Leave the requests in flight, but select the preset before yielding.
  // Even a cached grid resumes at the first await in runTJ to build its mesh.
  if (forceLow || lite) env.setQuality('low', false, true);
  else { // The menu (public/ui/menu.js) loads only after Start. Make its choice of a saved preset, or Low on touch screens and weak Intel
    // chips, here, so the shaders built while loading already have its lights and shadows; otherwise Low built them all twice.
    let q = ''; try { q = JSON.parse(localStorage.getItem('seoulworld.ui.v1') || '{}').q || ''; } catch {}
    const touch = qP.get('touch') === '1' || qP.get('touch') !== '0' && matchMedia?.('(pointer: coarse)').matches;
    if (['high', 'med', 'low'].includes(q)) env.setQuality(q, false, true); else if (!q && (touch || weakChip(renderer, D))) env.setQuality('low', false, true);
  }
  await tiles;
  await step(UI.st[3], .9);
  map = makeMap(manifest, streamer, UI.map);
} catch (e) { $('ld-status').open = true; $('ld-scene').textContent = '불러오지 못했습니다'; $('lmsg').textContent = (boot.ui?.st[8] || '') + e.message; console.error(e); throw e; }

const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = bounds(), WB = KOREA_WORLD_BOUNDS, inCore = (x, z) => x >= B.x0 + 1500 && x <= B.x1 - 1500 && z >= B.z0 + 1500 && z <= B.z1 - 1500;
const clampW = p => { p.x = Mn(WB.x1 - 50, Mx(WB.x0 + 50, p.x)); p.z = Mn(WB.z1 - 50, Mx(WB.z0 + 50, p.z)); };
const surfaceAt = (x, z, c = Infinity, s = 2.8, contact) => {
  const g = cgcUnder(x, z, c) ?? heightAt(x, z); // 청계천 다리 밑
  return Mx(g, R.landmarks?.platformAt(x, z, c, s, false, contact) ?? g, pickY(pickY(coll?.surfaceAt?.(x, z, c, s) ?? g, streamer?.deckHeightAt?.(x, z, c, s), c), hanRiver?.deckHeightAt?.(x, z, c, s), c));
};
const tch = () => D.body.classList.contains('mb-touch'), T = UI.t, LSK = UI.lsK, HP = UI.hudP, upCam = () => camera.updateProjectionMatrix();

function makePerson() {
  const g = new THREE.Group(), ms = UI.pSpec.map(([color, roughness]) => new THREE.MeshStandardMaterial({ color, roughness })), ud = {};
  for (const [cap, a, b, c, d, mi, y, hf] of UI.pGeo.b) {
    const geo = cap ? capsuleGeo(a, b, c, d) : hf ? new THREE.SphereGeometry(a, b, c, 0, PI * 2, 0, PI / 2) : new THREE.SphereGeometry(a, b, c);
    const o = Object.assign(new THREE.Mesh(geo, ms[mi]), { castShadow: true }); o.position.y = y; g.add(o);
  }
  for (const [mi, l, r, x, y, k] of UI.pGeo.l) {
    const p = new THREE.Group(), o = Object.assign(new THREE.Mesh(capsuleGeo(r, l, 3, 8), ms[mi]), { castShadow: true });
    o.position.y = -l / 2 - r; p.add(o); p.position.set(x, y, 0); g.add(p); ud[k] = p;
  }
  g.userData = ud; return g;
}

const { labels, atlasTextures: labelAtlasTextures } = zeroHitch.createPlaceLabels(
  map.places, streamer.terrainHeightAt, manifest.namedBuildings || [], SEOUL_HERO_LANDMARKS, toXZ, () => streamer.korea?.places,
);
const skins = { suit: makeSuit(), casual: makePerson() }; skins.suit.name = skins.casual.name = 'player';
let person = skins.casual, avatar = null, photo = null; scene.add(person);
const getPerson = () => person;
const suitCine = createSuitUp(() => avatar?.profile ?? ldJ(LSK[7]));
function changeSkin(next) {
  if (next === skins.suit) suitCine.fit(next);
  if (next !== person) { next.position.copy(person.position); next.quaternion.copy(person.quaternion); next.visible = person.visible; scene.remove(person); scene.add(person = next); }
}
function setSkinMode(mode, silent = false) {
  const wc = mode === 'casual' || mode === 'avatar';
  changeSkin(wc ? skins.casual : skins.suit);
  if (wc) avatar?.ensureReady();
  if (!silent) toast(T[+(person !== skins.suit)]);
  return person === skins.suit ? 'suit' : 'avatar';
}
// 스카이 슈트는 탈것처럼: 평소엔 사람(아바타), 비행(G, K)을 시작하면 변신하고 비행을 끝내면 사람으로 돌아온다.
function suitUp(on) {
  changeSkin(on ? skins.suit : skins.casual);
  if (!on) try { if (!isCL || localStorage.getItem(LSK[7])) avatar?.ensureReady(); } catch {}
}
const swapSkin = () => triggerActionG();

const st = {
  mode: 'walk', pos: P, vy: 0, yaw: PI, onGround: true,
  camYaw: PI * .95, camPitch: .28, camDist: 7, lastMouse: 0,
  car: { id: 'sedan_c', pos: V3(spawn.x + 10, 0, spawn.z + 14), yaw: PI / 2, speed: 0, steer: 0, pitch: 0, roll: 0, vy: 0 },
  walkPhase: 0, flyVel: V3(),
};
const C = st.car;
P.y = heightAt(P.x, P.z); C.pos.y = heightAt(C.pos.x, C.pos.z);

const keys = new Set(); let streetProps = [], univOnline, npcP = null;
const isLow = () => forceLow || lite || !!R.mobile?.lowSpecActive;
const noop = () => {}, noF = () => false, noN = () => null, once = fn => {
  let p;
  // A load that failed may be tried again after a while. Kept for good, one lost file made every later jump fail until a reload.
  return () => { if (!p) { p = fn(); p?.catch?.(() => setTimeout(() => { p = null; }, 4000)); } return p; };
};
const mkP = ([k, def, af, nf, ff, nn, ef, s0, ep], ens) => {
  const S = s => new Set(s ? s.split(',') : []), A = S(af), N = S(nf), F = S(ff), U = S(nn), E = S(ef), t = { ...def };
  if (s0) t.stats = () => ({ ...s0 }); if (ep) t[ep] = () => Promise.resolve([]);
  if (k === 'mobile' && lite) t.lowSpecActive = true; // modules outside the bundle ask here whether to stay small
  if (k === 'fleet') t.root = { position: V3(), rotation: { y: 0 } };
  if (k === 'zones') Object.defineProperty(t, 'ready', { get: () => ens().then(z => z.ready) });
  return new Proxy(t, {
    get: (o, p) => {
      const r = R[k];
      if (r) { const v = r[p]; return typeof v === 'function' ? v.bind(r) : v; }
      return p in o ? o[p] : A.has(p) ? (...a) => ens().then(m => m[p](...a)) : p === 'ensureReady' ? ens : N.has(p) ? noop : F.has(p) ? noF : U.has(p) ? noN : E.has(p) ? (...a) => (ens().then(m => m[p](...a)), p === 'cycleWeather' ? 'clear' : false) : undefined;
    },
  });
};

const warmFrames = firstFrames(renderer.getContext());
const lead = gpuLead(renderer.isWebGLRenderer && renderer.getContext());
if (renderer.isWebGLRenderer) renderer.deferReadback = lead.deferReadback;
const clock = { elapsedTime: 0, _t: performance.now(), getDelta() { const n = performance.now(), d = (n - this._t) * 1e-3; this._t = n; this.elapsedTime += d; return d; } };
const autoFly = createAutoFly(coll, heightAt);
// 번들 밖 모듈(public/app-ext): 비행 효과. 시작할 때 바로 받고, 받기 전에는 효과만 없다
let flightFx;
modelModule('app-ext/flight-fx.js')().then(m => { flightFx = m.createFlightFx(THREE, scene); flightFx.parts.forEach(warmHidden); }).catch(e => console.warn('Flight effects', e));
modelModule('app-ext/block-watch.js')().then(m => m.watchBlocks({ THREE, scene, renderer })).catch(e => console.warn('Gangnam blocks', e));
modelModule('app-ext/car-draw.js')().then(m => m.createCarDraw({ THREE, scene, renderer })).catch(e => console.warn('Far cars', e));
let skimY = null, skimT = 0;
const tmp = V3(), velVec = V3(), shelV = V3();
const getLazy = once(() => import('./lazy-entry.js').then(m => m.createLazy([
  scene, camera, renderer, sun, manifest, st, keys, coll, map, env, streamer, zeroHitch, labels, clock, skins, R,
  boot.worldStatic, O, HAN_BRIDGES, detectSeoulDistrictStrict, heightAt, sampleTerrainPair, coverAt, surfaceAt,
  clampW, isLow, toast, getPerson, setSkinMode, setMode, toggleCar, triggerActionG, teleport, safeTeleport,
  mergeSubwayStations, getRoofProgress, updateCamera, updateHud, fleet, traffic, avatar, weather, subway,
  quests, zones, landmarks, () => univOnline, ensureFleet, a => { streetProps = a; }, () => streetProps,
  assetUrl, () => getJ('data/subway-stations.json'), toXZ, WB, velVec, p => { photo = p; }, border,
  () => !contextLost && !photo && !changingWorld, (dt, fdt, whole) => piece('world', stepWorld, dt, fdt, 0, !whole),
])));
const ensKeys = UI.ensK.split(','), ensFns = ensKeys.map(k => {
  const load = () => getLazy().then(L => L[k]());
  return k === 'fleet' || k === 'traffic' ? modelTask(load) : once(load);
});
const [ensureFleet, ensureAvatar, ensureTraffic, ensureWeather, ensureSubway, ensureQuests, ensureMobile, ensureRooftops, ensureRacing, ensureZones, ensureSearch, ensureCommunity] = ensFns;
const ensureLandmarks = once(() => (R.landmarks ? Promise.resolve(R.landmarks) : Promise.all([landmarkModule(), streamer.ensurePbrTextures()]).then(([{ landmarkSteps }]) => frameWork.run(landmarkSteps({ scene, renderer, focus: P, shadowMap: renderer.shadowMap, origin: O, heightAt: streamer.terrainHeightAt, hasTerrainAt: streamer.hasTerrainAt, coll, zeroHitch, pbrSource: streamer, onToast: toast, nearScale: () => isLow() ? .6 : 1, mergeParts: () => true })))).then(m => {
  R.landmarks = m; env?.syncLandmarks?.(); return R.landmarks.ensureNear(P);
}).then(() => (R.landmarks.update(P, camera, clock.elapsedTime), R.landmarks)));
// All callers wait for the same ready manager, including during prefetch.
// Disposing it while a request is in flight must not remove a newer one.
const ensureNpc = () => {
  if (!npcP) {
    const p = npcP = getLazy().then(L => L.npc(() => npcP === p));
    p.catch(e => {
      if (npcP === p) { disposeNpc(); console.warn('[npc]', e); }
    });
  }
  return npcP;
};
const openNpc = id => ensureNpc().then(n => n?.openDrawer(id)), disposeNpc = () => { R.npc?.dispose(); R.npc = npcP = null; };
const openSearch = q => ensureSearch().then(s => s.openModal(q)), searchTeleport = q => ensureSearch().then(s => s.teleportByInput(q));
const openCommunity = tab => ensureCommunity().then(c => c.openModal(tab));
const anyOpen = () => !!(R.community?.open || R.search?.open || subway.modalOpen || map.bigOpen || quests?.open || R.npc?.open || R.racing?.modalOpen || fleet.garageOpen || avatar.wardrobeOpen);
const ensureUi = once(() => import(/* @vite-ignore */ new URL('ui/menu.js', D.baseURI).href).then(m => (R.ui = m.createUi({ st, keys, env, map, toast, safeTeleport, nearestRoad: (x, z, r) => streamer.nearestRoad(x, z, r), toLL, toXZ, anyOpen, openSearch, P, snap: () => (renderer.render(scene, camera), renderer.domElement), getPerson: () => person }))));
// E 키 도시 상호작용: 번들 밖 모듈(public/interact), 시작 버튼 뒤 한 번 받음
const cityModule = modelModule('interact/city-interact.js');
// The street and phone can ask together while the module is cooling down.
// Share one retry instead of keeping their failed request for four seconds.
const ensureInteract = bufferedDecoder(() => cityModule().then(m => m.createCityInteract({
  st, keys, scene, streamer, env, getPerson, coll, heightAt, avatar: () => avatar, THREE, camera, velVec, toLL, toast, teleport, toXZ, quests: ensureQuests, subway: () => R.subway, traffic: () => R.traffic, npc: () => R.npc, weather: () => R.weather,
  guAt: (x, z) => detectSeoulDistrictStrict(...toLL(x, z))?.name, phone: () => window.__game.phone?.(),
})).then(i => (R.interact = i)));
// 차량 충돌, 탈취, 1인칭(C), 라디오(R): 번들 밖 모듈(public/carjack)
const ensureCj = once(() => import(/* @vite-ignore */ new URL('carjack/carjack.js', D.baseURI).href).then(m => (R.cj = m.createCarjack({ THREE, st, keys, camera, velVec, toast, getPerson, setMode, surfaceAt, coll }))));
// 서울 경제 시뮬레이션(산업, 임금, 가계, 실제 상점 매출, 물가): 번들 밖 모듈(public/economy)
// A later request can recover if the first economy download was interrupted.
let econRequest;
const ensureEcon = () => econRequest ||= import(/* @vite-ignore */ new URL('economy/economy.js', D.baseURI).href).then(m => m.createEconomy({ G: window.__game, toast, toLL, gu: (x, z) => detectSeoulDistrictStrict(...toLL(x, z)), region: (x, z) => streamer?.korea?.detectRegion?.(...toLL(x, z))?.sido })).catch(() => {
  econRequest = null;
  return null;
});

// 지방 도시 도착 배너,발견 목록,도장: 번들 밖 모듈(public/journey), 서울 밖에 처음 나갔을 때 한 번 받음
const ensureCity = once(() => {
  const requestedAt = performance.now();
  return import(/* @vite-ignore */ new URL('journey/city-discovery.js', D.baseURI).href).then(m => (R.city = m.createCityDiscovery({
    toast, toXZ, teleport: safeTeleport, G: window.__game, requestedAt,
    reward: (xp, won) => ensureQuests().then(q => q.addXp?.(xp, won)),
  }))).catch(() => {});
});

// 도시 뉴스,이벤트(축제, 명절, 정체, 사고, 특보): 번들 밖 모듈(public/news), G.news를 스스로 단다
const ensureNews = once(() => import(/* @vite-ignore */ new URL('news/news.js', D.baseURI).href).then(m => m.createNews({ G: window.__game, toast, toXZ, THREE })));
// 수영(한강, 호수, 바다): 번들 밖 모듈(public/swim), walking.js의 st.swim 고리를 단다
const ensureSwim = once(() => import(/* @vite-ignore */ new URL('swim/swim.js', D.baseURI).href).then(m => m.createSwim({ G: window.__game, toast, THREE })));

const pEns = [ensureLandmarks, ensureFleet, ensureAvatar, ensureTraffic, ensureWeather, ensureSubway, ensureQuests, ensureMobile, ensureZones];
const [landmarks, fleet, _av, traffic, weather, subway, quests, mobile, _zn] = UI.prx.map((s, i) => mkP(s, pEns[i]));
avatar = _av; zones = _zn;
const walking = createWalking(
  [coll, st, fleet, env, keys, velVec],
  [heightAt, surfaceAt, clampW, getPerson, toLL, toast, () => { vistaT = 6; }],
  UI,
);
const { updateWalk, getRoofProgress } = walking;
const ensureAll = () => Promise.all([
  ensureZones(), ensureFleet(), ensureAvatar(), ensureTraffic(), ensureRooftops(),
  ensureWeather(), ensureSubway(), ensureQuests(), ensureMobile(), ensureLandmarks(),
]);

const togglePhone = once(() => import(/* @vite-ignore */ new URL('phone/phone.js', D.baseURI).href).then(m => m.createPhone({ G: window.__game, assetUrl, THREE: { Group: THREE.Group, Mesh: THREE.Mesh, MeshStandardMaterial: THREE.MeshStandardMaterial, Vector3: THREE.Vector3, CylinderGeometry: THREE.CylinderGeometry, TorusGeometry: THREE.TorusGeometry, BoxGeometry: THREE.BoxGeometry }, toast, safeTeleport, toggleCar, ws: boot.worldStatic })));
// 처음 누른 순간부터 같은 폰을 올린다. 로드 중에 다시 누르면 열기만 취소한다.
const phoneT = () => {
  const ph = $('ph');
  if (ph.firstChild) return togglePhone().then(p => p.toggle());
  if (!ph.classList.toggle('pending')) return;
  return togglePhone().then(p => {
    if (ph.classList.contains('pending')) p.toggle(true);
  }, noop).finally(() => ph.classList.remove('pending'));
};
setTimeout(() => import(/* @vite-ignore */ new URL('phone/phone.js', D.baseURI).href).catch(() => {}), 2e4); // 미리 받아 두기
// 폰 위치판을 누르면 4초 동안 펼쳐 가까운 역, 모드, 해발을 보인다 (한 줄 카드의 세부 정보)
// 확장 직후 같은 프레임에 알림이 떠도 장소 카드의 실제 높이만큼 비워 둔다.
const hudBottom = () => {
  const h = $('hud');
  if (h.classList.contains('xp')) document.body.style.setProperty('--hudb', Math.ceil(h.getBoundingClientRect().bottom + 12) + 'px');
};
$('hud').onkeydown = e => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault(); e.stopPropagation(); $('hud').click();
  }
};
$('hud').onclick = () => {
  const h = $('hud'), expand = h.classList.toggle('xp');
  h.setAttribute('aria-expanded', expand);
  clearTimeout(h.xt);
  if (!expand) return;
  hudBottom();
  h.xt = setTimeout(() => {
    h.classList.remove('xp'); h.setAttribute('aria-expanded', 'false');
  }, $('hud-me') ? 9e3 : 5e3);
};
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(hudBottom).observe($('hud'));
map.onSearch = (q, pick) => ensureSearch().then(s => s.openModal(q, pick), () => pick?.(null));
$('menu-btn').onclick = $('mb-menu').onclick = e => { ensureUi().then(u => u.open()); e.currentTarget.blur(); };
$('mb-search').onclick = () => openSearch(); $('mb-phone').onclick = () => $('phone-btn')?.click();
const nearMap = modelModule('ui/near-map.js');
$('mini').onclick = e => {
  if (e.detail) e.currentTarget.blur();
  if (D.body.matches('.hm-in,.ci-inside,.metro-inside')) nearMap().then(m => m.openNearMap(st)).catch(e => console.warn('Near map', e));
  else map.toggleBig(st);
};
[openSearch, () => fleet.toggleGarage(), () => ensureRacing().then(r => r.toggleModal()), () => quests.toggle(), openNpc, () => openCommunity(), phoneT].forEach((fn, i) => { const b = $(UI.mBtn[i]); if (b) b.onclick = () => { fn(); b.blur(); }; });

const isCL = qP.get('touch') === '1' || (qP.get('touch') !== '0' && (forceLow || typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches));
// 터치 모듈이 늦게 와도 첫 화면부터 폰 배치(PC 메뉴 막대, 키 안내 숨김)로 (mobile.js가 다시 맞춘다)
if (isCL) D.body.classList.add('mb-touch', innerWidth > innerHeight && innerHeight <= 560 ? 'mb-land' : 'mb-port');
if (qP.get('npc') === '1') void ensureNpc(); else if (!isCL && qP.get('npc') !== '0') setTimeout(() => void ensureNpc(), 1500);
// [NSIM] 전국 NPC 서버 피드(docs/research/NATION-SIM-GPU.md), 기본 꺼짐: ?nationsim=<wss 주소 또는 1> 또는 localStorage 'nationsim'일 때만 번들 밖 public/nationsim/ 모듈을 받음(꺼져 있으면 요청, 연산 0)
{ let ns = qP.get('nationsim'); try { ns ??= localStorage.getItem('nationsim'); } catch {} if (ns && ns !== '0') import(/* @vite-ignore */ new URL('nationsim/nationsim-feed.js', document.baseURI).href).then(m => { R.nationsim = m.start({ wsUrl: /^wss?:/.test(ns) ? ns : '', staticBase: new URL('nationsim/tiles', document.baseURI).href, pack: 1, getPlayerXZ: () => [P.x, P.z] }); }).catch(() => {}); }
if (isCL) void ensureMobile();

// G는 어디서나 비행. 역 승강장 보기는 역 안내(클릭, 터치)나 E 메뉴에서
// 걷다가 G(K, 모바일 변신 버튼): 2초 변신 시네마틱 뒤 이륙. 연출 중 다시 누르거나 아무 키, 클릭이면 건너뛴다.
function startSuitCine() {
  fleet.stowParachute(true); st.modeAt = performance.now();
  suitCine.start(skins.suit, person, scene, person.position, st.yaw, () => { suitCine.launch(st.camDist); setMode('fly', true); st.flyVel.y = 24; });
  toast(tch() ? '🦾 변신! (화면을 누르면 건너뛰기)' : '🦾 변신! (아무 키나 누르면 건너뛰기)', true); // 30차: 누른 일의 답 (느린 폰에서 0.8초를 넘겨도 첫 안내 카드에 막히지 않게)
}
const triggerActionG = () => { if (st.metro||st.airRide) return; if (suitCine.on) return suitCine.skip(); if (st.mode === 'walk' && !traffic.riding) return startSuitCine();
  // 높이 떠 있으면 먼저 내려앉는다. 한 번 더 누르면 그 자리에서 벗는다
  if (st.mode === 'fly' && !settling && !standUp && st.flight.h > 2.5) { if (autoFly.on) stopAF(); settling = true; return toast('🛬 내려앉는 중, 한 번 더 누르면 바로 벗기', true); }
  setMode(st.mode === 'fly' ? 'walk' : 'fly'); };
const closeModals = all => {
  R.community?.open && R.community.close(); R.search?.open && R.search.close(); subway.modalOpen && subway.toggleModal(false);
  map.bigOpen && map.toggleBig(st); quests?.open && quests.toggle(false); R.npc?.open && R.npc.closeDrawer(); R.interact?.open && R.interact.close();
  if (all) { R.racing?.handleKey('Escape'); fleet.garageOpen && fleet.toggleGarage(false); avatar.wardrobeOpen && avatar.toggleWardrobe(false); }
  else if (R.racing?.modalOpen) R.racing.toggleModal(false);
};
function cruiseAction() {
  if (st.mode !== 'walk' || st.bike || traffic.riding || st.seat || anyOpen() || D.body.classList.contains('ui-modal')) return false;
  const used=R.hw?.ride?.use(st, ensureQuests, toast);
  if (used && trip.goal) trip.stop();
  return used;
}
// F and the touch button share the displayed offer. Only fall back to the vehicle shortcut when there is no offer.
const kH = [
  () => (R.npc?.open ? R.npc.closeDrawer() : cruiseAction() || R.interact?.use() || ensureNpc().then(n => n?.interactNearest())),
  () => { if (!exploration?.useNearby()) toggleCar(); }, () => traffic.toggleBusRide(),
  e => st.mode === 'fly' && !e?.shiftKey && !fleet.garageOpen && R.cj ? R.cj.setFp(!R.cj.fp) : fleet.toggleGarage() /* 날 때 C 는 하강이라 시점은 V 차고는 Shift+V */,
  () => ensureRacing().then(r => r.toggleModal()), () => subway.toggleModal(), () => quests.toggle(),
  e => !e?.shiftKey && !C.raceMode && weather.cycleWeather(), () => fleet.toggleSiren(), triggerActionG, e => !e?.shiftKey && map.toggleBig(st),
  e => (e.shiftKey ? avatar.toggleWardrobe() : swapSkin()), () => env.cycleTod(), () => env.toggleCutaway(),
  () => ensureUi().then(ui => ui.cycleQuality()), e => { e.preventDefault(); env.togglePerf(); },
  () => { const e = $(HP[6]).style; e.display = e.display === 'none' ? '' : 'none'; }, () => closeModals(1),
  () => { if (st.mode !== 'walk') return; if (fleet.paraOpen) fleet.stowParachute(); else ensureFleet().then(f => { if (!f.deployParachute(person)) toast(T[2]); }); },
  () => (R.community?.open ? R.community.close() : openCommunity()), phoneT,
];
const keyActions = Object.fromEntries(UI.kMap.map((k, i) => [k, kH[i]]));

addEventListener('keydown', e => {
  if (e.repeat || border.busy) return;
  if (st.metro && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName)) {
    if (/^Key[EF]$/.test(e.code)) { e.preventDefault(); st.metro.action(); return; }
    if (e.code === 'KeyV' && st.metro.ride) return st.metro.front();
    if (/^Key[GBKZ]$/.test(e.code)) return;
  }
  // 여정 모듈이 지금 맡은 키(물가의 Shift+K 등)는 본 게임 키로 쓰지 않음(src/key-claims.js)
  if (claimed(e)) return;
  // Some browsers deliver Escape to the game instead of releasing pointer lock themselves.
  if (e.code === 'Escape' && D.pointerLockElement === canvas) {
    e.stopImmediatePropagation();
    D.exitPointerLock();
    return;
  }
  if (suitCine.on && !/^(Shift|Control|Alt|Meta)/.test(e.code)) { suitCine.skip(); return; }
  if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) { if (e.code === 'Escape') { D.activeElement.blur(); closeModals(0); } return; }
  if ((e.key === '/' || e.code === 'Slash') && !(e.ctrlKey || e.metaKey || e.altKey)) { e.preventDefault(); map.bigOpen ? map.searchPlaces('') : openSearch(); return; }
  if (/^Key[EFG]$/.test(e.code) && D.body.classList.contains('ui-modal') && !R.npc?.open) return void ($('ph')?.classList.contains('on') && toast('📱 폰을 닫으면 (Esc) 차와 행동 키를 쓸 수 있어요')); // 창이 열려 있으면 세상 행동 키(E, F, G)는 무시, 폰이면 폰 알림 줄에 한 줄 안내
  if (trip.goal && /^(Key[WASD]|Arrow.+|Space|Escape)$/.test(e.code)) trip.stop();
  // 여객기 시점은 차와 같이 C. Shift(하강)를 누른 채로도 바뀐다. 승객일 때는 차고 대신 V 도 시점을 바꾼다
  if(st.airView && !e.metaKey && !e.ctrlKey && !e.altKey && (e.code==='KeyC' || (e.code==='KeyV' && st.airRide && !e.shiftKey))){
    e.preventDefault();if(!e.repeat)st.airView.next();return;
  }
  if(e.code==='KeyE' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && (st.airView||st.airCabin)?.act())return e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyR' && R.racing?.handleKey(e.code)) return;
  if (e.code === 'KeyR' && !e.shiftKey && st.mode === 'walk' && !C.raceMode && !D.body.classList.contains('ui-modal')) return void ($('car-btn') ? $('car-btn').click() : toggleCar()); // 25차 비평: 근처 행동과 상관없이 내 차 (위 막대 차 단추와 같은 길)
  if (e.code === 'Space' && st.mode === 'walk' && !st.onGround && !st.seat?.indoors && walking.coyoteT <= 0 && !fleet.paraOpen && st.vy < -2) fleet.deployParachute(person);
  if (e.code === 'KeyZ' && e.repeat) return;
  if (e.code === 'KeyZ' && !e.shiftKey && map.travelTarget()) return map.travel(map.travelTarget());
  if (e.code === 'KeyZ' && st.mode !== 'drive') toggleAutoFly(e.shiftKey); else keyActions[e.code]?.(e);
  // Z: 자동 주행(지도에서 목적지 선택, 이미 고른 목적지가 있으면 바로 출발), Shift+Z: 목적지 없이 도로 따라, 다시 Z: 해제
  if (e.code === 'KeyZ' && st.mode === 'drive' && !fleet.isAircraft && !fleet.isBoat) ensureTraffic().then(t => t.autopiloting || e.shiftKey || !map.pickDest ? t.autopilot() : map.dest ? t.autopilot(true, map.dest.x, map.dest.z) : map.pickDest('자동 주행 목적지').then(d => d && t.autopilot(true, d.x, d.z)));
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('pointerdown', () => suitCine.on && suitCine.skip(), true); // 화면 어디를 눌러도 변신 장면 건너뛰기 (터치)
addEventListener('keyup', e => keys.delete(e.code));

const canvas = renderer.domElement; let drag = null;
map.onOpen = () => { drag = null; keys.clear(); R.mobile?.clearVirtualInputs(); R.ui?.onMapOpen?.(); };
addEventListener('blur', () => { drag = null; keys.clear(); });
// Keep HUD controls reachable. Only a deliberate right click captures the cursor.
canvas.oncontextmenu = e => e.preventDefault();
canvas.onmousedown = e => {
  if (!e.button) drag = e;
  if (e.button !== 2 || tch() || anyOpen()) return;
  if (D.pointerLockElement) D.exitPointerLock();
  else canvas.requestPointerLock?.()?.catch?.(() => toast('화면을 드래그해서 둘러보세요.'));
};
addEventListener('mouseup', () => { drag = null; });
addEventListener('mousemove', e => {
  let dx = e.movementX, dy = e.movementY;
  if (D.pointerLockElement !== canvas) {
    if (!drag || !(e.buttons & 1)) return;
    dx = e.clientX - drag.clientX; dy = e.clientY - drag.clientY; drag = e;
  }
  if (!dx && !dy) return;
  const k = .0025 * (st.sens || 1); st.camYaw -= dx * k; st.camPitch = Mn(1.45, Mx(st.hallEye?-1.53:-.6, st.camPitch + dy * k * (st.invY ? -1 : 1))); st.lastMouse = performance.now();
});
D.addEventListener('pointerlockchange', () => { drag = null; $(HP[7]).style.display = D.pointerLockElement ? 'block' : 'none'; });
// 끝까지 확대하면 1인칭(carjack/carjack.js zoom). 폰의 두 손가락(mobile.js)도 같은 길이다
st.zoom = f => { if (!R.cj?.zoom(f)) st.camDist = Mn(st.mode === 'walk' ? 40 : 120, Mx(2.5, st.camDist * f)); };
canvas.addEventListener('wheel', e => { if (e.deltaY) st.zoom(e.deltaY > 0 ? 1.12 : .89); }, { passive: true });

// 알림은 줄을 서서 하나씩 (같은 말은 한 번, 4개까지, 15초 지난 것은 버림). 기다리는 알림이 있으면 1.5초, 없으면 2.2초.
// 누른 일의 답(단추를 누르고 0.8초 안의 알림)과 📍 도착 알림은 앞줄로 가고, 보이던 알림은 1.2초 보인 뒤에 넘긴다.
// 보상과 긴 안내는 길이만큼 읽을 시간 (2.2초 이상, 14자에 1초, 5차 비평: 67자가 1.5초).
// 폰이나 메뉴가 열려 있으면 그 안의 알림 줄에, 터치에서 지도 같은 다른 창이나 권능 카드가 떠 있으면 닫힐 때까지 기다린다.
// 권능 카드에 가린 알림은 보상과 답만 다시 줄 맨 앞에 (지난 상태 안내 "변신! 건너뛰기"는 버림, 5차 비평)
import(/* @vite-ignore */ new URL('ui/messages.js', D.baseURI).href).then(m => m.installMessages()).catch(() => {});
const toastQ = []; let toastT = 0, toastCur = '', toastPri = 0, toastRq = 0, toastHud = 0, toastEl, toastIn = 0, toastAt = 0, toastEnd = 0;
const STALE = /건너뛰기/, REWARD = /XP|\d원|🎉|🏆|🗺️|🎁|💰/;
addEventListener('pointerdown', e => { if (e.target.closest?.('button, a, input, select, label, [role=button], [data-a], [data-k]') && !e.target.closest('#mb-stickzone, #mb-look-zone, #mb-stick')) toastIn = performance.now(); }, true); // 스틱과 화면 끌기는 누른 일이 아님
addEventListener('keydown', e => { if (!e.repeat && !/^(Key[WASDQ]|Arrow|Shift|Space|Control|Alt)/.test(e.code)) toastIn = performance.now(); }, true);
// 20차 비평: 폰에서 같은 알림('하루를 마쳤어요', 안내, '+10 XP')이 10~15초 사이로 두 번 떴다. 다 보인 같은 말은 20초 안에 다시 띄우지 않는다
const toastSeen = new Map();
function toast(msg, pri) {
  // Reading a sign is an explicit request, even for a line read recently.
  // Keep suppressing duplicates that are still on screen or in the queue.
  const read = pri === 'read';
  if (!msg || globalThis.__skipQuiet || msg === toastCur || toastQ.some(q => q[0] === msg) || !read && performance.now() - (toastSeen.get(msg) ?? -1e9) < 2e4) return;
  if (read) pri = true;
  const press = performance.now() - toastIn < 800;
  if (globalThis.__koopMsg?.gate(msg, pri, press || /^(📍|⏩)/u.test(msg)) === false) return; // 받는 정도(public/ui/messages.js, 설정의 알림)
  if (msg[0] === '⏩') for (let i = toastQ.length; i--;) if (toastQ[i][0][0] === '⏩') toastQ.splice(i, 1); // 21차: 시계를 또 앞당기면 앞의 요약은 지난 것
  pri = msg.startsWith('📍') ? 2 : +(pri === true || msg[0] === '⏩' || press); // 23차: 앞당긴 하루 요약은 누른 일의 답 (폰에서 아침 알림들에 밀려 사라졌다) // 2: 도착한 곳, 1: 누른 일의 답, 0: 보통
  toastQ.splice(pri > 1 ? 0 : pri ? toastQ.filter(q => q[2]).length : toastQ.length, 0, [msg, performance.now(), pri]);
  if (toastQ.length > 4) { const i = toastQ.findIndex(q => !q[2]); toastQ.splice(i < 0 ? 4 : i, 1); }
  if (!toastT) toastNext(1);
  else if (toastCur && pri > toastPri) { clearTimeout(toastT); const w = (toastPri || REWARD.test(toastCur) || toastCur.startsWith('📍') ? 1200 : 500) - (performance.now() - toastAt); toastEnd = toastAt + Mx(w, 0) - 400; toastT = w > 0 ? setTimeout(toastNext, w, 1) : (toastNext(1), toastT); }
}
function toastNext(cut) {
  const b = D.body.classList, ph = D.querySelector('#ph.on .ph-nt, #ui-menu.open .ui-nt, #sw-srch.open .sw-notice');
  if (toastCur && toastHud && !cut && !toastRq && $('god-wake')?.classList.contains('on') && performance.now() - Mx(toastAt, window.__godWakeAt || 0) > (toastEnd - toastAt) / 2 && (toastPri || REWARD.test(toastCur)) && !STALE.test(toastCur)) toastQ.unshift([toastCur, performance.now(), toastPri, 1]); // 21차: 카드가 정말 떠서 읽을 시간 절반 넘게 가렸을 때만, 한 번만 다시
  if (toastEl) { const e = toastEl; e.style.opacity = 0; setTimeout(() => e.style.opacity < 1 && (e.textContent = ''), 450); } // 21차: 숨은 알림에 지난 글이 남아 다시 보이지 않게
  toastT = 0; toastCur = '';
  for (let i = toastQ.length; i--;) if (performance.now() - toastQ[i][1] > 15e3 || !suitCine.on && STALE.test(toastQ[i][0])) toastQ.splice(i, 1);
  if (!toastQ.length) return;
  // A paused first walk keeps its step while a ride explains the controls.
  const coach = $('ui-coach');
  if (!ph && !toastQ[0][2] && !REWARD.test(toastQ[0][0]) && coach?.classList.contains('open') && coach.style.display !== 'none')
    return void (toastT = setTimeout(toastNext, 500));
  if (!ph && (ldEl.style.display !== 'none' || b.contains('ui-modal') && b.contains('mb-touch') || D.querySelector('#room-transition, #god-wake, #life-win.on, #npc-drawer.open, #quest-modal[style*="flex"], body.map-open'))) return void (toastT = setTimeout(toastNext, 500));
  toastEl = ph || $(HP[8]); if (!toastEl) return;
  const q = toastQ.shift(); toastSeen.set(q[0], performance.now()); if (toastSeen.size > 60) toastSeen.delete(toastSeen.keys().next().value); toastCur = q[0]; const ln = globalThis.__koopMsg?.line?.(toastEl, q[0], !ph); if (!ln) toastEl.textContent = q[0]; toastPri = q[2]; toastRq = q[3]; toastHud = !ph; toastEl.style.opacity = 1; toastAt = performance.now();
  const rd = REWARD.test(q[0]) || q[0].length > 40 ? Mn(6500, Mx(2200, q[0].length / 14 * 1e3)) : 0; // 보상과 긴 안내: 읽을 시간
  const ms = ln || Mx(rd, toastQ.length ? 1500 : 2200); toastEnd = toastAt + ms; toastT = setTimeout(toastNext, ms);
}

const dock = $('keys');
function syncDock() {
  const mode = st.mode === 'drive' && fleet.isAircraft ? 'air' : st.mode === 'drive' && fleet.isBoat ? 'boat' : traffic.riding ? 'ride' : st.mode;
  if (dock.dataset.mode !== mode) dock.dataset.mode = mode;
}
function setMode(m, launching = false) {
  if (m === st.mode) return;
  settling = standUp = false;
  R.hw?.ride?.release(st);
  st.modeAt = performance.now(); // 성격 질문 카드(public/god/me.js)가 모드를 바꾼 뒤 20초 쉬고, 떠 있던 카드는 닫는다
  if (autoFly.on) stopAF();
  if (m !== 'walk') { fleet.stowParachute(true); traffic.toggleBusRide(true); }
  let bailed = false;
  if (st.mode === 'drive') {
    bailed = fleet.dismount() && m === 'walk';
    if (m !== 'drive' && Ma(camera.fov - 65) > 1e-3) { camera.fov = 65; upCam(); }
  }
  if (STALE.test(toastCur)) { clearTimeout(toastT); toastNext(1); } // 변신이 끝나면 '건너뛰기' 안내는 바로 내린다
  if (m === 'fly') { suitUp(true); flightFx?.burst(P); st.flyVel.set(0, launching ? 0 : 14, 0); if (st.flight) st.flight.clear = 0; st.camDist = Mx(st.camDist, 7.2); const ft = tch() ? UI.tc[1] : T[3]; toast('🦾 슈트 변신! ' + (window.__i18n?.tr(ft) ?? ft).replace(/^\S+ /, '')); } // 영어 화면: 키가 이모지까지 맞아야 하므로 떼기 전에 번역
  else if (st.mode === 'fly') { suitUp(false); flightFx?.feel.stop(); }
  if (m === 'walk') { st.camDist = 7; if (st.onGround) st.vy = 0; if (bailed) fleet.deployParachute(person, true); else if (st.mode === 'fly') toast('🚶 변신 해제, 다시 걷기'); }
  if (m === 'drive') fleet.setupDriver(tch(),R.mobile?.elements.drive.wheelHint);
  st.mode = m;
  if (m !== 'walk') st.swim?.(0); // walking steps the swimmer, so leaving the water in the suit or a car ends the swim here
  syncDock();
  const [ml, mc] = UI.m[m === 'walk' ? 0 : m === 'fly' ? 3 : fleet.isAircraft ? 2 : 1], me = $(HP[9]);
  me.textContent = ml; me.style.background = mc; $(HP[10]).style.display = m === 'walk' ? 'none' : 'block'; person.visible = m !== 'drive';
}

function toggleCar(force = false) {
  if (st.seat?.reservesKey) return; // The ride can start while the fleet loads.
  if(st.airRide)return st.airRide.leave();
  if (st.metro) return st.metro.action();
  if (!force && !coll.airport?.inside && R.cj?.f()) return;
  // 30차 비평: 폰은 차 모듈을 처음 받는 동안 20초 넘게 글이 없었다. 바로 '부르는 중', 부른 알림도 누른 일의 답으로
  if (!R.fleet) { if (!force) toast('🚙 차를 부르는 중이에요...', true); ensureFleet().then(() => toggleCar(force)); return; }
  fleet.board(force, streamer.nearestRoad, setMode, m => toast(m, true));
}

const syncP = () => { person.position.copy(P); updateCamera(1 / 60); };
const border = regionTravel(streamer, () => {
  keys.clear(); velVec.set(0, 0, 0); st.flyVel.set(0, 0, 0); C.speed = 0;
}, toast);
// Terrain for an earlier choice can arrive after the player picked another place.
let changingWorld = false, travelId = 0;
// A phone ride may end while waiting for tiles, even without another teleport.
const tripEnded = (id, options) => id !== travelId || options?.signal?.aborted;
async function teleport(x, z, prepared = false, options) {
  if (options?.signal?.aborted || prepared !== true && (border.busy || changingWorld)) return false;
  const id = prepared === true ? travelId : ++travelId;
  if (prepared !== true && border.needed(x,z)) {
    if (!await border.travel(x,z) || tripEnded(id, options)) return false;
  }
  // A new train or destination may have replaced the one that requested the jump.
  if (options?.beforeRelease?.() === false) return false;
  st.metro?.cancel();
  R.hw?.ride?.release(st);
  trip.stop();
  if (autoFly.on) stopAF();
  st.flyVel.set(0, 0, 0);
  if (st.mode !== 'fly' && !inCore(x, z)) {
    if (prepared !== true && !streamer.groundReady(x, z)) {
      await streamer.ensureArrivalGround(x, z).catch(e => console.warn('[arrival ground]', e));
      if (tripEnded(id, options)) return false;
    }
    const floor = scene.userData.prepareCoast?.(x, z, () => !tripEnded(id, options));
    if (floor) {
      await floor;
      if (tripEnded(id, options)) return false;
    }
  }
  const skyline = R.landmarks?.prepareFar?.(x, z);
  if (skyline) {
    await skyline;
    if (tripEnded(id, options)) return false;
  }
  // The caller can still refuse after terrain loads, before the travel marker or fare changes.
  if (options?.beforeMove?.() === false) return false;
  // A walking surface may stream in after snapY. Keep the exact requested
  // point on this trip so a late deck can tell an arrival from a swimmer.
  st.tpFrom = [P.x, P.z, performance.now(), options?.search ? 'search' : options?.spawn ? 'spawn' : 'travel', x, z];
  if (st.mode === 'drive') setMode('walk');
  fleet.stowParachute(true);
  if (Mh(x - P.x, z - P.z) > 1800) { warmFrames.rearm(6); streamer.preempt(x, z); window.__game?.frameGuard?.rest(12); }
  const snapY = () => { settleArrival(coll, P, surfaceAt); if (st.mode === 'fly') P.y += 40; };
  P.set(x, 0, z); snapY(); st.vy = 0; velVec.set(0, 0, 0); syncP();
  options?.onMove?.(); // The position has changed. Arrival scenery can still be cancelled.
  R.npc?.onTeleport?.(P);
  streamer.update(P, null, true, camera); zones.update(P); traffic.onTeleport(P, 1); quests?.onTeleport?.(P); subway.refreshHeights?.(P);
  snapY(); syncP(); updateHud(1);
  await ensureZones();
  if (tripEnded(id, options)) return false;
  if (zones?.ensureAt && zones?.activeAt?.(x, z)) {
    await zones.ensureAt(x, z);
    if (tripEnded(id, options)) return false;
    P.y = surfaceAt(P.x, P.z) + (st.mode === 'fly' ? 40 : 0); syncP();
  }
  await ensureLandmarks();
  if (tripEnded(id, options)) return false;
  await R.landmarks?.ensureNear?.(P, true);
  if (tripEnded(id, options)) return false;
  landmarks.update(P, camera, clock.elapsedTime, true);
  if (prepared && st.mode === 'walk') snapY();
  updateHud(1); map.drawMini(st, camera, true);
}
// A place that is not on screen yet takes seconds to stream. Show how far along it is instead of a frozen street and then
// a half built one (public/ui/arrive.js). Streets that already stand around the player need no screen.
let arrive;
const arriving = import(/* @vite-ignore */ new URL('ui/arrive.js', D.baseURI).href).then(m => { arrive = m; }).catch(e => console.warn('[arrive]', e));
const stage = () => [...streetProps, R.busStops, R.rooftops];
async function safeTeleport(x, z, label, lat, lon, options) {
  if (border.busy || changingWorld || options?.signal?.aborted) return false;
  const go = onP => land(x, z, label, options, onP);
  const covered = arrive && !options?.spawn && ldEl.style.display === 'none' && !D.hidden && !window.__loopHook && !st.metro && !photo
    && !streamer.signState(Math.floor(x / 500), Math.floor(z / 500)) && !border.needed(x, z);
  if (await (covered ? arrive.travel(G, label, go, { props: stage, signal: options?.signal, off() { if (!border.busy) { travelId++; changingWorld = false; } } }) : go()) === false || options?.signal?.aborted) return false;
  // The named map and search pins use the same on-site action as Activities.
  if (!options?.spawn && st.mode === 'walk' && /죽도|아리힐스|병방치|산천어/.test(label || '')) {
    const from = st.tpFrom;
    import(/* @vite-ignore */ new URL('ui/activity-arrival.js', D.baseURI).href)
      .then(m => m.atLandmark(G, label, from, toXZ)).catch(e => console.warn('[activity]', e));
  }
  toast(HP[3] + (label?.replace(/,(?=\S)/g, ', ') || $(HP[12])?.textContent || T[27])); // 📍로 시작해 줄 맨 앞에 선다. 좌표 숫자는 알림에 쓰지 않는다. 두 곳을 묶은 이름('A,B')은 쉼표 뒤를 띄운다 (23차)
}
async function land(x, z, label, options, onP) {
  if (border.busy || changingWorld || options?.signal?.aborted) return false;
  const id = ++travelId;
  tmp.set(x, 0, z); clampW(tmp);
  streetProps.preload?.(tmp); // Fetch regional layers alongside destination terrain.
  let tx = tmp.x, tz = tmp.z;
  // A frame at the old position can evict the destination's walking
  // surfaces during ensureInitial, even on a jump between two KP sites.
  const transition = border.needed(tx,tz);
  changingWorld = transition || !!streamer.korea?.north;
  try {
    if (transition && !await border.travel(tx,tz,options?.spawn)) return false;
    if (tripEnded(id, options)) return false;
    if (options?.approach && st.mode !== 'fly') {
      const view = streamer.korea?.north?.view(label,tx,tz);
      if (view) {
        [tx, tz, st.camYaw, st.camPitch] = view;
        st.yaw = st.camYaw - PI;
      }
    }
    // The crossing already prepared the exact destination. A guide may
    // still have moved the landing point to a different street.
    if (!inCore(tx, tz) && !(transition && streamer.korea?.north && tx === x && tz === z))
      await streamer.ensureInitial(tx, tz, onP);
    if (tripEnded(id, options)) return false;
    if (await teleport(tx, tz, true, options) === false) return false;
    if (tripEnded(id, options)) return false;
  } finally {
    if (id === travelId) changingWorld = false;
  }
  if (st.mode !== 'fly') {
    // A landmark's walls are here before the chunk that holds its streets. Wait for the streets instead of standing on its roof.
    let [g, roof] = arrivalLevels(coll, P, surfaceAt);
    if (roof > g + .5 && !streamer.nearestRoad(P.x, P.z, 55)) {
      await streamer.ensureInitial(P.x, P.z);
      if (tripEnded(id, options)) return false;
      [g, roof] = arrivalLevels(coll, P, surfaceAt);
    }
    if (roof > g + .5) { const r = streamer.nearestRoad(P.x, P.z, 55); if (r) P.set(r.x, surfaceAt(r.x, r.z), r.z); else P.y = roof; }
    else {
      P.y = g;
      // A closed courtyard has no way out on foot: arrive on the nearest street instead.
      const r = coverAt(P.x, P.z) !== 3 && !canLeave(coll, P, surfaceAt) && streamer.nearestRoad(P.x, P.z, 80);
      if (r) P.set(r.x, surfaceAt(r.x, r.z), r.z);
    }
    if (coverAt(P.x, P.z) === 3 && P.y < 4.2) P.y = 4.2;
    syncP();
  }
}
map.suggest = q => ensureSearch().then(s => s.suggest(q)).catch(() => []);
map.preview = (...args) => ensureUi().then(ui => ui.preview(...args));
map.onPick = async (x, z, label, row) => {
  // Players choose a destination and can jump from its card (public/ui/map-place.js mp-warp). One press that jumps at once stays for development: set __koopTeleport in the console.
  if (!globalThis.__koopTeleport) return void hud?.then(() => window.__game.screens?.place.choose(x, z, label));
  // Suggestion rows come from the already loaded search manager.
  const visit = row && (() => R.search.visit(row));
  map.toggleBig();
  try {
    if (visit) return await visit();
    // A canvas click moves first. Loading recents must never delay arrival.
    if (await safeTeleport(x, z, label) !== false)
      ensureSearch().then(s => s.rememberPoint(x, z, label)).catch(() => {});
  } catch {
    toast('순간이동에 실패했어요. 다시 시도해 주세요.', true);
  }
};

// 예전 오른쪽 위 '서울 전역 바로 가기' 목록은 화면에서 뺐다(기획 결정). 같은 곳은 검색(/)과 지도에서 찾는다
map.regionSpots = UI.krJ.map(([label, lat, lon]) => [label, ...toXZ(lat, lon)]);
window.__jumpSpots = [
  ...(boot.worldStatic.jumpSpots || []).map(([label, name, lon, lat, ...view]) => { const p = name ? manifest.places.find(q => q.name === name) : null; return name && !p ? null : [label, ...(p ? [p.x, p.z] : toXZ(lat, lon)), ...view]; }).filter(Boolean),
  ...map.regionSpots,
];

// 자동 비행(Z): 공용 목적지 선택(큰 지도)으로 고른 곳까지 이륙, 순항, 착륙. 다시 Z나 수동 조작으로 해제.
map.mission = () => R.quests?.activeMission;
const trip = taskTravel(map,st,{
  fly:autoFly, stopFly:() => stopAF(), takeoff:() => setMode('fly'),
  traffic:() => R.traffic, loadTraffic:ensureTraffic, aircraft:() => fleet.isAircraft,
  walker:async () => (await import(/* @vite-ignore */ new URL('nav/nav.js', D.baseURI).href)).walker(window.__game),
  interrupted:() => D.hidden || D.body.classList.contains('ui-modal') || R.mobile?.moveVector.mag,
  driveError:() => toast('자동 주행을 시작하지 못했어요.'),
  fallback:() => toast('걸어서 갈 수 없어 자동 비행으로 전환합니다'),
});
addEventListener('blur', trip.stop);
const flyBadge = t => { $(HP[9]).textContent = t; }, stopAF = () => { tour = []; if (!autoFly.dest?.task) map.clearDest(); autoFly.stop(); flyBadge(UI.m[3][0]); };
// Shift+Z: 명소 투어. 가까운 명소부터 서로 700m 이상 떨어진 6곳을 이어서 내리지 않고 지나가며 둘러본다.
let tour = [], tourN = 0;
function toggleAutoFly(tr) {
  if (autoFly.on) { stopAF(); toast('🛑 자동 비행 해제'); return; }
  if (tr) {
    let pool = SEOUL_HERO_LANDMARKS.filter(l => !l.annex).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { x, z, label: l.name, pass: 1 }; }), cx = P.x, cz = P.z;
    tour = [];
    while (tour.length < 6 && pool.length) { pool.sort((a, b) => Mh(a.x - cx, a.z - cz) - Mh(b.x - cx, b.z - cz)); const n = pool.shift(); if (Mh(n.x - cx, n.z - cz) < 6e3) { tour.push(n); cx = n.x; cz = n.z; pool = pool.filter(q => Mh(q.x - cx, q.z - cz) > 700); } else break; }
    if (!tour.length) return toast('근처 6km 안에 명소가 없어요');
    tourN = tour.length; if (st.mode !== 'fly') setMode('fly'); nextTour(); return;
  }
  map.pickDest('자동 비행 목적지').then(flyTo);
}
function flyTo(d) {
  if (!d) return;
  if (st.mode !== 'fly') setMode('fly');
  map.dest = d;
  autoFly.start(d); toast('🚀 자동 비행 시작' + (d.label ? ': ' + d.label : ''));
}
function nextTour() { const d = tour.shift(); map.dest = d; autoFly.start(d); toast(`🗺 명소 투어 ${tourN - tour.length}/${tourN}: ${d.label}`); }
const advanceFlight = createFlightStep(st, velVec, coll, heightAt, coverAt, surfaceAt, clampW);
let machN = 0, settling = false, standUp = false;
function updateFly(dt) {
  const feel = flightFx?.feel;
  if (standUp) { if (feel.rise(person, st, dt) > 0) return; return setMode('walk'); }
  const input = axes(keys), mb = R.mobile?.moveVector;
  if (mb?.mag) { // 스틱은 기울인 만큼. 옆으로만 밀면 빠를 때는 선회
    input[0] = Ma(mb.fwd) < .3 ? (mb.mag > .3 && st.flyVel.length() > 14 ? .01 : 0) : mb.fwd; input[1] = Ma(mb.side) < .12 ? 0 : mb.side;
  }
  const manual = input[0] || input[1] || input[3];
  if (settling && manual) settling = false;
  if (settling) { input[0] = Mh(st.flyVel.x, st.flyVel.z) > 13 ? -1 : 0; input[3] = input[0] ? 0 : -1; input[2] = st.flight.h > 150; }
  const agl = P.y - heightAt(P.x, P.z), mn = st.flyVel.length() / 340 | 0;
  if (mn > machN && mn > 1) toast(`🚀 마하 ${mn}! 고도 ${Mr(agl)}m`, 'tip'); machN = mn;
  if (autoFly.on && manual) { stopAF(); toast('🕹 수동 비행'); }
  const x = P.x, z = P.z, frame = advanceFlight(dt, input, agl, autoFly);
  const run = feel?.step(dt, st, coll, weather.liveData);
  if (run) toast(`🌬 건물 스치기 ${run}번 연속!`, 'tip');
  if (frame.arrived) { if (autoFly.dest.pass) { if (tour.length) nextTour(); else { stopAF(); toast('🏁 명소 투어 끝! 그대로 떠 있어요'); } return; } const l = autoFly.dest.label; stopAF(); setMode('walk'); trip.landed(); toast('🛬 도착' + (l ? ': ' + l : '')); return; }
  if (autoFly.on) {
    const d = autoFly.dest; flyBadge('자동 ' + (Mh(d.x - x, d.z - z) / 1e3).toFixed(1) + 'km');
  }
  if (frame.land !== null) {
    const hold = feel?.land(st), v = st.flyVel, over = frame.run > 3 && !hold;
    st.coast = over ? { x: v.x, z: v.z } : null;
    if (hold) { standUp = true; v.set(0, 0, 0); velVec.set(0, 0, 0); feel.rise(person, st, 0); } else setMode('walk');
    if (frame.land > 3) toast('🏙 옥상 착지! 높이 ' + Mr(frame.land) + 'm');
    return;
  }
  skimY = frame.skim;
  if (skimY != null && (skimT -= dt) < 0) { skimT = 25; toast('🌊 수면 스치기! 물보라를 일으키며 날아요', 'tip'); }
  if (feel) feel.pose(person, st, dt); else { person.position.copy(P); person.rotation.set(0, st.yaw, 0); person.rotateX(frame.tilt); }
  setThrust(person, frame.thrust, performance.now() / 1e3); $(HP[15]).textContent = Mr(st.flyVel.length() * 3.6);
}

const shot = (...a) => getLazy().then(L => L.shot(...a));
function endShot() { photo = null; if (Ma(camera.fov - 65) > 1e-3) { camera.fov = 65; upCam(); } person.visible = st.mode !== 'drive'; zeroHitch.updateLabels(labels, camera, false, 10, st.mode === 'fly'); }

// 비행 중에는 발밑 지면을 기준으로 삼아 시선 방향과 카메라 거리가 바뀌어도 같은 그림자를 쓴다.
let shS = 0;
const [palaceX, palaceZ] = toXZ(37.574,126.983);
const upSun = (x, y, z) => {
  const g = heightAt(x, z), alt = Mx(0, y - g), S = st.hallEye ? 26 : (st.mode==='walk' && alt<12 && Math.abs(x-palaceX)<1750 && Math.abs(z-palaceZ)<1550) ? 69 : shadowSpan(alt, shS), c = sun.shadow.camera;
  if (S !== shS) { shS = S; c.left = c.bottom = -S; c.right = c.top = S; c.far = 900 + 2 * S; c.updateProjectionMatrix(); sun.shadow.normalBias = st.hallEye ? .018 : S===69 ? .048 : .105 * Mx(1, S / 280);
    sun.shadow.bias=st.hallEye ? -.000025 : S===69 ? -.000075 : -.00016; }
  placeSun(sun, sunDir, x, y, z, g, alt, S, st.mode === 'fly');
  farShadow?.update(x, g, z, alt, sunDir);
};
const updateNightRoads = nightRoads(scene, async cancelled => {
  const { flightLights } = await modelModule('app-ext/flight-lights.js')();
  if (!cancelled()) return flightLights(manifest.mapRoads, heightAt, coverAt, nightUniform, { value: 0 }, { THREE, bridgeSurfaceAt, cancelled });
});
let cityBlocks, loadingBlocks;
// Depth is finest just behind the near plane. At 30 cm two surfaces 2 km away have to lie a metre apart to keep their order, so bridges,
// lane paint and tower walls flickered in flight. In open air the plane moves out to 2.4 m, in steps so that it rarely changes.
// Below 30 m trees, poles and wires are close. 2.5: the corners of a wide picture reach that much further than its middle.
let airNear = CAMERA_NEAR;
const flyNear = h => {
  if (st.mode !== 'fly' || photo || suitCine.on) return airNear = CAMERA_NEAR;
  const room = Mn(h - 30, camera.position.distanceTo(P) - 4) / 2.5;
  const open = room > CAMERA_NEAR ? Mn(room, coll.viewRoom(camera.position) / 2.5) : 0;
  while (airNear > CAMERA_NEAR && airNear > open) airNear /= 2;
  while (airNear < 2 && airNear * 2.5 < open) airNear *= 2;
  return airNear;
};
const upFog = h => {
  const near = st.airView?.inside && !photo ? .035 : st.hallEye || coll.solids?.tight && st.mode === 'walk' ? .08 : streamer?.archNear(camera, flyNear(h)) ?? CAMERA_NEAR;
  if (camera.near !== near) { camera.near = near; upCam(); }
  const alt = Mx(0, h); scene.fog.near = (env?.fogNear ?? 260) + alt * 2.5; scene.fog.far = (env?.fogFar ?? 5800) + alt * 6; env?.setAltitude(alt);
  const light = nightUniform.value;
  const distance = Mx(Ma(camera.position.x), Ma(camera.position.z)), overSeoul = distance < 24000;
  if (manifest?.mapRoads) updateNightRoads(distance, alt, light);
  if (!loadingBlocks && overSeoul && light > .44 && alt > 60 && streamer?.hlod) {
    loadingBlocks = Promise.all([modelModule('app-ext/night-buildings.js')(), getJ(assetUrl('data/seoul-night-buildings.bin'), 'arrayBuffer')])
      .then(([m, buf]) => { cityBlocks = m.nightBuildings(scene, streamer.hlod, buf, heightAt, { THREE, planes, inSphere, ROOF_PALETTE, CHUNK_SIZE }); })
      .catch(e => console.warn('Seoul night buildings', e));
  }
  cityBlocks?.update(camera.position, overSeoul && light > .44 && alt > 80);
  const tf = Mx(24e3, alt * 10); if (Ma(camera.far - tf) > 25) { camera.far = tf; upCam(); }
};
let vistaT = 0, camSY = NaN;
let hallPerson;
function updateCamera(dt) {
  if(st.mode!=='walk'||traffic.riding||st.seat||st.bike||suitCine.on)leaveHall(st);
  if(hallPerson&&(!st.hallEye||hallPerson!==person)){
    hallPerson.visible=st.mode!=='drive'&&!photo;hallPerson=null;
    st.camPitch=Mx(-.6,st.camPitch);
  }
  if(st.hallEye&&!photo){hallPerson=person;person.visible=false;}
  if (photo) {
    const y = heightAt(photo.x, photo.z) + photo.eye, fx = Ms(photo.h) * Mc(photo.p), fy = Ms(photo.p), fz = -Mc(photo.h) * Mc(photo.p);
    camera.position.set(photo.x, y, photo.z); camera.lookAt(photo.x + fx, y + fy, photo.z + fz);
    sky.position.set(photo.x, 0, photo.z); upSun(photo.x, y, photo.z); upFog(photo.eye); return;
  }
  const drv = st.mode === 'drive' && !fleet.isAircraft;
  if (!st.airView?.inside && st.mode === 'drive' && performance.now() - st.lastMouse > 1200) {
    const d = (drv ? fleet.view.yaw : C.yaw) - st.camYaw;
    st.camYaw += Mat(Ms(d), Mc(d)) * Mn(1, dt * (drv ? fleet.view.rate : 2.5));
    st.camPitch += (.22 + (drv ? THREE.MathUtils.clamp(-(C.pitch || 0) * .45, -.08, .1) : 0) - st.camPitch) * Mn(1, dt * 2.2);
  }
  const spr = st.mode === 'walk' && axes(keys)[2] && velVec.lengthSq() > 9;
  const tf = drv ? fleet.view.fov : spr ? 69.5 : st.mode === 'fly' && !photo ? 65 + Mn(1, Mx(0, (st.flyVel.length() - 40) / (FLY_MAX - 40))) * 17 : 65; // 비행 속도감: 1000km/h에서 시야각 82도
  if (Ma(camera.fov - tf) > .02) { camera.fov += (tf - camera.fov) * Mn(1, dt * (drv ? 4.5 : 7)); upCam(); }
  else if (camera.fov !== tf) { camera.fov = tf; upCam(); }
  if (vistaT > 0) { vistaT = UI.mvK.some(k => keys.has(k)) ? 0 : vistaT - dt; st.camYaw += dt * PI / 3; }
  const tgt = tmp.copy(P), rawY = P.y + (st.mode === 'drive' ? 1.8 : st.seat?.focusY ?? suitCine.focusY);
  tgt.y = camSY = drv && Number.isFinite(camSY) && Ma(rawY - camSY) < 12 ? camSY + (rawY - camSY) * Mn(1, dt * 11) : rawY;
  const rd = traffic.riding, pt = rd ? Mx(st.camPitch, .4) : st.camPitch, d = rd ? Mx(st.camDist, 15) : suitCine.distance(st, dt) + (drv ? fleet.view.pull : 0), cp = Mc(pt); // 21차: 버스에 탄 동안은 지붕 위 뒤에서
  camera.position.set(tgt.x + Ms(st.camYaw) * cp * d, tgt.y + Ms(pt) * d, tgt.z + Mc(st.camYaw) * cp * d);
  camera.position.y = Mx(camera.position.y, surfaceAt(camera.position.x, camera.position.z, P.y, 1.5) + .8, st.camFloor ?? -1e9);
  if (drv) R.tunnels?.fitCamera?.(camera.position, tgt, sampleTerrainPair);
  else if (st.mode === 'walk' && !traffic.riding && !suitCine.on) R.walkCam?.(camera.position, tgt, dt, R.busStops?.stops);
  if(st.hallEye){
    camera.position.copy(P);
    const seat=st.airCabin?.mine;
    if(seat){camera.position.x-=Ms(st.yaw)*seat.cls.eye[1];camera.position.z-=Mc(st.yaw)*seat.cls.eye[1];}
    camera.position.y+=seat?seat.eye[1]:1.6;
    tgt.copy(camera.position);tgt.x-=Ms(st.camYaw)*cp;tgt.z-=Mc(st.camYaw)*cp;tgt.y-=Ms(pt);
  }
  if(!st.airView?.inside)st.airRide?.view(camera,tgt);
  st.airView?.apply(camera,tgt,dt);
  const feel = st.mode === 'fly' && !suitCine.on && flightFx?.feel;
  if (feel) feel.view(camera, tgt, st, dt, coll);
  if (R.hw?.ride?.area) R.hw.ride.view(st,camera,tgt);
  st.watchAnimal?.(camera, tgt, dt);
  camera.lookAt(tgt);
  if (feel) feel.lean(camera, st, dt);
  if (drv) fleet.view.apply(camera);
  camera.up.set(0,1,0);
  sky.position.set(camera.position.x, 0, camera.position.z); upSun(P.x, P.y, P.z); upFog(camera.position.y - heightAt(camera.position.x, camera.position.z));
}

let hudT = 0, exploration, hud;
const dongGu = new Map((SEOUL_DONGS || []).map(d => [d.name, d.gu]));
const dong = [
  ...(SEOUL_DONGS || []).map(d => { const [x, z] = toXZ(d.lat, d.lon); return { name: d.name, gu: d.gu, x, z }; }),
  ...(manifest.places || []).filter(p => p.kind === 'place' && /동$/.test(p.name) && !dongGu.has(p.name)).map(p => ({ ...p, gu: '' })),
];
const stations = map.places.filter(p => p.kind === 'station'), stSeen = new Set(stations.map(s => s.name));
const mergeSubwayStations = list => {
  for (const { name, labelName: n = name, x, z } of list || []) if (!stSeen.has(n)) {
    const p = { name:n, kind:'station', x, z };
    stSeen.add(n); stations.push(p); map.addStation(p); labels.addPlace(p);
  }
};
const buildingNameAt = createBuildingLookup(manifest.namedBuildings || []);

// Replacing text children on every frame invalidates ancestor :has() selectors.
// Keep the existing text node. The translator observes characterData as well.
function setReading(el, text) {
  const node = el.firstChild;
  if (node?.nodeType !== 3 || node.nextSibling) el.textContent = text;
  else if (node.data !== text) node.data = text;
}
// 폰 운전, 비행 중 위치판 대신 속도 아래 한 줄 (#spd-w): 바뀔 때만 쓴다 (번역기가 글을 다시 보지 않게)
let spdWs = '', krDongP = null, krDong = null;
// 28차: 좁아서 잘리면 괄호 한국어부터 뺀다 (괄호가 열린 채 'Choryang 2-dong (초...'로 남지 않게, 전체 글은 title)
const unclip = s => { if (s.scrollWidth > s.clientWidth + 1 && / \([^()]*\)$/.test(s.textContent)) { s.title = s.textContent; s.textContent = s.textContent.replace(/ \([^()]*\)$/, ''); } };
const spdW = (dn, gu) => { if (dn + '|' + gu === spdWs) return; spdWs = dn + '|' + gu; const e = $('spd-w'); if (e) { e.firstChild.textContent = dn; e.lastChild.textContent = gu; e.firstChild.title = e.lastChild.title = ''; requestAnimationFrame(() => { unclip(e.firstChild); unclip(e.lastChild); }); } };
function updateHud(dt) {
  if ((hudT += dt) < .25) return; hudT = 0;
  // 버스 승하차와 차고에서 항공기로 교체할 때는 모드가 바뀌지 않는다.
  syncDock();
  const { x, z } = P, [lat, lon] = toLL(x, z), gu = detectSeoulDistrictStrict(lat, lon)?.name || null;
  let { station: ns, distance: nd } = nearestStation(stations, x, z);
  if (gu) {
    let best = null, bd = Infinity, bG = null, bdG = Infinity;
    for (const p of dong) { const d = Mh(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } if (p.gu === gu && d < bdG) { bdG = d; bG = p; } }
    const dn = (bG && bdG < 3500 ? bG : bd < 3e3 ? best : null)?.name || '';
    const pl = (dn ? dn + ', ' : '') + gu; setReading($(HP[12]), pl + ', ' + HP[0].trim()); // 한 가지 순서 '동, 구, 시' (21차: 폰도 지방과 같은 꼴)
    spdW(dn, gu);
  } else {
    const krR = streamer.korea?.detectRegion(lat, lon);
    // 27차 비평: 서울 밖은 동이 보이지 않고 대전, 부산은 동 자리에 역 이름이 섰다. 지금 동은 public/app-ext/kr-dongs.js (서울 밖에서만 받음),
    //   받기 전이나 모르는 곳은 시, 군, 구만 (역, 명소 이름은 동 자리에 두지 않는다)
    const kr = krR && krR.countryCode !== 'KP', kd = kr && krDong?.at(lat, lon), kp = kd ? kd.place : kr ? [...krR.sigungu.split(' ').reverse().filter(t => /[시군구]$/.test(t)), krR.sido].join(', ') : krR?.place || krR?.label;
    if (kr && !krDongP) krDongP = import(/* @vite-ignore */ new URL('app-ext/kr-dongs.js', D.baseURI).href).then(m => getJ('data/kr-dong-points.json').then(d => { krDong = m.createDongs(d); })).catch(e => console.warn('[dong]', e));
    setReading($(HP[12]), kp || HP[1]); kd ? spdW(kd.dong, kp.slice(kd.dong.length + 2)) : spdW('', $(HP[12]).textContent);
    if (krR && !(R.city && (ldEl.style.display !== 'none' || $('room-transition')))) R.city ? R.city.tick(x, z) : ensureCity();
    if (krR?.nearPlace && krR.nearDistM < nd) { ns = { name: krR.nearPlace.name.split(',')[0].trim().replace(/역$/, ''), regional: krR.nearPlace.kind !== 's' }; nd = krR.nearDistM; }
    const ch = R.city?.hint(); if (ch && ch.d < nd) { ns = { name: ch.name, regional: 1 }; nd = ch.d; } // 지방 도시 미발견 지점(public/journey)
  }
  const nearName = buildingNameAt(x, z), i18 = window.__i18n, bn = nearName && (i18?.on ? i18.en(nearName) : nearName); // 건물 이름: 택시 목록과 같은 규칙 (읽기 어려운 이름은 한국어 그대로)
  let shel = '';
  if (st.mode === 'walk' && st.onGround && P.y < heightAt(x, z) + .5 && coll.push(shelV.copy(P), 1.2, P.y + .5)?.b?.pil) {
    const wm = weather.mode; shel = wm === 'rain' ? T[22] : wm === 'snow' ? T[23] : env.tod === 'night' ? '' : T[24];
  }
  const nL = ns ? `${ns.regional ? HP[3] + ns.name : ns.name + '역'} ${nd < 1e3 ? Mr(nd) + 'm' : (nd / 1e3).toFixed(1) + 'km'}` : '';
  const nr = $(HP[13]), nk = shel + bn + nL;
  if (nr.k !== nk) {
    nr.k = nk;
    // 거리만 달라졌을 때 자식을 갈아 끼우면 장소판 전체를 다시 잰다.
    // 번역기는 기존 텍스트 노드의 변경도 읽는다.
    const station = ns && !ns.regional && !shel && !bn ? ns.name : null;
    if (station && nr.stationName === station && nr.lastChild?.nodeType === 3) {
      nr.lastChild.data = nL;
    } else {
      nr.stationName = station;
      nr.classList.toggle('station', station !== null);
      nr.replaceChildren(shel, bn ? HP[5] + bn + ', ' : '', nL);
    }
  }
  setReading($(HP[14]), `${HP[2]}${Mr(P.y)}m`);
  zeroHitch.updateLabels(labels, camera, !!photo || !!st.hallEye || !!st.airView?.dark || !!st.window, vistaT > 0 || st.mode === 'fly' ? 10 : 8, st.mode === 'fly');
}

{
  const r = streamer.nearestRoad(spawn.x, spawn.z, 80);
  if (r) { C.pos.set(r.x + r.dx * 12, 0, r.z + r.dz * 12); C.yaw = Mat(-r.dx, -r.dz); }
  coll.push(C.pos, 1.7); C.pos.y = heightAt(C.pos.x, C.pos.z); fleet.root.position.copy(C.pos); fleet.root.rotation.y = C.yaw;
  coll.push(P, .4); P.y = heightAt(P.x, P.z); person.position.copy(P); person.rotation.set(0, st.yaw, 0);
  updateCamera(1 / 60); zeroHitch.updateLabels(labels, camera, false, 10, st.mode === 'fly');
}

await step(UI.st[4], .96);
await streamer.ensurePbrTextures();
const cA = zones.sharedAssets?.(), M = streamer.mats;
zeroHitch.prewarmShaders([...labelAtlasTextures, ...streamer.getPbrTextures(), M.wall.map, M.wall.emissiveMap, M.glass.map, M.glass.emissiveMap, M.shop.map, M.shop.emissiveMap, cA?.bldgMat?.map, cA?.bldgMat?.emissiveMap]);
if (!firstPin?.defer) { streamer.update(P, null, true, camera); zones.update(P); }
updateHud(1);

setP(1);
$(HP[18]).textContent = fmt(UI.st[5], { b: manifest.stats.buildings.toLocaleString(), c: manifest.stats.chunkCount, k: Mr((manifest.stats?.initialBootBytes || manifest.stats?.initial3x3Bytes || 0) / 1024), m: Mr(performance.now() - bootT0) });
const stBtn = $(HP[17]); stBtn.style.display = 'block'; ldEl?.classList.add('ld-ready');
streamer.sharpenGround(renderer);
// 첫 1분의 파일을 눈에 띄는 순서로 받는다 (번들 밖). later: 앞 파일이 다 오거나 max ms가 지나면 시작한다
const minuteFiles = filesModule.then(m => { void m?.start(); return m; });
const later = (step, max, f) => () => minuteFiles.then(m => m?.when(step, max)).then(f);
$('ld-scene').textContent = '준비 완료';
// The shaders of the last visit are built from here on, not only after the press (public/lib/shader-shelf.js). ?shelf=0 turns it off.
let pressStart, playBegins;
{
  const hurry = new Promise(ok => { pressStart = ok; }), done = new Promise(ok => { playBegins = ok; });
  if (renderer.isWebGLRenderer && !/[?&]shelf=0\b/.test(location.search)) modelModule('lib/shader-shelf.js')().then(m => m.openShelf({ gl: renderer.getContext(), hurry, done })).then(s => { globalThis.__koopShelf = s; }).catch(() => {});
}
// Until the press: what the chosen citizen's first picture waits for, then the street itself. Data savers keep the old order.
setTimeout(() => {
  const bs = window.__bootSpawn, pressed = () => stBtn.disabled;
  if (pressed() || navigator.connection?.saveData) return;
  frameWork.cover(8); // the cards on the start screen keep scrolling
  const citizen = window.__spawnPick || !bs?.u ? null : import(/* @vite-ignore */ new URL('npc/npc-spawn.js', D.baseURI).href)
    .then(m => m.ahead(window.__game, bs, { avatar: ensureAvatar, places: [ensureZones, ensureLandmarks] }, pressed)).catch(() => {});
  // However long the start screen was read, the tiles stood in line and the cars and roofs were not made until the press
  // (public/app-ext/street-ahead.js). A place that is loaded after the press keeps the old order.
  if (!firstPin?.defer) modelModule('app-ext/street-ahead.js')().then(m => m.streetOf(window.__game, { at: P, stop: pressed, after: citizen, files: scansWanted() ? m.SHEETS.map(f => assetUrl(f)) : [] })).catch(e => console.warn('[street ahead]', e));
}, 200);
stBtn.onclick = () => {
  // 시민을 고르는 동안 가려진 도시를 매 프레임 그리거나 조작하지 않는다.
  const loading = $(HP[16]);
  if (stBtn.disabled) return;
  stBtn.disabled = loading.inert = true; pressStart();
  stBtn.textContent = '하루를 준비하는 중…';
  const pk = window.__spawnPick, bs = window.__bootSpawn, named = window.__namedSpawn;
  void arriving.then(() => arrive?.board(loading, pk, bs, named)); // a quick press can come before the module
  afterStartPaint(() => enterCity(pk, bs, named, loading));
};
function enterCity(pk, bs, named, loading) {
  // The line belongs to the first picture. What the player only meets while playing is asked for once that is on the screen.
  let shown, built; const inPlay = new Promise(ok => { shown = ok; }), street = new Promise(ok => { built = ok; }), then = f => () => inPlay.then(f);
  // Somebody who read the start screen for a while has the big files. Then the building starts at once, behind the loading screen.
  const mayBuild = minuteFiles.then(m => m?.arrived('cars') || inPlay);
  frameWork.cover(24); // 로딩 화면이 가리는 동안은 준비 일을 더 크게 나눈다
  // 선택하지 않은 시민의 몸이나 엉뚱한 역을 먼저 그리지 않는다.
  const prepare = async ready => {
    if (pk && Number.isFinite(pk.lat) && Number.isFinite(pk.lon)) {
      const [x, z] = toXZ(pk.lat, pk.lon);
      const moved = safeTeleport(x, z, pk.label, pk.lat, pk.lon, { spawn:true });
      const [ok] = await Promise.all([moved, named?.ready]);
      if (ok === false && firstPin?.defer) await streamer.ensureInitial(P.x, P.z);
      const view = streamer.korea?.north?.view(pk.label, x, z);
      if (view && Mh(view[0]-x,view[1]-z)<2) {
        st.camYaw = view[2]; st.yaw = st.camYaw + PI; st.camPitch = view[3];
      }
    } else {
      // The player may have cleared the map pin while the start screen
      // was up. Restore the ordinary starting street before binding a
      // citizen, including when the identity lookup comes up empty.
      if (firstPin) {
        const x = spawn.x + 18, z = spawn.z + 6;
        await streamer.ensureInitial(x, z);
        await teleport(x, z, true, { spawn:true });
      }
      if (!bs) return;
      // run() requests the same manager and can prepare controls while its models load.
      const m = await import(/* @vite-ignore */ new URL('npc/npc-spawn.js', D.baseURI).href);
      await m.run(window.__game, bs, toast, ready);
    }
  };
  // During a northern spawn the 10 s outfit fallback can start rendering
  // Seoul while its replacement terrain is still streaming. Give this
  // transfer a separate limit, with the same escape for a hung connection.
  const bar = arriving.then(() => arrive?.meter(showP)).then(b => { b?.to(0, .5); return b; });
  ldEl.classList.add('ld-go'); showP(0); $('ld-scene').textContent = '주변 거리와 건물을 불러오는 중…';
  const crossing = pk && $('ld-north').getAttribute('aria-pressed') === 'true';
  if (crossing) $('ld-scene').textContent = '북한 지도와 주변 지형을 불러오는 중입니다.';
  const warmFallback = firstPlaces(firstPin, ensureZones, ensureLandmarks, landmarkModule);
  void startWhenReady(async () => {
    warmFallback?.();
    if (pk && !crossing && !streamer.korea?.north) faceArrival(st, pk, qP, toXZ);
    // 첫 렌더가 버퍼를 다시 잡기 전에 선택한 위치의 도로와 건물을 올린다.
    try { await streamer.prime?.(renderer, camera); }
    catch (e) { console.warn('[shell]', e); }
    const fallback = hideStandIn(skins.casual, avatar);
    clock._t = performance.now();
    zeroHitch.cover(true);
    requestAnimationFrame(loop);
    // 로딩 화면은 셰이더 준비로 빠진 물체 없이 두 번 그리면 걷는다.
    await zeroHitch.whenWhole();
    // The street is drawn, but the body, the cars and the people would still pop in one by one. Let them all in first.
    shown();
    let laid = false; // the modules of the street, made one after the other: until then none of them can say that it is busy
    void street.catch(() => {}).then(() => { laid = true; });
    const meter = await bar;
    if (meter) {
      $('ld-scene').textContent = '차와 사람을 거리에 놓는 중…';
      meter.to(.5, .97);
      unseen = true;
      const crowd = () => (R.npc?.nearAv?.levels?.pending ?? (R.npc?.nearAv ? 9 : 0)) < 5; // bodies and clothes of the people in sight. Walkers keep one or two on their way
      await arrive.settle(G, { props: stage, ms: 60000, stall: 15000, rest: 600, repaint: requestPicture, on: f => meter.to(.5 + f * .47),
        need: [() => laid, () => avatar.standing, () => R.traffic, () => R.npc || qP.get('npc') === '0', crowd] });
      unseen = false;
      meter.full();
    }
    const fade = loading.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240, easing: 'ease-in' });
    const enter = () => {
      frameWork.cover(0); zeroHitch.cover(false);
      loading.style.display = 'none'; playBegins();
      if (fallback && !avatar.ready) setTimeout(fallback, 800);
    };
    if (fade) fade.finished.then(enter, enter); else requestAnimationFrame(enter);
  }, prepare, !pk && bs?.u ? { ensureReady: ensureAvatar } : avatar, /* liveAs dresses the citizen, not my own outfit first */ crossing ? 90000 : undefined).catch(e => console.warn('[spawn]', e));
  // 인구 시뮬레이션 대시보드와 폰 앱(번들 밖 public/population), 생활 사건은 뉴스가 구독
  const ensurePopulation = () => import(/* @vite-ignore */ new URL('population/population.js', D.baseURI).href).then(m => m.createPopulation({ toast })).catch(() => {});
  const ensureLife = once(() => import(/* @vite-ignore */ new URL('life/life.js', D.baseURI).href).then(m => m.createLife({ toast })));
  // Then one after the other: all at once, on top of the tiles still coming in, the page's memory peaked 70 MB higher.
  void mayBuild.then(async () => {
    const rest = ms => new Promise(ok => setTimeout(ok, ms)), full = () => { const q = streamer.stats(); return !q.inFlight && !q.queued; };
    void ensureUi();
    // Resolve the interaction imports while the fleet loads. Keep scene
    // creation and input binding in their original turn below.
    void cityModule().catch(noop);
    if (worldFrames) for (let i = 0; i < 8 && !full(); i++) await rest(150);
    for (const f of [later('body', 8e3, ensureTraffic) /* an empty street is what one sees first */, ensureFleet, ensureInteract, later('cars', 12e3, ensureRooftops), later('body', 9e3, ensureSubway), ensureCj, ensureNews, ensureSwim, ensureEcon, ensurePopulation, ensureLife, built]) {
      const hidden = loading.style.display !== 'none';
      await Promise.race([Promise.resolve(f()).catch(() => {}), rest(hidden ? 9e3 : 900)]);
      if (!hidden) await rest(120);
    }
  });
  if (isCL && qP.get('npc') !== '0' && !R.npc) setTimeout(then(() => void ensureNpc()), 1500);
  hud = import(/* @vite-ignore */ new URL('ui/exploration.js', D.baseURI).href)
    .then(m => { exploration = m.mount(G, ensureLife); }).catch(e => console.warn('[HUD]', e));
  if (!pk && !bs) { let o = 0; try { o = localStorage.getItem('seoulworld-rpg:hi25'); localStorage.setItem('seoulworld-rpg:hi25', 1); } catch {} if (!o) toast(tch() ? UI.tc[4] : T[8]); } // 환영 알림은 처음 한 번만
}

let fpsT = 0, frames = 0; univOnline = createUnivOnline({ scene, st, onToast: toast, deps: { makePerson, makeSuit, camera, keys, teleport: safeTeleport, vehicleModel: id => ensureFleet().then(f => f.model(id)), isAircraft: () => fleet.isAircraft, heightAt, getPerson, setMode, map, nearestRoad: (x, z, r) => streamer.nearestRoad(x, z, r) } });

// Defer the walking guide and entrance meshes until the player approaches central Seoul.
import { arrivalLevels, canLeave, settleArrival } from './arrival.js';
import {leaveHall,hallLight} from './hall.js';
let palaceGuide, palaceLoading = false, palaceRetry = 0;
const propNames = [], keepBody = steadyBody({ st, vel: velVec, camera, car: C });
function stepFlightFx(dt) {
  if (flightFx?.update(dt, st.mode === 'fly', P, st.flyVel, skimY, FLY_MAX, env.tod === 'night')) toast('💥 소닉붐! 베이퍼 콘 (마하 0.82)', 'tip');
}
const cityT = cityTime();
function stepWorld(dt, fdt, live, brief) {
  if (border.busy || changingWorld) return;
  const prevX=P.x, prevY=P.y, prevZ=P.z;
  syncTime();
  if (suitCine.on) { suitCine.update(dt, st); dt *= .3; } // 변신 중 세상은 슬로모션
  part('mobile', mobile, dt, fdt);
  if (st.metro) {
    // Keep streaming at the passenger's actual position. Only the
    // underground layer needs drawing until they reach a street exit.
    const metro=st.metro;
    metro.streamIn=(metro.streamIn || 0)-dt;
    // 지상 갱신을 쉬는 동안 떠난 곳을 정리한다. 지나가는 역의 지상 시설은 열지 않는다.
    if (metro.streamIn<=0) {
      if (R.rooftops?.below) piece('nearby', R.rooftops.below, P);
      if (R.hw?.below) piece('rides', R.hw.below, P);
      if (G.places?.below) piece('places', G.places.below, P);
    }
    if (!metro.ride && (metro.streamIn<=0 || metro.z<metro.path.hall)) {
      streamer.update(P, velVec, false, camera);
      zones.update(P);
      metro.streamIn=.24;
    }
    if (metro.transfer && !metro.ride && metro.z<4 && !metro.exitReady) {
      subway.refreshHeights(P);
      const y=metro.exit.secondary ? heightAt(metro.exit.x,metro.exit.z) : metro.station.y ?? heightAt(metro.exit.x,metro.exit.z);
      // The common hall has its own storey. Refresh only the street end.
      metro.exit.y=y;
      const mouth=metro.path.mouth;
      if(mouth.exit===metro.exit && Math.abs(mouth.lip.y-y)>.05) {
        const travelled=metro.z-metro.path.lip;
        mouth.lip.y=y;
        metro.path.use(mouth);
        metro.view.entrance(metro.path.route);
        metro.z=metro.path.lip+travelled;
      }
      metro.exitReady=true;
    }
    metro.step(dt, axes(keys));
    // Drain completed tiles every frame, even when facing backwards.
    if (st.metro===metro && metro.ride) {
      streamer.update(P, velVec, false, camera, metro.ride.ahead);
      if (metro.ride.daylight) landmarks.update(P, camera, clock.elapsedTime);
      if (metro.streamIn<=0) {
        zones.update(P);
        subway.refreshHeights(P);
        metro.streamIn=.24;
      }
    }
    avatar.update(dt, st, fleet, velVec);
    if (live) univOnline.update(dt);
    if (st.duty) part('quests', quests, dt); // 지하철 기관사 근무(public/jobs)
    if (!st.metro) { updateCamera(dt); subway.update(0, P, env.tod); }
    return;
  }
  trip.step(dt);
  // Sync the vessel before walking, avatar transforms and the first-person camera.
  R.hw?.update(dt,P,env.tod);
  const ride=R.hw?.ride;
  if (ride) {
    if (ride.area && (st.mode!=='walk'||traffic.riding||st.bike)) ride.release(st);
    ride.hud(st.mode==='walk' && !traffic.riding && !st.bike && !anyOpen() ? ride.status(P) : '', cruiseAction);
  }
  if (traffic.wanted?.held && st.mode === 'walk' && !st.seat && st.onGround) velVec.set(0, 0, 0);
  else if (ride?.area) {
    const [fwd,side,run]=axes(keys);
    ride.walk(st,dt,fwd,side,run,velVec);
    person.position.copy(P);
    person.rotation.set(0,st.yaw,0);
  }
  else if (st.mode === 'walk' && !traffic.riding && !suitCine.on) piece('walk', updateWalk, dt, st.exhibitWalk?.(dt) || palaceGuide?.forward(dt)); else if (st.mode === 'fly') piece('fly', updateFly, dt);
  part('fleet', fleet, dt, keys, velVec); part('racing', R.racing, dt, env.tod);
  // On the road the other cars move as finely as one's own. So does the car or helicopter that carries the player.
  const carT = cityT.cars(dt, brief && st.mode !== 'drive' && !traffic.riding && !st.seat);
  if (carT || !brief) part('traffic', traffic, carT, P, C.pos, R.npc);
  if (st.seat?.late) piece('seat', st.seat.late, dt);
  if (border.needed(P.x,P.z,true)) {
    const target = P.clone();
    P.set(prevX,prevY,prevZ);
    if (st.mode === 'drive') C.pos.copy(P);
    border.travel(target.x,target.z).then(ok => {
      if (ok) {
        P.copy(target);
        R.npc?.onTeleport?.(P);
        if (st.mode !== 'fly') P.y = surfaceAt(P.x,P.z,P.y);
        if (st.mode === 'drive') C.pos.copy(P);
      } else {
        if (autoFly.on) stopAF();
        if (C.ai) { C.ai = null; C.onTakeover?.(); }
      }
    });
    return;
  }
  part('avatar', avatar, dt, st, fleet, velVec);
  if (live && st.mode === 'drive') setReading($(HP[15]), String(Ma(Mr(C.speed * 3.6))));
  piece('flight', stepFlightFx, dt);
  piece('camera', updateCamera, dt); st.window?.(1); flightFx?.shakeCam(camera); part('streamer', streamer, P, st.seat?.vel || velVec, false, camera);
  // Turns that only move the player end here, with the next street on its way. The city catches up in one go: its people know long turns, everything else gets at most 100 ms.
  const all = cityT.rest(dt, brief);
  if (brief) return;
  dt = Mn(.1, all);
  part('zones', zones, P); part('landmarks', landmarks, P, camera, clock.elapsedTime);
  if (live) part('river', hanRiver, clock.elapsedTime, su.sunPosition.value, env.tod, isLow(), weather, env.sunShade);
  part('streetlights', R.streetlights, dt, P, env.tod); part('busStops', R.busStops, dt, P, env.tod); part('rooftops', R.rooftops, dt, P, env.tod);
  part('mountainDecks', R.mountainDecks, dt, P, env.tod); part('tunnels', R.tunnels, dt, P, env.tod);
  part('subway', subway, dt, P, env.tod); part('weather', weather, dt, P, env.tod); part('interact', R.interact, dt, P, env.tod); part('carjack', R.cj, dt, P, env.tod); st.window?.();
  piece('snow crew', streamer.updateSnowCrew, dt, P, weather, R.streetlights);
  env.setOvercast(Mx(weather.wet || 0, (weather.snow || 0) * .95, weather.cloudO || 0), false, weather.dust || 0, weather.dustY, weather.air);
  { const f = weather.flash || 0; if (hemi.intensity !== flashI) flashB = hemi.intensity; const snowBounce = Math.min(1,weather.lying ?? weather.snowCover ?? 0)*nightUniform.value;
    flashI = hemi.intensity = flashB * (1 + 3 * f + .135 * snowBounce); } // 번개: 환경이 바꾼 값(flashB)에 곱해 다시 둠 // 비,눈: 흐린 하늘,부드러운 빛. 비 없이 구름만 낀 날도 실황 전운량만큼 (app-ext/weather.js cloudO)
  for (let i = 0; i < streetProps.length; i++) part(propNames[i] ||= 'props ' + i, streetProps[i], dt, P);
  if (palaceGuide) part('palace', palaceGuide, dt);
  else if (!palaceLoading && Math.abs(P.x-palaceX)<1750 && Math.abs(P.z-palaceZ)<1550 && performance.now()>palaceRetry) {
    palaceLoading = true;
    import('./palace-guide.js').then(async m => {
      palaceGuide = await m.createPalaceGuide({THREE, scene, st, P, heightAt, surfaceAt, keys, blocked:()=>!!(photo || trip.goal || R.ui?.isOpen || anyOpen() || traffic.riding || suitCine.on || traffic.wanted?.held)});
    }).catch(err => {
      console.warn('Palace guide',err);
      palaceLoading = false;
      palaceRetry = performance.now()+30000;
    });
  }
  if (live) part('online', univOnline, dt); part('quests', quests, dt); part('npc', R.npc, all, P, env.tod, weather.mode);
}

// The loading overlay hands off to this loop once, after the citizen is ready.
const frameDue = frameLimit();
// Another window has the keyboard (public/lib/frame-pacer.js awayCap): 30 pictures a second until this one is used again.
const focusCap = awayCap({ off: !!navigator.webdriver || qP.get('away') === '0' });
addEventListener('blur', () => focusCap.blur(performance.now()));
addEventListener('focus', focusCap.focus);
if (!D.hasFocus()) focusCap.blur(performance.now());
// The big map, once painted, is an opaque canvas. While it lies over the whole window the city cannot be seen (public/lib/panel-cover.js).
let mapCanvas;
const panelHides = panelCover(renderer.domElement, () => [map.bigPainted && (mapCanvas ||= D.getElementById('bigc')), R.search?.open && st.placeMap]);
let worldFrames = 0, contextLost = false, unseen = false; // unseen: the loading screen hides the city, so the time goes into building it
function resumeFrames(n) {
  clock._t = performance.now();
  clock.between = 0;
  frameDue(0, 0);
  frames = fpsT = 0;
  warmFrames.rearm(n);
}
D.addEventListener('visibilitychange', () => { if (!D.hidden) resumeFrames(3); });
canvas.addEventListener('webglcontextlost', () => { contextLost = true; warmFrames.contextLost(); lead.reset(true); });
canvas.addEventListener('webglcontextrestored', () => {
  // 청크 셸은 그래픽 카드에만 있다(shell-pool.js). 모두 내려놓아 스트리머가 땅과 건물을 다시 올리게 한다. 안 그러면 땅이 사라진 채 남았다.
  if (globalThis.__koopLean) streamer.setQuality('low'); // index.html made the next picture lighter (koop.lean)
  streamer.preempt(-9e6, -9e6); streamer.update(V3(-9e6, 0, -9e6), null, true); streamer.preempt(st.pos.x, st.pos.z);
  contextLost = false; resumeFrames(12);
});
// Desktop high, ultra and cinematic share the depth resolve. ?ao=0 keeps the direct renderer.
const aoMode = qP.get('ao');
let plain = false;
let streetAO, createAO, loadingAO;
function drawScene() {
  if (st.metro) return st.metro.draw();
  const hidePassenger = R.hw?.ride?.area && person.visible && !photo;
  if (hidePassenger) person.visible = false;
  try { zeroHitch.renderFrame(); } finally { if (hidePassenger) person.visible = true; }
}
// Window reflections are captured around the character on foot or in the suit, so turning the orbit camera does not move their centre. Vehicles and fixed photo views keep the camera.
const lightAnchor = v => { if (photo || st.mode === 'drive') return false; v.copy(st.pos).y += 1.6; return true; };
// When a picture effect fails, this frame and the next ones are drawn without it.
function plainPicture() {
  try {
    streetAO?.dispose(); streetAO = createAO = null; plain = true;
    renderer.setRenderTarget(null); drawScene();
  } catch (e) { fault('plain picture', e); }
}
const stepExploration = dt => exploration.frame(dt), stepMini = () => map.drawMini(st, camera);
// The presets whose picture goes through the depth resolve. Its facade sheets (6 MB) are asked for ahead on the start screen.
const scansWanted = () => !plain && !isCL && !isLow() && aoMode !== '0' && (env.quality === 'ultra' || env.quality === 'high' || env.quality === 'cinematic');
function drawWorld() {
  lendJetLight(person, hallLight);
  if (scansWanted()) {
    loadingAO ||= import(/* @vite-ignore */ new URL('app-ext/street-ao.js', D.baseURI).href)
      .then(m => { createAO = m.createStreetAO; }).catch(e => console.warn('Street AO', e));
    if (createAO) {
      streetAO ||= createAO(THREE, renderer, camera, tracePass, { scene, env, facadeTiles:streamer.facadeTiles, coverAt, heightAt:streamer.terrainHeightAt, coll, lake: streamer.lakeUniforms, cityLight, loadPbr, sunPosition: su.sunPosition, weather, anchor: lightAnchor, flight: () => st.mode === 'fly' && !photo && !suitCine.on && st, labels });
      if (streetAO.render(drawScene, undefined, !!st.metro)) return;
      streetAO.dispose();
      streetAO = createAO = null;
    }
  } else if (streetAO) {
    streetAO.dispose();
    streetAO = null;
  }
  drawScene();
}
// 고른 프레임 간격 (번들 밖 lib/frame-pacer.js). 실기기에서 더 빠르고 고르다고 확인될 때까지 ?pace=1일 때만 켠다.
let pacer = null;
if (qP.get('pace') === '1') import(/* @vite-ignore */ new URL('lib/frame-pacer.js', D.baseURI).href).then(m => { pacer = G.pacer = m.framePacer({ phone: isCL }); }, () => {});
let hidAt = 0, hidN = 0, hidMs = 0; // the last picture behind the loading screen: when, which frame, what it cost
let drawnW = 0, drawnH = 0, draws = 0; // a new canvas size empties it: the next frame must draw, or a blank one flashes by
let requested = false;
function requestPicture() { requested = true; }
function resumeLoop() { loop(performance.now()); }
function loop(now) {
  const { width, height } = renderer.domElement, blank = width !== drawnW || height !== drawnH;
  // Not behind the loading screen: there the frames build the city, and people do switch windows while they wait.
  const cap = unseen ? st.fpsCap : focusCap.cap(now, st.fpsCap);
  st.away = cap !== st.fpsCap; // read by what learns from frame times: a held frame says nothing about the device
  const paced = !blank && !D.hidden && !contextLost && (!cap || cap >= 60) && !pacer && !window.__loopHook && draws >= 12;
  if (paced && lead.later(resumeLoop)) return;
  requestAnimationFrame(loop);
  if (!paced) lead.reset(contextLost);
  if (D.hidden || contextLost) return;
  // Under the loading screen the managers can keep working while the
  // last picture is with the GPU. Never stack another picture on it.
  const ready = warmFrames.ready() || blank && drawnW > 0;
  if (!ready && !unseen) return;
  if (pacer) { pacer.cap = cap; if (!pacer.due(now) && !blank) return; }
  else if (!frameDue(now, blank ? 0 : cap)) return;
  const t0 = performance.now();
  const raw = clock.getDelta(), slice = clock.frame?.(raw) ?? raw;
  const dt = Mn(slice, .05), fdt = Mn(slice, 1), frameTime = Mn(clock.span ?? raw, 1);
  if (toastCur && now - toastEnd > 400) { clearTimeout(toastT); toastNext(); } // 6차 비평: 타이머가 늦게 와도 알림이 오래 남지 않게 (프레임에서 시각 확인)
  if (window.__loopHook) return window.__loopHook(dt); // 우주(public/space) 같은 번들 밖 장면이 프레임을 넘겨받는다
  if (ready) { lead.beforeDraw(); zeroHitch.beginFrame(); }
  piece('world', stepWorld, dt, fdt, 1); keepBody(); piece('hud', updateHud, dt); piece('minimap', stepMini);
  // Behind the loading screen a picture only shows what is still missing. It gets a quarter of the time on a slow graphics card, but one a second while tiles wait to go up with it.
  // The same while the big map covers the whole window: the street goes on, the picture nobody sees waits.
  if (ready && !hidMs) hidMs = t0 - hidAt;
  st.covered = !unseen && panelHides(t0);
  const show = ready && (blank || requested || !unseen && !st.covered || unseen && ldEl.style.display === 'none' || worldFrames > hidN + 2 && t0 - hidAt > Mn(Mx(750, hidMs * 4), streamer.pendingUploads ? 1200 : 4000));
  if (show) hidAt = t0, hidN = worldFrames, hidMs = 0, requested = false;
  if (show) try { drawWorld(); } catch (e) { fault('picture', e); plainPicture(); }
  if (G.phonePreview) piece('phone', G.phonePreview, renderer.domElement);
  if (exploration) piece('exploration', stepExploration, dt);
  // Only pictures consume the startup fences or fill the GPU queue.
  if (show) {
    if (paced) lead.submitted();
    warmFrames.submitted(); drawnW = width; drawnH = height; draws++;
  }
  worldFrames++; env.recordFrame(frameTime);
  const work = performance.now() - t0; pacer?.judge(work); G.workMs = (G.workMs || work) * .9 + work * .1; G.workLast = work; // main-thread ms per frame (public/lib/frame-guard.js)
  frames++; if ((fpsT += frameTime) > 1) { window.__fps = frames / fpsT; frames = fpsT = 0; }
  frameWork.pump(work);
}

const tick = (n = 1, dt = 1 / 60) => { throwFaults(true); try { for (let i = 0; i < n; i++) stepWorld(dt, dt, 0); } finally { throwFaults(false); } zeroHitch.updateLabels(labels, camera, !!photo || !!st.hallEye, 10, st.mode === 'fly'); };
const G = {
  takePortrait: lead.portrait, made: k => !!R[k],
  get worldFrames() { return worldFrames; }, get flightFx() { return flightFx; }, get faults() { return faults(); },
  settleScene: timeout => getLazy().then(lazy => lazy.settle(timeout)),
  get snu() { return zones.get('snu'); }, pacer: null, get perf() { return env.perf; },
  streamer, env, hanRiver, map, toast, place: () => spdWs.split('|'), ensureLandmarks, ensureNpc, openNpc, disposeNpc, openSearch, searchTeleport, openCommunity, ensureAll,
  startRace: (id, opts) => ensureRacing().then(r => r.startRace(id, opts)), stopRace: s => R.racing?.stopRace(s) || false,
  get ui() { return R.ui; }, ensureUi,
  get modalOpen() { return !!(R.ui?.isOpen || anyOpen()); },
  areaAt: (x, z) => { const q = toLL(x, z), n = detectSeoulDistrictStrict(...q)?.name; return n ? { sido: '서울', gu: n } : krDong?.at(...q) ?? null; },
  setSkinMode, makePerson, getPerson, toggleCar, flyTo, phone: togglePhone, economy: ensureEcon, zeroHitch, THREE, online: univOnline, manifest, st, teleport, safeTeleport, shot, endShot, setMode, heightAt, surfaceAt, coverAt, wadeAt: cgcFloorAt, bounds, renderer, scene, camera, keys, tick, velVec,
};
ensKeys.forEach((k, i) => { G['ensure' + k[0].toUpperCase() + k.slice(1)] = ensFns[i]; }); G.ensureInteract = ensureInteract;
Object.defineProperty(G, 'interact', { get: () => R.interact });
const pFbs = [landmarks, fleet, avatar, traffic, weather, subway, quests, mobile, zones];
UI.prx.forEach(([k], i) => Object.defineProperty(G, k, { get: () => R[k] || pFbs[i] }));
UI.gK.forEach(k => Object.defineProperty(G, k, { get: () => R[k] }));
// 함께 하기 하늘도 그 자리 실제 해 시각으로 (번들 밖 lib/sun-times.js, 받기 전에는 고정 경계)
let sunPh = null;
import(/* @vite-ignore */ new URL('lib/sun-times.js', D.baseURI).href).then(m => { sunPh = m.sunPhase; }, () => {});
const syncTime = sessionTime(G, h => { const ll = sunPh && toLL(P.x, P.z); return ll && sunPh(h, ll[0], ll[1]); });
window.__game = G;
G.loadCities = ensureCity; // 퀘스트 창 '전국 도시' 탭이 같은 것(safeTeleport)을 씀
