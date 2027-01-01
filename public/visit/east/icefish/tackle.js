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
