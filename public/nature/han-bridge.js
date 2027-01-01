// Close up fittings of the road bridges over the Han: kerb, gutter and drain grates of the footways, the lower rails of the parapet, the raised railing
//   of Mapo Bridge, SOS lifeline telephones and life rings, joint cover plates, and on the river piers inspection platforms, ladders, number plates,
//   foot fenders, water gauges and the navigation boards over one span. What tells single bridges apart: the fountain pipe of Banpo, the glass
//   lounge under Gwangjin, and shelters at the bus stops that lie on a bridge.
// Axes and elevations come from the live deck profiles via env.hanDecks.
//   The bus shelters, Dongjak lookouts and south bank fittings reach beyond the water,
//   and nothing on the railway bridges. The stones with the bridge names are in public/props-ext/sign-extras.js.
// Facts: bridges with lifeline telephones: Lifeline Korea, lifeline.or.kr/business/sos.php (Haengju and Soyang 1 lie outside this map, the Jamsil railway
//   bridge has no footway here). About four a bridge, two a side, green and white, near a third and two thirds of Mapo, wording of its board: Hankyung
//   2025-03-17. Mapo railing: one metre added on the old one, bent inwards, wires 20 cm apart, rollers on top: Safe Times 2016-09.
// Banpo fountain: 380 nozzles over 570 m on each side (ko.wikipedia.org/wiki/반포대교): one every 3 m. The place of the 570 m is an estimate, so are pipe and
//   brackets. The water (han-river.js) comes out over the same stretch.
// Gwangjin Bridge 8th Street: glazed on all sides, glass floor, 365.75 m2, under the eighth pier (hangang.seoul.go.kr), oval (jnnews.co.kr 6435), just above
//   the water (mediahub.seoul.go.kr/archives/2013817). Spot and outline follow its mapped footprint, which it hides. Heights, stairs and frame estimated.
// Bus stops on the bridges: OpenStreetMap via Overture (scripts/nature/han-bridge.mjs); the shelter is a plain design of our own.
// Estimated: every other size, colour and spot, the shape of the telephone, the kerb, pier numbers, the choice of the navigation span and its boards.
export const id = 'han-bridge', R = 200, FINE = 40;
import { arrowShapes, LENGTH } from '../traffic-ext/lane-arrows.js';
import { mapoPath } from '../app-ext/mapo-bridge.js';
import { hash, mix, tint } from './kit.js';
import { pierStations, haunchAt, mapoPiers, JET, ARCH_FOOT, dongjakBank, dongjakOutline } from '../app-ext/han-parts.js'; // the same piers as the bridges themselves
const { abs, hypot, atan2, round, max, min, floor, ceil, cos, sin, sqrt, PI } = Math;

const WATER = 3.55, SEG = 40; // river surface of the game, length of one footway site
const RAIL = [1, 6, 10, 20], LINE = [2, 4, 5, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 19, 21, 22, 23], WALK = [...LINE, 3], PLAIN = { 5: 'I', 9: 'P', 21: 'P', 25: 'P', 26: 'P' };
const GAUGE = [11, 18, 23, 26]; // bridges at or beside a gauging station of the Han River Flood Control Office, the pier is a guess
const EXIT = { 3: [[1160, 1175], [1037, 1193]], 14: [[344, 450, 734, 762], [241, 292, 690, 786]], 15: [[156, 191], [51, 82]], 16: [[180, 212, 694, 728], [180, 214, 686, 722]], 17: [[751, 790], [724, 783]], 11: [[410, 560], [410, 560]] }; // ramps [side -1, side +1], and the turns on Nodeul
const POD = { bi: 23, s: 564.7, l: 3.15, a: 8.9, c: 11.2 }; // lounge under Gwangjin Bridge: middle of its footprint, half sizes along and across the bridge
const run = (a, z, d, o = []) => { for (let s = a; s < z; s += d) o.push(s); return o; };

export function bridges({ profiles, deckYAt, offsetAt, mapoEdge }) {
  return profiles.map(({ w, x1: x, z1: z, ux, uz, sw0: w0, sw1: w1, decks: [U, L], curve }, bi) => {
    const y = s => deckYAt(U, s), off = s => offsetAt(curve, s);
    const edge = U.mapo ? (s, e) => mapoEdge(s, e, true) : U.bays ? (s, e) => offsetAt(U.bays[+(e>0)].edge, s) : () => w / 2;
    const pt = (s, l) => { l += off(s); return [x + ux * s - uz * l, z + uz * s + ux * l]; };
    const at = pierStations(bi, U);
    const low = bi === 18, pw = low ? 15 : w * (bi === 11 ? .86 : bi === 16 ? .87 : .72), under = low ? s => deckYAt(L, s) - L.t : s => bi === 4 && s >= 124 ? WATER + ARCH_FOOT : y(s) - U.t - (bi === 16 ? 10.4 : haunchAt(bi, s));
    const road = U.mapo ? mapoPath.road(w0) : bi === 9 ? 7.2 : U.bays ? w / 2 - 2.45 : w * 5 / 12;
    const centre = U.mapo ? (s, e) => mapoPiers.centre(mapoEdge, s, e) : null;
    const piers = RAIL.includes(bi) || bi === 13 ? [] : at.filter(U.mapo ? mapoPiers.wet : s => s > w0 + 15 && s < w1 - 15);
    const joints = U.mapo ? mapoPiers.joints.map(s => s + mapoPiers.jointLength / 2) : at.filter((s, i) => i % 3 === 0);
    let ship = -1, bd = 1e9; for (let i = 0; i + 1 < piers.length; i++) { const d = abs((piers[i] + piers[i + 1]) / 2 - (w0 + w1) / 2); if (d < bd) { bd = d; ship = i; } }
    // stations of the arch hangers and stays that come down through the footway, to keep telephones and rings clear of them
    const m = (U.sa + U.sb) / 2, arcs = bi === 5 ? [[565, 720, 7.75]] : bi === 11 ? run(16, 400, 64).map(s => [s, s + 64, 12.8]) : [];
    const busy = s => bi === POD.bi && abs(s - POD.s + 4.7) < 2 || arcs.some(([p, q, d]) => { return s > p - 1 && s < q + 1 && (s < p + 8 || s > q - 8 || abs(s - p - d * round((s - p) / d)) < .75); });
    const clear = (s, parts) => { for (let i = 0; i < 60 && parts.some(o => busy(s + o)); i++) s += .5; return s; };
    const brk = [...(U.grade || []), ...(curve || []), [U.sa], [U.sb]].map(p => p[0]);
    if (U.bays) for (const r of U.bays) for (const [s] of r.edge) brk.push(s);
    return { bi, clear, busy, bays: U.bays, hw: w / 2, ux, uz, w0, w1, y, off, pt, edge, pw, under, road, piers, ship, centre, joints, brk, twin: w >= 26 || bi === 11 || low, sA: U.sA, sB: U.sB };
  });
}

export async function load(env) {
  const { stops, pod, arrows = [] } = await env.json('nature/han-bridge.json'), B = bridges(env.hanDecks()), all = [], bay = run(-2.4, 2.5, .6);
  for (const [bi, s0, e, name] of stops) { const b = B[bi], s = b.clear(s0 + .3, bay), [x, z] = b.pt(s, e * b.edge(s,e)); all.push({ k: `s${bi}-${s0}${e > 0 ? 'b' : 'a'}`, x, z, r: 4, b, s, e, name }); }
  { const b = B[POD.bi], [x, z] = b.pt(POD.s, POD.l); all.push({ k: 'g', x, z, r: 14, b, s: POD.s, name: pod }); }
  // Each mark touches one deck only. The ordinary road painter skips
  // the Han, where its triangle grid only sees streets below the deck.
  for (const [bi, rows] of arrows) {
    const b = B[bi];
    for (let i=0; i<rows.length;) {
      const start = i, s0 = rows[i++][0];
      while (i<rows.length && rows[i][0]-s0<=64) i++;
      const [x,z] = b.pt((s0+rows[i-1][0])/2,0);
      all.push({ k: `a${bi}-${start}`, x, z, r: 42, b, rows: rows.slice(start,i) });
    }
  }
  for (const b of B) {
    if (b.bays) {
      // The shapes are in the permanent bridge mesh. Only the solids
      // need to enter and leave the local walking grid.
      const [x,z] = b.pt(21,0);
      all.push({ k: 'b12', x, z, r: 65, b });
      all.push({ k: 'h12', x: 134.6, z: 6730.9, r: 14, b });
    }
    if (b.bays) for (const e of [-1,1]) {
      const [s] = b.bays[+(e>0)].cafe, mid = (s-9)*.5, [x,z] = b.pt(mid,e*b.edge(mid,e));
      all.push({ k: e < 0 ? 'c12a' : 'c12b', x, z, r: 36, b, s, e });
      const [u,v]=b.pt(20,27*e);
      all.push({ k: e<0 ? 'd12a' : 'd12b', x:u, z:v, r:65, b, e });
    }
    if (b.bi === 13) for (const e of [1, -1]) for (let i = 0, n = round((JET[1] - JET[0]) / 30); i < n; i++) { const s = JET[0] + 30 * (i + .5), [x, z] = b.pt(s, e * b.hw); all.push({ k: `f${e > 0 ? 'b' : 'a'}${i}`, x, z, r: 15, b, s, e }); }
    if (WALK.includes(b.bi)) {
      const n = floor((b.w1 - b.w0) / SEG), T = b.w1 - b.w0, spots = e => [.34, .68].map((f, i) => b.clear(round(b.w0 + T * (f + .03 * (hash(b.bi, i, e + 2) - .5))) + .3, [0, -.95 * e, 3.2]));
      for (const e of [1, -1]) {
        const tel = LINE.includes(b.bi) ? spots(e) : [], bus = stops.filter(q => q[0] === b.bi && q[2] === e).map(q => q[1]), ring = [...tel.map(s => s + 3.2), b.clear(round(b.w0 + T * .51), [0])].filter(s => bus.every(q => abs(s - q) > 9));
        for (let i = 0; i < n; i++) { const s = b.w0 + SEG * (i + .5), own = v => floor((v - b.w0) / SEG) === i, [x, z] = b.pt(s, e * b.edge(s, e)); all.push({ k: `w${b.bi}-${e > 0 ? 'b' : 'a'}${i}`, x, z, r: SEG / 2, b, s, e, tel: tel.filter(own), ring: ring.filter(own) }); }
      }
    }
    if (b.bi !== 18) b.piers.forEach((s, i) => {
      // Each Mapo cap has its own footing. Keep only the nearby cap's fine
      // details in range when walking on the opposite side of the bridge.
      const key = `p${b.bi}-${i}`;
      if (b.centre) {
        const r = hypot(mapoPiers.capWidth / 2, 2.5);
        for (const side of [-1, 1]) {
          const [x, z] = b.pt(s, b.centre(s, side));
          all.push({ k: key + (side < 0 ? 'a' : ''), x, z, r, b, s, i, side });
        }
      } else {
        const [x, z] = b.pt(s, 0);
        all.push({ k: key, x, z, r: b.pw / 2, b, s, i });
      }
    });
    if (b.ship >= 0) { const s = (b.piers[b.ship] + b.piers[b.ship + 1]) / 2, [x, z] = b.pt(s, 0); all.push({ k: `n${b.bi}`, x, z, r: 30, b, s, half: (b.piers[b.ship + 1] - b.piers[b.ship]) / 2 }); }
  }
  const grid = new Map(); for (const s of all) { const k = floor(s.x / 400) + ',' + floor(s.z / 400); grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]); }
  return grid;
}
export function sites(grid, x, z, r) {
  const o = []; for (let i = floor((x - r) / 400); i <= floor((x + r) / 400); i++) for (let j = floor((z - r) / 400); j <= floor((z + r) / 400); j++) for (const s of grid.get(i + ',' + j) || []) if (hypot(s.x - x, s.z - z) < r) o.push(s);
  return o;
}

const STONE = [.6, .6, .585], STEEL = [.55, .575, .59], ZINC = [.5, .52, .53], DARK = [.13, .135, .14], WHITE = [.86, .87, .85], GREEN = [.05, .42, .25], RED = [.72, .1, .07], AMBER = [.8, .58, .08], BLACK = [.07, .07, .075];
// four sided length from a to b (local points, mostly along x) dz deep and dy high, foot at the points; back and underside on request
function beam(S, a, b, dy, dz, col, { back = true, under = false, top = true } = {}) {
  if (a[0] > b[0]) [a, b] = [b, a];
  const p = (q, y, z) => [q[0], q[1] + y, q[2] + z], h = dz / 2;
  if (top) S.quad(p(a, dy, h), p(b, dy, h), p(b, dy, -h), p(a, dy, -h), col);
  S.quad(p(a, 0, h), p(b, 0, h), p(b, dy, h), p(a, dy, h), col);
  if (back) S.quad(p(b, 0, -h), p(a, 0, -h), p(a, dy, -h), p(b, dy, -h), col);
  if (under) S.quad(p(a, 0, -h), p(b, 0, -h), p(b, 0, h), p(a, 0, h), col);
}
const flat = (S, x, y, z, w, d, col) => S.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], col);
const face = (S, x, y, z, w, h, col) => S.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], col);

// Something a walker on the footway bumps into: a square post of half width r from the deck y up. Whoever passes below the bridge is not stopped.
function block(out, x, y, z, r, h) { out.solid(x, z, r, y + h); const b = out.coll?.at(-1); if (b) b.low = y - .6; }

// Upright of the lifeline telephone: green cabinet, white hooded head with handset and two buttons, lit sign on top. Foot at 0, faces +z.
function phone(F, N) {
  F.box(0, 0, 0, .52, .06, .36, tint(STONE, .85)); F.box(0, .06, -.01, .44, 1.08, .26, GREEN, { taper: 1 });
  F.box(0, 1.14, -.1, .48, .74, .08, WHITE); // back of the head
  for (const e of [-1, 1]) F.box(e * .25, 1.1, .01, .03, .8, .3, GREEN);
  F.box(0, 1.1, .01, .47, .045, .3, tint(WHITE, .9), { bottom: true }); F.box(0, 1.88, .02, .56, .05, .36, GREEN, { bottom: true });
  F.mark(0, .55); F.box(0, 1.93, -.01, .5, .24, .14, WHITE); F.mark(); F.box(0, 2.17, -.01, .54, .035, .18, GREEN);
  N.box(-.12, 1.28, -.035, .1, .42, .05, tint(DARK, 1.3)); N.bar([-.12, 1.3, .02], [-.12, 1.66, .02], .021, .021, 6, BLACK, 2); // cradle and handset
  for (const y of [1.3, 1.62]) N.box(-.12, y, .015, .058, .07, .055, BLACK, { bottom: true });
  for (let i = 0, p = [-.12, 1.3, .02]; i < 4; i++) { const t = (i + 1) / 4, q = [-.12 + .13 * t, 1.3 - .09 * sin(t * PI), .03 - .06 * t]; N.bar(p, q, .007, .007, 4, BLACK); p = q; }
  for (const [y, c, g] of [[1.58, GREEN, .3], [1.4, RED, .4]]) { N.box(.1, y - .055, -.055, .16, .125, .02, [.7, .72, .72]); N.mark(0, g); N.bar([.1, y + .008, -.04], [.1, y + .008, -.01], .036, .031, 8, c, 1); N.mark(); }
  face(N, 0, .32, .1225, .3, .5, tint(WHITE, .93)); face(N, 0, .2, .1225, .3, .02, tint(WHITE, .8)); // printed panel on the cabinet door
  N.box(.17, .62, .125, .02, .09, .02, ZINC);
}
// Life ring on a white backboard between two posts, with a coil of throwing line.
function lifeRing(F, N) {
  for (const e of [-1, 1]) F.box(e * .43, 0, -.02, .05, 1.72, .05, ZINC);
  F.box(0, .74, -.03, .8, .86, .03, WHITE, { bottom: true }); F.box(0, 1.66, .06, .96, .03, .3, tint(ZINC, 1.1), { bottom: true });
  F.box(0, 1.6, -.005, .8, .06, .02, RED);
  const n = 14, at = (i, r, z) => [cos(i / n * 2 * PI) * r, 1.16 + sin(i / n * 2 * PI) * r, z];
  for (let i = 0; i < n; i++) { // flattened ring: outer, front, inner face
    const c = i % 7 < 1 ? WHITE : [.84, .2, .05], a = i, b = i + 1, S = N;
    S.quad(at(a, .345, .01), at(b, .345, .01), at(b, .34, .075), at(a, .34, .075), c); S.quad(at(a, .34, .075), at(b, .34, .075), at(b, .28, .11), at(a, .28, .11), c);
    S.quad(at(a, .28, .11), at(b, .28, .11), at(b, .215, .075), at(a, .215, .075), c); S.quad(at(a, .215, .075), at(b, .215, .075), at(b, .21, .01), at(a, .21, .01), tint(c, .8));
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, b = (i + 1) / 6 * 2 * PI, p = t => [cos(t) * .11, 1.16 + sin(t) * .13, .02]; N.bar(p(a), p(b), .022, .022, 4, [.75, .7, .5]); }
}

function* footway({ b, s: s0, e, tel, ring }, out) {
  const { bi, off, edge } = b, F = out.far, N = out.near, mapo = bi === 8;
  const nx = b.uz * e, nz = -b.ux * e, yaw = atan2(nx, nz);
  // Distances measured inwards from the outside of this carriageway.
  // On Mapo the two widths vary independently, including at telephone sites.
  const y = s => b.y(s) + (mapo ? mapoPath.walk : 0);
  const side = s => e * edge(s, e);
  const at = (s, v) => b.pt(s, side(s) - e * v);
  const [ox, oz] = at(s0, 0), Y = y(s0), O = off(s0) + side(s0);
  const P = (s, v, h = 0) => [-e * (s - s0), y(s) - Y + h, v - e * (off(s) + side(s) - O)];
  const a = s0 - SEG / 2, z = s0 + SEG / 2, ex = EXIT[bi]?.[e > 0 ? 1 : 0], open = s => !ex?.some((v, i) => !(i & 1) && s > v - 14 && s < ex[i + 1] + 14);
  const cuts = [...new Set([a, ...run(a + 5, z, 5), ...b.brk.filter(s => s > a && s < z), z])].sort((p, q) => p - q);
  const width = s => edge(s, e) - b.road;
  const paving = s => width(s) - (mapo ? mapoPath.centre + mapoPath.half : 0);
  N.at(ox, Y, oz, yaw);
  if (mapo) {
    // buildMapo already owns the barriers, kerb and inward-curved parapet.
    // Only the close-up roller follows the top rail (5 m survey intervals).
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s = cuts[i], q = cuts[i + 1];
      if (q - s > .2) N.bar(P(s + .02, .71, 2.355 - mapoPath.walk), P(q - .02, .71, 2.355 - mapoPath.walk), .046, .046, 6, tint([.66, .68, .68], .92 + .14 * hash(s * 3, e)));
    }
  } else {
    const K = b.hw - b.road + .02;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2, t = .93 + .12 * hash(p * 7, bi, e); if (!open(m)) continue;
      beam(N, P(p, K, -.02), P(q, K, -.02), .17, .17, tint(STONE, t)); // granite kerb
      N.mark(1); const g = [P(p, K + .1, .012), P(q, K + .1, .012), P(q, K + .42, .012), P(p, K + .42, .012)];
      N.quad(...(e > 0 ? [g[2], g[3], g[0], g[1]] : [g[3], g[2], g[1], g[0]]), tint(STONE, .62 * t)); N.mark();
    }
    // Two lower tubes beneath the main railing.
    const st = [a, ...b.brk.filter(s => s > a && s < z), (a + z) / 2, z].sort((p, q) => p - q);
    for (let i = 0; i + 1 < st.length; i++) for (const h of [.68, 1.03]) if (st[i + 1] - st[i] > .1 && open((st[i] + st[i + 1]) / 2))
      beam(N, P(st[i], .25, h), P(st[i + 1], .25, h), .032, .032, STEEL);
  }
  yield;
  // Keep the paving joints off the red cycle strip, and the grates at road level.
  N.mark(1);
  for (let s = ceil(a / 3) * 3; s < z; s += 3) if (open(s)) {
    const W = paving(s);
    flat(N, ...P(s, (W + .5) / 2, .009), .022, W - .62, tint(STONE, .55));
  }
  for (let s = ceil(a / 20) * 20 + 4; s < z; s += 20) if (open(s)) {
    const [px, py, pz] = P(s, width(s) + (mapo ? .4 : .3), .018 - (mapo ? mapoPath.walk : 0));
    flat(N, px, py, pz, .56, .34, tint(ZINC, .8)); flat(N, px, py + .004, pz, .49, .27, BLACK);
    for (let i = -3; i < 4; i++) flat(N, px + i * .066, py + .009, pz, .022, .27, tint(ZINC, .85)); flat(N, px, py + .012, pz, .49, .02, tint(ZINC, .8));
  }
  for (const s of b.joints) if (s >= a && s < z && open(s)) {
    const W = paving(s), [px, py, pz] = P(s, (W + .5) / 2, .02);
    flat(N, px, py, pz, .46, W - .54, tint(ZINC, .72)); flat(N, px - .22, py + .004, pz, .02, W - .54, tint(ZINC, .4));
    for (let v = .8; v < W - .1; v += .5) flat(N, px + .17, py + .005, P(s, v)[2], .035, .035, tint(ZINC, 1.35));
  }
  N.mark();
  yield;
  const txt = (str, s, v, dz, half, h, th, col) => { const [x, zz] = at(s, v + dz); out.text(str, x, zz, nx, nz, half, y(s) + h, th, col); };
  const put = (s, v) => { const [x, zz] = at(s, v); F.at(x, y(s), zz, yaw); N.at(x, y(s), zz, yaw); };
  const stop = (s, v, r, h) => { const [x, zz] = at(s, v); block(out, x, y(s), zz, r, h); };
  for (const s of tel) {
    stop(s, .72, .24, 2.1); for (const q of [-.37, 0, .37]) stop(s - e * .95 + q, .62, .08, 1.9);
    put(s, .72); phone(F, N); txt('SOS 생명의전화', s, .72, .066, .23, 1.99, .11, [.03, .36, .2]); txt('긴급상담', s, .72, .126, .12, .66, .08, [.03, .36, .2]); txt('119', s, .72, .126, .08, .48, .09, [.7, .08, .05]);
    // board beside it, wording as on Mapo Bridge
    put(s - e * .95, .62); for (const q of [-1, 1]) F.box(q * .42, 0, -.02, .045, 1.9, .045, ZINC); F.box(0, 1.12, .015, .98, .7, .03, GREEN, { bottom: true }); N.box(0, 1.15, .025, .92, .64, .022, WHITE);
    txt('지금 힘드신가요?', s - e * .95, .62, .044, .4, 1.55, .13, [.05, .35, .22]); txt('들어줄게요, 당신의 이야기를', s - e * .95, .62, .044, .42, 1.3, .1, [.2, .22, .22]);
    yield;
  }
  for (const s of ring) { for (const q of [-.37, 0, .37]) stop(s + q, .66, .08, 1.7); put(s, .66); lifeRing(F, N); txt('구명환', s, .66, .012, .2, 1.605, .05, [.95, .95, .93]); yield; }
}

function* pier({ b, s, i, side = 0 }, out) {
  // Mapo's outside shafts carry the numbers and lights.
  const m = side ? mapoPiers : null, outer = side ? [-side] : [-1, 1];
  const F = out.far, N = out.near, [ox, oz] = b.pt(s, m ? b.centre(s, side) : 0), yaw = atan2(b.ux, b.uz);
  const yT = b.under(s), bot = WATER - 4, wall = b.bi === 16;
  const top = m ? b.y(s) - m.capDrop + m.capHeight / 2 : yT - .35;
  const sT = top - (m ? m.capHeight : min(1.9, (yT - bot) * .2));
  const wT = m ? m.footY + m.footHeight / 2 : wall ? WATER + 1.2 : min(sT - .1, WATER + 1.8);
  const half = m ? m.capWidth / 2 : b.pw * .47;
  F.at(ox, 0, oz, yaw); N.at(ox, 0, oz, yaw); // x is minus the offset across the deck, z runs along it
  const r = m ? m.radius : b.twin ? min(1.55, b.pw * .1) : 1.5, col = m ? m.columns.at(-1) : b.twin ? b.pw * .3 : 0;
  const tall = !wall && b.bi !== 9 && sT - wT > 3, t = y => (y - bot) / (wT - bot);
  const foot = y => wall ? b.hw * .87 + .8 - .1 * t(y) : half * (.98 - .06 * t(y)), rad = y => wall ? 3.3 - .1 * t(y) : 2.5 - .15 * t(y), end = y => foot(y) - rad(y) * .134;
  const no = i + 1, ship = b.ship === i ? 1 : b.ship + 1 === i ? -1 : 0;
  const word = (str, x, z, fx, fz, hw, y, th, c) => { const S = sin(yaw), C = cos(yaw); out.text(str, ox + C * x + S * z, oz - S * x + C * z, C * fx + S * fz, -S * fx + C * fz, hw, y, th, c); };
  // turned box panel on an end face of the pier, e: which end, x: distance of the face
  const plate = (S, e, x, y, w, hh, c, d = .03) => S.box(e * (x + d / 2), y, 0, d, hh, w, c, { bottom: true });
  if (tall) {
    // inspection platform on brackets along both long faces of the cap, open grating floor, tube railing
    const L = half - 1.2, y = top - 1.12, zi = m ? m.capDepth : 1.72, zo = 2.5, g = tint(ZINC, .82);
    for (const e of [-1, 1]) {
      F.box(0, y, e * (zi + zo) / 2, L * 2, .07, zo - zi, g, { bottom: true, top: tint(g, .8) }); beam(F, [-L, y + 1, e * zo], [L, y + 1, e * zo], .045, .045, ZINC, { under: true });
      beam(N, [-L, y + .53, e * zo], [L, y + .53, e * zo], .035, .035, ZINC, { under: true }); beam(N, [-L, y + .07, e * zo], [L, y + .07, e * zo], .1, .012, ZINC, { top: false });
      const n = max(2, round(L / 1.45));
      for (let k = 0; k <= n; k++) { const x = -L + 2 * L * k / n; N.bar([x, y, e * zo], [x, y + 1.02, e * zo], .022, .022, 4, ZINC); if (k % 2) N.bar([x * .97, y - (m ? .2 : .55), e * (zi - .04)], [x * .97, y, e * (zo - .08)], .035, .035, 4, g); }
      for (const q of [-1, 1]) for (const hh of [.53, 1]) N.bar([q * L, y + hh, e * zi], [q * L, y + hh, e * zo], .02, .02, 4, ZINC);
    }
    yield;
    // ladder with a safety cage from the pier foot through the platform
    // Stay outside the flared shaft and away from the fenders on the ship side.
    const dir = m && ship < 0 ? -1 : 1, x = m ? -side * col : col, z = -dir * (m ? m.flare + .12 : r + .3);
    const y1 = y + 1.1, dy = max(1, round((y - wT - 2.55) / 1.6));
    for (const q of [-.22, .22]) {
      F.bar([x + q, wT, z], [x + q, y1, z], .024, .024, 4, ZINC);
      if (m) F.bar([x + q, wT, z], [x + q, wT, -dir * (m.footDepth - .15)], .024, .024, 4, ZINC);
    }
    for (let v = wT + .3; v < y1; v += .3) N.quad([x + .22, v - .014, z - .012], [x - .22, v - .014, z - .012], [x - .22, v + .014, z - .012], [x + .22, v + .014, z - .012], tint(ZINC, 1.1));
    for (let v = wT + 1.6; v < y1 + .1; v += 3) for (const q of [-.22, .22]) N.bar([x + q, v, z], [x + q * .8, v, m ? -dir * (r - .04) : z + .38], .018, .018, 4, ZINC);
    const C = [[-.22, 0], [-.36, -.3], [-.2, -.66], [.2, -.66], [.36, -.3], [.22, 0]].map(([p, q]) => [x + p, z + dir * q]), hi = y - .25;
    for (let j = 0, v = wT + 2.3; j <= dy; j++, v += (hi - wT - 2.3) / dy) for (let k = 0; k < 5; k++) N.bar([C[k][0], v, C[k][1]], [C[k + 1][0], v, C[k + 1][1]], .02, .02, 3, ZINC);
    for (const k of [1, 2, 3, 4]) F.bar([C[k][0], wT + 2.3, C[k][1]], [C[k][0], hi, C[k][1]], .015, .015, 3, ZINC);
    yield;
  }
  for (const e of outer) {
    // number plate on the end of the shaft, or of the cap where the pier is short
    const x = m ? col + r : tall ? (b.twin ? col + r * .866 : b.pw * .27 - .2) : wall ? b.hw - .4 : half - 1.75 * .134, y = tall ? wT + 2.2 : top - .75, hh = tall ? .62 : .5, w = tall ? 1.05 : .9;
    plate(F, e, x, y, w, hh, [.12, .24, .4]); plate(N, e, x + .028, y + .04, w - .08, hh - .08, WHITE, .006); word('P' + no, e * (x + .045), 0, e, 0, .36, y + hh * .2, hh * .6, [.08, .16, .32]);
    if (ship) { // black and yellow bands on the pier ends beside the navigation span, following the batter
      // Mapo's foot is barely above water, so fasten the stripes to the shaft.
      const y0 = WATER + .75, k = 4, d = ((m ? y - .4 : wT - .1) - y0) / k;
      if (m) plate(F, e, x, y0, 1.96, k * d, BLACK, .025);
      for (let j = 0; j < k; j++) { const a = y0 + d * j, q = a + d, shade = .84 + .1 * hash(no, j, e), lo = m ? x : end(a), hi = m ? x : end(q); F.quad(...[[lo, a, .98 * e], [lo, a, -.98 * e], [hi, q, -.98 * e], [hi, q, .98 * e]].map(([u, v, p]) => [e * (u + .03), v, p]), tint(j % 2 ? BLACK : AMBER, shade)); }
    }
  }
  if (GAUGE.includes(b.bi) && no === 2) for (const e of [-1, 1]) { // staff gauge, metres, a tooth every ten centimetres
    const u = y => e * (end(y) + .05), z = ship ? 1.12 * e : 0, q = (y, hh, a, w, c, d = 0) => N.quad(...[[y, a + w / 2], [y, a - w / 2], [y + hh, a - w / 2], [y + hh, a + w / 2]].map(([v, p]) => [u(v) + e * d, v, z + p * e]), c);
    q(WATER - .4, wT - WATER + .4, 0, .34, WHITE); for (let k = 0, v = round((WATER - .4) * 10) / 10 + .1; v < wT - .06; v += .1, k++) q(v, .05, k % 2 ? -.08 : -.03, k % 2 ? .12 : .22, round(v * 10) % 10 < 5 ? BLACK : RED, .008);
  }
  yield;
  if (ship) { // rubber faced posts and two walings on the side towards the ships
    const X = m ? m.footWidth / 2 - .38 : foot(WATER) - 2.9, z = y => ship * (m ? m.footDepth - .02 : rad(y) + .02);
    const y0 = WATER - .5, y1 = m ? WATER + 1.52 : wT - .12, n = max(3, round(X / .9));
    for (const y of [WATER + .35, WATER + 1.25]) beam(F, [-X, y, z(y) + ship * .07], [X, y, z(y) + ship * .07], .2, .14, tint([.3, .25, .2], .9), { under: true });
    for (let k = 0; k <= n; k++) { const x = -X + 2 * X * k / n, c = tint([.1, .1, .105], .85 + .5 * hash(no, k)); (k % 2 ? N : F).box(x, y0, z(y0) + ship * .16, .26, y1 - y0 + .06 * hash(k, no), .3, c); }
    for (const e of outer) { const y = wT, x = e * (X * .8), lightZ = ship * (m ? m.footDepth - .15 : 1.85); F.box(x, y, lightZ, .3, .3, .22, tint(DARK, 1.3)); F.bar([x, y + .3, lightZ], [x, y + 1.3, lightZ], .03, .03, 5, ZINC); F.mark(0, 1); F.bar([x, y + 1.3, lightZ], [x, y + 1.5, lightZ], .075, .06, 7, [.95, .75, .15], 1); F.mark(); } // amber pier lights
  }
}

// Boards and lamps hung from both deck edges over the navigation span: green square on the north side, red triangle on the south side, white disc with
//   red stripes in the middle (Korea keeps red to starboard coming from the sea, IALA region B). The river has them on few bridges: an estimate.
function* marks({ b, s: s0, half }, out) {
  for (const [d, kind] of [[half * .62, 1], [-half * .62, -1], [0, 0]]) for (const e of [-1, 1]) {
    const s = s0 + d, [x, z] = b.pt(s, e * (b.edge(s, e) + .3)), y = b.y(s), yaw = atan2(-b.uz * e, b.ux * e), S = out.far.at(x, y - 1.95, z, yaw), N = out.near.at(x, y - 1.95, z, yaw), w = 1.5;
    for (const q of [-.55, .55]) { S.box(q, .1, -.06, .07, 2.1, .07, ZINC, { bottom: true }); S.box(q, 1.72, -.2, .07, .07, .32, ZINC, { bottom: true }); }
    if (kind > 0) { S.box(0, 0, 0, w, w, .04, WHITE, { bottom: true }); face(S, 0, .12, .03, w - .24, w - .24, GREEN); }
    else if (kind < 0) { const t = (k, zz) => [[-.85 * k, .5 - .5 * k, zz], [.85 * k, .5 - .5 * k, zz], [0, .5 + k, zz]], A = t(1, .02), B = t(1, -.02), C = t(.72, .03); S.tri(...A, WHITE); S.tri(B[1], B[0], B[2], WHITE); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; S.quad(A[j], A[i], B[i], B[j], WHITE); } S.tri(...C, RED); }
    else { const n = 14, p = (i, r, zz) => [cos(i / n * 2 * PI) * r, .75 + sin(i / n * 2 * PI) * r, zz]; S.bar([0, .75, -.02], [0, .75, .02], .75, .75, n, WHITE, 2); for (const q of [-.42, 0, .42]) face(S, q, .75 - sqrt(.5 - q * q), .028, .2, 2 * sqrt(.5 - q * q), RED); }
    N.box(0, 1.62, -.02, .34, .1, .2, DARK, { bottom: true }); S.mark(0, 1); S.bar([0, 1.72, 0], [0, 1.95, 0], .09, .075, 7, kind > 0 ? [.1, .85, .4] : kind < 0 ? [.95, .12, .08] : [.95, .93, .85], 1); S.mark();
    yield;
  }
}

// South bank, west of the Noeul lift. OSM way 617416462 supplies
// the location, bearing and size. The paint layout and wear are estimates.
// Dongjak parking aisles. B2 531 is the white safety zone, 530 the
// stop bar. Both C4 humps are type 2, just paint, so add no step or hit.
// NGII HD Road Map (V-World WFS, KOGL Type 1). Ends in deck coordinates,
// line widths and gaps estimated. Cut the diagonals at the sloping edges.
function* aislePaint({ b, e }, { far }) {
  const F = far.at(0,0,0).mark(1);
  const point = ([s,l]) => {
    const [x,z] = b.pt(s,e*l);
    return [x,b.y(s)+.024,z];
  };
  function fill(poly, colour=WHITE) {
    if (poly.length<3) return;
    const p = poly.map(point), a=p[0];
    for (let i=2; i<p.length; i++) {
      const u=p[i-1], v=p[i];
      const y=(u[2]-a[2])*(v[0]-a[0])-(u[0]-a[0])*(v[2]-a[2]);
      if (abs(y)>.0001) F.tri(a,y>0 ? u : v,y>0 ? v : u,colour);
    }
  }
  const line = (row,w=.15) => {
    for (let i=1; i<row.length; i++) {
      const [s,a]=row[i-1], [t,d]=row[i];
      fill([[s,a],[t,d],[t,d-w],[s,a-w]]);
    }
  };
  function cut(poly,k,sign) {
    const piece=[];
    for (let i=0,j=poly.length-1; i<poly.length; j=i++) {
      const [s,l]=poly[j], [t,r]=poly[i], a=s+l-k, c=t+r-k;
      if (a*c<0) piece.push([s+(t-s)*a/(a-c),l+(r-l)*a/(a-c)]);
      if (c*sign>=0) piece.push(poly[i]);
    }
    return piece;
  }
  const bands = (poly,hump=false) => {
    const span=poly.map(([s,l])=>s+l), pitch=hump ? .636 : 3.6;
    const start=floor(min(...span)/pitch), end=ceil(max(...span)/pitch);
    for (let i=start; i<end; i++) {
      const shape=cut(cut(poly,i*pitch,1),i*pitch+(hump ? pitch : .32),-1);
      fill(shape,hump && (i&1) ? [.95,.72,.14] : WHITE);
    }
  };
  if (e>0) {
    // The inner border is already part of the deck shader.
    const edge=[[-41.8,27.7],[-23,25.59],[-18,25.36],[31,25.26],[34,24.96],[44.8,21.03]];
    line(edge);
    for (let i=1; i<edge.length; i++) {
      const [s,l]=edge[i-1], [t,r]=edge[i];
      const inner = v => 20.81+max(0,-23-v)*4.84/19;
      bands([[s,inner(s)],[t,inner(t)],[t,r-.15],[s,l-.15]]);
      yield;
    }
    line([[31.5,31.3],[59.8,20.98]]);
    bands([[-35,27.15],[-31.4,26.73],[-31.2,30.9],[-34.9,31.3]],true);
  } else {
    line([[-41.8,32.52],[-23.1,30.9]]);
    line([[-41.8,25.6],[-23.1,25.6]]);
    line([[38.6,27],[74.7,17.66]]);
    line([[45,34.51],[53,30.75],[62,27.28],[76,23.23],[81,22.14]]);
    fill([[39.6,26.7],[40.05,26.7],[40.6,35.6],[40.15,35.6]]);
    yield;
    bands([[40.8,26.65],[44.2,25.85],[44.9,31.6],[43.3,35.1],[41.6,35.5]],true);
  }
  F.mark();
}

// Same outlines as the street painter. Positive offsets travel north
// along the bridge. Project both the curve and grade at every corner.
function* deckArrows({ b, rows }, { far }) {
  const F = far.at(0,0,0).mark(1);
  for (const [s,l,kind] of rows) {
    const e = Math.sign(l);
    for (const shape of arrowShapes(kind)) {
      const face = shape.map(([u,v]) => {
        const t = s+e*(v-LENGTH/2), [x,z] = b.pt(t,l+e*u);
        return [x,b.y(t)+.024,z];
      });
      // A left turn mirrors only the head and the elbow.
      const [a,c,d] = shape;
      if ((c[0]-a[0])*(d[1]-a[1]) < (c[1]-a[1])*(d[0]-a[0])) face.reverse();
      for (let i=2; i<face.length; i++) F.tri(face[0],face[i-1],face[i],WHITE);
    }
    yield;
  }
  F.mark();
}

// Drape the apron on the same height samples as the path around it.
function* helipad({ x, z }, { far }, { H }) {
  const F = far.at(x,0,z).mark(1), radius = 9.52;
  const point = (u,v,h=.075) => {
    const a = u*.9745 - v*.2243, b = u*.2243 + v*.9745;
    return [a,H(x+a,z+b)+h,b];
  };
  const tile = (a,b,c,d,col,h) =>
    F.quad(point(a,c,h),point(a,d,h),point(b,d,h),point(b,c,h),col);
  const edge = [-radius, -9, -6.5, -4, -2, 0, 2, 4, 6.5, 9, radius];
  // A crease of the terrain mesh cuts the south-east corner at z=6740.
  // Split only the affected paving blocks at the crest so the white
  // edge follows the bank without lifting the rest of the apron.
  const crease = 6740-z;
  function panel(points, tone) {
    if (points[2][2]<=crease || points[0][2]>=crease) return F.quad(...points,tone);
    const low=[], high=[];
    for (let i=0;i<4;i++) {
      const p=points[i], q=points[(i+1)%4], a=p[2]-crease, b=q[2]-crease;
      if (a<=0) low.push(p);
      if (a>=0) high.push(p);
      if (a*b<0) {
        const u=p[0]+(q[0]-p[0])*a/(a-b), cut=[u,H(x+u,6740)+.075,crease];
        low.push(cut); high.push(cut);
      }
    }
    for (const face of [low,high])
      for (let i=2;i<face.length;i++) F.tri(face[0],face[i-1],face[i],tone);
  }
  const rows = edge.map(a => edge.map(b => point(a,b)));
  for (let i=0; i+1<edge.length; i++) {
    for (let j=0; j+1<edge.length; j++) {
      const border = !i || !j || i===edge.length-2 || j===edge.length-2;
      const tone = border ? [.78,.76,.69] : tint([.34,.33,.30],.94+.12*hash(i,j,52));
      panel([rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]],tone);
    }
    if (i%4===3) yield;
  }
  const ring = Array.from({length:24},(_,i) => [3.45,3.83].map(r => point(sin(i*PI/12)*r,cos(i*PI/12)*r,.112)));
  for (let i=0;i<24;i++) {
    const [a,b]=ring[i], [c,d]=ring[(i+1)%24];
    F.quad(a,b,d,c,[.86,.68,.19]);
  }
  for (const u of [-1.12,.62]) {
    tile(u,u+.5,-1.6,0,WHITE,.112);
    tile(u,u+.5,0,1.6,WHITE,.112);
  }
  tile(-.62,.62,-.23,.23,WHITE,.112);
  F.mark();
}

// Match the six faces of each shaft without blocking the road above.
function* bankColumns({ b }, out) {
  if (!out.coll) return;
  const volume = (points,low,top) => {
    const x=points.map(p=>p[0]), z=points.map(p=>p[1]);
    out.coll.push({pts:new Float32Array(points.flat()),x0:min(...x),x1:max(...x),z0:min(...z),z1:max(...z),low,top});
  };
  for (const {s,columns,radius:r} of dongjakBank) {
    const top=b.under(s), low=top-1.9, h=r*Math.sqrt(.75);
    const [x,z] = b.pt(s,0), p = (u,v) => [x+b.ux*u-b.uz*v,z+b.uz*u+b.ux*v];
    for (const l of columns) volume([p(-r,l),p(-r/2,l+h),p(r/2,l+h),p(r,l),p(r/2,l-h),p(-r/2,l-h)],WATER,low);
    const a=-b.edge(s,-1)+2.35, c=b.edge(s,1)-2.35;
    volume([p(-1.4,a),p(-1.4,c),p(1.4,c),p(1.4,a)],low,top);
    yield;
  }
}

// The lift and stairwell reach the park. Only the two glazed storeys
// project over the paths. Keep their undersides high enough to walk beneath.
function* lookout({ b, e, s }, out) {
  const [,l,a,c] = b.bays[+(e>0)].cafe, y = b.y(s);
  const volume = (ring, low, top) => {
    const P = ring.map(([u,v]) => b.pt(s+v,e*(l+u))), X = P.map(p=>p[0]), Z = P.map(p=>p[1]);
    out.coll?.push({ pts: new Float32Array(P.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), low: y+low, top: y+top });
  };
  const box = (u,v,h) => [[u,-h],[v,-h],[v,h],[u,h]];
  volume(box(-5.85,4.75,2.1), -18, 2.2);
  const ring = k => dongjakOutline.map(([u,v]) => [a*u*k,c*v*k]);
  volume(ring(.815), 2.2, 6.32);
  volume(ring(.963), 6.32, 10.25);
  volume(box(-5.92,-1.28,2.35), 10.25, 12.66);
  yield;
  // West of the tracks the bays are angled. East of the tracks they
  // are square. Dimensions estimated from the aerial photograph.
  const [x,z] = b.pt(s,e*b.edge(s,e)), F = out.far, N = out.near, yaw = atan2(b.uz*e,-b.ux*e);
  F.at(x,y,z,yaw);
  const point = (p,v) => [e*(s-p), b.y(p)-y+.024, b.edge(s,e)-b.edge(p,e)+e*(b.off(s)-b.off(p))+v];
  const stripe = (p,q,v,w,lean=0) => F.quad(point(p,v),point(q,v),point(q+lean,w),point(p+lean,w),WHITE);
  const [first,count,step,skew,depth] = e < 0 ? [-7,8,3,3.05,3.83] : [-10,9,2.55,0,4.9];
  F.mark(1);
  for (let j=0; j<=count; j++) {
    const p = first+j*step;
    stripe(p-e*.05,p+e*.05,2.8,2.8+depth,skew);
    if (j<count) {
      const m = p+step*.5+skew*.65/depth, [wx,wz] = b.pt(m,e*(b.edge(m,e)-3.45));
      N.at(wx,b.y(m),wz,yaw+atan2(skew,depth)).box(0,0,0,1.44,.1,.19,DARK);
    }
  }
  const last = first+count*step;
  stripe(e>0 ? first : last,e>0 ? last : first,2.7,2.8);
  F.mark();
}

// Shelter at a bus stop on the bridge: roof carried from the back so the footway below stays open, bench, map case, and the pole at the kerb.
function* shelter({ b, s, e, name }, out) {
  const F = out.far, N = out.near, y = b.y(s), nx = b.uz * e, nz = -b.ux * e, yaw = atan2(nx, nz), W = b.hw - b.road, at = (v, q = 0) => b.pt(s + q, e * (b.edge(s + q,e) - v)), D = min(1.25, W - .75), [x, z] = at(.62);
  const c = [.3, .33, .35], frost = [.78, .84, .85]; F.at(x, y, z, yaw); N.at(x, y, z, yaw);
  for (const q of [-2, -.68, .68, 2]) F.box(q, 0, 0, .08, 2.42, .08, c);
  F.box(0, 2.42, D / 2 - .08, 4.5, .07, D, tint(c, 1.15), { bottom: true }); F.box(0, 2.34, D - .1, 4.5, .24, .06, [.16, .3, .5], { bottom: true });
  for (const q of [-2, -.68, .68, 2]) N.bar([q, 2.05, .04], [q, 2.4, D * .7], .025, .02, 4, c); // struts under the roof
  for (const h of [.18, 2.2]) beam(F, [-2, h, 0], [2, h, 0], .05, .04, c, { under: true });
  for (const h of [1.02, 1.2, 1.38]) beam(N, [-2, h, 0], [.66, h, 0], .07, .012, frost, { under: true }); // frosted bands on the glass
  yield;
  for (let i = 0; i < 3; i++) F.box(-.7, .43, .17 + i * .13, 2.5, .035, .11, tint([.56, .4, .26], .92 + .08 * i), { bottom: true });
  for (const q of [-1.75, .35]) F.box(q, 0, .3, .06, .43, .34, c);
  F.box(1.34, .55, .02, 1.12, 1.5, .1, c, { bottom: true }); F.mark(0, .4); face(F, 1.34, .62, .075, 1, 1.36, WHITE); F.mark();
  face(N, 1.34, 1.72, .08, 1, .26, [.16, .3, .5]); for (let i = 0; i < 5; i++) face(N, 1.34, 1.55 - i * .17, .08, .84, .03, [[.2, .4, .75], [.25, .6, .3], [.8, .25, .2]][i % 3]); // route lines
  const wx = .62 + D - .066, [tx, tz] = at(wx); out.text(name, tx + nx * .002, tz + nz * .002, nx, nz, 1.3, y + 2.375, .17, [.95, .96, .96]);
  const [mx, mz] = at(.62 + .083, -e * 1.34); out.text(name, mx, mz, nx, nz, .44, y + 1.79, .12, [.95, .96, .96]);
  // pole with the round stop sign, seen by the driver
  const [px, pz] = at(W - .32, e * 2.9), ry = atan2(b.ux, b.uz); F.at(px, y, pz, ry); N.at(px, y, pz, ry); F.bar([0, 0, 0], [0, 2.75, 0], .035, .035, 6, ZINC, 1); F.box(0, 0, 0, .3, .04, .3, DARK);
  F.bar([0, 2.42, -.05], [0, 2.42, .05], .27, .27, 14, [.1, .3, .62], 2); for (const k of [-1, 1]) { N.at(px, y, pz, ry + (k < 0 ? PI : 0)); face(N, 0, 2.3, .054, .3, .24, WHITE); face(N, 0, 2.39, .058, .24, .1, [.1, .3, .62]); for (const q of [-.09, .09]) face(N, q, 2.26, .054, .06, .05, WHITE); } // bus front
  block(out, px, y, pz, .05, 2.7); for (const q of [-2, -.68, .68, 2]) block(out, ...((p => [p[0], y, p[1]])(at(.62, q))), .06, 2.4);
  for (const q of [-1.7, -1.2, -.7, -.2, .3]) { const [ax, az] = at(.86, -e * q); block(out, ax, y, az, .18, .5); }
}

// Main of the rainbow fountain along the deck edge of Banpo Bridge, on brackets, with a nozzle every three metres.
function* fountain({ b, s: s0, e }, out) {
  const y = b.y(s0), [x, z] = b.pt(s0, e * b.hw), yaw = atan2(-b.uz * e, b.ux * e), F = out.far.at(x, y, z, yaw), N = out.near.at(x, y, z, yaw), c = [.63, .67, .69];
  F.bar([-15, -1.02, .52], [15, -1.02, .52], .23, .23, 7, c);
  for (let q = -13.5; q < 15; q += 3) {
    F.bar([q, -.86, .6], [q, -.5, .98], .075, .05, 4, tint(c, .8)); N.bar([q, -.5, .98], [q, -.36, 1.13], .085, .05, 6, tint(DARK, 1.6), 1); // nozzle
    N.box(q + 1.5, -1.36, .3, .12, .12, .62, ZINC, { bottom: true }); N.bar([q + 1.42, -1.02, .52], [q + 1.58, -1.02, .52], .27, .27, 7, tint(c, .72)); // bracket and pipe joint
    N.box(q + .55, -.76, .56, .3, .2, .22, tint(DARK, 1.4)); N.mark(0, .7); face(N, q + .55, -.73, .675, .24, .14, [.75, .85, .95]); N.mark(); // flood light
    yield;
  }
}

// Oval glass lounge just above the water below Gwangjin Bridge, carried by struts from the girders, with a stair down from the footway.
function* pod({ b, s: s0, name }, out) {
  const F = out.far, N = out.near, [ox, oz] = b.pt(s0, POD.l), yaw = atan2(b.ux, b.uz), n = 24, under = b.under(s0) + .1; F.at(ox, 0, oz, yaw); N.at(ox, 0, oz, yaw); // x = -(l - POD.l), z along the bridge
  const p = (i, k, y) => { const t = (i + .5) / n * 2 * PI, u = cos(t), v = sin(t), r = (abs(u) ** 3 + abs(v) ** 3) ** (-1 / 3); return [u * r * POD.c * k, y, v * r * POD.a * k]; };
  const ringQ = (S, k0, y0, k1, y1, c, f) => { for (let i = 0; i < n; i++) S.quad(p(i + 1, k0, y0), p(i, k0, y0), p(i, k1, y1), p(i + 1, k1, y1), f ? f(i) : c); };
  const Y0 = WATER + .75, Y1 = Y0 + .4, Y2 = 7.35, Y3 = 7.8, lid = (k, y, c) => { for (let i = 1; i < n - 1; i++) F.tri(p(0, k, y), p(i + 1, k, y), p(i, k, y), c); }, rim = [.84, .86, .86];
  ringQ(F, .95, WATER - .6, .95, Y0, tint(DARK, 1.3)); ringQ(F, .95, Y0, 1.04, Y0, tint(ZINC, .6)); ringQ(F, 1.04, Y0, 1.04, Y1, rim); ringQ(F, 1.04, Y1, .99, Y1, tint(rim, .8));
  yield; F.mark(0, .3); ringQ(F, .99, Y1, .99, Y2, null, i => mix([.13, .22, .26], [.3, .42, .47], hash(i, 5))); F.mark(); // glazing, warm at night
  ringQ(F, .99, Y2, 1.08, Y2, tint(rim, .55)); ringQ(F, 1.08, Y2, 1.06, Y3, rim); lid(1.06, Y3, [.55, .57, .57]);
  yield;
  for (let i = 0; i < n; i++) { const a = p(i, 1, Y1), c = p(i, 1, Y2); N.bar(a, c, .04, .04, 4, rim); const d = p(i + 1, 1, 0); for (const y of [Y1 + .95, Y2 - .55]) N.bar([a[0], y, a[2]], [d[0], y, d[2]], .022, .022, 3, rim); if (i % 6 === 5) yield; }
  for (const q of [-1, 1]) for (const v of [-1, 1]) for (const k of [-1, 1]) F.bar([q * 4.2, Y3, v * 4.4], [q * 4.2 + k * 2.1 + POD.l * .6, under, v * 4.4 + v * 1.2], .16, .16, 6, STEEL); // struts to the girders
  yield;
  // stair outside the deck edge on the wide side of the lounge: two flights with a landing, l: metres from the axis of the bridge
  const T = b.y(s0) - .02, X = l => POD.l - l, l0 = b.hw + .75, l1 = l0 + 1.5, m = (T + Y3) / 2, z0 = -4.1, z1 = 3.7, w = 1.15, g = tint(ZINC, .82);
  const flight = function* (l, za, ya, zb, yb) {
    const x = X(l), H = w / 2, st = 26, q = (u, h, t) => [x + u, ya + (yb - ya) * t + h, za + (zb - za) * t];
    for (const u of [-H, H]) for (const f of [1, -1]) { const a = q(u + f * .03, -.3, 0), c = q(u + f * .03, -.3, 1), d = q(u + f * .03, .05, 1), i = q(u + f * .03, .05, 0); (za < zb ? f > 0 : f < 0) ? F.quad(c, a, i, d, g) : F.quad(a, c, d, i, g); }
    for (const u of [-H, H]) { F.bar(q(u, 1.05, 0), q(u, 1.05, 1), .03, .03, 4, ZINC); N.bar(q(u, .55, 0), q(u, .55, 1), .018, .018, 3, ZINC); for (let i = 0; i <= 6; i++) N.bar(q(u, 0, i / 6), q(u, 1.05, i / 6), .022, .022, 4, ZINC); yield; }
    for (let i = 0; i < st; i++) { if (i % 8 === 7) yield; const [, y, z] = q(0, 0, (i + .5) / st); F.quad([x - H, y, z + .15], [x + H, y, z + .15], [x + H, y, z - .15], [x - H, y, z - .15], g); F.quad([x - H, y - .03, z - .15], [x + H, y - .03, z - .15], [x + H, y - .03, z + .15], [x - H, y - .03, z + .15], tint(g, .7)); }
  };
  const slab = (la, lb, za, zb, y) => { F.box((X(la) + X(lb)) / 2, y - .14, (za + zb) / 2, abs(lb - la), .14, zb - za, g, { bottom: true }); };
  slab(b.hw, l0 + w / 2, z0 - 1.3, z0, T); yield* flight(l0, z0, T, z1, m); slab(l0 - w / 2, l1 + w / 2, z1, z1 + 1.3, m); yield* flight(l1, z1, m, z0, Y3); yield;
  const rail = (la, za, lb, zb, y) => { for (const h of [.55, 1.05]) F.bar([X(la), y + h, za], [X(lb), y + h, zb], .028, .028, 4, ZINC); for (const [l, z] of [[la, za], [lb, zb]]) F.bar([X(l), y, z], [X(l), y + 1.05, z], .028, .028, 4, ZINC); };
  rail(b.hw, z0 - 1.3, l0 + w / 2, z0 - 1.3, T); rail(l0 + w / 2, z0 - 1.3, l0 + w / 2, z0, T); rail(l0 - w / 2, z1 + 1.3, l1 + w / 2, z1 + 1.3, m); rail(l1 + w / 2, z1, l1 + w / 2, z1 + 1.3, m); rail(l0 - w / 2, z1, l0 - w / 2, z1 + 1.3, m);
  for (const l of [l0 - w / 2, l1 + w / 2]) F.bar([X(l), Y3, z1 + .65], [X(l), m - .1, z1 + .65], .09, .09, 6, STEEL); F.bar([X(l0), Y3, z0 - .65], [X(l0), T - .14, z0 - .65], .1, .1, 6, STEEL);
  F.box(X(l1), Y3, z0 - 1.25, 1.7, 2.35, 1.9, [.2, .3, .34], { top: rim }); F.box(X(l1), Y3 + 2.35, z0 - 1.25, 2, .14, 2.2, rim, { bottom: true }); F.box(X(l1), Y3, z0 - .29, 1, 2.1, .03, tint(DARK, 1.4)); // way in from the roof
  // gate at the footway with the name, and the name on the rim towards the river
  const zg = z0 - .65, s = s0 + zg, k = l => b.pt(s, l), [gx, gz] = k(b.hw + .1), nx = b.uz, nz = -b.ux; for (const q of [-.72, .72]) F.box(X(b.hw + .1), T, zg + q, .1, 2.5, .1, tint(DARK, 1.6)); F.box(X(b.hw + .1), T + 2.42, zg, .14, .42, 1.7, [.1, .28, .3], { bottom: true });
  for (const f of [1, -1]) out.text(name, gx + nx * f * .075, gz + nz * f * .075, nx * f, nz * f, .74, T + 2.52, .22, [.95, .96, .94]);
  for (const h of [.5, .8, 1.1, 1.4, 1.7]) N.bar([X(b.hw + .1), T + h, zg - .7], [X(b.hw + .1), T + h, zg + .7], .018, .018, 3, ZINC); // closed gate
  yield;
}
const KIND = { a: deckArrows, d: aislePaint, h: helipad, b: bankColumns, c: lookout, w: footway, p: pier, n: marks, s: shelter, f: fountain, g: pod };
export function build(s, env, out) { return KIND[s.k[0]](s, out, env); }
