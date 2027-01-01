// Hanok churches: timber frames filled cell by cell, and a hip-and-gable roof with a skin of painted sheet or stone slates.
// k is the Kit of wonju-hanok.mjs, a frame whose +z looks out of the wall.
const { abs, floor, hypot, max, min, round, sign } = Math;
const rect = (k, x0, x1, y0, y1, z, hex, bucket = 0) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], hex, bucket);

// Filling of one cell of a frame with its border of timber (t wide).
export function cell(k, x0, x1, y0, y1, kind, { hex = '#e6e3da', wood = '#6b3425', t = .07, cols = 3, rows = 3, lit = false, bar = wood, joint = '#6f4033' } = {}) {
  const w = x1 - x0, h = y1 - y0, glass = lit ? 2 : 1;
  if (kind === 'panel') rect(k, x0, x1, y0, y1, 0, k.v(hex, .03));
  if (kind === 'brick') {
    rect(k, x0, x1, y0, y1, 0, k.v(hex, .04));
    for (let y = y0 + .16, j = 0; y < y1 - .04; y += .16, j++) { rect(k, x0, x1, y, y + .018, .012, joint); for (let x = x0 + (j % 2 ? .27 : .81); x < x1 - .05; x += 1.08) rect(k, x, x + .018, y - .142, y, .012, joint); }
  }
  if (kind === 'window' || kind === 'lattice') {
    rect(k, x0, x1, y0, y1, -.05, kind === 'window' ? (lit ? '#c9b98c' : '#3f4b50') : lit ? '#e2c88f' : '#b9ad92', kind === 'window' ? glass : lit ? 2 : 0);
    const b = kind === 'window' ? .022 : .014;
    for (let i = 1; i < cols; i++) rect(k, x0 + w * i / cols - b, x0 + w * i / cols + b, y0, y1, .005, bar);
    for (let j = 1; j < rows; j++) rect(k, x0, x1, y0 + h * j / rows - b, y0 + h * j / rows + b, .01, bar);
  }
  if (kind === 'door') { // leaves of boards between rails, cols leaves
    for (let i = 0; i < cols; i++) { const a = x0 + w * i / cols, c = x0 + w * (i + 1) / cols; rect(k, a + .015, c - .015, y0, y1, -.03, k.v(hex, .06)); for (const y of [y0 + h * .08, y0 + h * .46, y1 - h * .1]) rect(k, a + .05, c - .05, y, y + .09, .0, bar); }
    k.box(x0 + w / 2 + .05, x0 + w / 2 + .09, y0 + h * .4, y0 + h * .52, 0, .05, '#b9a77c', { skip: 'n' });
  }
  for (const [a, c, p, q] of [[x0, x1, y0, y0 + t], [x0, x1, y1 - t, y1], [x0, x0 + t, y0 + t, y1 - t], [x1 - t, x1, y0 + t, y1 - t]]) rect(k, a, c, p, q, .035, wood);
}
// Wall with posts at xs. bays[i] lists cells [u0, u1, y0, y1, kind, options], u running 0 to 1 between the posts.
export function frameWall(k, xs, y0, y1, bays, { wood, post = .2, plate = .24, ends = [true, true], ...opt }) {
  bays.forEach((cells, i) => { const a = xs[i] + post / 2, w = xs[i + 1] - xs[i] - post; for (const [u, v, p, q, kind, o] of cells) cell(k, a + u * w, a + v * w, y0 + p, y0 + q, kind, { wood, ...opt, ...o }); });
  xs.forEach((x, i) => { if ((i || ends[0]) && (i < xs.length - 1 || ends[1])) k.box(x - post / 2, x + post / 2, y0 - .1, y1, -post / 2, .09, wood, { skip: 'bnt' }); });
  k.box(xs[0] - .12, xs.at(-1) + .12, y1 - .02, y1 + plate, -.1, .13, wood, { skip: 'n' });
}

/**
 * Hip-and-gable roof, ridge along x, eaves at EX, EZ. split is the height share of the hips below the gable.
 * skin 'sheet' (painted metal in broad strips) or 'slate' (overlapping stone slates with ragged lower edges).
 */
export function gabledHip(k, { EX, EZ, eave, rise, split = .5, lift = .2, sag = .25, skin, tones, under = '#4c4648', ridge, wallX, wallZ, plate, rafter, tip, soffit = '#6d5a45', step = .55, inset = .5, gable, barge, slate = .46 }) {
  const GX = EX - split * EZ, prof = s => eave + rise * ((1 - sag) * s + sag * s * s), lf = (u, s) => lift * min(1, abs(u)) ** 4 * max(0, 1 - s / .8), wide = s => (s <= split ? EX - s * EZ : GX);
  const faces = [1, -1].flatMap(f => [
    { top: 1, half: wide, P: (x, s, o = 0) => [f * x, prof(s) + lf(x / wide(s), s) + o, f * EZ * (1 - s)], len: EX },
    { top: split, half: s => EZ * (1 - s), P: (z, s, o = 0) => [f * (EX - s * EZ), prof(s) + lf(z / (EZ * (1 - s)), s) + o, -f * z], len: EZ }]);
  const tone = () => k.v(tones[floor(k.rng() * tones.length)], .05), slopeLen = hypot(EZ, rise), sheetHex = skin === 'sheet' ? tones[0] : under;
  for (const { top, half, P } of faces) {
    const S = top === 1 ? [0, split / 2, split, (1 + split) / 2, 1] : [0, split / 2, split], n = max(6, round(half(0) * 2 / 1.1)), sheet = skin === 'sheet';
    for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < n; i++) {
      const u = -1 + 2 * i / n, v = -1 + 2 * (i + 1) / n, a = half(S[j]), c = half(S[j + 1]), o = sheet ? 0 : -.02;
      k.poly([P(u * a, S[j], o), P(v * a, S[j], o), P(v * c, S[j + 1], o), P(u * c, S[j + 1], o)], sheet ? k.v(tones[i % tones.length], .02) : under);
      if (!j) k.poly([P(u * a, 0, -.1), P(v * a, 0, -.1), P(v * a, 0, o), P(u * a, 0, o)], sheet ? tones[0] : under);
    }
    if (sheet) continue;
    const ds = slate / slopeLen;
    for (let s = 0; s < top - ds * .3; s += ds) {
      const W = half(s), s1 = min(top, s + ds * 1.25), W1 = half(s1);
      for (let x = -W - k.rng() * .3; x < W - .08;) {
        const w = slate * (.8 + k.rng() * .7), a = max(-W, x), c = min(W, x + w), m = a + (c - a) * (.3 + .4 * k.rng()), dip = ds * (.15 + .2 * k.rng()); x += w;
        if (c - a < .1) continue;
        const f = max(-W1, min(W1, a)), g = max(-W1, min(W1, c)), r = .05 + k.rng() * .03, low = s ? s - dip : -dip * .5, base = [P(a, s, r), P(m, max(-.03, low), r + .01), P(c, s + ds * .12 * k.rng(), r)];
        k.poly(g - f > .02 ? [...base, P(g, s1, .005), P(f, s1, .005)] : [...base, P((f + g) / 2, s1, .005)], tone());
      }
    }
  }
  // gables behind the verge
  const h0 = prof(split), zg = EZ * (1 - split);
  for (const f of [1, -1]) {
    const x = f * (GX - inset), t = [[x, h0 - .05, f * zg], [x, h0 - .05, -f * zg], [x, prof(1) - .08, 0]]; k.poly(t, k.v(gable, .02));
    k.poly([[x - f * .05, h0 + .01, f * zg], [f * GX, h0 + .01, f * zg], [f * GX, h0 + .01, -f * zg], [x - f * .05, h0 + .01, -f * zg]], sheetHex);
    for (const d of [1, -1]) {
      const A = [f * GX, h0, d * zg], B = [f * GX, prof(1), 0], dn = (p, v, e = 0) => [p[0] - f * e, p[1] - v, p[2]];
      const q = [dn(A, .12), dn(B, .12), dn(B, .12, inset), dn(A, .12, inset)]; k.poly(f * d > 0 ? q : q.reverse(), k.v(soffit, .05));
      k.beam(dn(A, .2, .05), dn(B, .2, .05), .08, .3, barge, { ends: '', top: false });
      k.beam([A[0] - f * .1, A[1] + .1, A[2]], [B[0] - f * .1, B[1] + .1, 0], ridge.w, ridge.h, ridge.hex, { ends: '', under: false });
      const H = s => [f * (EX - s * EZ), prof(s) + lf(1, s) + .1, d * EZ * (1 - s)];
      for (let i = 0; i < 2; i++) k.beam(H(split * (1 - i / 2)), H(split * (1 - (i + 1) / 2)), ridge.w, ridge.h, ridge.hex, { under: false, ends: i ? 'q' : '', endCol: ridge.cap });
      if (ridge.crest) { crest(k, H(.02), [f, d], ridge.hex); crest(k, [A[0], A[1] + .2, A[2]], [f, d], ridge.hex); }
      else k.box(A[0] - .15, A[0] + .15, A[1] + .05, A[1] + .36, A[2] - .15, A[2] + .15, ridge.cap);
    }
    if (ridge.crest) crest(k, [f * GX, prof(1) + .25, 0], [f, 0], ridge.hex, 1.3);
  }
  k.beam([-GX - .05, prof(1) + .14, 0], [GX + .05, prof(1) + .14, 0], ridge.w * 1.15, ridge.h * 1.35, ridge.hex, { ends: 'both', endCol: ridge.cap, under: false });
  // eaves seen from below
  for (const { half, P, len } of faces) {
    const main = len === EX, W = main ? wallX : wallZ, D = main ? wallZ : wallX, probe = P(0, 0), dir = [sign(round(probe[0] * 9)), sign(round(probe[2] * 9))], inn = u => { const p = P(u * half(0), 0); return main ? [p[0] / EX * W, plate + .24, dir[1] * D] : [dir[0] * D, plate + .24, p[2] / EZ * W]; };
    for (let i = 0; i < 4; i++) { const u = -1 + i / 2, v = u + .5, o = P(u * half(0), 0, -.1), q = P(v * half(0), 0, -.1); k.poly([inn(u), inn(v), q, o], soffit); }
    for (let i = 0, n = round(2 * len / step); i < n; i++) { const u = -1 + 2 * (i + .5) / n, o = P(u * half(0), 0, -.2), a = inn(u); k.beam([a[0], a[1] - .06, a[2]], a.map((v, t) => v + (o[t] - v) * .95 - (t === 1 ? .02 : 0)), .13, .13, rafter, { top: false, endCol: tip }); }
  }
  return { top: prof(1), GX, gableX: GX - inset, gableY: h0 };
}
// Curled end tile of a ridge, seen as a small upright leaf.
function crest(k, [x, y, z], [fx, fz], hex, s = 1) {
  const l = hypot(fx, fz), g = k.at(x, z, Math.atan2(fx / l, fz / l), y);
  g.box(-.13 * s, .13 * s, -.1, .14 * s, -.1, .08, hex); g.poly([[-.2 * s, .1 * s, .05], [.2 * s, .1 * s, .05], [.26 * s, .34 * s, .1], [0, .24 * s, .06], [-.26 * s, .34 * s, .1]], hex); g.poly([[-.08 * s, .2 * s, .07], [.08 * s, .2 * s, .07], [0, .42 * s, .07]], hex);
}
// Latin cross laid on a gable or a wall.
export function wallCross(k, x, y, h, hex, t = .05) { rect(k, x - t, x + t, y, y + h, .03, hex); rect(k, x - h * .32, x + h * .32, y + h * .62 - t, y + h * .62 + t, .034, hex); }
