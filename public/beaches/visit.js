// What moves on the beach that the player is at: guests on the sand, swimmers, surfers in the line-up, gulls, a stroller they follow, somebody with a metal
// detector, and the player's own board (rental.js). One mesh of stiff parts (public/visit/rig.js), one draw call. Twice a second it is decided who is where;
// a frame only moves the parts that move. Loaded near a beach and given back when the player leaves (life.js).
import { puppet, shapes } from '../visit/rig.js';
import { makeKit } from '../visit/kit.js';
import { createMudPrints } from '../nature/mud-prints.js';
import { createPeople } from '../visit/west/kit/people.js';
import { hash } from '../nature/kit.js';
import { GULL, SURFER, detector, guest, gull, loose, surfer, swimmer } from './actors/figures.js';
import { fly, poseGull, resting } from './actors/gulls.js';
import { REACH, inWater, onSand } from './actors/seats.js';
import { beatNow, createSurfer, poseSurfer } from './actors/surfers.js';
import { createAnnouncer } from './announce.js';
import { across } from './ground.js';
import { createGuests } from './guests.js';
import { taken } from './hand.js';
import { nowOf } from './now.js';
import { frame, locate } from './places.js';
import { middleOf, piecesOf, stretches, surfSpot } from './plan.js';
import { createRental } from './rental.js';
import { suit } from './sea-state.js';
import { standing, state as standState } from './stands.js';
import { bareAt, seaAt, shiftAt, swash } from './waves.js';

const { atan2, floor, hypot, max, min, round, sin } = Math;
const MOVED = 40; // metres along the shore after which the places are looked up again
const AGAIN = 25; // seconds: finer ground may have come
const HEARD = 130;
const WET = 7; // metres of sand beside the water that take a footprint which can be told from the trodden dry sand
const WADE = 160; // metres that people walk out over a flat to reach the water
const FULL = { swim: 22, sit: 16, stand: 14, surf: 8, gulls: 12, real: 10 };
const HALF = { swim: 14, sit: 9, stand: 8, surf: 5, gulls: 7, real: 6 };

/** Bones in a row: { swim, sit, stand, surf, gulls, probe, board, count } */
export function bonesOf(n) {
  const at = {};
  let count = 0;
  for (const [key, size] of [['swim', 1], ['sit', 1], ['stand', 1], ['surf', SURFER], ['gulls', GULL]]) {
    at[key] = count;
    count += n[key] * size;
  }
  return { ...at, probe: count, board: count + 1, count: count + 2 };
}

/** All shapes, in small steps. T: shapes() of rig.js */
export function* draw(T, n, at, { warm, wear }) {
  for (let i = 0; i < n.swim; i++) {
    swimmer(T, at.swim + i, i);
    if (i % 4 === 3) yield;
  }
  for (let i = 0; i < n.sit; i++) guest(T, at.sit + i, i, { sit: true, warm });
  yield;
  for (let i = 0; i < n.stand; i++) guest(T, at.stand + i, i + 5, { sit: false, warm });
  yield;
  for (let i = 0; i < n.surf; i++) {
    surfer(T, at.surf + i * SURFER, i, wear);
    yield;
  }
  for (let i = 0; i < n.gulls; i++) gull(T, at.gulls + i * GULL, i);
  detector(T, at.probe);
  loose(T, at.board);
}

export async function createVisit(b, scene, env) {
  const { THREE } = env;
  const G = () => globalThis.__game;
  const K = makeKit({ THREE, scene, place: { id: 'beach' } });
  // These two groups depend only on the beach. Keep slots for every
  // seasonal visitor, even if nobody is swimming or surfing right now.
  const limit = env.low ? HALF : FULL;
  const gullsHere = hash(b.index, 9) < .7;
  const n = { ...limit, surf: b.has('surf') ? limit.surf : 0, gulls: gullsHere ? limit.gulls : 0 };
  const bone = bonesOf(n);
  const people = createPeople(K);
  const say = createAnnouncer();
  const night = { value: 0 };
  const P = () => G().st.pos;
  const prints = createMudPrints(env, scene); // of the player, one draw call while there are any; none in summer, when the sand is trodden everywhere
  const flock = resting(n.gulls, b.index + 3);

  let now = nowOf(b, env);
  let R = null;
  let work = null; // builds the mesh
  let look = '';
  let origin = [0, 0, 0];
  let at = -1e9; // metres along the beach that the places were looked up for
  let age = 0;
  let wait = 0;
  let ground = new Map(); // stretch -> across(), as far as asked for
  let swimmers = [];
  let odd = 0;
  let board = [];
  let walker = null; // the stroller with snacks
  let searcher = null;

  // ---- places ----

  const shoreAt = i => {
    if (!ground.has(i)) ground.set(i, across(env, b, middleOf(b, i)));
    return ground.get(i);
  };
  const stretchOf = s => max(0, min(stretches(b) - 1, floor(s / b.long * stretches(b))));
  /** A point at s metres along the beach and d inland of the water (below 0: in it) in game metres */
  function place(s, d) {
    const i = stretchOf(s);
    const edge = shoreAt(i)?.edge ?? 0;
    const f = frame(b, s);
    return { x: f.x + f.nx * (edge + d), z: f.z + f.nz * (edge + d), sea: atan2(-f.nx, -f.nz) };
  }
  /** Where the plan has put a piece of a stretch: [x, z], or null */
  function piece(i, shape) {
    const g = shoreAt(i);
    const p = g && piecesOf(b, i, now).find(q => q.shape === shape);
    if (!p) return null;
    const d = p.d ?? g.deep + p.back;
    return [g.x + g.tx * p.a + g.nx * d, g.z + g.tz * p.a + g.nz * d];
  }
  const put = (k, x, y, z, yaw, size = 1) => R.put(k, x - origin[0], y - origin[1], z - origin[2], yaw, 0, 0, size);
  const guests = createGuests({ people, most: n.real, pools: { sit: [bone.sit, n.sit], stand: [bone.stand, n.stand] }, put, hide: k => R.hide(k) });

  const built = () => scene.userData.nature?.built;

  /** Metres of flat that the tide has laid bare before the beach, beyond WADE: more than people walk */
  function ebb(s) {
    for (let d = 5; d <= WADE; d += 5) {
      const w = place(s, -d);
      if (!bareAt(w.x, w.z)) return d - 5;
    }
    return WADE + 1;
  }

  function settle(s) {
    at = s;
    age = 0;
    ground = new Map();
    const c = place(s, 0);
    origin = [round(c.x), 0, round(c.z)];
    R.mesh.position.set(...origin);
    R.mesh.updateMatrixWorld();
    const seats = [];
    for (const q of onSand(b, s, now, i => shoreAt(i)?.deep || 0)) {
      const g = q.on ? standing(b, q.on[0], q.i, q.on[1], built()) : shoreAt(q.i);
      if (!g) continue; // nobody sits under a parasol or on a tower that is not there
      const [x, z] = [g.x + g.tx * q.a + g.nx * q.d, g.z + g.tz * q.a + g.nz * q.d];
      if (!q.up && !env.free(x, z, .3)) continue;
      seats.push({ ...q, x, z, y: K.ground(x, z) + q.up, yaw: atan2(-g.nx, -g.nz) + q.turn });
    }
    guests.set(seats);
    const low = ebb(s);
    swimmers = inWater(b, s, now, low > WADE ? 0 : n.swim).flatMap(q => {
      const w = place(q.s, -q.d - low);
      return env.cover(w.x, w.z) === 3 && !taken(b, w.x, w.z, 2) ? [{ ...q, x: w.x, z: w.z, y: env.H(w.x, w.z) }] : [];
    });
    for (let i = swimmers.length; i < n.swim; i++) R.hide(bone.swim + i);
  }

  // ---- surfers ----

  /** The sea as a surfer asks for it: distances are those of the drawn waves, which may differ from the line of the beach by some metres */
  const water = {
    surge: .5,
    gap: 0,
    dry: false,
    beatAt(s, d) {
      const w = place(s, -(d - water.gap));
      return beatNow(shiftAt(w.x, w.z), performance.now() / 1000);
    },
  };
  function sound() {
    const w = place(surfSpot(b), -30);
    const m = seaAt(w.x, w.z);
    water.gap = m ? m.d - 30 : 0;
    water.surge = m ? m.surge : .4 * min(1.5, now.sea.wave);
    water.dry = bareAt(w.x, w.z);
  }
  function crew() {
    const want = water.dry ? 0 : round(n.surf * now.surfers); // at low water a flat beach has no waves to ride
    while (board.length < want) board.push(createSurfer(b.index * 40 + board.length, surfSpot(b) + (hash(b.index, board.length, 4) - .5) * 90));
    while (board.length > want) {
      board.pop();
      R.hide(bone.surf + board.length * SURFER, SURFER);
    }
  }

  // ---- walkers ----

  /** Somebody who walks up and down beside the water */
  function stroll(id, s, d, long, speed) {
    const way = place(s, d);
    const q = people.add({ id, x: way.x, z: way.z, yaw: 0, age: 30 + floor(hash(s, 5) * 30), sex: hash(s, 6) < .5 ? '남자' : '여자', speed });
    const turn = (from, to) => {
      const L = [];
      for (let k = 1; k <= 8; k++) {
        const p = place(max(4, min(b.long - 4, from + (to - from) * k / 8)), d);
        L.push([p.x, p.z]);
      }
      people.walk(q, L, () => turn(to, from));
    };
    turn(s, s + long);
    return q;
  }
  function walkers(s) {
    const fair = now.state.phase === 'rest' && !now.state.night && now.people.sand > 0 && !['rain', 'storm'].includes(now.weather);
    const [snack, probe] = [fair && gullsHere, now.search];
    if (walker && !snack) walker = void people.remove(walker) || null;
    if (!walker && snack) walker = stroll('beach-snack', max(10, min(b.long - 70, s + 25)), 4, 60, .8);
    if (searcher && !probe) {
      searcher = void people.remove(searcher) || null;
      R.hide(bone.probe);
    }
    if (!searcher && probe) searcher = stroll('beach-probe', max(10, min(b.long - 50, s - 40)), 11, 45, .45);
  }

  // ---- the clock ----

  const rental = createRental({
    ready: () => !!R && at > -1e8,
    K, b, env, place, piece, water, now: () => now, board: (x, y, z, yaw, rx, rz) => R.put(bone.board, x - origin[0], y - origin[1], z - origin[2], yaw, rx, rz), hide: () => R?.hide(bone.board),
  });

  function rebuild() {
    const T = shapes(THREE);
    const steps = draw(T, n, bone, { warm: now.sea.temp > 18, wear: suit(now.sea.temp) });
    work = { T, steps };
  }
  function finish() {
    const old = R;
    R = puppet(THREE, work.T, bone.count, { name: 'beach-life', x: 0, y: 0, z: 0, reach: 300, night });
    work = null;
    R.mesh.castShadow = false; // those near enough for one are drawn, with theirs, by the street crowd
    R.mesh.visible = false; // no poses until the next decision
    K.show(R.mesh);
    if (old) {
      K.drop(old.mesh);
      old.free();
    }
    at = -1e9;
  }

  function decide() {
    const p = P();
    const { s, off } = locate(b, p.x, p.z);
    now = nowOf(b, env);
    const wear = suit(now.sea.temp);
    const next = [now.sea.temp > 18, wear.mm].join();
    if (next !== look && !work) {
      look = next;
      rebuild();
    }
    if (!R) return;
    age += .5;
    const key = [now.words, round(now.people.sand * 8), round(now.people.water * 8), now.dawn, standState(b, stretchOf(max(0, s - REACH)), stretchOf(min(b.long, s + REACH)), built())].join();
    if (Math.abs(s - at) > MOVED || age > AGAIN || Math.abs(ebb(s) - decide.low) > 12 || key !== decide.key) {
      decide.key = key;
      decide.low = ebb(s);
      settle(s);
    }
    const stiff = guests.look(p.x, p.z) > guests.real;
    sound();
    crew();
    walkers(s);
    // Gulls go home at night. Real guests and footprints draw separately.
    // Keep the mesh resident for sunrise and for a rented board still out.
    R.mesh.visible = !now.state.night || stiff || !!(swimmers.length || board.length || searcher || rental.ride);
    prints.tick(washed);
    const line = say(now.state, now.flag);
    if (line && b.season && off < HEARD) {
      globalThis.__koopSfx?.cue?.('ripple_chime', .5);
      K.say(line.text, line.slots);
    }
    night.value = scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow?.value || 0;
  }

  function move(dt) {
    const t = performance.now() / 1000;
    odd ^= 1; // they drift so slowly that every second frame is enough
    swimmers.forEach((q, i) => {
      if ((i & 1) === odd) return;
      const drift = t * .12 + q.k * 9;
      R.put(bone.swim + i, q.x - origin[0] + sin(drift) * 1.2, q.y - origin[1] - .02 + .07 * sin(t * 1.3 + q.k * 2.1), q.z - origin[2] + sin(drift * .7 + 2) * 1.2, q.yaw + .5 * sin(drift * .9), .06 * sin(t * 1.1 + q.k));
    });
    board.forEach((u, i) => {
      u.step(dt, water);
      const w = place(max(2, min(b.long - 2, u.s)), -(u.d - water.gap));
      poseSurfer(R, bone.surf + i * SURFER, u, { x: w.x - origin[0], y: env.H(w.x, w.z) - origin[1], z: w.z - origin[2] }, w.sea, t);
    });
    if (searcher) R.put(bone.probe, searcher.x - origin[0], searcher.y - origin[1], searcher.z - origin[2], searcher.yaw + .28 * sin(t * 2.1), 0, 0, searcher.shown === false ? 0 : 1);
    gulls(dt, t);
    track();
  }

  /** Prints of the player in the wet sand: the waves of the shader wash them away */
  function track() {
    const p = P();
    const here = locate(b, p.x, p.z);
    const d = here.d - (shoreAt(stretchOf(here.s))?.edge ?? 0);
    const wet = now.state.phase === 'rest' && K.onFoot() && !rental.ride && here.off < 60 && d > .5 && d < WET;
    prints.walk(p.x, p.y, p.z, wet ? { depth: 0, soft: .7 - .08 * d } : null);
  }
  const washed = (x, z) => {
    const here = locate(b, x, z);
    return here.d - (shoreAt(stretchOf(here.s))?.edge ?? 0) < swash(beatNow(shiftAt(x, z), performance.now() / 1000), water.surge);
  };

  let sand = null; // where the flock rests, looked up with the places
  function gulls(dt, t) {
    if (!gullsHere || now.state.night || now.weather === 'storm') {
      if (sand) R.hide(bone.gulls, n.gulls * GULL);
      sand = null;
      return;
    }
    if (!sand || sand.at !== at) {
      const s = max(12, min(b.long - 12, at + 45));
      sand = { at, L: flock.map(q => { const w = place(s + q.a, 2.5 + q.c); return { x: w.x, y: env.H(w.x, w.z), z: w.z }; }) };
    }
    const p = P();
    const host = walker?.way && walker.shown !== false ? { x: walker.x, y: walker.floor, z: walker.z } : null;
    flock.forEach((q, i) => {
      const rest = sand.L[i];
      // a third of them stays on the sand
      fly(q, dt, t, rest, i % 3 ? host : null, hypot(rest.x - p.x, rest.z - p.z));
      poseGull(R, bone.gulls + i * GULL, { ...q, x: q.x - origin[0], y: q.y - origin[1], z: q.z - origin[2] }, t);
    });
  }

  // swim/swim.js asks whether lifeguards are on duty here now
  const guarded = scene.userData.beach = { guarded: () => now.state.swim };

  return {
    b, people, rental,
    get now() { return now; },
    get surfers() { return board; },
    get mesh() { return R?.mesh; },
    get triangles() { return R ? R.mesh.geometry.attributes.position.count / 3 : 0; },
    near(x, z, out) { rental.near(x, z, out); },
    step(dt) {
      if (work) {
        for (const end = performance.now() + 2; performance.now() < end;) {
          if (!work.steps.next().done) continue;
          finish();
          break;
        }
      }
      if ((wait -= dt) <= 0) {
        wait = .5;
        decide();
      }
      people.step(dt);
      if (!R || at < -1e8) return;
      move(dt);
      if (R.mesh.visible) R.flush();
    },
    dispose() {
      if (scene.userData.beach === guarded) delete scene.userData.beach;
      rental.dispose();
      guests.clear();
      people.dispose();
      prints.dispose();
      K.clear();
      R?.free();
      R = null;
      board = [];
    },
  };
}
