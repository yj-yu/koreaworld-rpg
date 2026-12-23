// Close up fittings of the road bridges over the Han: kerb, gutter and drain grates of the footways, the lower rails of the parapet, the raised railing
//   of Mapo Bridge, SOS lifeline telephones and life rings, joint cover plates, and on the river piers inspection platforms, ladders, number plates,
//   foot fenders, water gauges and the navigation boards over one span.
// Bridge axes, widths, heights: data/han-river.json (packed). GRADE, BEND, EXIT and stations() repeat src/han-geo.js and src/hanriver.js for the stretch over
//   the water: when those change, change them here (public files cannot import src). Nothing is built outside that stretch or on the railway bridges.
// Facts: bridges with lifeline telephones: Lifeline Korea, lifeline.or.kr/business/sos.php (Haengju and Soyang 1 lie outside this map, the Jamsil railway
//   bridge has no footway here). About four a bridge, two a side, green and white, near a third and two thirds of Mapo, wording of its board: Hankyung
//   2025-03-17. Mapo railing: one metre added on the old one, bent inwards, wires 20 cm apart, rollers on top: Safe Times 2016-09.
// Estimated: every other size, colour and spot, the shape of the telephone, the kerb, pier numbers, the choice of the navigation span and its boards.
export const id = 'han-bridge', R = 200, FINE = 40;
import { hash, tint } from './kit.js';
const { abs, hypot, atan2, round, max, min, floor, ceil, cos, sin, sqrt, PI } = Math;

const WATER = 3.55, SEG = 40; // river surface of the game, length of one footway site
const RAIL = [1, 6, 10, 20], LINE = [2, 4, 5, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 19, 21, 22, 23], WALK = [...LINE, 3], PLAIN = { 5: 'I', 9: 'P', 21: 'P', 25: 'P', 26: 'P' };
const GAUGE = [11, 18, 23, 26]; // bridges at or beside a gauging station of the Han River Flood Control Office, the pier is a guess
const GRADE = {
  8: [[35, 18.85], [65, 20.05], [90, 20.6], [400, 21.53], [600, 21.77], [750, 21.66], [980, 21.02], [1110, 20.82], [1210, 20.8]],
  9: [[80, 23.9], [300, 24], [1100, 24], [1150, 24.6], [1240, 28.2], [1260, 28.6]],
  11: [[31, 19.3], [76, 19.3], [200, 19.45], [300, 19.35], [330, 19.08], [393, 17.81], [416, 17.6], [550, 17.6], [570, 17.72], [640, 18.65], [670, 18.8], [900, 18.8]],
  23: [[310, 17.6], [800, 17.6], [980, 24.5], [1025, 24.5]],
};
const BEND = {
  5: [[-40, 54], [252, 4], [352, -4], [415, -4], [880, 22], [1002, 34]], 8: [[-75, 1], [1142, 2.6], [1448, 4.3]], 9: [[-113, -4.5], [85, -4.1], [1258, 3.25], [1380, 5.4]],
  11: [[0, -13], [449, 4.5], [550, 4.5], [1024, -13.275]], 18: [[-132, 60], [25, 57], [80, 25.5], [119, 11], [151, 3.7], [198, -2], [875, 3]],
  23: [[195, 5], [453, 4], [538, -1], [602, -3], [666, -2], [729, 1], [870, 2], [918, 2], [1043, 0], [1071, -1]],
};
const EXIT = { 3: [[1160, 1175], [1037, 1193]], 15: [[156, 191], [51, 82]], 17: [[751, 790], [724, 783]], 11: [[410, 560], [410, 560]] }; // ramps [side -1, side +1], and the turns on Nodeul
const along = (c, s) => { for (let i = 1; i < c.length; i++) if (s <= c[i][0]) { const [a, p] = c[i - 1], [b, q] = c[i]; return p + (q - p) * max(0, (s - a) / (b - a)); } return c.at(-1)[1]; };
const run = (a, z, d, o = []) => { for (let s = a; s < z; s += d) o.push(s); return o; };

export function bridges(J) {
  return J.packed.map((a, bi) => {
    const [, w, x, z, ux, uz, w0, w1] = a, deck = i => ({ D: a[i], sA: a[i + 1], yA: a[i + 2], sa: a[i + 3], sb: a[i + 4], sB: a[i + 5], yB: a[i + 6] }), U = deck(8), L = a.length > 21 ? deck(15) : null;
    const lin = d => s => s <= d.sa ? d.yA + (d.D - d.yA) * (s - d.sA) / (d.sa - d.sA) : s >= d.sb ? d.D + (d.yB - d.D) * (s - d.sb) / (d.sB - d.sb) : d.D;
    const y = GRADE[bi] ? s => along(GRADE[bi], s) : lin(U), off = BEND[bi] ? s => along(BEND[bi], s) : () => 0;
    const pt = (s, l) => { l += off(s); return [x + ux * s - uz * l, z + uz * s + ux * l]; };
    const at = bi === 11 ? [80, 144, 208, 272, 336, 400, 568, 640, 712, 784, 856, 928] : bi === 8 || bi === 9 ? run(-26, 1100, 88) : bi === 16 ? run(U.sa + 40, U.sb - 70, 120) : bi === 18 ? run(L.sa + 24, L.sB - 16, 68) : run(U.sa + 24, U.sb - 16, bi === 4 ? 120 : 88);
    const lw = round(w * 8.2) / 10, low = bi === 18, pw = low ? lw * .85 : w * (bi === 11 ? .86 : .72), under = low ? s => lin(L)(s) - 1.4 : s => y(s) - 2.2 - (bi === 16 ? 8.6 : PLAIN[bi] === 'P' ? bi === 9 ? 2.4 : 1.3 : 0);
    const road = bi === 8 ? 19.75 : bi === 9 ? 7.2 : w * 5 / 12;
    const piers = RAIL.includes(bi) || bi === 13 ? [] : at.filter(s => s > w0 + 15 && s < w1 - 15);
    let ship = -1, bd = 1e9; for (let i = 0; i + 1 < piers.length; i++) { const d = abs((piers[i] + piers[i + 1]) / 2 - (w0 + w1) / 2); if (d < bd) { bd = d; ship = i; } }
    // stations of the arch hangers and stays that come down through the footway, to keep telephones and rings clear of them
    const m = (U.sa + U.sb) / 2, arcs = bi === 5 ? [[m - 122, m], [m, m + 122]] : bi === 7 ? [[m - 78, m + 78]] : bi === 11 ? run(16, 400, 64).map(s => [s, s + 64]) : bi === 12 ? run(U.sa + 60, U.sb - 172, 132).map(s => [s, s + 132]) : [];
    const busy = s => arcs.some(([p, q]) => { const d = (q - p) / max(4, floor((q - p) / 12)); return s > p - 1 && s < q + 1 && (s < p + 8 || s > q - 8 || abs(s - p - d * round((s - p) / d)) < .75); })
      || bi === 21 && run(0, 12, 1).some(k => abs(abs(s - m) - 24 - k * 136 / 11) < .75) || bi === 3 && abs(s - U.sa - (U.sb - U.sa) * .57) < 215 && run(0, 14, 1).some(k => abs(U.sa + (U.sb - U.sa) * .57 - s - 26 - k * 188 / 13) < .75 || k < 10 && abs(s - U.sa - (U.sb - U.sa) * .57 - 26 - k * 102 / 9) < .75);
    const clear = (s, parts) => { for (let i = 0; i < 60 && parts.some(o => busy(s + o)); i++) s += .5; return s; };
    const brk = [...(GRADE[bi] || []), ...(BEND[bi] || []), [U.sa], [U.sb]].map(p => p[0]);
    return { bi, clear, busy, hw: w / 2, ux, uz, w0, w1, y, off, pt, pw, under, road, piers, ship, joints: at.filter((s, i) => i % 3 === 0), brk, twin: w >= 26 || bi === 11 || low, sA: U.sA };
  });
}

export async function load(env) {
  const B = bridges(await env.json('han-river.json')), all = [];
  for (const b of B) {
    if (WALK.includes(b.bi)) {
      const n = floor((b.w1 - b.w0) / SEG), T = b.w1 - b.w0, spots = e => [.34, .68].map((f, i) => b.clear(round(b.w0 + T * (f + .03 * (hash(b.bi, i, e + 2) - .5))) + .3, [0, -.95 * e, 3.2]));
      for (const e of [1, -1]) {
        const tel = LINE.includes(b.bi) ? spots(e) : [], ring = [...tel.map(s => s + 3.2), b.clear(round(b.w0 + T * .51), [0])];
        for (let i = 0; i < n; i++) { const s = b.w0 + SEG * (i + .5), own = v => floor((v - b.w0) / SEG) === i, [x, z] = b.pt(s, e * b.hw); all.push({ k: `w${b.bi}-${e > 0 ? 'b' : 'a'}${i}`, x, z, r: SEG / 2, b, s, e, tel: tel.filter(own), ring: ring.filter(own) }); }
      }
    }
    b.piers.forEach((s, i) => { const [x, z] = b.pt(s, 0); all.push({ k: `p${b.bi}-${i}`, x, z, r: b.pw / 2, b, s, i }); });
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
  const { bi, hw, y, off } = b, F = out.far, N = out.near, Y = y(s0), O = off(s0), [ox, oz] = b.pt(s0, e * hw), nx = b.uz * e, nz = -b.ux * e, yaw = atan2(nx, nz);
  // v: metres from the deck edge towards the road
  const P = (s, v, h = 0) => [-e * (s - s0), y(s) - Y + h, v - e * (off(s) - O)], home = () => { F.at(ox, Y, oz, yaw); N.at(ox, Y, oz, yaw); };
  const a = s0 - SEG / 2, z = s0 + SEG / 2, ex = EXIT[bi]?.[e > 0 ? 1 : 0], open = s => !(ex && s > ex[0] - 14 && s < ex[1] + 14), W = hw - b.road, K = W + .02;
  const cuts = [...new Set([a, ...run(a + 5, z, 5), ...b.brk.filter(s => s > a && s < z), z])].sort((p, q) => p - q), mapo = bi === 8;
  home();
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2, t = .93 + .12 * hash(p * 7, bi, e); if (!open(m)) continue;
    beam(N, P(p, K, -.02), P(q, K, -.02), .17, .17, tint(STONE, t)); // granite kerb
    N.mark(1); const g = [P(p, K + .1, .012), P(q, K + .1, .012), P(q, K + .42, .012), P(p, K + .42, .012)]; N.quad(...(e > 0 ? [g[2], g[3], g[0], g[1]] : [g[3], g[2], g[1], g[0]]), tint(STONE, .62 * t)); N.mark();
  }
  yield;
  // saw cuts of the footway, drain grates in the gutter
  N.mark(1);
  for (let s = ceil(a / 3) * 3; s < z; s += 3) if (open(s)) { const [px, py, pz] = P(s, (W + .5) / 2, .009); flat(N, px, py, pz, .022, W - .62, tint(STONE, .55)); }
  for (let s = ceil(a / 20) * 20 + 4; s < z; s += 20) if (open(s)) {
    const [px, py, pz] = P(s, K + .28, .018); flat(N, px, py, pz, .56, .34, tint(ZINC, .8)); flat(N, px, py + .004, pz, .49, .27, BLACK);
    for (let i = -3; i < 4; i++) flat(N, px + i * .066, py + .009, pz, .022, .27, tint(ZINC, .85)); flat(N, px, py + .012, pz, .49, .02, tint(ZINC, .85));
  }
  // checkered plate over the expansion joint, screwed on one side
  for (const s of b.joints) if (s >= a && s < z && open(s)) { const [px, py, pz] = P(s, (W + .5) / 2, .02); flat(N, px, py, pz, .46, W - .54, tint(ZINC, .72)); flat(N, px - .22, py + .004, pz, .02, W - .54, tint(ZINC, .4)); for (let v = .8; v < W - .1; v += .5) flat(N, px + .17, py + .005, P(s, v)[2], .035, .035, tint(ZINC, 1.35)); }
  N.mark();
  const st = [a, ...b.brk.filter(s => s > a && s < z), (a + z) / 2, z].sort((p, q) => p - q);
  // two lower tubes in the railing of the game (its own rails are at .9 and 1.2)
  for (let i = 0; i + 1 < st.length; i++) for (const h of [.68, 1.03]) if (st[i + 1] - st[i] > .1 && open((st[i] + st[i + 1]) / 2)) beam(N, P(st[i], .25, h), P(st[i + 1], .25, h), .032, .032, STEEL);
  if (mapo) {
    const X = [[.25, 1.2], [.27, 1.52], [.66, 2.44]], col = [.6, .62, .62];
    for (let s = b.sA + 1 + 2.5 * ceil((a - b.sA - 1) / 2.5); s < z; s += 2.5) for (let i = 0; i < 2; i++) { const [v, h] = X[i], [V, H] = X[i + 1]; N.bar(P(s, v, h), P(s, V, H), .038 - i * .004, .034 - i * .008, 3, col); }
    for (let i = 0; i + 1 < st.length; i++) if (st[i + 1] - st[i] > .1) {
      for (let h = 1.4; h < 2.4; h += .2) { const v = h < 1.52 ? .26 : .27 + (h - 1.52) * .424; beam(N, P(st[i], v, h), P(st[i + 1], v, h), .014, .014, tint(STEEL, 1.15), { top: false }); }
      beam(F, P(st[i], .66, 2.4), P(st[i + 1], .66, 2.4), .03, .03, col, { under: true });
    }
    for (let i = 0; i + 1 < cuts.length; i++) { const s = cuts[i], q = cuts[i + 1]; if (q - s > .2) N.bar(P(s + .02, .66, 2.47), P(q - .02, .66, 2.47), .046, .046, 6, tint([.66, .68, .68], .92 + .14 * hash(s * 3, e))); }
  }
  yield;
  const txt = (str, s, v, dz, half, h, th, col) => { const l = e * (hw - v - dz), [x, zz] = b.pt(s, l); out.text(str, x, zz, nx, nz, half, y(s) + h, th, col); };
  const put = (s, v) => { const [x, zz] = b.pt(s, e * (hw - v)); F.at(x, y(s), zz, yaw); N.at(x, y(s), zz, yaw); };
  for (const s of tel) {
    put(s, .72); phone(F, N); txt('SOS 생명의전화', s, .72, .066, .23, 1.99, .11, [.03, .36, .2]); txt('긴급상담', s, .72, .126, .12, .66, .08, [.03, .36, .2]); txt('119', s, .72, .126, .08, .48, .09, [.7, .08, .05]);
    // board beside it, wording as on Mapo Bridge
    put(s - e * .95, .62); for (const q of [-1, 1]) F.box(q * .42, 0, -.02, .045, 1.9, .045, ZINC); F.box(0, 1.12, .015, .98, .7, .03, GREEN, { bottom: true }); N.box(0, 1.15, .025, .92, .64, .022, WHITE);
    txt('지금 힘드신가요?', s - e * .95, .62, .044, .4, 1.55, .13, [.05, .35, .22]); txt('들어줄게요, 당신의 이야기를', s - e * .95, .62, .044, .42, 1.3, .1, [.2, .22, .22]);
    yield;
  }
  for (const s of ring) { put(s, .66); lifeRing(F, N); txt('구명환', s, .66, .012, .2, 1.605, .05, [.95, .95, .93]); yield; }
}

function* pier({ b, s, i }, out) {
  const F = out.far, N = out.near, [ox, oz] = b.pt(s, 0), yaw = atan2(b.ux, b.uz), yT = b.under(s), bot = WATER - 4, h = yT - bot, top = yT - .35, capH = min(1.9, h * .2), sT = top - capH, wT = min(sT - .1, WATER + 1.8), half = b.pw * .47;
  F.at(ox, 0, oz, yaw); N.at(ox, 0, oz, yaw); // x is minus the offset across the deck, z runs along it
  const r = b.twin ? min(1.55, b.pw * .1) : 1.5, col = b.twin ? b.pw * .3 : 0, tall = sT - wT > 3, t = y => (y - bot) / (wT - bot), foot = y => half * (.98 - .06 * t(y)), rad = y => 2.5 - .15 * t(y), end = y => foot(y) - rad(y) * .134;
  const no = i + 1, ship = b.ship === i ? 1 : b.ship + 1 === i ? -1 : 0;
  const word = (str, x, z, fx, fz, hw, y, th, c) => { const S = sin(yaw), C = cos(yaw); out.text(str, ox + C * x + S * z, oz - S * x + C * z, C * fx + S * fz, -S * fx + C * fz, hw, y, th, c); };
  // turned box panel on an end face of the pier, e: which end, x: distance of the face
  const plate = (S, e, x, y, w, hh, c, d = .03) => S.box(e * (x + d / 2), y, 0, d, hh, w, c, { bottom: true });
  if (tall) {
    // inspection platform on brackets along both long faces of the cap, open grating floor, tube railing
    const L = half - 1.2, y = top - 1.12, zi = 1.72, zo = 2.5, g = tint(ZINC, .82);
    for (const e of [-1, 1]) {
      F.box(0, y, e * (zi + zo) / 2, L * 2, .07, zo - zi, g, { bottom: true, top: tint(g, .8) }); beam(F, [-L, y + 1, e * zo], [L, y + 1, e * zo], .045, .045, ZINC, { under: true });
      beam(N, [-L, y + .53, e * zo], [L, y + .53, e * zo], .035, .035, ZINC, { under: true }); beam(N, [-L, y + .07, e * zo], [L, y + .07, e * zo], .1, .012, ZINC, { top: false });
      const n = max(2, round(L / 1.45));
      for (let k = 0; k <= n; k++) { const x = -L + 2 * L * k / n; N.bar([x, y, e * zo], [x, y + 1.02, e * zo], .022, .022, 4, ZINC); if (k % 2) N.bar([x * .97, y - .55, e * 1.68], [x * .97, y, e * (zo - .08)], .035, .035, 4, g); }
      for (const q of [-1, 1]) for (const hh of [.53, 1]) N.bar([q * L, y + hh, e * zi], [q * L, y + hh, e * zo], .02, .02, 4, ZINC);
    }
    yield;
    // ladder with a safety cage from the pier foot through the platform
    const x = col, z = -(r + .3), y1 = y + 1.1, dy = max(1, round((y - wT - 2.55) / 1.6)); for (const q of [-.22, .22]) F.bar([x + q, wT, z], [x + q, y1, z], .024, .024, 4, ZINC);
    for (let v = wT + .3; v < y1; v += .3) N.quad([x + .22, v - .014, z - .012], [x - .22, v - .014, z - .012], [x - .22, v + .014, z - .012], [x + .22, v + .014, z - .012], tint(ZINC, 1.1));
    for (let v = wT + 1.6; v < y1 + .1; v += 3) for (const q of [-.22, .22]) N.bar([x + q, v, z], [x + q * .8, v, z + .38], .018, .018, 4, ZINC);
    const C = [[-.22, 0], [-.36, -.3], [-.2, -.66], [.2, -.66], [.36, -.3], [.22, 0]].map(([p, q]) => [x + p, z + q]), hi = y - .25;
    for (let j = 0, v = wT + 2.3; j <= dy; j++, v += (hi - wT - 2.3) / dy) for (let k = 0; k < 5; k++) N.bar([C[k][0], v, C[k][1]], [C[k + 1][0], v, C[k + 1][1]], .02, .02, 3, ZINC);
    for (const k of [1, 2, 3, 4]) F.bar([C[k][0], wT + 2.3, C[k][1]], [C[k][0], hi, C[k][1]], .015, .015, 3, ZINC);
    yield;
  }
  for (const e of [-1, 1]) {
    // number plate on the end of the shaft, or of the cap where the pier is short
    const x = tall ? (b.twin ? col + r * .866 : b.pw * .27 - .2) : half - 1.75 * .134, y = tall ? wT + 2.2 : top - .75, hh = tall ? .62 : .5, w = tall ? 1.05 : .9;
    plate(F, e, x, y, w, hh, [.12, .24, .4]); plate(N, e, x + .028, y + .04, w - .08, hh - .08, WHITE, .006); word('P' + no, e * (x + .045), 0, e, 0, .36, y + hh * .2, hh * .6, [.08, .16, .32]);
    if (ship) { // black and yellow bands on the pier ends beside the navigation span, following the batter
      const y0 = WATER + .75, k = 4, d = (wT - .1 - y0) / k; for (let j = 0; j < k; j++) { const a = y0 + d * j, q = a + d, m = .84 + .1 * hash(no, j, e); F.quad(...[[end(a), a, .98 * e], [end(a), a, -.98 * e], [end(q), q, -.98 * e], [end(q), q, .98 * e]].map(([u, v, p]) => [e * (u + .03), v, p]), tint(j % 2 ? BLACK : AMBER, m)); }
    }
  }
  if (GAUGE.includes(b.bi) && no === 2) for (const e of [-1, 1]) { // staff gauge, metres, a tooth every ten centimetres
    const u = y => e * (end(y) + .05), z = ship ? 1.12 * e : 0, q = (y, hh, a, w, c, d = 0) => N.quad(...[[y, a + w / 2], [y, a - w / 2], [y + hh, a - w / 2], [y + hh, a + w / 2]].map(([v, p]) => [u(v) + e * d, v, z + p * e]), c);
    q(WATER - .4, wT - WATER + .4, 0, .34, WHITE); for (let k = 0, v = round((WATER - .4) * 10) / 10 + .1; v < wT - .06; v += .1, k++) q(v, .05, k % 2 ? -.08 : -.03, k % 2 ? .12 : .22, round(v * 10) % 10 < 5 ? BLACK : RED, .008);
  }
  yield;
  if (ship) { // rubber faced posts and two walings on the side towards the ships
    const X = foot(WATER) - 2.9, z = y => ship * (rad(y) + .02), y0 = WATER - .5, y1 = wT - .12, n = max(3, round(X / .9));
    for (const y of [WATER + .35, WATER + 1.25]) beam(F, [-X, y, z(y) + ship * .07], [X, y, z(y) + ship * .07], .2, .14, tint([.3, .25, .2], .9), { under: true });
    for (let k = 0; k <= n; k++) { const x = -X + 2 * X * k / n, c = tint([.1, .1, .105], .85 + .5 * hash(no, k)); (k % 2 ? N : F).box(x, y0, z(y0) + ship * .16, .26, y1 - y0 + .06 * hash(k, no), .3, c); }
    for (const e of [-1, 1]) { const y = wT, x = e * (X * .8); F.box(x, y, ship * 1.85, .3, .3, .22, tint(DARK, 1.3)); F.bar([x, y + .3, ship * 1.85], [x, y + 1.3, ship * 1.85], .03, .03, 5, ZINC); F.mark(0, 1); F.bar([x, y + 1.3, ship * 1.85], [x, y + 1.5, ship * 1.85], .075, .06, 7, [.95, .75, .15], 1); F.mark(); } // amber pier lights
  }
}

// Boards and lamps hung from both deck edges over the navigation span: green square on the north side, red triangle on the south side, white disc with
//   red stripes in the middle (Korea keeps red to starboard coming from the sea, IALA region B). The river has them on few bridges: an estimate.
function* marks({ b, s: s0, half }, out) {
  for (const [d, kind] of [[half * .62, 1], [-half * .62, -1], [0, 0]]) for (const e of [-1, 1]) {
    const s = s0 + d, [x, z] = b.pt(s, e * (b.hw + .3)), y = b.y(s), yaw = atan2(-b.uz * e, b.ux * e), S = out.far.at(x, y - 1.95, z, yaw), N = out.near.at(x, y - 1.95, z, yaw), w = 1.5;
    for (const q of [-.55, .55]) { S.box(q, .1, -.06, .07, 2.1, .07, ZINC, { bottom: true }); S.box(q, 1.72, -.2, .07, .07, .32, ZINC, { bottom: true }); }
    if (kind > 0) { S.box(0, 0, 0, w, w, .04, WHITE, { bottom: true }); face(S, 0, .12, .03, w - .24, w - .24, GREEN); }
    else if (kind < 0) { const t = (k, zz) => [[-.85 * k, .5 - .5 * k, zz], [.85 * k, .5 - .5 * k, zz], [0, .5 + k, zz]], A = t(1, .02), B = t(1, -.02), C = t(.72, .03); S.tri(...A, WHITE); S.tri(B[1], B[0], B[2], WHITE); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; S.quad(A[j], A[i], B[i], B[j], WHITE); } S.tri(...C, RED); }
    else { const n = 14, p = (i, r, zz) => [cos(i / n * 2 * PI) * r, .75 + sin(i / n * 2 * PI) * r, zz]; S.bar([0, .75, -.02], [0, .75, .02], .75, .75, n, WHITE, 2); for (const q of [-.42, 0, .42]) face(S, q, .75 - sqrt(.5 - q * q), .028, .2, 2 * sqrt(.5 - q * q), RED); }
    N.box(0, 1.62, -.02, .34, .1, .2, DARK, { bottom: true }); S.mark(0, 1); S.bar([0, 1.72, 0], [0, 1.95, 0], .09, .075, 7, kind > 0 ? [.1, .85, .4] : kind < 0 ? [.95, .12, .08] : [.95, .93, .85], 1); S.mark();
    yield;
  }
}
export function build(s, env, out) { return (s.k[0] === 'w' ? footway : s.k[0] === 'p' ? pier : marks)(s, out); }
