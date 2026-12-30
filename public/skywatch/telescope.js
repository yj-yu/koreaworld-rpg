// The telescope under a dome, in proportion to its published aperture. A mirror telescope is an open frame of rods between the cell of the mirror and the ring of the
//   small one, in a fork. A lens telescope is a long tube with a dew cap on a slanted axis with a counterweight. ESTIMATED: lengths, mounts and colours.
const { PI, sin, cos, max, min, sqrt } = Math;
const WHITE = 0xe4e6e4;
const STEEL = 0x8d959a;
const DARK = 0x2b3033;
const BLUE = 0x51708c;

/** Height of the axis above the floor of the dome, and half the way from it to the front of the tube */
export function sizeOf({ r, mm, type, box }) {
  const d = mm / 1000;
  const room = box ? box[0] : r;
  if (type === 'refractor') return { d, back: min(room * .42, d * 5.2), front: min(room * .56, d * 6.4), axis: max(1.25, room * .3) };
  const axis = min(d * 1.1 + .75, room * .4);
  // the ring at the front has to pass under the top of the dome
  return { d, back: d * .75, front: min(d * 1.85, sqrt((room - .22) ** 2 - (d * .62) ** 2) - axis), axis };
}

/** bones: [floor and pier, mount (turns), tube (leans; its bone looks along the line of sight)] */
export function* buildTelescope(THREE, T, bones, dome) {
  const [ground, mount, tube] = bones;
  const size = sizeOf(dome);
  const room = dome.box ? dome.box[0] - .1 : dome.r - .1;
  if (dome.box) T.box(ground, 0x55585a, 0, -.02, 0, room * 2, .04, room * 2);
  else T.geo(ground, new THREE.CylinderGeometry(room, room, .04, 32), 0x55585a, 0, -.02, 0);
  if (dome.type === 'refractor') yield* lens(THREE, T, mount, tube, size);
  else yield* mirror(THREE, T, mount, tube, size);
  T.geo(ground, new THREE.CylinderGeometry(size.d * .3 + .12, size.d * .4 + .16, dome.type === 'refractor' ? size.axis - .35 : .4, 16), BLUE, 0, (dome.type === 'refractor' ? size.axis - .35 : .4) / 2, 0);
  yield;
}

function pipe(THREE, T, bone, hex, r0, r1, z0, z1, sides = 18, open = false) {
  T.geo(bone, new THREE.CylinderGeometry(r1, r0, z1 - z0, sides, 1, open), hex, 0, 0, (z0 + z1) / 2, { rx: PI / 2 });
}

function* mirror(THREE, T, mount, tube, { d, back, front, axis }) {
  const r = d * .6;
  const gap = r + .12;
  T.box(mount, BLUE, 0, .42, 0, gap * 2 + .3, .22, d * .8 + .2);
  for (const s of [-1, 1]) {
    T.box(mount, WHITE, s * gap, (axis + .5) / 2 + .05, 0, .14 + d * .08, axis - .3, d * .55 + .1);
    T.geo(mount, new THREE.CylinderGeometry(d * .22 + .06, d * .22 + .06, .1 + d * .06, 14), STEEL, s * (gap + .08), axis, 0, { rz: PI / 2 });
  }
  yield;
  pipe(THREE, T, tube, WHITE, r, r, -back, .12);
  pipe(THREE, T, tube, BLUE, r * .55, r * .9, -back - d * .16, -back);
  pipe(THREE, T, tube, WHITE, r * 1.02, r * 1.02, front - d * .28, front, 18, true);
  pipe(THREE, T, tube, DARK, d * .16, d * .16, front - d * .24, front - d * .02, 10);
  const rod = (x0, y0, z0, x1, y1, z1, w) => T.skin(tube, [[x0, y0, z0, w, w, WHITE], [x1, y1, z1, w, w]], 4, false);
  const far = front - d * .28;
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * 2 * PI;
    const b = (k + (k % 2 ? 1 : -1) * .9) / 8 * 2 * PI;
    rod(r * .97 * cos(a), r * .97 * sin(a), .1, r * .97 * cos(b), r * .97 * sin(b), far, d * .025 + .008);
  }
  for (let k = 0; k < 4; k++) {
    const a = (k + .5) * PI / 2;
    rod(d * .14 * cos(a), d * .14 * sin(a), front - d * .12, r * cos(a), r * sin(a), front - d * .12, .012);
  }
  // the mirror looks out of its cell, the eyepiece sits behind it
  T.geo(tube, new THREE.CircleGeometry(d / 2, 20), 0xaec4d2, 0, 0, .13);
  pipe(THREE, T, tube, DARK, .035, .05, -back - d * .16 - .22, -back - d * .14, 10);
  yield;
}

function* lens(THREE, T, mount, tube, { d, back, front, axis }) {
  const r = d * .58;
  // the polar axis leans to the north; the weight hangs opposite the tube
  T.geo(mount, new THREE.CylinderGeometry(.13, .16, .62, 12), STEEL, 0, axis - .18, 0, { rx: .4 });
  T.geo(mount, new THREE.CylinderGeometry(.035, .035, 1.15, 8), STEEL, .42, axis - .28, 0, { rz: PI / 2 - .5 });
  T.geo(mount, new THREE.CylinderGeometry(.17, .17, .22, 14), DARK, .84, axis - .51, 0, { rz: PI / 2 - .5 });
  yield;
  pipe(THREE, T, tube, WHITE, r, r, -back * .82, front * .86);
  pipe(THREE, T, tube, WHITE, r * 1.22, r * 1.22, front * .8, front, 18, true);
  T.geo(tube, new THREE.CircleGeometry(d / 2, 20), 0x7f9fb4, 0, 0, front * .87);
  pipe(THREE, T, tube, DARK, r * .38, r * .5, -back, -back * .82, 12);
  pipe(THREE, T, tube, DARK, .03, .03, -back - .16, -back, 8);
  T.geo(tube, new THREE.CylinderGeometry(d * .13, d * .13, back * 1.1, 10), WHITE, 0, r + d * .2, 0, { rx: PI / 2 });
  for (const z of [-back * .3, front * .3]) pipe(THREE, T, tube, STEEL, r * 1.08, r * 1.08, z - .05, z + .05);
  yield;
}
