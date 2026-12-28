// How those who play move, for the vertex shader. Beside the walks of ../motion.js there are three more ways, told by a number below 0 in aWay:
//   PLAY  a person with BEATS places in a loop, one for each beat of the game: { x, y, z from its middle, act and yaw }. The act (a task of poses.js) has its
//         third key pose, the hit or the kick, exactly on the beat; between two beats the person walks, runs or steps aside to the next place.
//   LAP   a person who goes round a running track against the clock: two straights and two half circles, LAP_HEIGHTS heights of the ground along it.
//   BALL  a ball with a place at every beat: { x, y, z of its middle, path to the next place }. Players and ball share the clock, so they meet at the beat.
// Nothing is done for it on the side of the script while they play. Plain floats and calls, as in ../motion.js.
export const BEATS = 12;
export const LAP_HEIGHTS = BEATS * 4;
export const PLAY = -1;
export const LAP = -2;
export const BALL = -3;

/** Paths of a ball from beat to beat. The number of the path and its height in metres (below 64) are kept in one number */
export const PATH = {
  fly: 0,     // a parabola so high above the straight line; 0 is a ball that rolls or is held
  bounce: 1,  // the same, but it touches the ground once
  dribble: 2, // three times to the ground and back into the hand
  carry: 3,   // goes along with a person who walks from place to place
  quick: 4,   // is there after three tenths of the beat and stays: a pitch in baseball
  swift: 5,   // is there after six tenths
  late: 6,    // rests for six tenths, then is there on the beat
  flash: 7,   // as quick, but is out of sight once it is there: another ball takes over
  gone: 8,    // out of sight
};
export const pathOf = (name, high = 0) => PATH[name] * 64 + high;
/** Act and yaw of a person at a beat in one number */
export const actOf = (task, yaw) => task * 8 + ((yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

export const BOUNCE = .72; // share of the way at which a ball touches the ground
export const QUICK = .3;
const SIDEWAYS = 2; // metres: a shorter way is stepped without turning round

export const PLAY_STATE = ['pnU', 'pnKey', 'pnA0', 'pnA1', 'pnA2', 'pnA3', 'pnB0', 'pnB1', 'pnB2', 'pnB3', 'pnTaskA', 'pnKeyA', 'pnTaskB', 'pnKeyB', 'pnMix', 'pnRise', 'pnLong', 'pnRun', 'pnDuty', 'pnAlong'];

export const PLAY_MOTION = `
void pnBeat(float now) {
  if (aWay > -2.5 && aWay < -1.5) { float lap = 2. * aSlopeX + 6.2831853 * aSlopeZ; pnU = fract(now * aSpeed / lap + aSeed) * ${LAP_HEIGHTS}.; pnKey = min(floor(pnU), ${LAP_HEIGHTS - 1}.); }
  else { pnU = fract((now - aStride) / (aSpeed * ${BEATS}.)) * ${BEATS}.; pnKey = min(floor(pnU), ${BEATS - 1}.); }
}
void pnActs() {
  float q = pnU - pnKey; float part = .5 * aCycle / aSpeed; float a = floor(pnA3 / 8.); float b = floor(pnB3 / 8.);
  pnTaskA = q > 1. - part ? b : a; pnTaskB = q < part ? a : b; pnKeyA = 0.; pnKeyB = 0.; pnMix = pnSmooth((q - part) / max(1. - 2. * part, .001));
  float at = -1.; if (q < part) { at = 2. + 2. * q / part; } if (q > 1. - part) { at = 2. * (q - 1. + part) / part; }
  if (at >= 0.) { pnKeyA = min(floor(at), 3.); pnKeyB = mod(pnKeyA + 1., 4.); pnMix = pnSmooth(at - pnKeyA); }
}
void pnGait(float stride) {
  pnLong = stride; pnRun = pnSmooth((stride - 1.1) / .8); pnDuty = .5 - .18 * pnRun;
  float keep = 1. - pnGo; pThighL *= keep; pThighR *= keep; pKneeL *= keep; pKneeR *= keep; pBend += .1 * pnRun * pnGo;
  float swing = cos(6.2831853 * pnS / stride) * (.22 + .45 * pnRun) * pnGo * pnAlong; pRaiseL -= swing; pRaiseR += swing;
  pnStep(1.); pnStep(-1.);
}
float pnFlight() {
  float turned = asin(clamp(pnLong * pnDuty * pnAlong * .5 / .74, -.9, .9)); float air = clamp((fract(2. * pnS / pnLong) - 2. * pnDuty) / (1.0001 - 2. * pnDuty), 0., 1.);
  return .08 + .74 * cos(turned) + .04 * pnRun * sin(air * 3.14159265) - (1. - pnGo) * 2.;
}
void pnPlay(float now) {
  pnX = 0.; pnZ = 0.; pnW = aYaw; pnS = 0.; pnGo = 0.; pnAlong = 1.; pnRun = 0.; float q = pnU - pnKey;
  if (aWay > -1.5) {
    float dx = pnB0 - pnA0; float dz = pnB2 - pnA2; float d = sqrt(dx * dx + dz * dz); float e = q < .2 ? 3.125 * q * q : (q > .8 ? 1. - 3.125 * (1. - q) * (1. - q) : 1.25 * q - .125);
    pnX = pnA0 + dx * e; pnZ = pnA2 + dz * e; pnRise = pnA1 + (pnB1 - pnA1) * e;
    float yawA = pnA3 - 8. * floor(pnA3 / 8.); float yawB = pnB3 - 8. * floor(pnB3 / 8.);
    if (d > .02) {
      float way = atan(dx, dz);
      if (d > ${SIDEWAYS}. && aSlopeZ < .5) { pnW = way + pnWrap(yawA - way) * (1. - pnSmooth(q * 4.)) + pnWrap(yawB - way) * pnSmooth((q - .75) * 4.); }
      else { pnW = yawA + pnWrap(yawB - yawA) * pnSmooth(q); }
      pnAlong = cos(way - pnW);
      if (aSlopeZ < .5) { pnS = d * e / aSize; pnGo = pnSmooth(d * e * 6.) * pnSmooth(d * (1. - e) * 6.); pnGait(clamp(.5 + .55 * d / aSpeed, .6, 2.1)); }
    } else { pnW = yawA + pnWrap(yawB - yawA) * pnSmooth(q); }
  } else if (aWay > -2.5) {
    float bend = 3.14159265 * aSlopeZ; float s = pnU / ${LAP_HEIGHTS}. * 2. * (aSlopeX + bend); float u = s - .5 * aSlopeX; float v = aSlopeZ; float w = 1.57079633;
    if (s > 2. * aSlopeX + bend) { w = (s - 2. * aSlopeX - bend) / aSlopeZ; u = -.5 * aSlopeX - sin(w) * aSlopeZ; v = -cos(w) * aSlopeZ; w += 4.71238898; }
    else if (s > aSlopeX + bend) { u = 1.5 * aSlopeX + bend - s; v = -aSlopeZ; w = 4.71238898; }
    else if (s > aSlopeX) { w = (s - aSlopeX) / aSlopeZ; u = .5 * aSlopeX + sin(w) * aSlopeZ; v = cos(w) * aSlopeZ; w += 1.57079633; }
    pnX = cos(aYaw) * u + sin(aYaw) * v; pnZ = cos(aYaw) * v - sin(aYaw) * u; pnW = aYaw + w; pnRise = pnA1 + (pnB1 - pnA1) * q;
    pnS = now * aSpeed / aSize; pnGo = 1.; pnGait(aStride);
  } else {
    float path = floor(pnA3 / 64.); float high = pnA3 - 64. * path; float e = q;
    if (path > 2.5 && path < 3.5) { e = q < .2 ? 3.125 * q * q : (q > .8 ? 1. - 3.125 * (1. - q) * (1. - q) : 1.25 * q - .125); }
    if (path > 3.5) { e = min(1., q / ${QUICK}); } if (path > 4.5) { e = min(1., q / ${2 * QUICK}); }
    if (path > 5.5) { e = max(0., (q - ${2 * QUICK}) / ${1 - 2 * QUICK}); } if (path > 6.5) { e = min(1., q / ${QUICK}); }
    pnX = pnA0 + (pnB0 - pnA0) * e; pnZ = pnA2 + (pnB2 - pnA2) * e; pnRise = pnA1 + (pnB1 - pnA1) * e + 4. * high * e * (1. - e);
    float floor0 = aSlopeX * pnX + aSlopeZ * pnZ + aSize;
    if (path > .5 && path < 1.5) {
      float t = e < ${BOUNCE} ? e / ${BOUNCE} : (e - ${BOUNCE}) / ${+(1 - BOUNCE).toFixed(2)};
      pnRise = e < ${BOUNCE} ? pnA1 + (floor0 - pnA1) * t + 4. * high * t * (1. - t) : floor0 + (pnB1 - floor0) * t + 1.6 * high * t * (1. - t);
    }
    if (path > 1.5 && path < 2.5) { float t = 1. - 2. * fract(3. * e); pnRise = floor0 + (pnRise - floor0) * t * t; }
    if (path > 7.5 || (path > 6.5 && q > ${QUICK})) { pnRise = -9.; }
    pnW = now * 4. + aSeed * 6.;
  }
}
`;

const { PI, cos, min, sin } = Math;
/** Where a runner on a lap is after so many seconds, on the side of the script: [x, z]. a: a person of cast.js */
export function lapAt(a, now) {
  const [straight, r] = [a.sx, a.sz];
  const lap = 2 * straight + 2 * PI * r;
  const t = now * a.speed / lap + a.seed;
  let s = min((t - Math.floor(t)) * lap, lap);
  let side = 1;
  if (s > lap / 2) [s, side] = [s - lap / 2, -1];
  const w = s > straight ? (s - straight) / r : 0;
  const u = side * (min(s, straight) - straight / 2 + r * sin(w));
  const v = side * r * cos(w);
  return [a.x + cos(a.yaw) * u + sin(a.yaw) * v, a.z + cos(a.yaw) * v - sin(a.yaw) * u];
}
