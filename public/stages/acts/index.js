// All acts by the names that programme.js uses, and one showing as a row of them. Pure.
//   act: { seconds, text (told when it begins), parts: [[from second, rhythm]], needs: who is on, own: the band has its places in the act, pose(C, t, k, rhythm, seconds in it); score: the parts on whole rounds }
import { beona, eoreum, mudong, salpan } from './feats.js';
import { sangmo, yeoldubal } from './hats.js';
import { beombu, obuk, yangbanchum } from './baekjung.js';
import { deotboegi, halmi, lion, mokjung, nojang, sangjwa, yangban } from './masks.js';
import { janggu, pangut, together } from './march.js';
import { JANGDAN, phase } from '../jangdan.js';

export const ACTS = { pangut, janggu, sangmo, yeoldubal, beona, salpan, eoreum, mudong, deotboegi, sangjwa, mokjung, nojang, yangban, halmi, lion, yangbanchum, beombu, obuk, together };
// A rhythm gives way to the next at the end of a whole round, and the main beats are counted on, so that no step breaks off
for (const act of Object.values(ACTS)) {
  let from = 0, beats = 0;
  act.score = act.parts.map(([, rhythm], j) => {
    const mine = { from, beats, rhythm }, j2 = act.parts[j + 1], { n, small, beats: main } = JANGDAN[rhythm];
    if (j2) { const rounds = Math.max(1, Math.round((j2[0] - from) / (n * small))); from += rounds * n * small; beats += rounds * main.length; }
    return mine;
  });
}
export const lengthOf = names => names.reduce((a, n) => a + ACTS[n].seconds, 0);
/** everybody a showing needs, each once */
export const castOf = names => [...new Set(names.flatMap(n => ACTS[n].needs))];

const beat = {};
/** what is played at second t: { i, name, act, t in the act, rhythm, s in the rhythm, k main beats }. Writes into out */
export function sceneAt(names, t, out = {}) {
  let i = 0;
  while (i < names.length - 1 && t >= ACTS[names[i]].seconds) t -= ACTS[names[i++]].seconds;
  const act = ACTS[names[i]];
  let j = act.score.length - 1;
  while (j > 0 && t < act.score[j].from) j--;
  const { from, beats, rhythm } = act.score[j];
  out.i = i; out.name = names[i]; out.act = act; out.t = t; out.part = j; out.rhythm = rhythm; out.s = t - from;
  out.k = beats + phase(rhythm, out.s, beat).beat;
  return out;
}
