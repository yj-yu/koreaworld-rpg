// For tests/countryside-people.mjs: the pose of a person by the shader's own formulas, turned into JavaScript, what bodies have to keep to in it, and a game with
// nothing in it but the people.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import * as SHIPPED from '../../src/three-ns.js';
import { CHANNELS, FOOT, GROUND, HEAD, TALL, TOOL } from '../../public/countryside/people/body.js';
import { shapeOf } from '../../public/countryside/people/figures.js';
import { createCountryPeople } from '../../public/countryside/people/index.js';
import { GIVEN, MOTION } from '../../public/countryside/people/motion.js';
import { TASK_NAMES, blend, posesOf } from '../../public/countryside/people/poses.js';
import { BEATS, LAP, LAP_HEIGHTS, PLAY } from '../../public/countryside/people/sport/play.js';
import { handAt, rootOf } from '../../public/countryside/people/skeleton.js';
import { SWING } from '../../public/countryside/people/visitors/poses.js';
import { ROLES, person } from '../../public/countryside/people/tasks.js';
import { CELL, layBlock } from '../../public/nature/farmland-plan.js';
import { createSpots } from '../../public/countryside/harbour/spots.js';
import { testEnv, villagesAt } from './countryside.mjs';

const { abs, floor, hypot, max, min } = Math;

const js = MOTION.replace(/^(float \w+; ?)+$/m, l => 'let ' + l.replaceAll('float ', '').replace(/;\s*(?=\w)/g, ', '))
  .replace(/(?:float|void) (\w+)\(([^)]*)\) \{/g, (_, name, args) => `function ${name}(${args.replaceAll('float ', '')}) {`).replaceAll('float ', 'let ');
// what the head of the vertex shader does before it: which places and which two key poses are asked for
const compile = new Function(...GIVEN, 'poseAt', 'keys', `const { sin, cos, asin, max, min, floor, abs, sqrt } = Math; const atan = Math.atan2; const clamp = (v, a, b) => min(b, max(a, v));
const mod = (a, b) => a - b * floor(a / b); const fract = a => a - floor(a);
let ${CHANNELS.join(', ')};
${js}
return (c, now, mx, mz) => {
  const at = fract(now / aCycle + aSeed) * 4; pnTaskA = pnTaskB = aTask; pnKeyA = floor(at); pnKeyB = mod(pnKeyA + 1, 4); pnMix = pnSmooth(fract(at));
  if (aWay < 0) {
    pnBeat(now);
    if (aWay === ${LAP}) { pnA1 = keys[pnKey]; pnB1 = keys[(pnKey + 1) % ${LAP_HEIGHTS}]; }
    else {
      [pnA0, pnA1, pnA2, pnA3] = keys.subarray(pnKey * 4, pnKey * 4 + 4); const n = (pnKey + 1) % ${BEATS} * 4; [pnB0, pnB1, pnB2, pnB3] = keys.subarray(n, n + 4);
      if (aWay === ${PLAY}) pnActs();
    }
  }
  ({ ${CHANNELS.join(', ')} } = poseAt(pnTaskA, pnKeyA, pnTaskB, pnKeyB, pnMix)); [pnPx, pnPy, pnPz] = c.p; [pnNx, pnNy, pnNz] = c.n; pnPose(c.part, now, mx, mz);
  return { p: [pnPx, pnPy, pnPz], n: [pnNx, pnNy, pnNz], go: pnGo, x: aX + pnX, z: aZ + pnZ, yaw: pnW, tasks: [pnTaskA, pnKeyA, pnTaskB, pnKeyB, pnMix] }; };`);

export const FARAWAY = [1e5, 1e5];
const mixed = (taskA, keyA, taskB, keyB, k) => {
  const [a, b] = [posesOf(TASK_NAMES[taskA])[keyA], posesOf(TASK_NAMES[taskB])[keyB]];
  return Object.fromEntries(CHANNELS.map(c => [c, a[c] * (1 - k) + b[c] * k]));
};
/** A person of tasks.js or sport/cast.js, and the place of a corner at a time: f(corner, seconds, man x, man z) */
export function posed(a) {
  const own = { aX: a.x, aY: a.y, aZ: a.z, aSeed: a.seed, aSlopeX: a.sx, aSlopeZ: a.sz, aWay: a.way, aSpeed: a.speed, aYaw: a.yaw, aSize: a.size, aTask: a.task, aCycle: a.cycle, aStride: a.stride };
  return compile(...GIVEN.map(n => own[n] ?? 0), mixed, a.keys);
}

let now = 1e6;
let date = 0;
Object.defineProperty(globalThis.performance, 'now', { value: () => { now += .002; return now; }, configurable: true });
Date.now = () => date;
globalThis.document = { baseURI: 'http://localhost/' };
// no tiles of the mapped grounds here: those have tests of their own (./grounds-people.mjs)
globalThis.fetch = async () => ({ ok: true, json: async () => ({ groups: {} }) });
/** From here on the tiles of the grounds come from the files */
export function groundsFromFiles() {
  globalThis.fetch = async url => {
    try {
      const bytes = await readFile(new URL('../../public' + new URL(url).pathname, import.meta.url));
      return { ok: true, json: async () => JSON.parse(bytes), arrayBuffer: async () => new Uint8Array(bytes).buffer };
    } catch {
      return { ok: false, status: 404 };
    }
  };
}
/** Lets time go by */
export const pass = ms => { now += ms; };

/** The env on a date ('2027-06-20') and an hour. over: replaces parts of the land */
export async function landOn(when, hour, over = {}) {
  date = Date.parse(`${when}T00:00:00+09:00`) + hour * 36e5;
  return Object.create(await testEnv({ THREE: SHIPPED, ...over }));
}

/** A game with nothing in it but the people. userData: { farms }, mode: the weather */
export async function world(when, hour, { over = {}, farms = null, mode = 'clear' } = {}) {
  const env = await landOn(when, hour, over);
  const scene = new THREE.Scene();
  scene.userData.farms = farms;
  globalThis.__game = { hour, scene, st: { pos: { x: 0, y: 0, z: 0 } }, weather: { mode } };
  const spots = createSpots(await env.json('country/harbours.json'));
  const people = createCountryPeople(env, scene, spots);
  const run = async (x, z, seconds) => {
    globalThis.__game.st.pos = { x, y: 0, z };
    for (let i = 0; i < seconds * 2; i++) {
      pass(500);
      people.tick(x, z, 0);
      if (i < 4) await new Promise(r => setTimeout(r, 5)); // tiles of villages arrive
    }
    return people.stats;
  };
  return { env, people, scene, run, all: () => [...people.crews.values()].flatMap(c => c.members), mesh: () => scene.getObjectByName('country-people') };
}

// ---- crews on the land ----

/** Everybody stands on the ground of the env */
export const feetOn = (w, list, slack = .12) => list.forEach(a => {
  const off = a.y - w.env.H(a.x, a.z);
  assert(abs(off) < slack, `${a.role}: ${off.toFixed(2)} m from the ground`);
});
/** Place of a person in the frame of a thing: [along it, before it] */
export const local = (p, a) => { const [c, s, x, z] = [Math.cos(p.yaw), Math.sin(p.yaw), a.x - p.x, a.z - p.z]; return [c * x - s * z, s * x + c * z]; };
/** The crews at work whose key begins so */
export const byKey = (w, start) => [...w.people.crews.values()].filter(c => c.plan.key.startsWith(start) && c.members.length);

/** Villages of a region visited one after the other, until `enough` crews of a kind have been seen */
export async function visit(w, [lat, lon], key, enough, prepare = null) {
  const seen = new Map();
  for (const v of (await villagesAt(w.env, lat, lon, 7000)).slice(0, 60)) {
    if (prepare) prepare(v);
    const s = await w.run(v.x, v.z, 9);
    assert(s.triangles <= 9000 && s.people <= 60, JSON.stringify(s));
    for (const c of byKey(w, key)) seen.set(c.plan.key, c);
    if (seen.size >= enough) break;
  }
  assert(seen.size >= enough, `${key} ${seen.size} crews found`);
  return [...seen.values()];
}

const [BI, BJ] = [160, 420];
export const middle = [(BI + .5) * CELL, (BJ + .5) * CELL];
/** What farmland.js would have laid out: blocks of one kind of farm */
export function farmsOf(farm, fruit = 0, day = 150) {
  const blocks = new Map();
  for (let i = BI - 2; i <= BI + 2; i++) for (let j = BJ - 2; j <= BJ + 2; j++) {
    const region = { name: '무안군', lit: 0, straw: 0, fruit };
    blocks.set(i + ',' + j, { farm, i, j, angle: .4, fruit, pieces: layBlock(i, j, farm, region, .4, day) });
  }
  return { blocks, direction: () => .4 };
}

// ---- bodies ----

const flat = { x: 0, y: 0, z: 0 };
const WALKS = { sweeper: [2.4, .14], mower: [2.2, .16], stroller: [8, .42], diver: [3.2, .55], runner: [2.4, 1.7], mother: [2, .6], bearer: [3, .7] };
const CHILDREN = new Set(['kid', 'swinger']); // figures
const OFF_GROUND = { climber: 1, swinger: .75 }; // metres up to which the feet of some are
const wayOf = role => WALKS[role] || (role === 'swinger' ? [0, SWING.pivot / SWING.size] : [0, .4]);
const young = (role, figure) => /pupil|kid/i.test(role) || role === 'turner' || CHILDREN.has(figure);

/** The hands get where the work is, and no joint makes a leap */
export function checkPoses() {
  for (const name of TASK_NAMES) {
    posesOf(name).forEach((p, k) => assert(p.off < .035, `${name} ${k}: a hand misses its place by ${p.off.toFixed(3)} m`));
    // elbows and knees never jump: from key to key no joint turns by more than a right angle and a half
    for (let k = 0; k < 4; k++) {
      const [a, b] = [posesOf(name)[k], posesOf(name)[(k + 1) % 4]];
      for (const j of ['pRaiseL', 'pRaiseR', 'pElbowL', 'pElbowR', 'pOutL', 'pOutR', 'pTool', 'pTwist']) assert(abs(a[j] - b[j]) < 2.3, `${name}: ${j} turns by ${abs(a[j] - b[j]).toFixed(1)}`);
    }
  }
}

/** Every figure in every task: whole, of the right height, with the feet on the ground */
export function checkBodies() {
  for (const role in ROLES) {
    const [way, speed] = wayOf(role);
    const a = person(role, flat, 0, 7, { way, speed });
    const f = posed(a);
    const fine = shapeOf(a.figure, true);
    const [least, most] = ROLES[role][3];
    const tall = a.size * TALL;
    assert(a.size >= least && a.size <= most && (role === 'pupil' ? tall > 1.2 : young(role, a.figure) ? tall > .9 && tall < 1.62 : tall > 1.45 && tall < 1.73), `${role}: ${tall.toFixed(2)} m`);
    const sits = blend(TASK_NAMES[a.task], 0).pRoot > 0;
    let gap = 0;
    for (let t = 0; t < a.cycle; t += a.cycle / 9) {
      const P = fine.map(c => ({ c, ...f(c, t, ...FARAWAY) }));
      assert(P.every(q => [...q.p, ...q.n].every(Number.isFinite) && abs(hypot(...q.n) - 1) < 1e-5), role);
      const low = min(...P.map(q => q.p[1]));
      assert(low > -.09, `${role}: ${low.toFixed(2)} m under the ground at ${t.toFixed(1)} s`);
      const feet = min(...P.filter(q => q.c.part >= FOOT && q.c.part < TOOL).map(q => q.p[1]));
      if (!sits) assert(abs(feet) < 1e-6, `${role}: feet at ${feet.toFixed(3)} m`);
      else assert(feet > -.03 && feet < (OFF_GROUND[role] || .06), `${role}: feet at ${feet.toFixed(3)} m`);
      const head = P.filter(q => floor(q.c.part) === HEAD).map(q => q.p[1]);
      assert(min(...head) > .3, `${role}: head at ${min(...head).toFixed(2)} m`);
      // a triangle whose corners ride on different bones must not be torn long
      for (let i = 0; i < P.length; i += 3) {
        for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) {
          const [p, q] = [P[i + u], P[i + v]];
          gap = max(gap, hypot(...p.p.map((w, k) => w - q.p[k])) / a.size - hypot(...p.c.p.map((w, k) => w - q.c.p[k])));
        }
      }
    }
    assert(gap < .2, `${role}: a limb is drawn out by ${gap.toFixed(2)} m`);
  }
}

/** The arms of skeleton.js are those of the shader; tools for the ground touch it */
export function checkTools() {
  // the hands of the script are those of the shader
  for (const name of TASK_NAMES) {
    const role = Object.keys(ROLES).find(r => ROLES[r][0] === name) || 'overseer';
    const a = { ...person(role, flat, 0, 3), task: TASK_NAMES.indexOf(name), seed: 0, size: 1, cycle: 4, stride: 1 };
    const palm = side => posed(a)({ p: [side * .175, .75, 0], n: [0, 1, 0], part: (side > 0 ? 5 : 6) + .5 }, 1, ...FARAWAY).p;
    const p = posesOf(name)[1];
    for (const [side, arm] of [[1, [p.pRaiseL, p.pOutL, p.pElbowL]], [-1, [p.pRaiseR, p.pOutR, p.pElbowR]]]) {
      handAt(p, side, arm).forEach((v, i) => assert(abs(v - palm(side)[i]) < 1e-6, `${name}: script and shader differ`));
    }
    assert(rootOf(p) > .1);
  }
  // tools that work on the ground touch it
  for (const [role, slack] of [['sweeper', .06], ['raker', .06], ['mower', .12]]) {
    const a = person(role, flat, 0, 5);
    const end = shapeOf(a.figure, true).filter(c => floor(c.part) === TOOL).sort((p, q) => p.p[1] - q.p[1])[0];
    for (let t = 0; t < a.cycle; t += .2) {
      const y = posed(a)(end, t, ...FARAWAY).p[1];
      assert(y > -.05 && y < slack + .04, `${role}: the end of the tool is at ${y.toFixed(2)} m`);
    }
  }
}

/** Those who walk keep to their way, and the foot that carries stands still */
export function checkWalks() {
  for (const role in WALKS) {
    const [way, speed] = WALKS[role];
    const a = person(role, { ...flat, sx: .1, sz: -.05 }, .7, 11, { way, speed });
    const f = posed(a);
    const soles = shapeOf(a.figure, true).filter(c => floor(c.part) >= FOOT && c.part < TOOL && c.p[1] === 0);
    const middle = { p: [0, 0, 0], n: [0, 1, 0], part: GROUND + .5 };
    let [far, held, slid] = [0, 0, 0];
    for (let t = 0; t < 4 * way / speed + 12; t += .05) {
      const [p, q] = [f(middle, t, ...FARAWAY), f(middle, t + .05, ...FARAWAY)];
      far = max(far, hypot(p.x, p.z));
      assert(hypot(p.p[0] - q.p[0], p.p[2] - q.p[2]) / .05 < speed * 1.05, `${role}: too fast`);
      if (p.go < 1 || q.go < 1) continue;
      const still = soles.filter(c => {
        const [u, v] = [f(c, t, ...FARAWAY).p, f(c, t + .05, ...FARAWAY).p];
        const under = u[1] - .1 * u[0] + .05 * u[2];
        assert(under > -.03, `${role}: a foot in the ground`);
        return hypot(u[0] - v[0], u[2] - v[2]) / .05 < .12 * speed;
      });
      if (still.length >= 3) held++;
      else slid++; // the weight goes from one foot to the other within this moment
    }
    const changes = 2.4 * .05 * speed / (a.stride * a.size); // share of the moments in which the weight goes over, more for one who runs
    assert(abs(far - way) < .02 && held > 20 && slid < max(.1, changes) * held, `${role}: walks ${far.toFixed(2)} m of ${way}, feet slide in ${slid} of ${held + slid} moments`);
  }
}

/** Somebody who comes near is looked at, one who passes far away is not */
export function checkLooks() {
  const a = person('mender', flat, 0, 4);
  const f = posed(a);
  const nose = shapeOf('mender', true).filter(c => floor(c.part) === HEAD).sort((p, q) => q.p[2] - p.p[2])[0];
  assert(f(nose, 1, 3, 2.4).p[0] > f(nose, 1, 30, 24).p[0] + .02 && f(nose, 1, 3, 2.4).p[1] > f(nose, 1, 30, 24).p[1], 'looks up');
}
