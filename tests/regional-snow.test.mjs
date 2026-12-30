import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { interruptVisitors } from '../public/lib/visitor.js';

// Use the mapped Red lift and the real ride hooks. Only canvas painting is stubbed.
test('Yongpyong gear and lift actions stay with the original skier', async t => {
  const { fetch, __game, __koopSea } = globalThis;
  const { createElement, baseURI } = document;
  const ctx = new Proxy({}, { get: (_, key) => key === 'createRadialGradient'
    ? () => ({ addColorStop() {} }) : () => {} });
  document.baseURI = 'http://x/';
  document.createElement = tag => tag === 'canvas' ? { getContext: () => ctx } : createElement(tag);
  globalThis.__koopSea = { tSea: { value: null }, uSea: { value: new Float32Array(20) } };
  globalThis.fetch = async () => ({ ok: true, json: async () =>
    JSON.parse(readFileSync(new URL('../public/data/ski/yongpyong.json', import.meta.url))) });
  let world;
  t.after(() => {
    world?.P.dispose();
    Object.assign(document, { createElement, baseURI });
    Object.assign(globalThis, { fetch, __game, __koopSea });
  });
  const [, lat, lon, , load] = EAST.find(row => row[0] === 'ski');
  world = await visit('ski', load, lat, lon);
  world.set(2026, 12, 27, 13).run(8);
  const { P, G, K } = world;
  const red = P.lifts.find(l => l.name === '레드'), start = red.line.at(1);
  const station = () => world.go(start.x, start.z);
  const chair = () => world.offers().find(action => action.label.includes('레드'));
  const equip = () => world.offers().find(action => action.label === '스키 신기');
  const remove = () => world.offers().find(action => action.icon === '🧦');

  await t.test('a trip while the wallet loads cancels the rental', async () => {
    const before = world.won, charge = K.pay;
    K.pay = async (price, valid) => {
      await Promise.resolve();
      return valid() && charge(price);
    };
    const pending = P.rent('ski', () => true);
    interruptVisitors(G.st);
    await pending;
    K.pay = charge;
    assert.equal(world.won, before);
    assert.ok(!K.kept.gear);
  });

  K.kept.pass = Infinity;
  K.kept.gear = { k: 'ski', n: P.day.n };
  await t.test('replacing equipment cancels the old binding action', () => {
    station();
    const old = equip();
    K.kept.gear = { ...K.kept.gear };
    old.run();
    const started = !!P.glide;
    P.ride?.stop();
    assert.equal(started, false);
  });
  await t.test('a lift cannot collect someone who has left the lower station', () => {
    station();
    const old = chair();
    world.go(start.x + 25, start.z);
    old.run();
    const boarded = !!P.lift;
    P.ride?.stop();
    assert.equal(boarded, false);
  });
  await t.test('the rider must stop before removing skis or boarding', () => {
    station();
    equip().run();
    const off = remove(), board = chair(), run = P.glide;
    run.v = 8;
    off.run();
    board.run();
    const keptGoing = P.glide === run;
    P.ride?.stop();
    assert.ok(keptGoing);
  });
  await t.test('an old unbinding action cannot eject the skier from the chair', () => {
    station();
    equip().run();
    const off = remove();
    chair().run();
    assert.ok(P.lift);
    off.run();
    const riding = !!P.lift;
    P.ride?.stop();
    assert.ok(riding);
  });
});
