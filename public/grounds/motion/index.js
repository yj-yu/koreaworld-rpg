// What moves on the grounds outside Seoul: cranes, diggers, rides, the cars of driving schools, belts, fountains, boats. The still things of the grounds are in the shared mesh
// of public/nature/kit.js, which has no moving parts; here is one more mesh for all parts that do, one draw call near such places and nothing in the scene elsewhere.
//   claims.js     what is taken from the still sites, so that no part is there twice and none is missing
//   kinds.js      which machines there are, machines/*.js: how each of them moves     hours.js  when
//   plan.js, poses.js, clock.js    a machine as parts, ways and times    life.js    what it does now and next
//   table.js, shader.js, mesh.js   the same on the graphics card    choose.js    who moves, within 8,000 triangles
// The motion is a function of the second of the world (clock of the computer) and of the hour, day and weather of the game: two players see the same. Seconds are real ones, as
// those of the cable cars (public/cableways): a wheel would spin like a top with the clock of the game, which runs faster.
// A frame writes the time into one uniform. Twice a second it is looked who is near; plans and shapes are made in slices of SLICE ms. No shadow pass.
// Weak devices: nothing is taken, everything stands still.
import { between } from '../../countryside/between.js';
import { detail, pick } from './choose.js';
import { take } from './claims.js';
import { clockNow } from './hours.js';
import { createLife, live, planned, start } from './life.js';
import { machinesNear } from './kinds.js';
import { createMesh } from './mesh.js';
import { texelsOf } from './plan.js';

const { abs, hypot, max, min } = Math;
const SLICE = 1.5;  // ms of work at a time
const HUSH = 60;    // metres: what cannot come to rest does not come or go before the eyes of a player as near as this
const JUMP = .5;    // hours: a clock that moves more than this between two looks was set

// The clock of the computer goes in whole milliseconds, which is seen on a fast train. The finer one is set by it, and set again when it has stood still, as while a laptop sleeps
let ahead = Date.now() - performance.now();
const seconds = () => (performance.now() + ahead) / 1000;
function setClock() {
  const now = Date.now() - performance.now();
  if (abs(now - ahead) > 100) ahead = now;
}

export function createMotion(env, scene, { machines = machinesNear, clock = seconds } = {}) {
  const stats = { near: 0, taken: 0, drawn: 0, triangles: 0, parts: 0, texels: 0, ms: 0 };
  const mesh = createMesh(env.THREE, scene, clock);
  const lives = new Map();  // key -> what createLife() gives
  let bySite = new Map();   // site that is taken -> its machine
  let work = [];            // steps of plans that are being made
  let seen = null;          // what the still mesh shows: { built, drawn }
  let last = [];            // what is drawn: [{ life, plan, near }]
  let day = null;           // what clockNow() said at the last look
  let player = [0, 0];
  const rest = between(slice);

  function slice() {
    const from = performance.now();
    while (work.length && performance.now() - from < SLICE) if (work[0].next().done) work.shift();
    stats.ms = max(stats.ms, performance.now() - from);
    return work.length > 0;
  }

  /** Asks for the plan of a mode */
  function make(life, mode) {
    const coming = life.coming = { mode, plan: null };
    work.push((function* () {
      if (life.coming !== coming) return;
      const plan = yield* planned(life, mode);
      coming.plan = plan;
    })());
  }

  /** What a still site hands over when it is built without its moving parts. Its plan is made in the time of that site */
  function* given(site, place) {
    const m = bySite.get(site);
    if (!m?.id) return null; // a site that only gives way to a free machine
    const life = createLife(m, place);
    const mode = m.mode(day, player) ?? m.idle;
    start(life, mode, yield* planned(life, mode));
    return life;
  }

  const costOf = m => {
    const plan = lives.get(m.key)?.plan;
    if (!plan) return m.cost;
    return { corners: plan.corners[0], parts: plan.parts.length, texels: texelsOf(plan) };
  };

  /** Whether a still site is in sight. One of which nothing is left, as a boat, is there as soon as it is built */
  const stands = (id, b) => !!b && (seen.drawn.has(id) || !b.far.n);

  /** Whether the parts of a life are to be seen: what they are taken from is there without them */
  function visible(life) {
    const { m, plan } = life;
    if (!seen || !plan) return false;
    if (m.id) return stands(m.id, seen.built.get(m.id)) && seen.built.get(m.id).given === life;
    // what is no longer wanted goes at once, or when that which stood in its place is back
    return (life.wanted || m.sites?.length > 0) && m.seen(seen.drawn);
  }

  /** The still mesh has changed: before the next frame so does this one */
  function shown(built, drawn) {
    seen = { built, drawn };
    for (const [id, b] of built) if (b.given && stands(id, b)) lives.set(b.given.m.key, b.given);
    draw();
  }

  function draw() {
    const list = [];
    for (const [key, life] of lives) {
      if (visible(life)) list.push(life);
      else if (life.m.id || !life.wanted) lives.delete(key);
    }
    const finer = detail(list, ...player);
    const same = list.length === last.length && list.every((l, i) => l === last[i].life && l.plan === last[i].plan);
    if (same && !finer) return;
    last = list.map(life => ({ life, plan: life.plan }));
    stats.drawn = list.length;
    if (!list.length) {
      mesh.hide();
      stats.triangles = stats.parts = stats.texels = 0;
      return;
    }
    const made = mesh.show(list, ...player);
    Object.assign(stats, { triangles: made.corners / 3, parts: made.parts, texels: made.texels });
  }

  /** Takes what is near. Free machines have nothing still in their place and are made here */
  function choose(list) {
    const chosen = pick(list, ...player, m => lives.has(m.key), costOf);
    bySite = new Map();
    for (const life of lives.values()) life.wanted = false;
    for (const m of chosen) {
      if (m.id) bySite.set(m.site, m);
      else {
        let life = lives.get(m.key);
        if (!life) {
          const mode = m.mode(day, player);
          lives.set(m.key, life = createLife(m, null));
          life.mode = mode;
          work.push((function* () { start(life, mode, yield* planned(life, mode)); })());
        }
        life.wanted = true;
        if (life.plan) for (const s of m.sites || []) bySite.set(s, m);
      }
    }
    take(new Set(bySite.keys()), given);
    stats.taken = chosen.length;
  }

  /** Every 500 ms. glow: 0 by day to 1 at night, for the lamps */
  function tick(x, z, glow = 0) {
    setClock();
    player = [x, z];
    const before = day;
    day = clockNow(globalThis.__game);
    const jump = !before || min(abs(day.hour - before.hour), 24 - abs(day.hour - before.hour)) > JUMP;
    const now = clock();
    let times = false;
    for (const life of lives.values()) {
      if (!life.plan) continue;
      const want = life.m.mode(day, player);
      const unseen = life.m.hush && hypot(life.m.x - x, life.m.z - z) - (life.m.r || 0) > HUSH;
      if (life.m.hush && !jump && !unseen) continue;
      times = live(life, want, now, make, jump || unseen) || times;
    }
    const list = env.low ? [] : machines(x, z, env).filter(m => {
      const life = lives.get(m.key);
      return life ? !life.over || m.mode(day, player) !== null : m.mode(day, player) !== null;
    });
    stats.near = list.length;
    choose(list);
    draw();
    if (last.length && (times || mesh.old)) mesh.times();
    if (mesh.uniforms) mesh.uniforms.uGmGlow.value = glow;
    if (work.length) rest.go();
  }

  /** The player is back in Seoul: nothing new is taken, and what is still in sight goes with the site it belongs to */
  function leave() {
    choose([]);
    draw();
  }

  const looks = env.shown;
  looks?.add(shown);
  return {
    stats, lives, tick, leave,
    get mesh() { return mesh.mesh; },
    /** The lives that are in the mesh now */
    get drawn() { return last.map(l => l.life); },
    dispose() {
      looks?.delete(shown);
      rest.stop();
      work = [];
      take(new Set(), null);
      lives.clear();
      last = [];
      mesh.dispose();
    },
  };
}
