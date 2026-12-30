// Mallyeongdang on Sorokdo (1937), the charnel hall that keeps the ashes of those who died on the island: a round concrete body after
// the manner of a treasure pagoda, a broad copper roof like a hat, a ringed finial, a white niche for mourners above a flight of steps.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-mallyeongdang.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { lathe } from '../../../lib/modern-kit.mjs';
import { flight } from '../churches-east/parts-yard.mjs';
import { palm } from '../modern-west/parts-yard.mjs';
import { publish, range } from '../stations/parts-site.mjs';
import { ballTree, hedge } from './parts-grounds.mjs';
import { niche, porthole, ringFinial } from './parts-memorial.mjs';

const k = new Kit({ seed: 1937, rough: .9 }), { PI, cos, sin } = Math, N = 40;
const GREY = '#a59c8c', WARM = '#ab9a86', LEDGE = '#b1a998', COPPER = '#8fae9d', WHITE = '#ecebe5', SOFFIT = '#b9b1a1';
const R = 3.6, FL = .45, H1 = 5.85, NECK = 8.35, EAVE = 8.6, RO = 4.9, PEAK = 11.35;
const turn = (P, hex, o = {}) => lathe(k.b, 0, 0, P, hex, { sides: N, ...o });
// Weathering: the drum is darker towards its foot and in runs under the ledge.
const stained = tones => (band, i) => k.v(tones[band] ?? tones[0], .03 + .03 * ((i * 7) % 3));

// ---- ring of white stone, drum, moulded ledge, neck ------------------------------------------------------------------------------------------------------
turn([[R + .95, -4], [R + .95, .12], [R + .85, .2]], ['#a29e94', WHITE]); turn([[R + .85, .2], [R - .1, .24]], '#dddbd3');
turn([[R + .04, .1], [R, FL + .5], [R, 2.6], [R, 4.6], [R, H1]], stained(['#8d8070', WARM, GREY, '#a0968a']));
turn([[R, H1], [R + .14, H1 + .14], [R + .14, H1 + .42], [R, H1 + .78], [R - .5, H1 + .98]], [LEDGE, LEDGE, '#bdb5a5', '#a39b8b']);
turn([[R - .5, H1 + .9], [R - .5, NECK + .5]], '#8d8475', { smooth: false });
range(12, i => { const f = k.at(0, 0, (i + .5) / 12 * 2 * PI); f.box(-.2, .2, H1 + .9, NECK + .3, R - .58, R - .4, LEDGE, { skip: 'nb' }); });
turn([[R - .5, NECK - .1], [R - .34, NECK], [R - .34, NECK + .45]], LEDGE);

// ---- roof: soffit rising to the neck, thin edge, copper in twelve fields that steepen to the top --------------------------------------------------------------
{
  const eave = a => EAVE + .1 * Math.abs(cos(a * 6)) ** 3, prof = [[RO, 0], [4.1, .46], [3.1, 1.02], [2.1, 1.64], [1.25, 2.24], [.78, PEAK - EAVE]], n = 48;
  const at = (r, h, i, t = 0) => { const a = i / n * 2 * PI, e = (eave(a) - EAVE) * Math.max(0, 1 - h / 1.2); return [r * sin(a), EAVE + h + e - t, r * cos(a)]; };
  range(n, i => {
    range(prof.length - 1, j => { const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], c = k.v(COPPER, .07).map((v, q) => v * (j ? 1 : .94) * (q === 1 && j > 2 ? 1.05 : 1)); k.poly([at(r0, h0, i), at(r0, h0, i + 1), at(r1, h1, i + 1), at(r1, h1, i)], c); });
    k.poly([at(RO, 0, i, .16), at(RO, 0, i + 1, .16), at(RO, 0, i + 1), at(RO, 0, i)], '#a8b3a6'); k.poly([at(RO, 0, i + 1, .16), at(RO, 0, i, .16), at(R - .3, .34, i, .16), at(R - .3, .34, i + 1, .16)], k.v(SOFFIT, .03));
    if (i % 4 === 0) range(prof.length - 1, j => { const [r0, h0] = prof[j], [r1, h1] = prof[j + 1]; k.beam(at(r0, h0 + .02, i), at(r1, h1 + .02, i), .07, .06, '#7a9a8a', { ends: '', under: false }); });
  });
  ringFinial(k, 0, 0, PEAK - .12, 14.75 - PEAK);
}

// ---- round windows in the drum, the iron door at the back -----------------------------------------------------------------------------------------------------
for (const a of [45, 90, 135, 180, 225, 270, 315]) porthole(k.at(0, 0, a * PI / 180), 0, 4.95, R - .02, .24, { rim: LEDGE });
{
  const f = k.at(0, 0, PI, 0), z = R - .06; // the door stands in a straight reveal cut into the round wall
  f.box(-.72, .72, .2, FL + 2.45, z - .3, z + .06, '#9a8f7f', { skip: 'nb' }); f.poly([[-.55, .3, z + .065], [.55, .3, z + .065], [.55, FL + 2.3, z + .065], [-.55, FL + 2.3, z + .065]], '#211f1d');
  range(7, i => { const u = -.48 + .16 * i; f.box(u - .015, u + .015, .3, FL + 2.3, z + .07, z + .1, '#4c4a48', { skip: 'nb' }); }); for (const y of [.45, 1.25, 2.05, 2.6]) f.box(-.55, .55, y, y + .05, z + .07, z + .11, '#4c4a48', { skip: 'n' }); f.box(-.6, .6, -1, .12, R, R + 1.9, '#b9b6ac');
}
// ---- niche for mourners at the front, its landing and the steps down the slope -----------------------------------------------------------------------------------
const LZ = R + 1.9;
niche(k.at(0, R - .3, 0, FL), { w: 2.5, h: 3.35, d: .95, back: .36, hex: WHITE, stone: '#8fa39b' });
k.box(-1.7, 1.7, -4, FL, 3, LZ, '#a6a092', { skip: 'b' }); k.box(-1.75, 1.75, FL - .1, FL, LZ - .25, LZ + .05, '#b8b2a5', { skip: '' });
const END = flight(k, -1.55, 1.55, LZ, FL, -1.95, { rise: .16, tread: .36, hex: '#9f9788', cheek: .3, cheekHex: '#a8a193', deep: 2.5 });
{ // incense bowl on its stand, before the niche
  const [x, z] = [0, LZ - .75]; k.cyl(x, z, FL, FL + .12, .24, .24, 8, '#7c776c', { cap: true }); k.cyl(x, z, FL + .12, FL + .42, .1, .13, 8, '#5b5852'); k.cyl(x, z, FL + .42, FL + .66, .2, .3, 10, '#4c4a46', { cap: true }); for (const m of [-1, 1]) k.box(x + m * .3 - .03, x + m * .3 + .03, FL + .58, FL + .8, z - .05, z + .05, '#4c4a46');
}
// ---- garden: hedges beside the steps, two windmill palms, evergreens pruned into balls -------------------------------------------------------------------------------
for (const m of [-1, 1]) {
  hedge(k, m < 0 ? [-3.9, 5.4] : [2.1, 5.4], m < 0 ? [-2.1, 5.4] : [3.9, 5.4], -.5, .95, 1.3); hedge(k, m < 0 ? [-5.7, 4.3] : [3.75, 5.4], m < 0 ? [-3.75, 5.4] : [5.7, 4.3], -.5, .95, 1.3);
  palm(k.b, m * 3.7, 7.3, m < 0 ? 4.6 : 3.3, -.9); ballTree(k, m * 7.1, 1.6, -.4, 2.6, 1.3, { rings: [4, 3], seed: 3 + m }); ballTree(k, m * 6.6, -3.4, .4, 2.1, 1.1, { rings: [4], seed: 7 + m });
}

await publish(k, {
  id: 'goheung-sorokdo-mallyeongdang', name: '고흥 구 소록도갱생원 만령당', en: 'Mallyeongdang Charnel Hall, Sorokdo, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.510186, lon: 127.113966, ry: PI / 2, town: false, yOff: .1, night: .6,
  footprint: [[-7.4, -5], [7.4, -5], [7.4, 6.4], [1.9, 11.2], [-1.9, 11.2], [-7.4, 6.4]],
  coll: [{ pts: Array.from({ length: 12 }, (_, i) => [R * sin(i / 6 * PI), R * cos(i / 6 * PI)]), h: 8.5 }, { pts: Array.from({ length: 12 }, (_, i) => [(R + .9) * sin(-i / 6 * PI), (R + .9) * cos(-i / 6 * PI)]), h: .2 }, [-1.7, 1.7, 3, LZ, FL], ...Array.from({ length: 15 }, (_, i) => [-1.55, 1.55, LZ + i * .36, LZ + (i + 1) * .36, FL - .16 * i])],
  code: '79/0000690000000/36',
  documented: 'charnel hall of 1937 in which the remains of patients rest in wooden boxes, many of whom had been brought to the island by force and never left it; 15 m high, 23.3 m2. The round concrete body after a Japanese treasure pagoda, the hat shaped roof, the finial like that of a pagoda, the niche in front where visitors pay their respects and the door at the back are in the record; the white frame of the niche, the round windows, ledge and neck, the green copper, the steps, palms and pruned evergreens follow the official photographs.',
  estimated: 'no outline is mapped. The diameter of 7.2 m is chosen so that thick walls leave the recorded floor area, and agrees with the photographs. That the front looks down the slope to the road in the east follows from the photographs, which show the valley behind the building from its back. The interior, and the flag in the niche and the banner of a memorial service seen in one photograph, are left out.',
});
