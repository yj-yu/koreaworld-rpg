// Solids that kit.js does not have, for the things of a farmyard: turned vessels, open trays, wheels, cloth, fruit.
const { cos, sin, PI, hypot } = Math;

/** A turned body round (x, z): line of [radius, height above y] from the foot up; going down again it shows the inside. col: one colour or one per band */
export function lathe(S, x, y, z, line, sides, col) {
  const cols = Array.isArray(col[0]) ? col : null;
  for (let k = 1; k < line.length; k++) {
    const [r0, y0] = line[k - 1];
    const [r1, y1] = line[k];
    const len = hypot(r1 - r0, y1 - y0) || 1;
    const out = (y1 - y0) / len;
    const up = (r0 - r1) / len;
    const c = cols ? cols[Math.min(k, cols.length) - 1] : col;
    for (let i = 0; i < sides; i++) {
      const a = i / sides * 2 * PI;
      const b = (i + 1) / sides * 2 * PI;
      const at = (t, r, h) => [x + cos(t) * r, y + h, z + sin(t) * r];
      const na = [cos(a) * out, up, sin(a) * out];
      const nb = [cos(b) * out, up, sin(b) * out];
      if (r0 > 0) S.tri(at(a, r0, y0), at(b, r1, y1), at(b, r0, y0), c, [na, nb, nb]);
      if (r1 > 0) S.tri(at(a, r0, y0), at(a, r1, y1), at(b, r1, y1), c, [na, na, nb]);
    }
  }
  return S;
}

const corners = (x, z, l, d) => [[x - l / 2, z - d / 2], [x + l / 2, z - d / 2], [x + l / 2, z + d / 2], [x - l / 2, z + d / 2]];

/** Open box: foot l by d at y, flare: how much wider the top is, t: thickness of the walls */
export function tray(S, x, y, z, l, h, d, { flare = 1, t = .03, col, inside = col }) {
  const ring = (k, inset, up) => corners(x, z, l * k - inset * 2, d * k - inset * 2).map(([a, b]) => [a, up, b]);
  const [oLo, oHi, iLo, iHi] = [ring(1, 0, y), ring(flare, 0, y + h), ring(1, t, y + t), ring(flare, t, y + h)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    S.quad(oLo[j], oLo[i], oHi[i], oHi[j], col);
    S.quad(iLo[i], iLo[j], iHi[j], iHi[i], inside);
    S.quad(oHi[j], oHi[i], iHi[i], iHi[j], col);
  }
  S.quad(iLo[3], iLo[2], iLo[1], iLo[0], inside);
  return S.quad(oLo[0], oLo[1], oLo[2], oLo[3], col);
}

/** Wheel standing on the ground line y, its axle along z */
export function wheel(S, x, y, z, r, w, col, sides = 9) {
  return S.bar([x, y + r, z - w / 2], [x, y + r, z + w / 2], r, r, sides, col, 2);
}

/** The disc of a rim on both faces of a wheel */
export function rim(S, x, y, z, r, w, share, col, sides = 7) {
  return S.bar([x, y + r, z - w / 2 - .012], [x, y + r, z + w / 2 + .012], r * share, r * share, sides, col, 2);
}

/** Thin sheet seen from both sides */
export function sheet(S, a, b, c, d, col) {
  S.quad(a, b, c, d, col);
  return S.quad(d, c, b, a, col);
}

/** Round end of a log or pipe looking along +z */
export function end(S, x, y, z, r, sides, col, turn = 0) {
  const at = i => [x + cos(turn + i / sides * 2 * PI) * r, y + sin(turn + i / sides * 2 * PI) * r, z];
  for (let i = 1; i < sides - 1; i++) S.tri(at(0), at(i), at(i + 1), col);
  return S;
}
