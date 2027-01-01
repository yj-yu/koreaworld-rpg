// Seoul Children's Grand Park, near exit 1 of line 7.
// Seoul Monthly, Apr 2024, pp 10-11. Form, colours and spans estimated.
// Tile repairs completed 2024-12-18 (Seoul Facilities Corporation).

import { make as shapes } from './shapes.js';

export const make = lib => {
  const { CGP_GATE_SPEC, localFrame } = lib, { verticalDisc, gridGround } = shapes(lib);

  function buildCgpGate(A) {
    const o = CGP_GATE_SPEC, { V, col, box } = localFrame(A, o.ry);
    const beam = (x, y, z, w, h, d, c, b = 'heritage') => A.box(b, ...V(x, y, z), w, h, d, o.ry, c, 0, 0, true);
    const green = 0x286150, red = 0xa33022, gold = 0xffdfa2, ink = 0x211817, blue = 0x315d79;
    // Heights in cm on the 12 x 7.2 m walk, from height_8_1.bin at 1.5 x 1.8 m intervals.
    const level = [
      [-58, -51, -43, -34, -21, -1, 24, 45, 65],
      [-60, -49, -36, -23, -11, 2, 27, 52, 77],
      [-51, -38, -25, -13, 0, 13, 31, 56, 80],
      [-44, -30, -15, -2, 11, 23, 36, 59, 84],
      [-41, -26, -11, 3, 18, 33, 47, 63, 87],
    ];
    const heightCm = gridGround([-4, -3, -2, -1, 0, 1, 2, 3, 4], [-2, -1, 0, 1, 2], level);
    const corner = (i, j, dh = .06) => V(1.5 * i, heightCm(i, j) / 100 + dh, 1.8 * j);
    // Half-brick cells put the same vertices on both sides of every joint.
    // Offset the colour alone so adjacent courses agree on a sloping walk.
    const clay = [0xb5907b, 0xad8371, 0xbb9882, 0xb38c7b];
    for (let j = -12; j < 12; j++) for (let i = -24; i < 24; i++) {
      const a = i / 6, b = (i + 1) / 6, c = j / 6, d = (j + 1) / 6;
      const brick = (i + (j & 1)) >> 1;
      const hex = a === -4 || b === 4 || c === -2 || d === 2 ? 0xd3caba : clay[(brick * (j | 1) + j * 3) & 3];
      A.b.stone.pushQuad(...corner(b, c), ...corner(a, c), ...corner(a, d), ...corner(b, d), ...A.rgb(hex));
    }

    A.koreanRoof(0, 8.2, 0, 2 * o.hw, 2 * o.hd, 3.6, o.ry, blue, green, blue);
    beam(0, 7.29, 0, 24.8, .1, 12.4, green);
    beam(0, 4.96, 0, 25.2, .43, 11.42, red);
    for (let i = -5; i <= 5; i++) beam(i * 2, 4.69, 0, .31, .32, 10.9, i % 2 ? red : blue);
    // Seoul Monthly, April 2024, pp. 10-11. The closed lattice screens behind
    // the red rail and the pale panels below wrap the upper storey. Widths estimated.
    beam(0, 5.15, 0, 23.8, 2.14, 10.2, 0x213d37);
    function gallery(side, end, bays) {
      const at = (u, y, r) => end ? V(side * r, y, -side * u) : V(side * u, y, side * r);
      const wall = end ? 11.9 : 5.1, rail = end ? 12.6 : 5.71;
      const paint = (x, y, r, w, h, color) => {
        const a = x - w / 2, b = x + w / 2;
        A.b.heritage.pushQuad(...at(a, y, r), ...at(b, y, r), ...at(b, y + h, r), ...at(a, y + h, r), ...A.rgb(color));
      };
      const half = end ? 5.1 : 11.9, width = half * 2 / bays;
      for (let i = 0; i < bays; i++) {
        const x = (i + .5) * width - half;
        paint(x, 5.33, wall + .015, width - .08, 1.82, 0xd6ac76);
        paint(x, 5.4, wall + .03, width - .22, 1.54, 0x2a7464);
        for (let j = 0; j < 5; j++)
          paint(x + (j - 2) * (width - .26) / 5, 5.45, wall + .045, (width - .26) / 5 - .045, 1.45, 0x69b6a3);
        paint(x, 6.64, wall + .055, width - .22, .055, 0x327267);
      }
      // Paired scrolls on each white panel. Their faces sit outside the floor,
      // including at the shorter ends where the rail posts are set further in.
      const pitch = (end ? 5.6 : 12.4) / bays;
      for (let i = -bays; i < bays; i++) {
        const x = (i + .5) * pitch;
        paint(x, 5.005, rail + .012, pitch - .14, .31, 0xfff4e3);
        for (const s of [-1, 1]) {
          const a = x + .18 * s;
          const bottom = at(a, 5.07, rail + .025), top = at(a + s * .06, 5.16, rail + .025);
          const outer = at(x, 5.26, rail + .025), inner = at(x, 5.19, rail + .025);
          const loop = s > 0 ? [bottom, top, outer, inner] : [inner, outer, top, bottom];
          A.b.heritage.pushQuad(...loop.flat(), ...A.rgb(ink));
        }
        paint(x, 5.065, rail + .035, .1, .11, red);
      }
    }
    const { pedestal: p, kiosk: k, planter: a } = o;
    for (const s of [-1, 1]) {
      // Skirt the outside of the apron on the downhill side, too.
      const edge = (i, h) => {
        const x = s * Math.min(i - 4, 4), z = s * Math.min(10 - i, 2);
        return corner(x, z, h);
      };
      for (let i = 0; i < 12; i++)
        A.b.stone.pushQuad(...edge(i, -.2), ...edge(i + 1, -.2), ...edge(i + 1, .06), ...edge(i, .06), ...A.rgb(0xcbc5bb));
      beam(0, 4.59, s * 1.17, 24.6, .4, .46, red);

      // Both pier heads reach the same lintel above two different plinths.
      const x = s * o.footX, y = s < 0 ? -.45 : 2.38;
      box('stone', x, -2, 0, p.w, y + 2, p.d, 0xcbc5bb);
      for (const t of [-1, 1]) {
        col(x, y - .02, t * 1.17, .56, 5.08 - y, red);
        beam(x, 4.54, t * 1.17, 1.4, .45, 1.4, green);
      }
      // The leaves are parked against the piers. The park has free entry.
      beam(x, y, 0, 1.92, 5 - y, 1.3, green);
      // Stone surrounds face the two approaches. Keep the paired posts behind them.
      for (const t of [-1, 1]) {
        beam(x, y, t * 1.64, 2.35, 4.61 - y, .22, 0xe1d1b4);
        beam(x, y, t * 1.76, 2.38, .17, .18, green);
        for (const u of [-.55, .55]) {
          beam(x + u, y + .44, t * 1.755, .94, 3.9 - y, .03, 0xa08d72);
          beam(x + u, y + .49, t * 1.77, .86, 3.8 - y, .03, 0xe7d8b7);
        }
      }
      for (let j = -2; j <= 2; j++) beam(x, y, j * .25, 2.02, 5 - y, .09, red);

      const u = s * k.x, sill = s < 0 ? .25 : 1.4;
      box('stone', u, -2, k.z, k.w + .2, sill + 2, k.d + .2, 0xcbc5bb);
      box('glass', u, sill, k.z, k.w, 3.1 - sill, k.d, 0x9fc0d4);
      beam(u, 3.1, k.z, 2.64, .2, 2.1, green);
      beam(u, 2.58, k.z, 2.26, .08, 1.78, green);
      for (const t of [-1, 1]) {
        col(u + t * .82, 3.28, k.z, .2, 1.74, red);
        beam(u + t, sill, k.z, .18, 3.11 - sill, 1.76, red);
      }

      const b = s * (a.x0 + a.x1) / 2;
      box('stone', b, -2, 0, a.x1 - a.x0, y + 2, a.d, 0xcbc5bb);
      for (let i = -2; i <= 2; i++) box('dark', b, y, i * 1.9, 1.5, .63 + .16 * (i & 1), 1.85, 0x477238);

      for (const [y0, h, c] of [[5.34, .19, red], [6.16, .17, red], [6.33, .07, gold], [6.95, .35, green]]) {
        beam(0, y0, s * 5.5, 24.6, h, .34, c);
        beam(s * 12, y0, 0, .34, h, 10.66, c);
      }
      gallery(s, false, 12);
      gallery(s, true, 5);
      for (let i = -15; i <= 15; i++) box('heritage', i * .8, 5.5, s * 5.5, .088, .67, .09, red);
      for (let i = -3; i <= 3; i++) {
        col(i * 4, 5.35, s * 5.2, .31, 2.04, red);
        beam(i * 4, 6.67, s * 5.27, .92, .34, 1.1, blue);
        beam(i * 4, 7, s * 5.42, 1.36, .31, 1.44, red);
      }
      // Wrap the painted balustrade and bracket course around the end bays.
      for (let j = -6; j <= 6; j++) box('heritage', s * 12, 5.5, j * .8, .09, .67, .088, red);
      for (let j = -1; j <= 1; j++) {
        col(s * 12, 5.35, j * 2.6, .31, 2.04, red);
        beam(s * 12, 6.67, j * 2.6, 1.1, .34, .92, blue);
        beam(s * 12, 7, j * 2.6, 1.44, .31, 1.36, red);
      }
      for (let j = -8; j <= 8; j++)
        A.beam('heritage', ...V(s * 12, 7.34, j * .72), ...V(s * 15.4, 9.136, j * .93), .13, j % 2 ? green : red);
      // Follow the same four segments as the shared soffit with the bargeboard.
      let prev = V(-s * 15.4, 9.136, -s * 8.1);
      for (let i = -16; i <= 16; i++) {
        const q = Math.abs(i) / 16, lift = .936 * (q < .5 ? .466 * q : 1.534 * q - .534);
        const z = s * 8.1 * (.96 + .04 * (q < .5 ? .5 * q : 1.5 * q - .5));
        const end = V(s * i * .9625, 8.2 + lift, z);
        if (i % 8 === 0) {
          A.beam('heritage', ...prev, ...end, .15, green);
          prev = end;
        }
        A.beam('heritage', ...V(s * i * .75, 7.34, z * .74), ...end, .13, i % 2 ? green : red);
        if (q < 1) {
          const pt = (t, d) => V(s * (i / 16 + d) * (15.4 - 8.624 * t), 8.27 - (d ? .13 : 0) + 3.6 * t ** 1.55 + lift * (1 - t), z * (1 - t));
          for (const a of [-.012, 0]) for (let t = 0; t < 1; t += .25) {
            const b = a + .012;
            A.b.heritage.pushQuad(...pt(t, a), ...pt(t, b), ...pt(t + .25, b), ...pt(t + .25, a), ...A.rgb(0x638aa3));
          }
        }
      }
      beam(0, 4.925, s * 4.8, 22, .06, .2, gold, 'glow');
    }

    // Six hand-drawn syllables, 어린이대공원. The station is on the +Z side.
    beam(0, 5.63, 5.88, 7.8, 1.52, .5, red);
    beam(0, 5.7, 6.15, 7.62, 1.38, .08, ink);
    const disc = verticalDisc(A, V, 'heritage');
    for (const [x, y, r] of [[3, 5, 2.6], [27, 5, 2.6], [53, 8, 1.9], [63, 2, 1.9]]) {
      disc((x - 35) / 10, 6.9 - y / 10, 6.2, r / 10, 0, Math.PI * 2, 16, gold);
      disc((x - 35) / 10, 6.9 - y / 10, 6.21, (r - .94) / 10, 0, Math.PI * 2, 16, ink);
    }
    for (const line of [
      [9, 0, 9, 10],
      [6.5, 5, 9, 5],
      [12, 0, 17, 0, 17, 2, 12, 2, 12, 5, 17, 5],
      [21, 0, 21, 6],
      [13, 7, 13, 10, 21, 10],
      [33, 0, 33, 10],
      [40, 1, 36, 1, 36, 9, 40, 9],
      [42, 0, 42, 10],
      [45, 0, 45, 10],
      [42, 5, 45, 5],
      [49, 0, 57, 0, 57, 3],
      [53, 2, 53, 5],
      [48, 5, 58, 5],
      [60, 5, 66, 5],
      [63, 5, 63, 7],
      [66, 6, 69, 6],
      [69, 0, 69, 8],
      [61, 7, 61, 10, 69, 10],
    ]) {
      for (let i = 2; i < line.length; i += 2) {
        const [x, y, u, v] = line.slice(i - 2, i + 2);
        beam((x + u - 70) / 20, 6.85 - Math.max(y, v) / 10, 6.2, (Math.abs(x - u) + 1) / 10, (Math.abs(y - v) + 1) / 10, .026, gold);
      }
    }
  }

  return buildCgpGate;
};
