// Height and changes of section from NMK, "Gyeongcheonsa Pagoda".
// https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=16858&schM=view
// The silhouettes are reconstructed. The small reliefs suggest niches,
// brackets and figures, not copies of the individual Buddhist scenes.
const pale = [.82, .79, .73], marble = [.69, .665, .62], soot = [.39, .375, .35];
const { PI, sin, cos } = Math;
export function pagoda(F) {
  F.as('stone');
  // A cruciform stack below the seven square storeys.
  function course(y, width, h, col, cross, top = 1) {
    if (!cross) return F.box(0, y, 0, width, h, width, col, { top });
    F.box(0, y, 0, width, h, width * .48, col, { top });
    for (const side of [-1, 1]) F.box(0, y, side * width * .369, width * .48, h, width * .262, col, { top });
  }
  for (let i = 0; i < 3; i++) {
    const y = .8 * i, w = 5.28 - i * .29;
    course(y, w, .13, marble, true);
    course(y + .13, w - .12, .095, pale, true, .94);
    course(y + .225, w - .43, .44, soot, true);
    course(y + .665, w - .16, .135, pale, true);
    for (let j = 0; j < 4; j++) F.on({ ry: j * PI / 2, y: y + .225 }, () => {
      for (const sign of [-1, 1]) for (const t of [0, .95]) {
        const x = sign * (.46 + t), z = (w - .43) * (t ? .24 : .5);
        F.box(x, 0, z, .87, .435, .066, marble);
        F.box(x + .43 * sign, 0, z, .06, .43, .14, pale);
        for (let k = -1; k <= 1; k++) {
          const u = x + k * .24;
          F.ball(u, .22, z + .029, [.105, .18, .065], soot, { seg: 6, rows: 3 });
          F.ball(u, .159, z + .087, [.087, .108, .061], marble, { seg: 6, rows: 4 });
          F.ball(u, .304, z + .099, .051, pale, { seg: 5, rows: 3 });
          F.box(u, .046, z + .084, .2, .054, .14, pale);
        }
      }
    });
  }
  let y = 2.4;
  for (let i = 0; i < 10; i++) {
    const cross = i < 3, h = cross ? 1.43 : .91, w = cross ? 3.88 - i * .33 : 2.13 - (i - 3) * .125;
    course(y, w + .35, h * .09, pale, cross);
    course(y + h * .09, w, h * .57, soot, cross);
    course(y + h * .66, w + .12, h * .095, marble, cross);
    course(y + h * .755, w + .32, h * .09, soot, cross);
    course(y + h * .845, w + .74, h * .055, pale, cross);
    course(y + h * .9, w + .69, h * .10, marble, cross, .77);
    for (let j = 0; j < 4; j++) F.on({ ry: j * PI / 2, y }, () => {
      const span = cross ? .48 * w : w;
      for (const side of [-1, 1]) {
        const x = side * (span * .5 - .05);
        F.box(x, .09 * h, w / 2, .105, h * .58, .135, pale);
        if (cross) F.box(side * (w * .37), .1 * h, w * .24, w * .24, .56 * h, .084, marble);
        F.box(x, .72 * h, w / 2 + .08, .155, .115 * h, .39, marble);
      }
      for (let k = -1; k <= 1; k++) {
        const x = k * span * .275, z = w * .5;
        F.box(x, h * .13, z, span * .245, h * .05, .21, pale);
        F.ball(x, h * .365, z, [span * .097, h * .24, .035], marble, { seg: 8, rows: 4 });
        F.ball(x, h * .315, z + .045, [span * .079, h * .133, .069], pale, { seg: 6, rows: 4 });
        F.ball(x, h * .49, z + .058, h * .063, pale, { seg: 6, rows: 4 });
      }
      for (let k = -4; k <= 4; k++) {
        const x = k * span * .11;
        F.box(x, h * .75, w / 2 + .17, .057, h * .1, .34, marble);
      }
    });
    y += h;
  }
  F.box(0, y, 0, 1.33, 13.5 - y, 1.33, pale, { top: .85 });
}

// Two seated bodhisattvas. Unit-height sculpture in a local frame.
// https://www.museum.go.kr/sayu/ (left 81.5 cm, right 90.8 cm).
export function pensive(F, high) {
  const gold = high ? [.89, .62, .26] : [.89, .64, .32], patina = [.4, .245, .12], line = [.26, .16, .082];
  const ball = (x, y, z, radii, col = gold) => F.ball(x, y, z, radii, col, { seg: 14, rows: 9 });
  const rod = (path, r, col = gold) => F.tube(path, r, col, { seg: 8 });
  F.as('gilt');
  F.lathe([[0, 0], [.21, 0], [.215, .024], [.192, .05], [.167, .06], [.128, .19], [.15, .315], [.175, .34], [.155, .365], [0, .37]], patina, { flat: .89 });
  F.lathe([[.187, .05], [.2, .092], [.171, .16], [.185, .24], [.166, .34], [.135, .404]], gold,
    { seg: 44, shape: (a, y, r) => r + .012 * sin(14 * a + y * 8) });
  F.on({ rx: .14, y: .38 }, () => {
    F.lathe([[.137, 0], [.095, .079], [.078, .145], [.099, .24], [.126, .293], [.111, .315], [.044, .328], [.041, .39]], gold, { flat: .72 });
    for (let k = 0; k < (high ? 4 : 2); k++) rod([[-.087, .316, .054], [0, .239 - k * .014, .08], [.09, .316, .052]], .005);
    if (high) for (const sign of [-1, 1]) rod([[sign * .111, .3, -.025], [sign * .088, .205, .066], [sign * .104, .079, .043], [sign * .16, -.081, .012]], .015);
  });
  // The figure's right leg crosses the left. The elbow rests on its raised knee.
  rod([[.087, .387, .02], [.115, .38, .172], [.107, .239, .197], [.111, .105, .215]], [.067, .057, .037, .022]);
  ball(.11, .085, .25, [.031, .023, .07]);
  F.lathe([[.06, .015], [.076, .04], [.065, .063]], gold, { shape: (a, y, r) => r + .008 * cos(a * 9) });
  rod([[-.084, .378, .005], [-.126, .427, .092], [-.144, .475, .203], [-.06, .443, .235], [.09, .42, .181]], [.072, .069, .054, .044, .026]);
  ball(.117, .414, .161, [.062, .022, .033]);
  rod([[.092, .676, .04], [.142, .645, .051], [.165, .512, .073], [.124, .445, .156]], [.044, .035, .027, .017]);
  ball(.11, .442, .164, [.033, .015, .023]);
  rod([[-.09, .673, .04], [-.146, .629, .077], [-.156, .521, .19], [-.105, .63, .163], [-.083, .705, .15]], [.042, .033, .029, .024, .014]);
  ball(-.079, .72, .149, [.014, .029, .019]);
  for (let i = 0; i < 4; i++) rod([[-.085 + .004 * i, .72, .136 + .008 * i], [-.065 + .004 * i, .755 + .003 * i, .135 + .008 * i]], .004);
  F.on({ x: -.012, y: .798, z: .093, rz: .13, rx: .21 }, () => {
    ball(0, 0, 0, [.079, .104, .082]);
    for (const s of [-1, 1]) {
      ball(.077 * s, -.014, -.005, [.013, .042, .018]);
      rod([[s * .011, .004, .083], [s * .029, -.002, .08], [s * .047, .003, .066]], .0024, line);
      rod([[s * .01, .021, .08], [s * .03, .025, .075], [s * .051, .018, .062]], .002, patina);
    }
    ball(0, -.012, .08, [.009, .025, .011]);
    rod([[-.021, -.034, .074], [0, -.038, .077], [.021, -.034, .074]], .002, line);
    F.lathe([[.081, .032], [.087, .048], [.082, .063], [.07, .091], [.052, .11], [0, .112]], patina);
    F.lathe([[.086, .047], [.091, .056], [.087, .067]], gold);
    for (let i = 0; i < (high ? 7 : 3); i++) {
      const a = (i - (high ? 3 : 1)) * (high ? .51 : 1.13);
      F.on({ ry: a }, () => {
        const h = high ? .126 - Math.abs(i - 3) * .019 : .086;
        ball(0, .063 + h / 2, .069, [high ? .026 : .046, h / 2, .013]);
        if (high) ball(0, .07 + h / 2, .082, [.012, .02, .004], patina);
      });
    }
  });
}
