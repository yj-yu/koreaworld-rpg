// Seongnam Pangyo Happy House, Pangyo-ro 319beon-gil 14 (2021): public flats for young workers on the slope below the wood, 8 storeys above ground.
// White walls with small boxes in teal, yellow and orange beside the windows, terracotta frames and a blue panel at the ends, after a published photograph.
// The map has only rough traces here: the two blocks and the low part between them were placed by eye from an aerial picture, 2 to 4 m off, so plan, heights and floors are estimates.
import { groundSpan, rect, fin } from '../../site.mjs';
import { office, punched } from '../../../lib/district/offices.mjs';
import { shopfront, prism } from '../../../lib/district/facades.mjs';

const west = rect(11508, 11527, 17967, 17997), east = rect(11558.5, 11573, 17958, 18011), low = rect(11508, 11573, 18011, 18022.5), WHITE = 0xdcdcd8, CLAY = 0xa8705a, TINT = [0x2f8d82, 0xd9a53c, 0xc9743f, 0x2f6f96];
export const lot = [[11503, 17954], [11577, 17954], [11577, 18026.5], [11503, 18026.5]];

function flats(a, e, { y0, floors, h, i }) {
  const n = Math.max(1, Math.round(e.len / 3.5)), w = e.len / n, lo = a.up(y0), hi = lo + floors * h, end = i % 2 === 0;
  punched(a, e, { y0, floors, h, bay: w, win: .55, tall: .7, wall: WHITE, glass: 0x55656b, lit: .3, joint: 0xb9b9b4 });
  if (end) { // short ends: a frame of terracotta with a blue panel in it
    for (const s of [0, e.len - 1.3]) fin(a.b, e, s, s + 1.3, lo - 3, hi + 1, 0, .25, CLAY); fin(a.b, e, 0, e.len, hi - 1.2, hi + 1, 0, .25, CLAY); e.quad(a.b, 1.6, e.len * .42, lo + 2 * h, hi - 1.5, .06, 0x2f6f96);
  } else for (let c = 0; c < n; c++) for (let f = 0; f < floors; f++) if (a.rnd() < .42) { const s = c * w + w * .79; fin(a.b, e, s, Math.min(e.len, s + .8), lo + f * h + .4, lo + f * h + 2.3, 0, .75, TINT[Math.floor(a.rnd() * 4)]); }
}
export function build(a) {
  const spec = { floors: 7, h: 2.95, lobby: 4.4, back: .4, skin: flats, hex: WHITE, far: 0xc3c2bc, core: [.35, .3], front: { lit: .5, frame: 0x2f7d74 } };
  const base = 60, top = office(a, west, { ...spec, base }); office(a, east, { ...spec, base: 58.6 });
  a.slab(rect(11510, 11514, 17970, 17994), top + .1, 0x66794a);
  const lo = groundSpan(low)[0] - 2, y = 62.6; prism(a, low, lo, y, WHITE, { roof: 0x8f8f88 }); a.mass(low, lo, y, 0xc3c2bc); a.walls(low, (e, i) => { if (i === 2) shopfront(a, e, { low: lo, top: y - .8, o: .06, bay: 3.4, lit: .6, frame: 0x2f7d74 }); });
  a.slab(rect(11548, 11571, 18014, 18021), y + .1, 0x66794a); // terrace, the trellis stands on its west part
  for (let x = 11510; x < 11538; x += 2) prism(a, rect(x, x + .25, 18013, 18021), y + 2.6, y + 2.85, 0xc9ccca, { detail: x % 4 > 1 });
  for (const x of [11510, 11523, 11536]) for (const z of [18013, 18020.6]) prism(a, rect(x, x + .25, z, z + .25), y, y + 2.7, 0xc9ccca);
  return { h: top + 1.2 - groundSpan(west)[1] };
}
