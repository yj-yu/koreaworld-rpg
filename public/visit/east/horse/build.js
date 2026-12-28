// The shapes of a Jeju horse in twelve stiff parts (body with the saddle, neck, head, tail, and for each leg an upper and a lower part), and
// the rail the horses stand at. Each part is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead, the origin of a limb is
// the joint it hangs from. Drawn from general knowledge of the breed (short, stocky, thick mane), not from one animal: ESTIMATES.
import { PONY } from './plan.js';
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
