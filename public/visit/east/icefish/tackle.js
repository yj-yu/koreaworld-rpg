// The stool, the short ice rod and the hands on it: under the player (index.js) and under another player (online/gear-shapes.js).
// The regular rod gesture equips a full-length casting rod. The festival
// already draws the ice rod, so aim an empty hand at its real handle.
// Seat height and joint targets are expressed in the current rig's units.
const { sin, cos } = Math;
export const STOOL = .18, SEAT_BACK = .90;
export function holdRod(o) {
  if (!o.seat) return;
  const scale = o.seat.height / STOOL, angle = Math.atan2(.08, .12) - o.arg.pitch;
  const weight = o.w;
  o.w = 1;
  o.spine(.06);
  o.head(.38);
  for (const side of ['L', 'R']) {
    const k = side === 'L' ? 1 : -1;
    o.foot(side, [k * .18 * o.scale, o.floor + .067 * o.scale, .54 * o.leg], [Math.SQRT1_2, 0, 0, Math.SQRT1_2], 1, [k * .48, .8, 1], true);
  }
  o.hand('L', { at: 'knee', level: true, off: [-.025, .02, -.025], palm: [-.1, -1, 0], fingers: [-.35, -.1, 1], pole: [.45, -1, .1], hand: 'rest' });
  o.hand('R', { point: [0, o.arg.height * scale, (SEAT_BACK - .5) * scale], palm: [0, cos(angle), -sin(angle)], fingers: [-1, 0, 0], pole: [.9, -.5, -.1], hand: 'shaft', via: 'grip' });
  o.w = weight;
}
/** Height of the hand above the ice while the rod leans by pitch radians */
export const grip = pitch => .46 - .18 * pitch;

/** A folding stool on bone b */
export function stool(T, b) {
  T.box(b, 0x315256, 0, STOOL - .018, 0, .37, .036, .29)
    .box(b, 0x477477, 0, STOOL + .024, 0, .365, .05, .285);
  for (const side of [-1, 1]) {
    T.box(b, 0x1f333c, 0, .012, side * .118, .39, .024, .027);
    for (const leg of [-1, 1]) T.box(b, 0xabb8b9, side * (.154 + leg * .011), .084, 0,
      .02, .28, .02, { rx: leg * 1.04 });
  }
}
/** The rod on bone b, from the hand. Its last ring is at (0, .34, .5) */
export function rod(T, b) { T.skin(b, [[0, -.032, -.048, .016, .016, 0x23303d], [0, 0, 0, .014, .014, 0x2a5fa8], [0, .08, .12, .012], [0, .34, .5, .005, .005, 0xd9dde0]], 5, false); }
/** One metre of line on bone b, downwards */
export function line(T, b) { T.skin(b, [[0, 0, 0, .003, .003, 0xe8ecee], [0, -1, 0, .003]], 3, false); }

export const LANDING = .42;
// Four existing bits on the angler. Zero leaves the hook empty, even
// with an older peer. Only the model is rounded (at most 5 mm).
export const catchLevel = cm => (1 + Math.round((cm - 20) * 14 / 15)) / 15;
export const lengthAt = level => level ? 20 + (level * 15 - 1) * 15 / 14 : 0;

export function trout(T, b) {
  // Sancheoneo. The mouth touches the line and the tail ends 34 cm away.
  // Mark both flanks so the markings follow the fish as it turns.
  T.skin(b, [[0, 0, .17, .003, .004, 0x263e40], [0, 0, .134, .017, .023, 0x638083],
    [0, 0, .096, .024, .034, 0xdeab91], [0, 0, .08, .026, .037, 0xc3d3cc],
    [0, 0, .02, .029, .041, 0xa6bcb5], [0, 0, -.05, .022, .033, 0xb9ceca],
    [0, 0, -.107, .01, .014, 0x657e77]], 8, false);
  const fin = 0x455e56;
  T.skin(b, [[0, .036, .01, .004, .023, fin], [0, .062, -.025, .001, .011]], 4);
  for (const s of [-1, 1]) {
    T.skin(b, [[0, 0, -.103, .009, .013, fin], [0, s * .015, -.147, .004, .021, 0x778d75],
      [0, s * .034, -.17, .001, .008, fin]], 4, false);
    T.skin(b, [[s * .02, -.012, .08, .004, .019, 0xab7050], [s * .039, -.035, .048, .001, .007]], 4);
    T.skin(b, [[s * .016, .001, .134, .001, .001, 0x12252b], [s * .016, .008, .134, .004, .007],
      [s * .016, .015, .134, .001, .001]], 6);
    for (const [z, x] of [[.069, .026], [.035, .028], [0, .027], [-.034, .023], [-.069, .017]]) {
      T.skin(b, [[s * x * .8, -.014, z, .001, .003, 0x344f5d], [s * x, .002, z, .003, .008],
        [s * x * .77, .021, z, .001, .003]], 4);
    }
  }
}

// Metres above the ice. Start just below the surface and ease out.
export function hookHeight(elapsed) {
  const u = Math.min(1, elapsed / LANDING);
  return -.01 + .55 * u * u * (3 - 2 * u);
}

export function onHook(R, b, x, hook, z, angle, cm, t, elapsed) {
  const scale = cm / 34, yaw = angle + 1.2;
  const kick = elapsed == null ? .12 : .05 + .46 * Math.exp(-1.7 * elapsed);
  const pitch = -Math.PI / 2 + kick * sin(t * 17);
  const half = .17 * scale, swing = half * cos(pitch);
  R.put(b, x - sin(yaw) * swing, hook + half * sin(pitch), z - cos(yaw) * swing, yaw, pitch, 0, scale);
}
