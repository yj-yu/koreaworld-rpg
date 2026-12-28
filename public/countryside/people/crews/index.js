// All crews round the player. Each source looks at what another theme has planned or built and answers plans:
//   { key, x, z, r, state(clock, sun) -> whether they are there now, *place(put, env, clock) puts the people, works in small steps }
// The sources take turns: two are asked in one look, the others answer what they said last.
import { atBanks } from './banks.js';
import { inFields } from './fields.js';
import { onHills } from './hills.js';
import { inOrchards } from './orchards.js';
import { onQuays } from './quays.js';
import { inVillages } from './villages.js';
import { inYards } from './yards.js';

const JUMP = 150; // metres: the player was carried somewhere else, so what was said before is of no use

export function createCrews(env, spots) {
  const sources = [inVillages(env), inYards(env), inFields(env), inOrchards(env), onHills(env), onQuays(env, spots), atBanks(env)];
  const said = sources.map(() => []);
  let turn = 0;
  let last = null;
  return (x, z, r, clock) => {
    if (!last || Math.hypot(x - last[0], z - last[1]) > JUMP) said.fill([]);
    last = [x, z];
    for (let k = 0; k < 2; k++) {
      said[turn] = sources[turn](x, z, r, clock);
      turn = (turn + 1) % sources.length;
    }
    return said.flat().filter(p => Math.hypot(p.x - x, p.z - z) < r + p.r);
  };
}
