// The museums as they are built and visited: shapes of the published size with their faces outwards, halls in which every case can be reached and nothing overlaps,
// and a visit through the door, past the pieces and out again with nothing left behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createForms, ears } from '../public/museums/forms.js';
import { fitOut } from '../public/museums/fit.js';
import { createMuseums } from '../public/museums/index.js';
import { createSink } from '../public/museums/mesh.js';
import { enterMuseum } from '../public/museums/room.js';
import { hallAt, planMuseum, standOf } from '../public/museums/plan.js';
import { SHAPES } from '../public/museums/shapes/index.js';
import { createWalker, free, placeEye, route, walk } from '../public/museums/walk.js';

const { abs, hypot, max, min, PI } = Math, run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const dir = new URL('../public/data/museums/', import.meta.url), museums = fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(new URL(f, dir))));

{ // an outline with a notch is covered once
  const P = [[0, 0], [4, 0], [4, 3], [2, 1], [0, 3]], area = ears(P).reduce((s, [a, b, c]) => s + ((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])) / 2, 0);
  assert(abs(area - 8) < 1e-9);
}
// ---- shapes
function measure(k, size) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; let n = 0, wrong = 0;
  SHAPES[k][0](createForms({ tri(a, b, c, col, N) {
    n++;
    for (const p of [a, b, c]) p.forEach((v, i) => { assert(Number.isFinite(v), k); lo[i] = min(lo[i], v); hi[i] = max(hi[i], v); });
    for (const v of [col].flat(2)) assert(v >= 0 && v < 1.6, `${k}: colour ${v}`);
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = N[0].map((v, i) => v + N[1][i] + N[2][i]);
    if (hypot(...x) > 1e-12 && x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) wrong++;
  } }), size);
  return { n, wrong, w: hi[0] - lo[0], h: hi[1] - lo[1], d: hi[2] - lo[2], low: lo[1], top: hi[1] };
}
const pieces = museums.flatMap(m => [...m.halls.flatMap(h => h.show), ...(m.yard || [])]).filter(q => q.k);
for (const q of pieces) {
  const g = measure(q.k, q.size), s = q.size;
  assert(g.wrong < g.n * .04, `${q.ko}: ${g.wrong} of ${g.n} faces look inwards`);
  assert(g.n < 17000, `${q.ko}: ${g.n} triangles`);
  if (s.h && !['shoes', 'album', 'arhats', 'plate'].includes(q.k)) assert(abs(g.top / s.h - 1) < .035, `${q.ko}: ${g.top.toFixed(3)} m high for ${s.h}`);
  const across = { boat: [g.w, s.l], zither: [g.w, s.l], coffin: [g.w, s.l], guardian: [g.d, s.l], cannon: [g.d, s.l], shoes: [g.d, s.l], landscape: [g.w, s.s], face: [g.w, s.d], mirror: [g.w, s.d], bell: [g.w, s.d], niche: [g.w, s.w], album: [g.w / 2, s.w], wheels: [g.w, s.w], flame: [g.w, s.w], relicjar: [g.w, s.d] }[q.k];
  if (across) assert(abs(across[0] / across[1] - 1) < .13, `${q.ko}: ${across[0].toFixed(3)} for ${across[1]}`);
  const st = standOf(q);
  if (q.k !== 'pagoda') assert(g.w <= st.w + .13 && g.d <= st.d + .2, `${q.ko}: ${g.w.toFixed(2)} x ${g.d.toFixed(2)} on a stand for ${st.w.toFixed(2)} x ${st.d.toFixed(2)}`);
}

// ---- plans: nothing overlaps, and everything can be reached from the door
let most = 0;
for (const m of museums) {
  const P = planMuseum(m), over = (a, b) => a[0] < b[2] - .01 && b[0] < a[2] - .01 && a[1] < b[3] - .01 && b[1] < a[3] - .01;
  assert(P.solids.every(s => s[0] > P.ext[0] && s[2] < P.ext[1] && s[1] > P.ext[2] && s[3] < P.ext[3]), m.id);
  P.solids.forEach((a, i) => { assert(!P.walls.some(b => over(a, b)), `${m.id}: a case in a wall`); assert(!P.solids.some((b, j) => j > i && over(a, b)), `${m.id}: two cases in one place`); });
  assert.equal(P.shows.length + P.islands.length, m.halls.reduce((a, h) => a + max(1, h.show.length), 0));
  for (const v of [...P.views, ...P.posts, ...P.shows.map(s => ({ x: s.front[0], z: s.front[1] }))]) {
    assert(free(P, v.x, v.z), `${m.id}: nobody can stand at ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`);
    const way = route(P, [0, -1.1], [v.x, v.z]);
    assert(way, `${m.id}: no way to ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`);
    way.forEach((p, i) => { for (let k = 1; i && k < 12; k++) { const q = way[i - 1].map((a, e) => a + (p[e] - a) * k / 12); assert(free(P, ...q, .2), `${m.id}: the way goes through something at ${q}`); } });
  }
  // the round: each hall opens into the next, the last into the lobby
  for (const h of P.halls.slice(1)) assert(h.openings.length === 2, `${m.id}: hall ${h.i} has ${h.openings.length} doors`);
  assert.equal(P.halls[0].openings.length, 3);
  for (const s of P.shows) assert.equal(hallAt(P, s.x, s.z).i, s.hall);
  // the eye never leaves the hall through a wall
  const c = createWalker(), eye = {}, target = {};
  for (const v of P.views) for (const yaw of [0, 1.5, 3, 4.5]) { Object.assign(c, { x: v.x, z: v.z, back: 0 }); placeEye(P, c, { yaw, pitch: .2, dist: 4, own: false }, eye, target); assert(c.back <= .36 || !P.walls.some(b => eye.x > b[0] && eye.x < b[2] && eye.z > b[1] && eye.z < b[3]), `${m.id}: the eye is in a wall`); }
  // built
  const { solid, glass, triangles } = run(fitOut(P, createSink));
  assert(solid.p.every(Number.isFinite) && glass.p.length > 0);
  let dark = 0, count = 0;
  for (let i = 0; i < solid.l.length; i += 4) if (solid.l[i + 3] >= 80 && solid.l[i + 3] < 112) { count++; if (solid.l[i + 1] < 70) dark++; }
  assert(!count || dark / count < .25, `${m.id}: ${dark} of ${count} corners of gold lie in the dark`);
  most = max(most, triangles);
}
assert(most < 175000, `${most} triangles in a museum`);
{ // walking: along the wall, not through it
  const P = planMuseum(museums[0]), c = createWalker();
  for (let i = 0; i < 400; i++) walk(P, c, .05, 1, .3, PI * .25, true);
  assert(free(P, c.x, c.z, .29) && hypot(c.x, c.z + 1.1) > 4);
}

// ---- a whole visit, with the page, the clock and the renderer played
const later = globalThis.setTimeout, classes = new Set(), pen = new Proxy({}, { get: (t, k) => t[k] ?? (k === 'measureText' ? s => ({ width: s.length * 9 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
const element = () => ({ style: {}, dataset: {}, append() {}, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getBoundingClientRect() {}, prepend() {}, getContext: () => pen, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, get ownerDocument() { return document; } });
globalThis.document = { createElement: element, getElementById: () => null, body: element(), head: element(), baseURI: 'http://game/', defaultView: globalThis };
document.body.classList = { add: (...a) => a.forEach(k => classes.add(k)), remove: (...a) => a.forEach(k => classes.delete(k)), contains: k => classes.has(k) };
globalThis.addEventListener ||= () => {};
globalThis.ResizeObserver ||= class { observe() {} disconnect() {} };
globalThis.setTimeout = (f, ms) => later(f, min(ms, 1));
const museum = museums.find(m => m.id === 'gongju'), { gate } = museum, scene = new THREE.Scene(), drawn = [], render = sc => drawn.push(sc), renderer = { render };
const st = { pos: new THREE.Vector3(gate.x, 20, gate.z), mode: 'walk', camDist: 9, camYaw: 1, camPitch: .2 }, person = new THREE.Group(), citizens = Array.from({ length: 40 }, (_, i) => ({ uuid: i + 5, age: 30 })), npc = { life: { n: { uuid: 1 } }, citizens };
scene.add(person);
const wallet = { stats() { return { won: 0 }; }, xp: 0, addWon() {}, addXp(n) { this.xp += n; } }, said = [], asked = [];
globalThis.__god = { s: {}, sv() {} };
const g = globalThis.__game = { st, scene, npc, renderer, camera: new THREE.PerspectiveCamera(), keys: new Set(), velVec: new THREE.Vector3(), getPerson: () => person, heightAt: () => 20, clockH: () => 12, mobile: { lowSpecActive: true }, manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 } }, ensureQuests: async () => wallet, toast: t => said.push(t) };
globalThis.fetch = async u => { asked.push(String(u)); return { ok: true, json: async () => museums.find(m => String(u).includes(m.id)) }; };
const wait = async f => { for (let i = 0; i < 6000 && !f(); i++) await new Promise(r => later(r, 1)); assert(f(), 'waited in vain'); }, today = Date.now;
Date.now = () => Date.UTC(2026, 11, 29, 3);

const layer = createMuseums({ THREE }, scene), step = () => scene.userData.nearby.step(.1, st.pos);
step(); await wait(() => layer.live.get('gongju')?.it);
assert(asked.length === 1 && asked[0].endsWith('gongju.json'), 'only the file of this museum was fetched');
const site = layer.live.get('gongju').it, offers = () => { const out = []; site.near(st.pos.x, st.pos.z, out); return out; };
assert.equal(site.state, 'open'); assert.match(offers()[0].label, /들어가기/);
// A short walk while the interior loads can still cross the actual door radius.
st.pos.x = gate.x + 5;
const fastTimer = globalThis.setTimeout;
globalThis.setTimeout = (done, ms) => {
  if (ms === 320) st.pos.x += 2;
  return fastTimer(done, ms);
};
try { await offers()[0].run(); } finally { globalThis.setTimeout = fastTimer; }
assert(!site.room && !st.seat && !st.home && renderer.render === render, 'walked beyond the door during entry');
assert.equal(st.pos.x, gate.x + 7);
st.pos.x = gate.x;
offers()[0].run(); await wait(() => site.room);
const { room } = site;
assert(st.home.active && st.seat && renderer.render !== render && classes.has('hm-in'));
renderer.render(scene, g.camera);
assert.equal(drawn.at(-1), room.scene, 'the halls are drawn in place of the city'); assert.equal(person.parent, scene, 'and the visitor given back to the city after it');
await wait(() => room.crew);
assert(npc.guestOnly && npc.guests.length >= 6);
const walkers = room.crew.walkers, before = walkers.map(w => [w.x, w.z]);
for (let i = 0; i < 900; i++) { st.seat(.1); for (const w of walkers) assert(free(room.plan, w.x, w.z, .1), `a visitor in a case at ${w.x}, ${w.z}`); }
assert(walkers.some((w, i) => hypot(w.x - before[i][0], w.z - before[i][1]) > 1), 'visitors go round');
for (const s of room.plan.shows) {
  room.to(...s.front);
  const out = []; st.home.near(out);
  const look = out.sort((a, b) => a.d - b.d)[0];
  assert.match(look.label, /살펴보기/); assert(look.label.includes(s.q.ko), `${look.label} at ${s.q.ko}`);
  look.run(); await wait(() => said.some(t => t.includes(s.q.ko) && t.startsWith('🔍')));
  await wait(() => said.some(t => t.startsWith('📏') && t.includes(String(s.q.dims[0][1]))));
}
await wait(() => wallet.xp >= 5 * room.plan.shows.length + 30);
let gone = 0;
room.root.traverse(o => o.geometry?.addEventListener('dispose', () => gone++));
room.to(0, -1);
const out = []; st.home.near(out);
out.find(o => /밖으로/.test(o.label)).run();
assert.deepEqual([st.home, st.seat, renderer.render, npc.guests.length, npc.guestOnly, room.scene.children.length, gone], [null, null, render, 0, false, 0, 3]);
assert.deepEqual(st.pos.toArray(), [gate.x, 20, gate.z]);
assert(!classes.has('hm-in') && !classes.has('mu-in'));

// closing time puts everybody out, whoever is taken elsewhere is not brought back, and going away while the halls are being built leaves nothing
await site.enter(); g.clockH = () => 18.2;
for (let i = 0; i < 12 && site.room; i++) st.seat?.(.1);
assert.equal(site.room, null); assert(said.some(t => t.includes('관람 시간이 끝나')));
for (let i = 0; i < 8; i++) step();
assert.match(offers()[0].label, /닫힌 까닭/);
g.clockH = () => 12;
for (let i = 0; i < 8; i++) step();
await site.enter();
assert(site.room); st.pos.set(0, 3, 0); st.tpFrom = {};
assert.equal(st.seat(.1), false);
assert.deepEqual(st.pos.toArray(), [0, 3, 0]); assert.equal(site.room, null);
st.pos.set(gate.x, 20, gate.z); step(); await wait(() => layer.live.get('gongju')?.it);
const late = enterMuseum({ K: layer.live.get('gongju').it.K, museum, at: gate, low: true, onStep() {}, near() {}, onLeave() {} });
st.pos.set(0, 3, 0);
assert.equal(await late, null); assert.equal(st.home, null); assert.equal(renderer.render, render);

// what stands outdoors comes with the player and goes again
for (const [id, name] of [['naju', 'museum-porch'], ['jinju', 'museum-yard']]) {
  const m = museums.find(q => q.id === id), here = () => scene.children.filter(o => o.name === name);
  st.pos.set(m.gate.x, 20, m.gate.z); step(); await wait(() => layer.live.get(id)?.it);
  for (let i = 0; i < 12; i++) step();
  assert.equal(here().length, 1, name);
  const n = here()[0].geometry.attributes.position.count / 3;
  assert(n < 6000, `${name}: ${n} triangles`);
  st.pos.set(0, 3, 0); step();
  assert.equal(here().length, 0);
}
// From the Open Plaza, up both flights, through the galleries and back.
// Use normal input the whole way, including the bridge and the blind turn.
st.pos.set(174.8, 20, 4720.2);
step(); await wait(() => layer.live.get('seoul')?.it);
const central = layer.live.get('seoul').it, choices = [];
central.near(st.pos.x, st.pos.z, choices);
assert.match(choices[0].label, /국립중앙박물관 들어가기/);
await choices[0].run();
const east = central.room, c = east.walker;
assert.equal(east.root.children.length, 3);
most = max(most, east.triangles);
assert(east.triangles < 175000);
// Measure the completed models above their plinths, after all local transforms.
const vertices = east.root.getObjectByName('museum-halls').geometry.attributes.position;
for (const [i, show] of east.plan.shows.entries()) {
  const [x, z, radius, base] = i ? [show.front[0], -38, .6, 6.46] : [0, -103, 3, .29];
  let top = base;
  for (let j = 0; j < vertices.count; j++) {
    if (abs(vertices.getX(j) - x) > radius || abs(vertices.getZ(j) - z) > radius) continue;
    const y = vertices.getY(j);
    if (y < base + (i ? 2 : 15)) top = max(top, y);
  }
  assert(abs((top - base) * 100 - show.q.dims[0][1]) < .1, show.q.ko);
}
const { rooms, cases, floors } = east.plan;
assert.equal(new Set(rooms.map(r => r.code)).size, 34);
assert.equal(new Set(cases.map(item => item.model)).size, cases.length);
assert.equal(cases.length, 43);
for (const [model, side, level] of [['axe', 1, 0], ['crown', 1, 0], ['tile', -1, 0], ['fish', -1, 0], ['royal', -1, 0],
  ['book', -1, 1], ['helmet', 1, 1], ['moon', -1, 2], ['amphora', 1, 2]]) {
  const item = cases.find(c => c.model === model);
  assert.equal(item.side, side, model);
  assert.equal(item.level, level, model);
}
for (const room of rooms) assert(cases.some(item => item.room === room.room));
for (const [i, f] of floors.entries()) {
  const floor = { ext: east.plan.ext, solids: f.solids, walls: [...f.walls, ...f.rails] };
  for (const item of cases.filter(item => item.level === i)) {
    const { front, x, z, side, ko, y } = item;
    assert(free(floor, ...front, .34), ko);
    assert(route(floor, [15 * side, -27], front)?.length, ko);
    assert(east.plan.examining({ x: front[0], z, y }, -side * PI / 2), ko);
    assert(!east.plan.visible(x, y + .5, z), ko);
    east.walker.y = y;
    east.to(...front);
    assert(actions().some(o => o.label.includes(ko)), ko);
  }
}
east.walker.y = 0;
east.to(0, -4);
function go(x, z, height) {
  g.keys.add('KeyW'); g.keys.add('ShiftLeft');
  for (let j = 0; j < 500; j++) {
    const d = hypot(c.x - x, c.z - z);
    if (d < .01) break;
    st.camYaw = Math.atan2(c.x - x, c.z - z);
    st.seat(min(.1, d / 2.7));
  }
  g.keys.clear();
  assert(hypot(c.x - x, c.z - z) < .01, 'could not reach ' + [x, z] + ' from ' + [c.x, c.z]);
  assert.equal(st.pos.y, 20 + height);
}
function actions() { const out = []; st.home.near(out); return out; }
for (let i = 0; i < 32; i++) renderer.render(scene, g.camera);
assert(g.camera.position.z < 4720.2 - .95, 'entrance doors behind camera');
go(-12, -4, 0); go(-12, -20, 6);
assert.equal(east.plan.visible(0, 7, -103), false);
go(-12, -44, 12);
assert(!actions().length);
for (let j = 0; j < 60; j++) east.plan.move(c, c.x + .1, c.z);
assert(c.x < -8, 'upper gallery guard');
go(-12, -44, 12); go(-12, -63, 12); go(12, -63, 12);
go(12, -20, 6); go(12, -63, 12); go(-12, -63, 12);
go(12, -63, 12); go(12, -20, 6);
go(12, -27, 6); go(19, -27, 6); go(19, -33.5, 6); go(22.8, -33.5, 6); go(22.8, -35.9, 6);
assert.match(actions()[0].label, /금동반가사유상/);
assert(east.plan.examining(c, 0));
go(25.8, -35.9, 6); assert.match(actions()[0].label, /7세기/);
go(25.8, -33.5, 6); go(19, -33.5, 6); go(19, -27, 6); go(12, -27, 6);
go(12, -20, 6); go(12, -4, 0);
go(0, -4, 0); go(0, -98.4, 0);
assert.match(actions()[0].label, /경천사 십층석탑/);
go(0, -1.5, 0); assert.match(actions()[0].label, /밖으로/);
actions()[0].run();
assert.equal(central.room, null);
assert.equal(renderer.render, render);
assert.deepEqual(st.pos.toArray(), [174.8, 20, 4720.2]);
layer.dispose();
assert.equal(scene.children.length, 1);
Date.now = today; globalThis.setTimeout = later;
console.log(`museums-build: ${museums.length + 1} museums, ${pieces.length + east.plan.shows.length} shapes, at most ${most} triangles inside`);
process.exit(0);
