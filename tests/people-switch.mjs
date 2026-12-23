// The way between the earlier and the realistic people (public/people/switch.js): one line turns it, any failure turns it back.
// What the running game does with it is checked by scripts/people-check.mjs.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { get } from '../public/people/fetch.js';
import { standIn } from '../public/people/stand-in.js';

const source = readFileSync(new URL('../public/people/switch.js', import.meta.url), 'utf8'), LINE = /^export const ON = (true|false);$/m;
assert.equal(source.match(new RegExp(LINE, 'gm')).length, 1, 'the switch is one line');
const warn = console.warn; console.warn = () => {};
const kept = new Map(), day = {}; let copy = 0;
const open = (on, search = '', keep = false) => {
  if (!keep) kept.clear(); globalThis.location = { search }; globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) };
  return import('data:text/javascript,' + encodeURIComponent(source.replace(LINE, `export const ON = ${on};`) + '\n//' + copy++));
};

// the line, and one visit by address
for (const [on, search, want] of [[false, '', false], [true, '', true], [false, '?people=1', true], [true, '?people=0', false], [true, '?lat=1&people=0&x=2', false], [false, '?people=10', false]]) assert.equal((await open(on, search)).wanted(), want, on + search);
// phones follow PHONES, unless the address asks
const finger = is => { globalThis.matchMedia = () => ({ matches: is }); }, phones = /^export const PHONES = true;$/m.test(source);
for (const [coarse, search, want] of [[true, '', phones], [true, '?people=1', true], [true, '?touch=0', true], [false, '?touch=1', phones], [false, '?lowspec=1', phones], [false, '?touch=0&lowspec=1', true], [false, '', true]]) { finger(coarse); assert.equal((await open(true, search)).wanted(), want, `finger ${coarse} ${search}`); }
delete globalThis.matchMedia;

// nobody decides on their own: every file of the game asks the switch
for (const dir of ['../public/npc/', '../public/avatar/', '../public/people/', '../public/ui/']) for (const f of readdirSync(new URL(dir, import.meta.url))) if (f.endsWith('.js') && f !== 'switch.js') assert.ok(!/people=\[?[01]\b[^\n]*\.test\(/.test(readFileSync(new URL(dir + f, import.meta.url), 'utf8')), f + ' reads ?people itself');

{ // given up once, everybody told once, also those who ask late
  const S = await open(true); let told = 0, not = 0; S.onGiveUp(() => { throw new Error('one listener fails'); }); S.onGiveUp(() => told++); S.onGiveUp(() => not++)();
  S.giveUp('test', new Error('x')); S.giveUp('again'); assert.deepEqual([S.wanted(), told, not], [false, 1, 0]); assert.match(S.reason(), /^test: x/); S.onGiveUp(() => told++); assert.equal(told, 2); await S.givenUp;
}
{ // a missing file ends it at once, other faults the third time
  const S = await open(true); S.trouble('a', new Error('odd look')); S.trouble('b', new Error('odd look')); assert.ok(S.wanted()); S.trouble('c', new Error('odd look')); assert.ok(!S.wanted());
  const P = await open(true); P.trouble('worker', new Error('PackError coat-f.kpl 404')); assert.ok(!P.wanted());
}
{ // two starts that end without a word: the earlier people for a day. A start that goes well, or an ordinary goodbye, counts for nothing
  const events = {}; globalThis.document = { hidden: false, addEventListener: (k, f) => (events[k] = f), removeEventListener() {} }; globalThis.addEventListener = (k, f) => (events[k] = f); globalThis.removeEventListener = () => {};
  const timers = globalThis.setTimeout; globalThis.setTimeout = f => { events.later = f; return 0; };
  (await open(true)).starting(); (await open(true, '', true)).starting(); assert.ok(!(await open(true, '', true)).wanted(), 'a page that dies twice stays down'); assert.ok((await open(true, '?people=1', true)).wanted());
  const now = Date.now; Date.now = () => now() + 25 * 36e5; assert.ok((await open(true, '', true)).wanted(), 'tried again the next day'); Date.now = now;
  for (const bye of ['pagehide', 'later', 'visibilitychange']) { (await open(true)).starting(); assert.equal(kept.size, 1); document.hidden = bye === 'visibilitychange'; events[bye](); assert.equal(kept.size, 0, bye); }
  // a phone is watched as long as somebody looks at the page: its browser closes pages in the middle of play, but also while they are hidden, which is ordinary
  finger(true); delete events.later; (await open(true)).starting(); assert.equal(events.later, undefined, 'a phone is never settled'); const at = h => { document.hidden = h; events.visibilitychange(); };
  at(true); assert.equal(kept.size, 0, 'hidden'); at(false); assert.equal(kept.size, 1, 'back in play'); (await open(true, '', true)).starting(); at(true); at(false);
  assert.equal((await open(true, '', true)).wanted(), false, 'closed twice in a row during play'); events.pagehide(); assert.equal(kept.size, 0); delete globalThis.matchMedia;
  globalThis.setTimeout = timers;
}
{ // what a device needs, and a shader that does not link
  const S = await open(true), gl = o => ({ MAX_TEXTURE_SIZE: 1, MAX_ARRAY_TEXTURE_LAYERS: 2, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 3, MAX_TEXTURE_IMAGE_UNITS: 4, getParameter: k => ({ 1: 8192, 2: 2048, 3: 16, 4: 16, ...o })[k] }), on = o => S.lacking({ getContext: () => gl(o) });
  assert.match(S.lacking(null), /workers/); globalThis.Worker = globalThis.OffscreenCanvas = globalThis.createImageBitmap = function () {}; assert.equal(on(), ''); assert.match(on({ 1: 2048 }), /MAX_TEXTURE_SIZE 2048/); assert.equal(S.lacking({}), '', 'no WebGL to ask');
  let linked = false, done = false, looks = 0; const programs = [{ cacheKey: 'road', program: 0 }, { cacheKey: 'x,people-batch-skin', name: 'skin', program: 1 }];
  const check = S.createShaderCheck({ info: { programs }, getContext: () => ({ LINK_STATUS: 7, isContextLost: () => false, getExtension: () => ({ COMPLETION_STATUS_KHR: 8 }), getProgramInfoLog: () => 'log', getProgramParameter: (p, k) => { assert.equal(p, 1, 'only the people'); looks++; return k === 8 ? done : linked; } }) }), run = () => { for (let i = 0; i < 60; i++) check(); };
  run(); assert.deepEqual([looks, S.wanted()], [1, true], 'never waits for a shader'); done = linked = true; run(); run(); assert.deepEqual([looks, S.wanted()], [3, true], 'looks once'); linked = false; programs.push({ cacheKey: 'people-hair', name: 'hair', program: 1 }); run(); assert.match(S.reason(), /shader hair: log/);
}
{ // files: hiccups are waited out, a missing file is not
  const net = (...answers) => { const f = async (u, o) => { f.asked.push(o.cache || ''); const a = answers.shift(); if (a instanceof Error) throw a; return { ok: a === 200, status: a, arrayBuffer: async () => 'bytes', blob: async () => 'blob' }; }; f.asked = []; return f; }, fast = { pause: 1 };
  let f = net(new Error('reset'), 503, 200); assert.equal(await get('a/coat.kpl', 'arrayBuffer', { ...fast, fetcher: f }), 'bytes'); assert.deepEqual(f.asked, ['', 'reload', 'reload']);
  f = net(404, 404, 200); await assert.rejects(get('a/coat.kpl', 'blob', { ...fast, fetcher: f }), e => e.name === 'PackError' && /coat\.kpl 404/.test(e.message)); assert.equal(f.asked.length, 2);
  f = net(500, 500, 500, 500, 200); await assert.rejects(get('x', 'blob', { ...fast, fetcher: f }), /PackError x 500/);
}
{ // somebody on a bicycle, posed from outside, gets the earlier body: same place, same size, same pose; stepping moves it again
  // the earlier legs are turned differently at rest: the pose must come out the same seen from the ground
  const rig = (dots, rest = 0) => { const root = new THREE.Bone(), body = new THREE.Bone(), leg = new THREE.Bone(); root.name = 'Root'; body.name = 'Body'; leg.name = dots ? 'UpperLeg.L' : 'UpperLegL'; body.position.y = 1; leg.rotation.x = rest; root.add(body); body.add(leg); root.updateMatrixWorld(true); const m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); m.bind(new THREE.Skeleton([root, body, leg])); const g = new THREE.Group(); g.add(root, m); return { obj: g, leg, body, mesh: m }; };
  const fresh = rig(false), old = rig(true, .5); let gone = 0, steps = 0; const handle = { obj: fresh.obj, step() {}, dispose() { gone++; } }; fresh.obj.scale.setScalar(.8); fresh.obj.position.set(3, 1, 2); old.obj.scale.setScalar(.9);
  const street = new THREE.Group(); street.add(handle.obj); standIn(THREE, handle, { obj: old.obj, step() { steps++; old.leg.rotation.x = .1; }, dispose() { gone++; } });
  const size = new THREE.Vector3(), at = new THREE.Vector3(); fresh.leg.rotation.x = 1.2; fresh.body.position.y = .7; street.updateMatrixWorld(true); old.obj.getWorldScale(size); old.obj.getWorldPosition(at);
  assert.ok(Math.abs(size.x - .9) < 1e-6 && at.distanceTo(new THREE.Vector3(3, 1, 2)) < 1e-6); assert.ok(Math.abs(old.leg.rotation.x - 1.7) < 1e-6 && Math.abs(old.body.position.y - .7) < 1e-6, 'the pose is taken over'); assert.ok(!fresh.mesh.visible && handle.earlier);
  handle.step(.1); street.updateMatrixWorld(true); street.updateMatrixWorld(true); assert.ok(steps === 1 && Math.abs(old.leg.rotation.x - .1) < 1e-6, 'a step is not overwritten'); fresh.leg.rotation.x = 1; handle.step(.1); street.updateMatrixWorld(true); assert.ok(Math.abs(old.leg.rotation.x - 1.5) < 1e-6, 'a new pose from outside wins'); handle.dispose(); assert.ok(gone === 2 && !handle.obj.parent);
}
{ // arms that hang down at rest in one skeleton and stick out in the other point the same way afterwards
  const arm = angle => { const names = ['Root', 'Body', 'UpperArmL', 'LowerArmL', 'WristL'], b = names.map(n => Object.assign(new THREE.Bone(), { name: n })); b.reduce((a, c) => (a.add(c), c)); b[1].position.y = 1; b[2].position.set(.2, .4, 0); b[2].rotation.z = angle; b[3].position.x = .3; b[4].position.x = .25; const g = new THREE.Group(), m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); g.add(b[0], m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(b)); return { obj: g, b, end: () => { const v = b.map(x => x.getWorldPosition(new THREE.Vector3())); return [v[3].sub(v[2]).normalize(), v[4].sub(b[3].getWorldPosition(new THREE.Vector3())).normalize()]; } }; };
  const a = arm(-1.2), b = arm(-.1), h = { obj: a.obj, step() {}, dispose() {} }; standIn(THREE, h, { obj: b.obj, step() {}, dispose() {} });
  for (const [x, y] of [[0, 0], [.7, .4], [-1.1, 1.3]]) { a.b[2].rotation.set(x, y, .3); a.b[3].rotation.y = x; a.obj.updateMatrixWorld(true); const p = a.end(), q = b.end(); p.forEach((v, i) => assert.ok(v.distanceTo(q[i]) < 1e-5, `bone ${i} points elsewhere`)); }
}
console.warn = warn;
console.log('people-switch: one line, one visit by address, and back at any fault');
