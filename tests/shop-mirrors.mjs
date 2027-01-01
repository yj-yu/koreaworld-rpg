// Mirrors in shop rooms (public/interact/room-kit.js reflect) and the hairdresser's chair (public/interact/salon.js): the
// glass is an opening with the room behind it a second time, nothing real stands in the way of the picture, a chair before a
// mirror stays free, and what a customer paid for is not lost.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : /^create(Linear|Radial)Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {})), set: (t, k, v) => (t[k] = v, true) });
class El {
  constructor(tag) { this.tag = tag; this.kids = []; this.style = {}; this.attr = {}; this.classList = { set: new Set(), add: c => this.classList.set.add(c), remove: c => this.classList.set.delete(c) }; }
  getContext() { return ctx; } appendChild(e) { this.kids.push(e); e.up = this; return e; } remove() { if (this.up) this.up.kids = this.up.kids.filter(e => e !== this); this.gone = true; }
  setAttribute(k, v) { this.attr[k] = v; } getAttribute(k) { return this.attr[k] ?? null; } all(cls) { return this.kids.flatMap(e => [...(e.className === cls ? [e] : []), ...e.all(cls)]); }
}
const body = new El('body'); globalThis.document = { createElement: t => new El(t), body, baseURI: 'http://localhost/' }; globalThis.innerWidth = 960; globalThis.innerHeight = 600;
const keys = new Set(); globalThis.addEventListener = (n, f) => n === 'keydown' && keys.add(f); globalThis.removeEventListener = (n, f) => keys.delete(f);
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const { buildInterior } = await import('../public/interact/interiors.js');
const { shopPeople } = await import('../public/interact/shop-people.js');
const { openSalon } = await import('../public/interact/salon.js');

// 1. Every plan of the shops with mirrors
const NAMES = { hair: ['머리방 가', '머리방 나', '머리방 다', '한마음 이발소'], cloth: ['옷가게 가', '옷가게 나', '옷가게 다', '동네 빈티지'], gym: ['동네헬스', '파워짐', '필라테스 봄'], photo: ['하루네컷', '봄네컷', '셀프사진 나무', '하루사진관'], laundry: ['한마음수선', '바늘수선', '옷수선 나라'] }, rooms = {}, ray = new THREE.Raycaster(); ray.layers.enableAll();
for (const [kind, names] of Object.entries(NAMES)) for (const name of names) {
  const room = buildInterior(THREE, kind, name, J.menu[kind], kind, { real: true }), M = room.mirror, E = Math.sign(M?.at); rooms[name] = room; assert.ok(M && (M.axis === 0 || M.axis === 2), name + ' has a mirror');
  room.group.updateMatrixWorld(true); const half = (M.axis ? room.D : room.W) / 2, meshes = []; let tris = 0, behind = 0;
  room.group.traverse(o => { if (!o.isMesh || !o.name.startsWith('room-')) return; meshes.push(o); o.material.side = THREE.FrontSide; tris += o.geometry.index.count / 3; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getComponent(i, M.axis) * E > M.at * E + .5) behind++; });
  assert.ok(Math.abs(M.at) <= half + 1e-6 && Math.abs(M.at) > half - .2, `${name}: the glass stands at a wall`); assert.ok(behind > 1000, name + ': the room is there a second time'); assert.ok(meshes.length <= 12 && tris < 240000, `${name}: ${meshes.length} draws, ${tris | 0} triangles`);
  // looking into the glass shows just what looking back from it shows: finish() leaves out triangles nobody can see there
  const solid = meshes.filter(m => !/glass|glow/.test(m.name)), A = M.axis, U = 2 - A; let same = 0, asked = 0;
  for (let i = 0; i < 4000 && asked < 160; i++) {
    const r = k => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1, o = new THREE.Vector3().setComponent(A, M.at).setComponent(U, (r(1) - .5) * (A ? room.W : room.D) * .95).setY(.5 + r(2) * 1.4), d = new THREE.Vector3(r(3) - .5, (r(4) - .5) * .8, r(5) - .5); d.setComponent(A, -E * (.25 + r(6))); d.normalize();
    const into = d.clone().setComponent(A, -d.getComponent(A)), eye = o.clone().addScaledVector(into, -.004); ray.far = 30; ray.set(eye, into); const near = ray.intersectObjects(solid, false)[0]; if (near && near.distance < .16) continue; // wall or frame, not glass
    ray.set(o.clone().addScaledVector(d, .02), d); const real = ray.intersectObjects(solid, false)[0]; asked++; if (!!real === !!near && (!real || Math.abs(real.distance + .02 - (near.distance - .004)) < .02)) same++;
  }
  assert.ok(asked === 160 && same >= asked * .94, `${name}: the glass shows the room (${same} of ${asked})`); // the barber's panel stands off the wall, a slanting look meets its edge
  // from the chair, or from before the glass, one looks through it
  const from = kind === 'hair' ? room.seats.filter(s => s[3] > .55).map(([x, z]) => [new THREE.Vector3(x, 1.62, z), new THREE.Vector3(-1, 0, 0)]) : kind === 'gym' ? [[new THREE.Vector3(.4, 1.72, M.at + .5), new THREE.Vector3(0, 0, -1)]] : [M.holes[0]].map(([a, b, y0, y1]) => [new THREE.Vector3().setComponent(M.axis, M.at - E * .45).setComponent(2 - M.axis, (a + b) / 2).setY((y0 + y1) / 2 + .2), new THREE.Vector3().setComponent(M.axis, E)]);
  assert.ok(from.length >= (kind === 'hair' ? 2 : 1), name); for (const [o, d] of from) { ray.set(o, d); ray.far = 30; const hit = ray.intersectObjects(meshes.filter(m => m.name !== 'room-glass'), false)[0]; assert.ok(!hit || hit.point.getComponent(M.axis) * E > M.at * E + .4, `${name}: something stands in the mirror at ${hit?.point.toArray().map(v => v.toFixed(2))} (${hit?.object.name})`); }
}

// Every chair before a mirror can be walked up to
for (const name of NAMES.hair) {
  const room = rooms[name], S = .1, hit = (x, z) => Math.abs(x) > room.W / 2 - .3 || Math.abs(z) > room.D / 2 - .3 || room.solid.some(([a, b, c, d]) => x > a - .3 && x < c + .3 && z > b - .3 && z < d + .3), seen = new Set(), todo = [[0, Math.round((room.D / 2 - 1) / S)]];
  while (todo.length) { const [i, j] = todo.pop(), k = i + ',' + j; if (seen.has(k) || hit(i * S, j * S)) continue; seen.add(k); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  const at = [...seen].map(k => k.split(',').map(v => v * S)); assert.ok(at.length > 500, name); for (const [x, z, , h] of room.seats) assert.ok(at.some(([a, b]) => Math.hypot(a - x, b - z) < 1), `${name}: nobody reaches the seat at ${x.toFixed(2)}, ${z.toFixed(2)} (${h})`);
}

// 2. A busy salon keeps a chair for the player, and its hairdresser comes to it
const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 20 + (i * 7) % 50, sex: i % 2 ? '남자' : '여자', plan: [] }));
{
  const room = rooms['머리방 가'], P = { pool: () => citizens, citizens, meshes: [], guests: [], nearAv: { ownShade: true } }; new THREE.Scene().add(room.group); room.group.position.set(100, 20, 200); room.mirror = null;
  const sp = shopPeople({ G: {}, N: P, room, O: room.group.position, name: '머리방 가', kind: 'hair', sk: 'hair', J: { ...J, crowd: { ...J.crowd, hair: [[0, 24, 1]], def: [[0, 24, 1]] } }, hourNow: () => 14, T: J.t, fmt: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), THREE, LAYER: 5, low: false, dayMul: 1 });
  const chairs = room.seats.filter(s => s[3] > .55), free = () => chairs.filter(([x, z]) => !sp.taken(x, z)); let least = 9; const step = async n => { for (let i = 0; i < n; i++) { sp.update(1 / 30, 3, 3); if (i % 5 === 0) await new Promise(r => setImmediate(r)); least = Math.min(least, free().length); } };
  await step(1500); assert.ok(least >= 1, 'a chair before a mirror is free');
  const [x, z, yaw, h] = chairs.at(-1), near = () => sp.info().list.filter(p => p[2] === 'staff').map(p => Math.hypot(p[5] - x, p[6] - z)).sort((a, b) => a - b)[0]; sp.sit(x, z); sp.attend({ x, z, yaw, h }); await step(400); assert.ok(near() > .4 && near() < .75, 'the hairdresser stands at the chair: ' + near().toFixed(2));
  sp.attend(null); await step(400); assert.ok(near() > 1, 'and goes back'); sp.dispose();
}

// 3. The visit: try, undo, keep. Getting up keeps the new hair, leaving without a choice keeps the visit
const wait = ms => new Promise(r => setTimeout(r, ms)), look = { id: 'm-suit-head', colour: null };
const avatar = () => { let p = { ...look }, saved = 0; return { get saved() { return saved; }, get p() { return p; }, hairdresser: async () => ({ styles: [['f-bob', '단발'], ['m-crop', '텍스처 크롭'], ['m-suit-head', '옆 가르마']].map(([id, name], tile) => ({ id, name, tile })), colours: ['#1A1A1A', '#b18a53'], get now() { return { ...p }; }, get changed() { return JSON.stringify(p) !== JSON.stringify(look); }, put(o) { p = { ...p, ...o }; }, undo() { p = { ...look }; }, keep() { saved++; } }) }; };
async function visit(dye) {
  const a = avatar(), asked = [], out = []; const s = await openSalon({ D: document, camera: new THREE.PerspectiveCamera(70, 1.6), dye, sex: 'm', seat: { x: -2.1, z: 0, yaw: -Math.PI / 2, h: .61 }, avatar: a, room: { mirror: { axis: 0, at: -3.3 }, group: { position: new THREE.Vector3(10, 2, 5) } }, people: { attend: (...v) => asked.push(v) }, T: J.t, tr: t => t, cue() {}, toast: t => out.push(t), done: v => out.push(v) });
  return { a, s, asked, out, box: body.all('ci-salon')[0] };
}
{
  const v = await visit(false), cards = v.box.all('ci-salon-cut'), [undo, keep] = v.box.all('ci-salon-hd')[0].kids.slice(1); assert.equal(cards.length, 3); assert.equal(cards[0].title, '텍스처 크롭', 'cuts of the own body come first'); assert.equal(cards[1].getAttribute('aria-pressed'), 'true');
  const cam = new THREE.PerspectiveCamera(70, 1.6); for (let i = 0; i < 60; i++) v.s.view(cam, 1 / 30); const face = new THREE.Vector3(10 - 6.6 + 2.18, 3.31, 5).project(Object.assign(cam, {}).updateMatrixWorld() ?? cam); assert.ok(cam.fov < 40 && Math.abs(face.x) < .1 && face.y > 0 && face.y < .5, 'the face in the mirror stands above the strip: ' + face.toArray());
  cards[0].onclick(); assert.ok(v.s.busy && keep.disabled); cards[2].onclick(); await wait(1700); assert.equal(v.a.p.id, 'm-crop', 'one cut at a time'); assert.equal(cards[0].getAttribute('aria-pressed'), 'true');
  undo.onclick(); assert.equal(v.a.p.id, 'm-suit-head'); assert.ok(undo.disabled); keep.onclick(); assert.deepEqual(v.out, [J.t.salonLater, false], 'nothing chosen: still paid for'); assert.equal(v.a.saved, 0); assert.ok(v.box.gone && !keys.size); assert.deepEqual(v.asked.at(-1), [null]);
}
{ const v = await visit(true), dyes = v.box.all('ci-salon-dye'); assert.equal(dyes.length, 2); dyes[1].onclick(); await wait(1600); v.s.end(); assert.equal(v.a.p.colour, '#b18a53'); assert.equal(v.a.saved, 1, 'getting up keeps the colour'); assert.deepEqual(v.out, [J.t.salonDone, true]); await wait(900); assert.equal(v.out.length, 2, 'nothing happens after it'); }
for (const [name, , fx] of J.menu.hair) assert.ok(fx === (/염색/.test(name) ? 'dye' : 'cut'), name);
console.log('shop-mirrors: ok');
