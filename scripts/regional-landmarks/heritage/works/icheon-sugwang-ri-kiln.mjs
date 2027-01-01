// Sugwang-ri climbing kiln, Icheon, 1949, rebuilt in 1962: twelve stepped chambers of clay-covered brick that widen up the slope, each
// with a door and a peephole on the right hand side as seen from the firebox.
//   node scripts/regional-landmarks/heritage/works/icheon-sugwang-ri-kiln.mjs
import { finishSite, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, extendSite, groundGrid, lerp, range, shifted } from './parts-site.mjs';
import { archway, brickStack, rubble } from './parts-masonry.mjs';
import { bank, lumps, mixHex, vault, vaultEnd, woodpile } from './parts-kiln.mjs';
import { shelter } from './parts-roofs.mjs';

// x climbs the slope, so the door side (+z) is on the right of someone who looks from the firebox to the chimney.
const id = 'icheon-sugwang-ri-kiln', ry = .45, { lat, lon } = shifted(37.31424, 127.39835, 12, 0, ry);
const { PI, max, min, abs, sin, cos, floor: whole } = Math, k = new Kit({ seed: 79657, rough: .94, emissive: [.85, .42, .16] });
const g = groundGrid(lat, lon, ry, [-26, 32, -18, 22], 4);
const N = 12, FIRE = 2.4, LEN = 27, X0 = -LEN / 2, C0 = X0 + FIRE, CL = (LEN - FIRE) / N, SLOPE = Math.tan(15 * PI / 180), Y0 = g(X0, 0) + .15;
const chamberX = i => C0 + (i + .5) * CL, level = i => Y0 + .35 + i * CL * SLOPE, line = x => Y0 + max(0, x - X0 - 1) * SLOPE;

// ---- earth: the slope of the site, steeper than the smoothed ground, with a working terrace of five steps on the door side ----------------
const STEP = i => level(i * 2 + (i ? .4 : 0)) - .12, TX = i => C0 - .5 + i * 2 * CL, terrace = x => STEP(max(0, min(5, whole((x - C0 + .5) / (2 * CL)))));
const ZT = 5.5, TOPX = X0 + LEN + 1.6;
bank(k, [-24, 29, -13.5, 17], (x, z) => {
  const dx = max(0, X0 - .6 - x, (x - TOPX) * 1.05), side = z > 1 ? max(0, z - ZT) : max(0, -2.6 - z), X = min(max(x, X0 - .6), TOPX);
  return line(X) - .16 - (z > 1.2 ? .75 : 0) - (dx + side) * .72 + .12 * lumps(x * .4, z * .5);
}, g, { nu: 38, nv: 26, tones: ['#62713f', '#7c8450', '#8a7b58'] });
range(6, i => {
  const a = TX(i), c = i === 5 ? TOPX - .3 : TX(i + 1), y = STEP(i), low = i ? STEP(i - 1) : g(a, 3) - .2;
  k.box(a, c, y - 2.6, y, 1.2, ZT, '#9b8f7c', { skip: 'bw', amt: .04 });
  rubble(k.at(a, (1.2 + ZT) / 2, -PI / 2), -(ZT - 1.2) / 2, (ZT - 1.2) / 2, low - .3, y, { size: .46, stones: ['#a79f90', '#8f887b', '#b5ac9b', '#7f796e'], mortar: '#776d5e' });
  rubble(k.at((a + c) / 2, ZT + .01), (a - c) / 2, (c - a) / 2, y - 1.5, y, { size: .5, stones: ['#a79f90', '#8f887b', '#b5ac9b', '#7f796e'], mortar: '#776d5e' });
  if (i) range(4, s => k.box(a - .3 * (4 - s), a + .02, low - .1, low + (y - low) * (s + 1) / 5, ZT - 1.3, ZT - .3, '#8f8778', { skip: 'be' })); // steps between the terraces
});

// ---- firebox and twelve chambers ------------------------------------------------------------------------------------------------------
const at = x => max(0, min(N - .001, (x - C0) / CL)), phase = x => at(x) % 1, grow = x => at(x) / (N - 1);
const bulge = x => sin(PI * min(1, max(0, phase(x)))) ** .55;
const half = x => (lerp(.83, 1.5, min(1, grow(x))) + .32) * (.86 + .14 * bulge(x)), crown = x => lerp(1.55, 2.2, min(1, grow(x))) * (.74 + .26 * bulge(x));
const clay = (x, t) => mixHex(mixHex('#a57846', '#c79a62', .25 + .75 * t), '#7d5a3a', max(0, .5 * lumps(x * .8, t * 4)) + (1 - bulge(x)) * .35);
range(N, i => { // each chamber stands on its own level and laps over the one below
  const a = C0 + i * CL - (i ? .12 : 0), c = C0 + (i + 1) * CL, e = x => max(a + .001, min(c - .001, x)), o = { half: x => half(e(x)), crown: x => crown(e(x)), floor: () => level(i) - .1 };
  vault(k, a, c, { ...o, tone: clay, nu: 8, nv: 12, round: .72, rough: .05, sink: 1.1 });
  if (i) vaultEnd(k, a, -1, { half: half(a), crown: crown(a), floor: level(i) - .1, round: .72 }, '#9a7046');
  if (i === N - 1) vaultEnd(k, c, 1, { half: half(c - .01), crown: crown(c - .01), floor: level(i) - .1, round: .72, sink: 1.1 }, '#a0764a');
});
const fx = x => (x - X0) / FIRE; // low round firebox (bongtong) at the foot
vault(k, X0, C0 + .1, { half: x => .55 + .55 * Math.sqrt(min(1, fx(x) * 1.6)), crown: x => .55 + .7 * Math.sqrt(min(1, fx(x) * 1.3)), floor: () => Y0 - .05, tone: (x, t) => mixHex('#a98052', '#cba873', t), nu: 12, nv: 12, round: .8, rough: .04, sink: .7 });
vaultEnd(k, X0, -1, { half: .55, crown: .55, floor: Y0 - .05, round: .8 }, '#b08a5a');
archway(k.at(X0, 0, -PI / 2), .42, .42, { y: Y0 + .02, t: .1, depth: .1, rim: '#b78e5c', hole: '#120d0a', n: 8 });

// ---- openings on the right: a door to every chamber, a peephole below the joint before it --------------------------------------------------------
range(N, i => {
  const x = chamberX(i) + .1, z = half(x) * .955, y = level(i) - .02, s = lerp(.88, 1.12, i / (N - 1));
  archway(k.at(x, z), .66 * s, 1.12 * s, { y, t: .1, depth: .13, rim: '#8d6238', hole: '#14100d', n: 8, spring: .72 * s, back: .02 });
  k.at(x, z).poly([[-.5, y + 1.1 * s, .035], [.5, y + 1.1 * s, .035], [.3, y + 1.45 * s, -.06], [-.3, y + 1.45 * s, -.06]], '#8a6843'); // soot above the door
  archway(k.at(x - CL * .5 + .1, half(x - CL * .5 + .12) * .97), .17, .26, { y: y + .38, t: .07, depth: .12, rim: '#80572f', n: 5 });
  if (i % 2 === 0) brickStack(k, x + .85, z + .42, terrace(x + .85), { nx: 2, nz: 2, ny: 4 + (k.rng() * 3 | 0), tones: ['#c0a079', '#a8875f', '#33302c', '#4a4038', '#b8946a'], loose: .06 });
  else brickStack(k, x + .8, z + .6, terrace(x + .8), { nx: 3, nz: 2, ny: 3, tones: ['#b99a74', '#8f7450', '#33302c', '#a98a62'], loose: .22 });
});
{ // chimney wall behind the last chamber: brick flues side by side
  const x = X0 + LEN, y = level(N - 1); k.box(x - .05, x + .75, y - 3, y + 1.7, -1.7, 1.7, '#a67c50');
  range(4, i => { const z = -1.2 + i * .8; k.box(x + .05, x + .65, y + 1.7, y + 2.5, z - .3, z + .3, '#94683f'); k.box(x + .17, x + .53, y + 2.5, y + 2.51, z - .18, z + .18, '#15110e'); });
}
range(5, i => woodpile(k.at(TX(i) + 2.5, 0), 0, STEP(i), 5.0 - .55, 3.0, 1.55 + .3 * k.rng(), .7, { log: .28 })); // firewood along the outer edge, ends to the kiln side below
range(5, i => woodpile(k.at(TX(i) + 2.5, 3.7, PI), 0, STEP(i), .02, 3.0, 1.5, .1, { log: .3 }));

// ---- light steel shed over all of it ---------------------------------------------------------------------------------------------------
const xs = range(8, i => lerp(X0 + .4, TOPX - .4, i / 7)), soil = (x, z) => (z > 0 ? terrace(x) : line(x) - .2);
shelter(k, xs, { g: soil, ridge: x => line(x) + 4.35, eave: x => line(x) + 2.75, zf: 6.1, zb: 3.3, pf: 5.2, pb: 2.45, zr: .9, r: .05, lean: 0, over: .7, step: .06, frame: '#5d4a40', brace: true, footing: '#a49c8e',
  roof: { hex: '#8d9290', worn: '#7c6a58', under: '#8b8d88', wave: .3, rows: 2, wear: .3 } });

const entry = await finishSite(k.b, {
  id, name: '이천 수광리 오름가마', en: 'Sugwang-ri Climbing Kiln, Icheon', gu: '경기 이천시', enGu: 'Icheon, Gyeonggi', lat, lon, ry, town: false, near: 1100,
  footprint: rect(-19, 24, -8, 11.5),
  coll: [[X0, C0, -1, 1, Y0 + 1.3], ...range(6, i => [TX(i) + (i ? 0 : .5), TX(i + 1), -1.7, 1.7, level(i * 2 + 1) + 1.8]), ...range(5, i => [TX(i) + 1, TX(i) + 4, 3.6, 4.5, STEP(i) + 1.5])],
  notes: `Documented (${KHS}79|0006570000000|31): stepped chamber kiln of 12 chambers, first built in 1949 and rebuilt in 1962, 27 m long, inner width 1.65 m in the first chamber and 3 m in the twelfth, brick walls and vaults covered with clay, one door and one peephole to each chamber on the right as seen from the firebox. `
    + 'The documented gradient of 22 to 25 degrees is drawn as 15 degrees on a bank of earth, because the elevation data rises by 3 m only along the kiln. No mapped outline: placed uphill from the official point. Estimated from the official photographs: chamber heights, terraces of cobbles, firewood, steel shed. The chimney wall is assumed.',
});
// Floors on the made ground: the terraces, the strip behind the kiln, and the banks round them.
const strip = (x0, x1, z0, z1, y, sx, sz, zr = z0) => ({ pts: rect(x0, x1, z0, z1), slope: [y, x0, zr, sx, sz] }), BASE = X0 - .6;
extendSite(entry, { plat: [...range(6, i => ({ pts: rect(TX(i), i === 5 ? TOPX - .3 : TX(i + 1), 1.2, ZT), h: STEP(i) })),
  strip(X0 + 1, TOPX, -2.6, 1.2, line(X0 + 1) - .16, SLOPE, 0), strip(X0 + 1, TOPX, -13, -2.6, line(X0 + 1) - .16, SLOPE, .72, -2.6),
  strip(X0 + 1, TOPX, ZT, 16, line(X0 + 1) - .9, SLOPE, -.72), strip(TOPX, 28, -2.6, ZT, line(TOPX) - .3, -.756, 0), strip(-20, BASE, -2.6, ZT, line(BASE) - .16 - (BASE + 20) * .72, .72, 0)] });
