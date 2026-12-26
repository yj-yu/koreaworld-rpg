// Eocheongdo lighthouse, Gunsan: white concrete tower on a walled round terrace at the western cliff of the island. Porch with a low gable and
// a flower relief, a bracketed gallery, a second narrow gallery, the glazed lantern and a red dome with ball and vane.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { extendSite, groundGrid, lerp, range, shifted } from '../works/parts-site.mjs';
import { rubble } from '../works/parts-masonry.mjs';
import { frame } from '../modern-east/parts-openings.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { ringRail } from './parts-plate.mjs';
import { brackets, cap, lantern, porch, round } from './parts-lighthouse.mjs';
import { finish } from './parts-site.mjs';

const { PI, cos, sin, max } = Math, k = new Kit({ seed: 378, rough: .75, emissive: [.95, .82, .5] });
const WHITE = '#eceae3', DIM = '#dcd8ce', RED = '#b23a30', STONE = ['#a59c89', '#938a78', '#b5ac98', '#857d6d', '#9c9484'], TURF = ['#b39a5c', '#a48e52', '#bda567'];
// The round mapped outline north-east of the official point: its western lobe is the terrace. Local z looks east along the approach.
const ry = PI / 2, { lat, lon } = shifted(36.124992, 125.967956, 19.5, -24), G = groundGrid(lat, lon, ry, [-10, 10, -10, 26], 3);
const R = 6.3, END = 21.5, level = max(...range(48, i => { const a = i / 24 * PI, r = i % 2 ? R : 3; return G(r * sin(a), r * cos(a)); })) + .08, way = z => lerp(level, max(G(-1.5, END), G(1.5, END), level - 1) + .1, (z - R + .4) / (END - R + .4));
const t = k.at(0, 0, 0, level);

// ---- terrace: turf, rubble parapet on the retaining wall, open towards the approach --------------------------------------------------------
const n = 26, ring = (i, r) => { const a = i / n * 2 * PI; return [r * sin(a), r * cos(a)]; };
range(n, i => {
  const [a, b] = ring(i, R), [c, d] = ring(i + 1, R); t.poly([[0, 0, 0], [a, 0, b], [c, 0, d]], TURF[i % 3]);
  const gap = i === 0 || i === n - 1, mid = (i + .5) / n * 2 * PI, L = 2 * R * sin(PI / n), out = .24, f = t.at(R * cos(PI / n) * sin(mid), R * cos(PI / n) * cos(mid), mid), foot = Math.min(G(...ring(i, R + 1)), G(...ring(i + 1, R + 1))) - level - .5;
  rubble(f.at(0, out), -L / 2 - .03, L / 2 + .03, foot, gap ? -.05 : 1, { size: .62, stones: STONE, mortar: '#b9b2a2', proud: .04 }); f.box(-L / 2 - .03, L / 2 + .03, foot - 4, foot, -.2, out, '#8f8776', { skip: 'nb' });
  if (gap) return;
  const g = f.at(0, -out, PI); rubble(g, -L / 2, L / 2, 0, 1, { size: .75, stones: STONE, mortar: '#b9b2a2', proud: .03 }); f.poly([[-L / 2 - .04, 1.02, out], [L / 2 + .04, 1.02, out], [L / 2 - .02, 1.02, -out], [-L / 2 + .02, 1.02, -out]], k.v('#b3ab9a', .06));
});

// ---- approach between low walls that lead up to square ends at the terrace -------------------------------------------------------------------
const W = 1.55, z0 = R - .1, cuts = range(9, i => lerp(z0, END, i / 8));
for (const s of [-1, 1]) range(8, i => {
  const [a, b] = [cuts[i], cuts[i + 1]], x = s * (W + .3), l = (b - a) / 2, m = (a + b) / 2, h = .72, y = v => way(v) + h, low = Math.min(G(s * 2.4, a), G(s * 2.4, b)) - .5;
  for (const [q, side] of [[x + .3, PI / 2], [x - .3, -PI / 2]]) { const f = k.at(q, m, side), e = side > 0 ? -1 : 1, inner = q * s < W + .3; rubble(f, -l, l, u => (inner ? way(m + e * u) - .05 : low), u => y(m + e * u), { size: .7, stones: STONE, mortar: '#b9b2a2', proud: .03 }); if (!inner) f.box(-l, l, low - 3.5, low, -.2, 0, '#8f8776', { skip: 'nb' }); }
  k.poly([[x - .32, y(b), b], [x + .32, y(b), b], [x + .32, y(a), a], [x - .32, y(a), a]], k.v('#b3ab9a', .06));
});
range(8, i => { const [a, b] = [cuts[i], cuts[i + 1]]; range(3, j => { const x = -W + j * W * 2 / 3, w = W * 2 / 3; k.poly([[x, way(b), b], [x + w, way(b), b], [x + w, way(a), a], [x, way(a), a]], k.v(j === 1 ? '#a79360' : TURF[(i + j) % 3], .05)); }); });
for (const s of [-1, 1]) { const x = s * (W + .3); k.box(x - .42, x + .42, level - 1.2, level + 1.12, R - .35, R + .5, '#aaa28f', { amt: .04 }); k.box(x - .47, x + .47, level + 1.12, level + 1.22, R - .4, R + .55, '#b9b2a2', { skip: '' }); k.box(x - .36, x + .36, G(x, END) - 3, way(END) + .85, END - .1, END + .5, '#aaa28f'); }
for (const s of [-1, 1]) { k.box(s * W - .3 + (s < 0 ? -.3 : .3), s * W + .3 + (s < 0 ? -.3 : .3), G(s * 2, END) - 3, way(END) - .06, END - .4, END, '#8f8776', { skip: 'b' }); } k.box(-W - .3, W + .3, way(END) - 3, way(END) - .02, END - .3, END + .02, '#9a9180', { skip: 'b' });

// ---- tower -----------------------------------------------------------------------------------------------------------------------------------
const FL = .95, shaft = y => lerp(1.9, 1.62, (y - 1) / 7.6); // floor of the door above the terrace, radius over the height
round(t, [[2.22, -3], [2.22, .55], [2.12, .72], [2.02, 1], [shaft(1.05), 1.1]], [DIM, WHITE, WHITE, WHITE], { sides: 32 });
round(t, range(5, i => { const y = lerp(1.1, 8.45, i / 4); return [shaft(y), y]; }), WHITE, { sides: 32 });
round(t, [[1.62, 8.45], [1.72, 8.52], [1.72, 8.64], [1.64, 8.7], [1.64, 9.05]], [DIM, WHITE, DIM, WHITE], { sides: 32, smooth: false });
brackets(t, 24, 1.63, .42, 8.68, 9.08, WHITE);
round(t, [[1.6, 9.06], [2.14, 9.08], [2.2, 9.14], [2.2, 9.3], [1.2, 9.3]], [DIM, WHITE, WHITE, '#c9c6bc'], { sides: 32, smooth: false });
ringRail(t, 2.1, 9.3, { h: 1, n: 20, hex: '#e6e4dc', bars: 3, w: .055 });
// Watch room below the lantern, with a door to the gallery, and its narrow red deck.
round(t, [[1.3, 9.3], [1.3, 11.02]], WHITE, { sides: 28 }); round(t, [[1.3, 11.02], [1.5, 11.06], [1.5, 11.2], [1.18, 11.2]], [RED, RED, '#8e2d26'], { sides: 28, smooth: false });
ringRail(t, 1.46, 11.2, { h: .62, n: 12, hex: RED, bars: 1, w: .04 }); round(t, [[1.18, 11.2], [1.18, 11.46]], WHITE, { sides: 24 });
const hatch = t.at(0, 0, 2.3).at(0, 1.3); hatch.box(-.34, .34, 9.36, 10.8, -.1, .05, '#c7c6bd', { skip: 'n' }); hatch.box(.18, .24, 10, 10.14, .05, .09, '#6d6a62', { skip: 'n' }); for (const a of [.6, 4.2]) { const f = t.at(0, 0, a).at(0, 1.29); f.box(-.16, .16, 10.2, 10.42, -.05, .06, '#8b8a83', { skip: 'n' }); }
lantern(t, 1.14, 11.46, 13.2); cap(t, 1.2, 13.18, 1.05, { hex: RED });
// Windows of the stair: deep frames, three by four panes.
for (const [a, y, h] of [[0, 5.95, 1.35], [PI, 3.6, 1.35], [PI, 6.6, 1.2]]) {
  const f = t.at(0, 0, a).at(0, shaft(y + h) + .02), w = .92; f.box(-w / 2 - .14, w / 2 + .14, y - .14, y + h + .14, -.2, .06, WHITE, { skip: 'n' }); const g = f.at(0, .062);
  g.poly([[-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + h, 0], [-w / 2, y + h, 0]], a ? '#34424a' : '#7d7f74', a ? 1 : 2); frame(g, -w / 2, w / 2, y, y + h, .06, .05, DIM);
  for (const u of [-1, 1]) g.box(u * w / 6 - .02, u * w / 6 + .02, y, y + h, 0, .03, WHITE, { skip: 'nbt' }); for (const j of [1, 2, 3]) g.box(-w / 2, w / 2, y + h * j / 4 - .02, y + h * j / 4 + .02, 0, .032, WHITE, { skip: 'new' });
}
// Porch, four broad steps between curved cheeks with little posts.
const p = t.at(0, 2.12, 0, FL); porch(p, 3.1, 2.95, 1.2, {}); t.box(-1.75, 1.75, -1, FL, .5, 2.55, DIM, { skip: 'nb' });
range(4, i => t.box(-1.15, 1.15, -.5, FL - (i + 1) * FL / 5, 2.55 + i * .32, 2.87 + i * .32, '#9b9d9b', { skip: 'nb', amt: .04 })); t.poly([[-1.75, FL + .01, 2.55], [1.75, FL + .01, 2.55], [1.75, FL + .01, 1.8], [-1.75, FL + .01, 1.8]], '#a5a6a2');
for (const s of [-1, 1]) {
  const x = s * 1.32, prof = [[2.5, FL + .32], [2.75, FL + .25], [3.1, FL - .02], [3.5, .5], [3.9, .36], [4.05, .36]], xa = x - .14, xb = x + .14;
  range(5, i => { const [[a, h], [b, g]] = [prof[i], prof[i + 1]]; t.poly([[xa, g, b], [xb, g, b], [xb, h, a], [xa, h, a]], WHITE); t.poly([[xb, -.5, b], [xb, -.5, a], [xb, h, a], [xb, g, b]], DIM); t.poly([[xa, -.5, a], [xa, -.5, b], [xa, g, b], [xa, h, a]], DIM); });
  t.cyl(x, 4.1, -.5, .5, .2, .18, 10, WHITE, { cap: true }); t.cyl(x, 4.1, .5, .62, .22, .12, 10, WHITE, { cap: true });
}
// Tufts of dry grass along the walls and on the slope outside.
range(16, i => { const a = .5 + i / 16 * (2 * PI - 1), r = i % 2 ? R - .6 : R + 1, x = r * sin(a), z = r * cos(a); shrub(k, x, z, .35 + .3 * k.rng(), { y: (i % 2 ? level : G(x, z)) - .05, h: .22, hex: i % 3 ? '#a08b50' : '#77803f', seed: i + 2, sub: 0 }); });

const arc = range(n, i => i).filter(i => i > 0 && i < n - 1), poly = (i, r) => ring(i, r), oct = r => range(12, i => [r * sin(i / 6 * PI), r * cos(i / 6 * PI)]);
const entry = await finish(k, { id: 'gunsan-eocheongdo-light-station', name: '군산 어청도 등대', en: 'Eocheongdo Lighthouse, Gunsan', gu: '군산', lat, lon, ry, code: '79-378, Gunsan', town: false, near: 2600, night: 1.6, h: +(level + 14.7).toFixed(2),
  footprint: [...range(15, i => { const a = .55 + i / 14 * (2 * PI - 1.1); return [7.6 * sin(a), 7.6 * cos(a)]; }), [-8.2, 23], [8.2, 23]],
  coll: [{ pts: oct(2.1), h: level + 14 }, ...arc.map(i => ({ pts: [poly(i, R + .2), poly(i + 1, R + .2), poly(i + 1, R - .25), poly(i, R - .25)], h: level + 1 })), ...[-1, 1].flatMap(s => range(4, i => { const [a, b] = [cuts[i * 2], cuts[i * 2 + 2]]; return [s * (W + .3) - .3, s * (W + .3) + .3, a, b, max(way(a), way(b)) + .75]; }))],
  known: 'lit in the early twentieth century (record: 1908) on the route to China, white concrete tower 14.7 m high, porch with a triangular gable and a flower bud, approach and base together 211.2 m2. Gallery with brackets, red lantern and dome, stair cheeks, round walled terrace and walled path follow the photographs, one of which looks west into the sunset past the tower.',
  guess: 'the place comes from a round mapped outline (228 m2) 31 m north-east of the official point, whose size and shape fit the listed terrace. The radii of the tower and levels of the galleries are measured from the photographs against the height. The length of the path and the ground, taken from 30 m elevation data, are approximate.' });
const slope = (way(END) - way(z0)) / (END - z0);
extendSite(entry, { plat: [{ pts: oct(R), h: +level.toFixed(2) }, { pts: [[-W, z0 - .5], [W, z0 - .5], [W, END], [-W, END]], slope: [way(z0), 0, z0, 0, slope] }] });
