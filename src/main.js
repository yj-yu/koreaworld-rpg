// 서울 오픈월드 RPG — 500m 바이너리 청크 스트리밍 · Web Worker · 3-Tier LOD · S-Map 환경
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  assetUrl, initTerrainData, heightAt, buildTerrain, createChunkStreamer,
  pointInPoly, bounds,
} from './streamer.js';
import { createEnvironment } from './environment.js';
import { makeMap } from './map.js';
import { makeSuit, setThrust } from './suit.js';
import { createZoneManager, zoneFootprints } from './zones.js';
import { buildHanRiverSystem } from './hanriver.js';
import { createUnivOnline } from './univ-online.js';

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
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 14000);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const sky = new Sky(); sky.scale.setScalar(25000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 3.8; su.rayleigh.value = 1.35; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(195));
su.sunPosition.value.copy(sunDir);
scene.fog = new THREE.Fog(0xb7c7d6, 950, 7500);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a5444, 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3de, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

// ── 스트리밍 부팅 (초기 3×3 청크 + HLOD만 즉시 로드) ─────
let manifest, streamer, coll, map, zones, env, hanRiver;
const step = async (msg, v) => { $('lmsg').textContent = msg; setP(v); await nextFrame(); };
const bootT0 = performance.now();

let spawn;
try {
  await step('서울 월드 매니페스트 불러오는 중…', 0.12);
  manifest = await fetch(assetUrl('chunks/manifest.json')).then(r => {
    if (!r.ok) throw new Error('manifest.json HTTP ' + r.status);
    return r.json();
  });

  await step('지형 · 원거리 스카이라인(HLOD) 수신 중…', 0.35);
  const [heightBuf, coverBuf, hlodBuf] = await Promise.all([
    fetch(assetUrl(manifest.terrain.height)).then(r => r.arrayBuffer()),
    fetch(assetUrl(manifest.terrain.cover)).then(r => r.arrayBuffer()),
    manifest.hlod?.file ? fetch(assetUrl(manifest.hlod.file)).then(r => r.arrayBuffer()) : Promise.resolve(null),
  ]);

  initTerrainData(manifest.grid, heightBuf, coverBuf);
  await step('지형 · 한강 교량 27개 생성 중…', 0.52);
  buildTerrain(scene);
  hanRiver = buildHanRiverSystem(scene, manifest.origin);

  await step('Web Worker 스트리머 초기화 중…', 0.62);
  streamer = createChunkStreamer(scene, manifest, heightBuf, coverBuf, hlodBuf);
  coll = streamer.collider;
  for (const z of manifest.zones || []) coll.addExtra(zoneFootprints(z));

  spawn = manifest.places.find(p => p.name === '서울대입구') || { x: 0, z: 0 };
  await step('주변 3×3 청크 오프스레드 빌드 중…', 0.78);
  await streamer.ensureInitial(spawn.x + 18, spawn.z + 6, f => setP(0.78 + f * 0.14));

  await step('지도 · 특화 구역 연결 중…', 0.94);
  map = makeMap(manifest);
  zones = createZoneManager(scene, manifest.zones, (cfg, n, all) => {
    if (n === 0) toast(`🏫 ${cfg.name} 불러오는 중…`);
    if (n === all) toast(`🏫 ${cfg.name} 준비 완료`);
  });

  env = createEnvironment({ renderer, scene, sky, sun, sunDir, hemi, streamer, onToast: toast });

  setP(1);
  const bootMs = Math.round(performance.now() - bootT0);
  const initKB = Math.round((manifest.stats?.initial3x3Bytes || 0) / 1024);
  $('lmsg').textContent = `건물 ${manifest.stats.buildings.toLocaleString()}채 · ${manifest.stats.chunkCount}청크 준비 완료 (초기 ${initKB}KB, ${bootMs}ms)`;
  $('start').style.display = 'block';
} catch (e) {
  $('lmsg').textContent = '불러오지 못했어요: ' + e.message; console.error(e); throw e;
}

const B = bounds();
const boundary = manifest.boundary || [];

// ── 캐릭터 · 차량 ───────────────────────────────────────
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

function makeCar() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.35, metalness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.1, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 4.5), body); b1.position.y = 0.62;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.55, 2.3), glass); b2.position.set(0, 1.18, 0.15);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 2.0), body); roof.position.set(0, 1.47, 0.18);
  const lightM = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 1.2 });
  const tailM = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff2200, emissiveIntensity: 0.8 });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), lightM); hl.position.set(0, 0.72, -2.26);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), tailM); tl.position.set(0, 0.78, 2.26);
  g.add(b1, b2, roof, hl, tl);
  const wheels = [];
  for (const [x, z] of [[-0.86, -1.45], [0.86, -1.45], [-0.86, 1.45], [0.86, 1.45]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), dark); w.rotation.z = Math.PI / 2;
    const p = new THREE.Group(); p.position.set(x, 0.36, z); p.add(w); g.add(p); wheels.push(p);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.wheels = wheels;
  return g;
}

// ── 이름표 ────────────────────────────────────────────
const labels = [];
for (const p of manifest.places || []) {
  if (p.kind === 'place' && !/동$/.test(p.name)) continue;
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const txt = (p.kind === 'station' ? '🚇 ' + p.name + '역' : p.kind === 'peak' ? '⛰ ' + p.name + (p.ele ? ` ${Math.round(p.ele)}m` : '') : p.name);
  g.font = 'bold 36px Pretendard, sans-serif';
  c.width = Math.ceil(g.measureText(txt).width) + 28; c.height = 54;
  g.font = 'bold 36px Pretendard, sans-serif';
  g.fillStyle = p.kind === 'station' ? 'rgba(30,90,200,.85)' : p.kind === 'peak' ? 'rgba(40,90,50,.85)' : 'rgba(20,24,30,.7)';
  g.beginPath(); g.roundRect(0, 0, c.width, c.height, 14); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(txt, 14, 28);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: true, fog: false }));
  const k = 0.00042; s.scale.set(c.width * k, c.height * k, 1);
  const y = heightAt(p.x, p.z) + (p.kind === 'place' ? 60 : p.kind === 'peak' ? 25 : 30);
  s.position.set(p.x, y, p.z); s.renderOrder = 5; s.userData = p;
  scene.add(s); labels.push(s);
}

// ── 상태 ─────────────────────────────────────────────
const skins = { suit: makeSuit(), casual: makePerson() };
let person = skins.suit; scene.add(person);
function swapSkin() {
  const next = person === skins.suit ? skins.casual : skins.suit;
  next.position.copy(person.position); next.quaternion.copy(person.quaternion); next.visible = person.visible;
  scene.remove(person); scene.add(next); person = next;
  toast(person === skins.suit ? '🛡 스카이 슈트' : '👕 평상복');
}
const car = makeCar(); scene.add(car);

const st = {
  mode: 'walk',
  pos: new THREE.Vector3(spawn.x + 18, 0, spawn.z + 6), vy: 0, yaw: Math.PI, onGround: true,
  camYaw: Math.PI * 0.95, camPitch: 0.28, camDist: 7, lastMouse: 0,
  car: { pos: new THREE.Vector3(spawn.x + 10, 0, spawn.z + 14), yaw: Math.PI / 2, speed: 0, steer: 0 },
  walkPhase: 0, flyVel: new THREE.Vector3(),
};
st.pos.y = heightAt(st.pos.x, st.pos.z);
st.car.pos.y = heightAt(st.car.pos.x, st.car.pos.z);

const keys = new Set();
addEventListener('keydown', e => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyF') toggleCar();
  if (e.code === 'KeyG') setMode(st.mode === 'fly' ? 'walk' : 'fly');
  if (e.code === 'KeyM') map.toggleBig(st);
  if (e.code === 'KeyK') swapSkin();
  if (e.code === 'KeyT') env.cycleTod();
  if (e.code === 'KeyX') env.toggleCutaway();
  if (e.code === 'KeyQ') env.cycleQuality();
  if (e.code === 'F3') { e.preventDefault(); env.togglePerf(); }
  if (e.code === 'KeyH') $('keys').style.display = $('keys').style.display === 'none' ? '' : 'none';
  if (e.code === 'Escape' && map.bigOpen) map.toggleBig(st);
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const canvas = renderer.domElement;
canvas.addEventListener('click', () => { if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => {}); });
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
  if (st.mode === 'drive') {
    const c = st.car; st.pos.set(c.pos.x - Math.cos(c.yaw) * 2.2, 0, c.pos.z + Math.sin(c.yaw) * 2.2);
    coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z); c.speed = 0;
  }
  if (m === 'fly') { st.flyVel.set(0, 0, 0); st.pos.y += 3; st.camDist = Math.max(st.camDist, 12); toast('🕊 날기 — Space 위로, C 아래로, Shift 빠르게'); }
  if (m === 'walk') { st.camDist = 7; st.vy = 0; if (st.mode === 'fly') toast('🚶 걷기'); }
  if (m === 'drive') { st.camDist = 11; toast('🚗 운전 — W 가속, S 브레이크·후진, Space 핸드브레이크'); }
  st.mode = m;
  $('mode').textContent = { walk: '걷기', drive: '운전', fly: '비행' }[m];
  $('mode').style.background = { walk: '#3b82f6', drive: '#e11d48', fly: '#16a34a' }[m];
  $('speed').style.display = m === 'walk' ? 'none' : 'block';
  person.visible = m !== 'drive';
}

function toggleCar() {
  if (st.mode === 'drive') return setMode('walk');
  const c = st.car;
  if (c.pos.distanceTo(st.pos) > 9) {
    const r = streamer.nearestRoad(st.pos.x, st.pos.z, 60);
    if (r) { c.pos.set(r.x, 0, r.z); c.yaw = Math.atan2(-r.dx, -r.dz); }
    else { c.pos.set(st.pos.x + Math.sin(st.yaw) * 3, 0, st.pos.z + Math.cos(st.yaw) * 3); c.yaw = st.yaw; }
    coll.push(c.pos, 1.6); c.pos.y = heightAt(c.pos.x, c.pos.z);
    toast('🚗 차를 불렀어요');
  }
  c.speed = 0; setMode('drive');
}

function teleport(x, z) {
  if (st.mode === 'drive') setMode('walk');
  st.pos.set(x, 0, z);
  streamer.update(st.pos, null, true);
  coll.push(st.pos, 0.4);
  st.pos.y = heightAt(st.pos.x, st.pos.z) + (st.mode === 'fly' ? 40 : 0);
  st.vy = 0;
}
map.onPick = (x, z) => { teleport(x, z); toast('📍 이동했어요'); };

// 바로 가기
{
  const J = $('jump');
  J.innerHTML = '<div class="h">바로 가기</div>';
  const pick = [
    ['서울대입구역', '서울대입구'], ['신림역', '신림'], ['봉천역', '봉천'], ['낙성대역', '낙성대'], ['녹두거리', '녹두거리'],
    ['서울대학교', null, 126.9515, 37.4600], ['관악산 연주대', null, 126.9640, 37.4450], ['보라매공원', '보라매공원'], ['신림동 도림천', null, 126.9298, 37.4826],
  ];
  for (const [label, name, lon, lat] of pick) {
    let x, z;
    if (name) { const p = manifest.places.find(q => q.name === name); if (!p) continue; x = p.x; z = p.z; }
    else { x = (lon - manifest.origin.lon) * manifest.origin.kx; z = -(lat - manifest.origin.lat) * manifest.origin.kz; }
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = () => { teleport(x + 4, z + 4); toast('📍 ' + label); b.blur(); };
    J.appendChild(b);
  }
}

// ── 갱신 ─────────────────────────────────────────────
const tmp = new THREE.Vector3();
const velVec = new THREE.Vector3();

function updateWalk(dt) {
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
  const g = heightAt(st.pos.x, st.pos.z);
  if (keys.has('Space') && st.onGround) { st.vy = 6; st.onGround = false; }
  st.vy -= 20 * dt; st.pos.y += st.vy * dt;
  if (st.pos.y <= g) { st.pos.y = g; st.vy = 0; st.onGround = true; }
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
  const dir = new THREE.Vector3(-Math.sin(st.camYaw) * Math.cos(st.camPitch), -Math.sin(st.camPitch), -Math.cos(st.camYaw) * Math.cos(st.camPitch));
  const right = new THREE.Vector3(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw));
  const want = dir.multiplyScalar(fwd).add(right.multiplyScalar(side)).add(new THREE.Vector3(0, upd, 0));
  if (want.lengthSq() > 0) want.normalize().multiplyScalar(sp);
  st.flyVel.lerp(want, Math.min(1, dt * 3));
  st.pos.addScaledVector(st.flyVel, dt);
  velVec.copy(st.flyVel);
  const g = heightAt(st.pos.x, st.pos.z);
  if (st.pos.y < g + 1) st.pos.y = g + 1;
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

function updateCar(dt) {
  const c = st.car;
  const acc = keys.has('KeyW') || keys.has('ArrowUp'), brk = keys.has('KeyS') || keys.has('ArrowDown');
  const steerIn = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
  const hand = keys.has('Space'), boost = keys.has('ShiftLeft');
  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  const slope = (heightAt(c.pos.x + fx * 2, c.pos.z + fz * 2) - heightAt(c.pos.x - fx * 2, c.pos.z - fz * 2)) / 4;
  if (acc) c.speed += (boost ? 16 : 9) * dt;
  if (brk) c.speed -= (c.speed > 0 ? 22 : 6) * dt;
  if (!acc && !brk) c.speed *= Math.pow(0.6, dt);
  if (hand) c.speed *= Math.pow(0.15, dt);
  c.speed -= slope * 9.8 * dt * 0.6;
  c.speed = Math.max(-10, Math.min(boost ? 48 : 33, c.speed));
  c.steer += (steerIn * 0.55 - c.steer) * Math.min(1, dt * 6);
  const turn = c.steer * c.speed / 4.2 / (1 + Math.abs(c.speed) / 25) * (hand ? 1.6 : 1);
  c.yaw += turn * dt;
  c.pos.x += fx * c.speed * dt; c.pos.z += fz * c.speed * dt;
  velVec.set(fx * c.speed, 0, fz * c.speed);
  const hit = coll.push(c.pos, 1.7, c.pos.y + 0.6);
  if (hit) {
    const dot = fx * hit.nx + fz * hit.nz;
    if (dot < -0.3 && Math.abs(c.speed) > 3) { toast('💥 쾅!'); }
    c.speed *= dot < -0.3 ? -0.25 : 0.9;
  }
  clampWorld(c.pos);
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  const hF = heightAt(c.pos.x + fx * 1.45, c.pos.z + fz * 1.45), hB = heightAt(c.pos.x - fx * 1.45, c.pos.z - fz * 1.45);
  const hL = heightAt(c.pos.x - rx * 0.86, c.pos.z - rz * 0.86), hR = heightAt(c.pos.x + rx * 0.86, c.pos.z + rz * 0.86);
  c.pos.y = (hF + hB + hL + hR) / 4;
  car.position.copy(c.pos);
  car.rotation.set(0, 0, 0); car.rotateY(c.yaw);
  car.rotateX(Math.atan2(hF - hB, 2.9)); car.rotateZ(Math.atan2(hR - hL, 1.72));
  for (const [i, w] of car.userData.wheels.entries()) { w.children[0].rotation.x -= c.speed * dt / 0.36; if (i < 2) w.rotation.y = c.steer * 0.7; }
  st.pos.copy(c.pos); st.yaw = c.yaw + Math.PI;
  $('spd').textContent = Math.abs(Math.round(c.speed * 3.6));
}

function clampWorld(p) { p.x = Math.min(B.x1 - 5, Math.max(B.x0 + 5, p.x)); p.z = Math.min(B.z1 - 5, Math.max(B.z0 + 5, p.z)); }

// 거리뷰 · S-Map 대조용 사진 카메라 (real-world-reconstruction 호환)
let photo = null;
async function shot(lat, lon, heading = 0, eye = 2.2, pitch = 0, fov = 75, snap = 20) {
  let x = (lon - manifest.origin.lon) * manifest.origin.kx;
  let z = -(lat - manifest.origin.lat) * manifest.origin.kz;
  await streamer.ensureInitial(x, z);
  if (snap) {
    const r = streamer.nearestRoad(x, z, snap);
    if (r) { x = r.x; z = r.z; }
  }
  teleport(x, z);
  photo = { x, z, h: heading * Math.PI / 180, eye, p: pitch * Math.PI / 180 };
  camera.fov = fov; camera.updateProjectionMatrix(); person.visible = false;
  return { x: Math.round(x), z: Math.round(z), ground: +heightAt(x, z).toFixed(1) };
}
function endShot() { photo = null; camera.fov = 65; camera.updateProjectionMatrix(); person.visible = true; }

function updateCamera(dt) {
  if (photo) {
    const y = heightAt(photo.x, photo.z) + photo.eye;
    camera.position.set(photo.x, y, photo.z);
    camera.lookAt(photo.x + Math.sin(photo.h) * Math.cos(photo.p), y + Math.sin(photo.p), photo.z - Math.cos(photo.h) * Math.cos(photo.p));
    sun.position.set(photo.x, y, photo.z).addScaledVector(sunDir, 400); sun.target.position.set(photo.x, y, photo.z);
    return;
  }
  if (st.mode === 'drive' && performance.now() - st.lastMouse > 1200) {
    let d = st.car.yaw - st.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    st.camYaw += d * Math.min(1, dt * 2.5);
    st.camPitch += (0.22 - st.camPitch) * Math.min(1, dt * 1.5);
  }
  const target = tmp.copy(st.pos); target.y += st.mode === 'drive' ? 1.8 : 1.6;
  const d = st.camDist;
  const cp = Math.cos(st.camPitch);
  camera.position.set(target.x + Math.sin(st.camYaw) * cp * d, target.y + Math.sin(st.camPitch) * d, target.z + Math.cos(st.camYaw) * cp * d);
  const g = heightAt(camera.position.x, camera.position.z) + 0.8;
  if (camera.position.y < g) camera.position.y = g;
  camera.lookAt(target);
  sun.position.copy(st.pos).addScaledVector(sunDir, 400); sun.target.position.copy(st.pos);
  const alt = Math.max(0, camera.position.y - heightAt(camera.position.x, camera.position.z));
  scene.fog.near = 950 + alt * 3; scene.fog.far = 7500 + alt * 6;
  camera.far = Math.max(14000, alt * 10); camera.updateProjectionMatrix();
}

// HUD
let hudT = 0;
const dong = (manifest.places || []).filter(p => p.kind === 'place' && /동$/.test(p.name));
const stations = (manifest.places || []).filter(p => p.kind === 'station');
const namedB = manifest.namedBuildings || [];

function updateHud(dt) {
  if ((hudT += dt) < 0.25) return; hudT = 0;
  const { x, z } = st.pos;
  const inGu = boundary.length ? pointInPoly(x, z, boundary) : true;
  let best = null, bd = Infinity;
  for (const p of dong) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  $('where').textContent = (inGu ? '서울 관악구 ' : '서울 ') + (best ? best.name : '');
  let ns = null, nd = Infinity;
  for (const p of stations) { const d = Math.hypot(p.x - x, p.z - z); if (d < nd) { nd = d; ns = p; } }
  let nearName = '';
  for (const b of namedB) {
    if (Math.abs(b[0] - x) < 28 && Math.abs(b[1] - z) < 28) { nearName = b[3]; break; }
  }
  $('near').textContent = (nearName ? '🏢 ' + nearName + ' · ' : '') + (ns ? `🚇 ${ns.name}역 ${nd < 1000 ? Math.round(nd) + 'm' : (nd / 1000).toFixed(1) + 'km'}` : '');
  $('alt').textContent = `해발 ${Math.round(st.pos.y)}m`;
  for (const s of labels) {
    const d = s.position.distanceTo(camera.position);
    s.visible = d < (s.userData.kind === 'place' ? 3500 : 2200) && d > 25;
  }
}

// ── 시작 · 루프 ────────────────────────────────────────
$('start').onclick = () => {
  $('loading').style.display = 'none';
  canvas.requestPointerLock?.()?.catch?.(() => {});
  toast('📍 서울 오픈월드 — G 날기 · F 차 · T 시간대 · X S-Map 투명화 · F3 성능');
};
const clock = new THREE.Clock();
let fpsT = 0, frames = 0;
const univOnline = createUnivOnline({ scene, st, onToast: toast });

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (st.mode === 'walk') updateWalk(dt); else if (st.mode === 'drive') updateCar(dt); else updateFly(dt);
  if (st.mode !== 'drive') car.position.copy(st.car.pos);
  updateCamera(dt);
  streamer.update(st.pos, velVec);
  zones.update(st.pos);
  hanRiver?.update(clock.elapsedTime, sunDir, env.perf.tod);
  univOnline.update(dt);
  updateHud(dt);
  map.drawMini(st, camera);
  renderer.render(scene, camera);
  env.recordFrame(dt);
  frames++; if ((fpsT += dt) > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; }
}

// 처음 놓기
{
  const c = st.car, r = streamer.nearestRoad(spawn.x, spawn.z, 80);
  if (r) { c.pos.set(r.x + r.dx * 12, 0, r.z + r.dz * 12); c.yaw = Math.atan2(-r.dx, -r.dz); }
  coll.push(c.pos, 1.7); c.pos.y = heightAt(c.pos.x, c.pos.z); car.position.copy(c.pos); car.rotation.y = c.yaw;
  coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z);
  streamer.update(st.pos, null, true);
}
loop();

const tick = (n = 1, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) {
    if (st.mode === 'walk') updateWalk(dt); else if (st.mode === 'drive') updateCar(dt); else updateFly(dt);
    updateCamera(dt);
  }
};

window.__game = {
  get snu() { return zones.get('snu'); },
  get perf() { return env.perf; },
  zones, streamer, env, hanRiver, online: univOnline, manifest, st, teleport, shot, endShot, setMode, renderer, scene, camera, keys, tick,
};
