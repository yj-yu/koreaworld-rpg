// Farm and village animals outside Seoul: Hanwoo and dairy cows at the sheds and in small pens, sheep, cattle and horses on the pastures of real ranches, black
// goats on slopes in the south, and in the farmyards hens, dogs on a chain and cats.
//   safari/  the animals of Everland: shapes, coats, herds and hours      public/gardens/zoo/  those of the public zoos
//   zoo/  additional species at mapped enclosures; their herds: ../../zoos/herds.js
//   sheds.js, farmyards.js, ranches.js, goats.js, yards.js  which herds there are and where they stand      pen.js, ground.js  fences, slopes, free ground
//   calendar.js  season and hours             member.js  one animal and what it does next      species.js, coats.js  kinds, sizes, colours
//   loft.js, beasts.js, small.js, shapes.js   the shapes and the texture they are kept in      motion.js, shader.js  walking, grazing, lying on the GPU
//   slots.js  who is drawn, and how finely
// One draw call of at most 8,928 triangles near a herd, half of that on weak devices; nothing in the scene where there are no animals. No shadow pass.
// A frame writes the time and the place of the player into two uniforms. Twice a second the herds are looked at; the table of the animals is only written when
// one of them does something else or the ones drawn change. Shapes are made and new herds are put on the ground in
// slices of SLICE ms, which go on between the looks (../between.js).
import { koreanTime } from '../index.js';
import { moment } from '../../nature/tidal-flats.js';
import { doing, SEASON, sunAt } from './calendar.js';
import { farmHerds } from './farmyards.js';
import { goatHerd } from './goats.js';
import { change, writeLine } from './member.js';
import { parkHerds } from './dogparks.js';
import { ranchHerds } from './ranches.js';
import { COLUMNS, animalMaterial, animalUniforms } from './shader.js';
import { CORNERS, FAR, prepare, shapeTexels } from './shapes.js';
import { safariHerds } from './safari/herds.js';
import { shedHerd, shedsOf } from './sheds.js';
import { between } from '../between.js';
import { MOST, choose, fill } from './slots.js';
import { yardHerds } from './yards.js';
import { usesGardenPens } from '../../gardens/places.js';
import { createZoos } from '../../gardens/zoo/herds.js';
import { zooHerds } from '../../zoos/herds.js';

const { abs, hypot, max, min, round } = Math;
export const SEEN = 260;
export const SLICE = 1.5; // ms of work at a time
const FLOAT = 1015; // THREE.FloatType, which the game does not ship by name
const HUSH = 60; // metres: a herd does not go home or come out while somebody is as near as this
const JUMP = .5; // hours: a clock that moves more than this between two looks was set
const LINES = MOST * FAR;

export function createCountryAnimals(env, scene) {
  const { THREE } = env;
  const stats = { herds: 0, animals: 0, drawn: 0, triangles: 0, ms: 0 };
  const herds = new Map(); // key -> { plan, state, members, solids, work }
  const ofVillage = new WeakMap(); // village -> plans of its herds
  const ofShed = new Map(); // key -> plan
  let ranches = [];
  let mapped = [];
  let zoos = null; // (x, z) -> plans, once asked for
  let request = null, failures = 0, retryAt = 0, loaded = false;

  // Each renderer owns its request. No wake-ups after leaving the region,
  // and a stalled download cannot supersede the next visit's catalogue.
  function failed() {
    retryAt = performance.now() + min(120000, 5000 * 2 ** failures++);
  }

  async function loadRanches(job) {
    try {
      const data = await env.json('country/ranches.json', job.controller.signal);
      if (job !== request) return;
      for (const { x, z, r, home, herds } of data.ranches) {
        if (![x, z, r].every(Number.isFinite) || r <= 0 ||
            (home && (!Array.isArray(home) || home.length !== 2 || !home.every(Number.isFinite))) ||
            !herds.length || herds.some(h => !Object.hasOwn(SEASON, h.breed) || !Number.isSafeInteger(h.count) || h.count <= 0)) {
          throw Error('Invalid ranch data');
        }
      }
      if (!data.ranches.length) throw Error('Empty ranch data');
      ranches = data.ranches.flatMap(ranchHerds);
      loaded = true;
    } catch {
      if (job === request) failed();
    } finally {
      if (job === request) request = null;
    }
  }

  function pollRanches() {
    if (loaded) return;
    const now = performance.now();
    if (request && now - request.start >= 30000) {
      request.controller.abort();
      request = null;
      failed();
    }
    if (request || now < retryAt) return;
    request = { controller: new AbortController(), start: now };
    loadRanches(request);
  }
  let drawing = prepare(); // the shapes, until all of them are made; begun as soon as the player leaves Seoul
  let farm = null;
  let mesh = null;
  let uniforms = null;
  let table = null;
  let start = 0;
  let origin = [0, 0];
  let shown = '';
  let lastTime = null;
  let half = false;
  let place = [0, 0]; // of the player at the last look
  const rest = between(() => slice(...place));

  const clock = () => performance.now() / 1000 - start;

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
    table = texture(new Float32Array(COLUMNS * LINES * 4), COLUMNS, LINES);
    uniforms = animalUniforms(THREE, texture(data, width, height), table);
    mesh = new THREE.InstancedMesh(g, animalMaterial(THREE, uniforms), MOST);
    // places are in the table, every instance itself stands at the origin of the mesh
    for (let i = 0; i < MOST; i++) mesh.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    mesh.name = 'country-animals';
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.onBeforeRender = () => {
      uniforms.uAnNow.value = clock();
      const p = globalThis.__game?.st?.pos;
      if (p) uniforms.uAnMan.value.set(p.x - origin[0], p.z - origin[1]);
    };
  }

  /** Puts the chosen animals into the table and the instances */
  function write({ lines, slots }, px, pz) {
    if (!mesh) build();
    origin = [round(px), round(pz)];
    const data = table.image.data;
    data.fill(0);
    const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    lines.forEach((line, i) => {
      if (!line) return;
      const { a, shape } = line;
      writeLine(data, i, a, shape, ...origin);
      [a.x - origin[0], a.y, a.z - origin[1]].forEach((v, k) => {
        lo[k] = min(lo[k], v);
        hi[k] = max(hi[k], v);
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
    mesh.boundingSphere.radius = hypot(...hi.map((v, k) => v - lo[k])) / 2 + 6; // walks and heads
    mesh.position.set(origin[0], 0, origin[1]);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
    stats.triangles = slots.length * CORNERS / 3;
  }

  // ---- fences and coops stop walkers ----

  function block(h, on) {
    // The old scene can retire after the new collider is installed.
    const extra = h.owner;
    if (h.solids.length) {
      const old = new Set(h.solids);
      let n = 0;
      for (const e of extra) if (!old.has(e)) extra[n++] = e;
      extra.length = n;
    }
    const game = globalThis.__game;
    h.owner = on.length && game?.scene === scene ? game.streamer?.collider?.extra : null;
    if (!h.owner) { h.solids = []; return; }
    h.solids = on.map(({ x, z, yaw, l, w, h: high }) => {
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + c * u * l / 2 + s * v * w / 2, z - s * u * l / 2 + c * v * w / 2]);
      const [xs, zs] = [pts.map(p => p[0]), pts.map(p => p[1])];
      return { pts: new Float32Array(pts.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: env.H(x, z) + high };
    });
    h.owner.push(...h.solids);
  }

  // ---- herds ----

  function plansNear(px, pz) {
    const out = [...ranches, ...mapped, ...safariHerds(), ...zoos(px, pz), ...parkHerds(px, pz, SEEN), ...farmHerds(px, pz, SEEN, env)];
    farm = farm?.parent ? farm : scene.getObjectByName('farmland');
    for (const p of shedsOf(farm, px, pz, SEEN + 60)) {
      const key = `${round(p.x)},${round(p.z)}`;
      if (!ofShed.has(key)) ofShed.set(key, shedHerd(p, env));
      out.push(ofShed.get(key));
    }
    if (ofShed.size > 60) ofShed.clear();
    for (const v of env.villages.near(px, pz, SEEN + 40)) {
      const town = env.villages.town(v);
      if (!ofVillage.has(v)) ofVillage.set(v, [goatHerd(v, town), ...v.yards.flatMap(y => yardHerds(y, town))].filter(Boolean));
      out.push(...ofVillage.get(v));
    }
    return out.filter(h => hypot(h.x - px, h.z - pz) < h.r + h.seen);
  }

  function* settle(h, state) {
    const members = [];
    const solids = yield* h.plan.place(state, a => members.push(a), env);
    h.members = members;
    h.state = state;
    h.fresh = true;
    block(h, solids);
  }

  /** A piece of the shapes, then of the herds that are to be placed, the nearest first. Answers whether anything is left */
  function slice(px, pz) {
    const from = performance.now();
    const more = () => performance.now() - from < SLICE;
    while (drawing && more()) if (drawing.next().done) drawing = null;
    const away = h => hypot(h.plan.x - px, h.plan.z - pz) - h.plan.r;
    const jobs = [...herds.values()].filter(h => h.work).sort((a, b) => away(a) - away(b));
    for (const h of drawing ? [] : jobs) {
      while (h.work && more()) if (h.work.steps.next().done) h.work = null;
    }
    stats.ms = max(stats.ms, performance.now() - from);
    return !!drawing || jobs.some(h => h.work);
  }

  /** Brings the list of herds up to date and does a slice of the placing. px, pz: the player */
  function look(px, pz, day, hour, jump, time) {
    const wanted = new Set();
    for (const plan of plansNear(px, pz)) {
      wanted.add(plan.key);
      let h = herds.get(plan.key);
      if (!h) herds.set(plan.key, h = { plan, state: '', members: [], solids: [], work: null, fresh: false });
      const state = plan.state(day, hour, sunAt(plan.x, plan.z, day, time));
      if (state === h.state) {
        h.work = null;
        continue;
      }
      const near = h.members.reduce((d, a) => min(d, hypot(a.x - px, a.z - pz)), 1e9);
      if (!jump && near < (plan.hush || HUSH)) continue;
      if (state) {
        if (h.work?.to !== state) h.work = { to: state, steps: settle(h, state) };
      } else {
        h.members = [];
        h.state = '';
        h.work = null;
        block(h, []);
      }
    }
    for (const [key, h] of herds) {
      if (wanted.has(key)) continue;
      block(h, []);
      herds.delete(key);
    }
    place = [px, pz];
    if (slice(px, pz)) rest.go();
  }

  /** Lets every animal do what the hour says. true when one of them changed */
  function live(day, hour, jump, time) {
    let changed = false;
    const now = clock();
    for (const h of herds.values()) {
      const sun = sunAt(h.plan.x, h.plan.z, day, time);
      for (const a of h.members) if (a.breed && change(a, doing(a, hour, sun), now, jump || h.fresh)) changed = true;
      h.fresh = false;
    }
    return changed;
  }

  function hide() {
    mesh?.removeFromParent();
    shown = '';
    stats.drawn = stats.triangles = 0;
  }

  /** Every 500 ms. glow: 0 by day to 1 at night, light of the sky and the towns on the animals */
  function tick(px, pz, glow = 0) {
    if (!zoos) {
      zoos = createZoos(env, usesGardenPens);
      env.json('country/zoos.json').then(d => {
        if (Array.isArray(d?.zoos)) mapped = zooHerds(d);
      }, () => {});
    }
    pollRanches();
    if (!herds.size && !mesh?.parent) start = performance.now() / 1000; // seconds stay small, for the sake of 32 bit numbers
    const time = moment(globalThis.__game);
    const { day, hour } = koreanTime(time);
    // Continuous midnight is a small step. A saved date can jump months at the same hour.
    const jump = lastTime === null || abs(time - lastTime) > JUMP * 36e5;
    lastTime = time;
    half = !!env.low;
    look(px, pz, day, hour, jump, time);
    const changed = live(day, hour, jump, time);
    const members = [...herds.values()].flatMap(h => h.members);
    // weak devices show every other animal of a herd; fences stay whole
    const list = half ? members.filter((a, i) => !a.breed || i % 2 === 0) : members;
    const chosen = drawing ? [] : choose(list, px, pz, half ? MOST / 2 : MOST);
    stats.herds = herds.size;
    stats.animals = members.filter(a => a.breed).length;
    stats.drawn = chosen.length;
    if (!chosen.length) return hide();
    for (const a of members) a.fine = false;
    for (const c of chosen) c.a.fine = c.near;
    // in a steady order, so that nothing is written again while the same ones are in sight
    const order = new Map(members.map((a, i) => [a, i]));
    chosen.sort((a, b) => order.get(a.a) - order.get(b.a));
    const sign = chosen.map(c => `${c.a.kind}${c.a.x.toFixed(1)},${c.a.z.toFixed(1)}${c.near ? '+' : ''}`).join();
    if (changed || sign !== shown) {
      write(fill(chosen), px, pz);
      shown = sign;
    }
    const light = globalThis.__game?.streamer?.mats?.road?.emissive;
    if (light) uniforms.uAnFill.value.copy(light);
    else uniforms.uAnFill.value.setScalar(.05 * glow);
  }

  return {
    stats,
    herds,
    tick,
    dispose() {
      request?.controller.abort();
      request = null;
      rest.stop();
      hide();
      for (const h of herds.values()) block(h, []);
      herds.clear();
      if (!mesh) return;
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
      uniforms.uAnShapes.value.dispose();
      table.dispose();
      mesh = null;
    },
  };
}
