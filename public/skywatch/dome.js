// A turning dome in the frame of its bones: y from the middle of the half sphere, z ahead through the slit, x to the left. A shutter in one piece slides from the slit
//   over the top to the back. Radius, place and colour are those of the dome in the model of the house; the width of the slit follows the telescope.
//   ESTIMATED: panels, frame, way of the shutter. (The dome at Chungju opens to the sides and that at Cheongyang slides, here all open alike.)
const { PI, sin, cos, sqrt, max, min } = Math;
const FROM = 12 * PI / 180; // the slit runs from this height above the rim
const TO = 93 * PI / 180; // a little past the top
/** How far the shutter turns back until the slit is free */
export const SLIDE = TO - FROM + .04;

const shade = (hex, k) => [16, 8, 0].reduce((s, b) => s | min(255, Math.round((hex >> b & 255) * k)) << b, 0);
/** Half width of the slit: the tube with some room on both sides */
export const slitOf = (r, mm) => max(r * .2, mm / 1000 * .62 + .35);

/** A patch of the sphere of radius r between s0 and s1 to the side and the angles t0 and t1 over the top. Slices along the slit keep its edges straight */
function patch(T, bone, r, s0, s1, t0, t1, across, along, hue, inward = false) {
  const P = (i, j) => {
    const s = s0 + (s1 - s0) * i / across;
    const t = t0 + (t1 - t0) * j / along;
    const q = sqrt(max(0, r * r - s * s));
    return [s, q * sin(t), q * cos(t)];
  };
  const pos = [];
  const nor = [];
  const rgb = [];
  const k = (inward ? -1 : 1) / r;
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < along; j++) {
      const c = hue(i, j);
      for (const p of [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)]) {
        pos.push(...p);
        nor.push(p[0] * k, p[1] * k, p[2] * k);
        rgb.push(...c);
      }
    }
  }
  T.raw(bone, pos, nor, rgb);
}
const linear = hex => [16, 8, 0].map(b => { const v = (hex >> b & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

/** bones: [shell, shutter] */
export function* buildDome(THREE, T, bones, { r, mm }, skin) {
  const [shell, shutter] = bones;
  const w = slitOf(r, mm);
  const tones = [linear(skin), linear(shade(skin, .95))];
  const dark = linear(0x54403c);
  const panels = i => tones[i >> 1 & 1];
  const inside = () => dark;
  for (const side of [-1, 1]) {
    patch(T, shell, r, side * w, side * r * .9999, 0, PI, 8, 18, panels);
    T.lit = .5; // red lamps burn inside at night, dim enough for the eyes
    patch(T, shell, r - .07, side * w, side * (r - .08), 0, PI, 4, 10, inside, true);
    T.lit = 0;
    yield;
  }
  patch(T, shell, r, -w, w, TO, PI, 2, 8, panels);
  patch(T, shell, r, -w, w, 0, FROM, 2, 1, panels);
  const steel = shade(skin, .72);
  // frame of the slit, standing out like a rail on which the shutter runs back
  for (const side of [-1, 1]) {
    const line = Array.from({ length: 19 }, (_, i) => { const t = FROM + (PI - FROM) * i / 18; const q = sqrt(r * r - w * w); return [side * w, q * sin(t), q * cos(t), .05, .16, steel]; });
    T.skin(shell, line, 4, false);
  }
  T.geo(shell, ringOf(THREE, r), steel, 0, -.12, 0);
  yield;
  const out = r + .15;
  const lid = shade(skin, 1.06);
  patch(T, shutter, out, -w - .12, w + .12, FROM - .02, TO + .02, 2, 12, () => linear(lid));
  for (const side of [-1, 1]) {
    const s = side * (w + .12);
    const q = sqrt(out * out - s * s) - .05;
    T.skin(shutter, Array.from({ length: 13 }, (_, i) => { const t = FROM + (TO - FROM) * i / 12; return [s, q * sin(t), q * cos(t), .03, .09, steel]; }), 4, false);
  }
  yield;
}
const ringOf = (THREE, r) => new THREE.CylinderGeometry(r + .06, r + .1, .3, 32, 1, true);

/** The square enclosure of the 1.8 m telescope on Bohyeonsan, as scripts/lib/pohang-inland/observatory.mjs draws it. bones: [house, door]. The door in the shape of
 *  an L lies over front and roof and runs to the side */
export function* buildBox(THREE, T, bones, { box: [half, high, ch, w] }, skin) {
  const [house, door] = bones;
  const steel = shade(skin, .72);
  const wall = .16;
  const top = high - ch;
  for (const side of [-1, 1]) {
    T.box(house, skin, side * (half - wall / 2), top / 2, 0, wall, top, half * 2);
    T.geo(house, new THREE.BoxGeometry(wall, ch * Math.SQRT2 + .1, half * 2), skin, side * (half - ch / 2), high - ch / 2, 0, { rz: side * PI / 4 });
    const run = half - ch - w;
    T.box(house, skin, side * (w + run / 2), high - wall / 2, 0, run, wall, half * 2);
    // front and back, with the bevelled corners
    for (const [z, inner] of [[half - wall / 2, w], [wall / 2 - half, 0]]) {
      T.box(house, skin, side * (inner + half - ch) / 2, high / 2, z, half - ch - inner, high, wall);
      T.box(house, skin, side * (half - ch / 2), top / 2, z, ch, top, wall);
      corner(T, house, skin, side, half, high, ch, z);
    }
    yield;
    for (let y = 2.4; y < top; y += 2.4) T.box(house, steel, side * (half + .01), y, 0, .03, .05, half * 2);
    for (let k = -3; k <= 3; k++) T.box(house, steel, side * (half + .01), top / 2, k * 1.8, .03, top, .05);
    T.box(house, 0xe6e8e6, side * w, (high + 2.2) / 2 + .1, half + .1, .28, high - 2, .4);
    T.box(house, 0xe6e8e6, side * w, high + .12, (half - 2.2) / 2, .28, .4, half + 2.2);
  }
  T.box(house, skin, 0, high - wall / 2, -(half + 2.2) / 2, w * 2, wall, half - 2.2);
  T.box(house, skin, 0, 1.1, half - wall / 2, w * 2, 2.2, wall);
  T.box(house, 0x3a3f42, 0, 3.5, -half - .06, 3.2, 1.8, .12);
  for (const y of [1.8, high - .35]) T.box(house, steel, -w - 1.9, y, half + .3, half * 2 - 1, .2, .3);
  yield;
  const lid = shade(skin, .95);
  T.box(door, lid, 0, (high + 2.6) / 2, half + .6, w * 2 + .5, high - 1.4, .25);
  T.box(door, lid, 0, high + .5, (half - 2.4) / 2 + .2, w * 2 + .5, .25, half + 2.8);
  for (let k = 1; k < 4; k++) T.box(door, steel, 0, 1.9 + k * 2, half + .74, w * 2 + .5, .08, .06);
  yield;
}
function corner(T, bone, hex, side, half, high, ch, z) {
  const a = half - ch;
  const y = high - ch;
  const c = linear(hex);
  const pos = [side * a, y, z, side * half, y, z, side * a, high, z];
  T.raw(bone, pos, [0, 1, 2].flatMap(() => [0, 0, Math.sign(z)]), [...c, ...c, ...c]);
}
/** Metres that the door of the enclosure runs to the side */
export const aside = ({ box }) => box[3] * 2 + .55;
