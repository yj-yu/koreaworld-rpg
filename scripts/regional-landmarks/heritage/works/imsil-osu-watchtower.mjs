// Osu fire watchtower, Imsil, about 1940: a slender round shaft of red brick, 12 m high, with a six sided lookout.
//   node scripts/regional-landmarks/heritage/works/imsil-osu-watchtower.mjs
import { ellipse, finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, lerp, range, shifted } from './parts-site.mjs';
import { brickRing } from './parts-masonry.mjs';
import { strut } from './parts-steel.mjs';

const id = 'imsil-osu-watchtower', { lat, lon } = shifted(35.53791, 127.32874, -.2, -.5), ry = -.3767; // the front faces the crossing road
const { PI, sin, cos, abs } = Math, k = new Kit({ seed: 79188, rough: .9 });
const TONES = ['#a65d42', '#97513a', '#b26a4c', '#8b4a37', '#a96548', '#9c5a45'], DARK = '#15110e';
const NECK = 10.1, TOP = 12, R = y => lerp(1.2, .93, y / NECK), HEX = 1.12;

// ---- shaft: header courses, small openings that climb round it ----------------------------------------------------------
const slits = [[.62, 3.4], [.62, 6.1], [-.95, 8.1], [2.6, 4.7], [-2.4, 6.9]].map(([a, y]) => ({ a, y, w: .24, h: .5 }));
const near = (t, a) => abs((t - a + 3 * PI) % (2 * PI) - PI);
brickRing(k, R, -.1, NECK, { course: .15, sides: 24, tones: TONES, joint: '#7b5a4a', skip: (t, y) => slits.some(s => near(t, s.a) * R(y) < s.w && abs(y - s.y) < s.h / 2) || (near(t, 2.1) < .4 && y < 1.75) });
k.cyl(0, 0, -3.5, .04, 1.34, 1.34, 26, '#8f897e'); k.cyl(0, 0, .04, .05, 1.34, 1.2, 26, '#9b958a');
for (const { a, y, w, h } of slits) {
  const q = k.at(0, 0, a), z = R(y);
  q.poly([[-w - .06, y - h / 2 - .1, z - .24], [w + .06, y - h / 2 - .1, z - .24], [w + .06, y + h / 2 + .1, z - .24], [-w - .06, y + h / 2 + .1, z - .24]], DARK);
  q.box(-w - .1, w + .1, y - h / 2 - .1, y - h / 2, z - .22, z + .03, '#8f7a6b', { skip: 'n' }); q.box(-w - .1, w + .1, y + h / 2, y + h / 2 + .1, z - .22, z + .01, '#7f4a38', { skip: 'nt' });
  for (const s of [-1, 1]) q.box(s * (w + .06) - .06, s * (w + .06) + .06, y - h / 2, y + h / 2, z - .22, z, '#8b4a37', { skip: 'ntb' });
}
// low steel door on the side away from the road
{ const q = k.at(0, 0, 2.1), z = R(.9); q.box(-.42, .42, .05, 1.72, z - .3, z - .1, '#5d6a66'); q.box(-.5, .5, 1.72, 1.86, z - .3, z + .03, '#a39a8c', { skip: '' }); for (const y of [.35, .95, 1.5]) q.box(-.4, .4, y, y + .05, z - .1, z - .07, '#46504d'); }

// ---- six sided lookout: corbelled out over the shaft, one opening in each face -----------------------------------------------
for (let i = 0; i < 3; i++) brickRing(k, .93 + .07 * (i + 1), NECK + i * .13 - .02, NECK + (i + 1) * .13, { course: .14, sides: 12, tones: TONES.slice(1, 4) });
k.poly(range(12, i => { const a = -i / 12 * 2 * PI; return [1.14 * sin(a), NECK - .02, 1.14 * cos(a)]; }), '#54342a');
const y0 = NECK + .37, side = HEX * 1.1547, course = .13, rows = Math.round((TOP - .16 - y0) / course);
for (let f = 0; f < 6; f++) {
  const q = k.at(0, 0, f * PI / 3), w = .27, sill = y0 + .42, head = sill + .72;
  for (let c = 0; c < rows; c++) {
    const a = y0 + c * course, e = a + course * .87, off = c % 2 ? .5 : 0, n = 5, mid = a + course / 2, open = mid > sill && mid < head;
    for (let i = -1; i < n; i++) {
      const l = Math.max(-side / 2, -side / 2 + (i + off) * side / n), r = Math.min(side / 2, -side / 2 + (i + 1 + off) * side / n - .012); if (r - l < .03) continue;
      for (const [u, v] of open ? [[l, Math.min(r, -w)], [Math.max(l, w), r]] : [[l, r]]) if (v - u > .02) q.poly([[u, a, HEX], [v, a, HEX], [v, e, HEX], [u, e, HEX]], q.v(TONES[k.rng() * 6 | 0], .1));
    }
    for (const [u, v] of open ? [[-side / 2, -w], [w, side / 2]] : [[-side / 2, side / 2]]) q.poly([[u, e, HEX - .012], [v, e, HEX - .012], [v, a + course, HEX - .012], [u, a + course, HEX - .012]], '#7b5a4a');
  }
  for (const s of [-1, 1]) { const e = [[s * w, sill, HEX], [s * w, sill, HEX - .24], [s * w, head, HEX - .24], [s * w, head, HEX]]; q.poly(s < 0 ? e : e.reverse(), '#7c4434'); }
  q.box(-w - .06, w + .06, sill - .07, sill, HEX - .24, HEX + .04, '#9a8574', { skip: 'n' }); q.box(-w - .1, w + .1, head, head + .12, HEX - .24, HEX + .02, '#b0a596', { skip: 'nt' });
  q.poly([[-side / 2 + .12, sill - .1, HEX - .25], [side / 2 - .12, sill - .1, HEX - .25], [side / 2 - .12, head + .2, HEX - .25], [-side / 2 + .12, head + .2, HEX - .25]], f % 2 ? DARK : '#1d1814');
}
const slab = (y, h, r, hex) => k.at(0, 0, PI / 6).cyl(0, 0, y, y + h, r, r, 6, hex, { cap: true });
const turned = k.at(0, 0, 0); turned.cyl(0, 0, TOP - .2, TOP - .05, 1.42, 1.42, 6, '#a89c8c', { cap: true });
turned.poly(range(6, i => { const a = -(i + .5) / 6 * 2 * PI; return [1.42 * sin(a), TOP - .2, 1.42 * cos(a)]; }), '#6d6459'); slab(TOP - .05, .08, .7, '#8c8173');

// ---- siren, mast and cables on the lookout, paving at the foot ------------------------------------------------------------------
strut(k, [.3, TOP, 0], [.3, TOP + 2.1, 0], .05, '#8d9294'); strut(k, [-.35, TOP, -.2], [-.35, TOP + .7, -.2], .07, '#8d9294');
for (const a of [0, PI]) { const q = k.at(-.35, -.2, a, TOP + .62); for (let i = 0; i < 8; i++) { const P = (t, r, z) => [r * cos(t / 8 * 2 * PI), r * sin(t / 8 * 2 * PI), z]; q.poly([P(i, .06, .05), P(i + 1, .06, .05), P(i + 1, .2, .42), P(i, .2, .42)], '#c9ccca'); q.poly([P(i, .2, .42), P(i + 1, .2, .42), P(i + 1, .06, .05), P(i, .06, .05)], '#7f8482'); } }
k.box(-1.23, -1.17, 2.2, 2.75, -.2, .2, '#d8d5cb'); strut(k, [-1.2, .1, .1], [-1.12, 2.2, .1], .05, '#6f7476');
for (let r = 0; r < 3; r++) for (let i = 0, n = 14 + r * 6; i < n; i++) { const P = (j, q) => { const a = j / n * 2 * PI; return [q * sin(a), .03 + .001 * r, q * cos(a)]; }, a = 1.34 + r * .32; k.poly([P(i, a), P(i, a + .3), P(i + .94, a + .3), P(i + .94, a)].reverse(), k.v('#a39c92', .12)); }

await finishSite(k.b, {
  id, name: '임실 오수망루', en: 'Osu Fire Watchtower, Imsil', gu: '임실', enGu: 'Imsil', lat, lon, ry, near: 1300,
  footprint: ellipse(0, 0, 2.3, 2.3, 12), coll: [{ pts: ellipse(0, 0, 1.25, 1.25, 10), h: 12 }],
  notes: `Documented (${KHS}79|0001880000000|35): about 1940, brick laid in a cylinder with a hexagonal lookout on top and an opening in each of its six faces, 12 m high, 2.4 m across at the foot. `
    + 'Estimated from the official photographs: taper, courses, places of the small shaft openings, corbel, siren and mast. The door on the back is an assumption. Moved 0.5 m from the official point, away from the road in the map.',
});
