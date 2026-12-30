// Lanterns of silk over a frame, lit from inside, on floats; hanging wish lanterns; the pontoon bridge. All of them parts of the mesh of the sight.
const { sin, cos, PI, abs, max } = Math, RIB = 0x7a2a1a, SILK = [0xff6a4a, 0xffb63a, 0xffe27a, 0x59c98a, 0x4fa4ff, 0xb77aff, 0xff8fc0, 0xfff1d0];
// Thin, two-sided paper panels. Linear colours interpolate across the folds in
// the existing puppet shader. All points stay in the float's bone space.
function paper(T, b) {
  const pos = [], nor = [], rgb = [];
  function face(a, p, q, base, tip = base) {
    const dx = p[0] - a[0], dy = p[1] - a[1], dz = p[2] - a[2];
    const ex = q[0] - a[0], ey = q[1] - a[1], ez = q[2] - a[2];
    const x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex;
    const len = Math.hypot(x, y, z);
    pos.push(...a, ...p, ...q);
    for (let i = 0; i < 3; i++) nor.push(x / len, y / len, z / len);
    rgb.push(...base, ...base, ...tip);
  }
  function panel(a, p, q, r, base, top = base) {
    face(a, p, q, base, top);
    face(q, r, a, top, base);
  }
  return { face, panel, finish: () => T.raw(b, pos, nor, rgb) };
}

// A pointed petal with raised margins. The inner ring cups the seed head.
// The same folding pattern works in miniature on the hand-launched lanterns.
function petals(sheet, n, phase, start, end, y0, y1, width, tint) {
  const tip = [1, .83, .88], shade = tint.map(v => v * .74);
  for (let i = 0; i < n; i++) {
    const a = (i + phase) * 2 * PI / n, s = sin(a), c = cos(a);
    const at = (u, h, w) => {
      const r = start + (end - start) * u;
      return [r * s + c * w * width, y0 + (y1 - y0) * h, r * c - s * w * width];
    };
    const foot = at(0, 0, 0), seam = at(.7, .28, 0), point = at(1, 1, 0);
    for (const side of [-1, 1]) {
      const edge = at(.5, .32, side), lip = at(.85, .7, .68 * side);
      sheet.face(foot, edge, seam, shade, tint);
      sheet.face(seam, edge, lip, tint, tip);
      sheet.face(seam, lip, point, tint, tip);
    }
  }
}

/** every kind draws round its own middle on the water, looks along +z, k: size */
const KIND = {
  lotus(T, b, k) {
    const sheet = paper(T, b);
    petals(sheet, 9, 0, .18 * k, 1.96 * k, .18 * k, 1.08 * k, .63 * k, [1, .13, .35]);
    petals(sheet, 7, .5, .22 * k, 1.42 * k, .22 * k, 1.44 * k, .55 * k, [1, .26, .48]);
    petals(sheet, 5, 0, .3 * k, .89 * k, .25 * k, 1.66 * k, .4 * k, [1, .42, .55]);
    // Six notched pads, with veins radiating from the stem to the edge.
    for (let i = 0; i < 6; i++) {
      const angle = i * PI / 3 + .3, x = sin(angle) * 1.6 * k, z = cos(angle) * 1.6 * k;
      const edge = a => [x + sin(angle + a) * .97 * k, .19 * k, z + cos(angle + a) * .97 * k];
      for (let j = 0; j < 9; j++) {
        sheet.face(edge((j + .5) * PI / 5), edge((j + 1.5) * PI / 5), [x, .1 * k, z],
          j % 2 ? [.05, .43, .16] : [.06, .5, .18], [.04, .25, .12]);
      }
    }
    sheet.finish();
    T.skin(b, [[0, .2 * k, 0, .35 * k, .35 * k, 0xffe27a],
      [0, 1.2 * k, 0, .45 * k, .45 * k, 0xffd24a], [0, 1.3 * k, 0, 0, 0, 0xffeb83]], 10);
  },
  carp(T, b, k) {
    const ring = []; for (let i = 0; i <= 9; i++) { const u = i / 9, w = max(.06, sin(PI * u ** .75) * .95) * k; ring.push([.35 * sin(u * 5) * k, 1.35 * k + .25 * sin(u * 3) * k, (2.6 - 5 * u) * k, w * .62, w, i % 3 ? 0xff7a3a : 0xfff1d0]); } T.skin(b, ring, 10, false);
    const tail = ring.at(-1); for (const s of [-1, 1]) { T.skin(b, [[tail[0], tail[1], tail[2], .1, .1, 0xffb63a], [tail[0], tail[1] + s * 1.0 * k, tail[2] - 1.2 * k, .34 * k, .06, 0xffe27a]], 5, false); T.skin(b, [[s * .5 * k, 1.1 * k, .6 * k, .12, .12, 0xffb63a], [s * 1.35 * k, .75 * k, -.1 * k, .3 * k, .06, 0xffe27a]], 5, false).skin(b, [[s * .36 * k, 1.6 * k, 2.0 * k, .16 * k, .16 * k, 0xffffff], [s * .46 * k, 1.62 * k, 2.02 * k, .08 * k, .08 * k, 0x101010]], 7, false); }
    for (let i = 0; i < 6; i++) T.box(b, 0xffb63a, 0, (2.35 - abs(i - 2) * .1) * k, (1.2 - i * .5) * k, .06, .55 * k, .42 * k, { rx: -.3 }); waves(T, b, k);
  },
  dragon(T, b, k) {
    const ring = []; for (let i = 0; i <= 26; i++) { const u = i / 26; ring.push([1.5 * sin(u * 9) * k, (1.1 + 1.0 * sin(u * 9 + 1.2) + (u < .12 ? (1 - u / .12) * 1.9 : 0)) * k, (6.4 - 13 * u) * k, .62 * k * (1 - .75 * u), .62 * k * (1 - .75 * u), i & 1 ? 0x3fbf7a : 0x59c98a]); } T.skin(b, ring, 9, false);
    for (let i = 1; i < 25; i++) T.box(b, 0xffb63a, ring[i][0], ring[i][1] + ring[i][3] + .14 * k, ring[i][2], .06, .42 * k, .34 * k, { rx: -.4 });
    const h = [ring[0][0], ring[0][1] + .15 * k, ring[0][2] + .5 * k]; T.skin(b, [[h[0], h[1], h[2] - .8 * k, .6 * k, .6 * k, 0x3fbf7a], [h[0], h[1] + .1 * k, h[2], .8 * k, .7 * k, 0x59c98a], [h[0], h[1], h[2] + .9 * k, .5 * k, .36 * k, 0x59c98a], [h[0], h[1] + .02, h[2] + 1.35 * k, .42 * k, .28 * k, 0xffe27a]], 9, false).box(b, 0xff4a3a, h[0], h[1] - .42 * k, h[2] + .75 * k, .6 * k, .14 * k, 1.1 * k, { rx: .25 });
    for (const s of [-1, 1]) { T.skin(b, [[h[0] + s * .4 * k, h[1] + .55 * k, h[2] + .25 * k, .2 * k, .2 * k, 0xffffff], [h[0] + s * .5 * k, h[1] + .58 * k, h[2] + .4 * k, .09 * k, .09 * k, 0x101010]], 7, false).skin(b, [[h[0] + s * .35 * k, h[1] + .7 * k, h[2] - .2 * k, .1 * k, .1 * k, 0xffb63a], [h[0] + s * .7 * k, h[1] + 1.5 * k, h[2] - .9 * k, .03, .03, 0xffe27a]], 5, false).skin(b, [[h[0] + s * .45 * k, h[1] - .05 * k, h[2] + 1.2 * k, .05, .05, 0xffe27a], [h[0] + s * 1.2 * k, h[1] + .3 * k, h[2] + 1.7 * k, .04, .04, 0xffe27a], [h[0] + s * 1.5 * k, h[1] - .2 * k, h[2] + 1.2 * k, .015, .015, 0xffe27a]], 4, false); } waves(T, b, k * 1.7);
  },
  gate(T, b, k) {
    // A lantern interpretation of Gongbukmun's arched passage and two tiers.
    // https://www.seoul.co.kr/news/2002/05/04/20020504032001
    // https://portal.nrich.go.kr/kor/archeologyUsrView.do?idx=8473
    // Dimensions and decoration are estimates, as for the other floats.
    const sheet = paper(T, b), ivory = [1, .82, .5], amber = [.92, .43, .12];
    const xyz = (x, y, z) => [x * k, y * k, z * k];
    const arch = (i, s) => xyz(.76 * cos(i * PI / 10), .87 + .76 * sin(i * PI / 10), s * 1.1);
    for (const s of [-1, 1]) {
      T.box(b, 0xffebba, 1.68 * s * k, .95 * k, 0, 1.84 * k, 1.9 * k, 2.2 * k);
      for (let i = 0; i < 10; i++) {
        const a = arch(i, s), p = arch(i + 1, s);
        sheet.panel(a, p, [p[0], 1.9 * k, p[2]], [a[0], 1.9 * k, a[2]], i % 2 ? amber : ivory, ivory);
        if (s === 1) sheet.panel(a, p, arch(i + 1, -1), arch(i, -1), amber);
      }
      for (let i = 0; i < 2; i++) {
        const x = s * (2.83 + i * .61);
        T.box(b, RIB, x * k, 1.7 * k, 0, .05 * k, 3.4 * k, .05 * k);
        const silk = i ? [.97, .11, .05] : [.08, .39, 1];
        sheet.panel(xyz(x, 2.33, 0), xyz(x + .52, 2.27, .12), xyz(x + .52, 3.19, .12), xyz(x, 3.32, 0), silk);
      }
    }
    T.box(b, 0xffc360, 0, 1.95 * k, 0, 5.25 * k, .1 * k, 2.25 * k);
    for (const [y, w, bottom] of [[3.2, 1, 2], [4.5, .76, 3.55]]) {
      // Three open bays underneath a raised hip roof, with light under its eaves.
      for (const s of [-1, 1]) {
        for (const x of [-1.8, -.6, .6, 1.8]) {
          T.skin(b, [bottom, y].map(h => [...xyz(x * w, h, s * .77 * w), .1 * k, .1 * k, 0xf84328]), 5);
        }
        const roof = (x, z, h) => xyz(x * w, y + h * w, z * w * s);
        const eave = x => roof(x, 1.56, .19 * (x / 2.87) ** 2);
        const ridge = x => roof(x * .58, 0, .94);
        const edge = [1, .56, .13], tiles = [.025, .29, .25], jade = [.11, .66, .42];
        for (let j = 0; j < 4; j++) {
          const x = (j - 2) * 1.435, r = x + 1.435, a = eave(x), p = eave(r);
          sheet.panel(a, p, ridge(r), ridge(x), tiles, jade);
          sheet.panel(a, p, [p[0], p[1] - .11 * k, p[2]], [a[0], a[1] - .11 * k, a[2]], edge);
        }
        for (const x of [-2.87, 2.87]) sheet.face(eave(x), roof(x, 0, .12), ridge(x), tiles, jade);
      }
      T.box(b, 0x25765b, 0, (y - .09) * k, 0, 4.1 * w * k, .18 * k, 1.91 * w * k);
      T.box(b, 0xffcb52, 0, (y + .94 * w) * k, 0, 3.55 * w * k, .1 * k, .13 * k);
    }
    sheet.finish();
  },
  drum(T, b, k) { T.skin(b, [[-1.0 * k, 2.1 * k, 0, 1.0 * k, 1.0 * k, 0xfff1d0], [-.95 * k, 2.1 * k, 0, 1.08 * k, 1.08 * k, 0xff5a3a], [0, 2.1 * k, 0, 1.25 * k, 1.25 * k, 0xff5a3a], [.95 * k, 2.1 * k, 0, 1.08 * k, 1.08 * k, 0xff5a3a], [1.0 * k, 2.1 * k, 0, 1.0 * k, 1.0 * k, 0xfff1d0]], 14, false); for (const s of [-1, 1]) T.skin(b, [[s * 1.0 * k, 2.1 * k, 0, 1.0 * k, 1.0 * k, 0xfff1d0], [s * 1.005 * k, 2.1 * k, 0, .02, .02, 0x4fa4ff]], 14, false).box(b, 0xb77aff, s * .7 * k, .55 * k, 0, .2 * k, 1.1 * k, 1.8 * k); T.box(b, 0xb77aff, 0, .3 * k, 0, 1.8 * k, .3 * k, 2.2 * k); },
  moon(T, b, k) { T.skin(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [0, (2.7 - 1.9 * cos(a)) * k, 0, max(.03, 1.9 * sin(a)) * k, max(.03, 1.9 * sin(a)) * k, 0xffe9a0]; }), 16); for (const s of [-1, 1]) T.skin(b, [[s * .75 * k, .3 * k, 2.1 * k, .42 * k, .42 * k, 0xffffff], [s * .75 * k, .95 * k, 2.1 * k, .4 * k, .36 * k, 0xffffff], [s * .7 * k, 1.35 * k, 2.15 * k, .3 * k, .3 * k, 0xffffff], [s * .7 * k, 1.62 * k, 2.15 * k, .05, .05, 0xffffff]], 8).skin(b, [[s * .6 * k, 1.55 * k, 2.1 * k, .08 * k, .06 * k, 0xffd0dc], [s * .56 * k, 2.15 * k, 2.0 * k, .1 * k, .05 * k, 0xffffff]], 5, false).skin(b, [[s * .82 * k, 1.55 * k, 2.1 * k, .08 * k, .06 * k, 0xffd0dc], [s * .9 * k, 2.15 * k, 2.0 * k, .1 * k, .05 * k, 0xffffff]], 5, false); T.skin(b, [[0, .1, 2.1 * k, .3 * k, .3 * k, 0xc98a4a], [0, .7 * k, 2.1 * k, .2 * k, .2 * k, 0xc98a4a], [0, .95 * k, 2.1 * k, .36 * k, .36 * k, 0xc98a4a]], 8); },
};
function waves(T, b, k) { for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; T.skin(b, [[sin(a) * 1.4 * k, .05, cos(a) * 2.3 * k, .55 * k, .55 * k, 0x4fa4ff], [sin(a) * 1.4 * k, .45 * k, cos(a) * 2.3 * k, .05, .05, 0xd8f0ff]], 6); } }
export const KINDS = Object.keys(KIND);
export function lantern(T, b, kind, k) {
  // Carry both flagpoles on the gate raft and the rabbits on the moon raft.
  const width = kind === 'gate' ? 7.2 : 3.4;
  const depth = kind === 'moon' ? 5.2 : 3.4;
  T.box(b, 0x2f3236, 0, .02, 0, width * k, .12, depth * k);
  T.lit = .85;
  KIND[kind](T, b, k);
  T.lit = 0;
}
/** a small lantern that one sets on the water oneself: lotus paper round a light */
export function small(T, b, i) {
  T.box(b, 0x8a6a48, 0, .03, 0, .36, .05, .36);
  T.lit = 1;
  const sheet = paper(T, b), c = SILK[i % SILK.length];
  const tint = [16, 8, 0].map(shift => (((c >> shift) & 255) / 255) ** 2.2);
  petals(sheet, 7, 0, .05, .23, .06, .32, .095, tint);
  sheet.finish();
  T.box(b, 0xffd890, 0, .15, 0, .1, .18, .1);
  T.lit = 0;
}

// Manggyeong-dong wish lantern tunnel. https://www.yudeung.com/schedule/experience
// A representative stretch, with estimated spacing and colours. The path follows
// the slope between p and q. Keep the bottom of each paper wish above head height.
export function hanging(T, b, p, q, n, y) {
  const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz);
  if (!l || n <= 0) return;
  const at = (u, side, h) => [p[0] + u * dx - side * dz / l, p[1] + u * (q[1] - p[1]) + h, p[2] + u * dz + side * dx / l];
  const tube = (a, end) => T.skin(b, [[...a, .045, .045, 0x4a4d52], [...end, .045, .045]], 4, false);
  const spans = Math.ceil(n / 2), count = n * 3;
  for (let j = 0; j <= spans; j++) {
    const u = j / spans;
    for (const s of [-1.9, 1.9]) tube(at(u, s, 0), at(u, s, y));
    tube(at(u, -1.9, y), at(u, 1.9, y));
  }
  for (let row = -2; row <= 2; row++) tube(at(0, .72 * row, y), at(1, .72 * row, y));

  const sheet = paper(T, b);
  for (let i = 0; i < count; i++) for (let row = -2; row <= 2; row++) {
    const u = (i + .5) / count, s = .72 * row;
    const red = (i + row) % 3 ? [.95, .04, .02] : [.85, .025, .03];
    const corner = (j, h) => at(u + (j & 2 ? -.22 : .22) / l, s + (j === 1 || j === 2 ? .22 : -.22), y - h);
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4;
      sheet.panel(corner(j, 0), corner(next, 0), corner(next, .42), corner(j, .42), red, [1, .14, .045]);
    }
    sheet.panel(corner(0, .42), corner(1, .42), corner(2, .42), corner(3, .42), [1, .29, .045]);
    sheet.panel(at(u, s - .065, y - .42), at(u, s + .065, y - .42),
      at(u + .03 / l, s + .065, y - .61), at(u + .03 / l, s - .065, y - .61), [1, .84, .54]);
  }
  T.lit = 1;
  sheet.finish();
  T.lit = 0;
}
