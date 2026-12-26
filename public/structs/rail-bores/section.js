// Cross section of a tube: upright walls and a round vault. Points run from the foot of the right wall over the crown to
// the foot of the left one, as [metres to the right, metres over the track bed].
const { PI, cos, max, min, sin } = Math;
export const FOOT = -.6, SHELL = .55;

export function vault(half, crown, parts = 10, grow = 0) {
  const h = half + grow, top = crown + grow, rise = min(h, top - 3), spring = top - rise, out = [[h, FOOT]];
  for (let i = 0; i <= parts; i++) { const a = PI * i / parts; out.push([h * cos(a), spring + rise * sin(a)]); }
  out.push([-h, FOOT]);
  return out;
}

// Where the ray from the middle of the opening through a point of the vault meets the edge of a rectangular face.
export function onFace([o, y], wide, high, middle = 3) {
  if (y <= FOOT) return [o < 0 ? -wide : wide, FOOT];
  const dy = y - middle, k = min(o ? wide / Math.abs(o) : Infinity, dy > 0 ? (high - middle) / dy : Infinity);
  return dy <= 0 ? [o < 0 ? -wide : wide, y] : [o * k, middle + dy * k];
}

// Daylight on a wall s metres behind the mouth. Deep inside only the lamps are left.
export const daylight = s => max(.075, Math.exp(-max(0, s) / 16));
