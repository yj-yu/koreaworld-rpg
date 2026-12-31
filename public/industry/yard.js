// The ground of a shipyard: dry docks with their gate, ship blocks on trestles, the flat carriers that move them, scaffold stores.
//   The game's terrain has no pits, so a dock is drawn as its dark floor just over the ground between low walls; the hulls stand in it as deep as a real dock (ship.js sunk).
//   dock [length, breadth, gate at 1 +z or -1 -z end]. block [shape 0..3, length, breadth, height]. carrier [breadth, length, height of the block on it, run in m].
import { C, beam, drum, lights } from './kit.js';
const { sin, cos, PI, min } = Math;
export function dock(S, [L, W, gate], lod) {
  const a = W / 2,
    b = L / 2,
    t = 1.6,
    y = 0.12;
  S.mark(1).quad([-a, y, -b], [-a, y, b], [a, y, b], [a, y, -b], [0.24, 0.24, 0.23]).mark();
  for (const s of [-1, 1]) S.box(s * (a + t / 2), -7, 0, t, 7.9, L, C.conc);
  S.box(0, -7, -gate * (b + t / 2), W + t * 2, 7.9, t, C.conc);
  S.box(0, -7, gate * (b + 3), W + 6, 9.2, 6, C.rust);
  if (!lod) return S;
  S.mark(1);
  for (let i = 0, n = lod > 1 ? 30 : 12; i < n; i++) S.box(0, y, -b + ((i + 0.5) * L) / n, W * 0.12, 0.5, (L / n) * 0.5, C.old);
  S.mark();
  // Mark the caisson edge on the dock side, whichever way the dock faces.
  const z = gate * (b - 0.04);
  for (let i = 0, n = Math.ceil(W / 6); i < n; i++) {
    const x = -a + ((i + 0.5) * W) / n,
      dx = (gate * W * 0.26) / n;
    S.quad([x + dx, 0.3, z], [x - dx, 0.3, z], [x - dx + 1, 2.1, z], [x + dx + 1, 2.1, z], C.yellow);
  }
  if (lod > 1)
    for (const s of [-1, 1]) {
      const x = s * (a + t * 0.5),
        n = min(60, Math.ceil(L / 9));
      S.box(x, 1.9, 0, 0.07, 0.07, L, C.yellow, { bottom: true });
      for (let i = 0; i <= n; i++) {
        const u = -b + (i * L) / n;
        beam(S, [x, 0.9, u], [x, 1.93, u], 0.07, C.yellow);
      }
    }
  return lights(
    S,
    Array.from({ length: 12 }, (_, i) => [(i % 2 ? 1 : -1) * (a + t), 1, -b + ((i + 0.5) * L) / 12]),
    0.6,
  );
}
/** One block, standing on y: 0 double bottom, 1 side shell with frames, 2 bow or stern piece, 3 engine casing */
export function piece(S, kind, l, w, h, y, lod, col = C.primer) {
  if (kind === 2) {
    for (let i = 0, n = lod ? 5 : 3; i < n; i++) {
      const t = i / n;
      S.box(0, y + h * t, l * 0.08 * t, w * (1 - t * 0.2), h / n, l * (0.62 + 0.38 * sin((t * PI) / 2)), i % 2 && lod ? C.brown : col, { bottom: true });
    }
    return S;
  }
  if (kind === 1) {
    S.box(-w * 0.38, y, 0, w * 0.22, h, l, col, { bottom: true });
    S.box(0, y, 0, w, h * 0.14, l, col, { bottom: true });
    if (lod)
      for (let i = 0, n = lod > 1 ? 9 : 5; i < n; i++) S.box(w * 0.02, y, -l / 2 + ((i + 0.5) * l) / n, w * 0.6, h * 0.92, 0.35, C.brown, { taper: 0.55 });
    return S;
  }
  if (kind === 3) {
    S.box(0, y, 0, w, h * 0.6, l, C.pale, { bottom: true });
    S.box(0, y + h * 0.6, -l * 0.1, w * 0.7, h * 0.4, l * 0.5, C.pale);
    if (lod) drum(S, 0, l * 0.3, w * 0.14, w * 0.14, y + h * 0.6, y + h, 8, C.grey);
    return S;
  }
  S.box(0, y, 0, w, h, l, col, { bottom: true });
  if (lod)
    for (const s of [-1, 1])
      for (let i = 0, n = lod > 1 ? 8 : 4; i < n; i++) {
        // Painted recesses suggest the lightening holes in the transverse frame.
        const x = -w / 2 + ((i + 0.5) * w) / n,
          a = (s * w * 0.3) / n,
          z = s * (l / 2 + 0.04),
          lo = y + h * 0.2,
          hi = y + h * 0.8;
        S.quad([x - a, lo, z], [x + a, lo, z], [x + a, hi, z], [x - a, hi, z], C.black);
        if (lod > 1) {
          const lip = z + s * 0.15;
          S.quad([x - a, hi, z], [x - a, hi, lip], [x + a, hi, lip], [x + a, hi, z], C.steel);
          S.quad([x - a, lo, z], [x - a, lo, lip], [x + a, lo, lip], [x + a, lo, z], C.rust);
        }
      }
  return S;
}
export function block(S, [kind, l, w, h], lod) {
  if (lod)
    for (const i of [-1, 1]) for (const j of lod > 1 ? [-1, 0, 1] : [-1, 1]) S.box(i * w * 0.36, -0.5, j * l * 0.36, 1, 2.1, 1, C.yellow, { taper: 0.6 });
  return piece(S, kind, l, w, h, 1.6, lod, kind === 0 ? C.rust : C.primer);
}
export function carrier(S, [w, l, h], lod) {
  S.move(1);
  S.box(0, 1.2, 0, w, 0.8, l, C.orange, { bottom: true });
  for (const s of [-1, 1]) S.box(s * w * 0.3, 1, s * (l / 2 + 0.8), 2, 1.5, 1.6, lod ? C.pale : C.orange, { bottom: true });
  if (lod)
    for (const s of [-1, 1])
      for (let i = 0, n = lod > 1 ? 9 : 5; i < n; i++) {
        const z = -l / 2 + ((i + 0.5) * l) / n;
        lod > 1
          ? S.bar([s * w * 0.34 - 0.7, 0.55, z], [s * w * 0.34 + 0.7, 0.55, z], 0.55, 0.55, 8, C.black, 2)
          : S.box(s * w * 0.34, 0, z, 1.4, 1.1, 1.1, C.black);
      }
  if (lod > 1)
    for (const s of [-1, 1]) {
      S.mark(0, 1);
      S.box(s * w * 0.45, 2, s * l * 0.48, 0.3, 0.3, 0.3, C.hot);
      S.mark();
    }
  piece(S, l > 18 ? 0 : 1, l * 1.05, w * 1.5, h, 2.1, lod);
  S.move(0);
  return S;
}
/** Racks of scaffold tubes and steel plates: [length, breadth] */
export function store(S, [l, w], lod) {
  const n = lod ? 6 : 2;
  for (let i = 0; i < n; i++)
    S.box(((i % 2) - 0.5) * w * 0.5, -0.3, -l / 2 + ((i + 0.5) * l) / n, w * 0.42, 1 + ((i * 7) % 5) * 0.45, (l / n) * 0.8, i % 3 ? C.rust : C.steel);
  if (lod > 1)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.2;
      beam(S, [cos(a) * w * 0.6, 0, sin(a) * l * 0.4], [cos(a) * w * 0.6, 3.4, sin(a) * l * 0.4], 0.12, C.yellow);
    }
  return S;
}
