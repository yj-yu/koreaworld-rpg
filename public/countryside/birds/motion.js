// How a flock moves, as numbers: the same formulas as the GLSL text below, which tests/countryside-birds.mjs compares with these line by line of results.
// A flight has a time of its own, s, seconds since it began. Before 0 the birds are at the first place, after `end` at the second.
//   Straight flights: gather speed for RAMP seconds, cruise, slow down. The way bends a little to one side.
//   Clouds: the flock first turns in uneven loops of radius `circle` for `hold` seconds, then goes on to the second place while the loops shrink over `calm` seconds.
const { sin, cos, min, max, PI } = Math;

export const RAMP = 12;
const WOBBLE = .18; // how uneven the loops are

const clamp = v => max(0, min(1, v));
export const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
/** Seconds of full speed that a start of `ramp` seconds is worth after t seconds: the integral of smooth(t / ramp) */
export function run(t, ramp) {
  if (t <= 0) return 0;
  const x = t / ramp;
  return x < 1 ? ramp * (x * x * x - x * x * x * x / 2) : t - ramp / 2;
}

/** The numbers of one flight between two places [x, y, z]. circle and hold are 0 for a straight one. hold may be set later, while the cloud is up */
export function flight(kind, from, to, { circle = 0, hold = 0, side = 1, turn = 0 } = {}) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dz);
  const f = {
    x: from[0], y: from[1], z: from[2], angle: length > 1 ? Math.atan2(dz, dx) : turn, length, rise: to[1] - from[1],
    v: kind.v, h: kind.h, circle, calm: circle ? 50 : RAMP, blend: circle ? 16 : 9, bend: side * .06 * length,
  };
  return holdUntil(f, hold);
}
export function holdUntil(f, hold) {
  f.hold = hold;
  f.end = hold + f.length / f.v + f.calm;
  f.climb = min(f.circle ? 35 : 30, f.end * .45);
  return f;
}

/** Share of the height of the flight that is reached, 0 to 1 */
export const climbed = (f, s) => smooth(s / f.climb) - smooth((s - f.end + f.climb) / f.climb);

/** Middle of the flock at s: [x, y, z] */
export function centre(f, s) {
  const q = s - f.hold;
  const d = f.v * (run(q, f.calm) - run(q - f.length / f.v, f.calm));
  const part = f.length > 1 ? clamp(d / f.length) : smooth(q / f.calm);
  let ahead = d;
  let aside = f.bend * sin(PI * part);
  if (f.circle > 0) {
    const a = f.v / f.circle * run(s, RAMP);
    const k = f.circle * (1 - smooth(q / f.calm));
    ahead += k * (sin(a) + WOBBLE / 2.3 * sin(2.3 * a));
    aside += k * (1 - cos(a) + WOBBLE / 1.7 * (cos(1.7 * a) - 1));
  }
  const c = cos(f.angle);
  const e = sin(f.angle);
  return [f.x + c * ahead - e * aside, f.y + f.rise * part + f.h * climbed(f, s), f.z + e * ahead + c * aside];
}

/** How far a bird is in the air formation: 0 on the ground, 1 in its place in the air */
export const airborne = (f, s) => smooth(s / f.blend) * (1 - smooth((s - f.end + f.blend) / f.blend));

/** One bird at s, without the small steps on the ground. air: [x, y, z, delay] in the formation, ground: [x, z, height at the first, at the second place] */
export function bird(f, air, ground, s) {
  s -= air[3];
  const [x, y, z] = centre(f, s);
  const [x1, , z1] = centre(f, s + .25);
  const a = airborne(f, s);
  let [ox, oy, oz] = air;
  if (f.circle > 0) { // the cloud swells, thins and rolls, and does not turn with its way
    ox *= 1 + .22 * sin(.21 * s);
    oy = oy * (1 + .3 * sin(.33 * s + 1)) + 3 * sin(.05 * ox + .03 * oz - .8 * s);
    oz *= 1 + .22 * sin(.17 * s + 2);
  } else { // a skein points where it goes
    const w = Math.atan2(x1 - x, z1 - z);
    [ox, oz] = [cos(w) * ox + sin(w) * oz, cos(w) * oz - sin(w) * ox];
  }
  // the height of a cloud unfolds as it climbs, or its lower half would dive into the lake
  const gy = s < f.end / 2 ? ground[2] : ground[3];
  return [x + ground[0] + (ox - ground[0]) * a, y + gy * (1 - a) + oy * climbed(f, s), z + ground[1] + (oz - ground[1]) * a];
}

/** The text of the same for the vertex shader. It leaves its result in moX, moY, moZ, moA (in the air) and moW (heading); the test turns it into JavaScript, so it keeps to plain floats */
export const MOTION_GLSL = `
float moX; float moY; float moZ; float moA; float moW; float moUp;
float moSmooth(float v) { float t = clamp(v, 0., 1.); return t * t * (3. - 2. * t); }
float moRun(float t, float ramp) { float x = max(t, 0.) / ramp; return x < 1. ? ramp * (x * x * x - x * x * x * x / 2.) : t - ramp / 2.; }
void moCentre(float s) {
  float q = s - fHold; float d = fV * (moRun(q, fCalm) - moRun(q - fLength / fV, fCalm));
  float part = fLength > 1. ? clamp(d / fLength, 0., 1.) : moSmooth(q / fCalm);
  float ahead = d; float aside = fBend * sin(3.14159265 * part);
  if (fCircle > 0.) {
    float a = fV / fCircle * moRun(s, ${RAMP}.); float k = fCircle * (1. - moSmooth(q / fCalm));
    ahead += k * (sin(a) + ${WOBBLE} / 2.3 * sin(2.3 * a)); aside += k * (1. - cos(a) + ${WOBBLE} / 1.7 * (cos(1.7 * a) - 1.));
  }
  moUp = moSmooth(s / fClimb) - moSmooth((s - fEnd + fClimb) / fClimb); float c = cos(fAngle); float e = sin(fAngle);
  moX = fX + c * ahead - e * aside; moY = fY + fRise * part + fH * moUp; moZ = fZ + e * ahead + c * aside;
}
void moBird(float ax, float ay, float az, float late, float gx, float gz, float g0, float g1, float t) {
  float s = t - late; moCentre(s + .25); float x1 = moX; float z1 = moZ; moCentre(s);
  moA = moSmooth(s / fBlend) * (1. - moSmooth((s - fEnd + fBlend) / fBlend));
  float ox = ax; float oy = ay; float oz = az; moW = moA > 0. ? atan(x1 - moX, z1 - moZ) : 0.;
  if (fCircle > 0.) {
    ox = ax * (1. + .22 * sin(.21 * s)); oy = ay * (1. + .3 * sin(.33 * s + 1.)) + 3. * sin(.05 * ox + .03 * az - .8 * s); oz = az * (1. + .22 * sin(.17 * s + 2.));
  } else {
    ox = cos(moW) * ax + sin(moW) * az; oz = cos(moW) * az - sin(moW) * ax;
  }
  float gy = s < fEnd / 2. ? g0 : g1;
  moX += gx + (ox - gx) * moA; moY += gy * (1. - moA) + oy * moUp; moZ += gz + (oz - gz) * moA;
}
`;
