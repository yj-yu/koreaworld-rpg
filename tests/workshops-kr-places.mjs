// The craft places against their list, the map of the game, and every state of every piece as it is built; the people at their work and what rises.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { bake } from '../scripts/bake-workshops-kr.mjs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { clear } from '../scripts/lib/country/ground.mjs';
import { SETS } from '../scripts/lib/workshops-kr/layout.mjs';
import { CHANNELS } from '../public/countryside/people/body.js';
import { shapeOf } from '../public/countryside/people/figures.js';
import { handAt } from '../public/countryside/people/skeleton.js';
import { FIRE } from '../public/industry/air.js';
import { BENCHES } from '../public/workshops-kr/benches.js';
import { createLive } from '../public/workshops-kr/live/index.js';
import { tourStops } from '../public/workshops-kr/studio/tour.js';
import { clock } from '../public/workshops-kr/calendar.js';
import { rowsOf } from '../public/workshops-kr/board.js';
import { ANVIL } from '../public/workshops-kr/fire/forge.js';
import { ROLES as CAST, SLEDGE, TASKS, posesOf } from '../public/workshops-kr/folk/cast.js';
import { MOST, createFolk, gather } from '../public/workshops-kr/folk/index.js';
import { rising } from '../public/workshops-kr/live/air.js';
import { HANDS, createHands, spotOf } from '../public/workshops-kr/live/hands.js';
import { TOLD } from '../public/workshops-kr/live/words.js';
import { ROLES } from '../public/workshops-kr/places.js';
import { fireOf, stateOf } from '../public/workshops-kr/state.js';
import * as theme from '../public/workshops-kr/theme.js';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const file = JSON.parse(read('public/data/country/crafts.json'));
const baked = bake();
assert.deepEqual(file.places, JSON.parse(JSON.stringify(baked.places)), 'run node scripts/bake-workshops-kr.mjs');
assert.deepEqual(baked.refused, [], 'the map has room for every place');
const rows = readCsv(new URL('../data/workshops/places.csv', import.meta.url));
assert.equal(new Set(rows.map(r => r.name)).size, rows.length);
for (const r of rows) assert(r.source && +r.lat > 33 && +r.lat < 38.62 && +r.lon > 125.8 && +r.lon < 129.6, r.name);

const env = await testEnv({ cover: () => 1 });
const data = await theme.load(env);
const all = data.places.all.flatMap(p => (data.places.near(p.x, p.z, 1), p.pieces));
for (const p of data.places.all) {
  assert(p.crafts.every(c => SETS[c] && TOLD[c]), `${p.name}: ${p.crafts}`);
  for (const [i, a] of p.pieces.entries()) {
    assert(clear(a.x, a.z, a.r - 1), `${p.name}: ${a.role} on a road or in a house`);
    // two steps before its front there is no wall and no road
    const ahead = a.r + 1.5;
    assert(clear(a.x + ahead * Math.sin(a.yaw), a.z + ahead * Math.cos(a.yaw), 1), `${p.name}: ${a.role} faces a wall`);
    for (const b of p.pieces.slice(i + 1)) assert(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r - 1, `${p.name}: ${a.role} on ${b.role}`);
  }
}

// Check what a walker actually finds at the destination. Build each whole
// yard so a neighbouring shed or an old hands-on task can also block it.
{
  const own = await testEnv({ cover: () => 1, THREE, low: true });
  const { places } = await theme.load(own);
  const scene = new THREE.Scene();
  const pos = new THREE.Vector3();
  const morning = clock(11, false, Date.UTC(2026, 9, 14, 3));
  const late = clock(23, false, morning.now);
  const previous = globalThis.__game;
  let provider;
  globalThis.__game = { scene, st: { mode: 'walk', pos }, interact: { register(p) { provider = p; } } };
  const live = createLive(own, scene, places.all);
  const offers = (place, t) => {
    live.tick([place], pos.x, pos.z, own, t);
    const out = [];
    provider.near(pos.x, pos.z, out);
    return out;
  };
  try {
    for (const place of places.all) {
      places.near(place.x, place.z, 1);
      const solids = [];
      for (const piece of place.pieces) {
        piece.state = stateOf(piece, morning);
        solids.push(...buildSite(theme, { piece, state: piece.state, moment: morning }, own).solids);
      }
      const [stop] = tourStops([place], place, place, morning, {});
      assert(stop && !stop.blocked, place.name);
      const benches = place.pieces.filter(p => BENCHES.has(p.role));
      for (const p of benches) {
        const [anchor, , label] = BENCHES.get(p.role);
        const [x, z] = p.spot.point(anchor.u, anchor.v);
        if (p === benches[0]) assert.deepEqual([stop.x, stop.z], [x, z], place.name);
        for (const [sx, sz, r] of solids) {
          assert(Math.hypot(x - sx, z - sz) > r + .5, place.name + ' needs room to stand at ' + p.role);
        }
        pos.set(x, own.H(x, z), z);
        assert(offers(place, morning).some(a => a.label === label && a.d < .001), place.name);
        assert(!offers(place, late).some(a => a.label === label), place.name);
        if (p.role === 'forge') {
          const hammer = spotOf(p, morning, true);
          pos.set(hammer.x, hammer.y, hammer.z);
          assert.deepEqual(offers(place, morning).map(a => a.label), [HANDS.forge.label]);
        }
      }
      live.close();
      assert(!provider.active && !scene.children.length, place.name);
    }
  } finally {
    live.close();
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  }
}

// ---- every state of a year ----

const LIMIT = { terrace: [2300, 1900], indigo: [1900, 500], ware: [80, 1200], meju: [130, 1100], dyevat: [950, 560], tunnel: [650, 1800] };
const seen = new Set();
const manned = new Set();
const moments = [];
for (let d = 0; d < 365; d++) for (const hour of [9.5, 11, 15.5, 22]) moments.push(clock(hour, d % 7 === 3, Date.UTC(2027, 0, 1 + d, 3)));
for (const t of moments) {
  for (const p of all) {
    const state = stateOf(p, t);
    const kind = `${p.role} ${state.split(' ').slice(0, 2).join(' ')} ${p.role === 'tunnel' || p.place.crafts[0]}`;
    if (seen.has(kind)) continue;
    seen.add(kind);
    const piece = { ...p, x: 40, z: 30, state, settled: true };
    const site = { k: kind, x: 40, z: 30, r: p.r + 2.5, piece, state, moment: t };
    const [far, near] = LIMIT[p.role] || [700, 1300];
    const built = checkSite(theme, site, env, { far, near, high: 10, deep: 3 });
    if (built.shapes[0].n) assert(outward(built.shapes[0]) > .97, `${kind}: normals`);
    for (const [str] of built.texts) assert(!/undefined|null|NaN/.test(str), `${kind}: ${str}`);
    if (!piece.spot) continue;
    // whoever works on a floor or on the steps of a kiln stands where the player can walk as well
    const walkable = (x, z) => built.ways.map(([wx, wz, y, yaw, P, hw]) => {
      const along = (x - wx) * Math.cos(yaw) - (z - wz) * Math.sin(yaw);
      const aside = (x - wx) * Math.sin(yaw) + (z - wz) * Math.cos(yaw);
      const k = P.findIndex(([at], i) => i && at >= along);
      if (along < 0 || k < 0 || Math.abs(aside) > hw) return -Infinity;
      const [[t0, h0], [t1, h1]] = [P[k - 1], P[k]];
      return y + h0 + (h1 - h0) * (along - t0) / (t1 - t0);
    }).reduce((a, b) => Math.max(a, b), -Infinity);
    const list = [];
    rising(piece, state, { celsius: 4, humidity: .6, wind: 1 }, env.H, list);
    assert(list.every(e => e.every(Number.isFinite)) && list.length < 60, `${kind}: ${list.length} puffs`);
    assert.equal(list.some(e => e[0] === FIRE), /^(kiln|tunnel) fire|^(steamer steam|still \w|forge \w)/.test(kind), `${kind}: flames`);
    for (const a of gather([piece], t, 40, 30, env.H)) {
      manned.add(a.role);
      if (a.floor !== undefined) assert(Math.abs(walkable(a.x, a.z) - a.y) < .15, `${kind}: ${a.role} at ${a.y.toFixed(2)}, the floor at ${walkable(a.x, a.z).toFixed(2)}`);
      assert(Math.hypot(a.x - 40, a.z - 30) < p.r + 1.5 && Math.abs(a.y - env.H(a.x, a.z)) < 5, `${kind}: ${a.role} stands elsewhere`);
      // nobody stands inside a wall, a post or a hearth
      for (const [x, z, r] of built.solids) assert(Math.hypot(a.x - x, a.z - z) > r * .55, `${kind}: ${a.role} in something solid`);
    }
    const w = HANDS[p.role] && spotOf(piece, t, true);
    if (w) for (const [x, z, r] of built.solids) assert(p.role === 'weaver' || Math.hypot(w.x - x, w.z - z) > r, `${kind}: the player in something solid`);
  }
}
assert.deepEqual([...manned].sort(), Object.keys(CAST).sort(), 'every role is on the land some time of the year');
for (const { id } of ROLES) assert([...seen].some(k => k.startsWith(id + ' ')), id);

// the fire is stoked at night as well, and the board says so
const kiln = all.find(p => p.role === 'kiln');
const night = moments.find(t => t.hour === 22 && fireOf(kiln, t).phase === 'fire');
assert(night, 'a kiln burns on some night of the year');
kiln.state = stateOf(kiln, night);
buildSite(theme, { piece: kiln, state: kiln.state, moment: night }, env);
assert(gather([kiln], night, kiln.x, kiln.z, env.H).some(a => a.role === 'stoker'));
const board = kiln.place.pieces.find(p => p.role === 'board');
assert.match(rowsOf(kiln.place, stateOf(board, night)).at(-1)[0], /불을 때는/);

// a piece moves out of a car park or from under a tree, never onto its neighbour, and stays where it was first built
{
  const lot = data.places.all.find(p => p.crafts.includes('paper'));
  const shed = lot.pieces.find(p => p.role === 'vat');
  const [x, z] = [shed.x, shed.z];
  const taken = await testEnv({ cover: () => 1, free: (a, b, r) => Math.hypot(a - x, b - z) > r + 2 });
  const place = state => buildSite(theme, { piece: shed, state, moment: night }, taken);
  Object.assign(shed, { settled: false });
  place('');
  const moved = [shed.x, shed.z];
  assert(Math.hypot(moved[0] - x, moved[1] - z) > 4 && Math.hypot(moved[0] - x, moved[1] - z) < 18);
  for (const q of lot.pieces) if (q !== shed) assert(Math.hypot(q.x - shed.x, q.z - shed.z) > .9 * (q.r + shed.r) - 1e-6, q.role);
  place('work');
  assert.deepEqual([shed.x, shed.z], moved);
  const full = await testEnv({ cover: () => 1, free: () => false });
  const lines = all.find(p => p.role === 'lines');
  const site = { piece: lines, state: 'out', moment: night };
  let unfinished = theme.build(site, full, {});
  assert.equal(unfinished.next().done, false);
  unfinished = null;
  assert.equal(buildSite(theme, site, full).tris[0], 0, 'left out where there is no room after return');
}

// A site job is discarded when the player moves beyond its retention band.
// If its open-ground search yielded, returning must finish the search before building.
{
  const returning = await theme.load(env);
  for (const place of returning.places.all.filter(p => p.crafts.includes('paper'))) {
    returning.places.near(place.x, place.z, 1);
    const vat = place.pieces.find(p => p.role === 'vat');
    const [x, z] = [vat.x, vat.z];
    const blocked = await testEnv({ cover: () => 1, free: (a, b, r) => Math.hypot(a - x, b - z) > r + 2 });
    const site = { piece: vat, state: '', moment: night };
    let job = theme.build(site, blocked, {});
    assert.equal(job.next().done, false, place.name); // first search ring yielded
    job = null; // trimJobs drops the unfinished generator without building the site
    const built = buildSite(theme, site, blocked);
    if (vat.nowhere) assert.equal(built.tris[0] + built.tris[1], 0, place.name);
    else {
      assert.ok(blocked.free(vat.x, vat.z, vat.r * .8), `${place.name}: built on the blocked spot after return`);
      assert.ok(Math.hypot(vat.x - x, vat.z - z) > 4 && Math.hypot(vat.x - x, vat.z - z) <= 16, place.name);
      const found = [vat.x, vat.z];
      buildSite(theme, site, blocked);
      assert.deepEqual([vat.x, vat.z], found, place.name);
    }
  }
}

// ---- bodies and tools ----

const run = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };
for (const [role, { task, figure }] of Object.entries(CAST)) {
  for (const p of run(posesOf(task))) {
    assert(CHANNELS.every(c => Number.isFinite(p[c])), `${role}: a pose without a number`);
    assert(p.off < .13, `${role}: a hand ${p.off.toFixed(2)} m from its work`);
  }
  assert(shapeOf(figure, true).length / 3 <= 420 && shapeOf(figure, false).length / 3 <= 170, role);
}
{
  // the head of the sledge comes down on the metal: a metre before the smith and at the height of the anvil
  const pose = run(posesOf('strike'))[2];
  const [, y, z] = handAt(pose, -1, [pose.pRaiseR, pose.pOutR, pose.pElbowR]);
  const head = [y - SLEDGE * Math.cos(pose.pTool), z + SLEDGE * Math.sin(pose.pTool)];
  assert(Math.abs(head[0] + .12 - ANVIL.top) < .12 && Math.abs(head[1] - 1.03) < .12, `the hammer lands at ${head}`);
  assert(TASKS.strike.cycle / 3 > .4);
}

// ---- the mesh of the people ----

globalThis.performance ??= { now: () => 0 };
const scene = new THREE.Scene();
const folk = createFolk(THREE, scene, env);
const forge = all.find(p => p.role === 'forge');
const day = moments.find(t => stateOf(forge, t) === 'fire');
forge.state = 'fire';
buildSite(theme, { piece: forge, state: 'fire', moment: day }, env);
folk.show([forge], day, forge.x, forge.z, { once: true });
assert.equal(folk.stats.people, 4);
assert(folk.stats.triangles < MOST * 420 && scene.children.length === 1);
const blows = folk.blows(100, 101.8, 100);
assert.equal(blows.length, 3, 'three hammers in a round');
const gaps = blows.map(b => b.after).sort((a, b) => a - b);
assert(gaps[1] - gaps[0] > .5 && gaps[2] - gaps[1] > .5, 'one after the other');
folk.show([], day, forge.x, forge.z);
assert.equal(scene.children.length, 0, 'nothing is left behind');
folk.dispose();

// ---- the player lends a hand ----

{
  const acts = [];
  globalThis.dispatchEvent = e => acts.push(e.detail.fx);
  const st = { mode: 'walk', yaw: 0, pos: Object.assign(new THREE.Vector3()) };
  const said = [];
  // The game stays alive across frames. A change of citizen ends an unfinished task.
  const game = { st, npc: { life: { n: { uuid: 'worker' } } } };
  const K = { G: () => game, kept: {}, save() {}, say: (text, slots) => said.push([text, slots]), ground: env.H, onFoot: () => !st.seat, L: s => s };
  const hands = createHands(K);
  for (const role of ['kiln', 'vat', 'dyevat', 'terrace', 'forge', 'weaver']) {
    const p = all.find(q => q.role === role);
    const t = moments.find(m => m.hour === 11 && HANDS[role].when(stateOf(p, m)));
    p.state = stateOf(p, t);
    buildSite(theme, { piece: p, state: p.state, moment: t }, env);
    const { x, z } = spotOf(p, t, true);
    st.pos.set(x + 1, 0, z);
    const offer = () => { const out = []; hands.near([p], st.pos.x, st.pos.z, t, () => true, out); return out; };
    if (role === 'kiln') {
      offer()[0].run();
      assert.ok(st.seat(.1));
      game.npc.life.n.uuid = 'visitor';
      assert.equal(st.seat(.1), false);
      assert.ok(!st.seat && !hands.busy);
      assert.deepEqual([said, acts, K.kept], [[], [], {}]);
      game.npc.life.n.uuid = 'worker';
    }
    for (const again of [false, true]) {
      const [act] = offer();
      assert.equal(act?.label, HANDS[role].label);
      said.length = acts.length = 0;
      act.run();
      assert.deepEqual(offer(), [], 'nothing else is offered meanwhile');
      let seconds = 0;
      while (st.seat && seconds < 30) { st.seat(.1); seconds += .1; }
      assert(!st.seat && seconds < 12, `${role} takes ${seconds.toFixed(1)} s`);
      assert.deepEqual(said.map(([text]) => text), HANDS[role].says.map(([, text]) => text), role);
      for (const [text, slots] of said) for (const [, name] of text.matchAll(/\{(\w+)\}/g)) assert(Number.isFinite(slots[name]), `${role}: {${name}}`);
      assert.equal(acts.length, again ? 0 : 1, `${role}: good for the mood once a day`);
    }
  }
}
console.log(`workshops-kr places: ${data.places.all.length} places, ${all.length} pieces on free ground, ${seen.size} states built, ${manned.size} kinds of workers [OK]`);
