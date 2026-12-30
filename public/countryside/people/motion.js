// How the people move. The pose of a corner is worked out in the vertex shader by the text below, kept to plain floats and calls, so that the test can turn it
// into JavaScript. The numbers of the pose (body.js, CHANNELS) are blended from the four key poses of a task before.
//   Bones: a corner is turned about the joints from its own up to the hips, then the whole body is let down until the lower foot stands on the ground.
//   Walks: there and back along a straight line. The foot that carries stands still on the ground: it goes back under the body as fast as the body goes ahead.
//   Swings: a stride below 0 (radians to either side) turns person, seat and chains about the beam, whose height is in aSpeed, in time with the key poses.
//   Heads look about, and to a person who comes near.
//   Those who play, run laps and the balls: sport/play.js.
import { ANKLE, BACK, ELBOW, HAND, HIP, HIP_X, KNEE, NECK, SHOULDER, SHOULDER_X } from './body.js';
import { BEATS, PLAY_MOTION, PLAY_STATE } from './sport/play.js';

export const TURN = 2.6; // seconds to turn round at the end of a walk
export const NOTICE = 7; // metres

/** What is told of a person: texels of the table, see tasks.js */
export const GIVEN = ['aX', 'aY', 'aZ', 'aSeed', 'aSlopeX', 'aSlopeZ', 'aWay', 'aSpeed', 'aYaw', 'aSize', 'aShape', 'aDress', 'aTask', 'aCycle', 'aStride', 'aFrom'];
/** Texels of a person: these, then the places of one who plays */
export const COLUMNS = GIVEN.length / 4 + BEATS;

const f = v => (Number.isInteger(v) ? v + '.' : String(v));

export const MOTION = `
float pnPx; float pnPy; float pnPz; float pnNx; float pnNy; float pnNz; float pnX; float pnZ; float pnW; float pnS; float pnGo; float pnFoot; ${PLAY_STATE.map(n => `float ${n};`).join(' ')}
float pnSmooth(float v) { float t = clamp(v, 0., 1.); return t * t * (3. - 2. * t); }
float pnWrap(float v) { return mod(v + 3.14159265, 6.2831853) - 3.14159265; }
void pnNod(float jy, float a) {
  float c = cos(a); float s = sin(a); float y = pnPy - jy; float z = pnPz; float n = pnNy;
  pnPy = jy + y * c - z * s; pnPz = y * s + z * c; pnNy = n * c - pnNz * s; pnNz = n * s + pnNz * c;
}
void pnYaw(float jx, float a) {
  float c = cos(a); float s = sin(a); float x = pnPx - jx; float z = pnPz; float n = pnNx;
  pnPx = jx + x * c + z * s; pnPz = z * c - x * s; pnNx = n * c + pnNz * s; pnNz = pnNz * c - n * s;
}
void pnRoll(float jx, float jy, float a) {
  float c = cos(a); float s = sin(a); float x = pnPx - jx; float y = pnPy - jy; float n = pnNx;
  pnPx = jx + x * c - y * s; pnPy = jy + x * s + y * c; pnNx = n * c - pnNy * s; pnNy = n * s + pnNy * c;
}
void pnTrunk(float share, float upper) { pnNod(${f(BACK)}, pHunch * upper); pnNod(${f(HIP)}, pBend * share); pnYaw(0., pTwist * share); }
void pnArm(float side, float upper, float lower) {
  float raise = side > 0. ? pRaiseL : pRaiseR; float aside = side > 0. ? pOutL : pOutR; float elbow = side > 0. ? pElbowL : pElbowR;
  pnNod(${f(ELBOW)}, -elbow * lower); pnRoll(side * ${f(SHOULDER_X)}, ${f(SHOULDER)}, side * aside * upper); pnNod(${f(SHOULDER)}, -raise * upper);
  pnTrunk(1., 1.);
}
void pnLeg(float side, float upper, float lower) {
  float thigh = side > 0. ? pThighL : pThighR; float knee = side > 0. ? pKneeL : pKneeR;
  pnNod(${f(KNEE)}, knee * lower); pnRoll(side * ${f(HIP_X)}, ${f(KNEE)}, -side * pFold * lower);
  pnNod(${f(HIP)}, -thigh * upper); pnYaw(side * ${f(HIP_X)}, side * pSplay * upper);
}
float pnDeep(float thigh, float knee) {
  return ${f(+(HIP - KNEE).toFixed(3))} * cos(thigh) + ${f(+(KNEE - ANKLE).toFixed(3))} * (cos(knee) * cos(pFold) * cos(thigh) + sin(knee) * sin(thigh)) + ${f(ANKLE)};
}
void pnStep(float side) {
  float k = fract(pnS / pnLong + (side > 0. ? 0. : .5)); float air = clamp((k - pnDuty) / (1. - pnDuty), 0., 1.);
  float ahead = pnLong * pnAlong * (k < pnDuty ? .5 * pnDuty - k : pnDuty * (pnSmooth(air) - .5)); float up = sin(air * 3.14159265) * pnGo;
  float thigh = asin(clamp(ahead / ${f(+(HIP - ANKLE).toFixed(3))}, -.9, .9)) * pnGo + (.4 + .5 * pnRun) * up; float knee = (.85 + .75 * pnRun) * up;
  if (side > 0.) { pThighL += thigh; pKneeL += knee; } else { pThighR += thigh; pKneeR += knee; }
}
void pnWay(float now) {
  pnX = 0.; pnZ = 0.; pnW = aYaw; pnS = 0.; pnGo = 0.; pnLong = aStride; pnRun = pnSmooth((aStride - 1.1) / .8); pnDuty = .5 - .18 * pnRun; pnAlong = 1.;
  if (aWay > 0.) {
    float walk = 2. * aWay / aSpeed; float leg = walk + ${f(TURN * 2)}; float t = now + aSeed * 2. * leg;
    float n = floor(t / leg); float u = t - n * leg; float back = mod(n, 2.); float q = clamp((u - ${f(TURN)}) / walk, 0., 1.);
    pnS = 2. * aWay * q / aSize; pnGo = pnSmooth(q * aWay * 6.) * pnSmooth((1. - q) * aWay * 6.);
    float at = aWay * (2. * q - 1.) * (1. - 2. * back);
    pnX = sin(aYaw) * at; pnZ = cos(aYaw) * at; pnW = aYaw + 3.14159265 * (back - 1. + pnSmooth(u / ${f(TURN)}));
    pnStep(1.); pnStep(-1.);
  }
}
${PLAY_MOTION}
void pnPose(float code, float now, float manX, float manZ) {
  float part = floor(code + .001); float share = clamp((code - part) * 2., 0., 1.);
  if (aWay < 0.) { pnPlay(now); } else { pnWay(now); }
  float mx = manX - aX - pnX; float mz = manZ - aZ - pnZ; float far = sqrt(mx * mx + mz * mz) + .001;
  float bear = pnWrap(atan(mx, mz) - pnW - pTwist); float see = (1. - pnSmooth((far - 4.) / ${f(NOTICE - 4)})) * pnSmooth((2.4 - abs(bear)) / .6);
  float look = pLook + .3 * sin(now * .23 + aSeed * 40.) * pnSmooth(sin(now * .11 + aSeed * 70.) * 2.);
  look += (clamp(bear, -1.1, 1.1) - look) * see; float down = pNod + (-.7 * (pBend + pHunch) - pNod) * see;
  float root = pRoot > 0. ? pRoot : max(pnDeep(pThighL, pKneeL), pnDeep(pThighR, pKneeR)); if (pnRun > 0.) { root = max(root, pnFlight()); }
  pnFoot = 0.; float side = mod(part, 2.) > .5 ? 1. : -1.; float ox = pnPx; float oy = pnPy; float oz = pnPz; float nx = pnNx; float ny = pnNy; float nz = pnNz;
  if (part < 1.5) { pnTrunk(part < .5 ? 0. : share, part > .5 && pnPy > ${f(BACK)} ? 1. : 0.); }
  else if (part < 2.5) { pnYaw(0., look); pnNod(${f(NECK)}, down); pnTrunk(1., 1.); }
  else if (part < 4.5) { pnArm(side, share, 0.); }
  else if (part < 6.5) { pnArm(side, 1., share); }
  else if (part < 8.5) { pnLeg(side, share, 0.); }
  else if (part < 10.5) { pnLeg(side, 1., share); }
  else if (part < 12.5) {
    // feet stay level, whatever the shin does
    pnPx = side * ${f(HIP_X)}; pnPy = ${f(ANKLE)}; pnPz = 0.; pnLeg(side, 1., 1.); float a = side * (pSplay - pFold); float c = cos(a); float s = sin(a);
    pnPx += ox * c + oz * s - side * ${f(HIP_X)} * c; pnPy += oy - ${f(ANKLE)}; pnPz += oz * c - ox * s + side * ${f(HIP_X)} * s;
    pnNx = nx * c + nz * s; pnNy = ny; pnNz = nz * c - nx * s;
  } else if (part < 13.5) {
    // a tool keeps its own direction, only its grip follows the hand
    pnPx = -${f(SHOULDER_X)}; pnPy = ${f(HAND)}; pnPz = 0.; pnArm(-1., 1., 1.); float hx = pnPx; float hy = pnPy; float hz = pnPz;
    pnPx = ox; pnPy = oy; pnPz = oz; pnNx = nx; pnNy = ny; pnNz = nz; pnNod(0., -pTool); pnYaw(0., pSwing); pnPx += hx; pnPy += hy; pnPz += hz;
  }
  if (part < 13.5) { pnPy += root - ${f(HIP)}; }
  if (aStride < 0.) { pnNod(aSpeed, -aStride * sin(6.2831853 * (now / aCycle + aSeed))); }
  float c = cos(pnW); float s = sin(pnW); float x = pnPx * aSize; float z = pnPz * aSize; float n = pnNx;
  pnX += c * x + s * z; pnZ += c * z - s * x;
  pnPx = aX + pnX; pnPz = aZ + pnZ; pnPy = aY + pnPy * aSize + (aWay < 0. ? pnRise : aSlopeX * pnX + aSlopeZ * pnZ); pnNx = c * n + s * pnNz; pnNz = c * pnNz - s * n;
}
`;
