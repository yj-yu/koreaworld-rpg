// Use both activity modules and the same wallet that the phone uses.
// A second tab here is another controller opened from the same save.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as THREE from 'three';
import { openSlot } from '../tools/pc/world/slots.mjs';
import { checkPlayer } from '../tools/pc/world/progress.mjs';
import { POWERS } from '../tools/pc/world/player-records.mjs';
import { QUEST } from '../tools/pc/life-state.mjs';
import { swap } from '../public/god/body.js';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { goThing, THINGS } from '../public/ui/things-to-do.js';
import { requestActivity } from '../public/ui/activity-arrival.js';
import { makeKit } from '../public/visit/kit.js';
import { RENT } from '../public/visit/east/surf/plan.js';
import { FEE, BACK } from '../public/visit/east/icefish/plan.js';

let rows, blocked;
const read = key => JSON.parse(rows[key] || 'null');
const balance = () => read(QUEST).won;
const reset = (won = 90000) => { rows = { [QUEST]: JSON.stringify({ won, xp: 342 }) }; };
globalThis.localStorage = {
  getItem: k => rows[k] ?? null, removeItem(k) { delete rows[k]; },
  setItem(k, v) { if (k === blocked) throw Error('quota'); rows[k] = v; },
};
const canvas = new Proxy({}, { get: () => () => {} });
const element = () => ({
  setAttribute() {}, append() {}, replaceChildren() {}, remove() {}, children: [{}, {}], style: {},
  querySelector: element, querySelectorAll: () => [], getContext: () => canvas,
});
globalThis.document = { head: { appendChild() {}, append() {} }, body: { append() {}, classList: { contains: () => false, remove() {} } },
  createElement: element, getElementById: () => null };
let receive, hide;
globalThis.addEventListener = (name, callback) => {
  if (name === 'storage') receive = callback;
  if (name === 'pagehide') hide = callback;
};
globalThis.dispatchEvent = globalThis.removeEventListener = () => {};
globalThis.__koopLib = {
  THREE, mkEl: element, mergeGeometries: () => new THREE.BufferGeometry(), colGeo: g => g,
  getSh: () => ({ ui: { q: [] } }), ldJ: read,
  svJ(k, value) { try { localStorage.setItem(k, JSON.stringify(value)); return true; } catch { return false; } },
  Dist: { detectSeoulDistrictStrict: () => null, SEOUL_DISTRICTS: [], SEOUL_HERO_LANDMARKS: [], TIME_MACHINE_RECONSTRUCTIONS: [] },
};
globalThis.fetch = async file => {
  assert.equal(file, 'data/quests-catalog.json');
  return Response.json(JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url))));
};
const { createQuestManager, loadQuestMeta } = await import('../public/quests/quests.js');
await loadQuestMeta();
function tab() {
  const s = read(POWERS) || { a: { possess: 1 } };
  return {
    god: { s, sv() { __koopLib.svJ(POWERS, s); } },
    q: createQuestManager({ scene: new THREE.Scene(), st: { mode: 'walk', pos: new THREE.Vector3() },
      manifest: { origin: {}, grid: {}, chunks: {} }, heightAt: () => 0 }),
  };
}

const root = mkdtempSync(join(tmpdir(), 'visit-pass-'));
try {
  for (const [id, title, price, date] of [
    ['surf', '서핑', RENT, [2027, 7, 3, 13]],
    ['icefish', '얼음낚시', FEE, [2027, 1, 10, 10]],
  ]) {
    const [,lat,lon,,load] = EAST.find(e => e[0] === id);
    const [,,[pin]] = THINGS.flatMap(g => g[1]).find(r => r[0] === title);
    const amount = 90000 - price;
    async function atSite(t, uuid) {
      const w = await visit(id, load, lat, lon);
      w.G.npc = () => uuid && { life: { n: { uuid } } };
      w.G.quests = t.q;
      w.G.ensureQuests = async () => t.q;
      globalThis.__god = t.god;
      const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id } });
      w.K.pay = kit.pay; w.K.save = kit.save;
      Object.defineProperty(w.K, 'kept', { get: () => kit.kept });
      w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); return { ok: true }; } });
      w.set(...date);
      return { w, leave() { w.P.ride?.stop(); w.P.dispose(); kit.clear(); } };
    }
    async function play(t = tab(), uuid = 'me', feedback) {
      const { w, leave } = await atSite(t, uuid);
      await goThing(w.G, title, pin);
      w.run(4);
      const quick = w.offers().find(o => o.quick);
      assert.ok(quick, id);
      await Promise.all([quick.run(), quick.run()]);
      if (feedback) assert.match(w.said.at(-1) || '', feedback, id);
      const result = [!!w.P.ride, balance(), quick.label.includes(price.toLocaleString('en-US'))];
      leave();
      return result;
    }

    // Approach the counter on foot. Another choice owns the wallet even
    // before search has found the next place and moved the player.
    reset();
    {
      const t = tab(), { w, leave } = await atSite(t, 'me');
      w.run(4);
      const spot = w.P.destination();
      w.go(spot.x, spot.z);
      w.run(.2);
      const counter = w.offers().find(o => o.icon === '🎫' && !o.quick);
      assert.ok(counter, id + ' counter');
      const wallet = Promise.withResolvers();
      w.G.ensureQuests = () => wallet.promise;
      const paying = counter.run();
      const next = requestActivity(w.G);
      wallet.resolve(t.q);
      await paying;
      assert.equal(balance(), 90000, id + ' left the counter while search was loading');
      assert.equal(read(QUEST).dayPasses, undefined);
      assert.ok(next.ready());
      leave();
    }

    reset();
    blocked = QUEST;
    assert.deepEqual(await play(), [false,90000,true]);
    assert.equal(read(QUEST).dayPasses, undefined);
    blocked = POWERS;
    assert.deepEqual(await play(), [true,amount,true], 'receipt survives a failing travel journal');
    blocked = null;
    assert.deepEqual(await play(), [true,amount,false]);

    const here = await openSlot(id, join(root, 'here'));
    await here.save({ ...rows });
    const file = join(root, id + '.json');
    here.exportTo(file);
    const there = await openSlot(id, join(root, 'there'));
    await there.importFrom(file);
    rows = { ...(await openSlot(id, join(root, 'there'))).rows };
    assert.deepEqual(await play(), [true,amount,false], 'a transferred pass must not show a price or charge again');
    if (id === 'icefish') assert.equal(read(QUEST).dayPasses['@me'].voucher, BACK);

    // A game updates the same scorecard in place. A second tab can buy
    // a pass between two pitches, before either storage event arrives.
    reset();
    const scorer = tab().q, score = { club: 1, order: 0, pitches: 1 };
    scorer.saveBaseball(score);
    assert.deepEqual(read(QUEST).baseball, score);
    const striker = { slot: 9, ticks: 1420, goals: 1, earned: 0 };
    scorer.saveFootball(striker);
    const rider = tab();
    score.pitches++;
    scorer.saveBaseball(score);
    assert.deepEqual(await play(rider), [true,amount,true]);
    assert.deepEqual(tab().q.state.baseball, score);
    assert.deepEqual(tab().q.state.football, striker);
    striker.ticks = 1500; striker.earned = 7500;
    scorer.saveFootball(striker);
    assert.deepEqual(tab().q.state.football, striker);
    score.pitches++;
    scorer.saveBaseball(score);
    assert.deepEqual(read(QUEST).baseball, score);
    assert.deepEqual(await play(), [true,amount,false], 'a pitch preserves the paid pass');

    reset();
    const retry = tab();
    assert.deepEqual(await play(), [true,amount,true]);
    blocked = QUEST;
    retry.q.addXp(1);
    blocked = null;
    retry.q.addXp(1);
    assert.equal(balance(), amount, 'a failed save cannot apply the purchase twice');
    assert.equal(retry.q.state.won, amount);
    assert.deepEqual(await play(retry), [true,amount,false]);

    reset();
    const older = tab();
    assert.deepEqual(await play(), [true,amount,true]);
    assert.equal(older.q.addWon(7000, { requireSave: true }), true);
    assert.equal(older.q.state.won, amount + 7000, 'the visible total includes the earlier charge');
    older.q.addXp(1);
    assert.equal(balance(), amount + 7000);
    assert.deepEqual(await play(older), [true,amount + 7000,false]);

    reset();
    const open = tab(), update = receive;
    assert.deepEqual(await play(), [true,amount,true]);
    update({ key: POWERS, newValue: rows[POWERS] });
    assert.equal(open.q.state.won,90000);
    update({ key: QUEST, newValue: rows[QUEST] });
    assert.equal(open.q.state.won,amount);
    assert.deepEqual(await play(open), [true,amount,false], 'after storage notification the second tab no longer quotes a fare');
    reset();
    update({ key: QUEST, newValue: rows[QUEST] });
    assert.equal(open.q.state.won,90000);
    assert.equal(open.q.state.dayPasses,undefined);

    // Both games share XP and the album. This tab may learn about a
    // purchase before the next tap, or write before the event arrives.
    for (const deliver of [true, false]) {
      reset();
      const later = tab(), notify = receive, earlier = tab();
      assert.deepEqual(await play(earlier), [true,amount,true]);
      earlier.q.state.photos.harbor = { name: 'Harbor', takenAt: 1 };
      earlier.q.addXp(60);
      if (deliver) notify({ key: QUEST, newValue: rows[QUEST] });
      later.q.addXp(1);
      assert.equal(read(QUEST).xp, 403, 'another tab cannot roll back earned XP');
      assert.equal(later.q.state.xp, 403);
      assert.equal(read(QUEST).photos.harbor?.name, 'Harbor');
      assert.equal(balance(), amount);
    }

    reset();
    const paused = tab(), resume = receive;
    blocked = QUEST;
    paused.q.addXp(1);
    blocked = null;
    assert.deepEqual(await play(), [true,amount,true]);
    resume({ key: QUEST, newValue: rows[QUEST] });
    assert.equal(paused.q.addWon(-amount-1), false, 'never spend a balance that only existed before the failed save');
    assert.equal(paused.q.refreshPass('me'), true);
    assert.equal(read(QUEST).xp, 343);
    assert.equal(paused.q.state.won, amount);
    assert.equal(balance(), amount);

    // Simulate two simultaneous awards. The browser grants just one
    // writer at a time. Local feedback and a body handoff cannot wait.
    const locks = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), writes = [];
    try {
      reset();
      // Private contexts can expose Web Locks but reject the request.
      // Never strand a visitor without feedback, debit or start twice.
      for (const request of [() => { throw Error('blocked'); }, () => Promise.reject(Error('blocked'))]) {
        Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request } } });
        assert.deepEqual(await play(tab(), 'me', /결제가 안 됐어요/), [false,90000,true]);
        assert.equal(read(QUEST).dayPasses, undefined);
      }
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
      await play();
      const a = tab(), leave = hide, b = tab();
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
        locks: { request(name, run) { writes.push({ name, run }); return Promise.resolve(); } },
      } });
      a.q.state.photos.cove = { name: 'Cove', takenAt: 1 };
      a.q.addXp(2);
      b.q.state.photos.pier = { name: 'Pier', takenAt: 3 };
      b.q.addXp(1);
      assert.equal(a.q.state.xp, 344);
      assert.equal(b.q.state.xp, 343);
      assert.deepEqual(writes.map(w => w.name), ['koop-day-pass','koop-day-pass']);
      while (writes.length) writes.pop().run();
      assert.equal(read(QUEST).xp, 345);
      assert.deepEqual(Object.keys(read(QUEST).photos).sort(), ['cove','pier']);
      a.q.addXp(4);
      leave();
      assert.equal(read(QUEST).xp, 349, 'leaving the page flushes a queued reward');
      b.q.addXp(6);
      assert.equal(b.q.refreshPass('me'), true);
      while (writes.length) writes.shift().run();
      assert.equal(read(QUEST).xp, 355, 'an old lock cannot replay the flushed award');
      assert.equal(balance(), amount);
    } finally {
      if (locks) Object.defineProperty(globalThis, 'navigator', locks); else delete globalThis.navigator;
    }

    reset(price);
    const stale = tab();
    assert.deepEqual(await play(), [true,0,true]);
    assert.deepEqual(await play(stale), [true,0,true], 'an earlier quote is honoured for a buyer with zero left');
    if (id === 'icefish') assert.equal(read(QUEST).dayPasses['@me'].voucher, BACK);
    reset();
    assert.deepEqual(await play(stale, 'me', /오늘 이용권/), [false,90000,false], 'a restored save cannot board on a stale cached pass');
    stale.q.addXp(4);
    assert.equal(balance(),90000);
    assert.equal(read(QUEST).dayPasses,undefined);

    reset();
    const writing = tab(), changed = receive;
    assert.deepEqual(await play(writing), [true,amount,true]);
    blocked = QUEST;
    writing.q.addWon(-15000);
    writing.q.addXp(25);
    changed({ key: QUEST, newValue: rows[QUEST] });
    assert.equal(writing.q.state.won,amount - 15000);
    assert.equal(writing.q.state.xp,367);
    assert.deepEqual(await play(writing, 'me', /이용권.*다시/), [false,amount,false], 'retry confirmation without paying twice');
    blocked = null;
    assert.deepEqual(await play(writing), [true,amount - 15000,false], 'boarding retries a pending wallet save before reading receipts');
    assert.equal(read(QUEST).xp,367);

    rows = {};
    swap(localStorage, 'b', () => ({ [QUEST]: { won: 90000 } }));
    assert.deepEqual(await play(tab(), 'b'), [true,amount,true]);
    swap(localStorage, 'me');
    assert.equal(balance(), undefined);
    const first = tab();
    assert.equal(first.q.addWon(20000), true);
    assert.equal(balance(), 20000, 'a new wallet can earn even with another visitor’s receipt');
    assert.ok(read(QUEST).dayPasses['@b']);

    reset();
    swap(localStorage, 'b', () => ({ [QUEST]: { won: 90000 } }));
    assert.deepEqual(await play(tab(), null), [false,90000,true], 'the buyer has not loaded yet');
    assert.deepEqual(await play(tab(), 'b'), [true,amount,true]);
    assert.ok(read(QUEST).dayPasses['@b']);
    assert.equal(read(QUEST).dayPasses['@me'], undefined);
    swap(localStorage, 'me');
    assert.deepEqual(await play(), [true,amount,true], 'a different person needs a separate pass');
  }
} finally { rmSync(root, { recursive: true, force: true }); }

for (const dayPasses of [
  [], { a: { rent: 20300 } }, { '@a': { ticket: '1' } }, { '@a': { rent: 2, voucher: 1 } },
  { '@a': { ticket: 1, voucher: -1 } }, { '@a': { ticket: 2, ticketDays: [1] } },
  { '@a': { rent: 1, rentDays: [3, 2] } }, { '@a': { ticket: 4, ticketDays: [1, 3, 3, 7] } },
  { '@a': { rent: 2, xp: 1 } },
]) assert.throws(() => checkPlayer({ quest: { dayPasses } }), /Unexpected quest state/);

console.log('Day passes survive handoff and follow the paying citizen across two open wallets.');
