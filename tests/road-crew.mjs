// 막아 둔 차로의 사람과 순찰차 (public/traffic-ext/road-crew.js, dispatch.js post, roadworks.js): 서울 논현 둘레의 실제 길과 교통에서 본다.
//  1. 음주단속 검문소: 순찰차는 거리의 순찰차 한 대가 라바콘 안 바깥 차로에 경광등만 켜고 서 있고, 상자로 만든 차와 인형은 없다
//  2. 경찰관은 신호봉을 흔들고, 차에 살짝 치이면 넘어졌다가 제자리로 돌아오고, 세게 치이면 쓰러진 사람 목록에 오르고 수배가 오른다. 그동안 검사하지 않는다
//  3. 병원으로 실려 가면 한참 뒤 안 보일 때만 다른 사람이 나온다. 순찰차가 없어져도 같다
//  4. 공사장 신호수도 같은 사람이다. 시간이 끝나면 모두 돌려준다
// Run: node tests/road-crew.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { personDouble } from './helpers/person-double.mjs';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { EXC_AT, chainLoc } from '../public/traffic-ext/roadworks.js';
import { RELIEF } from '../public/traffic-ext/road-crew.js';
import { within } from '../public/life/blow.js';
import { casualties as CA } from '../public/life/casualties.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), manifest = json('chunks/manifest.json'), world = json('data/world-static.json'), O = manifest.origin;
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
globalThis.dispatchEvent = () => true;
globalThis.fetch = async u => { const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, ''); if (!fs.existsSync(p)) return { ok: false, status: 404 }; const b = fs.readFileSync(p); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) }; };
const three = await import('../src/three-ns.js'); globalThis.__koopLib = { THREE: { ...three }, ldJ: () => null, mkEl: el };
let alive = 0;
const avatar = { makeDouble: async (...a) => { const d = personDouble(...a), off = d.dispose; alive++; d.dispose = () => { alive--; off(); }; return d; } };
setTrafficMeta(json('data/traffic-meta.json')); setFleetSpecs(world.fleetSpecs); await loadTrafficPack('models/traffic-pack.fmb');
// 검문 자리는 날짜로 뽑으므로 하루에 고정한다: 2026-12-25(금) 23시
{ const real = Date.now.bind(Date), t0 = real(), FIXED = Date.UTC(2026, 11, 25, 14); Date.now = () => FIXED + (real() - t0); }

const st = { pos: new THREE.Vector3((127.0215 - O.lon) * O.kx, 0, (O.lat - 37.5111) * O.kz), mode: 'walk', yaw: 0, camYaw: 0, vy: 0, onGround: true, car: { pos: new THREE.Vector3(0, -500, 0), yaw: 0, speed: 0 } }, scene = new THREE.Scene(), stars = [];
const G = globalThis.__game = { env: { tod: 'night' }, hour: 23, weekday: 5, chk: true, weather: { mode: 'clear', snowCover: 0, normalDays: () => [{ lo: 15, hi: 25 }] }, avatar, ensureAvatar: async () => avatar, scene, st, fleet: { currentSpec: { kind: 'car', length: 4.6, width: 1.85, mass: 1.5 }, root: new THREE.Object3D() } };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: world.busLines, streamer: null });
await T.readySignals;
const steps = async (n, each) => { for (let i = 0; i < n; i++) { T.update(1 / 30, st.pos, null, null); each?.(i); if (i % 10 === 0) await new Promise(r => setTimeout(r, 2)); } };
const until = async (f, s, why, each) => { for (let i = 0; i < s * 10 && !f(); i++) await steps(3, each); assert.ok(f(), why()); };
G.traffic = { wanted: { add: (n, why) => stars.push([n, why]) }, get agents() { return T.agents; }, get dispatch() { return T.dispatch; }, parked: [] };
T.onTeleport(st.pos); await steps(60);

// ---- 1. 검문소 ----
const crewOf = () => T.dispatch?.services.find(s => s.posts), postOf = z => crewOf()?.posts.get(z);
let zone = null; await until(() => zone = [...(T.roadworks?.zones.values() || [])].find(z => z.chk), 60, () => 'a checkpoint near Nonhyeon ' + JSON.stringify(T.stats().roadworks), i => { if (i % 90 === 0) st.camYaw += 2; });
await until(() => postOf(zone)?.run, 60, () => 'its patrol car: ' + T.dispatch.why + JSON.stringify(T.dispatch.stats));
const { run } = postOf(zone), ag = run.ag, m = ag.motion, on = () => { const [e, s] = chainLoc(zone.ch, zone.s1 + EXC_AT); return { e, s }; };
assert.ok(ag.kind === 'police' && ag.active && ag.sr && ag.quiet && run.state === 'there', 'a street patrol car, lights on, siren off');
await steps(90); { const q = on(); assert.equal(ag.edge, q.e); assert.ok(Math.abs(m[0] - q.s) < .5 && ag.lane === zone.lane && m[1] === 0, `stands in the closed lane (${ag.lane} of ${zone.lane}, ${m[0]} at ${q.s})`); }
assert.ok(Math.hypot(m[4] - run.x, m[6] - run.z) < .5, 'and stays where it was put');
const works = scene.getObjectByName('regional-roadworks').geometry.attributes.color, colours = new Set(); for (let i = 0; i < works.count; i++) colours.add([works.getX(i), works.getY(i), works.getZ(i)].map(v => v.toFixed(2)).join());
assert.ok(!colours.has('0.12,0.25,0.60') && !colours.has('0.78,1.00,0.12') && !colours.has('0.85,0.66,0.52'), 'no car of boxes and no figure in the cones mesh: ' + [...colours]);

// 경찰관: 가까이 가면 서 있다
const near = d => { const a = postOf(zone).at; st.pos.set(a.x + 60, 0, a.z + 60); }; near();
const man = () => postOf(zone).m, away = () => Math.hypot(man().x - postOf(zone).at.x, man().z - postOf(zone).at.z);
await until(() => man()?.ready && man().n.d, 20, () => 'the officer'); await steps(5);
assert.ok(!zone.empty && man().n.d.acts.playing('baton') && man().n.d.opts?.gear?.hat?.[0] !== 'helmet', 'waves the baton');
const before = T.stats().roadworks.checked || 0; await steps(30 * 90);
assert.ok(T.stats().roadworks.checked > before && run.state === 'there' && away() < .5, `cars are still checked, and nobody runs into the closure (${T.stats().roadworks.checked - before})`);
{ let over = 0; for (const a of T.agents) if (a !== ag && a.active && a.edge && Math.hypot(a.motion[4] - m[4], a.motion[6] - m[6]) < 2.2) over++; assert.equal(over, 0, 'no car stands in the patrol car'); }

// 주먹에도 맞는다: 공무집행방해로 수배가 오르고, 하던 일을 이어 간다
{ const p = man(), hit = within({ x: p.x, z: p.z + 1 }).find(q => q.ref === p); assert.equal(hit?.kind, 'officer'); assert.equal(hit.hit(12, 0, -1), 'hit'); assert.equal(stars.length, 1); assert.ok(p.say); await steps(60); assert.ok(away() < .5 && !zone.empty); CA.setHp(p.key, 100); }

// ---- 2. 차에 치인다 ----
async function ram(kmh) { // 내 차가 길을 따라 경찰관에게
  const p = man(), v = kmh / 3.6, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); st.mode = 'drive'; Object.assign(st.car, { yaw: p.yaw, speed: v, kickX: 0, kickZ: 0, drift: 0 }); st.car.pos.set(p.x + fx * 6, 0, p.z + fz * 6);
  for (let i = 0; i < 60 && !p.down; i++) { st.car.pos.x -= fx * v / 30; st.car.pos.z -= fz * v / 30; T.update(1 / 30, st.pos, null, null); }
  const hit = !!p.down; st.mode = 'walk'; st.car.pos.set(0, -500, 0); st.car.speed = 0; return hit;
}
assert.ok(await ram(12), 'a slow car knocks the officer over'); assert.ok(!man().ca && stars.at(-1)[0] === 1 && stars.at(-1)[1] === '경찰관을 차로 침'); await steps(2); assert.ok(zone.empty, 'no check while the officer is down');
await until(() => !zone.empty && away() < .5, 30, () => 'gets up and walks back'); await steps(3); assert.ok(man().n.d.acts.playing('baton'));
assert.ok(await ram(50), 'a fast car hits the officer'); const ca = man().ca; assert.ok(ca && ca.who === 'officer' && CA.list.includes(ca) && stars.at(-1)[0] === 2, 'hurt badly: on the list for the paramedics');
const first = man().id, flew = Math.hypot(man().x - postOf(zone).at.x, man().z - postOf(zone).at.z); await steps(90); assert.ok(zone.empty && man().down && Math.max(flew, away()) > 1, 'and lies where it threw them');

// ---- 3. 교대 ----
if (ca.by == null) CA.claim(ca.id, 'test'); CA.finish(ca.id, ca.by, { away: true }); await steps(3); assert.ok(!man() && zone.empty, 'taken to hospital');
{ const a = postOf(zone).at; st.pos.set(a.x + 20, 0, a.z); await steps(30 * (RELIEF + 5)); assert.ok(!man(), 'nobody appears before your eyes'); near(); st.pos.x += 240; st.pos.z += 60; }
await until(() => man()?.ready, 60, () => 'a relief out of sight', i => { if (i % 60 === 0) st.camYaw += 2; }); assert.notEqual(man().id, first);
near(); T.dispatch.runs.find(r => r === postOf(zone).run)?.cancel(); assert.ok(!postOf(zone).run); await steps(60); assert.ok(!postOf(zone).run, 'a patrol car that is gone does not come back at once');

// ---- 4. 시간이 끝난다, 공사장 신호수 ----
G.hour = 11; G.env.tod = 'noon'; st.pos.set((127.0473 - O.lon) * O.kx, 0, (O.lat - 37.5172) * O.kz); T.onTeleport(st.pos); await steps(120);
assert.ok(![...T.roadworks.zones.values()].some(z => z.chk) && !crewOf().crew.list.some(p => p.mortal === 'officer'), 'the checkpoint is packed up');
const works2 = [...T.roadworks.zones.values()][0]; assert.ok(works2, 'roadworks by day'); zone = works2; near();
await until(() => man()?.ready && man().n.d, 20, () => 'the flagger'); await steps(5); assert.ok(man().n.d.acts.playing('baton') && !postOf(zone).at.car);
assert.ok(await ram(50) && man().ca && stars.at(-1)[1] === '도로 작업자를 차로 침', 'a road worker is hit like anybody else');
T.dispose(); assert.equal(crewOf()?.crew.list.length || 0, 0); await new Promise(r => setTimeout(r, 50)); assert.equal(CA.list.length, 0, 'nobody is left on the list');
console.log(`[PASS] road crew: a real patrol car and an officer at the checkpoint, knocked down, hurt, relieved out of sight; a real flagger at the roadworks`);
process.exit(0);
