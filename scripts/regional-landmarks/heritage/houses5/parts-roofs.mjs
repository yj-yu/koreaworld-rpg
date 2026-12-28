// Gable roofs whose slope bends once or twice on the way to the ridge, as the western houses of the 1910s and 1920s have them.
import { slope } from '../churches-east/parts-roofs.mjs';

/**
 * Roof along z from z0 to z1 over the profile [[x, y], ...] from the left eave over the ridge to the right eave, heights at the upper face.
 * skin: options of slope (standing seams), board: colour of the verge boards, h their height, out: how far they stand before the roof edge.
 */
export function bentRoof(k, P, z0, z1, { skin, board = '#c9c6bc', h = .26, cap = null, ends = [1, 1] } = {}) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], up = b[1] >= a[1], lo = up ? a : b, hi = up ? b : a, [p, q] = up ? [z0, z1] : [z1, z0];
    slope(k, [[lo[0], lo[1], p], [lo[0], lo[1], q], [hi[0], hi[1], q], [hi[0], hi[1], p]], skin);
    for (const [z, s, on] of [[z1, 1, ends[1]], [z0, -1, ends[0]]]) if (on) k.beam([a[0], a[1] - h / 2 + .03, z + s * .03], [b[0], b[1] - h / 2 + .03, z + s * .03], .07, h, board, { ends: 'both' });
  }
  const top = P.reduce((m, p) => (p[1] > m[1] ? p : m)); if (cap) k.beam([top[0], top[1] + .03, z0], [top[0], top[1] + .03, z1], .3, .09, cap, { ends: 'both', under: false });
}

/** Height of the profile at x. */
export const heightAt = (P, x) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return Math.min(P[0][1], P.at(-1)[1]); };

/** Outline of the wall under the profile between x0 and x1 from y0 upwards, drop below the roof face. */
export const under = (P, x0, x1, y0, drop = .16) => [[x0, y0], [x1, y0], [x1, heightAt(P, x1) - drop], ...P.filter(p => p[0] > x0 && p[0] < x1).reverse().map(([x, y]) => [x, y - drop]), [x0, heightAt(P, x0) - drop]];
