// All crews round the player. Each source looks at what another theme has planned or built and answers plans:
//   { key, x, z, r, state(clock, sun) -> whether they are there now, *place(put, env, clock) puts the people, works in small steps, left() when they have gone }
// The sources take turns: two are asked in one look, the others answer what they said last.
import { atBanks } from './banks.js';
import { inFields } from './fields.js';
import { inGardens } from '../../../gardens/live/crew.js';
import { onHills } from './hills.js';
import { inOrchards } from './orchards.js';
import { onQuays } from './quays.js';
import { inVillages } from './villages.js';
import { inYards } from './yards.js';
import { onCourses } from './players/courses.js';
import { onPitches } from './players/pitches.js';
import { onGrounds } from './visitors/index.js';

const JUMP = 150; // metres: the player was carried somewhere else, so what was said before is of no use

export function createCrews(env, spots) {
  const sources = [
    inVillages(env), inYards(env), inFields(env), inOrchards(env), onHills(env), onQuays(env, spots), atBanks(env), inGardens(env), onPitches(env), onCourses(env), onGrounds(env, spots),
  ];
  const said = sources.map(() => []);
  let turn = 0;
  let last = null;
  return (x, z, r, clock) => {
    if (!last || clock.key !== last[2] || Math.hypot(x - last[0], z - last[1]) > JUMP) said.fill([]);
    last = [x, z, clock.key];
    for (let k = 0; k < 2; k++) {
      said[turn] = sources[turn](x, z, r, clock);
      turn = (turn + 1) % sources.length;
    }
    return said.flat().filter(p => Math.hypot(p.x - x, p.z - z) < r + p.r);
  };
}
