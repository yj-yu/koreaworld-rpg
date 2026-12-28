// Chimneys of power stations. flue [height, width of one pipe, pipes in the shell, unit of the first pipe, form]: form 0 the round concrete shell, 1 the square one of Samcheonpo.
//   pair [height, distance, first unit]: the two stacks of Samcheok with the office between them (86 m, KAIS journal 17-7, 2016). The paint and lamps are those of public/industry/stack.js.
//   ESTIMATED: heights without a source in data/power/sites.json, widths, colours.
import { C, drum, lights, sides } from '../industry/kit.js';
import { chimney, rings } from '../industry/stack.js';
const { sin, cos, PI, min } = Math;
/** Half the width at the mouth of a shell that holds n pipes */
export const mouth = (pipe, n) => (n < 2 ? pipe / 2 + 1 : pipe * (n < 3 ? 1.15 : 1.45) + 1);
/** Middles of the pipes in the shell */
export const pipes = (pipe, n) => (n < 2 ? [[0, 0]] : Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI, r = pipe * (n < 3 ? 0.58 : 0.82); return [sin(a) * r, cos(a) * r]; }));
export function flue(S, [h, pipe, n, , form], lod) {
  if (n < 2 && !form) return chimney(S, [h, pipe], lod);
  const top = mouth(pipe, n),
    foot = top * 1.4,
    k = lod > 1 ? 24 : lod ? 14 : 7;
  if (form) {
    S.box(0, -3, 0, foot * 1.8, h * 0.8 + 3, foot * 1.8, C.conc, { taper: 0.82 });
    for (let i = 0; i < 4; i++) S.box(0, h * (0.8 + i * 0.05), 0, foot * 1.476, h * 0.05, foot * 1.476, i % 2 ? C.white : C.red);
    if (lod > 1) for (const s of [-1, 1]) for (const [x, z] of [[s, 0], [0, s]]) S.box(x * foot * 0.72, h * 0.02, z * foot * 0.72, 1.6, h * 0.93, 1.6, C.old);
  } else {
    const R = y => foot + (top - foot) * min(1, y / h) ** 0.8,
      cut = h * 0.8;
    for (let i = 0; i < (lod ? 4 : 1); i++) {
      const m = lod ? 4 : 1;
      drum(S, 0, 0, i ? R((cut * i) / m) : foot, R((cut * (i + 1)) / m), i ? (cut * i) / m : -3, (cut * (i + 1)) / m, k, C.conc, 0);
    }
    for (let i = 0; i < 4; i++) drum(S, 0, 0, R(cut + i * h * 0.05), R(cut + (i + 1) * h * 0.05), cut + i * h * 0.05, cut + (i + 1) * h * 0.05, k, i % 2 ? C.white : C.red, i === 3);
  }
  for (const [x, z] of pipes(pipe, n)) drum(S, x, z, pipe / 2, pipe / 2, h - 0.2, h + 4, sides(lod, 5, 9, 16), C.dark);
  if (lod > 1 && !form) for (const y of rings(h)) drum(S, 0, 0, top + 1.6, top + 1.6, y - 1.2, y - 1, 24, C.steel);
  return S;
}
export function pair(S, [h, gap], lod) {
  for (const s of [-1, 1]) {
    const x = (s * gap) / 2,
      n = sides(lod, 7, 12, 22);
    drum(S, x, 0, 6.6, 5.2, -3, h, n, C.white, 1);
    drum(S, x, 0, 5.6, 5.5, h * 0.84, h * 0.9, n, C.red, 0);
    drum(S, x, 0, 3.4, 3.4, h - 0.2, h + 3, n, C.dark);
  }
  S.box(0, -2, 0, gap - 11, 22, 13, C.sky);
  S.box(0, h * 0.6, 0, gap - 10, 8, 11, C.sky, { bottom: true }); // the lookout hangs between them
  if (!lod) return S;
  S.mark(0, 0.8);
  for (const z of [-5.55, 5.55]) S.box(0, h * 0.6 + 2.5, z, gap - 12, 2.4, 0.1, C.lamp, { bottom: true });
  for (let k = 0; k < (lod > 1 ? 5 : 2); k++) for (const z of [-6.55, 6.55]) S.box(0, 2.5 + k * 3.8, z, gap - 13, 1.5, 0.1, C.lamp, { bottom: true });
  S.mark();
  return lights(S, [[0, 1, 8], [0, 1, -8]]);
}
