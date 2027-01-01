// Munhwa-dong service reservoir, Tongyeong, 1933: two stained concrete buildings on a grassy hill top. A six sided valve house under a
// dome of stepped rings with a small white room built on, and a square control tower whose glazed upper room is reached by an outside stair.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { finish, turnedBlock } from '../industry/parts-site.mjs';
import { cheekStair, railing, seams, weathered } from '../industry/parts-concrete.mjs';
import { box, disc, fill, pierce, round_, surround } from '../churches-east/parts-walls.mjs';
import { glaze, louvres, sill } from '../churches-east/parts-openings.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { groundGrid, range } from '../works/parts-site.mjs';
import { corners, drum, handWheel, hexagon, rings, steppedDome } from './parts-domed.mjs';

const { PI, max } = Math, lat = 34.84566, lon = 128.420688, ry = 0, G = groundGrid(lat, lon, ry, [-14, 14, -10, 12], 4);
const k = new Kit({ seed: 150, rough: .92 }), GREY = '#9a9285', BROWN = '#8d7f6c', DARK = '#3c3833', WHITE = '#d3d0c6', SOOT = '#645e55';

// ---- six sided valve house -----------------------------------------------------------------------------------------------------------------
const HX = 4.6, HZ = 1.2, HY = max(G(HX, HZ), G(HX, HZ + 3), G(HX - 3, HZ)) + .14, h = k.at(HX, HZ, PI / 6, HY), R = 2.3, T = 3.35;
rings(h, [[R + .2, -4], [R + .2, .18], [R, .18]], '#837b6e');
const F = drum(h, R, .18, T, i => ({ hex: i === 5 ? WHITE : i % 2 ? GREY : BROWN, dark: DARK, streak: i === 5 ? .25 : .55, cell: [.6, .55], damp: .6 }));
corners(h, R, .18, T, '#a69d8f', { w: .24, d: .08 });
for (const [i, f] of F.entries()) if (i !== 5) { f.box(-f.half + .3, f.half - .3, .18, .42, 0, .05, '#8f8679', { skip: 'nb' }); f.box(-f.half + .3, f.half - .3, T - .28, T - .16, 0, .04, '#8f8679', { skip: 'n' }); }
// Cornice of four mouldings, parapet ring, dome in broad steps with a dark weathered crown.
rings(h, [[R + .06, T], [R + .1, T + .16], [R + .22, T + .2], [R + .22, T + .5], [R + .34, T + .56], [R + .5, T + .74], [R + .5, T + .9], [R + .2, T + 1.02], [R - .02, T + 1.04]], ['#a49b8d', '#b1a899', '#8b8375', '#77705f', SOOT, '#574f46', '#6d665b', '#5e574d'], { cap: true });
steppedDome(h, R - .06, T + 1.03, 1.12, { n: 6, sides: 24, lip: .06, tone: (j, i) => ['#6d655a', '#776e62', '#625b51', '#6f675b', '#7f776a', '#5a534a', '#8a8274'][(j * 2 + (i % 9 === 0 ? 1 : 0)) % 7] });
// Bricked up arched entrance on the face towards the tower, its raised voussoirs and the blank field of the plastered over inscription.
{
  const f = F[4], P = round_(0, .2, 1.05, 2.05, { n: 9 }); fill(f, P, .012, '#857c6e'); surround(f, P, .17, .1, '#aaa193');
  f.box(-.13, .13, 2.2, 2.56, .02, .17, '#b3aa9b', { skip: 'n' }); f.box(-.85, .85, 2.68, 3, 0, .06, '#aaa193', { skip: 'n' }); f.poly([[-.78, 2.73, .066], [.78, 2.73, .066], [.78, 2.95, .066], [-.78, 2.95, .066]], '#8c8375');
}
// White face with its louvred window, conduit and meter box; concrete apron.
{ const f = F[5], P = box(-.25, 1.15, .82, 1.1); louvres(f, P, { d: .02, step: .11, hex: '#b9bdba', back: '#4b5254' }); surround(f, P, .08, .06, '#e6e4dc', { closed: true }); sill(f, -.25, 1.12, 1.05, '#e0ddd3'); f.beam([.52, .3, .09], [.52, 1.7, .09001], .05, .05, '#2f3133'); f.box(.5, .56, .2, 1.7, .05, .1, '#2f3133', { skip: 'nb' }); f.box(-1.5, 1.7, -1.6, .02, .1, 2, '#a5a196', { skip: 'b' }); }
// Later room on the far side: plain white walls, two windows, flat roof with a dark edge.
{
  const f = F[2], w = 1.25, d = 3.4, top = 2.55, a = f.at(w, d / 2, PI / 2), c = f.at(-w, d / 2, -PI / 2), e = f.at(0, d);
  for (const [q, u] of [[a, d / 2], [c, d / 2], [e, w]]) weathered(q, -u, u, -3, top, { hex: WHITE, dark: '#6d6a62', streak: .35, cell: [.8, .7], damp: 3.4 });
  for (const q of [a, c]) for (const x of [-.75, .75]) sash(q, x, 1.05, .85, .75, { cols: 2, rows: 1, hex: '#5c6468', rail: 0, sill: '#c5c1b5', lit: q === a && x > 0 });
  sash(e, .1, .15, .85, 1.95, { cols: 1, rows: 3, hex: '#8d9693', rail: 0 }); f.box(-w - .22, w + .22, top, top + .2, -.1, d + .25, '#7c766a', { skip: '' });
}

// ---- square tower: arched windows below, a glazed room above, outside stair on the east side -------------------------------------------------------
const TX = -5.2, TZ = -1.6, TY = max(G(TX - 2, TZ + 2), G(TX + 2, TZ + 2), G(TX, TZ)) + .1, S = 2.02, MID = 2.85, TOP = 5.75, t = k.at(TX, TZ, .35, TY), sides = range(4, i => t.at(...[[0, S], [S, 0], [0, -S], [-S, 0]][i], i * PI / 2));
t.box(-S - .1, S + .1, -4, .12, -S - .1, S + .1, '#7f776a', { skip: 'b' });
for (const [i, f] of sides.entries()) {
  // Lower walls in brown render: round headed windows with keystones, none on the rear.
  const xs = i === 2 ? [] : i === 1 ? [-.95] : i === 3 ? [-.75, .75] : [0], W = xs.map(x => round_(x, .85, .78, 1.38, { n: 9 })); pierce(f, box(0, .12, 2 * S, MID - .12), W, '#8f806b', { t: .22, reveal: '#77705f' });
  for (const [j, P] of W.entries()) { glaze(f, P, { d: .16, nv: 2, nh: 3, frame: '#dcd9cd', lit: i === 0 && !j }); surround(f, P, .13, .05, '#b0a693'); f.box(xs[j] - .07, xs[j] + .07, 2.18, 2.44, .02, .1, '#bab09d', { skip: 'n' }); sill(f, xs[j], .85, 1.05, '#a89e8b'); }
  for (const s of [-1, 1]) f.box(s * S - (s > 0 ? .2 : 0), s * S + (s > 0 ? 0 : .2), .12, MID, 0, .06, '#857863', { skip: 'nb' });
  // Upper room in pale concrete: breast wall, corner posts, lintel, a band of windows set back between them.
  const door = i === 1, up = MID + 1.02, head = TOP - .72, open = door ? [[-1.62, -.72, MID + .1, head], [-.42, 1.62, up, head]] : [[-1.62, 1.62, up, head]];
  weathered(f, -S - .06, S + .06, MID, TOP, { hex: '#b1aca0', dark: DARK, streak: .75, cell: [.45, .5], damp: .3, z: .06, holes: open });
  for (const [a, b, c, d] of open) {
    f.poly([[a, c, -.14], [b, c, -.14], [b, d, -.14], [a, d, -.14]], '#c9ccc6'); const n = b - a > 2.5 ? 4 : b - a > 1.5 ? 2 : 1;
    range(n, j => { const w = (b - a) / n; if (n === 1) sash(f.at(0, -.14), (a + b) / 2, c + .05, w - .2, d - c - .15, { cols: 1, rows: 3, hex: '#e2e1da', rail: 0 }); else if (j !== 0 || n === 2) sash(f.at(0, -.14), a + (j + .5) * w, c + .06, w - .14, d - c - .14, { cols: 1, rows: 2, hex: '#e2e1da', rail: 0, lit: i === 0 && j === 2 }); });
    for (const [p, q] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) f.poly([[...p, .06], [...q, .06], [...q, -.14], [...p, -.14]], '#8d887c');
  }
  f.box(-S - .12, S + .12, MID - .1, MID + .06, 0, .12, '#8b8579', { skip: 'n' }); f.box(-S - .1, S + .1, TOP - .16, TOP + .02, .02, .1, '#6f6a60', { skip: 'n' }); seams(f, -S, S, MID + .1, up, { h: .45, z: .067 });
}
t.poly([[-S, TOP, S], [S, TOP, S], [S, TOP, -S], [-S, TOP, -S]], '#5f5a51');
// Stair along the east wall up to the door, on a stepped soffit, with an iron rail; pipes on the front corner.
const st = t.at(S + .14, 0, -PI / 2), y0 = G(TX + 3, TZ + 2) - TY; cheekStair(st, -2.9, .75, max(y0, -.3), MID + .1, .92, { hex: '#867f73', cheek: .1, up: .1, deep: .6 }); st.box(.75, 2.02, MID - .12, MID + .1, -1.05, .06, '#867f73', { skip: '' });
for (const z of [-.85, -.06]) st.box(1.75, 1.95, -3, MID - .1, z - .1, z + .1, '#7c7569', { skip: 'bt' }); railing(st, [[-2.9, max(y0, -.3) + .15, .02], [.75, MID + .2, .02], [2, MID + .1, .02]], { h: .85, step: 1.2, hex: '#6d6f6d', w: .04, rails: [1] });
for (const x of [-1.62, -1.5]) sides[0].box(x - .04, x + .04, .1, TOP - .9, .12, .2, '#dcdad2', { skip: 'nb' });

// ---- yard: old round slab of a well, low tank slabs, valve wheel, switch cabinet, lamp post, clipped shrubs ----------------------------------------
const slab = (x0, x1, z0, z1, up = .22, hex = '#8f897c') => { const y = max(G(x0, z0), G(x1, z1), G(x0, z1), G(x1, z0)) + up; k.box(x0, x1, y - 2, y, z0, z1, hex); k.box(x0 - .12, x1 + .12, y - 2, y - .1, z0 - .12, z1 + .12, '#7b7569', { skip: 'b' }); return [x0 - .12, x1 + .12, z0 - .12, z1 + .12, y]; };
const beds = [slab(-2.2, 1, 2.6, 5), slab(-1.6, .6, -5.2, -3.4, .16)], [well] = beds;
k.poly(disc(-.6, 3.8, .62, 14).map(([x, z]) => [x, well[4] + .012, 2 * 3.8 - z]), '#5d5a53'); handWheel(k, .4, -4.3, beds[1][4], { h: .75 });
{ const y = G(1.1, 1.2), c = k.at(1.1, .6, 0, y); for (const x of [-.55, .55]) c.box(x - .04, x + .04, -1, 1.15, -.04, .04, '#9da3a4', { skip: 'b' }); c.box(-.7, .7, 1.0, 1.75, -.18, .2, '#8f9896', { skip: '' }); c.box(-.02, .02, 1.05, 1.7, .2, .21, '#5a6160', { skip: 'n' }); }
{ const x = 8.8, z = 4.4, y = G(x, z); k.cyl(x, z, y - 1, y + 5, .08, .05, 7, '#d3d5d3'); k.beam([x, y + 5, z], [x - 1, y + 5.15, z], .06, .06, '#d3d5d3'); k.box(x - 1.4, x - .85, y + 5.05, y + 5.2, z - .13, z + .13, '#c4c8c8', { skip: 'b' }); k.poly([[x - 1.38, y + 5.045, z - .11], [x - .88, y + 5.045, z - .11], [x - .88, y + 5.045, z + .11], [x - 1.38, y + 5.045, z + .11]], '#efe6cc', 2); }
for (const [x, z, r] of [[-8.8, 5.4, .8], [-7.4, 6.1, .65], [9.4, -2.6, .9], [8.9, 7, .6]]) shrub(k, x, z, r, { y: G(x, z), seed: x * 3 | 0, hex: '#4d6a38' });

await finish(k, { id: 'tongyeong-munhwadong-waterworks', name: '통영 문화동 배수시설', en: 'Munhwa-dong Water Supply Facility, Tongyeong', gu: '통영', enGu: 'Tongyeong', lat, lon, ry, town: false, code: '79-150, Tongyeong', near: 1300,
  footprint: [[-9.8, -6.4], [10.6, -6.4], [10.6, 8], [-9.8, 8]],
  coll: [{ pts: hexagon(R + .2).map(([x, z]) => { const [a, , b] = h.w([x, 0, z]); return [a, b]; }), h: HY + T + 1 }, turnedBlock(F[2], -1.25, 1.25, 0, 3.4, 2.7), turnedBlock(t, -S, S, -S, S, TOP), turnedBlock(st, -.6, 2.02, -1.05, .06, MID), ...beds],
  known: 'waterworks of 1933 on a low hill over the town, two single storey buildings of 33.06 m2 together with their filter and drainage works. One is six sided with a domed roof, an arched entrance and stones that stand out as ornament; an inscription over the entrance was plastered over (blank field here). Stained concrete, stepped dome, white side with a louvred window, the white room built on, and the square tower with arched windows, glazed upper room and outside stair follow the photographs.',
  guess: 'no mapped outlines. Plan sizes come from the listed area, both buildings stand on the official point about 10 m apart as in the photographs, their headings are guessed. Heights, the side of the closed entrance, slabs, cabinet, lamp and shrubs are estimates.' });
