// The balls as they are seen: each one part of a mesh of kit.js.
const LEATHER = 0xb5562a;
const SEAM = 0x2a201b;

export function basketball(T, THREE, b, r) {
  T.geo(b, new THREE.SphereGeometry(r, 16, 12), LEATHER, 0, 0, 0);
  for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) T.geo(b, new THREE.TorusGeometry(r, .0035, 4, 22), SEAM, 0, 0, 0, { rx, ry });
}

export function football(T, THREE, b, r) {
  T.geo(b, new THREE.SphereGeometry(r, 16, 12), 0xf0efe9, 0, 0, 0);
  // dark patches at the corners of an icosahedron, as on the classic ball
  const g = (1 + Math.sqrt(5)) / 2;
  const l = Math.hypot(1, g);
  for (const [x, y, z] of [[0, 1, g], [1, g, 0], [g, 0, 1]].flatMap(p => [0, 1, 2, 3].map(k => {
    const s = [k & 1 ? -1 : 1, k & 2 ? -1 : 1];
    let i = 0;
    return p.map(v => (v ? v * s[i++] / l : 0));
  }))) T.geo(b, new THREE.CircleGeometry(r * .33, 5), 0x24262a, x * r * .955, y * r * .955, z * r * .955, { ry: Math.atan2(x, z), rx: -Math.asin(y) });
}

/** A board in the shape of a goalkeeper on two feet, as they stand on training grounds. +z looks to who kicks */
export function dummy(T, b, { half, tall, arms, armLow, armHigh }) {
  const blue = 0x2b5f8f;
  T.box(b, blue, 0, (tall - .3) / 2 + .04, 0, half * 1.7, tall - .38, .05);
  T.box(b, blue, 0, (armLow + armHigh) / 2, 0, arms * 2, armHigh - armLow, .05);
  T.geo(b, new globalThis.__game.THREE.CylinderGeometry(.13, .13, .05, 14), blue, 0, tall - .14, 0, { rx: Math.PI / 2 });
  for (const e of [-1, 1]) T.box(b, 0x3a3f45, e * half * .7, .03, 0, .06, .06, .6);
}
