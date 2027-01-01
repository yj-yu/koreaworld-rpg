// Daegwangjeon of Sinheungsa, Yangsan: gable hall of 1657 in bare timber under a very long roof, three steps of brackets with upturned tongues,
// Buddhas painted on the walls between them, high over a planted bank with steep stone steps.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/yangsan-sinheungsa-daegwangjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { BARE, hall } from './parts-hall.mjs';
import { disc, doors, plaster, sideDoor } from './parts-doors.mjs';
import { nameBoard } from './parts-boards.mjs';
import { bush, slopeOf, steps, terrace } from './parts-yard.mjs';

const lat = 35.426483, lon = 128.950843, ry = -.135, G = slopeOf(lat, lon, ry);
const k = new Kit({ seed: 1120 }), FLOOR = .6, BANK = -1.5;
const pal = { ...BARE, col: '#6e4b33', beam: '#7a5438', plate: '#6b4a32', wall: '#c4b08a', rafter: '#7c5538', arm: ['#7e5a3c', '#6f4e34'], side: ['#775338', '#684830'], block: '#866242', gable: '#5f4431' };

// Two walls of field stone with a planted bank between them, and one straight flight through both.
terrace(k, { x0: -7.9, x1: 7.9, z0: -6.8, z1: 6.1, top: FLOOR, foot: { s: BANK, e: -1.6, w: -2 }, size: .8, hex: '#99917f' });
terrace(k, { x0: -9.6, x1: 9.6, z0: 5.6, z1: 9.6, top: BANK, foot: { s: -4, e: -3.2, w: -4 }, size: .95, cap: 0, hex: '#8f8775', ground: '#66753f' });
steps(k, 0, 6.14, 2.3, FLOOR, -4.9, { rise: .235, tread: .3, color: '#9f9786' });
for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = 6.5 + i * .85, y = FLOOR - i * .66 - .3, r = .3 + k.rng() * .12; k.at(s * 1.5, z, k.rng()).box(-r, r, y - 1.6, y + .12, -r, r, '#8c8574', { amt: .2 }); }

// Seated figures with a halo on the plaster between the brackets, only as shapes and colours.
const buddha = (f, x, w, d, y, h, side) => {
  if (side !== 's' || w < .8) return;
  const g = f.at(x, d - .02, 0, y + h * .1), T = f.v('#7c4c38', .12);
  disc(g, 0, h * .46, h * .3, .004, '#9fae8a', 10); disc(g, 0, h * .56, h * .11, .012, '#d8bd8e', 7);
  g.poly([[-h * .3, h * .06, .01], [h * .3, h * .06, .01], [h * .2, h * .3, .01], [h * .1, h * .46, .01], [-h * .1, h * .46, .01], [-h * .2, h * .3, .01]], T);
};
const front = { lattice: 'comb', wood: '#6b4a32', bars: '#5a3d29', frame: '#7a3a2c', lintel: '#7a3a2c', paper: '#d9d2bf' };
const mural = { tone: '#b9a37c', low: '#a99470', wood: '#5b3f2b' };
const h = hall(k.at(0, 0, 0, FLOOR), {
  bx: [3.7, 4.2, 3.7], bz: [2.9, 3.2, 2.9], colH: 3.1, r: .25, over: 2.35, overEnd: 2.3, rise: 4.3, kind: 'matbae', bh: 1.35, pal, lift: .42, pitch: .44, rafters: .58, gableWall: '#b9a37c', between: buddha,
  set: { tiers: 3, step: .3, tongue: 'up' }, sets: { s: [1, 2, 1], n: [1, 2, 1] },
  walls: {
    s: [doors({ ...front, leaves: 3 }), doors({ ...front, leaves: 4, open: [1, 2] }), doors({ ...front, leaves: 3 })],
    e: [sideDoor({ ...mural, dh: 2 }), plaster({ ...mural, posts: [] }), plaster({ ...mural, posts: [] })],
    w: [plaster({ ...mural, posts: [] }), plaster({ ...mural, posts: [] }), sideDoor({ ...mural, dh: 2 })],
    n: [plaster(mural), sideDoor({ ...mural, dw: 1.5 }), plaster(mural)],
  },
});
const f = k.at(0, 0, 0, FLOOR);
nameBoard(f, '大光殿', { y: 3.6, z: h.Z + 1.1, size: .56, ground: '#8a6340', ink: '#e8dcc0', frame: '#6a4a30' });

// Row of paper lanterns with long tags under the front eave.
const HUE = ['#c9453b', '#d8b13f', '#4f8a57', '#3f6ea8', '#c76a94'];
for (let i = 0; i < 20; i++) {
  const x = -5.6 + i * .59, z = h.Z + .62, g = f.at(x, z, 0, 2.55); if (Math.abs(x) < .9) continue;
  g.cyl(0, 0, 0, .13, .04, .13, 4, HUE[i % 5], { bucket: i % 3 ? 0 : 2 }); g.cyl(0, 0, .13, .26, .13, .04, 4, HUE[i % 5]);
  g.poly([[-.05, -.62, 0], [.05, -.62, 0], [.05, -.03, 0], [-.05, -.03, 0]], g.v('#ece4c8', .1));
}
f.beam([-5.8, 2.82, h.Z + .62], [5.8, 2.82, h.Z + .62], .025, .025, '#4a4038', { ends: '' });

const GREEN = ['#4a6b2e', '#5d7d3a', '#3d5c2b', '#6c8a42'];
[[-8.3, 7.4, 1], [-6.4, 8, 1.15], [-4.4, 7.4, .8], [-2.7, 8.4, .65], [2.7, 7.2, .65], [4, 8.2, 1], [6.1, 7.4, 1.2], [8.3, 8.1, .9]].forEach(([x, z, r], i) => bush(k, x, z, BANK, r, { h: r * 1.05, hex: i === 2 ? '#b0647c' : GREEN[i % 4], seed: i + 3 }));
for (const [x, z, r, s] of [[-5.4, 12, 1, 5], [4.9, 12.2, .9, 6], [-2.9, 11.6, .6, 7], [2.8, 11.7, .6, 9]]) bush(k, x, z, G(x, z) - .1, r, { hex: GREEN[s % 4], seed: s });

await finishSite(k.b, {
  id: 'yangsan-sinheungsa-daegwangjeon', name: '양산 신흥사 대광전', en: 'Daegwangjeon Hall of Sinheungsa Temple, Yangsan', gu: '양산', enGu: 'Yangsan',
  lat, lon, ry, town: false, night: .8,
  footprint: [[-9.8, -7.3], [9.8, -7.3], [9.8, 9.8], [6.5, 13.2], [-6.5, 13.2], [-9.8, 9.8]],
  coll: [[-9.6, -1.7, 5.6, 9.6, BANK], [1.7, 9.6, 5.6, 9.6, BANK], [-7.9, 7.9, -6.8, 6.1, FLOOR], [-6.05, 6.05, -4.75, 4.75, FLOOR + 9]],
  notes: 'Main hall of Sinheungsa in Yangsan. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123811200000): built in 1657, 3 by 3 bays, gable roof, multi-cluster brackets, wall paintings of Buddhas and guardians on the side walls and between the brackets. The Encyclopedia of Korean Culture (E0035584) gives a base of rough stones, two sets between the columns of the middle bay and one in the side bays, three steps outwards and stiff upturned tongues. The official photographs show bare timber, a light timber name board, a row of small lanterns with paper tags and steep stone steps through a planted bank. Place and heading follow the mapped outline (16.5 by 14.5 m, eaves). Estimated: bay widths, heights, door leaves, which are hidden in the photographs, side walls, rear wall, the paintings, which are plain shapes, and the levels of the bank.',
});
