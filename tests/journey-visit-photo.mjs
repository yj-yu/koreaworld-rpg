// Run the photo activity through the shutter, the wait for the print and a return visit.
// Only the passer-by, page and clock are simulated. Each visit reads the last saved JSON.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHanbok } from '../public/journey/visit/hanbok.js';
import { SETS } from '../public/journey/visit/core.js';
import { SITES } from '../public/journey/visit/sites.js';
import { PLAYER as uniform } from '../public/visit/reserve/uniform.js';
import { rent as rentInSeoul, giveBack } from '../public/visit/hanbok-core.js';
import { STORE } from '../public/god/body.js';

globalThis.document = { body: { classList: { contains: () => false } }, getElementById: () => ({}) };
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.setTimeout = f => f();
const { createKit } = await import('../public/journey/visit/kit.js');
const { createPhoto } = await import('../public/journey/visit/photo.js');
const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const trip = () => ({ json: '{}', won: 30000 });

async function visit(book, site, { rent, outfit, pose, shot, cancel, onPhase, hz = 30 } = {}) {
  const saved = JSON.parse(book.json), rewards = [], fun = [], said = [], messages = [];
  const st = { mode: 'walk', yaw: 0, pos: { y: 0 }, costume: outfit };
  let loop, rows, lastPhase;
  const G = { st, THREE, life: { act: key => fun.push(key) }, npc: { life: { n: { uuid: 'a' } } }, keys: new Set(), heightAt: () => 0, surfaceAt: () => 0, streamer: { collider: {} },
    interact: { show: (_title, _desc, options) => { rows = options; } },
    ensureQuests: async () => ({ stats: () => ({ won: book.won }), addWon: n => { book.won += n; } }) };
  const kit = createKit({ G, saved, toXZ, toast: t => messages.push(t), save: () => { book.json = JSON.stringify(saved); },
    reward: (xp, won) => { rewards.push([xp, won]); book.won += won; } });
  kit.loop = f => { loop = f; };
  kit.person = async p => ({ ...p, o: { visible: true } });
  kit.speak = (_a, line) => said.push(line);
  const move = ll => { [st.pos.x, st.pos.z] = toXZ(...ll); };
  if (rent) {
    move(site.do.hanbok);
    const rack = createHanbok(kit, site, site.do.hanbok);
    rack.step();
    rack.start();
    await rows[SETS.indexOf(rent)][2]();
    assert.equal(st.costume.id, 'hanbok-' + rent.id);
    assert.deepEqual(fun, ['fun'], 'only the completed costume change counts');
    fun.length = rewards.length = 0;
  }
  move(site.do.photo);
  const camera = createPhoto(kit, site, site.do.photo), prompts = [];
  camera.step();
  camera.near(prompts);
  const ask = prompts[0].run();
  onPhase?.('load', G);
  await ask;
  for (let i = 0; i < 22 * hz && camera.info(); i++) {
    const { phase, t } = camera.info();
    if (phase !== lastPhase) onPhase?.(phase, G);
    lastPhase = phase;
    if (phase === 'pose' && pose) st.costume = pose;
    if (phase === 'shot' && shot) st.costume = shot;
    if (phase === cancel && t > 1) G.keys.add('KeyW');
    st.seat?.(1 / hz);
    loop(1 / hz);
  }
  assert.equal(camera.info(), null);
  assert.ok(!st.seat && !st.airView);
  assert.deepEqual(fun, rewards.length ? ['fun'] : [], 'one boost per finished photo, including replays and hanbok bonuses');
  kit.dispose();
  return { rewards, greeted: !!said[0]?.includes('한복'), bonus: messages.some(t => t.includes('한복 입고 찍은 첫 사진')) };
}

const first = [[25, 500]], again = [[5, 0]], extra = [20, 0];
const sites = SITES.filter(s => s.do.hanbok && s.do.photo);
for (const site of sites) {
  const b = trip(), key = 'photo-hanbok:' + site.id;
  assert.deepEqual((await visit(b, site)).rewards, first);
  assert.deepEqual(await visit(b, site, { rent: SETS[0] }), { rewards: [...again, extra], greeted: true, bonus: true });
  const when = JSON.parse(b.json).visit.done[key];
  assert.ok(when);
  assert.deepEqual(await visit(b, site, { rent: SETS[1] }), { rewards: again, greeted: true, bonus: false });
  assert.equal(JSON.parse(b.json).visit.done[key], when);
  assert.equal(b.won, 15500, 'one free rental, one paid rental and one first photo');
  const a = trip();
  assert.deepEqual((await visit(a, site, { rent: SETS[2] })).rewards, [...first, extra]);
  assert.deepEqual((await visit(a, site)).rewards, again);
}
const town = sites.find(s => s.id === 'jeonju');
const towns = trip();
for (const id of ['jeonju', 'gyeongju', 'suwon']) {
  const site = sites.find(s => s.id === id);
  assert.ok(site, id);
  assert.deepEqual((await visit(towns, site, { rent: SETS[0] })).rewards, [...first, extra], id);
}
for (const outfit of [uniform, { id: 'duty-police' }, { id: 'miles-0' }, { id: 'hanbok-unknown' }]) {
  assert.deepEqual(await visit(trip(), town, { outfit }), { rewards: first, greeted: false, bonus: false });
}
for (const cancel of ['call', 'pose', 'shot']) {
  const b = trip();
  assert.deepEqual((await visit(b, town, { rent: SETS[0], cancel })).rewards, []);
  assert.ok(!Object.keys(JSON.parse(b.json).visit.done).some(k => k.startsWith('photo')));
}
// The first visit still belongs to the player after a cancellation. A new wallet cannot collect an old shot.
for (const when of ['load', 'call', 'pose', 'shot']) for (const move of [
  g => { g.npc.life = null; },
  g => { g.st.pos.x += 230; }, // a relocation can keep the same seat, camera and tpFrom
  g => { g.st.tpFrom = [g.st.pos.x, g.st.pos.z]; g.st.pos.x += 240; },
]) {
  const b = trip();
  const result = await visit(b, town, { rent: SETS[0], onPhase(phase, g) { if (phase === when) move(g); } });
  assert.deepEqual(result.rewards, [], when);
  assert.ok(!Object.keys(JSON.parse(b.json).visit.done).some(k => k.startsWith('photo')));
  assert.deepEqual((await visit(b, town, { rent: SETS[1] })).rewards, [...first, extra]);
}
// The shutter decides what was worn, not the greeting or the end of the wait.
assert.deepEqual((await visit(trip(), town, { rent: SETS[3], shot: uniform, hz: 60 })).rewards, [...first, extra]);
assert.deepEqual((await visit(trip(), town, { pose: { id: 'hanbok-jade' }, shot: uniform })).rewards, [...first, extra]);
assert.deepEqual((await visit(trip(), town, { rent: SETS[3], pose: uniform, hz: 20 })).rewards, first);
// A timed rental follows its wearer from Seoul, including to sights without a rack.
let body = 'me';
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => key === STORE ? JSON.stringify({ cur: body, by: {} }) : null,
} });
const rental = {};
globalThis.__god = { s: { visit: { hanbok: rental } } };
const hire = () => rentInSeoul(rental, { body, set: 'scholar', sex: 'm', hours: 2, h: 11, now: Date.now() });
const returning = trip();
assert.deepEqual((await visit(returning, town)).rewards, first);
hire();
assert.deepEqual(await visit(returning, town), { rewards: [...again, extra], greeted: true, bonus: true });
assert.deepEqual((await visit(returning, town, { rent: SETS[0] })).rewards, again);
const beach = SITES.find(s => s.do.photo && !s.do.hanbok);
assert.deepEqual(await visit(trip(), beach), { rewards: [...first, extra], greeted: true, bonus: true });
const plain = { rewards: first, greeted: false, bonus: false };
assert.deepEqual(await visit(trip(), town, { outfit: uniform }), plain);
body = 'another';
assert.deepEqual(await visit(trip(), town), plain);
hire();
assert.deepEqual((await visit(trip(), town)).rewards, [...first, extra]);
rental.set = 'unknown';
assert.deepEqual(await visit(trip(), town), plain);
body = 'me';
hire();
assert.deepEqual(await visit(trip(), town, { onPhase(phase) {
  if (phase === 'pose') rental.on = Date.now();
} }), { rewards: first, greeted: true, bonus: false });
assert.deepEqual(await visit(trip(), town), plain);
hire();
assert.deepEqual(await visit(trip(), town, { onPhase(phase) {
  if (phase === 'shot') giveBack(rental);
} }), { rewards: [...first, extra], greeted: true, bonus: true });
assert.deepEqual(await visit(trip(), town), plain);
// One frame after the shutter the print exists, but the activity can still be cancelled.
{
  let frame, shown, dismiss;
  globalThis.requestAnimationFrame = f => { frame = f; return 1; };
  globalThis.setTimeout = (f, ms) => { if (ms === 7000) dismiss = f; else f(); };
  document.createElement = () => ({
    getContext: () => ({ drawImage() {} }), append() {},
    remove() { if (shown === this) shown = null; },
  });
  document.querySelector = () => shown;
  document.body.append = e => { if (e.className === 'visit-print') shown = e; };
  for (const after of ['walk', 'switch', 'finish']) {
    const b = trip();
    const result = await visit(b, town, {
      cancel: after === 'walk' ? 'shot' : null,
      onPhase(phase, g) {
        if (phase !== 'shot') return;
        g.renderer = { domElement: { width: 390, height: 664 } };
        frame();
        assert.ok(shown, after);
        if (after === 'switch') g.npc.life = null;
      },
    });
    const finished = after === 'finish';
    assert.deepEqual(result.rewards, finished ? first : [], after);
    assert.equal(!!shown, finished, after);
    assert.equal(!!JSON.parse(b.json).visit?.done?.['photo:jeonju'], finished, after);
    dismiss();
    assert.ok(!shown);
  }
}
console.log('[PASS] first hanbok photo, revisits, changes of dress and cancellation');
