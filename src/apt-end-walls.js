// The walls of an apartment block that carry its number: at most one at each end of the long axis. No three, no DOM.
// The game (src/apt-numbers.js) and the bake (scripts/bake-regional-names.mjs) ask the same question, so a number that is baked can be drawn.
// Numbers are painted on real edges of the outline. A tower with a stepped or slanted plan has none that fits, and stays blank.
export const MIN_H = 12;                  // lower blocks carry no number: the regional rule of apt-numbers.js
export const GLYPH = 1.7, GLYPH_H = 2.6;  // metres of one character at full size
/** Size of the characters on a block bh metres tall: 1 from 30 m up, smaller on the low slabs of the 1990s. */
export const glyphScale = bh => bh < 30 ? Math.max(1.1, Math.min(GLYPH_H, bh * .085)) / GLYPH_H : 1;
/** Width a wall needs for "<digits>동" and a small margin on both sides. */
export const needWidth = (digits, bh) => (digits + 1) * GLYPH * glyphScale(bh) + .6;

/** P: flat outline [x, z, ...]. Returns [{ x, z, nx, nz, l }]: the middle, the outward normal and the length of each end wall. */
export function endWalls(P, need) {
  const n = P.length >> 1;
  let area = 0, L = 0, ux = 1, uz = 0;
  const E = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, l = Math.hypot(dx, dz);
    area += x * P[j * 2 + 1] - P[j * 2] * z;
    if (l < .01) continue;
    E.push({ x: x + dx / 2, z: z + dz / 2, tx: dx / l, tz: dz / l, l });
    if (l > L) { L = l; ux = dx / l; uz = dz / l; }
  }
  if (!area) return [];
  const span = (a, b) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const v = P[i * 2] * a + P[i * 2 + 1] * b; lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
  let along = span(ux, uz);
  const across = span(-uz, ux);
  // the longest edge of an almost square plan can lie across the block
  if (across[1] - across[0] > along[1] - along[0]) { [ux, uz] = [-uz, ux]; along = across; }
  const sg = area > 0 ? 1 : -1, out = [];
  for (const end of [1, -1]) {
    let best = null, reach = -Infinity;
    for (const e of E) {
      const nx = e.tz * sg, nz = -e.tx * sg;
      if (e.l < need || (nx * ux + nz * uz) * end < .94) continue; // within 20 degrees of square to the axis
      const at = (e.x * ux + e.z * uz) * end;
      if (at > reach + .5 || (at > reach - .5 && e.l > best.l)) { best = { x: e.x, z: e.z, nx, nz, l: e.l }; reach = at; }
    }
    // a wall far behind the end of the block is a step in its side, not its end
    if (best && (end > 0 ? along[1] : -along[0]) - reach < 6) out.push(best);
  }
  return out;
}
