// The notice at a protected tree, with the values of the register: class, species, age, height and girth, place. A value the register does
// not hold is left out. The forms are plain ones of our own: a granite stone with a dark panel, a wooden board, a steel plate on one post.
import { tint } from '../../nature/kit.js';
import { lines } from '../board.js';
import { plainSpecies } from './species.js';
const { max, min } = Math;

const STONE = [.62, .605, .57], WOOD = [.42, .3, .2], STEEL = [.5, .52, .52];
const FORMS = [
  { panel: [.13, .13, .13], ink: [.93, .92, .86], head: [.95, .86, .6], wide: 1.05, foot: .5 },
  { panel: [.33, .23, .15], ink: [.94, .91, .8], head: [.97, .9, .7], wide: 1.15, foot: .72 },
  { panel: [.1, .29, .2], ink: [.93, .94, .9], head: [.97, .95, .8], wide: .95, foot: .8 },
];
const metres = v => String(Math.round(v * 10) / 10);

/** Lines of the notice, the title first. s: a site of index.js, F: species.js. */
export function wording(s, F) {
  const size = [s.height && `높이 ${metres(s.height)}m`, s.girth && `둘레 ${metres(s.girth / 100)}m`].filter(Boolean).join(' ');
  const facts = [`수종 ${plainSpecies(s.species, s.label, F)}`, s.age && `수령 약 ${s.age}년`, size, s.count > 1 && `수량 ${s.count}주`].filter(Boolean);
  return [s.rank || '보호수', ...(s.rank ? [...lines(s.label, 13), ...facts] : [...facts, ...lines(s.label, 13)])];
}

/** at: frame of place.js for the notice, whose face looks to +z. */
export function plate(S, out, at, text, seed) {
  const kind = seed % 3, { panel, ink, head, wide, foot } = FORMS[kind], g = at.ground(0, 0), y = at.y + g, tall = .2 + .098 * text.length;
  S.at(at.x, y, at.z, at.yaw);
  if (kind === 0) {
    S.box(0, -.3, -.07, wide + .3, .3 + foot * .7, .5, tint(STONE, .9)); S.box(0, foot * .7, -.07, wide + .14, tall + foot * .3 + .08, .16, STONE, { taper: .97 });
    S.box(0, foot, .015, wide, tall, .02, panel, { bottom: true });
  } else if (kind === 1) {
    for (const e of [-1, 1]) S.box(e * (wide / 2 + .05), -.35, 0, .1, foot + tall + .5, .1, WOOD);
    S.box(0, foot, 0, wide, tall, .05, panel, { bottom: true }); S.box(0, foot + tall + .13, 0, wide + .36, .06, .3, tint(WOOD, .8), { bottom: true, taper: .92 });
  } else {
    S.bar([0, -.3, -.05], [0, foot + tall * .8, -.05], .035, .035, 6, STEEL); S.box(0, foot, 0, wide, tall, .035, panel, { bottom: true, top: STEEL });
  }
  const depth = [.028, .029, .021][kind], [x, z] = at.at(0, depth), [nx, nz] = at.normal(0, 1);
  text.forEach((line, i) => {
    const size = i ? .066 : .092, top = y + foot + tall - (i ? .165 + i * .096 : .135);
    out.text(line, x, z, nx, nz, min(wide * .46, line.length * size * .3), top, size, i ? ink : head, 'near');
  });
  out.solid(at.x, at.z, max(.35, wide * .4), y + foot + tall);
}
