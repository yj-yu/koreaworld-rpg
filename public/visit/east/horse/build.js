// The shapes of a Jeju horse in twelve stiff parts (body with the saddle, neck, head, tail, and for each leg an upper and a lower part), and
// the rail the horses stand at. Each part is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead, the origin of a limb is
// the joint it hangs from. Drawn from general knowledge of the breed (short, stocky, thick mane), not from one animal: ESTIMATES.
import { PONY, bend } from './plan.js';
export { createGait } from './gait.js';
export { PONY };
export const BACK = .36;          // the body of a rider stands this far ahead of its own middle: back onto the saddle
export const PARTS = 12, BODY = 0, NECK = 1, HEAD = 2, TAIL = 3, LEGS = 4;          // legs: fore left, fore right, hind left, hind right, each upper then lower
const HOOF = 0x1c1a18, LEATHER = 0x4a2f1c, WOOD = 0x7a5c3c;
/** [coat, mane and tail, lower legs, saddle cloth] */
export const COATS = [[0x7a4a28, 0x1a1512, 0x2a1d14, 0xb23a2e], [0x9a5a30, 0x8a4f2a, 0x9a5a30, 0x2c6e8f], [0xc9c2b6, 0x8e887e, 0xb9b2a6, 0x3d7a4a]];

/** one horse on the bones b to b + 11; saddle: with tack on its back */
export function horse(T, b, [coat, mane, sock, cloth], saddle = true) {
  const { fore, hind, neck } = PONY, [ey, ez] = neck.end, tube = (bone, rings, sides) => T.skin(bone, rings, sides, false);
  // the trunk from the buttocks to the breast: rings stand across the back; [x, y, z, half width, half height]
  tube(b + BODY, [[0, .96, -.63, .03, .04, coat], [0, .93, -.57, .17, .2], [0, .9, -.4, .255, .265], [0, .88, -.1, .27, .255], [0, .89, .18, .26, .26], [0, .92, .38, .225, .265], [0, .93, .5, .15, .2], [0, .94, .56, .03, .05]], 10);
  if (saddle) {
    T.box(b + BODY, cloth, 0, 1.14, -.04, .5, .025, .62).box(b + BODY, LEATHER, 0, 1.165, -.04, .34, .05, .46).box(b + BODY, LEATHER, 0, 1.2, -.25, .3, .06, .06).box(b + BODY, LEATHER, 0, 1.2, .17, .14, .07, .06);
    T.box(b + BODY, LEATHER, 0, .88, .12, .55, .53, .05);          // the girth
    for (const s of [-1, 1]) T.box(b + BODY, LEATHER, s * .285, .88, .0, .02, .5, .03).box(b + BODY, 0x8d969c, s * .3, .62, .0, .03, .04, .12);          // stirrup leather and iron
  }
  // the neck from the chest up to the poll, with the mane standing along its crest
  tube(b + NECK, [[0, -.1, -.08, .14, .2, coat], [0, 0, 0, .135, .19], [0, ey * .5, ez * .5, .1, .14], [0, ey, ez, .08, .105], [0, ey + .03, ez + .03, .02, .03]], 8);
  T.box(b + NECK, mane, 0, ey * .5 + .1, ez * .5 - .1, .05, .52, .1, { rx: .76 });
  // the head hangs from the poll: forehead, cheeks, the long nose, the muzzle
  tube(b + HEAD, [[0, .03, -.06, .03, .03, coat], [0, 0, 0, .085, .095], [0, -.1, .1, .09, .11], [0, -.24, .28, .062, .07], [0, -.3, .36, .055, .06], [0, -.33, .4, .02, .025]], 8);
  for (const s of [-1, 1]) T.box(b + HEAD, coat, s * .05, .1, -.02, .035, .1, .025, { rz: -s * .2 }).box(b + HEAD, HOOF, s * .088, -.06, .08, .012, .026, .034);
  T.box(b + HEAD, mane, 0, .045, .03, .09, .05, .14, { rx: .5 });          // the forelock
  if (saddle) T.box(b + HEAD, LEATHER, 0, -.2, .225, .15, .025, .16, { rx: .9 }).box(b + HEAD, LEATHER, 0, -.02, .0, .2, .22, .02);          // noseband and cheek pieces
  tube(b + TAIL, [[0, 0, 0, .04, .04, mane], [0, -.12, -.07, .065, .06], [0, -.42, -.1, .075, .06], [0, -.62, -.08, .02, .02]], 6);
  for (let i = 0; i < 4; i++) {
    const L = i < 2 ? fore : hind, up = b + LEGS + i * 2, top = i < 2 ? .085 : .105;
    // the upper part carries the muscle of the forearm or the thigh up into the trunk
    tube(up, [[0, .14, 0, top * .8, top * 1.25, coat], [0, 0, 0, top, top * 1.3], [0, -L.a * .55, 0, .055, .065], [0, -L.a, 0, .042, .048]], 6);
    tube(up + 1, [[0, .02, 0, .044, .05, coat], [0, -L.b * .5, 0, .03, .034, sock], [0, -L.b + .1, 0, .036, .04], [0, -L.b + .06, .01, .04, .045, HOOF], [0, -L.b, .02, .052, .06], [0, -L.b, .02, .01, .01]], 6);
  }
}
/** a rail on posts along x, `long` metres, with a trough of water at one end */
export function rail(T, b, long) {
  for (let i = 0; i <= 2; i++) T.box(b, WOOD, (i - 1) * long / 2, .6, 0, .12, 1.2, .12); T.box(b, WOOD, 0, 1.1, 0, long, .09, .09).box(b, WOOD, 0, .65, 0, long, .08, .08);
  T.box(b, 0x8d969c, long / 2 + .7, .28, 0, .9, .5, .5).box(b, 0x5f8fa6, long / 2 + .7, .5, 0, .8, .02, .4);
}
const leg = {}, trunk = {}, fold = [0, 0, 0, 0], { sin, cos, min } = Math;
// Express the saddle top and the two stirrup treads in the rider's own units.
// stride() applies yaw, pitch and roll in that order. The player already faces the horse's yaw.
function contact(p, x, y, z, b) {
  const up = x * b.sr + y * b.cr;
  p[0] = (x * b.cr - y * b.sr) * b.unit;
  p[1] = (up * b.cp - z * b.sp + b.bob) * b.unit;
  p[2] = (up * b.sp + z * b.cp + BACK) * b.unit;
}
export function fitRider(a, gait, slope, scale) {
  const tack = a.tack ||= { seat: [], L: [], R: [], body: {} }, b = gait.body(tack.body);
  const tilt = -(slope * .9 + b.pitch);
  b.unit = scale >= .5 && Number.isFinite(scale) ? 1 / scale : 1;
  b.sr = sin(b.roll); b.cr = cos(b.roll); b.sp = sin(tilt); b.cp = cos(tilt);
  a.saddle = PONY.seat + b.bob; a.poseRide = mounted;
  contact(tack.seat, 0, PONY.seat, -.04, b);
  contact(tack.L, .3, .64, 0, b);
  contact(tack.R, -.3, .64, 0, b);
}
function mounted(o) {
  const a = o.arg, t = a.tack, p = o.joint('Hips'), pad = o.leg * .02 + .06 * o.scale, v = a.lean || 0;
  o.hips(t.seat[0] - p[0], t.seat[1] + pad - p[1], t.seat[2] - p[2], false);
  o.spine(.05 + v); o.head(-.03 - v * .6);
  for (const k of [-1, 1]) {
    // The tread supports the ball of the boot. Estimate the sole from the toe joint and shoe thickness.
    const s = k > 0 ? 'L' : 'R', f = o.joint('Foot.' + s), toe = o.joint('Toe.' + s), leg = o.joint('UpperLeg.' + s), b = t[s];
    const x = b[0] + f[0] - toe[0] - k * .0075 * o.scale, y = b[1] + f[1] - toe[1] + o.floor + .037 * o.scale, z = b[2] + f[2] - toe[2];
    // A short rider may not reach the tread. Keep the knee bent around the pony's side.
    const span = (.89 * o.leg) ** 2 - (x - leg[0]) ** 2 - (z - leg[2]) ** 2;
    o.foot(s, [x, Math.max(y, leg[1] - Math.sqrt(Math.max(0, span))), z], null, o.w, [k * .8, .35, 1]);
    o.hand(s, { off: [-.13, -.58, .4], palm: [-.3, -.9, .1], fingers: [-.2, -.3, 1], pole: [.8, -.8, -.3], hand: 'shaft', via: 'grip' });
  }
}
/** The parts of one horse where its gait g (gait.js) has them, on the bones b to b + 11 of the puppet R: under the player and under another
    player (online/gear-shapes.js). (x, y, z): the ground under its middle; pitch: of the ground, nose up; t: seconds of its own; i: its
    number; graze: 0 to 1, the head down to the grass. The legs fold so that the hooves stay on the ground. */
export function stride(R, b, g, x, y, z, yaw, pitch, t, i = 0, graze = 0) {
  const P = PONY, B = g.body(trunk), rest = 1 - g.move;
  R.body(b, x, y + B.bob, z, yaw, -(pitch * .9 + B.pitch), B.roll);
  for (let k = 0; k < 4; k++) {
    const L = k < 2 ? P.fore : P.hind, side = k % 2 ? -1 : 1, s = g.leg(k, L.z, leg), [a1, a2, ky, kz] = bend(L.a, L.b, -L.y + s.lift - B.bob, s.dz + (k < 2 ? graze * (side > 0 ? .12 : -.03) : 0), k < 2, fold), across = side * L.x + s.side;
    R.limb(b + LEGS + k * 2, across, L.y, L.z, a1); R.limb(b + LEGS + k * 2 + 1, across, L.y + ky, L.z + kz, a2);
  }
  // the neck comes down with speed and to the grass; the head hangs on its end, and both look into a turn
  const a = B.low + B.nod * .6 + graze * 1.05 + rest * .03 * sin(t * .9), look = B.bend * 2, [ey, ez] = P.neck.end, py = ey * cos(a) - ez * sin(a), pz = ey * sin(a) + ez * cos(a);
  R.limb(b + NECK, 0, P.neck.y, P.neck.z, a, 0, look); R.limb(b + HEAD, sin(look) * pz, P.neck.y + py, P.neck.z + cos(look) * pz, a * .45 + B.nod * .4 + graze * .2, 0, look * 1.5);
  R.limb(b + TAIL, 0, P.tail.y, P.tail.z, .12 + min(.9, g.v * .13) + B.nod, .1 * sin(t * 1.3 + i) * (.4 + rest));
  return B;
}
