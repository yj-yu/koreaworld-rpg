// The people of the southern and eastern sights as stiff parts of one mesh (rig.js): visitors in winter or light clothes, two bones each,
// and players on a stage, six bones each. Nobody in particular: sizes and colours are drawn by eye.
const { sin, cos, PI, abs, max, min } = Math;
export const SKIN = 0xc99474, HAIR = 0x17130f;
const COATS = [0x23262d, 0x1d2b45, 0x5b5f63, 0x7a1f24, 0xc8bda6, 0x3d4a35, 0x8c6b4a, 0xd9d5cc, 0x31475f, 0x6d4a63, 0xb5622a, 0x2f3a3a];
const LIGHT = [0xe8e4da, 0x5f86ad, 0xc9544c, 0x2d3036, 0x88a07a, 0xe0b85c, 0x9a7fb0, 0xf0d9d0, 0x3f6d6a, 0xb8b9b6];
const LEGS = [0x20222a, 0x2b3a52, 0x4b4a48, 0x15161a, 0x5a4f43];
const HATS = [0, 0, 0, 0x9c2a2a, 0x24324a, 0xd8d2c4, 0, 0x2b2b2b];
const HAIRS = [HAIR, 0x241a14, HAIR, 0x3b2a1f, HAIR, 0x8b8782, 0x1d1712];
// below the ears: cropped, to the chin, over the shoulders, pinned up at the back of the head. Rings: height, back, half width, half depth
const CUTS = [[[1.615, -.032, .078, .074]], [[1.53, -.036, .083, .066], [1.6, -.03, .09, .08]], [[1.37, -.098, .066, .026], [1.52, -.07, .08, .045]], [[1.6, -.03, .076, .072]], [[1.6, -.09, .02, .02], [1.635, -.055, .07, .085]]];

export const VISITOR = 2;          // bones: body, arms
export const SHOULDER = 1.36;
// Keep the same clothes and body scale when a visitor needs a different pose.
export function outfit(i, winter = true) {
  const pick = (a, k) => a[(i * k + (i >> 2)) % a.length];
  const hat = winter ? pick(HATS, 5) : 0, child = i % 9 === 4 ? .72 : 1;
  return { hat, child, coat: pick(winter ? COATS : LIGHT, 7), legs: pick(LEGS, 3),
    collar: winter && i % 2 ? pick(COATS, 5) : SKIN,
    hue: hat || (child < 1 ? HAIR : pick(HAIRS, 11)), cut: hat ? CUTS[0] : pick(CUTS, 5) };
}

/** One visitor. i picks the clothes. winter: padded coat, scarf and cap, else a shirt. sit: on the ground with knees up, or on a bench this high above the floor */
export function visitor(T, b, i, { winter = true, sit = false, bench = 0 } = {}) {
  const { coat, legs, child, collar, hue, cut } = outfit(i, winter), w = winter ? 1.13 : 1, drop = sit ? .74 : 0;
  const y = h => (h - drop) * child, ring = (h, z, rx, rz, c) => [0, y(h), z, rx * child, rz * child, c], hem = winter && i % 3 ? .62 : .84;
  T.skin(b, [ring(hem, 0, .19 * w, .135 * w, coat), ring(1.08, 0, .185 * w, .13 * w, coat), ring(1.34, -.01, .2 * w, .125 * w, coat), ring(1.46, -.01, .08, .075, coat)], 7);
  T.skin(b, [ring(1.42, .0, .055, .055, collar), ring(1.53, .015, .066, .08, SKIN), ring(1.63, .01, .08, .095, SKIN), ring(1.73, 0, .06, .075, HAIR)], 6);
  // hair or a knitted cap: the crown is a hand above the brow, what falls behind differs from one to the next
  T.skin(b, [...cut.map(([h, z, rx, rz]) => ring(h, z, rx, rz, hue)), ring(1.67, -.014, .09, .1, hue), ring(1.72, -.014, .077, .086, hue), ring(1.752, -.014, .04, .046, hue), ring(1.758, -.014, .004, .004, hue)], 6);
  for (const s of [-1, 1]) {
    const x = s * .085 * child, toe = bench ? .022 * child - bench : .04;
    if (sit) T.skin(b, [[x, .1 * child, .02, .075, .075, legs], [x * 1.5, .42 * child - min(.29 * child, bench), .36 * child, .06, .06, legs], [x * 1.5, toe, .56 * child, .05, .05, 0x1a1a1c]], 4, false);
    else T.skin(b, [[x, y(.86), 0, .08, .085, legs], [x, y(.42), .01, .058, .062, legs], [x, .06, 0, .05, .055, legs]], 4).box(b, 0x1c1b1b, x, .045, .045, .085, .09, .24);
    // the arms hang on the second bone, which turns at the shoulders: down 0, straight up -PI
    T.skin(b + 1, [[s * .215 * w * child, .02, 0, .055 * w, .055 * w, coat], [s * .245 * w * child, -.27 * child, .02, .05 * w, .05 * w, coat], [s * .22 * child, -.5 * child, .06, .038, .038, coat], [s * .215 * child, -.56 * child, .075, .036, .036, winter && i % 2 ? 0x26262a : SKIN]], 4, false);
  }
  return { child, shoulder: y(SHOULDER) };
}

/** The same visitor as a few plain forms that only throw the shadow. shoulder: as visitor() returned it */
export function shadeVisitor(T, b, { sit, shoulder }) {
  const drop = sit ? .74 : 0, child = shoulder / (SHOULDER - drop), ring = (h, rx, rz) => [0, (h - drop) * child, -.01, rx * child, rz * child, 0];
  T.skin(b, [ring(.8, .2, .14), ring(1.36, .21, .13), ring(1.46, .07, .07)], 4).skin(b, [ring(1.5, .08, .09), ring(1.76, .07, .08)], 4);
  for (const s of [-1, 1]) {
    const x = s * .085 * child;
    if (sit) T.skin(b, [[x, .1 * child, .02, .075, .075, 0], [x * 1.5, .1 * child, .36 * child, .065]], 3, false);
    else T.skin(b, [[x, .86 * child, 0, .08, .085, 0], [x, .02, .02, .055, .08]], 3);
    T.skin(b + 1, [[s * .215 * child, .02, 0, .055, .055, 0], [s * .22 * child, -.55 * child, .06, .045]], 3, false);
  }
}

export const PLAYER = 6, HEAD = 1, ARM_L = 2, ARM_R = 3, LEG_L = 4, LEG_R = 5;          // bones after the body
export const HIP = .84, NECK = 1.47, REACH = .2;
/** Somebody on a stage in hanbok: robe (its length above the ground), trousers, long white sleeves over the hands if `sleeves` */
export function player(T, b, { robe, legs = 0xe9e4d8, hem = .5, sash = 0, sleeves = 0, skirt = 0, belly = 0, vest = 0 }) {
  T.skin(b, skirt ? [[0, .06, 0, .36, .34, skirt], [0, .55, 0, .3, .27, skirt], [0, 1.0, 0, .19, .15, skirt], [0, 1.18, 0, .185, .135, robe], [0, 1.38, -.01, .185, .11, robe], [0, 1.47, -.01, .07, .065, robe]]
    : [[0, hem, 0, .235, .19, robe], [0, .86, .01, .2, .16 + belly * .5, robe], [0, 1.04, .02, .185, .14 + belly, robe], [0, 1.24, 0, .2, .13, vest || robe], [0, 1.4, -.01, .185, .105, vest || robe], [0, 1.48, -.01, .068, .065, robe]], 9);
  if (sash) T.skin(b, [[0, 1.0, .01, .2, .155 + belly, sash], [0, 1.06, .01, .197, .152 + belly, sash]], 9).box(b, sash, .06, .8, .17 + belly * .6, .04, .4, .012, { rx: -.1 });
  T.box(b, 0xf3efe4, 0, 1.42, .1, .05, .1, .012, { rx: -.2 });
  for (const [id, s] of [[ARM_L, 1], [ARM_R, -1]]) {
    T.skin(b + id, [[-s * .03, .01, 0, .055, .055, robe], [s * .02, -.28, .02, .07, .065, robe], [s * .01, -.5, .05, .075, .07, robe], [s * .01, -.52, .05, .036, .036, SKIN], [s * .01, -.6, .06, .032, .032, SKIN]], 6, false);
    if (sleeves) T.skin(b + id, [[s * .01, -.5, .05, .06, .06, sleeves], [s * .015, -.75, .07, .075, .03, sleeves], [s * .02, -1.02, .1, .08, .016, sleeves]], 5, false);
  }
  for (const id of [LEG_L, LEG_R]) T.skin(b + id, [[0, .02, 0, .1, .105, legs], [0, -.4, .01, .095, .1, legs], [0, -.68, 0, .055, .06, legs], [0, -.76, 0, .045, .05, 0xf0ece2]], 6).box(b + id, 0x2a2624, 0, -.8, .05, .085, .07, .25);
}
/** writes the six bones. p: { x, y, z, yaw, lean, tilt, bow, arms: [[rx, rz], [rx, rz]], legs: [rx, rx], dip, nod: [rx, yaw, rz] } */
export function posePlayer(R, b, p, lift = 0) {
  const dip = p.dip || 0;
  R.body(b, p.x, p.y + lift - dip, p.z, p.yaw, p.lean || 0, p.tilt || 0);
  const n = p.nod || ZERO; R.limb(b + HEAD, 0, NECK, 0, n[0], n[2], n[1]);
  R.limb(b + ARM_L, REACH, SHOULDER + .03, 0, p.arms[0][0], p.arms[0][1]); R.limb(b + ARM_R, -REACH, SHOULDER + .03, 0, p.arms[1][0], p.arms[1][1]);
  // the legs give way by the dip: they swing apart a little, so that the feet stay near the ground
  const bend = min(.9, dip * 2.4); R.limb(b + LEG_L, .09, HIP + dip * .55, 0, p.legs[0] - bend * .35, bend * .2); R.limb(b + LEG_R, -.09, HIP + dip * .55, 0, p.legs[1] - bend * .35, -bend * .2);
}
const ZERO = [0, 0, 0];

/** How a visitor stands at second t. mood: { cheer 0..1 arms up, hop 0..1, clap 0..1, film 0..1 (a phone before the face) } -> writes both bones */
export function poseVisitor(R, b, f, t, mood) {
  const k = f.k, slow = sin(t * (.7 + k * .5) + k * 9), film = mood.film > k ? 1 : 0, up = max(0, min(1, mood.cheer * 1.6 - k * .6)), clap = mood.clap > k * .8 ? 1 : 0;
  const hop = up * mood.hop * abs(sin(t * (5.4 + k) + k * 20)) * .13;
  R.body(b, f.x, f.y + hop, f.z, f.yaw + slow * .09, .02 * slow, 0);
  const arm = up > .05 ? -2.7 * up + .22 * sin(t * 9 + k * 30) * up : film ? -1.45 : clap ? -1.05 + .16 * sin(t * 13 + k * 40) : f.sit ? -.55 : -.06 + .05 * slow;
  R.limb(b + 1, 0, f.shoulder, 0, arm);
}
export const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), turnTo = (a, b, most) => { const d = Math.atan2(sin(b - a), cos(b - a)); return a + max(-most, min(most, d)); };
export const TAU = 2 * PI;
