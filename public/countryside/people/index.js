// People at work and at rest in the countryside outside Seoul: figures in the background of the fields, yards, village squares, quays and hillsides. They are not
// citizens of the simulation, have no names and cannot be spoken to; the real ones are those of public/npc. They stand only at things other themes have
// built, and there are few of them, as the land is old and thinly peopled.
//   crews/*.js   who is at which place, by the farming year          calendar.js  hours, heat, rain, festivals, with the sources
//   tasks.js     roles, sizes and the table of the shader            dress.js     work clothes
//   sport/*.js   those who play and run: poses, dress, roles, their way through a game and the flight of the ball
//   body.js, skeleton.js, poses.js, motion.js, shader.js             joints, key poses, movement on the GPU
//   figures.js, shapes.js, slots.js                                  shapes, the texture they are kept in, who is drawn and how finely
// The street crowd of the game (collider.outdoorVisitors) takes guests without a draw of its own, but only fourteen within 48 m, one place at a time and without
// any of these postures; so this theme has a mesh.
// One draw call of at most 8,736 triangles near people, half of that on weak devices; nothing in the scene where there is nobody. No shadow pass.
// A frame writes the time and the place of the player into two uniforms. Twice a second the crews are looked at; the table is only written when the ones drawn
// change. Shapes are made and new crews are put on the ground in slices of SLICE ms, which go on between the looks (../between.js).
import { sunAt } from '../animals/calendar.js';
import { between } from '../between.js';
import { clockOf } from './calendar.js';
import { createCrews } from './crews/index.js';
import { COLUMNS, peopleMaterial, peopleUniforms } from './shader.js';
import { CORNERS, FAR, prepare, shapeAt, shapeTexels } from './shapes.js';
import { MOST, SEEN, choose, fill } from './slots.js';
import { writeLine } from './tasks.js';

const { abs, hypot, max, min, round } = Math;
export const SLICE = 1.5; // ms of work at a time
const FLOAT = 1015; // THREE.FloatType, which the game does not ship by name
const HUSH = 45; // metres: nobody comes or goes before the eyes of a player as near as this
const JUMP = .5; // hours: a clock that moves more than this between two looks was set
const ROWS = MOST * FAR;

export function createCountryPeople(env, scene, spots) {
  const { THREE } = env;
  const stats = { crews: 0, people: 0, drawn: 0, triangles: 0, ms: 0 };
  const near = createCrews(env, spots);
  const crews = new Map(); // key -> { plan, state, members, work }
  // A scheduled or settling crew holds its place until the actual departure,
  // even when the clock has advanced inside the 45 m quiet zone.
  const occupied = key => {
    const c = crews.get(key);
    return !!(c?.members.length || c?.work);
  };
  env.villageOccupied = occupied;
  let drawing = prepare(); // the shapes, until all of them are made
  let mesh = null;
  let uniforms = null;
  let table = null;
  let start = 0;
  let origin = [0, 0];
  let shown = '';
  let hourWas = null, dateWas;
  let place = [0, 0]; // of the player at the last look
  const rest = between(() => slice(...place));

  const seconds = () => performance.now() / 1000 - start;

  // ---- mesh ----

  function texture(data, w, h) {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, FLOAT);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }

  function build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CORNERS * 3).map((_, i) => (i % 3 ? 0 : i / 3)), 3));
    const slot = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
    slot.usage = THREE.DynamicDrawUsage;
    g.setAttribute('aSlot', slot);
    const { data, width, height } = shapeTexels();
    table = texture(new Float32Array(COLUMNS * ROWS * 4), COLUMNS, ROWS);
    uniforms = peopleUniforms(THREE, texture(data, width, height), table);
    mesh = new THREE.InstancedMesh(g, peopleMaterial(THREE, uniforms), MOST);
    // places are in the table, every instance itself stands at the origin of the mesh
    for (let i = 0; i < MOST; i++) mesh.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    mesh.name = 'country-people';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = () => {
      uniforms.uPnNow.value = seconds();
      const p = globalThis.__game?.st?.pos;
      if (p) uniforms.uPnMan.value.set(p.x - origin[0], p.z - origin[1]);
    };
  }

  /** Puts the chosen people into the table and the instances */
  function write({ lines, slots }, px, pz) {
    if (!mesh) build();
    origin = [round(px), round(pz)];
    const { data } = table.image;
    data.fill(0);
    const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    lines.forEach((line, i) => {
      if (!line) return;
      const { a } = line;
      writeLine(data, i, a, shapeAt(a.figure, line.near), ...origin);
      [a.x - origin[0], a.y, a.z - origin[1]].forEach((v, k) => {
        lo[k] = min(lo[k], v - (a.reach || a.way));
        hi[k] = max(hi[k], v + (a.reach || a.way));
      });
    });
    table.needsUpdate = true;
    const slot = mesh.geometry.attributes.aSlot;
    slots.forEach((s, i) => slot.array.set(s, i * 2));
    slot.clearUpdateRanges();
    slot.addUpdateRange(0, slots.length * 2);
    slot.needsUpdate = true;
    mesh.count = slots.length;
    mesh.boundingSphere.center.set(...lo.map((v, k) => (v + hi[k]) / 2));
    mesh.boundingSphere.radius = hypot(...hi.map((v, k) => v - lo[k])) / 2 + 4.5; // a person with a long pole
    mesh.position.set(origin[0], 0, origin[1]);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
    stats.triangles = slots.length * CORNERS / 3;
  }

  // ---- crews ----

  function* settle(c, state, clock) {
    const members = [];
    yield* c.plan.place(a => members.push(a), env, clock);
    c.members = members;
    c.state = state;
  }

  /** A piece of the shapes, then of the crews that are to be placed, the nearest first. Answers whether anything is left */
  function slice(px, pz) {
    const from = performance.now();
    const more = () => performance.now() - from < SLICE;
    while (drawing && more()) if (drawing.next().done) drawing = null;
    const away = c => hypot(c.plan.x - px, c.plan.z - pz);
    const jobs = [...crews.values()].filter(c => c.work).sort((a, b) => away(a) - away(b));
    for (const c of drawing ? [] : jobs) {
      while (c.work && more()) if (c.work.steps.next().done) c.work = null;
    }
    stats.ms = max(stats.ms, performance.now() - from);
    return !!drawing || jobs.some(c => c.work);
  }

  /** Brings the list of crews up to date and does a slice of the placing. px, pz: the player */
  function look(px, pz, clock, jump) {
    const wanted = new Set();
    for (const plan of near(px, pz, SEEN, clock)) {
      wanted.add(plan.key);
      let c = crews.get(plan.key);
      const fresh = !c || c.plan.block !== plan.block; // a crew that is found only now may stand there at once
      if (fresh && c) shown = '';
      if (fresh) crews.set(plan.key, c = { plan, state: '', members: [], work: null });
      c.plan = plan;
      const state = plan.state(clock, sunAt(plan.x, plan.z, clock.day, clock.time)) ? `${clock.day}` : '';
      if (state === c.state) {
        c.work = null;
        continue;
      }
      if (!jump && !fresh && hypot(plan.x - px, plan.z - pz) - plan.r < HUSH) continue;
      if (!state) {
        Object.assign(c, { members: [], state, work: null });
        c.plan.left?.();
      }
      else if (c.work?.to !== state) c.work = { to: state, steps: settle(c, state, clock) };
    }
    for (const [key, c] of crews) {
      if (wanted.has(key)) continue;
      crews.delete(key);
      c.plan.left?.();
    }
    place = [px, pz];
    if (slice(px, pz)) rest.go();
  }

  function hide() {
    mesh?.removeFromParent();
    shown = '';
    stats.drawn = stats.triangles = 0;
  }

  /** Every 500 ms. glow: 0 by day to 1 at night, light of the sky and the towns on the people */
  function tick(px, pz, glow = 0) {
    if (!crews.size && !mesh?.parent) start = performance.now() / 1000; // seconds stay small, for the sake of 32 bit numbers
    const clock = clockOf(globalThis.__game);
    // A saved day can change at the same hour. Drop pending placements
    // as well as the previous day's members before polling the next pair.
    if (dateWas !== clock.key) {
      crews.clear();
      shown = '';
      dateWas = clock.key;
    }
    const jump = hourWas === null || min(abs(clock.hour - hourWas), 24 - abs(clock.hour - hourWas)) > JUMP;
    hourWas = clock.hour;
    look(px, pz, clock, jump);
    const members = [...crews.values()].flatMap(c => c.members);
    const now = seconds();
    for (const a of members) a.follow?.(now); // runners: where they are at this moment
    const chosen = drawing ? [] : choose(members, px, pz, env.low ? MOST / 2 : MOST);
    stats.crews = crews.size;
    stats.people = members.length;
    stats.drawn = chosen.length;
    if (!chosen.length) return hide();
    for (const a of members) a.fine = false;
    for (const c of chosen) c.a.fine = c.near;
    // in a steady order, so that nothing is written again while the same ones are in sight
    const order = new Map(members.map((a, i) => [a, i]));
    chosen.sort((a, b) => order.get(a.a) - order.get(b.a));
    const sign = chosen.map(c => `${c.a.role}${c.a.x.toFixed(1)},${c.a.z.toFixed(1)}${c.a.keys ? c.a.seed : ''}${c.near ? '+' : ''}`).join();
    if (sign !== shown) {
      write(fill(chosen), px, pz);
      shown = sign;
    }
    const light = globalThis.__game?.streamer?.mats?.road?.emissive;
    if (light) uniforms.uPnFill.value.copy(light);
    else uniforms.uPnFill.value.setScalar(.05 * glow);
  }

  return {
    stats,
    crews,
    tick,
    dispose() {
      rest.stop();
      hide();
      for (const c of crews.values()) c.plan.left?.();
      crews.clear();
      if (env.villageOccupied === occupied) delete env.villageOccupied;
      if (!mesh) return;
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
      uniforms.uPnShapes.value.dispose();
      table.dispose();
      mesh = null;
    },
  };
}
