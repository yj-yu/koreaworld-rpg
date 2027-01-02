// The buildings of the eleven Han river parks and of Gangseo: toilets, snack shops, information centres, police posts, sheds, tents, canopies.
// Shapes only, no scene (./park-houses.js puts them on the ground, tests/park-houses.mjs checks them).
// Compared with satellite and road view pictures (looked at, not kept): which kind stands where, outline, roof colour. ESTIMATES: heights, window
// grids, the side of the door and all that the pictures do not show. No name, logo or sign: bands of plain colour stand where the signs are.
// Axes: x along the building, z across it with -z = the door, y metres above the ground. A house is at most a and b from its middle; roofs hang over.
import { kit, poly, block, grid, tube, PAINT, DECK, STEEL } from '../traffic-ext/boat-geometry.js';
import { maker, rect, oval, grow } from './float-shapes.js';
const { min, max, round, sin, cos, PI, hypot, abs } = Math;

const C = {
  white: [.62, .63, .62], pale: [.47, .48, .47], grey: [.3, .32, .33], steel: [.38, .4, .41], conc: [.3, .3, .29], dark: [.045, .05, .058], cream: [.5, .45, .35], brown: [.13, .075, .05], wood: [.27, .14, .07], red: [.23, .045, .03],
  green: [.035, .2, .12], teal: [.04, .24, .24], yellow: [.68, .47, .03], ice: [.36, .47, .56], blue: [.05, .1, .36], orange: [.68, .3, .03], black: [.02, .021, .024], sheet: [.74, .73, .68],
};
const MEMBRANE = [.7, .03], SIGN = [.5, .8];

/** One function for each kind: (o: far shape, n: what shows only from near, a, b, drop: how far the ground falls away below 0, v: variant) */
export const KINDS = {
  // one sheet over roof and ends, grey frosted front between two doors
  toilet(o, n, a, b, d, v) {
    const col = C[v] || C.yellow, H = 3, P = [[-a, .25], [-a + .5, H - .5], [-a + .62, H - .16], [-a + 1, H], [a - 1, H], [a - .62, H - .16], [a - .5, H - .5], [a, .25]], f = -b + .45, face = v === 'ice' ? C.ice : C.pale;
    for (let k = 0; k < P.length - 1; k++) { const p = P[k], q = P[k + 1]; poly(o.G, [[p[0], p[1], -b], [q[0], q[1], -b], [q[0], q[1], b], [p[0], p[1], b]], col, PAINT, [p[0] + q[0], k === 3 ? 9 : .5, 0]); }
    for (const [z, s, c] of [[f, -1, C.pale], [b - .04, 1, face]]) poly(o.G, P.map(([x, y]) => [x, y, z]), c, PAINT, [0, 0, s]);
    o.strip(rect(-a + .35, a - .35, -b + .3, b - .2), -d, .25, C.black); o.S.push({ P: rect(-a, a, -b, b), y0: 0, y1: H });
    const w = min(1, a * .24); for (const s of [-1, 1]) { const x = s * (a - 1.3 - w / 2); poly(o.G, [[x - w / 2, .3, f - .03], [x + w / 2, .3, f - .03], [x + w / 2, 2.5, f - .03], [x - w / 2, 2.5, f - .03]], C.dark, [.3, .25], [0, 0, -1]); n.box(s * (a - 1.55 - w), 1.5, f - .05, .3, .3, .05, s < 0 ? [.5, .02, .03] : C.blue); }
    for (let k = 1, m = round(a * 1.4); k < m; k++) n.box(-a * .5 + a * k / m, .3, f - .01, .03, H - .5, .03, C.grey);
    for (const s of [-1, 1]) n.box(s * a * .55, H, 0, .5, .16, .35, C.yellow);
    o.box(0, .02 - d, -b - .75, 2 * a - .8, .2 + d, 1.5, C.grey, DECK); o.S.push({ P: rect(-a + .4, a - .4, -b - 1.5, -b), y0: -d, y1: .22 }); n.box(a * .35, .7, b + .1, .8, .6, .35, C.white); n.box(a * .1, 2.1, b, a * .5, .35, .05, C.dark);
  },
  // the older, larger kind: ribbed grey cladding on a dark foot, a ramp and a few steps
  restroom(o, n, a, b, d, v) {
    const P = rect(-a, a, -b, b), body = v === 'yellow' ? C.yellow : C.steel, H = 4.1; o.strip(grow(P, -.5), -d, .7, C.black); o.S.push({ P, y0: 0, y1: H }); o.strip(P, .7, H - .4, body); o.lid(P, .7, C.grey, PAINT, -1); o.plate(P, H - .4, .25, .35, C.grey, v === 'blue' ? C.blue : C.grey);
    ribs(n, P, .7, H - .4, .9, body); for (const s of [-1, 1]) { o.pane([[s * a * .5 - 1.1, 2.7, b + .03], [s * a * .5 + 1.1, 2.7, b + .03], [s * a * .5 + 1.1, 3.15, b + .03], [s * a * .5 - 1.1, 3.15, b + .03]], [0, 0, 1]); const x = s * a * .45; poly(o.G, [[x - .6, .75, -b - .03], [x + .6, .75, -b - .03], [x + .6, 3, -b - .03], [x - .6, 3, -b - .03]], C.dark, [.3, .3], [0, 0, -1]); n.box(x + .95, 2, -b - .05, .35, .35, .06, s < 0 ? [.5, .02, .03] : C.blue); }
    o.box(a * .6, -d, -b - 1, .9, H + .6 + d, .5, C.white); o.S.push({ P: rect(a * .6 - .45, a * .6 + .45, -b - 1.25, -b - .75), y0: 0, y1: H + .6 }); ramp(o, n, -a - 2, a * .5, -b, .7, d);
  },
  // snack shop: a metal box on a foot that narrows, closed below, a ribbon of glass above, a broad roof with a band for the sign
  store(o, n, a, b, d, v) {
    const two = v === 'two', P = rect(-a, a, -b, b), body = two || v === 'white' ? C.white : C.steel, y = .9, H = y + 3.3; o.S.push({ P, y0: 0, y1: two ? H + 3.2 : H });
    taper(o, grow(P, -1.1), -d, P, y, C.grey); o.storey(P, y, H, body, { g: [1, 2.9], bay: 2.1, gap: .12, solid: false }); ribs(n, P, y, y + 1, .5, body); o.door(-a * .15, -b, y, 2.4);
    if (two) { const Q = rect(-a + .1, a * .3, -b + 1.5, b - .6), y2 = H + .25; o.plate(P, H, .25, .2, C.white, C.conc); o.strip(P, y2, y2 + .9, C.white); o.curtain(Q, y2, y2 + 2.8, C.grey, { solid: false }); o.storey(rect(a * .3, a, -b, b), y2, y2 + 2.8, C.white, { g: [1, 2.3], solid: false }); for (const x of [-a + .2, -a * .35]) for (const z of [-b + .2, b - .2]) o.post(x, y2, y2 + 2.8, z, C.white); o.plate(P, y2 + 2.8, .35, .5, C.white, C.grey); n.box(a * .6, y2 + 3.1, 0, 2, .9, 1.2, C.grey); }
    else { o.plate(P, H, .3, 1, C.pale, { brown: C.brown, blue: C.blue }[v] || C.grey); n.box(a * .5, H + .3, b * .2, 2.2, .9, 1.2, C.grey); n.box(-a * .55, H + .3, b * .5, .5, 1.6, .5, C.steel); }
    const s = two ? H - .55 : H + .1; poly(o.G, [[-a * .8, s, -b - 1.05], [a * .5, s, -b - 1.05], [a * .5, s + .85, -b - 1.3], [-a * .8, s + .85, -b - 1.3]], C.blue, SIGN, [0, 0, -1]); poly(o.G, [[-a * .8, s + .3, -b - 1.17], [-a * .2, s + .3, -b - 1.17], [-a * .2, s + .55, -b - 1.25], [-a * .8, s + .55, -b - 1.25]], C.white, SIGN, [0, 0, -1]);
    ramp(o, n, a + 2.5, -a * .15 + 1.3, -b, y, d, -a * .15 - 1.4); for (const k of [-.55, .05, .6]) { table(n, a * k, b + 2.4); }
  },
  // low shop or cafe at ground level, glazed front; gable: green roof
  cafe(o, n, a, b, d, v) {
    const P = rect(-a, a, -b, b), H = 3.5; o.strip(P, -d, 0, C.conc); o.S.push({ P, y0: -d, y1: H }); o.strip(P, 0, H, C.white); ribs(n, P, 0, H, .6, C.white); o.curtain(rect(-a * .7, a * .9, -b - .05, b), .1, H - .4, C.grey, { solid: false, only: q => q[2] < 0, bay: 1.9 });
    if (v === 'green') gable(o, grow(P, .5), H, 1.1, C.green); else o.plate(P, H, .45, .9, C.white, v === 'blue' ? C.blue : C.steel);
    if (v === 'blue') for (const x of [-.25, .1, .45, .8]) o.box(a * x, 0, -b - .25, .18, H - .3, .3, C.yellow); n.box(a * .3, H - .5, -b - .2, a * .9, .5, .2, v === 'green' ? C.pale : C.dark, SIGN); o.door(-a * .2, -b - .05); for (const k of [-.5, .3]) { table(n, a * k, -b - 3); }
  },
  // information centre of two storeys: pale siding, small square windows, tall teal glass at one end, dark roof that hangs over
  office(o, n, a, b, d, v) {
    const P = rect(-a, a * .72, -b, b), E = rect(a * .72, a, -b + .2, b - .2), H = 6.9; o.S.push({ P: rect(-a, a, -b, b), y0: -d, y1: H }); o.strip(P, -d, .01, C.conc); o.strip(E, -d, .01, C.conc);
    if (v === 'teal') { o.storey(P, 0, 3.3, C.red, { g: [1, 2.5], bay: 3.4, gap: .8, solid: false }); o.curtain(P, 3.3, H, C.grey, { tint: [.04, .17, .13], solid: false, bay: 1.7 }); }
    else { const g = { g: [1.25, 2.1], bay: 3.1, gap: 2.1, solid: false }; o.storey(P, 0, 3.4, C.pale, g); o.storey(P, 3.4, H, v === 'ribbon' ? C.grey : C.pale, v === 'ribbon' ? { g: [.9, 2.5], bay: 2.3, gap: .4, solid: false } : g); for (let y = .35; y < H - .1; y += .35) n.strip(grow(P, .015), y, y + .05, C.grey); }
    o.curtain(E, 0, H, C.grey, { tint: [.03, .15, .14], bay: 1.6, g: [.1, H - .2], solid: false }); for (const y of [2.2, 4.4]) n.strip(grow(E, .05), y, y + .08, C.grey);
    o.plate(rect(-a - .6, a + 1.4, -b - .3, b + .3), H, .45, .7, v === 'brown' ? C.brown : C.dark, v === 'brown' ? C.brown : C.grey); for (const z of [-b, b]) o.post(a + 1.5, -d, H, z, C.steel, .22); for (const z of [-b, b]) o.S.push({ P: rect(a + 1.35, a + 1.65, z - .15, z + .15), y0: 0, y1: H });
    o.door(a * .3, -b, 0, 2.6, C.grey); o.box(a * .3, 2.8, -b - .8, 4, .2, 1.7, C.dark); poles(o, n, -a * .6, -b - 2.6);
  },
  // white panels with stripes at the foot, a grey end
  panels(o, n, a, b, d) {
    const P = rect(-a * .6, a, -b, b), Q = rect(-a, -a * .6, -b - .15, b + .15), H = 7.6; o.S.push({ P: rect(-a, a, -b, b), y0: -d, y1: H }); o.strip(rect(-a, a, -b, b), -d, .01, C.conc); o.strip(P, 0, H, C.white); o.lid(P, H, C.conc); o.strip(Q, 0, H + .3, C.grey); o.lid(Q, H + .3, C.conc);
    for (const s of [-1, 1]) { const z = s * (b + .03), r = (x0, x1, y0, y1, c) => poly(o.G, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, PAINT, [0, 0, s]), m = max(3, round(a * .7)); for (let k = 0; k < m; k++) { const x = -a * .5 + a * 1.45 * k / m; r(x, x + .45, .1, 3.2, [C.blue, C.orange, C.teal][k % 3]); o.pane([[x + .7, 1.1, z], [x + 1.7, 1.1, z], [x + 1.7, 2.5, z], [x + .7, 2.5, z]], [0, 0, s]); o.pane([[x + .5, 5, z], [x + 1.3, 5, z], [x + 1.3, 6.2, z], [x + .5, 6.2, z]], [0, 0, s]); } }
    for (const y of [3.3, 5.4]) n.strip(grow(P, .02), y, y + .04, C.grey); o.door(a * .1, -b, 0, 2.6, C.grey); n.box(a * .1, 2.9, -b - .7, 3.6, .15, 1.4, C.grey); n.box(a * .5, H, 0, 2.4, 1, 1.4, C.grey);
  },
  // white corrugated box with narrow upright windows; v = stilts: over a car park
  ribbed(o, n, a, b, d, v) {
    const up = v === 'stilts' ? 2.9 : 0, P = rect(-a, a, -b, b), H = up + 6.6; o.storey(P, up, H, C.white, { g: null }); if (up) o.lid(P, up, C.conc, PAINT, -1); else o.strip(P, -d, .01, C.conc);
    ribs(n, P, up, H, .7, C.white); o.plate(P, H, .2, .08, C.white, C.conc); o.edges(P, (p, q, l, m) => { const k = max(1, round(l / 4.2)); for (let i = 0; i < k; i++) for (const [e, y0, y1] of [[.2, .5, 2.9], [.55, 3.5, 6.2]]) { const s = l * (i + e) / k, at = (t, y) => [p[0] + (q[0] - p[0]) * t / l + m[0] * .04, up + y, p[1] + (q[1] - p[1]) * t / l + m[2] * .04]; o.pane([at(s, y0), at(s + .8, y0), at(s + .8, y1), at(s, y1)], m, [.03, .15, .14]); } });
    if (up) for (const x of [-.9, -.3, .3, .9]) for (const z of [-.85, .85]) { o.box(a * x, -d, b * z, .5, up + d, .5, C.cream); o.S.push({ P: rect(a * x - .25, a * x + .25, b * z - .25, b * z + .25), y0: 0, y1: up }); } else o.door(a * .3, -b, 0, 2.6, C.grey);
    if (up) { o.storey(rect(-a * .25, a * .25, -b * .3, b * .5), -d, up, C.pale, { g: null }); o.door(0, -b * .3, 0, 1.8); } else poles(o, n, -a * .5, -b - 2.6);
  },
  // grey panels raised on posts under a green vault
  vault(o, n, a, b, d) {
    const P = rect(-a, a, -b, b), y = 1, H = 4.3, m = 6, Y = z => H + .9 * (1 - (z / (b + .5)) ** 2); o.strip(grow(P, -.3), -d, y, C.black); o.storey(P, y, H, C.pale, { g: [1, 2.3], bay: 3.3, gap: 1.8, solid: false }); o.S.push({ P, y0: 0, y1: H + .6 }); o.lid(P, y, C.grey, PAINT, -1);
    grid(o.G, [-a - .4, a + .4].map(x => Array.from({ length: m + 1 }, (_, k) => { const z = (b + .5) * (2 * k / m - 1); return [x, Y(z), z]; })), [C.green, PAINT], [0, -20, 0]); for (const s of [-1, 1]) poly(o.G, [...Array.from({ length: m + 1 }, (_, k) => { const z = (b + .5) * (2 * k / m - 1); return [s * (a + .02), Y(z), z]; })], C.pale, PAINT, [s, 0, 0]);
    for (let x = -a; x <= a; x += .8) n.box(x, H + .88, 0, .04, .1, b, C.green); o.door(-a * .2, -b, y, 1.6); ramp(o, n, a + 1, -a * .2 + 1, -b, y, d, -a * .2 - 1.2); poles(o, n, a * .55, -b - 3);
  },
  // one storey round an open court
  court(o, n, a, b, d) {
    const w = min(a, b) * .48, H = 4; for (const [x0, x1, z0, z1] of [[-a, a, -b, -b + w], [-a, a, b - w, b], [-a, -a + w, -b + w, b - w], [a - w, a, -b + w, b - w]]) { const P = rect(x0, x1, z0, z1); o.storey(P, -d, H, C.pale, { g: [1 + d, 2.8 + d], bay: 2.6, gap: .9 }); o.plate(P, H, .35, .25, C.grey, C.steel); }
    o.door(0, -b, 0, 3, C.grey); n.box(0, 3, -b - .9, 5, .2, 1.8, C.grey); poles(o, n, a * .5, -b - 2.6); for (let y = .6; y < H; y += .6) n.strip(grow(rect(-a, a, -b, b), .015), y, y + .05, C.grey);
  },
  // police post raised on posts, blue band, deck and stairs of red timber
  police(o, n, a, b, d, v) {
    const P = rect(-a, a, -b, b), y = 1.4, H = y + 3.2, w = v === 'white' ? C.white : C.cream, r = v === 'white' ? C.ice : C.red; o.S.push({ P, y0: 0, y1: H }); for (const x of [-.9, -.3, .3, .9]) for (const z of [-.85, .85]) o.box(a * x, -d, b * z, .4, y + d, .4, C.conc); o.lid(P, y, C.conc, PAINT, -1);
    o.storey(P, y, H, w, { g: [1, 2.2], bay: 3.2, gap: 1.6, solid: false }); o.plate(P, H, .6, .3, v === 'white' ? C.white : C.cream, v === 'white' ? C.pale : C.brown); for (let q = y + .25; q < H; q += .3) n.strip(grow(P, .015), q, q + .04, v === 'white' ? C.pale : C.wood); o.box(0, H - .1, -b - .38, a * .9, .9, .12, C.blue, SIGN); o.door(a * .1, -b, y, 1.8);
    const z = -b - 1.8; o.box(0, y - .2, -b - .9, a * 1.3, .2, 1.8, r); o.S.push({ P: rect(-a * .65, a * .65, z, -b), y0: 0, y1: y }); const m = 7; for (let k = 0; k < m; k++) o.box(-a * .65 - .15 - .3 * k, -d, -b - .9, .3, y - (k + 1) * y / (m + 1) + d, 1.5, r); o.S.push({ P: rect(-a * .65 - .3 * m, -a * .65, z, -b), y0: -d, y1: y, rise: [-a * .65 - .3 * m, 0, -a * .65, y] });
    rail(n, [[-a * .65, y, z + .05], [a * .65, y, z + .05], [a * .65, y, -b]], r); rail(n, [[-a * .65 - .3 * m, 0, z + .1], [-a * .65, y, z + .1]], r);
  },
  // concrete deck on round columns with a closed room and a stair below: people walk under it
  hall(o, n, a, b, d) {
    const P = rect(-a, a, -b, b), y = 3.7; o.plate(P, y, .6, .01, C.conc, C.conc); o.lid(P, y, C.conc, PAINT, -1); o.S.push({ P, y0: y + .1, y1: y + .6 }); const nx = max(2, round(2 * a / 7)), nz = max(1, round(2 * b / 7));
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = -a + 1 + (2 * a - 2) * i / nx, z = -b + 1 + (2 * b - 2) * k / nz; o.strip(oval(.32, .32, 7, x, z), -d, y, C.pale); o.S.push({ P: oval(.32, .32, 6, x, z), y0: 0, y1: y }); }
    const Q = rect(a * .2, a * .75, -b * .35, b * .6); o.storey(Q, -d, y, C.white, { g: [1 + d, 2.3 + d], bay: 3, gap: 1.2 }); o.door(a * .45, -b * .35, 0, 1.8, C.grey); rail(n, [...grow(P, -.2), grow(P, -.2)[0]].map(p => [p[0], y + .6, p[1]]), C.steel);
    for (let k = 0; k < 12; k++) n.box(-a * .55 + k * .3, k * y / 12, 0, .34, .12, 2.2, C.conc);
  },
  // plain building; v = roof colour
  block(o, n, a, b, d, v, f = 1) {
    const P = rect(-a, a, -b, b), H = 3.5 * f; o.storey(P, -d, H, C.pale, { g: null }); for (let k = 0; k < f; k++) o.storey(P, k * 3.5, k * 3.5 + 3.5, C.pale, { g: [1, 2.5], bay: 3, gap: 1.3, solid: false }); o.plate(P, H, .3, .35, C.grey, C[v] || C.steel); o.door(-a * .2, -b, 0, 2, C.grey); n.box(a * .4, H + .3, 0, 1.8, .9, 1.1, C.grey); for (let y = .7; y < H; y += .7) n.strip(grow(P, .015), y, y + .04, C.grey);
  },
  // building or shed under a gable; v: colour of the roof
  gable(o, n, a, b, d, v) { const P = rect(-a, a, -b, b), H = b > 3 ? 3.3 : 2.4; o.storey(P, -d, H, C.cream, { g: [.95 + d, 1.9 + d], bay: 3.4, gap: 2.1 }); gable(o, grow(P, .3), H, min(1.6, b * .34), C[v] || C.brown, P); for (let y = .2; y < H; y += .22) n.strip(grow(P, .012), y, y + .03, C.wood); o.door(a * .3, -b, 0, 1, C.brown); n.box(-a * .4, .3, -b - .25, .8, .6, .35, C.white); },
  // steel container
  box(o, n, a, b, d, v) { const P = rect(-a, a, -b, b), c = C[v] || [C.white, C.pale, C.steel, C.ice][round(o.rand() * 3.9 - .45)] || C.white, H = 2.6; o.strip(grow(P, -.1), -d, .15, C.black); o.S.push({ P, y0: 0, y1: H }); o.strip(P, .15, H, c); o.lid(P, H, c); ribs(n, P, .2, H - .1, .35, c); if (a > 1.6) o.pane([[-a * .5, 1.1, -b - .03], [-a * .5 + 1.2, 1.1, -b - .03], [-a * .5 + 1.2, 2, -b - .03], [-a * .5, 2, -b - .03]], [0, 0, -1]); poly(o.G, [[a * .35, .2, -b - .03], [a * .35 + .9, .2, -b - .03], [a * .35 + .9, 2.2, -b - .03], [a * .35, 2.2, -b - .03]], C.grey, PAINT, [0, 0, -1]); },
  // shed of grey canvas
  barn(o, n, a, b, d) { const P = rect(-a, a, -b, b); o.storey(P, -d, 2.6, C.grey, { g: null }); gable(o, P, 2.6, min(1.7, b * .5), C.steel, P, C.grey); for (let x = -a; x <= a + .1; x += 2.5) n.box(x, 0, -b - .02, .08, 2.6, .05, C.dark); },
  // tent of a camp site; v = small: a tent for two
  tent(o, n, a, b, d, v) {
    const small = v === 'small', w = small ? .5 : 1.7, H = small ? 1.9 : 3.3, c = small ? [C.cream, C.sheet, C.wood, C.green][round(o.rand() * 2.9)] : C.sheet; o.S.push({ P: rect(-a, a, -b, b), y0: 0, y1: small ? 1.3 : 2.4 }); if (!small) { o.box(0, -d, 0, 2 * a + 1, d + .18, 2 * b + 1, C.wood, DECK); }
    for (const s of [-1, 1]) { poly(o.G, [[-a, 0, s * b], [a, 0, s * b], [a, w, s * b * .94], [-a, w, s * b * .94]], c, MEMBRANE, [0, 0, s]); poly(o.G, [[-a - .2, w, s * b * 1.02], [a + .2, w, s * b * 1.02], [a + .1, H, 0], [-a - .1, H, 0]], c, MEMBRANE, [0, 1, s]); poly(o.G, [[s * a, 0, -b], [s * a, 0, b], [s * a, w, b * .94], [s * a, H - .05, 0], [s * a, w, -b * .94]], c, MEMBRANE, [s, 0, 0]); n.box(s * (a + .02), 0, 0, .04, min(2, H * .7), .9, C.dark); }
  },
  // arched sheet of white membrane on two pairs of posts
  shell(o, n, a, b, d) {
    sheet(o, a, b, (s, t) => 3.05 + .75 * (1 - s * s) - .3 * t * t); for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * a * .86, z = t * b * .5; leg(o, d, x, z * .25, 1.9, .11); tube(o.G, [[x, 1.8, z * .25], [x * .97, 2.6, z * .55], [x * .86, 3.15, z]], .06, C.white); n.box(0, 3.05 + .7, t * b * .5, a * 1.1, .06, .06, C.white, STEEL); }
    for (const s of [-1, 1]) bench(n, s * a * .45, 0);
  },
  // flat white disc on one trunk with curved arms
  disc(o, n, a, b, d) { const r = (a + b) / 2, P = oval(r, r, 14), y = 3.7; o.strip(P, y, y + .22, C.white); o.lid(P, y + .2, C.sheet, MEMBRANE); o.lid(P, y + .02, C.sheet, MEMBRANE, -1); leg(o, d, 0, 0, y, .17); for (let k = 0; k < 4; k++) { const w = k * PI / 2 + .4, q = e => [cos(w) * e * r, sin(w) * e * r]; tube(n.G, [[0, 2, 0], [q(.2)[0], 2.7, q(.2)[1]], [q(.45)[0], 3.3, q(.45)[1]], [q(.85)[0], y, q(.85)[1]]], .05, C.white); } bench(n, 0, .9); },
  // five petals that open outwards
  flower(o, n, a, b, d) {
    const R = (a + b) / 2; for (let k = 0; k < 5; k++) { const w = k / 5 * 2 * PI + .3, c = cos(w), s = sin(w), Q = (e, t) => { const r = R * (.16 + .84 * e), m = R * .4 * sin(min(1, .15 + e * .85) * PI * .92 + .2) * t; return [c * r - s * m, 3 + 1.5 * e + .45 * t * t, s * r + c * m]; }; grid(o.G, [0, .25, .5, .75, 1].map(e => [-1, -.5, 0, .5, 1].map(t => Q(e, t))), [C.sheet, MEMBRANE], [0, -30, 0]); for (const t of [-1, 1]) { const p = Q(.45, t * .55); leg(o, d, p[0] * .8, p[2] * .8, 2.3, .09); tube(o.G, [[p[0] * .8, 2.2, p[2] * .8], [p[0], p[1], p[2]]], .06, C.white); } n.box(c * R * .55, 0, s * R * .55, 1.5, .44, .5, C.dark); }
  },
  // tensile roofs with a peak each, on thin posts at the corners
  peak(o, n, a, b, d) {
    const m = max(1, round(a / b)), w = a / m; for (let k = 0; k < m; k++) { const x = -a + w * (2 * k + 1); sheet(o, w, b, (s, t) => { const r = min(1, hypot(s, t)); return 2.75 + 1.6 * (1 - r) ** 1.5 - .12 * (1 - s * s * t * t); }, x, 6, 6); n.box(x, 4.2, 0, .1, .5, .1, C.white, STEEL); }
    for (let k = 0; k <= m; k++) for (const t of [-1, 1]) leg(o, d, -a + 2 * w * k + (k ? k === m ? -.1 : 0 : .1), t * (b - .1), 2.75, .06); bench(n, 0, 0);
  },
  // small sun shades on one pole
  parasol(o, n, a, b, d) { const r = (a + b) / 2; leg(o, d, 0, 0, 2.9, .05); o.cone(0, 2.35, 0, r * 1.15, .7, C.sheet, 6); bench(n, 0, .8); },
  // long roof of vaults side by side; v = peaks: of peaks
  row(o, n, a, b, d, v) {
    const m = max(2, round(2 * a / (v === 'peaks' ? 4.8 : 4.2))), w = a / m; for (let k = 0; k < m; k++) { const x = -a + w * (2 * k + 1); if (v === 'peaks') sheet(o, w, b, (s, t) => 2.8 + 1.5 * (1 - min(1, hypot(s, t * .6))) ** 1.3 + .1 * t, x, 6, 2); else sheet(o, w, b, (s, t) => 2.7 + .95 * (1 - s * s) - .12 * t * t, x, 6, 2); if (k % 2) bench(n, x, b * .3); }
    for (let k = 0; k <= m; k++) for (const t of b > 1.6 ? [-1, 1] : [0]) leg(o, d, -a + 2 * w * k, t * (b - .25), 2.75, .07);
  },
  // leaning masts with sails between them
  masts(o, n, a, b, d) { const m = max(2, round(2 * a / 6)); for (let k = 0; k < m; k++) { const x = -a + 2 * a * (k + .5) / m; tube(o.G, [[x, -d, b * .7], [x + .3, 5, b * .2], [x + .5, 9.5, -b * .2]], .14, C.white); o.S.push({ P: rect(x - .2, x + .2, b * .7 - .2, b * .7 + .2), y0: 0, y1: 3 }); poly(o.G, [[x + .45, 8.2, -b * .1], [max(-a, x - a / m * .9), 2.6, -b], [x + .2, 2.9, b * .5]], C.sheet, MEMBRANE, [0, 1, -.4]); poly(o.G, [[x + .45, 8.2, -b * .1], [min(a, x + a / m * .9), 2.6, -b], [x + .2, 2.9, b * .5]], C.sheet, MEMBRANE, [0, 1, -.4]); } },
  // three cornered sail
  sail(o, n, a, b, d) { const Q = [[-a, 4.6, -b], [a, 3, -b * .2], [-a * .2, 3.4, b]]; grid(o.G, [0, .33, .66, 1].map(e => [0, .5, 1].map(t => { const p = Q[0].map((v, i) => v * (1 - e) + (Q[1][i] * (1 - t) + Q[2][i] * t) * e); p[1] -= .5 * e * (1 - e) * 2; return p; })), [C.sheet, MEMBRANE], [0, -30, 0]); for (const [x, y, z] of Q) leg(o, d, x, z, y + .25, .09); bench(n, 0, 0); },
  // closed hall of white membrane between tubes of air
  membrane(o, n, a, b, d) {
    const P = rect(-a, a, -b, b), m = max(2, round(a / 2.6)), w = a / m; o.S.push({ P, y0: -d, y1: 4.5 }); taper(o, grow(P, .01), -d, grow(P, .01), 3, C.sheet); for (let k = 0; k < m; k++) { const x = -a + w * (2 * k + 1); grid(o.G, [-1, -.5, .5, 1].map(s => Array.from({ length: 7 }, (_, q) => { const e = q / 6 * PI, r = 1 - .1 * s * s; return [x + s * w, 3 + 2.1 * sin(e) * r, -cos(e) * (b + .35) * r]; })), [C.sheet, MEMBRANE], [x, 2.6, 0]); }
    for (const s of [-1, 1]) poly(o.G, Array.from({ length: 7 }, (_, q) => [s * a, 3 + 1.9 * sin(q / 6 * PI), -cos(q / 6 * PI) * b]), C.sheet, MEMBRANE, [s, 0, 0]); o.door(0, -b - .02, 0, 2.4);
  },
  // ring shaped roof on posts
  ring(o, n, a, b, d) { const m = 24, y = 4; grid(o.G, Array.from({ length: m + 1 }, (_, k) => { const w = k / m * 2 * PI; return [.66, .83, 1].map(r => [a * r * cos(w), y + (r - .66) * 1.5 + .35 * sin(w), b * r * sin(w)]); }), [C.sheet, MEMBRANE], [0, -40, 0]); for (let k = 0; k < 12; k++) { const w = k / 12 * 2 * PI; leg(o, d, a * .83 * cos(w), b * .83 * sin(w), y + .2, .09); } },
  // frame of white pipes with a strip of roof
  pipes(o, n, a, b, d) { const m = max(2, round(a / 1.6)); for (let k = 0; k <= m; k++) { const x = -a + 2 * a * k / m; for (const t of [-1, 1]) leg(o, d, x, t * b * .9, 2.6, .07); tube(k % 2 ? n.G : o.G, Array.from({ length: 7 }, (_, q) => [x, 2.6 + 1.1 * sin(q / 6 * PI), -cos(q / 6 * PI) * b * .9]), .07, C.white); } for (const t of [-1, 1]) o.box(0, 2.55, t * b * .9, 2 * a, .12, .12, C.white, STEEL); sheet(o, a * .8, b * .55, (s, t) => 3.75 - .25 * t * t, 0, 1, 2); bench(n, 0, 0); },
  // dark posts under a flat roof; v = walk: grey covered way, wood: timber
  pergola(o, n, a, b, d, v) { const c = v === 'walk' ? C.grey : v === 'wood' ? C.wood : C.brown, y = 2.7, m = max(1, round(a * 2 / 4)); for (let k = 0; k <= m; k++) for (const t of [-1, 1]) leg(o, d, -a + .2 + (2 * a - .4) * k / m, t * (b - .2), y, .09, c); for (const t of [-1, 1]) o.box(0, y - .1, t * (b - .2), 2 * a, .22, .14, c); o.box(0, y + .12, 0, 2 * a + .5, .12, 2 * b + .5, c); if (v !== 'walk') { bench(n, 0, b * .35); for (let x = -a; x <= a; x += .7) n.box(x, y + .24, 0, .1, .12, 2 * b + .6, c); } },
};

// white membrane of half size a, b round x = cx; Y(s, t) its height, s and t from -1 to 1
function sheet(o, a, b, Y, cx = 0, ns = 6, nt = 4) { grid(o.G, Array.from({ length: ns + 1 }, (_, i) => { const s = 2 * i / ns - 1; return Array.from({ length: nt + 1 }, (_, j) => { const t = 2 * j / nt - 1; return [cx + s * a, Y(s, t), t * b]; }); }), [C.sheet, MEMBRANE], [cx, -40, 0]); }
function leg(o, d, x, z, y, r, col = C.white) { o.box(x, -d, z, 2 * r, y + d, 2 * r, col, STEEL); o.S.push({ P: rect(x - r, x + r, z - r, z + r), y0: -d, y1: y, thin: 1 }); }
const table = (n, x, z) => { n.parasol(x, 0, z, C.white); n.drum(x, .68, .72, z, .45, C.white); for (let k = 0; k < 4; k++) { const c = cos(k * PI / 2 + .6), s = sin(k * PI / 2 + .6); n.box(x + c * .85, 0, z + s * .85, .4, .44, .4, C.blue); n.box(x + c * 1.05, .44, z + s * 1.05, .36, .4, .08, C.blue); } };
const bench = (n, x, z) => { n.box(x, .38, z, 1.7, .07, .45, C.dark); for (const s of [-1, 1]) n.box(x + s * .7, 0, z, .07, .38, .4, C.dark); };
function taper(o, P, y0, Q, y1, col) { P.forEach((p, i) => { const k = (i + 1) % P.length, c = [p[0] + P[k][0], .01, p[1] + P[k][1]]; poly(o.G, [[p[0], y0, p[1]], [P[k][0], y0, P[k][1]], [Q[k][0], y1, Q[k][1]], [Q[i][0], y1, Q[i][1]]], col, PAINT, c); }); }
function ribs(n, P, y0, y1, step, col) { n.edges(P, (p, q, l, m) => { const k = round(l / step); for (let i = 1; i < k; i++) { const x = p[0] + (q[0] - p[0]) * i / k + m[0] * .03, z = p[1] + (q[1] - p[1]) * i / k + m[2] * .03, u = (q[0] - p[0]) / l * .03, w = (q[1] - p[1]) / l * .03; poly(n.G, [[x - u, y0, z - w], [x + u, y0, z + w], [x + u, y1, z + w], [x - u, y1, z - w]], col.map(c => c * .68), PAINT, m); } }); }
function gable(o, P, y, h, col, W = P, wall = C.cream) { const [[x0, z0], , [x1, z1]] = P; for (const s of [-1, 1]) { const z = s < 0 ? z0 : z1; poly(o.G, [[x0, y - .1, z], [x1, y - .1, z], [x1, y + h, 0], [x0, y + h, 0]], col, PAINT, [0, 1, s]); const x = s < 0 ? W[0][0] : W[2][0]; poly(o.G, [[x, y, W[0][1]], [x, y, W[2][1]], [x, y + h - .12, 0]], wall, PAINT, [s, 0, 0]); } }
function rail(n, L, col) { for (const h of [.55, 1.02]) tube(n.G, L.map(p => [p[0], p[1] + h, p[2]]), .025, col, STEEL, 4); for (let k = 1; k < L.length; k++) { const p = L[k - 1], q = L[k], m = max(1, round(hypot(q[0] - p[0], q[2] - p[2]) / 1.5)); for (let i = k > 1 ? 1 : 0; i <= m; i++) n.box(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m, p[2] + (q[2] - p[2]) * i / m, .05, 1.02, .05, col, STEEL); } }
// ramp along the wall z from x0 on the ground to x1 at height y, then a landing as far as x2
function ramp(o, n, x0, x1, z, y, d, x2 = x1 + Math.sign(x1 - x0) * 1.6) {
  const w = 1.5, z0 = z - w, lo = min(x1, x2), hi = max(x1, x2); poly(o.G, [[x0, .01, z0], [x0, .01, z], [x1, y, z], [x1, y, z0]], C.grey, DECK, [0, 1, 0]); poly(o.G, [[x0, -d, z0], [x0, .01, z0], [x1, y, z0], [x1, -d, z0]], C.conc, DECK, [0, 0, -1]); o.box((lo + hi) / 2, -d, (z0 + z) / 2, hi - lo, y + d, w, C.grey, DECK);
  o.S.push({ P: rect(min(x0, x1), max(x0, x1), z0, z), y0: -d, y1: y, rise: [x0, 0, x1, y] }, { P: rect(lo, hi, z0, z), y0: -d, y1: y }); rail(n, [[x0, 0, z0 + .06], [x1, y, z0 + .06], [x2, y, z0 + .06]], C.steel);
}
function poles(o, n, x, z) { for (let k = 0; k < 3; k++) tube(n.G, [[x + k * 1.3, 0, z], [x + k * 1.3, 8, z]], .05, C.steel, STEEL, 5); }

/** Shape of a row of public/data/hangang-park-houses.json: { G: far kit, N: near kit, S: [{ P, y0, y1, rise, thin }] outlines that stop people } */
export function shape(h) { const o = maker(h), n = maker(h); KINDS[h.kind](o, n, h.a, h.b, h.drop, h.v, h.f); return { G: o.G, N: n.G, S: o.S }; }
