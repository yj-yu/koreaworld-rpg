// The way between the earlier and the realistic people (public/people/switch.js): one line turns it, and after a failure they are loaded again.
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

{ // put away: everybody is told, also those who ask late, and told again when the people may come back; each rest is longer
  const timers = globalThis.setTimeout, rests = []; let end = null; globalThis.setTimeout = (f, ms) => { rests.push(ms); end = f; return 0; };
  const S = await open(true); let told = 0, not = 0, back = 0; S.onGiveUp(() => { throw new Error('one listener fails'); }); S.onGiveUp(() => told++); S.onGiveUp(() => not++)(); S.onAgain(() => back++); await S.calm();
  S.giveUp('test', new Error('x')); S.giveUp('again'); assert.deepEqual([S.wanted(), told, not, back, S.lite()], [true, 1, 0, 0, false]); assert.match(S.reason(), /^test: x/); S.onGiveUp(() => told++); assert.equal(told, 2);
  assert.ok(!S.canDraw(), 'keep street jobs out during a retry');
  let free = false; const waits = S.calm().then(() => (free = true)); await null; assert.ok(!free); end(); await waits; assert.deepEqual([S.reason(), back], ['', 1]);
  assert.ok(S.canDraw());
  S.giveUp('test'); assert.ok(told === 4 && S.lite(), 'the second time in their light setting'); for (let i = 0; i < 4; i++) { end(); S.giveUp('test'); } assert.deepEqual(rests, [8e3, 3e4, 12e4, 3e5, 3e5, 3e5]); end();
  // a file that is missing touches nobody else, an end of the worker everybody, other faults the third time
  const n = rests.length, P = await open(true); for (let i = 0; i < 9; i++) P.trouble('coat', new Error('PackError coat-f.kpl 404')); P.trouble('a', new Error('odd look')); P.trouble('b', new Error('odd look')); assert.equal(P.reason(), ''); P.trouble('c', new Error('odd look')); assert.match(P.reason(), /odd look/);
  const W = await open(true); W.trouble('worker', new Error('PackError worker')); assert.match(W.reason(), /worker/); assert.equal(rests.length, n + 2);
  // a browser that lacks what they need: for the whole visit
  const L = await open(true); L.giveUp('start', new Error('this device lacks x'), true); assert.ok(!L.wanted() && L.reason() && rests.length === n + 2); await L.calm();
  globalThis.setTimeout = timers;
}
{ // two starts that end without a word: the light setting for a day. A start that goes well, or an ordinary goodbye, counts for nothing
  const events = {}; globalThis.document = { hidden: false, addEventListener: (k, f) => (events[k] = f), removeEventListener() {} }; globalThis.addEventListener = (k, f) => (events[k] = f); globalThis.removeEventListener = () => {};
  const timers = globalThis.setTimeout; globalThis.setTimeout = f => { events.later = f; return 0; };
  (await open(true)).starting(); assert.ok(!(await open(true, '', true)).lite(), 'once is not a rule'); (await open(true, '', true)).starting(); { const third = await open(true, '', true); assert.ok(third.wanted() && third.lite(), 'after two cut off visits the same people come in their light setting'); third.starting(); events.pagehide(); assert.ok((await open(true, '', true)).lite(), 'for a day, also after a visit that went well'); } assert.ok(!(await open(true, '?people=1', true)).lite()); assert.ok((await open(true, '?people=lite')).lite());
  const now = Date.now; Date.now = () => now() + 25 * 36e5; assert.ok(!(await open(true, '', true)).lite(), 'in full again the next day'); Date.now = now;
  for (const bye of ['pagehide', 'later', 'visibilitychange']) { (await open(true)).starting(); assert.equal(kept.size, 1); document.hidden = bye === 'visibilitychange'; events[bye](); assert.equal(kept.size, 0, bye); }
  // a phone is watched as long as somebody looks at the page: its browser closes pages in the middle of play, but also while they are hidden, which is ordinary
  finger(true); delete events.later; (await open(true)).starting(); assert.equal(events.later, undefined, 'a phone is never settled'); const at = h => { document.hidden = h; events.visibilitychange(); };
  at(true); assert.equal(kept.size, 0, 'hidden'); at(false); assert.equal(kept.size, 1, 'back in play'); (await open(true, '', true)).starting(); at(true); at(false);
  assert.ok((await open(true, '', true)).lite(), 'closed twice in a row during play'); events.pagehide(); assert.equal(kept.size, 0); delete globalThis.matchMedia;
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
{ // somebody on a bicycle, posed from outside, gets a newly made body: same place, same size, same pose; stepping moves it again
  const rig = () => { const root = new THREE.Bone(), body = new THREE.Bone(), leg = new THREE.Bone(); root.name = 'Root'; body.name = 'Body'; leg.name = 'UpperLegL'; body.position.y = 1; root.add(body); body.add(leg); root.updateMatrixWorld(true); const m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); m.bind(new THREE.Skeleton([root, body, leg])); const g = new THREE.Group(); g.add(root, m); return { obj: g, leg, body, mesh: m }; };
  const was = rig(), now = rig(); let gone = 0, steps = 0; const handle = { obj: was.obj, look: 'was', step() {}, dispose() { gone++; } }; was.obj.scale.setScalar(.8); was.obj.position.set(3, 1, 2); now.obj.scale.setScalar(.8);
  const next = { obj: now.obj, look: 'now', step() { steps++; now.leg.rotation.x = .1; }, dispose() { gone++; } }, street = new THREE.Group(); street.add(handle.obj); assert.equal(standIn(THREE, handle, next), handle);
  const size = new THREE.Vector3(), at = new THREE.Vector3(); was.leg.rotation.x = 1.2; was.body.position.y = .7; street.updateMatrixWorld(true); now.obj.getWorldScale(size); now.obj.getWorldPosition(at);
  assert.ok(Math.abs(size.x - .8) < 1e-6 && at.distanceTo(new THREE.Vector3(3, 1, 2)) < 1e-6); assert.ok(Math.abs(now.leg.rotation.x - 1.2) < 1e-6 && now.body.position.y === .7, 'the pose is taken over'); assert.ok(!was.mesh.visible && now.mesh.visible && handle.earlier === false);
  assert.equal(handle.look, 'now'); handle.look = 'other'; assert.equal(next.look, 'other', 'what else a body has comes from the new one');
  handle.step(.1); street.updateMatrixWorld(true); street.updateMatrixWorld(true); assert.ok(steps === 1 && Math.abs(now.leg.rotation.x - .1) < 1e-6, 'a step is not overwritten'); was.leg.rotation.x = 1; handle.step(.1); street.updateMatrixWorld(true); assert.ok(Math.abs(now.leg.rotation.x - 1) < 1e-6, 'a new pose from outside wins'); handle.dispose(); assert.ok(gone === 2 && !handle.obj.parent);
}
{ // A snowy pavement must respect the same explicit opt-out, before getStage.
  globalThis.location = { search: '?people=0' };
  const { snowWorker } = await import('../public/people/snow-worker.js');
  assert.equal(await snowWorker('test', () => true), null);
  delete globalThis.location;
}
console.warn = warn;
console.log('people-switch: one line, one visit by address, and loaded again after a fault');
