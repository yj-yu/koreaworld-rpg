// A made up valley for the tests of the dams: a lake behind a straight or bent crest line, the ridge of the survey under it, hills at both ends.
import * as skyline from '../../public/grounds/dams/skyline.js';
import * as theme from '../../public/grounds/dams/theme.js';
import { FAR } from '../../public/grounds/dams/plan.js';
import { decodeDam, encodeDam } from '../../public/grounds/dams/format.js';
import { packPoints } from '../../public/grounds/format.js';

const LEVEL = 50;
const [X, Z] = [200000, 100000];

/** Fields of a dam 20 m high and 240 m long. more: replaces some */
export const fieldsOf = (kind, more = {}) => ({
  kind, level: LEVEL, freeboard: 2, floor: 32, crest: 6, inward: 2.5, outward: kind === 'wall' ? .78 : 2, road: 0, look: 7, spill: 0, wide: 0, mouth: 0, run: 0,
  bays: 0, bay: 0, gate: 0, intake: 0, town: 0, name: '', valley: Array(21).fill(80), lake: Array(21).fill(40), ...more,
});

/** bend: metres the middle lies in the lake */
export function damOf(kind, more = {}, bend = 0) {
  const fields = fieldsOf(kind, more);
  const n = fields.valley.length - 1;
  const P = Array.from({ length: n + 1 }, (_, i) => [X + (i - n / 2) * 12, Z - bend * (1 - (2 * i / n - 1) ** 2)]);
  return decodeDam([X * 10, Z * 10, ...encodeDam(fields, packPoints(P, X, Z))], X, Z);
}

/** The ground for such a dam: rough: metres of bumps. river: water at one level on both sides */
export function valleyOf({ rough = 0, river = false, level = LEVEL, deep = 18 } = {}) {
  const bumps = (x, z) => rough * (Math.sin(x / 13) + Math.cos(z / 17)) / 2;
  const lake = (x, z) => z < Z - 9 && Math.abs(x - X) < 118;
  return {
    H(x, z) {
      const [u, v] = [Math.abs(x - X), z - Z];
      const hill = Math.max(0, u - 100) * .35;
      if (river) return u < 90 ? level - 1.1 - Math.max(0, Math.min(60, v)) * .004 : level + 1 + hill + bumps(x, z);
      if (lake(x, z)) return level - 1.15;
      const ridge = level + .3 - Math.max(0, v) * .45;
      return Math.max(ridge, level - deep) + hill + bumps(x, z);
    },
    cover: (x, z) => ((river ? Math.abs(x - X) < 90 : lake(x, z)) ? 3 : 11),
  };
}

/** The site module that draws a part, with a place for its walls: blocks gets the outlines that stop walkers */
export function moduleOf(part, blocks = []) {
  const m = FAR.has(part.kind) ? skyline : theme;
  return { ...m, build: (p, env, out) => m.build(p, env, Object.assign(out, { coll: blocks })) };
}
