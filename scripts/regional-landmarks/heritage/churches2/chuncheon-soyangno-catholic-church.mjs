// Soyangno Catholic Church, Chuncheon: a half round hall under half of a flat cone. White walls with round arched lights
// between buttresses on a dark foot, a straight high back wall against the hill, porch in the middle of the curve, a low
// room at each end and three small dormers.
//   node scripts/regional-landmarks/heritage/churches2/chuncheon-soyangno-catholic-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, buttress, coping, round_, surround } from '../churches-east/parts-walls.mjs';
import { slope } from '../churches-east/parts-roofs.mjs';
import { clipped, flight, shrub, statue, terrace } from '../churches-east/parts-yard.mjs';
import { archDoor, wall } from './parts-openings.mjs';
import { cross, pinnacle } from './parts-tower.mjs';

const { PI, atan2, cos, hypot, sin } = Math;
const k = new Kit({ seed: 161, rough: .88 }).at(0, 0, 0, .4), W = '#ebe9e2', T = '#c9c6bd', FOOT = '#4a3730', SLATE = '#4b5053', SEAM = '#5b6164', DARK = '#33302f', AMBER = '#b98a3e', DOOR = '#c98f34';
const ZB = -8.4, EAVE = 4.15, TOP = 8.6, BASE = -5, pane = { trim: T, tw: .2, td: .05, frame: '#8a5a2c', glass: '#4b4a40', warm: AMBER, nv: 2, nh: 4, sillHex: T, sillW: .42, lit: 2 };

// ---- the curve: nine flat stretches of wall on a segment between the end rooms -------------------------------------------------
const n = 9, rim = Array.from({ length: n + 1 }, (_, i) => { const a = PI * (.955 - .91 * i / n); return [13.55 * cos(a), ZB + 1.15 + 12.9 * sin(a) ** .92]; });
const dress = f => { f.box(-f.half, f.half, BASE, .72, 0, .07, FOOT, { skip: 'nb' }); f.box(-f.half - .02, f.half + .02, EAVE - .24, EAVE, 0, .14, DARK, { skip: 'n' }); };
const facet = (p, q) => Object.assign(k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, atan2(-(q[1] - p[1]), q[0] - p[0])), { half: hypot(q[0] - p[0], q[1] - p[1]) / 2 });
for (let i = 0; i < n; i++) {
  const f = facet(rim[i], rim[i + 1]), h = f.half, porch = i === 4, H = porch ? [] : [round_(0, 1.25, 1.15, 2.25)];
  wall(f, box(0, BASE, 2 * h, EAVE - BASE), H, W, { ...pane, lit: i % 2 ? 0 : 1 }); dress(f);
  if (i && i !== 5 && i !== 4) buttress(f, -h, .5, [[BASE, 2.95, .5]], W, { slope: .55, cap: T }); // the piers beside the porch stand inside it
}
// ---- roof: planes from the curve to one point on the back wall ------------------------------------------------------------------
const apex = [0, TOP, ZB + .15], out = rim.map(([x, z]) => { const l = hypot(x, z - ZB); return [x * (1 + .42 / l), EAVE - .02, z + (z - ZB) * .42 / l]; }), roof = { hex: SLATE, seam: SEAM, pitch: .8, soffit: '#cbc8bf', fascia: DARK, t: .12 };
for (let i = 0; i < n; i++) slope(k, [out[i], out[i + 1], apex, apex], roof);
for (const s of [-1, 1]) { const e = s < 0 ? out[0] : out[n], A = [e[0], e[1], ZB + .15]; slope(k, s < 0 ? [A, e, apex, apex] : [e, A, apex, apex], roof); }
for (let i = 1; i < n; i++) { const d = [out[i][0] - apex[0], out[i][1] - apex[1], out[i][2] - apex[2]]; k.beam([out[i][0], out[i][1] + .05, out[i][2]], [apex[0] + d[0] * .04, apex[1] + d[1] * .04 + .05, apex[2] + d[2] * .04], .16, .07, DARK, { ends: '', under: false }); }
for (const j of [2, 4, 6]) { // dormers with a louvred light and a pointed knob
  const a = [(out[j][0] + out[j + 1][0]) / 2, (out[j][2] + out[j + 1][2]) / 2], t = .4, x = a[0] * (1 - t), z = a[1] + (apex[2] - a[1]) * t, y = EAVE + (TOP - EAVE) * t, g = k.at(x, z, atan2(a[0], a[1] - apex[2]), y), fall = (TOP - EAVE) / hypot(a[0], a[1] - apex[2]);
  g.poly([[-.42, -.1, 0], [.42, -.1, 0], [.42, .75, 0], [0, 1.12, 0], [-.42, .75, 0]], T); surround(g, round_(0, .08, .5, .85, { n: 6 }), .07, .04, W); g.poly(round_(0, .08, .5, .85, { n: 6 }).map(([u, v]) => [u, v, .015]), '#2c2a28'); for (let i = 1; i < 5; i++) g.poly([[-.22, .08 + i * .15, .02], [.22, .08 + i * .15, .02], [.22, .13 + i * .15, .05], [-.22, .13 + i * .15, .05]], '#8b877c');
  const b = -.75 / fall, c = -1.16 / fall; for (const s of [-1, 1]) { const S = [[s * .42, -.1, 0], [s * .42, .75, b], [s * .42, .75, 0]], R = [[s * .6, .68, .16], [s * .6, .68, b], [0, 1.2, c], [0, 1.2, .16]], E = [[s * .6, .68, .16], [0, 1.2, .16], [0, 1.08, .16], [s * .6, .56, .16]]; for (const [P, hex] of [[S, T], [R, DARK]]) g.poly(s > 0 ? P : P.reverse(), hex); g.poly(s > 0 ? E : E.reverse(), DARK); }
  g.cyl(0, .02, 1.15, 1.5, .07, .02, 6, DARK); g.cyl(0, .02, 1.42, 1.58, .06, .06, 6, DARK, { cap: true });
}
// ---- back wall: highest in the middle, stepped down with the roof, with three piers and small lights --------------------------------
{
  const f = k.at(0, ZB, PI), line = [[-14, EAVE + .55], [-12.6, EAVE + .75], [-9, 6.15], [-5, 7.75], [-2, 8.85], [0, 9.2], [2, 8.85], [5, 7.75], [9, 6.15], [12.6, EAVE + .75], [14, EAVE + .55]], P = [[-14, BASE], [14, BASE], ...[...line].reverse()], us = [-10.6, -7, -3.4, 3.4, 7, 10.6];
  wall(f, P, us.map(u => round_(u, 1.75, .85, 1.75)), W, { ...pane, nh: 3 }); coping(f, line, .16, -.38, .12, DARK); f.box(-14, 14, BASE, .72, 0, .07, FOOT, { skip: 'nb' });
  for (const [u, h] of [[-12.4, 3.1], [-8.8, 4.6], [-5.2, 6.1], [-1.7, 7.1], [1.7, 7.1], [5.2, 6.1], [8.8, 4.6], [12.4, 3.1]]) buttress(f, u, .55, [[BASE, h, .45]], W, { slope: .5, cap: T });
  const g = f.at(0, -.32, PI); g.poly([[-14, EAVE - .3, 0], [14, EAVE - .3, 0], ...[...line].reverse().map(([u, y]) => [u, y, 0])], W);
  pinnacle(k, 0, ZB + .15, 9.2, { w: .5, h: .28, tip: .34, hex: DARK, n: 8 }); cross(k, 0, ZB + .15, 9.75, 1.25, '#e8e8e4', { t: .06, arm: .38 });
}
// ---- end rooms: flat roofs with a heavy dark moulding, a door towards the yard, a light at the end -----------------------------------
for (const s of [-1, 1]) {
  const x0 = 12.3, x1 = 15.6, z0 = ZB, z1 = -4.6, H = EAVE + .05, c = s * (x0 + x1) / 2, w = (x1 - x0) / 2, f = k.at(c, z1), D = round_(0, .12, 1.15, 2.5), e = k.at(s * x1, (z0 + z1) / 2, s * PI / 2), h = (z1 - z0) / 2, i = k.at(s * x0, (z0 + z1) / 2, -s * PI / 2), b = k.at(c, z0, PI);
  wall(f, box(0, BASE, 2 * w, H - BASE), [D], W, { kind: 'none', lit: 0, nv: 1, nh: 1, tw: 0, sillHex: null, frame: DOOR, glass: DOOR }); archDoor(f, D, 1.75, { d: .2, n: 1, hex: DOOR, trim: T, tw: .18, head: AMBER, headLit: true, spokes: 1 }); f.box(-.95, .95, -.6, .12, 0, .7, '#8e887c', { skip: 'nb' });
  wall(e, box(0, BASE, 2 * h, H - BASE), [round_(0, 1.3, 1, 2.05)], W, { ...pane, lit: 1 }); for (const [g, q] of [[i, h], [b, w]]) g.poly([[-q, BASE, 0], [q, BASE, 0], [q, H, 0], [-q, H, 0]], W);
  for (const [g, q] of [[f, w], [e, h], [b, w]]) { g.box(-q - .07, q + .07, BASE, .72, 0, .07, FOOT, { skip: 'nb' }); g.box(-q, q, H - .5, H - .38, 0, .06, T, { skip: 'n' }); }
  const X = [Math.min(s * x0, s * x1), Math.max(s * x0, s * x1)]; k.box(X[0] - .2, X[1] + .2, H, H + .16, z0 - .12, z1 + .2, DARK, { skip: '' }); k.box(X[0] - .32, X[1] + .32, H + .16, H + .36, z0 - .12, z1 + .32, DARK, { skip: '' }); pinnacle(k, s * (x1 - .3), z1 - .3, H + .36, { w: .4, h: .3, tip: .42, hex: DARK, n: 8 });
  for (const u of [-w + .1, w - .1]) f.box(u - .05, u + .05, .72, H, .02, .13, DARK, { skip: 'nb' });
}
// ---- porch in the middle of the curve: straight front, yellow doors, green canopy over the side steps --------------------------------
{
  const z0 = 4.6, z1 = 7.25, w = 2.75, H = EAVE + .1, f = k.at(0, z1), D = round_(-.02, .12, 1.7, 3), L = [-2, 2].map(u => round_(u, 1.3, .7, 2));
  wall(f, box(0, BASE, 2 * w, H - BASE), [D, ...L], W, { kind: 'none', lit: 0, nv: 1, nh: 1, tw: 0, sillHex: null, frame: DOOR, glass: '#4b4a40' }); archDoor(f, D, 2.1, { d: .2, hex: DOOR, trim: T, tw: .22, td: .08, head: AMBER, headLit: true, spokes: 3, panels: [[.05, .36, 'panel'], [.42, .95, 'panel']] }); for (const P of L) surround(f, P, .14, .05, T);
  for (const s of [-1, 1]) { const g = k.at(s * w, (z0 + z1) / 2, s * PI / 2), h = (z1 - z0) / 2; wall(g, box(0, BASE, 2 * h, H - BASE), [round_(0, 1.25, .95, 2.1)], W, { ...pane, lit: s > 0 ? 1 : 0 }); g.box(-h, h + .07, BASE, .72, 0, .07, FOOT, { skip: 'nb' }); buttress(f, s * (w - .22), .44, [[BASE, 3, .34]], W, { slope: .4, cap: T }); }
  for (const [a, b] of [[-w - .07, -1.1], [1.06, w + .07]]) f.box(a, b, BASE, .72, 0, .07, FOOT, { skip: 'nb' }); k.box(-w - .18, w + .18, H, H + .14, z0, z1 + .18, DARK, { skip: 'n' }); k.box(-w - .3, w + .3, H + .14, H + .32, z0 - .3, z1 + .3, DARK, { skip: '' });
  slope(k, [[-w - .1, H + .36, z1 + .1], [w + .1, H + .36, z1 + .1], [w + .1, H + .75, z0 - .6], [-w - .1, H + .75, z0 - .6]], { ...roof, hex: '#5f9a83', seam: '#74ad97', fascia: '#4b8370' });
  f.box(-1.6, 1.6, -.6, .12, 0, 1, '#8e887c', { skip: 'nb' });
}
// ---- brick yard above the street, its wall, the pale figure on a brick pedestal and the garden pines --------------------------------------
const yard = [[-16.2, -8.4], [-16.2, 1.5], [-12.5, 7.6], [-6.5, 11.4], [6.5, 11.4], [12.5, 7.6], [16.2, 1.5], [16.2, -8.4]]; terrace(k, yard, -.02, { deep: 6.5, top: '#b08a72', side: '#8f6a58', rim: '#c9c3b6' });
for (let i = 1; i < 6; i++) { const r = i / 6, q = yard.slice(1, -1).map(([x, z]) => [x * (.72 + .26 * r), ZB + (z - ZB) * (.72 + .26 * r)]); for (let j = 0; j + 1 < q.length; j++) if (i % 2) k.beam([q[j][0], -.03, q[j][1]], [q[j + 1][0], -.03, q[j + 1][1]], .16, .05, '#c7a88f', { ends: '', under: false }); }
const e = flight(k, -1.8, 1.8, 11.4, -.02, -4.1, { hex: '#a39d91', cheek: .3, deep: 2.5, rise: .18, tread: .27 }); shrub(k, 2.9, e - 1, -3.8, .6, { seed: 5 });
k.box(-12.9, -10.9, -1.5, 1.05, 3.6, 5.6, '#8a5a48', { skip: 'b' }); statue(k, -11.9, 4.6, 1.05, { h: 2.1, base: .35, w: .9, robe: '#f0efe9', stone: '#e4e2da' });
[[-8.4, 9, 3.2], [8.6, 9, 3.4], [12.6, 5.2, 2.6]].forEach(([x, z, h], i) => clipped(k, x, z, -.02, h, { seed: 12 + i, pads: 3 })); for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; shrub(k, s * (3.2 + (i % 4) * .95), 10.7, -.02, .5, { h: .42, seed: 70 + i }); }

await finish(k, {
  id: 'chuncheon-soyangno-catholic-church', name: '춘천 소양로성당', en: 'Soyangno Catholic Church, Chuncheon', gu: '춘천', enGu: 'Chuncheon', lat: 37.887745, lon: 127.728305, ry: -.7274, near: 1500, night: 1, town: false,
  yard: { level: 121.46, outline: [[-15.8, -13], [15.8, -13], [15.8, 1], [6, 8], [-6, 8], [-15.8, 1]], edge: 0, reach: 9 },
  footprint: [[-16.4, -8.9], [16.4, -8.9], [16.4, 1.7], [12.7, 7.9], [6.6, 11.7], [2.2, 11.7], [2.2, 17.8], [-2.2, 17.8], [-2.2, 11.7], [-6.6, 11.7], [-12.7, 7.9], [-16.4, 1.7]],
  coll: [{ pts: [...rim, [15.6, -4.6], [15.6, ZB], [-15.6, ZB], [-15.6, -4.6]].sort((a, b) => atan2(a[0], a[1] + 6) - atan2(b[0], b[1] + 6)), h: 6 }, { pts: yard, h: .38 }, [-2.75, 2.75, 4.6, 7.25, 5.4], [-12.9, -10.9, 3.6, 5.6, 4.4]],
  notes: source(161, '79/0001610000000/32') + ': built in memory of the priest Anthony Collier, half round plan with fan shaped seats round the altar, porch and confessionals in the middle of the curve and rooms at both ends, arched windows and buttresses without ornament, 357.6 m2. The date is given as 1949 in the record, whose text places it after the war. Plan 31.5 x 16 m from the regional map. White walls, dark foot, half cone roof, dormers, end rooms, straight back wall and porch follow the official photographs, one from the air. Heights are read off the photographs. Number of lights in the back wall, the green canopy, the paving and the steps to the street are estimated.',
});
