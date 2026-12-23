// Painted temple hall, two storey pavilion and stone pagoda built from hanok.mjs parts.
// Local frame: x along the front, z toward the front, y up.
import { addBox, addPolyFrustum, addTaperedBox, addQuad } from '../leveled-kit.mjs';
import { C, giwaRoof, outEdges, stoneBase, tone, masonry } from './hanok.mjs';

export const P = {
  post: 0x74473a, green: 0x4f7a68, greenDark: 0x3c5f53, blue: 0x4d6f86, red: 0x96503e, ochre: 0xb58d52, cream: 0xd6cdb6,
  door: 0x587768, paper: 0xb4b49c, plaster: 0xd2c8b0, soffit: 0x66877a, rafter: 0x6d4a3c, board: 0x9a5b45, plaque: 0x23272b,
};

/** Bracket rows between the lintel and the soffit: painted wedges, their steps up close. */
export function brackets({ b, d }, x0, x1, z0, z1, y0, y1, { per = 1.1, out = .85, pal = P, drop = 0 } = {}) {
  outEdges(x0, x1, z0, z1).forEach(e => {
    e.quad(b, 0, e.len, y0, y1, .02, pal.cream);
    const yo = y1 - drop, n = Math.max(2, Math.round(e.len / per)), w = e.len / n * .27, h = y1 - y0, tones = [pal.green, pal.blue];
    for (let i = 0; i <= n; i++) {
      const s = e.len * i / n, c = tones[i % 2], A = [s - w * .45, s + w * .45], B = [s - w, s + w];
      b.pushQuad(0, e.p(A[0], y0, .06), e.p(A[1], y0, .06), e.p(B[1], yo, out), e.p(B[0], yo, out), c);
      for (const k of [0, 1]) b.pushTri(0, e.p(A[k], y0, .02), e.p(A[k], y0, .06), e.p(B[k], yo, out), tone(c, .8)), b.pushTri(0, e.p(A[k], y0, .02), e.p(B[k], yo, out), e.p(B[k], y1, .02), tone(c, .8));
      for (let j = 1; j <= 3; j++) { const t = j / 3.4, o = .06 + (out - .06) * t + .1, y = y0 + (h - drop) * t, q = w * (1.25 + .25 * j); if (j !== 2 || i % 2) e.quad(d, s - q, s + q, y - .06, y + .08, o, [pal.red, pal.ochre, pal.greenDark][j - 1]); }
      e.quad(d, s - w * .4, s + w * .4, yo - .26, yo - .07, out + .03, pal.ochre);
    }
  });
}

/** One bay of painted lattice doors, window over a dado, or plain wall. */
function panelBay({ b, d }, e, s0, s1, y0, y1, type, pal, leaves, lattice) {
  const w = s1 - s0, m = (s0 + s1) / 2;
  if (type === 'open') return;
  e.quad(b, s0, s1, y0, y0 + .24, .06, pal.post);
  if (type === 'door') {
    const v0 = y0 + .24, hip = v0 + (y1 - v0) * .26;
    e.quad(b, s0, s1, hip, y1, -.04, pal.paper); e.quad(b, s0, s1, v0, hip, -.02, pal.door);
    for (let i = 0; i <= leaves; i++) { const a = s0 + w * i / leaves; e.quad(b, Math.max(s0, a - .07), Math.min(s1, a + .07), v0, y1, .01, pal.door); }
    for (let i = 0; i < leaves; i++) { const a = s0 + w * i / leaves + .07, c = s0 + w * (i + 1) / leaves - .07, mid = (hip + y1) / 2;
      e.quad(d, a + .12, c - .12, v0 + .1, hip - .1, -.005, pal.red);
      if (lattice === 'flower') for (const v of [hip + (y1 - hip) * .25, mid, hip + (y1 - hip) * .75]) { const k = i % 2, u = (a + c) / 2, r = .13; d.pushQuad(0, e.p(u - r, v, -.01), e.p(u, v + r, -.01), e.p(u + r, v, -.01), e.p(u, v - r, -.01), k ? pal.red : pal.ochre); }
      const n = lattice === 'flower' ? 3 : 2; for (let k = 1; k < n; k++) e.quad(d, a + (c - a) * k / n - .02, a + (c - a) * k / n + .02, hip, y1, -.02, pal.greenDark);
      for (const t of [.16, .5, .84]) { const v = hip + (y1 - hip) * t; e.quad(d, a, c, v - .05, v + .05, -.018, pal.greenDark); } }
  } else {
    e.quad(b, s0, s1, y0 + .24, y1, -.05, pal.plaster); const a = y0 + (y1 - y0) * .4; e.quad(b, s0, s1, a, a + .16, .02, pal.post);
    if (type === 'window') { const q = Math.min(.75, w * .32); e.quad(b, m - q, m + q, a + .16, y1 - .2, -.02, pal.door); for (const k of [-1, 1]) { const c = m + k * q / 2; e.quad(b, c - q * .4, c + q * .4, a + .26, y1 - .3, 0, pal.paper); for (const u of [-.13, .13]) e.quad(d, c + u - .015, c + u + .015, a + .26, y1 - .3, .015, pal.greenDark); } }
    else for (const k of w > 2.4 ? [1 / 3, 2 / 3] : [.5]) e.quad(b, s0 + w * k - .08, s0 + w * k + .08, y0 + .24, y1, .01, pal.post);
  }
}

/** Posts, lintel, wall panels. sides: front, right, back, left; a name or one name a bay. */
export function walls4({ b, d }, { xs, zs, y0, y1, r = .24, head = .42, sides, leaves = 4, round = 8, pal = P, inner = false, lattice = 'flower', footing = true, corner = null }) {
  const x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1);
  for (const x of xs) for (const z of zs) {
    const edgeOn = x === x0 || x === x1 || z === z0 || z === z1; if (!inner && !edgeOn) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .88, sides: edgeOn ? round : 5, hex: pal.post, capTop: false, capBot: false });
    if (footing && edgeOn && z > z0) addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .02, y1: y0 + .13, r0: r * 1.75, r1: r * 1.5, sides: 4, hex: C.granite, capBot: false });
    if (z === z1) addPolyFrustum(d, { cx: x, cz: z, y0: y1 - .75, y1: y1 - head, r0: r * 1.02, r1: r * .97, sides: round, hex: pal.green, capTop: false, capBot: false });
  }
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const t = sides[['front', 'right', 'back', 'left'][i]], cut = i % 2 ? zs.slice().reverse() : i ? xs.slice().reverse() : xs;
    e.bar(b, -.3, e.len + .3, y1 - head, y1 - .12, -.12, .12, pal.green); e.bar(b, -.4, e.len + .4, y1 - .12, y1 + .06, -.2, .24, pal.greenDark);
    for (let k = 0; k + 1 < cut.length; k++) {
      const s0 = Math.abs(cut[k] - cut[0]) + r * .7, s1 = Math.abs(cut[k + 1] - cut[0]) - r * .7, ty = Array.isArray(t) ? t[k] : t;
      if (i !== 2) for (const [a, c, h] of [[s0, s0 + .5, pal.red], [s0 + .5, s0 + .62, pal.cream], [s1 - .5, s1, pal.red], [s1 - .62, s1 - .5, pal.cream]]) e.quad(d, a, c, y1 - head + .02, y1 - .14, .135, h);
      panelBay({ b, d }, e, s0, s1, y0, y1 - head, ty, pal, leaves, lattice);
    }
  });
}

/**
 * Whole painted hall. y0 is the floor. over: eave beyond the posts, br: bracket height.
 * Returns the roof numbers for the caller.
 */
export function hall(L, { xs, zs, y0, colH, br = 1, over = 2.2, rise, kind = 'paljak', g = .5, sides, leaves = 4, pal = P, per = 1.1, plaque = 1.9, nu = 8, gap = .8, lift = .55, inner = false, r = .24, out = .85, lattice, ridgeH = .5, footing = true, ornament = .55, head, round = 8, raf = .8 }) {
  const wx = xs.at(-1), wz = zs.at(-1), y1 = y0 + colH, X = wx + (kind === 'matbae' ? over * .8 : over), Z = wz + over, f = t => .6 * t + .4 * t * t;
  walls4(L, { xs, zs, y0, y1, r, sides, leaves, pal, inner, lattice, footing, head, round });
  if (br > .2) brackets(L, -wx, wx, -wz, wz, y1 + .06, y1 + br, { per, pal, out, drop: Math.min(br * .5, out * rise * .72 / Z + .05) });
  const y = y1 + br + .34 - rise * f((Z - wz) / Z) + .02;
  const roof = giwaRoof(L, { X, Z, y, h: rise, wx, wz, kind, g, nu, gap, lift, flat: true, soffit: pal.soffit, rafter: pal.rafter, gable: pal.board, rafters: raf, ridgeH, ribW: .11, ornament });
  if (plaque) { // Blank name board, leaning out under the eave.
    const p = plaque / 2, a = y1 - .15, c = y1 + Math.min(.75, br * .72), o = wz + out * .8;
    addQuad(L.b, [-p, a, o], [p, a, o], [p, c, o + .22], [-p, c, o + .22], pal.ochre); addQuad(L.b, [-p + .1, a + .1, o + .05], [p - .1, a + .1, o + .05], [p - .1, c - .1, o + .24], [-p + .1, c - .1, o + .24], P.plaque);
    L.b.pushQuad(0, [-p, a, o], [p, a, o], [p, a, o - .25], [-p, a, o - .25], pal.red, [0, -1, 0]);
  }
  return { X, Z, eave: y, top: roof.top };
}

/** Stairs down from (y1, z0) to (y0, z1) with low stone side walls. */
export function stairs({ b, d }, x0, x1, z0, z1, y0, y1, { hex = 0xaaa499, down = 1, sides = true } = {}) {
  const n = Math.max(2, Math.round((y1 - y0) / .19)), t = (z1 - z0) / n, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y1 - h * i, z = z0 + t * i, c = i % 2 ? hex : tone(hex, .95);
    b.pushQuad(0, [x0, y - h, z + t], [x1, y - h, z + t], [x1, y, z + t], [x0, y, z + t], tone(hex, .86), [0, 0, 1]); b.pushQuad(0, [x0, y, z], [x0, y, z + t], [x1, y, z + t], [x1, y, z], c, [0, 1, 0]); }
  b.pushQuad(0, [x0, y0, z1], [x1, y0, z1], [x1, y0 - down, z1], [x0, y0 - down, z1], tone(hex, .8), [0, 0, 1]);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const u = x + s * .32;
    const f = sides ? .22 : 0;
    for (const v of [x, u]) b.pushQuad(0, [v, y0 - down, z0], [v, y0 - down, z1 + .1], [v, y0 + f, z1 + .1], [v, y1 + f, z0], tone(hex, .9), [s, 0, 0]);
    b.pushQuad(0, [x, y1 + f, z0], [u, y1 + f, z0], [u, y0 + f, z1 + .1], [x, y0 + f, z1 + .1], 0xb7b1a5, [0, 1, 1]); b.pushQuad(0, [x, y0 - down, z1 + .1], [u, y0 - down, z1 + .1], [u, y0 + f, z1 + .1], [x, y0 + f, z1 + .1], hex, [0, 0, 1]);
  }
}

/** Dry stone retaining terrace: random coursed front, floor and capstones. */
export function rubbleTerrace({ b, d }, x0, x1, z0, z1, y0, y1, { floor = 0xb3a78f, cap = 0xb3ada2, seed = 4, faces = [0, 1, 3], course = .5, len = 1, hex = 0xa09a8d } = {}) {
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    e.quad(b, 0, e.len, y0, y1 - .16, 0, hex);
    if (faces.includes(k)) { const lo = Math.max(y0, y1 - 2.6); masonry(d, e, { y0: lo, y1: y1 - .16, course, len, seed: seed + k, o: .02, hex }); }
    e.bar(b, -.06, e.len + .06, y1 - .16, y1, -.4, .06, cap);
  });
  b.pushQuad(0, [x0 + .3, y1 - .01, z0 + .3], [x0 + .3, y1 - .01, z1 - .3], [x1 - .3, y1 - .01, z1 - .3], [x1 - .3, y1 - .01, z0 + .3], floor, [0, 1, 0]);
}

/** Three storey Silla type stone pagoda, H high to the top of the finial. */
export function pagoda({ b, d }, x, z, y, { H = 9, base = 3.2, tiers = 3, finial = .3, stone = 0xb4ada0, bases = 1 } = {}) {
  const body = H * (1 - finial), k = body / (bases === 2 ? 1.62 : 1.42), sq = (w, h, y0, hex, w1 = w) => addTaperedBox(b, x - w / 2, x + w / 2, z - w / 2, z + w / 2, x - w1 / 2, x + w1 / 2, z - w1 / 2, z + w1 / 2, y0, y0 + h, hex);
  let v = y - .6; const s = tone(stone, .92);
  sq(base * 1.12, .6 + .22 * k, v, s); v += .6 + .22 * k;
  for (let q = 0; q < bases; q++) { const w = base * (q ? .74 : 1) * .84, h = (q ? .2 : .13) * k; sq(w, h, v, stone); for (const u of [-1, 0, 1]) for (const f of [-1, 1]) { const c = u * (w / 2 - .1), o = w / 2 + .02; d.pushQuad(0, [x + c - .09, v, z + f * o], [x + c + .09, v, z + f * o], [x + c + .09, v + h, z + f * o], [x + c - .09, v + h, z + f * o], tone(stone, 1.07)); d.pushQuad(0, [x + f * o, v, z + c - .09], [x + f * o, v, z + c + .09], [x + f * o, v + h, z + c + .09], [x + f * o, v + h, z + c - .09], tone(stone, 1.07)); } v += h; sq(w * 1.16, .05 * k, v, tone(stone, 1.05), w * 1.1); v += .05 * k; }
  let w = base * (bases === 2 ? .42 : .52);
  for (let i = 0; i < tiers; i++) {
    const h = (i ? .12 : .3) * k; sq(w, h, v, stone); for (const u of [-1, 1]) for (const f of [-1, 1]) { const c = u * (w / 2 - .08), o = w / 2 + .015; d.pushQuad(0, [x + c - .08, v, z + f * o], [x + c + .08, v, z + f * o], [x + c + .08, v + h, z + f * o], [x + c - .08, v + h, z + f * o], tone(stone, 1.07)); d.pushQuad(0, [x + f * o, v, z + c - .08], [x + f * o, v, z + c + .08], [x + f * o, v + h, z + c + .08], [x + f * o, v + h, z + c - .08], tone(stone, 1.07)); } v += h;
    const e = w * 1.72; sq(w * 1.12, .045 * k, v, s, w * 1.45); v += .045 * k; sq(e, .035 * k, v, tone(stone, 1.03)); v += .035 * k;
    // Roof stone with lifted corners.
    const top = w * .84, rh = .09 * k, a = e / 2, c = top / 2, lift = .03 * k;
    for (let q = 0; q < 4; q++) { const R = ([p, t]) => [[p, t], [t, -p], [-p, -t], [-t, p]][q], pt = (p, yy, t) => { const [m, n] = R([p, t]); return [x + m, yy, z + n]; };
      b.pushQuad(0, pt(-a, v + lift, a), pt(0, v, a), pt(0, v + rh, c), pt(-c, v + rh, c), stone); b.pushQuad(0, pt(0, v, a), pt(a, v + lift, a), pt(c, v + rh, c), pt(0, v + rh, c), stone);
       }
    v += rh; w *= .84;
  }
  if (finial > .05) { const f = H * finial, r = w * .5; sq(w * .8, f * .1, v, s); lathe5(b, x, z, [[r * .5, v + f * .1], [r, v + f * .16], [r * .9, v + f * .24], [r * .35, v + f * .3], [r * .8, v + f * .38], [r * .3, v + f * .44], [r * .72, v + f * .54], [r * .25, v + f * .6], [r * .5, v + f * .7], [r * .2, v + f * .76], [.02, v + f]], tone(stone, .9)); v += f; }
  else sq(w * .8, .1 * k, v, s);
  return v;
}
function lathe5(b, x, z, prof, hex) { for (let i = 0; i + 1 < prof.length; i++) addPolyFrustum(b, { cx: x, cz: z, y0: prof[i][1], y1: prof[i + 1][1], r0: prof[i][0], r1: prof[i + 1][0], sides: 6, hex, capTop: false, capBot: false }); }

export { stoneBase };
