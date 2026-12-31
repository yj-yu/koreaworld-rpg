// Hulls under construction and fitting out: ship [type, length, breadth, depth of the hull, stage, sunk]. Types: 0 LNG carrier (membrane), 1 container ship, 2 tanker, 3 bulk carrier.
//   Stages: 0 bottom blocks, 1 half erected (stern to midships, the top steps down to the open end), 2 hull closed in primer, 3 painted with its deckhouse, 4 afloat at the quay.
//   sunk: metres of the hull that lie in the dock or in the water, out of sight (bottom blocks alone are laid on the floor that is drawn, or they would not be seen). Bow towards +z. Sizes are those of the usual class; forms and colours are ESTIMATED.
import { C, beam, dome, drum, lights } from './kit.js';
const { max, min, sin, abs, PI } = Math;
// share of the full breadth at station t (0 stern, 1 bow), at the keel and at the deck
const plan = t => {
  const run = min(1, 0.55 + t * 3.2),
    entry = t > 0.78 ? (1 - t) / 0.22 : 1;
  return [
    max(0.02, min(run - 0.3 * (t < 0.18 ? 1 - t / 0.18 : 0), Math.sqrt(max(0, entry)) * entry)),
    max(0.05, min(run + 0.3, 1) * Math.sqrt(max(0.004, t > 0.84 ? (1 - t) / 0.16 : 1))),
  ];
};
export function ship(S, [type, L, B, D, stage, sunk], lod) {
  const n = lod > 1 ? 16 : lod ? 10 : 6,
    base = stage ? -sunk : 0.3,
    side = stage < 3 ? C.primer : [C.blue, C.steel, C.black, C.rust][type],
    end = stage === 0 ? 0.92 : stage === 1 ? 0.55 : 1,
    full = stage < 1 ? 3.2 : D;
  const at = t => (t - (stage === 1 ? end / 2 : 0.5)) * L; // a half ship is centred on what there is of it
  const ht = t => (stage === 1 ? D * max((sunk + 3) / D, min(1, 1.5 - (t / end) * 1.05)) : full),
    water = stage === 4 ? 0.4 : stage === 3 ? D * 0.52 - sunk : -1e3;
  const row = t => {
    const [k, d] = plan(t),
      z = at(t),
      h = ht(t),
      y = base + h,
      wall = k + (d - k) * min(1, h / D),
      a = [((k * B) / 2) * 0.86, base, z],
      b = [((k + (wall - k) * 0.4) * B) / 2, base + min(h, D * 0.16), z],
      m = [((k + (wall - k) * 0.7) * B) / 2, max(base + min(h, D * 0.16), min(y, water)), z],
      c = [(wall * B) / 2, y, z];
    return [a, b, m, c];
  };
  let last = null;
  for (let i = 0; i <= n; i++) {
    const t = (end * i) / n,
      R = row(i === n ? min(t, 0.997) : t);
    if (last)
      for (const s of [1, -1]) {
        const q = (p, o) => [p[0] * s, p[1], p[2]],
          f = (a, b, d, e, col) => (s > 0 ? S.quad(q(a), q(b), q(d), q(e), col) : S.quad(q(b), q(a), q(e), q(d), col));
        if (R[1][1] > -1) f(R[0], last[0], last[1], R[1], stage > 2 ? C.keel : side);
        if (R[2][1] - R[1][1] > 0.1) f(R[1], last[1], last[2], R[2], stage > 2 ? C.keel : side);
        f(R[2], last[2], last[3], R[3], side);
        if (s > 0) S.quad([-last[3][0], last[3][1], last[3][2]], [-R[3][0], R[3][1], R[3][2]], R[3], last[3], stage > 2 ? C.brown : C.primer);
      }
    last = R;
  }
  const cap = (R, fwd) => {
    for (let i = 0; i < 3; i++) {
      const a = R[i],
        b = R[i + 1],
        m = p => [-p[0], p[1], p[2]];
      if (b[1] === a[1] || b[1] < -1) continue;
      const paint = stage > 2 && i < 2 ? C.keel : side;
      fwd ? S.quad(m(a), a, b, m(b), paint) : S.quad(a, m(a), m(b), b, paint);
    }
  };
  cap(row(0), false);
  // The last station retains a finite breadth even at the stem.
  cap(last, true);
  const deck = base + D;
  if (lod && stage === 1) for (let i = 1; i < 6; i++) S.box(0, base + ht((end * i) / 6) - 0.5, at((end * i) / 6), B * 0.9, 2.6, 0.5, C.primer); // bulkheads that stand out of the open blocks
  if (lod > 1 && stage < 3)
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const z = at(0.12 + (end * 0.72 * i) / 9),
          h = max(0, base + ht(0.12 + (end * 0.72 * i) / 9));
        for (let y = 2.2; y < h; y += 4.4) S.box(s * (B / 2 + 1), y, z, 1.4, 0.16, L * 0.055, C.steel, { bottom: true });
        S.box(s * (B / 2 + 1.7), 0, z, 0.14, h + 1, 0.14, C.steel);
      }
  if (stage < 2) return S;
  if (type === 0) {
    S.slab(
      [
        [-B * 0.33, at(0.2)],
        [B * 0.33, at(0.2)],
        [B * 0.33, at(0.84)],
        [-B * 0.33, at(0.84)],
      ],
      deck,
      deck + 6.5,
      stage > 2 ? C.rust : C.primer,
    );
    if (lod)
      for (let i = 0; i < 4; i++) {
        const z = at(0.28 + i * 0.155);
        drum(S, 0, z, 2.6, 2.6, deck + 6.5, deck + 10, 8, C.white);
        if (lod > 1) lattice4(S, 4.5, z, deck + 6.5);
      }
    if (stage > 2) S.box(0, deck + 7.6, at(0.52), 1.6, 1, L * 0.6, C.pipe);
  }
  if (type === 1)
    for (let i = 0; i < (lod ? 12 : 5); i++) {
      const m = lod ? 12 : 5,
        t = 0.24 + (0.62 * i) / m;
      if (abs(t - 0.66) > 0.03) S.box(0, deck, at(t), B * 0.92, stage > 2 ? 9 : 2, lod ? 1.6 : 4, stage > 2 ? C.steel : C.primer);
    }
  if (type === 2 && lod) {
    // Cargo lines turn out to the loading manifold on each side amidships.
    for (const i of [-1, 0, 1]) {
      const z = at(0.53) + i * 1.6;
      beam(S, [i * 1.4, deck + 1.4, at(0.22)], [i * 1.4, deck + 1.4, at(0.85)], 0.95, C.pipe);
      beam(S, [-B * 0.45, deck + 1.4, z], [B * 0.45, deck + 1.4, z], 0.95, C.pipe);
      if (lod > 1)
        for (const s of [-1, 1]) S.bar([s * B * 0.45, deck + 1.4, z], [s * B * 0.46, deck + 1.4, z], 0.8, 0.8, 6, C.rust, 2);
    }
    for (const s of [-1, 1]) S.box(s * B * 0.4, deck, at(0.53), 2, 1, 6, C.steel);
    if (lod > 1) for (let i = 0; i < 8; i++) S.box(0, deck, at(0.24 + i * 0.084), 4.5, 1, 0.6, C.steel);
  }
  if (type === 3) for (let i = 0; i < 7; i++) S.box(0, deck, at(0.27 + i * 0.092), B * 0.55, 2.4, L * 0.066, stage > 2 ? C.green : C.primer);
  if (stage < 3) return S;
  // deckhouse and funnel; a large container ship has its bridge forward
  const house = (t, w, l, h) => {
    S.box(0, deck, at(t), w, h - 3, l, C.white);
    if (lod) {
      S.mark(0, stage === 4 ? 0.55 : 0.25);
      // Inset rhythm of accommodation windows, with a wider wheelhouse above.
      // Only the outer face is visible, leaving room for mullions in the same budget.
      const windows = (y, width, depth, height, n, offset = 0) => {
        for (const s of [-1, 1]) {
          const z = at(t) + offset + s * (depth + 0.06);
          for (let i = 0; i < n; i++) {
            const x = width * ((i + 0.5) / n - 0.5),
              a = (s * width * 0.42) / n;
            S.quad([x - a, y, z], [x + a, y, z], [x + a, y + height, z], [x - a, y + height, z], C.black);
          }
        }
      };
      for (let y = 3; y < h - 4; y += lod > 1 ? 3 : 6) windows(deck + y, w * 0.86, l / 2, 1, lod > 1 ? 4 : 1);
      windows(deck + h - 2.5, B * 0.99, 3.5, 1.65, lod > 1 ? 8 : 3, l / 2 - 3.5);
      S.mark();
    }
    S.box(0, deck + h - 3, at(t) + l / 2 - 3.5, B * 1.02, 3, 7, C.white, { bottom: true });
  };
  const back = 0.14;
  if (type === 1 && L > 300) {
    house(0.66, B * 0.8, 13, 36);
    S.box(0, deck, at(back), 16, 26, 14, C.white);
  } else house(back, B * 0.74, 16, type === 1 ? 32 : 26);
  drum(S, 0, at(back - 0.055), 4.4, 3.6, deck, deck + (type === 0 ? 30 : 32), lod ? 8 : 4, C.orange);
  if (lod) beam(S, [0, deck, at(0.95)], [0, deck + 13, at(0.95)], 0.5, C.pale);
  if (lod > 1) {
    for (const s of [-1, 1]) S.bar([s * B * 0.42, deck + 5, at(back) - 4], [s * B * 0.42, deck + 8, at(back) + 5], 1.5, 1.5, 6, C.orange, 2);
    lights(
      S,
      Array.from({ length: 10 }, (_, i) => [i % 2 ? B * 0.45 : -B * 0.45, deck + 3, at(0.2 + i * 0.07)]),
      0.6,
    );
  }
  return S;
}
function lattice4(S, r, z, y) {
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    S.bar([sin(a) * r, y, z + Math.cos(a) * r], [sin(a) * r, y + 3.5, z + Math.cos(a) * r], 0.5, 0.5, 6, C.pipe, 1);
  }
  dome(S, 0, y + 3.5, z, 2.6, 0.8, 8, 2, C.white);
}
