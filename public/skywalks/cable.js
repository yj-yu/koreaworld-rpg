// A cable hung between two points: the catenary y = c + a cosh((x - x0) / a). Its slackness is given as the sag, the height of the chord over the cable in
// the middle, because that is what one chooses for a bridge.
const { asinh, cosh, sinh, sqrt } = Math;

/** Heights of a cable from (x0, y0) to (x1, y1) with `sag` metres in the middle: x -> y */
export function catenary(x0, y0, x1, y1, sag) {
  const L = x1 - x0, rise = y1 - y0, chord = x => y0 + rise * (x - x0) / L;
  if (sag < 1e-3) return chord;
  const curve = a => {
    const low = L / 2 - a * asinh(rise / (2 * a * sinh(L / (2 * a)))), c = y0 - a * cosh(low / a);
    return x => c + a * cosh((x - x0 - low) / a);
  };
  // the stiffer the curve (large a), the smaller the sag. L² / 8 sag is the answer for a parabola
  let lo = L / 60, hi = L * L / (8 * sag) * 4 + L;
  for (let i = 0; i < 60; i++) {
    const a = sqrt(lo * hi), d = chord(x0 + L / 2) - curve(a)(x0 + L / 2);
    if (d > sag) lo = a; else hi = a;
  }
  return curve(sqrt(lo * hi));
}

/** Points [x, y] along f from x0 to x1 */
export function along(f, x0, x1, step) {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)]; });
}
