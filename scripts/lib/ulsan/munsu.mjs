// Munsu Football Stadium: closed two tier bowl, all round roof hung from raking masts. Read off an
// aerial view (viewed only): size of the roof opening, one mast per bay, grey metal skin with paired
// seams, see-through lattice panels at the four inner corners and along the south stand.
import { stands } from '../stand-seats.mjs';
import { footballGround } from '../football-ground.mjs';
import { slab, tube, addBox, addStrut, edge, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';

const WHITE = 0xd8d7d2, STEEL = 0xc6cacb, CONC = 0xb0aea6, CONC2 = 0x98968f, DARK = 0x474d52, BLUE = 0x2356a1, BLUE2 = 0x3375b6, PALE = 0xb7c3cb, GL = 0x587485;
const NX = 6, NZ = 8, NC = 7, N = 2 * (NX + NZ) + 4 * NC;

/** Rounded rectangle with the same point count for every size, so rings pair up. */
function ring(hx, hz, r) {
  const out = [], X = hx - r, Z = hz - r;
  const arc = (cx, cz, a) => { for (let i = 0; i < NC; i++) { const t = a + i / NC * Math.PI / 2; out.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } };
  const line = (p, q, n) => { for (let i = 0; i < n; i++) out.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };
  line([hx, -Z], [hx, Z], NZ); arc(X, Z, 0); line([X, hz], [-X, hz], NX); arc(-X, Z, Math.PI / 2);
  line([-hx, Z], [-hx, -Z], NZ); arc(-X, -Z, Math.PI); line([-X, -hz], [X, -hz], NX); arc(X, -Z, Math.PI * 1.5);
  return out;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mixR = (A, B, t) => A.map((p, i) => mix(p, B[i], t));

function band(b, A, ya, B, yb, hex, bucket = 0, only = null) {
  for (let i = 0; i < N; i++) {
    if (only && !only(i)) continue;
    const j = (i + 1) % N, c = typeof hex === 'function' ? hex(i) : hex;
    b.pushQuad(bucket, [A[i][0], ya, A[i][1]], [B[i][0], yb, B[i][1]], [B[j][0], yb, B[j][1]], [A[j][0], ya, A[j][1]], c);
  }
}

export function munsu(L) {
  const { b, d } = L, P = -2.3;
  // Pitch, 105 by 68 m, mown in strips, with a dark track round it.
  const pit = ring(43, 61.5, 12);
  slab(b, pit, P - .04, 0x378983);
  for (let i = 0; i < 20; i++) b.pushQuad(0, [-34, P, -52.5 + i * 5.25], [-34, P, -47.25 + i * 5.25], [34, P, -47.25 + i * 5.25], [34, P, -52.5 + i * 5.25], i % 2 ? 0x4d7540 : 0x5a844a);
  footballGround(L, (x, y, z) => [x, y, z], P);
  // Turquoise field perimeter, two dugouts facing east, separated by
  // the midfield passage. Open fronts show the individual bucket seats.
  for (const s of [-1, 1]) {
    const z = 14 * s;
    addBox(b, -40, -36.8, P, P + .18, z - 5, z + 5, DARK);
    const profile = [[-40, .18], [-40, 1.5], [-39.6, 2.06], [-38.9, 2.37], [-36.9, 2.37]];
    const at = ([x, h], offset) => [x, P + h, z + offset];
    for (let k = 1; k < profile.length; k++) {
      const p = profile[k - 1], q = profile[k];
      b.pushQuad(GLASS, at(p, -5), at(p, 5), at(q, 5), at(q, -5), 0x526e79);
      for (const u of [-2.5, 0, 2.5]) {
        addStrut(d, at(p, u), at(q, u), .045, WHITE);
      }
    }
    for (const u of [-5, 5]) {
      tube(d, profile.map(p => at(p, u)), .06, STEEL, { sides: 4 });
      addStrut(d, at(profile[4], u), at([-36.9, .18], u), .09, WHITE);
    }
    for (let k = 0; k < 14; k++) {
      const l = z - 4.83 + k * .69, r = l + .6;
      addBox(d, -39.1, -38.46, P + .18, P + .62, l, r, 0x24466d);
      d.pushQuad(0, [-39, P + .62, l], [-39.15, P + 1.39, l],
        [-39.15, P + 1.39, r], [-39, P + .62, r], 0x2866ac, [1, .2, 0]);
    }
    // The light is tucked beneath the leading edge, facing the seats.
    addBox(d, -37.18, -36.88, P + 2.21, P + 2.38, z - 5, z + 5, STEEL);
    for (const h of [-3.5, 0, 3.5]) {
      addBox(d, -37.14, -36.95, P + 2.18, P + 2.22, z + h - .78, z + h + .78, 0xffebce, GLOW, { bottom: true });
    }
  }
  for (let k = -5; k <= 5; k++) {
    const a = k * 7.5;
    d.pushQuad(0, [-35.5, P, a - 2.9], [-35.5, P, a + 2.9],
      [-35.36, P, a + 2.9], [-35.36, P, a - 2.9], WHITE);
  }
  // Stands. Coloured seating blocks, concrete aisles in the close-up version.
  const A0 = ring(43, 61.5, 12), A1 = ring(63, 81.5, 27), B0 = ring(61, 79.5, 26), B1 = ring(81, 99.5, 41);
  const block = stands(L);
  const tier = (A, B, y0, y1, n, color) => {
    const row = t => mixR(A, B, t).map(([x, z]) => [x, y0 + (y1 - y0) * t, z]);
    for (let k = 0; k < n; k++) {
      const low = row(k / n), high = row((k + 1) / n);
      block(low, high, 5, i => color(i, k, 1), CONC);
    }
  };
  const west = i => i >= NZ + 2 * NC + NX && i < 2 * NZ + 2 * NC + NX;
  const shade = (h, f) => (Math.round((h >> 16) * f) << 16) | (Math.round((h >> 8 & 255) * f) << 8) | Math.round((h & 255) * f);
  tier(A0, A1, -1.2, 7.4, 5, (i, k, f) => shade(west(i) && k > 3 ? PALE : (i >> 1) % 7 === 0 ? BLUE2 : BLUE, f));
  tier(B0, B1, 11.2, 23.6, 5, (i, k, f) => shade((i >> 1) % 9 === 4 ? PALE : (i >> 1) % 5 === 0 ? BLUE2 : BLUE, f));
  band(b, A0, P - 1, A0, -1.2, 0x6c7378);                                  // board ring round the pitch
  band(b, ring(63, 81.5, 27), 7.4, ring(63, 81.5, 27), 10.2, GL, GLASS);   // boxes and concourse behind the lower tier
  band(b, B0, 10.2, B0, 11.95, CONC); band(b, B0, 10.2, A1, 10.2, CONC2);
  band(b, B0, 11.95, mixR(B0, B1, .012), 11.95, CONC);
  for (let i = 1; i < N; i += 2) { const p = A1[i]; addStrut(d, [p[0], 7.4, p[1]], [p[0], 10.2, p[1]], .22, CONC); }

  // Recessed passages below the boxes. The profile follows the slope
  // of the rows so the concrete cheeks vanish into the seating bank.
  for (let i = 1; i < N; i += 2) {
    const next = (i + 1) % N;
    const point = (t, side, h) => {
      const p = mix(A0[i], A1[i], t), q = mix(A0[next], A1[next], t);
      const [x, z] = mix(p, q, .5 + side / Math.hypot(q[0] - p[0], q[1] - p[1]));
      return [x, h, z];
    };
    const face = (left, right, bottom, top, t, color, bucket = 0) =>
      d.pushQuad(bucket, point(t, left, bottom), point(t, right, bottom),
        point(t, right, top), point(t, left, top), color);
    face(-1.45, 1.45, 2.17, 4.73, .4, 0x1e2832);
    face(-1.25, 1.25, 2.28, 4.41, .397, 0x131922);
    face(-.35, .35, 4.47, 4.62, .395, 0x8bd6b6, GLOW);
    for (const side of [-1.45, 1.45]) {
      d.pushTri(0, point(.4, side, 2.17), point(.4, side, 4.73), point(.69, side, 4.73), CONC);
      ribbon(d, [point(.4, side, 5.45), point(.69, side, 5.45)], .08, STEEL);
      for (const t of [.4, .69]) addStrut(d, point(t, side, 4.73), point(t, side, 5.48), .037, STEEL);
    }
    d.pushQuad(0, point(.4, -1.45, 4.73), point(.4, 1.45, 4.73),
      point(.69, 1.45, 4.73), point(.69, -1.45, 4.73), CONC, [0, 1, 0]);
  }

  // Outer building: glazed ground floor, deck, open gallery, louvred top band.
  const G = ring(80, 97, 40), O = ring(86, 103, 45), T = ring(83.5, 101, 43);
  band(b, G, -5, G, 1, CONC2); band(b, G, 1, G, 5.4, i => (i % 4 === 1 ? CONC : GL), GLASS, i => i % 4 !== 1); band(b, G, 1, G, 5.4, CONC, 0, i => i % 4 === 1);
  band(b, G, 5.4, O, 5.4, CONC2); band(b, O, 5.4, O, 6.6, WHITE); band(b, O, 6.6, G, 6.6, CONC); band(b, G, 6.6, G, 9.6, i => i % 2 ? CONC : DARK); band(b, G, 9.6, G, 13.6, CONC);
  band(b, G, 13.6, T, 15.5, CONC2);
  for (let k = 0; k < 3; k++) { const y = 15.5 + k * 2.8; band(b, T, y, T, y + 2.72, k % 2 ? STEEL : WHITE); band(d, ring(83.7, 101.2, 43.2), y + 2.6, ring(83.7, 101.2, 43.2), y + 2.8, 0x9fa6a9); }
  // Raking props from the deck to the louvred band, glazing bars and gallery joints.
  for (let i = 0; i < N; i += 2) addStrut(b, [O[i][0] * .985, 6.6, O[i][1] * .985], [T[i][0], 15.6, T[i][1]], .24, WHITE);
  const G1 = ring(80.08, 97.08, 40.08);
  for (let i = 0; i < N; i++) for (const t of [.25, .5, .75]) {
    const j = (i + 1) % N, p = mix(G1[i], G1[j], t - .012), q = mix(G1[i], G1[j], t + .012), strip = (y0, y1, c) => d.pushQuad(0, [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]], c);
    if (i % 4 !== 1) strip(1, 5.4, STEEL); strip(6.6, 13.6, i % 2 ? CONC2 : 0x81868a);
  }
  band(d, G1, 9.5, G1, 9.72, CONC2);
  band(b, T, 23.9, B1, 23.9, CONC); band(b, B1, 23.6, B1, 25, CONC);
  band(d, O, 7.65, O, 7.75, STEEL); band(d, O, 7.15, O, 7.22, STEEL);
  for (let i = 0; i < N; i += 2) { tube(d, [[O[i][0], 6.6, O[i][1]], [O[i][0], 7.7, O[i][1]]], .05, STEEL, { sides: 4 }); }

  // Roof: metal skin with a clear inner strip, a deep edge pipe and radial trusses.
  const E0 = ring(88, 105, 46), E1 = ring(48, 66.5, 15), yo = 27.5, yi = 31.5, curve = t => yo + (yi - yo) * t + Math.sin(t * Math.PI) * 1.9;
  const cuts = [0, .34, .67, 1], C0 = NZ, C1 = C0 + NC, C2 = C1 + NX, C3 = C2 + NC, C4 = C3 + NZ, C5 = C4 + NC, C6 = C5 + NX;
  // Bays with see-through panels: whole south side (z positive), inner half of each corner.
  const south = i => i >= C1 && i < C2, corner = i => i >= C0 && i < C1 || i >= C2 && i < C3 || i >= C4 && i < C5 || i >= C6;
  for (let k = 0; k < 3; k++) {
    const p = mixR(E0, E1, cuts[k]), q = mixR(E0, E1, cuts[k + 1]), clear = i => south(i) && k > 0 || corner(i) && k === 2;
    band(b, p, curve(cuts[k]), q, curve(cuts[k + 1]), i => i % 2 ? 0x9fa9aa : 0xa8b1b1, 0, i => !clear(i));
    band(b, p, curve(cuts[k]), q, curve(cuts[k + 1]), 0x65706f, GLASS, clear);
    // Lattice of the clear panels and the seams of the metal ones.
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, m = clear(i) ? 5 : 2; for (let h = 1; h < m; h++) { const a = mix(p[i], p[j], h / m), c = mix(q[i], q[j], h / m), u = [p[j][0] - p[i][0], p[j][1] - p[i][1]], l = Math.hypot(...u); ribbon(d, [[a[0], curve(cuts[k]) + .05, a[1]], [c[0], curve(cuts[k + 1]) + .05, c[1]]], .12, clear(i) ? 0xb4baba : 0x858f90, { across: [u[0] / l, 0, u[1] / l] }); } }
  }
  band(b, E0, yo - 1.1, E0, yo + .15, WHITE); band(b, E1, yi - .8, E1, yi + .2, WHITE); band(b, E1, yi - .8, mixR(E1, E0, .04), yi - .8, STEEL);
  // Floodlight line under the inner edge, in lengths.
  const F = mixR(E1, E0, .055); band(b, F, yi - .95, mixR(E1, E0, .075), yi - 1.02, 0xf2f0e4, GLOW, i => i % 4 !== 3);
  // Masts lean outward like the points of a crown; stays hold the roof and tie back to the ground.
  for (let i = 0; i < N; i++) {
    const at = (t, y) => { const p = mix(E0[i], E1[i], t); return [p[0], y, p[1]]; };
    const foot = at(.05, 0), top = at(-.2, 43), hold = at(-.05, yo + .3), j = (i + 1) % N, u = [E0[j][0] - E0[i][0], E0[j][1] - E0[i][1]], l = Math.hypot(...u), across = [u[0] / l, 0, u[1] / l];
    tube(b, [[foot[0], -3, foot[2]], at(-.045, 24), top], t => .62 - .34 * t, WHITE, { sides: 5 });
    for (const o of [-1.1, 1.1]) { const g = at(.6, curve(.6) + .15); ribbon(b, [top, [g[0] + across[0] * o, g[1], g[2] + across[2] * o]], .14, 0xd4d5d1, { across }); }
    ribbon(b, [[top[0], 42.2, top[2]], at(-.16, .9)], .16, 0xe0e0dc, { across });
    { const g = at(.6, curve(.6)); addBox(d, g[0] - .8, g[0] + .8, g[1] - .1, g[1] + .5, g[2] - .8, g[2] + .8, WHITE); }
    addStrut(d, hold, at(0, yo - .4), .28, STEEL); if (i % 4) continue;
    // Truss under the skin.
    const lo = t => curve(t) - .5 - 2 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
    const S = [0, .33, .67, 1];
    for (let k = 0; k < 3; k++) { addStrut(d, at(S[k], lo(S[k])), at(S[k + 1], lo(S[k + 1])), .14, STEEL); const m = (S[k] + S[k + 1]) / 2; addStrut(d, at(S[k], lo(S[k])), at(m, curve(m) - .1), .09, STEEL); addStrut(d, at(m, curve(m) - .1), at(S[k + 1], lo(S[k + 1])), .09, STEEL); }
  }
  // Two screens under the end roofs.
  for (const s of [-1, 1]) { const z = s * 84; addBox(b, -9.5, 9.5, 20.6, 28.2, z, z + s * .9, 0x2e3338, 0, { bottom: true }); const e = edge([-9, z], [9, z], s > 0 ? 1 : -1); e.quad(b, 0, 18, 21.1, 27.7, .06, 0x4a6278, GLASS); for (const x of [-7, 7]) addStrut(b, [x, 28, z + s * .5], [x, 30.6, z + s * .5], .2, STEEL); }
  // Entrance hall on the west side, a step in the mapped outline.
  addBox(b, -92, -80, -4, 9.8, -48, 38, WHITE); const e = edge([-92, -48], [-92, 38], -1);
  for (let k = 0; k < 17; k++) { e.quad(b, 1 + k * 5 - .4, 5.1 + k * 5 - .4, .5, 4.6, .06, GL, GLASS); e.quad(b, 1 + k * 5 - .4, 5.1 + k * 5 - .4, 5.6, 8.8, .06, GL, GLASS); for (const m of [1, 2]) e.bar(d, .6 + k * 5 + m * 1.37, .7 + k * 5 + m * 1.37, .5, 8.8, .06, .16, STEEL); }
  e.bar(b, 2, 84, 4.75, 5.15, 0, 2.4, WHITE);
}
