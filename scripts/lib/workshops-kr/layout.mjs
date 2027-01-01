// How a craft place is set out: which pieces each craft needs and how far from the middle they are looked for, in the order in which they take the ground.
// ESTIMATED: every single spot. It is the nearest free ground on the map round the hall, not a survey.
import { ROLES } from '../../../public/workshops-kr/places.js';
import { clear } from '../country/ground.mjs';
import { createGround } from '../retreats/ground.mjs';

/** craft: [[role, how many], ...] */
export const SETS = {
  kiln: [['kiln', 1], ['wood', 2], ['wheel', 1], ['ware', 2]],
  onggi: [['tunnel', 1], ['wood', 2], ['wheel', 1], ['jars', 3]],
  paper: [['vat', 1], ['steamer', 1], ['sheets', 2], ['bark', 2]],
  dye: [['dyevat', 1], ['lines', 2], ['indigo', 2]],
  ramie: [['loom', 2], ['bark', 2]],
  hemp: [['loom', 1], ['steamer', 1], ['bark', 2]],
  loom: [['loom', 2]],
  bamboo: [['weaver', 1], ['culms', 2]],
  brass: [['forge', 1]],
  jang: [['terrace', 2], ['meju', 2]],
  soju: [['still', 1], ['brew', 1]],
  sogokju: [['brew', 1]],
};
const NEAR = 6;
const FAR = 110;

const TURNS = [0, .5, -.5, 1, -1, 1.5, -1.5, 2].map(q => q * Math.PI / 2);
/** Turns a piece until there is room before its front: towards the road if possible, never against the wall of a house a few steps away */
function face(p) {
  const room = yaw => [1.5, 3.5, 6].filter(d => clear(p.x + (p.r + d) * Math.sin(yaw), p.z + (p.r + d) * Math.cos(yaw), 1.4)).length;
  const best = TURNS.map(t => ({ yaw: p.yaw + t, n: room(p.yaw + t) })).reduce((a, b) => (b.n > a.n ? b : a));
  return { ...p, yaw: best.yaw };
}

/** p: { x, z, crafts }. keep: circles that are taken already */
export function layout(p, keep) {
  const g = createGround(p.x, p.z, { keep, roles: ROLES });
  const out = [...g.spread('board', 1, p.x, p.z, NEAR, 60)];
  const missing = [];
  for (const craft of p.crafts) {
    let [cx, cz] = [p.x, p.z];
    for (const [role, count] of SETS[craft]) {
      const found = [...g.spread(role, count, cx, cz, out.length > 1 ? 2 : NEAR, FAR)];
      // the rest of a craft gathers round its first piece
      if (role === SETS[craft][0][0] && found.length) [cx, cz] = [found[0].x, found[0].z];
      if (found.length < count) missing.push(`${role} ${found.length}/${count}`);
      out.push(...found);
    }
  }
  return { pieces: out.map(face), missing };
}
