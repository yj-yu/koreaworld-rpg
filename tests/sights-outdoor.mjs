// Race a trip, a different seat or an unloaded park against action prompts and pending work.
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { sculpt } from '../public/nature/kit.js';
import { HILL, WALL, ROUTES, FACETS } from '../public/nature/ttukseom.js';
import { BUSK, SWING, at, BASE } from '../public/nature/mulbit.js';
import { SEAT, along, levelAt } from '../public/nature/windhill.js';
import { at as bridge } from '../public/nature/jamsu.js';
import * as banpo from '../public/sights/banpo.js';
import * as mulbit from '../public/sights/mulbit.js';
import * as ttuk from '../public/sights/ttukseom.js';
import * as wind from '../public/sights/windhill.js';
import * as jamsu from '../public/sights/jamsu.js';

const { fetch, document } = globalThis, now = Date.now, winter = Date.parse('2027-01-05T01:00Z');
const D = JSON.parse(readFileSync(new URL('../public/data/nature/ttukseom.json', import.meta.url)));
let time = winter, request;
Date.now = () => time;
globalThis.fetch = async (_, options) => { request = options; return { json: async () => D }; };
globalThis.document = { baseURI: 'https://local.invalid/', createElement: () => ({ style: {}, setAttribute() {}, remove() {} }), body: { append() {} } };
after(() => { Object.assign(globalThis, { fetch, document }); Date.now = now; });
const booth = HILL.at(39, 19.2), dock = [1423, 6072], stage = at(BUSK.s, BUSK.v), wall = WALL.at(ROUTES[0].a, FACETS[ROUTES[0].f].b + 1);
async function visit(module, place) {
  time = winter;
  const abort = new AbortController(), scene = new T.Scene(), P = new T.Vector3(), save = {}, charged = [], audio = [], log = [];
  const st = { pos: P, mode: 'walk', camYaw: 0, camDist: 7, camPitch: .35, yaw: 0, walkPhase: 0, seat: null };
  const guest = { guests: [], life: { n: { uuid: 'a' } } }, q = { addWon: w => charged.push(w) };
  const G = { THREE: T, st, streamer: {}, npc: guest, weather: {}, heightAt: () => BASE, coverAt: () => 3, keys: new Set(), streetlights: {}, ensureQuests: async () => q };
  const ctx = { G: () => G, st, P, scene, THREE: T, sculpt, signal: abort.signal, get foot() { return !st.seat && st.mode === 'walk'; },
    mesh: () => new T.Mesh(new T.BufferGeometry()), hour: module === ttuk ? 10 : 16, month: 7, tr: s => s, save: () => save, keep() {}, say: s => log.push(s), xp: n => log.push(n),
    cue(name, gain, x, z, o) { if (o?.dur || o?.delay) { const src = { stop() { this.stopped = true; } }; audio.push(src); return src; } },
    async pay(w, _, __, valid) { const wallet = await G.ensureQuests(); if (valid && !valid()) return false; wallet.addWon(-w); return true; } };
  const site = await module.create(ctx), move = ([x, z], y = BASE) => P.set(x, y, z);
  if (module === banpo) site.act.force({ now: Date.parse('2026-12-24T10:00Z'), hour: 19 });
  move(place); site.tick(.05, P);
  const action = icon => { const out = []; site.near(P.x, P.z, out); const e = out.find(c => c.icon === icon); assert(e, icon); return e.run; };
  const wait = () => { let resume; const held = new Promise(resolve => { resume = resolve; }); G.ensureQuests = () => held; return () => resume(q); };
  const dispose = () => { abort.abort(); site.dispose(); assert.equal(scene.children.length, 0); };
  return { ctx, G, P, st, guest, site, save, charged, audio, log, move, action, wait, dispose };
}

for (const [name, module, place, icon] of [['yacht', banpo, dock, '🦌'], ['sled pass', ttuk, booth, '🎫']]) {
  for (const why of ['exit', 'walk', 'teleport', 'switch', 'closed']) test(name + ' payment after ' + why, async () => {
    const v = await visit(module, place), resume = v.wait(), pending = v.action(icon)();
    if (why === 'exit') v.dispose();
    if (why === 'walk') v.P.x += 30;
    if (why === 'teleport') v.st.tpFrom = [];
    if (why === 'switch') v.guest.life.n.uuid = 'b';
    if (why === 'closed') { v.ctx.hour = 23; v.site.act?.force({ now: time, hour: 23 }); }
    resume(); await pending;
    assert.deepEqual(v.charged, []); assert(!v.save.ticket && !v.st.seat);
    if (why !== 'exit') v.dispose();
  });
}
test('one KST pass per day, no payment for the next day', async () => {
  const v = await visit(ttuk, booth), resume = v.wait(), buy = v.action('🎫'), a = buy(), b = buy();
  resume(); await Promise.all([a, b]); assert.deepEqual(v.charged, [-D.sled.won]); assert.equal(v.save.ticket, 20270105);
  time += 864e5; const c = v.action('🎫')(); time += 864e5; resume(); await c;
  assert.deepEqual(v.charged, [-D.sled.won]); assert.equal(v.save.ticket, 20270105); v.dispose();
});
test('climb import outlived the player at the wall', async () => {
  const v = await visit(ttuk, wall), up = v.action('🧗')(); v.P.x += 10; await up;
  assert(!v.st.seat && !v.save.waiver); assert.equal(v.ctx.scene.children.length, 0); assert.equal(request.signal, v.ctx.signal); v.dispose();
});
test('a teleport is not a bridge record', async () => {
  const v = await visit(banpo, banpo.onLine(banpo.RUN.from)); v.action('🏃')();
  for (const s of [banpo.RUN.turn + 1, banpo.RUN.from]) { v.st.tpFrom = []; v.move(banpo.onLine(s)); v.site.tick(.1, v.P); }
  assert.equal(v.save.run, undefined); assert(!v.site.run); v.dispose();
});
test('festival audio stops when leaving the boat', async () => {
  const v = await visit(banpo, dock); await v.action('🦌')(); assert(v.st.seat(.05)); assert(v.audio.length); v.dispose();
  assert(v.audio.every(s => s.stopped)); assert.equal(v.st.camDist, 7); assert.equal(v.st.camFloor, undefined);
});
test('old boat cannot pull the player to the dock on the first frame', async () => {
  const v = await visit(banpo, dock); await v.action('🦌')(); v.P.x += 1000; v.st.tpFrom = [];
  assert(!v.st.seat(.05)); assert.equal(v.P.x, dock[0] + 1000); v.dispose();
});
for (const [name, module, at, icon] of [
  ['yacht', banpo, dock, '🦌'], ['busker', mulbit, stage, '🎸'], ['swing', mulbit, [SWING.x, SWING.z], '🔔'],
  ['wall', ttuk, wall, '🧗'], ['sled', ttuk, booth, '🛷'], ['wind', wind, SEAT, '🌾'],
]) test(name + ' leaves a replacement seat and camera alone', async () => {
  const v = await visit(module, at);
  if (icon === '🛷') { await v.action('🎫')(); v.move(HILL.at(43, 13.9)); v.action('🛟')(); v.move(HILL.at(-1, 0), BASE + 8); }
  const start = v.action(icon); await start(); assert(v.st.seat(.05)); const old = v.st.seat;
  if (icon === '🌾') { for (let i = 0; i < 12; i++) old(.1); assert.equal(v.audio.length, 1); }
  const pos = v.P.clone(), other = () => true;
  Object.assign(v.st, { seat: other, camDist: 31, camPitch: .8, camFloor: 32, vy: 5 });
  v.dispose(); assert(!old(.05)); assert.equal(v.st.seat, other); assert.deepEqual(v.P, pos);
  assert.deepEqual([v.st.camDist, v.st.camPitch, v.st.camFloor, v.st.vy], [31, .8, 32, 5]); assert(v.audio.every(s => s.stopped));
  v.st.seat = null; await start(); assert(!v.st.seat);
});
for (const [name, module, at] of [['bridge', jamsu, bridge(570, 0)], ['wind', wind, along(60)], ['busker', mulbit, stage], ['sled', ttuk, booth]]) test(name + ' releases the original guest list', async () => {
  const v = await visit(module, at); if (module === mulbit) v.action('🎸')();
  assert(v.guest.guests.length); v.G.npc = { guests: ['foreign'] }; v.dispose();
  assert.deepEqual(v.G.npc.guests, ['foreign']); assert.equal(v.guest.guests.length, 0);
});
test('bridge lamp map belongs to the instance that installed it', async () => {
  const v = await visit(jamsu, bridge(570, 0)), old = v.G.streetlights.areaFronts;
  v.G.streetlights = { areaFronts: new Map([['jamsu', 'foreign']]) }; v.dispose();
  assert.equal(v.G.streetlights.areaFronts.get('jamsu'), 'foreign'); assert(!old.has('jamsu'));
});
test('resting at an abandoned railing does not stop a new hand action', async () => {
  const v = await visit(wind, along(60)); v.P.y = levelAt(60); v.action('🦌')();
  let stopped = false; v.G.hands = { stop() { stopped = true; } }; v.st.seat = () => true; v.dispose(); assert(!stopped);
});
test('a few steps can put a player outside the dock radius', async () => {
  const v = await visit(banpo, dock), resume = v.wait(), buy = v.action('🦌')();
  v.P.x += 4; resume(); await buy; assert.deepEqual(v.charged, []); v.dispose();
});
test('a local teleport stops the water game', async () => {
  const v = await visit(mulbit, at(...mulbit.FROM)); v.action('🏐')(); assert(v.site.game);
  v.st.tpFrom = []; v.P.x += 15; v.site.tick(.05, v.P); assert(!v.site.game); v.dispose();
});
for (const away of [false, true]) test('busking tips after wallet delay, switched player = ' + away, async () => {
  const v = await visit(mulbit, stage), resume = v.wait(); v.action('🎸')();
  const a = v.site.act; a.t = (a.p.song.beats + 1) * 60 / a.p.song.bpm; a.p.hits = a.p.i = a.p.notes.length;
  v.st.seat(.05); assert.equal(v.save.songs, 1); if (away) { v.guest.life.n.uuid = 'b'; v.dispose(); }
  resume(); await new Promise(resolve => setImmediate(resolve)); assert.deepEqual(v.charged, away ? [] : [mulbit.tips(a.p, a.crowd, 0)]);
  if (!away) v.dispose();
});
test('a climb ends without moving a new visitor to the wall', async () => {
  const v = await visit(ttuk, wall); await v.action('🧗')(); v.st.seat(.05); const place = v.P.clone();
  v.guest.life.n.uuid = 'b'; v.st.seat(.05); assert.deepEqual(v.P, place); assert(!v.st.seat); v.dispose();
});
