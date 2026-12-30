// Cattle at the sheds of public/nature/farmland.js: heads through the rails on one long side with feed in front of them, and a pen at the end of the shed.
// The sheds are read from the mesh that farmland.js has drawn, so the cattle stand exactly where a shed is, and nowhere else.
// ESTIMATED: how many stand at the rails, the pens, and the share of dairy farms by county, highest in Gyeonggi (common knowledge, no table read).
import { hash } from '../../nature/kit.js';
import { SHED } from '../../nature/farmland-plan.js';
import { lean } from './ground.js';
import { animal, thing } from './member.js';
import { fits, pen, sizeOf } from './pen.js';

const { cos, floor, hypot, min, PI, round, sin } = Math;
const WALL = .42; // of the width: where the rails are, under the eaves (SECTIONS in farmland-shapes.js)
const CHEST = .62; // metres from the middle of a cow to the rails when she puts her head through
const MOST = 11; // at the rails of one shed

const DAIRY = {
  .45: ['안성시', '이천시', '여주시', '화성시', '평택시', '포천시', '양주시', '연천군', '파주시', '용인시'],
  .25: ['당진시', '천안시', '아산시', '홍성군', '철원군', '김제시', '정읍시', '함평군', '경산시', '영천시'],
};
/** Share of dairy farms among the cattle farms of a county */
export const dairyShare = name => +(Object.keys(DAIRY).find(k => DAIRY[k].includes(name)) ?? .08);

/** Sheds drawn now within r metres: [{ x, z, yaw, l, w }] */
export function shedsOf(mesh, px, pz, r) {
  const out = [];
  if (!mesh?.parent) return out;
  const M = mesh.instanceMatrix.array;
  const size = mesh.geometry.attributes.aFrm.array;
  for (let k = 0; k < mesh.count; k++) {
    if (size[k * 4 + 3] !== SHED) continue;
    const o = k * 16;
    const x = M[o + 12] + mesh.position.x;
    const z = M[o + 14] + mesh.position.z;
    if (hypot(x - px, z - pz) < r) out.push({ x, z, yaw: Math.atan2(-M[o + 2], M[o]), l: size[k * 4], w: size[k * 4 + 1] });
  }
  return out;
}

const local = p => (u, v) => [p.x + cos(p.yaw) * u + sin(p.yaw) * v, p.z - sin(p.yaw) * u + cos(p.yaw) * v];

/** The cattle of one shed. known: their breed where the shed says it */
export function shedHerd(p, env, known) {
  const [i, j] = [round(p.x), round(p.z)];
  const breed = known || (hash(i, j, 61) < dairyShare(env.county(p.x, p.z)?.name) ? 'dairy' : 'hanwoo');
  return {
    key: `shed:${i},${j}`, x: p.x, z: p.z, r: p.l / 2 + 16, seen: 260, breed,
    // at night the cattle lie on the straw inside, only those in the pen are to be seen
    state: (_, hour, sun) => (hour > sun.rise - .5 && hour < sun.set + 1 ? 'day' : 'night'),
    * place(state, put) {
      if (state === 'day') yield* rails(env, p, breed, i, j, put);
      return yield* beside(env, p, breed, i, j, put);
    },
  };
}

function* rails(env, p, breed, i, j, put) {
  const at = local(p);
  const side = hash(i, j, 62) < .5 ? 1 : -1;
  const yaw = p.yaw + (side > 0 ? 0 : PI); // looking out
  const n = min(MOST, floor((p.l - 4) / 1.5));
  const from = (hash(i, j, 63) - .5) * (p.l - 4 - n * 1.5);
  for (let k = 0; k < n; k++) {
    if (hash(i + k, j, 64) < .22) continue; // a gap here and there
    const u = from + (k - (n - 1) / 2) * 1.5;
    const [ox, oz] = at(u, side * (WALL * p.w + 1.2));
    if (!env.free(ox, oz, .4)) continue;
    const [x, z] = at(u, side * (WALL * p.w - CHEST));
    const plane = lean(env, x, z, 1.3, { off: .3 });
    if (plane) put(animal(breed, { x, z, ...plane }, i * 31 + j * 7 + k, { yaw, place: 'rail', free: false, roam: 0 }));
    if (k % 2 === 0) {
      const [fx, fz] = at(u + .75, side * (WALL * p.w + .55));
      const under = lean(env, fx, fz, 1.2);
      if (under) put(thing('feed', 'feed', { x: fx, z: fz, ...under }, p.yaw));
    }
    yield;
  }
}

/** A pen at one end of the shed or along it, with some cows and a calf or two */
function* beside(env, p, breed, i, j, put) {
  const n = 4 + floor(4 * hash(i, j, 65));
  const breeds = Array.from({ length: n }, (_, k) => (breed === 'hanwoo' && k % 3 === 1 ? 'calf' : breed));
  const size = sizeOf(breeds);
  const at = local(p);
  const end = p.l / 2 + 2.5 + size.l / 2;
  const flank = p.w / 2 + 4 + size.w / 2;
  // the bales lie at the other end
  for (const [u, v] of [[-end, 0], [-p.l / 4, flank], [-p.l / 4, -flank], [end + 9, 0]]) {
    const [x, z] = at(u, v);
    const place = { x, z, yaw: p.yaw };
    yield;
    if (fits(env, place, size, [2, 11, 12])) return yield* pen(env, place, breeds, 'pipes', i * 13 + j, put);
  }
  return [];
}
