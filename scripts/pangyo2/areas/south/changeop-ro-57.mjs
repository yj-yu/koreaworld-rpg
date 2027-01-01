// The officetel and the R&D buildings on the narrow lots along Changeop-ro 57beon-gil.
// Plans: mapped outlines (OpenStreetMap, ODbL), the last three read from the official layout map. The officetel follows the edge of one
// published photograph. For the others no photograph was found: facades are estimated, and storeys come from the mapped height, except for
// the Daehan New Pharm centre (10 storeys above ground, 5 below, published). The last three are estimates in every respect.
import { offset, groundSpan, parapet, outline, plant, ringArea } from '../../site.mjs';
import { lattice, finned, shopfront, solar } from '../../facades.mjs';
import { punched, upright } from './parts.mjs';

// `sun`: solar rows on the roof.
const block = ({ id, name, title, ring, floors, h = 4, base = 4.8, wall = 0xc8cac7, face, far = 0x9ba6ad, masses, sun = false }) => ({
  id, name, title, lot: offset(ring, 1.2),
  build(a) {
    const span = groundSpan(ring), y0 = span[1] + base, roof = y0 + (floors - 1) * h, top = roof + 1;
    a.walls(ring, (e, i) => {
      if (e.len < 1) return e.quad(a.b, 0, e.len, a.up(span[0] - 2), a.up(roof), 0, wall);
      shopfront(a, e, { low: span[0] - 2, top: y0, o: -.25, bay: 5.5, wall, lit: .4 }); face(a, e, i, y0, floors - 1, h);
    });
    parapet(a.b, a.ring(ring), a.up(roof), 1, wall, 0x9a9993);
    const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), [u, v] = a.at(c), size = Math.sqrt(Math.abs(ringArea(ring)));
    plant(a.L, u + 1, v - 1, a.up(roof), size * .26, size * .2, 3);
    if (sun) solar(a, [c[0] - size * .28, c[1] + size * .2], [c[0] + size * .28, c[1] + size * .2], roof, { rows: 1 });
    for (const r of masses || [ring]) a.mass(r, span[0] - 3, top, far);
    return { h: top - span[0] };
  },
});
const grid = o => (a, e, i, y0, floors, h) => lattice(a, e, { y0, floors, h, ...o });
const glazed = o => (a, e, i, y0, floors, h) => finned(a, e, { y0, floors, h, ...o });
const quad = r => r.map(p => [...p]);

const officetel = outline('판교디엔써밋에디션오피스텔'), moda = outline([10394.5, 17257.4]), hana = quad([[10352.9, 17286.3], [10352.2, 17303.8], [10327.9, 17302.7], [10328.7, 17285.3]]);
const mid = outline([10339.7, 17316.5]), long = quad([[10393.2, 17290.9], [10367.4, 17290.3], [10366.1, 17341.4], [10391.1, 17342]]), road = outline('한국도로공사서비스 본사');
const daehan = quad([[10391, 17346.8], [10369.1, 17344.9], [10364, 17373.9], [10385.5, 17377.7]]);

export const lots = [
  block({ id: 'summit-officetel', name: '판교디엔써밋에디션 오피스텔', title: 'Pangyo D&Summit Edition Officetel', ring: officetel, floors: 10, h: 2.95, base: 4.4, wall: 0xc9c3b8, far: 0xb9b3a8,
    face: (a, e, i, y0, floors, h) => punched(a, e, { y0, floors, h }) }),
  block({ id: 'moda-innochips', name: '모다이노칩 판교사옥', title: 'Moda-InnoChips Pangyo Office', ring: moda, floors: 7, h: 4.1, wall: 0xb7babb, face: glazed({ bay: 2.4, band: 1.9, wall: 0xb7babb, fins: false }) }),
  block({ id: 'hana-pharm', name: '하나제약 판교 R&D센터', title: 'Hana Pharm Pangyo R&D Center', ring: hana, floors: 4, h: 3.7, wall: 0xd9d9d4, face: grid({ bay: 3.5, post: .9, band: .8, wall: 0xd9d9d4 }) }),
  block({ id: 'changeop-57-1', name: '창업로57번길 연구동 1', title: 'Changeop-ro 57beon-gil R&D Building 1', ring: mid, floors: 8, h: 4.4, wall: 0xa9adac, face: glazed({ bay: 2, band: .7, wall: 0xc3c7c7, every: 2 }) }),
  block({ id: 'changeop-57-2', name: '창업로57번길 연구동 2', title: 'Changeop-ro 57beon-gil R&D Building 2', ring: long, sun: true, floors: 8, h: 4, wall: 0xdadcd9, face: (a, e, i, y0, floors, h) => (e.len > 40 ? grid({ bay: 4, post: .6, band: .9, wall: 0xdadcd9 }) : glazed({ bay: 1.7, band: .6, wall: 0xc9cccb, fins: false }))(a, e, i, y0, floors, h) }),
  block({ id: 'ex-service', name: '한국도로공사서비스 본사', title: 'Korea Expressway Corporation Service Head Office', ring: road, floors: 8, h: 4, wall: 0xb0a898, face: grid({ bay: 3.4, post: .75, band: .7, wall: 0xb9b2a4 }),
    masses: [[[10415.4, 17301.5], [10416.4, 17282.4], [10448.8, 17287.1], [10446.1, 17303.3]], [[10415.4, 17301.5], [10438.2, 17303.2], [10439, 17328.8], [10416.2, 17331]]] }),
  block({ id: 'daehan-newpharm', name: '대한뉴팜 산학연센터', title: 'Daehan New Pharm R&D Center', ring: daehan, floors: 10, h: 3.9, wall: 0x9aa1a4, face: (a, e, i, y0, floors, h) => upright(a, e, { y0, y1: y0 + floors * h, h, bay: 4.2, width: .7, wall: 0xc4c9ca }) }),
  block({ id: 'changeop-57-3', name: '창업로57번길 연구동 3', title: 'Changeop-ro 57beon-gil R&D Building 3', ring: outline([10335.1, 17367.8]), floors: 6, wall: 0xcfcdc6, face: grid({ bay: 3.6, post: .7, band: .8, wall: 0xcfcdc6 }) }),
  block({ id: 'changeop-57-4', name: '창업로57번길 연구동 4', title: 'Changeop-ro 57beon-gil R&D Building 4', ring: outline([10331.1, 17408]), floors: 6, wall: 0x8f979a, face: glazed({ bay: 1.9, band: .8, wall: 0xa8afb1, fins: false }) }),
  block({ id: 'changeop-57-5', name: '창업로57번길 연구동 5', title: 'Changeop-ro 57beon-gil R&D Building 5', ring: outline([10363.8, 17413.5]), floors: 6, wall: 0xb79c86, face: grid({ bay: 3.2, post: 1.1, band: .7, wall: 0xb79c86 }) }),
];
