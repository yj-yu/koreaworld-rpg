// 지방 밤하늘(public/journey/night-sky.js): 맑은 밤, 서울,광역시 도심에서 먼 시골에서 별과 은하수(새 셰이더 하나, 외부 그림 없음).
// 밝기 = 밤 x 맑음(날씨, 흐림) x 어둠(1 - 빛 공해). 실제 three 로 공(재질,크기,따라가기,서서히 밝아짐,꺼짐), A/B 단추, city-discovery 연결, 셰이더 모양
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
// 게임이 모듈에 주는 것은 src/three-ns.js(__game.THREE): 공은 그것으로 만듦
import * as NS_THREE from '../src/three-ns.js';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const NS = await import('../public/journey/night-sky.js');
const { lightPollution, lightSources, skyAmount, createNightSky, VERT, FRAG, DOME_R, CLARITY, LP, BAND_POLE } = NS;
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { MAP_DATA } = await import('../public/journey/map-data.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const src = lightSources(CITY_DATA.cities, toXZ);
const at = (la, lo, o = {}) => { const [x, z] = toXZ(la, lo); return skyAmount({ tod: 'night', weather: 'clear', ovc: 0, x, z, sources: src, ...o }); };

// 1. 빛 공해와 밝기
assert.equal(src.filter(s => s.kind === 'metro').length, 6); assert.equal(src.filter(s => s.kind === 'seoul').length, 1);
assert.equal(at(37.5665, 126.978).amt, 0, 'Seoul City Hall: no stars');
assert.equal(at(37.45, 127.05).amt, 0, "Seoul suburbs within 18 km");
const bs = CITY_DATA.cities.find(c => c.id === '부산');
assert.equal(at(bs.lat, bs.lon).amt, 0, 'Busan downtown');
const bs10 = at(bs.lat + 0.09, bs.lon); assert.ok(bs10.dark > 0 && bs10.dark < 1, 'partly dark 10 km out ' + bs10.dark);
const gn = CITY_DATA.cities.find(c => c.id === '강원 강릉시');
assert.ok(Math.abs(at(gn.lat, gn.lon).dark - (1 - LP.town[2])) < 1e-9, 'town centre: dimmed, not black');
// 시골: 지도 땅 칸 가운데 별이 다 보이는 곳이 많음
const { lon0, lat0, dlon, dlat, nx, ny } = MAP_DATA.grid;
let land = 0, darkN = 0, rural = null;
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (MAP_DATA.rows[j][i] !== '.') { land++; const la = lat0 - (j + 0.5) * dlat, lo = lon0 + (i + 0.5) * dlon, s = at(la, lo); if (s.dark >= 0.999) { darkN++; rural ||= [la, lo]; } }
assert.ok(darkN / land > 0.5, `dark land cells ${darkN}/${land}`);
const r0 = at(...rural);
assert.equal(r0.amt, 1);
assert.equal(at(...rural, { tod: 'noon' }).amt, 0); assert.equal(at(...rural, { tod: 'sunset' }).amt, 0);
assert.equal(at(...rural, { weather: 'rain' }).amt, 0); assert.equal(at(...rural, { weather: 'snow' }).amt, 0);
assert.equal(at(...rural, { weather: 'haze' }).amt, CLARITY.haze); assert.equal(at(...rural, { weather: 'wind' }).amt, CLARITY.wind);
assert.equal(at(...rural, { ovc: 0.5 }).amt, 0.5, 'overcast follows the sky cloud uniform');
assert.equal(lightPollution(0, 0, []), 0);

// 2. 공(실제 three)
const scene = new THREE.Scene();
const skyU = { uOvc: { value: 0 } }; scene.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ uniforms: skyU })), { name: 'sky' }));
let T = 0;
const [rx, rz] = toXZ(...rural);
const G = { st: { pos: { x: rx, z: rz } }, env: { tod: 'night' }, weather: { mode: 'clear' } };
const ns = createNightSky({ THREE: NS_THREE, scene, G, cities: CITY_DATA.cities, toXZ, now: () => T });
const cam = new THREE.PerspectiveCamera(65, 1.6, 0.3, 24e3); cam.position.set(rx, 120, rz);
const m = ns.mesh;
assert.ok(scene.children.includes(m) && m.material === ns.material);
assert.equal(m.material.name, 'journey-night-sky');
assert.ok(m.material instanceof THREE.ShaderMaterial && m.material.transparent && !m.material.depthWrite && m.material.depthTest && m.material.blending === THREE.AdditiveBlending && m.material.side === THREE.BackSide && m.material.side === 1 && m.material.fog === false);
assert.ok(m.geometry.parameters.radius === DOME_R && DOME_R < 24e3 && rd('src/main.js').includes('CAMERA_NEAR, 24e3)'), 'dome inside the camera far plane');
assert.ok(!m.frustumCulled);
assert.equal(ns.update(cam), 0); assert.equal(m.visible, false, 'starts at 0');
const step = (s, n = 1) => { let v = 0; for (let i = 0; i < n; i++) { T += s * 1000; v = ns.update(cam); } return v; };
step(0.5); assert.ok(ns.amount > 0 && ns.amount < 0.5 && m.visible, 'fades in ' + ns.amount);
step(0.1, 60); assert.ok(ns.amount > 0.95, 'reaches full ' + ns.amount);
assert.ok(m.position.equals(cam.position), 'follows the camera');
assert.ok(Math.abs(m.material.uniforms.uAmt.value - ns.amount) < 1e-12 && m.material.uniforms.uTime.value > 0);
assert.deepEqual(ns.state, r0);
// 흐림(하늘 uOvc), 비, 서울로 순간이동: 꺼짐
skyU.uOvc.value = 0.6; step(0.1, 80); assert.ok(Math.abs(ns.amount - 0.4) < 0.02, 'overcast 0.6 ' + ns.amount); skyU.uOvc.value = 0;
G.weather.mode = 'rain'; step(0.1, 80); assert.equal(ns.amount, 0); assert.equal(m.visible, false, 'rain: not drawn');
G.weather.mode = 'clear'; step(0.1, 80); assert.ok(ns.amount > 0.95);
G.env.tod = 'morning'; step(0.1, 80); assert.equal(m.visible, false, 'morning: off'); G.env.tod = 'night';
const [sx, sz] = toXZ(37.5665, 126.978); G.st.pos.x = sx; G.st.pos.z = sz; step(0.1, 80); assert.equal(m.visible, false, 'Seoul: off');
// A/B: 미리 보기(서울에서도), 끄기
ns.preview(1); step(0.1, 80); assert.ok(ns.amount > 0.95, 'preview forces stars');
ns.setEnabled(false); step(0.1, 80); assert.equal(m.visible, false, 'disabled for B side');
ns.setEnabled(true); ns.preview(null); step(0.1, 80); assert.equal(m.visible, false, 'back to conditions');
ns.dispose(); assert.ok(!scene.children.includes(m));

// 3. 셰이더: 새것, 혼자 섬(텍스처,외부 그림 없음), 쓰는 uniform 이 재질에 있음, 괄호 맞음, 밝기 0 이면 버림, 지평선 아래 없음
const bal = s => { let d = 0; for (const ch of s) { if (ch === '{' || ch === '(') d++; if (ch === '}' || ch === ')') d--; if (d < 0) return false; } return d === 0; };
assert.ok(bal(VERT) && bal(FRAG));
assert.ok(!/texture|sampler|#include/.test(VERT + FRAG), 'no textures, no three chunks');
for (const u of FRAG.match(/uniform\s+\w+\s+([\w, ]+);/g).flatMap(l => l.replace(/uniform\s+\w+\s+/, '').replace(';', '').split(',').map(s => s.trim()))) assert.ok(u in m.material.uniforms, 'uniform ' + u);
assert.ok(/if \(up <= 0\.0 \|\| uAmt <= 0\.0\) discard;/.test(FRAG) && /smoothstep\(0\.0, 0\.18, d\.y\)/.test(FRAG));
assert.ok(/void main\(\)/.test(VERT) && /varying vec3 vDir;/.test(VERT) && /varying vec3 vDir;/.test(FRAG) && /gl_FragColor = vec4\(/.test(FRAG));
assert.ok(Math.abs(Math.hypot(...BAND_POLE) - 1) < 0.01);
// GLSL smoothstep 는 edge0 < edge1 이어야 정의됨
for (const mm of FRAG.matchAll(/smoothstep\(([\d.]+), ([\d.]+),/g)) assert.ok(+mm[1] < +mm[2], 'smoothstep edges ' + mm[0]);
assert.ok(!/smoothstep\(size, 0\.0/.test(FRAG));
// 다른 재질,셰이더 파일을 건드리지 않음(새 파일만): 이 패치가 바꾸는 셰이더 자료 없음
assert.ok(!rd('public/data/streamer-shaders.json').includes('journey-night-sky') && !rd('src/environment.js').includes('night-sky'));

// 4. city-discovery 연결: 게임 장면이 있으면 공 하나, requestAnimationFrame 고리, __game.nightSky
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => {};
const scene2 = new THREE.Scene(), G2 = { st: { mode: 'walk', pos: { x: rx, z: rz }, camYaw: 0, camPitch: 0.28, camDist: 7 }, env: { tod: 'night' }, weather: { mode: 'clear' }, map: { dest: null }, scene: scene2, THREE: NS_THREE, camera: cam };
Object.defineProperty(G2, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G: G2 });
assert.ok(G2.nightSky && cd.nightSky === G2.nightSky && scene2.children.filter(o => o.name === 'journey-night-sky').length === 1, 'one dome added');
assert.equal(G2.nightSky.material.side, THREE.BackSide, 'built from the game namespace: dome faces inward');
const before = rafQ.length; rafQ.shift()(); assert.ok(rafQ.length >= before, 'frame loop keeps going');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/night-sky.js')));

console.log(`[PASS] night sky: brightness = night x clarity (weather, overcast uniform) x darkness (light pollution from Seoul, 6 metro cities, ${src.length - 7} towns); ${darkN}/${land} map land cells fully dark; one additive dome (r ${DOME_R} m < far plane), fades in, follows the camera, off by day, rain, snow and in Seoul; A/B enable and preview; new self-contained shader (no textures), wired from city-discovery`);
