// Door patterns that the other groups lack, as fillings for the bays of timberHall() (field draw) and of ../halls-yeongnam (functions).
import { LATTICE, disc, doors, plaster, strip } from '../halls-yeongnam/parts-doors.mjs';

const { max, round } = Math;
const asBay = make => o => ({ draw: (k, w, y0, y1) => make(o)(k, w, y0, y1) });
/** Lattice leaves and plastered fields of ../halls-yeongnam/parts-doors.mjs for a bay of timberHall(). */
export const fold = asBay(doors), field = asBay(plaster);

/** Octagons side by side with small diamonds at the crossings. */
export function octagon(f, [x0, x1, y0, y1], c, { gap = 0.23, r = 0.32 } = {}) {
  const n = max(2, round((x1 - x0) / gap)), m = max(2, round((y1 - y0) / gap)), a = (x1 - x0) / n, b = (y1 - y0) / m, w = 0.024, u = a * r, v = b * r;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const x = x0 + a * i, y = y0 + b * j;
    if (i < n && j && j < m) strip(f, [x + (i ? u : 0), y], [x + a - (i < n - 1 ? u : 0), y], w, 0.036, c);
    if (j < m && i && i < n) strip(f, [x, y + (j ? v : 0)], [x, y + b - (j < m - 1 ? v : 0)], w, 0.036, c);
    if (i && j && i < n && j < m) for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) strip(f, [x + p * u, y], [x, y + q * v], w, 0.04, c);
  }
}
/** Uprights crossed only near the top and the foot: broad bands of small squares, tall panes between them. */
export function banded(f, [x0, x1, y0, y1], c, { gap = 0.1, band = 0.3 } = {}) {
  const n = max(4, round((x1 - x0) / gap)), H = y1 - y0, rows = max(2, round(H * band / gap));
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; strip(f, [x, y0], [x, y1], 0.02, 0.036, c); }
  for (let j = 0; j <= rows; j++) { const d = H * band * j / rows; for (const y of [y0 + d * 0.75, y1 - d]) strip(f, [x0, y], [x1, y], 0.02, 0.042, c); }
}
/** Net of six pointed stars in close rows, each crossing covered by a small blossom. */
export const blossomNet = ({ gap = 0.15, petals, core }) => (f, r, c) => LATTICE.blossom(f, r, c, { gap, petals, core, size: gap * 0.29 });

/** Painted roundel on the solid foot of a leaf (field tile of doors()): ring, ground and a spray of petals in it. */
export const roundel = (ring, ground, bloom) => (f, x0, x1, y0, y1) => {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = Math.min(x1 - x0, y1 - y0) * 0.44;
  disc(f, x, y, r, 0.036, ring, 12); disc(f, x, y, r * 0.84, 0.042, ground, 12);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI + 0.3; disc(f, x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.24, 0.047, bloom, 5); }
};
/** Two scrolls that meet in a lotus, painted across the foot of a leaf. */
export const scrolls = (hue, heart) => (f, x0, x1, y0, y1) => {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = (x1 - x0) * 0.42, h = (y1 - y0) * 0.3;
  for (const s of [-1, 1]) for (const [u, v, r] of [[0.35, -0.2, 0.36], [0.65, 0.1, 0.3], [0.92, 0.5, 0.2]]) disc(f, x + s * u * w, y + v * h, r * w * 0.6, 0.038 + u * 0.004, hue, 6, r * h);
  disc(f, x, y + h * 0.2, w * 0.2, 0.05, heart, 6, h * 0.7);
};
