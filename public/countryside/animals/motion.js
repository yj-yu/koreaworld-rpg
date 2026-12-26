// How the animals move. The whole pose of a corner is worked out in the vertex shader by the text below; it is kept to plain floats and calls, so that the test
// can turn it into JavaScript and measure speeds, hoofs and heads with the very same formulas.
//   Walks: an animal goes round its place in short straight pieces, one in every `cycle` seconds, and grazes in between. The hoofs stand still on the ground while
//     they carry it: the way of a hoof under the body is as long as the way of the body over it.
//   Down: neck and head turn until the mouth is at the ground. Up again when it walks, now and then to look round, and when a person comes near.
//   Lying: the body sinks and the legs fold under it.
//   A person who comes very near makes it step aside.

/** Share of a cycle that the turn before a walk takes; the walk starts when half of it is done */
export const TURN = .09;
/** From this share of a cycle on every walk is over (tested), so an animal can lie down without stopping in the middle of a step */
export const STANDS = .5;
export const CHANGE = 2.5; // seconds to lie down or get up

/** What is told of an animal: texels of the table, see herd.js */
export const GIVEN = ['aX', 'aY', 'aZ', 'aSeed', 'aSlopeX', 'aSlopeZ', 'aRoam', 'aFree', 'aTau', 'aSince', 'aRun', 'aSize', 'aLie0', 'aLie1', 'aDown0', 'aDown1', 'aYaw'];
/** And of its kind, in the order of kindNumbers() */
export const KNOWN = [
  'kNeckY', 'kNeckZ', 'kHeadY', 'kHeadZ', 'kTailY', 'kTailZ', 'kHip', 'kDrop', 'kDownN', 'kDownH', 'kStride', 'kSpeed',
  'kCycle', 'kNotice', 'kFlee', 'kAside', 'kWag', 'kRise', 'kPeck', 'kPitch',
];

export const MOTION = `
float anX; float anZ; float anW; float anS; float anGo; float anPx; float anPy; float anPz; float anNx; float anNy; float anNz; float anMx; float anMz; float anMd;
float anSmooth(float v) { float t = clamp(v, 0., 1.); return t * t * (3. - 2. * t); }
float anPast(float a, float b) { return b < a ? 0. : 1.; }
float anWrap(float v) { return mod(v + 3.14159265, 6.2831853) - 3.14159265; }
void anWay(float k) {
  float side = aSeed < .5 ? 1. : -1.;
  float a = aSeed * 6.2831853 + k * side * (.75 + .4 * fract(aSeed * 7.3));
  float r = aRoam * (.78 + .22 * sin(k * 2.3 + aSeed * 30.));
  anX = r * sin(a); anZ = r * cos(a);
}
void anPath(float tau) {
  float n = floor(tau / kCycle); float u = tau - n * kCycle;
  anWay(n - 1.); float x0 = anX; float z0 = anZ;
  anWay(n); float x1 = anX; float z1 = anZ;
  anWay(n + 1.); float x2 = anX; float z2 = anZ;
  float w0 = atan(x1 - x0, z1 - z0); float w1 = atan(x2 - x1, z2 - z1);
  float len = sqrt((x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1));
  float q = clamp((u - ${TURN} * .5 * kCycle) / (1.5 * len / kSpeed), 0., 1.); float p = anSmooth(q);
  anS = len * p; anGo = anSmooth(q / .12) * anSmooth((1. - q) / .12);
  anX = x1 + (x2 - x1) * p; anZ = z1 + (z2 - z1) * p;
  anW = w0 + anWrap(w1 - w0) * anSmooth(u / (${TURN} * kCycle));
}
void anNod(float jy, float jz, float a) {
  float c = cos(a); float s = sin(a); float y = anPy - jy; float z = anPz - jz; float ny = anNy;
  anPy = jy + y * c - z * s; anPz = jz + y * s + z * c; anNy = ny * c - anNz * s; anNz = ny * s + anNz * c;
}
void anTurn(float jz, float a) {
  float c = cos(a); float s = sin(a); float x = anPx; float z = anPz - jz; float nx = anNx;
  anPx = x * c + z * s; anPz = jz + z * c - x * s; anNx = nx * c + anNz * s; anNz = anNz * c - nx * s;
}
void anPose(float part, float now, float manX, float manZ) {
  float past = now - aSince; float turned = anSmooth(past / ${CHANGE});
  float tau = aTau + aRun * past;
  float lie = aLie0 + (aLie1 - aLie0) * turned; float down = aDown0 + (aDown1 - aDown0) * turned;
  anX = 0.; anZ = 0.; anW = aYaw; anS = 0.; anGo = 0.;
  if (aRoam > 0.) { anPath(tau); }
  // the person
  anMx = manX - aX - anX; anMz = manZ - aZ - anZ; anMd = sqrt(anMx * anMx + anMz * anMz) + .001;
  float see = kNotice > 0. ? 1. - anSmooth((anMd / kNotice - .6) / .4) : 0.;
  lie = lie * (1. - kRise * see);
  float aside = kFlee > 0. ? kAside * aFree * (1. - lie) * anSmooth((kFlee - anMd) / (kFlee * .85)) : 0.;
  if (aside > 0.) {
    anX -= anMx / anMd * aside; anZ -= anMz / anMd * aside;
    anW += anWrap(atan(-anMx, -anMz) - anW) * anSmooth(aside / (kAside * .4));
    anS += aside; anGo = max(anGo, .7 * anSmooth(aside * 4.));
  }
  float bear = anWrap(atan(anMx, anMz) - anW); float look = clamp(bear, -1.2, 1.2) * see * anSmooth((3.14 - abs(bear)) / .7);
  // the head
  float about = anSmooth((sin(tau * .23 + aSeed * 40.) - .75) / .2);
  float peck = anSmooth((sin(now * 3.1 + aSeed * 50.) + .35) / .5) * anSmooth((sin(now * .7 + aSeed * 90.) + .5) / .4);
  down = down * (1. - see) * (1. - .8 * anGo) * (1. - about * (1. - kPeck)) * (1. - kPeck + kPeck * peck);
  float chew = .03 * sin(now * 5.2 + aSeed * 50.) * (1. - down) * (1. - anGo) * (1. - kPeck);
  float pace = anS / (kStride * aSize); float bark = kWag * see * anPast(aSeed, .5) * anPast(.7, fract(now * .31 + aSeed)) * abs(sin(now * 9.));
  float bow = down * kDownN * (1. - .72 * lie) + chew + .05 * anGo * sin(pace * 12.5663706) - .16 * bark;
  if (part > 2.5 && part < 6.5) {
    float w = clamp(1. - anPy / kHip, 0., 1.);
    float f = fract(pace + (part < 3.5 ? .25 : part < 4.5 ? .75 : part < 5.5 ? 0. : .5));
    float carry = kStride * .62; float air = clamp((f - .62) / .38, 0., 1.);
    float way = f < .62 ? carry * (.5 - f / .62) : carry * (anSmooth(air) - .5);
    float up = sin(air * 3.14159265); float knee = sin(w * 3.14159265);
    anPz += anGo * (way * w + up * knee * kHip * .16) + lie * knee * kHip * .3;
    anPy = (anPy + anGo * up * kHip * .13 * w) * (1. - lie * kDrop / kHip);
  } else if (part < 7.5) {
    if (part > 1.5 && part < 2.5) { anNod(kHeadY, kHeadZ, bow * kDownH / max(kDownN, .001)); anTurn(kHeadZ, look * .5); }
    if (part > .5 && part < 2.5) { anNod(kNeckY, kNeckZ, bow); anTurn(kNeckZ, look * .5); }
    if (part > 6.5) {
      float beat = kWag > .5 ? (.15 + .85 * see) * sin(now * 13. + aSeed * 9.) * .5 : .22 * sin(now * 1.7 + aSeed * 60.) * anSmooth(sin(now * .37 + aSeed * 20.) * 2.);
      anPx += (abs(anPy - kTailY) + .4 * abs(anPz - kTailZ)) * beat;
    }
    anNod(kHip, 0., kPitch * down * (1. - lie));
    anPy = max(anPy - lie * kDrop, min(anPy, .015)); // the tail and the udder lie on the ground too
  }
  // its size, its heading, its place; the whole animal leans with the slope, so every hoof is on the ground
  float c = cos(anW); float s = sin(anW); float x = anPx * aSize; float z = anPz * aSize; float nx = anNx;
  anX += c * x + s * z; anZ += c * z - s * x;
  anPx = aX + anX; anPz = aZ + anZ; anPy = aY + anPy * aSize + aSlopeX * anX + aSlopeZ * anZ;
  anNx = c * nx + s * anNz; anNz = c * anNz - s * nx;
}
`;
