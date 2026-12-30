// Somebody who sits: the others on a rail bike, passengers behind the windows of a cabin. Stiff figures on one bone, seen from a few metres.
const SKIN = 0xe0b293, CLOTH = 0x34465e;
export const LOOKS = [[0xc8483a, 0x1d1a18], [0x3f6fa8, 0x3a2a20], [0xe0b04a, 0x1d1a18], [0x5b8a62, 0x2b2522]]; // coat, hair

/** (x, y, z): the seat under them; face: 1 looks along z, -1 the other way; reach: feet and hands go forward to pedals and a bar */
export function sitter(T, b, x, y, z, face, [coat, hair], reach = true) {
  const f = face, at = v => z + f * v;
  T.skin(b, [[x, y - .02, at(-.1), .17, .14, coat], [x, y + .22, at(-.13), .165, .12], [x, y + .46, at(-.15), .19, .115], [x, y + .55, at(-.15), .07, .07], [x, y + .6, at(-.14), .05, .05, SKIN]], 7);
  T.skin(b, [[x, y + .6, at(-.14), .06, .07, SKIN], [x, y + .7, at(-.12), .085, .1], [x, y + .79, at(-.13), .08, .095, hair], [x, y + .87, at(-.14), .03, .04]], 7);
  for (const s of [-1, 1]) {
    T.box(b, CLOTH, x + s * .09, y + .03, at(.14), .13, .13, .42, { rx: f * .12 }).box(b, CLOTH, x + s * .09, y - .2, at(reach ? .38 : .33), .11, .42, .12, { rx: reach ? -f * .2 : 0 });
    if (reach) T.box(b, coat, x + s * .2, y + .34, at(.06), .08, .08, .44, { rx: f * .28 }).box(b, SKIN, x + s * .14, y + .3, at(.32), .07, .07, .08);
    else T.box(b, coat, x + s * .21, y + .3, at(-.1), .08, .32, .09).box(b, coat, x + s * .17, y + .15, at(.06), .07, .07, .28);
  }
}
