// A bird of 12 triangles, and one of 6 for those far away. One instance of the mesh is either one near bird or two far ones, so both kinds share a single draw.
// A corner is [part, a, b, c]; shader.js turns it into metres with the measures of the kind:
//   BODY  a, b, c in lengths of the trunk, +z ahead, +y up
//   NECK  a, b across and up in lengths of the trunk, c from the breast (0) to the head (1)
//   ARM   a side (-1 or 1), b share of the span, c share of the chord; folded over the back on the ground
//   HAND  the same for the outer wing; on the ground these two triangles are the legs, b then tells the foot (1) from the two corners at the hip
//   HEAD  a, b, c in lengths of the trunk from the end of the neck, always looking ahead. b above .06: the crown, c above .2: the tip of the bill
export const BODY = 0;
export const NECK = 1;
export const ARM = 2;
export const HAND = 3;
export const HEAD = 4;

const WRIST = .52;

const top = [BODY, 0, .15, .08];
const left = [BODY, .15, -.05, .1];
const right = [BODY, -.15, -.05, .1];
const tail = [BODY, 0, .03, -.62];
const breast = [BODY, 0, .03, .5];

const neck = () => [
  [[NECK, 0, .08, 0], [NECK, 0, -.08, 0], [NECK, 0, 0, 1]],
  [[NECK, .065, 0, 0], [NECK, -.065, 0, 0], [NECK, 0, 0, 1]],
];
const head = () => [
  [[HEAD, 0, .07, -.05], [HEAD, 0, -.05, -.02], [HEAD, 0, -.02, .28]],
  [[HEAD, .055, .02, -.03], [HEAD, -.055, .02, -.03], [HEAD, 0, -.02, .28]],
];
/** Corners of a wing in the order that looks up, for the bird's left (+x) or right */
const wing = (side, corners) => (side > 0 ? corners : [corners[0], corners[2], corners[1]]);

/** 12 triangles: body 4 (open below, where only its own inner side shows), neck 2, head 2, wings 4 */
export function nearBird() {
  const out = [
    [breast, top, right], [breast, left, top], [tail, right, top], [tail, top, left],
    ...neck(), ...head(),
  ];
  for (const s of [1, -1]) {
    const front = [ARM, s, 0, .5];
    const wrist = [ARM, s, WRIST, .38];
    out.push(wing(s, [front, wrist, [ARM, s, 0, -.5]]));
    out.push(wing(s, [[HAND, s, 0, -.5], [HAND, s, WRIST, .38], [HAND, s, 1, -.42]]));
  }
  return out;
}

/** 6 triangles: an upright and a flat one for the body, neck 2, wings 2 */
export function farBird() {
  const out = [[tail, [BODY, 0, .15, .3], [BODY, 0, -.08, .3]], [tail, left, right], ...neck()];
  for (const s of [1, -1]) out.push(wing(s, [[ARM, s, 0, .5], [ARM, s, 1, -.3], [ARM, s, 0, -.5]]));
  return out;
}

/** Corner streams of the shared geometry: near bird, and two far birds in the same 36 corners */
export function corners() {
  const near = nearBird().flat();
  const one = farBird().flat();
  const far = [...one, ...one];
  return {
    count: near.length,
    position: new Float32Array(near.flatMap(c => c.slice(1))),
    aFar: new Float32Array(far.flatMap(c => c.slice(1))),
    aPart: new Float32Array(near.flatMap((c, i) => [c[0], far[i][0], i < one.length ? 0 : 1])),
  };
}
