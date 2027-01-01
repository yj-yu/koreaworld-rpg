// The footbridges as they are built, walked and closed: every shape on a made up ground, cables that are catenaries, a deck clear of the ground, steps that
// reach it, a floor one can walk from the ground of one bank to the other, and the rules of hours, wind and tickets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { sculpt } from '../public/nature/kit.js';
import { catenary } from '../public/skywalks/cable.js';
import { buildDeck, deckBays } from '../public/skywalks/deck.js';
import { onLine } from '../public/skywalks/fit.js';
import { TIMES, jetHeight, throwOf } from '../public/skywalks/fountain.js';
import { FLOORS, floorStrips } from '../public/skywalks/known.js';
import { bridgeMesh } from '../public/skywalks/mesh.js';
import { planBridge } from '../public/skywalks/plan.js';
import { feeOf, hoursOf, litAt, restsOn, stateOf } from '../public/skywalks/rules.js';
import { createSolids } from '../public/skywalks/solids.js';
import { createSway } from '../public/skywalks/sway.js';
import { boardLines, closedText } from '../public/skywalks/text.js';
import { buildBridge } from '../public/skywalks/visit.js';
import { createWalkers, crowdOf } from '../public/skywalks/walkers.js';
import { createSolids as registry } from '../public/traffic-ext/moving-solids.js';
import { program } from '../public/visit/east/when.js';
import { wet } from '../scripts/bake-footbridges.mjs';

const { abs, cosh, hypot, max, min, sin } = Math;
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const all = read('public/data/skywalks/footbridges.json'), bridges = all.filter(b => b.form), byId = id => all.find(b => b.id === id);

// ---- cables ----
{
  const f = catenary(0, 10, 100, 16, 9);
  assert(abs(f(0) - 10) < 1e-6 && abs(f(100) - 16) < 1e-6 && abs(13 - f(50) - 9) < 1e-3, 'through both ends, with the sag asked for');
  // a hanging chain: a y'' = sqrt(1 + y'^2) with the same a everywhere
  const a = x => { const h = .5, d1 = (f(x + h) - f(x - h)) / (2 * h), d2 = (f(x + h) - 2 * f(x) + f(x - h)) / (h * h); return Math.sqrt(1 + d1 * d1) / d2; };
  assert(abs(a(20) / a(80) - 1) < .002 && abs(a(50) / a(80) - 1) < .002 && cosh(0) === 1);
}

// ---- the bridges on banks 4 to 10 m over the water, or over a gorge of 50 m ----
const lake = (x, z) => (wet(x, z) ? 20 : 27 + 3 * sin(x / 70));
const gorge = b => (x, z) => 100 - 50 * Math.exp(-(((x - b.x) * .7 + (z - b.z) * .7) ** 2) / (b.len * b.len / 12));
const planned = new Map();
for (const b of bridges) {
  const ground = b.lake ? lake : gorge(b), plan = planBridge(b, ground, b.lake ? wet : () => false), { half, deck, under } = plan;
  planned.set(b.id, plan);
  for (let t = -half * .9; t <= half * .9; t += 5) assert(deck(t) - under(t) > 2.2, `${b.id}: the deck is ${(deck(t) - under(t)).toFixed(1)} m over the ground at ${t.toFixed(0)}`);
  assert(abs(deck(half) - deck(-half)) <= b.len * .08 + .01, `${b.id}: too steep`);
  if (b.tower && plan.towers.length) assert(plan.cables.top.every((y, i) => y - plan.cables.foot[i] >= b.tower - .01), `${b.id}: tower lower than ${b.tower} m`);
  if (b.main) assert.equal(Math.round(plan.towers[1] - plan.towers[0]), b.main);
  for (const { y, land, flights, e } of plan.stairs) {
    // one flight begins where the last one ends, and the last one ends on the ground
    let at = y;
    for (const f of flights) { assert(abs(f.p[0][1] - at) < 1e-6, `${b.id}: a gap in the steps`); at = f.p[1][1]; }
    const last = flights.at(-1), foot = last ? under(last.p[1][0], last.side) : under(land[1]);
    assert(abs(at - foot) < .7, `${b.id}: the way at end ${e} stops ${(at - foot).toFixed(2)} m over the ground`);
  }
  const S = sculpt();
  S.at(plan.line.x, 0, plan.line.z, plan.line.yaw);
  for (const _ of buildBridge(S, plan));
  const o = S.done(plan.line.x, plan.line.z);
  assert(o.p.every(Number.isFinite), `${b.id}: not a number`);
  assert(o.n / 3 < 13000, `${b.id}: ${o.n / 3} triangles`);
  for (let i = 0; i < o.p.length; i += 3) assert(hypot(o.p[i], o.p[i + 2]) < half + 45, `${b.id}: a corner ${hypot(o.p[i], o.p[i + 2]) | 0} m from the middle`);
}

// ---- walking from bank to bank ----
globalThis.__game = {};
for (const id of ['mir309', 'yeoju', 'daedun', 'mangho']) {
  const b = byId(id), plan = planned.get(id), reg = registry(), solids = createSolids(reg, plan), { half, deck, line } = plan;
  for (let t = -half - 2.8; t <= half + 2.8; t += .7) {
    const [x, z] = onLine(line, t), y = deck(max(-half, min(half, t))), top = reg.top(x, z, y + .5);
    assert(abs(top - y) < .12, `${id}: a hole at ${t.toFixed(1)} m (${top} for ${y})`);
  }
  for (const { land: [a, c], y } of plan.stairs) for (const sign of [-1, 1]) {
    const [x, z] = onLine(line, (a + c) / 2, sign * (max(.9, b.w / 2 + .15) + .25));
    assert(abs(reg.top(x, z, y + 1.2) - y - 1.07) < .001, id + ' landing rail');
  }
  // over the rail there is nothing to stand on, and the rail holds a walker
  const [x, z] = onLine(line, 0, b.w / 2 + .5);
  assert(reg.top(x, z, deck(0) + .5) === -Infinity);
  const p = { x: onLine(line, 0, b.w / 2 - .05)[0], z: onLine(line, 0, b.w / 2 - .05)[1] }, before = p.x;
  assert(reg.push(p, .3, deck(0), deck(0), {}) && p.x !== before, `${id}: the rail lets people through`);
  const [rx, rz] = onLine(line, 0, b.w / 2), cap = reg.top(rx, rz, deck(0) + 1.5);
  assert(abs(cap - deck(0) - 1.2) < .02);
  assert.equal(reg.push({ x: rx, z: rz }, .35, cap + .5, cap + .5, {}), null, id + ': the rail must support a landing');
  // the barrier: shut for whoever comes, open for whoever is still on the bridge
  const gate = () => reg.push(Object.assign({}, { x: onLine(line, half + .5)[0], z: onLine(line, half + .5)[1] }), .3, deck(half) + .02, deck(half) + .02, {});
  solids.bar(true, false); assert(gate(), `${id}: the barrier is open`);
  solids.bar(true, true); assert(!gate(), `${id}: locked in`);
  solids.bar(false, false); assert(!gate());
  solids.dispose(); assert.equal(reg.list.length, 0, 'nothing is left behind');
}

// Cast down onto the actual handrail, including the outer edge of its flat bar.
// The shader displaces the vertices before the triangles are interpolated.
for (const id of ['yeoju', 'daedun']) {
  const plan = planned.get(id), { b, line, deck } = plan;
  const reg = registry(), solids = createSolids(reg, plan), sway = createSway(plan.main), S = sculpt();
  for (const _ of buildDeck(S, plan));
  const made = bridgeMesh(THREE, S.done(), [0, 1], false), geo = made.mesh.geometry;
  const { position, aNat } = geo.attributes;
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, .5);
  for (const moving of [false, true]) {
    if (moving) {
      for (let i = 0; i < 265; i++) sway.step(1 / 60, 5, 17);
      for (let i = 0; i < position.count; i++) {
        const k = aNat.getW(i);
        position.setX(i, position.getX(i) + sway.drift(k));
        position.setY(i, position.getY(i) + sway.lift(position.getZ(i), k));
      }
      geo.computeBoundingSphere();
    }
    for (const t of [0, b.len * .207]) {
      solids.sway(t, sway);
      for (const sign of [-1, 1]) for (const offset of [.007, .063]) {
        const side = sign * (b.w / 2 + offset) + sway.drift(plan.swing(t));
        ray.ray.origin.set(side, deck(t) + 1.4, t);
        const y = ray.intersectObject(made.mesh)[0]?.point.y, [x, z] = onLine(line, t, side);
        const foot = reg.top(x, z, deck(t) + 1.4);
        assert(abs(foot - y) < .002, id + ' rail at ' + [t, side] + ': feet ' + foot + ', mesh ' + y);
        assert.equal(reg.push({ x, z }, .35, foot + .5, foot + .5, {}), null);
      }
    }
  }
  made.dispose(); solids.dispose();
}

// Adjacent pieces overlap at the centre of Yeoju. A person there moves just once.
{
  const plan = planned.get('yeoju'), reg = registry(), solids = createSolids(reg, plan);
  const sway = createSway(plan.main), [x, z] = onLine(plan.line, 0), y = plan.deck(0);
  const pos = { x, y, z };
  globalThis.__game.st = { mode: 'walk', yaw: 0, camYaw: 0, pos };
  for (let i = 0; i < 90; i++) {
    sway.step(1 / 30, 5, 17);
    solids.sway(0, sway);
    const [u, v] = onLine(plan.line, 0, sway.drift(plan.swing(0)));
    assert(hypot(pos.x - u, pos.z - v, pos.y - y - sway.lift(0, plan.swing(0))) < .001, 'double motion at a joint');
  }
  solids.dispose();
  const resting = { ...pos };
  solids.sway(0, sway);
  assert.deepEqual(pos, resting);
  assert.equal(reg.top(pos.x, pos.z, Infinity), -Infinity);
  delete globalThis.__game.st;
}

// Walk across the moving joints at 20 fps. Use --rails for both directions
// on every constructed bridge. On PRs keep the short, steep example.
{
  const full = process.argv.includes('--rails'), sample = full ? bridges : [byId('gunji')];
  let frames = 0, drift = 0, height = 0;
  for (const b of sample) for (const sign of [-1, 1]) {
    const plan = planned.get(b.id), { deck, half, line, swing } = plan;
    const reg = registry(), solids = createSolids(reg, plan), sway = createSway(plan.main);
    const n = deckBays(b.len), t0 = -sign * b.len * .39, side = sign * (b.w / 2 + .035);
    const [x, z] = onLine(line, t0, side), pos = new THREE.Vector3(x, reg.top(x, z, deck(t0) + 1.4), z);
    const st = globalThis.__game.st = { pos, mode: 'walk', onGround: true, vy: 0, walkPhase: 0,
      yaw: line.yaw, camYaw: line.yaw - (sign > 0 ? Math.PI : 0) };
    const person = new THREE.Group(), coll = new ChunkCollider(), ground = () => -10;
    for (const part of ['la', 'ra', 'll', 'rl']) person.userData[part] = new THREE.Group();
    coll.solids = reg; coll._terrainAt = ground;
    const { updateWalk } = createWalking([coll, st, {}, {}, new Set(['KeyW']), new THREE.Vector3()],
      [ground, coll.surfaceAt.bind(coll), () => {}, () => person], { t: [], lsK: [] });
    const fx = sin(line.yaw), fz = Math.cos(line.yaw), along = () => (pos.x - line.x) * fx + (pos.z - line.z) * fz;
    const h = t => deck(t) + sway.lift(t, swing(t));
    const steps = Math.ceil(2 * abs(t0) / (.05 * 1.4));
    for (let step = 0; step < steps; step++) {
      sway.step(.05, 4, 17);
      solids.sway(along(), sway);
      updateWalk(.05); frames++;
      const t = along(), u = (t + half) * n / b.len, i = Math.floor(u), f = u - i;
      const a = -half + b.len * i / n, c = -half + b.len * (i + 1) / n;
      const dx = (pos.x - line.x) * fz - (pos.z - line.z) * fx - side;
      drift = max(drift, abs(dx - sway.drift(swing(a) * (1 - f) + swing(c) * f)));
      height = max(height, abs(pos.y - 1.2 - (h(a) * (1 - f) + h(c) * f)));
      assert(st.onGround && drift < .005 && height < .01, b.id + ' lost rail at ' + t);
    }
    assert(abs(along() + t0) < .071, b.id + ' stopped before the last joint');
    delete globalThis.__game.st;
    solids.dispose();
  }
  if (full) console.log('Rail walks', sample.length * 2, 'frames', frames, 'peak error in metres', { drift, height });
}

// ---- the deck carries the player by the formula of the shader ----
{
  const plan = planned.get('yeoju'), reg = registry(), solids = createSolids(reg, plan), sway = createSway(plan.main), t = 40, k = plan.swing(t);
  for (let i = 0; i < 600; i++) sway.step(1 / 60, 4, 9);
  const [up, side] = sway.size, [phase, roll] = sway.turn;
  assert(up > .02 && up <= .045 && side > .03 && side <= .09, `${up} ${side}`);
  solids.sway(t, sway);
  const [x, z] = onLine(plan.line, t), top = reg.top(x, z, plan.deck(t) + .5), run = reg.under({ x, y: top, z });
  const near = Math.round(t); // the piece that carries this place moves as its own middle does
  assert(abs(top - plan.deck(near)) <= up + .1);
  assert(abs(sway.lift(t, k) - up * k * sin(phase + .09 * t)) < 1e-9 && abs(sway.drift(k) - side * k * sin(roll)) < 1e-9);
  assert(run && plan.swing(plan.half) === 0 && plan.swing(plan.towers[0]) === 0, 'still at the towers');
  globalThis.matchMedia = () => ({ matches: true });
  const still = createSway(plan.main);
  for (let i = 0; i < 600; i++) still.step(1 / 60, 4, 9);
  assert(still.size.every(v => v === 0), 'reduced motion: the deck does not move');
  delete globalThis.matchMedia;
}

// ---- one draw call, and it is given back ----
{
  const S = sculpt(), plan = planned.get('gunji');
  for (const _ of buildBridge(S, plan));
  const made = bridgeMesh(THREE, S.done(), [1, 0], false), scene = new THREE.Scene();
  scene.add(made.mesh);
  let gone = 0; made.mesh.geometry.addEventListener('dispose', () => gone++); made.mesh.material.addEventListener('dispose', () => gone++);
  made.dispose(); assert(gone === 2 && !scene.children.length);
  // every place where the shader is changed exists in the shader of this version of three.js
  const src = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  made.mesh.material.onBeforeCompile(src);
  assert(/uSize\.x \* aNat\.w/.test(src.vertexShader) && /float plank/.test(src.fragmentShader) && /uMedia/.test(src.fragmentShader.split('void main')[1]));
}

// ---- visitors ----
{
  const day = { m: 5, dow: 6, h: 14 };
  assert(crowdOf(515, day, true) === 8 && crowdOf(515, day, false) === 0 && crowdOf(50, { ...day, m: 1, dow: 2 }, true) < 2);
  const plan = planned.get('yeoju'), w = createWalkers(THREE, plan, false), motion = createSway(plan.main);
  const start = w.list.map(p => p.t);
  for (let i = 0; i < 4000; i++) w.step(.05, 8, motion);
  assert(w.list.every(p => abs(p.t) <= plan.half && Number.isFinite(p.t)) && w.list.some((p, i) => abs(p.t - start[i]) > 20));
  w.dispose();
}

// ---- hours, rest days, wind, tickets ----
const calm = { wind: 3 }, on = (y, m, d, h) => ({ d, m, h, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() });
{
  const y = byId('yeoju');
  assert.equal(stateOf(y, on(2026, 7, 8, 12), calm), 'open');
  assert.equal(stateOf(y, on(2026, 7, 8, 8.9), calm), 'early');
  assert.equal(stateOf(y, on(2026, 12, 29, 17.2), calm), 'late');
  assert.deepEqual(hoursOf(y, 1), [11, 2, 10, 17], 'winter runs over the end of the year');
  assert(restsOn(y, on(2026, 7, 6, 12)) && !restsOn(y, on(2026, 7, 13, 12)) && restsOn(y, on(2026, 7, 20, 12)), 'first and third Monday');
  assert.equal(stateOf(y, on(2026, 7, 8, 12), { wind: 13 }), 'wind');
  assert.equal(stateOf(y, on(2026, 1, 8, 12), { wind: 2, snow: true }), 'snow');
  assert.equal(stateOf(byId('duga'), on(2026, 7, 8, 3), calm), 'open', 'no hours: always open');
  const j = byId('yellow');
  assert(feeOf(j, on(2026, 7, 11, 12)) === 3000 && feeOf(j, on(2026, 7, 8, 12)) === 0, 'a ticket at weekends only');
  assert(litAt(y, 21, { set: 19.5 }) && !litAt(y, 23, { set: 19.5 }) && !litAt(byId('duga'), 21, { set: 19.5 }));
}
{
  // the boards and barriers have English for whatever they say
  const en = read('public/i18n/en.json');
  for (const b of all) for (const day of [on(2026, 7, 11, 12), on(2026, 1, 5, 7)]) {
    const state = stateOf(b, day, calm);
    const said = [...boardLines(b, { row: hoursOf(b, day.m), fee: feeOf(b, day), wind: 3.2, state }, s => s), closedText(state === 'open' ? 'wind' : state, hoursOf(b, day.m))];
    for (const [text, slots] of said) {
      assert(en[text], text);
      for (const q of [text, en[text]]) for (const [, k] of q.matchAll(/\{(\w+)\}/g)) assert(slots[k] !== undefined && slots[k] !== '', `${b.id}: {${k}} in ${text}`);
    }
  }
}

// ---- floors of the bridges that stand as models ----
for (const [id, floor] of Object.entries(FLOORS)) {
  const reg = registry(), strips = floorStrips(floor, [1000, 30, -2000]);
  for (const [parts, ...at] of strips) reg.move(reg.add(parts), ...at);
  const { line } = floor.parts[0], c = Math.cos(floor.ry), s = sin(floor.ry);
  for (let i = 1; i < line.length; i++) for (const k of [.1, .5, .9]) {
    const x = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, y = 30 + line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k;
    assert(abs(reg.top(1000 + c * x, -2000 - s * x, y + .4) - y) < .1, `${id}: a hole at ${x.toFixed(1)}`);
  }
}

// ---- the fountain ----
assert.equal(program(TIMES, on(2026, 7, 6, 14.1)), null, 'it rests on Mondays');
assert(program(TIMES, on(2026, 7, 8, 14.1)) && !program(TIMES, on(2026, 7, 8, 19.1)) && program(TIMES, on(2026, 7, 11, 19.1)) && program(TIMES, on(2026, 10, 17, 18.6)));
assert.equal(program(TIMES, on(2026, 1, 14, 14.1)), null, 'no fountain in January');
for (const h of [6, 24, 110]) {
  const [life, v, brake] = throwOf(h);
  const y = s => -(v * s + (s - (1 - Math.exp(-1.6 * s)) / 1.6) * brake);
  let top = 0; for (let s = 0; s < life; s += .02) top = max(top, y(s));
  assert(abs(top - h) < h * .02 && abs(y(life)) < h * .02, `a jet of ${h} m climbs ${top.toFixed(1)} m`);
}
{ let most = 0; for (let t = 0; t < 160; t += .25) for (let i = 0; i < 49; i++) { const h = jetHeight(i, 49, t); assert(h > -1e-9); most = max(most, h); } assert(most > 105 && most <= 110); }
console.log('skywalks: built, walked, closed');
