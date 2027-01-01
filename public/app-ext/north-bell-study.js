// Pyongyang Bell, cast in 1726. Exterior study, with no striking mechanism.
// Dimensions below in mm. The mouth is at zero and the suspension at 2540.
// The body follows three projected silhouettes. Repeated decoration beyond
// the visible sections, wall thickness and rear of the crown are estimates.
export function build(T) {
  const root = new T.Group();
  const {sin, cos, atan2, hypot, sqrt, PI, min, max, abs} = Math;
  const turn = 2 * PI;
  const rad = PI / 180;
  const xyz = [], tone = [], indices = [];
  const signs = [-1, 1];
  function vert(p, c = 1) {
    xyz.push(p[0] * .001, (p[1] - 1270) * .001, p[2] * .001);
    return tone.push(c) - 1;
  }
  function circle(n, f) {
    const a = [];
    for (let i = 0; i < n; i++) a.push(f(turn * i / n, i));
    return a;
  }
  // Both rings are wound consistently, including the walls of the cavity.
  function join(a, b) {
    if (a.length === 1) {
      for (let j = 0; j < b.length; j++) indices.push(a[0], b[(j + 1) % b.length], b[j]);
    } else if (b.length === 1) {
      for (let j = 0; j < a.length; j++) indices.push(a[j], a[(j + 1) % a.length], b[0]);
    } else {
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length;
        indices.push(a[j], a[k], b[j], b[j], a[k], b[k]);
      }
    }
  }
  function loft(rows, loop = false) {
    for (let j = 1; j < rows.length; j++) join(rows[j - 1], rows[j]);
    if (loop) join(rows[rows.length - 1], rows[0]);
  }
  function shell(P, n, rows) {
    loft(rows.map(([r, y, c = 1]) => r
      ? circle(n, t => vert(P(r * sin(t), y, r * cos(t)), c))
      : [vert(P(0, y, 0), c)]));
  }
  // The slight flare at the lip, middle triple moulding and compressed
  // shoulder are separate parts of the same continuous hollow casting.
  const profile = [
    [0, 1880, .10], [176, 1876, .12], [300, 1854, .13], [410, 1817, .14],
    [461, 1786, .15], [501, 1743, .16], [526, 1672, .17], [566, 1520, .18],
    [595, 1375, .19], [625, 1150, .22], [643, 964, .24], [655, 724, .25],
    [654, 545, .27], [645, 427, .32], [620, 282, .36], [570, 119, .41],
    [528, 29, .49], [515, 12, .59], [515, 6, .73], [520, 1, .79], [536, 0, .81],
    [776, 0, .76], [802, 1, .83], [812, 3, 1.04], [815, 7, 1.17],
    [815, 12, 1.02], [813.9, 19, .86],
    [808, 171], [801.7, 308], [802, 313, .72],
    [807, 315, .79], [811, 320, .96], [812.5, 326, 1.04], [811, 332, 1.13],
    [806, 338, .96], [800.6, 340, .83],
    [790.8, 644, .93], [790.7, 649, .62], [794, 650, .8], [798.8, 654, 1.01],
    [800, 660, 1.16], [798, 665], [794, 668, .87], [789.7, 669, .84],
    [780.5, 875], [774.2, 979, .95], [774, 985, .69],
    [780, 987, .81], [784.7, 992, .99], [786.3, 998, 1.04], [784.1, 1004, 1.16],
    [778, 1009, .87], [773, 1010, .66], [772, 1014, .56],
    [779, 1016, .75], [785, 1021, .98], [787, 1029, 1.03], [784.8, 1037, 1.15],
    [778.5, 1042, .85], [770, 1044, .61], [769, 1049, .55],
    [774, 1050, .74], [779.1, 1055, .98], [780.5, 1061, 1.02], [778, 1068, 1.11],
    [773, 1072, .88], [767, 1073, .83], [755.9, 1165], [743.4, 1248],
    [729.5, 1329], [717.3, 1388, .96], [716, 1395, .72],
    [723, 1397, .78], [726, 1402, .95], [726.6, 1407, 1.07], [724.7, 1412, 1.11],
    [719, 1417, .95], [711.7, 1419, .82], [696.6, 1491], [678.2, 1572],
    [654.1, 1653], [630.1, 1720], [625.5, 1732, .89], [632, 1735, .74],
    [637, 1742], [635, 1749, 1.11], [628.8, 1754, .89], [619, 1755, .64],
    [617, 1759, .67], [624, 1762, .84], [627, 1769], [624, 1775, 1.17],
    [616, 1778, .95], [607.5, 1779, .81], [590, 1806], [562, 1844],
    [523, 1883], [474, 1921], [407, 1965], [342, 1992, .96],
    [266, 2010, .86], [205, 2022, .73], [116, 2028, .59], [0, 2031, .49]
  ];
  shell((x, y, z) => [x, y, z], 112, profile);

  // Smooth foundation between mouldings. Individual panels follow the
  // local radius and convert horizontal distance to angle at mid-height.
  const section = profile.filter(([r, y], i) => i >= 23 && (
    y < 313 || y === 340 || y === 644 || (y >= 669 && y <= 985)
      || (y >= 1073 && y <= 1395) || (y >= 1419 && y <= 1732) || y >= 1779
  ));
  function radius(y) {
    let i = 1;
    while (i < section.length - 1 && y > section[i][1]) i++;
    const [a, h] = section[i - 1], [b, k] = section[i];
    return a + (b - a) * (y - h) / (k - h);
  }
  function panel(deg, height, w = 1) {
    const t = deg * rad, inv = w / radius(height);
    return (x, y, depth = 0) => {
      const angle = t + x * inv, r = radius(y + height) + depth;
      return [r * sin(angle), y + height, r * cos(angle)];
    };
  }
  function spline(points, slices, closed = false) {
    if (slices === 1) return points;
    const out = [], n = points.length;
    const at = k => points[closed ? (k + n) % n : min(n - 1, max(0, k))];
    for (let k = 0; k < n - (closed ? 0 : 1); k++) {
      const a = at(k - 1), b = points[k], c = at(k + 1), d = at(k + 2);
      for (let i = 0; i < slices; i++) {
        const t = i / slices, u = 1 - t, x = .5 * t * u;
        out.push(b.map((v, j) => v * (1 + 2 * t) * u * u + c[j] * (1 + 2 * u) * t * t
          + x * ((c[j] - a[j]) * u + (v - d[j]) * t)));
      }
    }
    if (!closed) out.push(points[n - 1]);
    return out;
  }

  // Each stroke forms a ridge in the metal. The buried side remains closed.
  // A narrow middle bead gives small motifs a rounded specular edge.
  function line(P, path, w, depth, slices = 1, c = 1.07, floor = -1.1, closed = false) {
    const curve = spline(path, slices, closed);
    const rows = [], count = curve.length;
    const v = (p, h, light) => vert(P(p[0], p[1], h), light);
    for (let i = 0; i < count; i++) {
      const p = curve[i];
      const a = curve[i ? i - 1 : closed ? count - 1 : 0];
      const b = curve[i === count - 1 ? closed ? 0 : i : i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
      const ax = p[0] - a[0], ay = p[1] - a[1];
      const bend = 2 * abs(ax * dy - ay * dx);
      const limit = bend ? .72 * hypot(ax, ay) * hypot(dx - ax, dy - ay) * len / bend : w;
      const chord = min(hypot(ax, ay) || len, hypot(dx - ax, dy - ay) || len);
      const d = min(limit, .55 * chord, (p[2] ?? 1) * w) / len;
      const l = [p[0] - dy * d, p[1] + dx * d], r = [p[0] + dy * d, p[1] - dx * d];
      const h = floor + (depth - floor) * (p[2] ?? 1);
      rows.push([v(l, floor, .39 * c), v(p, h, c), v(r, floor, .39 * c)]);
    }
    loft(rows, closed);
    if (!closed) {
      const [a, b, e] = rows[0];
      indices.push(a, e, b, ...rows[count - 1]);
    }
  }
  const oval = (x, y, a, b, n = 24) => circle(n, t => [x + a * cos(t), y + b * sin(t)]);
  function ring(P, x, y, a, b, width, depth, n = 28, c = 1.07, floor = -1) {
    line(P, oval(x, y, a, b, n), width, depth, 1, c, floor, true);
  }
  function round(P, x, y, z, rx, ry, rz, c = 1.05, n = 12, m = 6) {
    const rows = [];
    for (let i = 0; i <= m; i++) {
      const t = PI * (i / m - .5);
      rows.push(i === 0 || i === m
        ? [vert(P(x, y + ry * sin(t), z), c)]
        : circle(n, u => vert(P(x + rx * cos(t) * sin(u), y + ry * sin(t), z + rz * cos(t) * cos(u)), c)));
    }
    loft(rows);
  }
  // Raised fields with concentric bevels. Profiles go from the buried back
  // to the visible face and wind counterclockwise when viewed from outside.
  function medal(P, outline, x, y, steps) {
    loft(steps.map(([s, h, c = 1]) => s
      ? outline.map(([a, b]) => vert(P(x + a * s, y + b * s, h), c))
      : [vert(P(x, y, h), c)]));
  }

  function cartouche(P, x, y, a, b, r, h = 0) {
    medal(P, [[-a, -b + r], [-a + r, -b], [a - r, -b], [a, -b + r],
      [a, b - r], [a - r, b], [-a + r, b], [-a, b - r]], x, y,
    [[0, h - 4], [1, h - 1, .59], [.975, h + 5, .84], [.87, h + 9, 1.19], [0, h + 9.8, 1.06]]);
  }

  // Eight circular fields. The front face has one broken line at the top.
  // The sequence around the far side follows an inferred trigram order.
  const trigrams = [3, 5, 1, 0, 4, 2, 6, 7];
  function trigram(angle, mask) {
    const P = panel(angle, 1232);
    medal(P, oval(0, 0, 79, 78, 31), 0, 0, [[0, -8], [1, -3, .64], [1, 3.8, .93],
      [.97, 5.9, 1.26], [.939, 4, .98], [.89, 2.5, .73], [0, 3, .88]]);
    for (let j = 0; j < 3; j++) {
      const y = (j - 1) * 38;
      if (mask & (1 << j)) cartouche(P, 0, y, j === 1 ? 54 : 47, 8.8, 3.2, 2.2);
      else for (const s of signs) {
        const x = j === 1 ? 31.3 : 28.5;
        cartouche(P, x * s, y, x - 9.2, 8.6, 2.9, 2.2);
      }
    }
  }

  // A curl thins as it turns inward. Paths are drawn from measurements
  // of the scrolls at the lower edge of the upper register.
  function curl(P, x, y, r, orient, winding, w, high, h = -1, m = 10) {
    const q = [];
    for (let j = 0; j <= m; j++) {
      const t = j / m, a = orient + winding * t * 2.26 * PI, d = r * (1 - .77 * t);
      q.push([x + d * cos(a), y + d * sin(a), 1 - .39 * t]);
    }
    line(P, q, w, high, 1, 1.14, h);
  }
  function cloud(angle, level) {
    const P = panel(angle, level);
    const wing = [[0, 72], [-10, 69], [-16, 61], [-25, 57], [-31, 49], [-32, 41],
      [-28, 35], [-22, 29], [-24, 24], [-34, 23], [-43, 21], [-49, 16], [-67, 14],
      [-76, 10], [-81, 3], [-80, -4], [-75, -11], [-67, -14], [-52, -16], [-46, -22],
      [-38, -24], [-30, -22], [-24, -20], [-19, -23], [-20, -28], [-26, -33],
      [-28, -42], [-23, -48], [-16, -52], [-11, -62], [-5, -67], [0, -68]];
    const path = wing.concat(wing.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    line(P, path, 4.3, 6.1, 1, 1.23, -1, true);
    for (const s of signs) {
      const trace = p => line(P, p.map(([x, y]) => [s * x, y]), 3.4, 5.4, 1, 1.08);
      trace([[46, 8], [56, 8], [65, 7], [72, 3], [72, -3], [65, -7], [58, -8], [47, -7]]);
      trace([[9, 40], [14, 34], [20, 33], [24, 36], [26, 42], [23, 46], [18, 47], [16, 44]]);
      trace([[7, -29], [13, -25], [20, -27], [24, -34], [20, -40], [14, -39], [13, -34]]);
      curl(P, s * 17.7, 1.2, 16.2, PI * (.5 - s * .58), -s, 3.5, 6.35);
      curl(P, s * 37.7, 10.3, 10, PI * (.5 - s * .78), s, 3.1, 5.5, -.9, 8);
      curl(P, s * 39.5, -10, 9, PI * (-.56 + s * .67), -s, 3.1, 5.5, -.9, 8);
    }
    curl(P, 0, 28.2, 15.4, .31, 1, 3.8, 6.3);
    curl(P, 0, -29.2, 13.4, 3.26, 1, 3.3, 5.8);
    line(P, [[-17, 52], [-10, 57], [-2, 60], [5, 59], [13, 56], [19, 51]], 3.2, 5.2);
    line(P, [[-13, -46], [-8, -51], [0, -55], [8, -52], [13, -46]], 3.2, 5.2);
  }

  for (let i = 0; i < 8; i++) {
    const a = i * 45;
    trigram(a, trigrams[i]);
    cloud(a + 22.5, 1227);
    cloud(a + 22.5, 844);
  }

  // The broad plain striking area has a rounded raised margin and a
  // rubbed face. The fields between the discs carry small crested waves.
  function boss(angle) {
    const P = panel(angle, 171.5);
    medal(P, oval(0, 0, 150, 146.5, 48), 0, 0,
      [[0, -20], [1, -4, .63], [1, 4, .79], [.988, 8, 1.13],
        [.966, 9.8, 1.16], [.922, 10.5, .98], [.65, 12, .93], [.34, 13, .88], [0, 13.4, .84]]);
  }
  function wave(angle) {
    const P = panel(angle, 82);
    const edge = [[-258, -62], [-252, -25], [-233, 4], [-201, 20], [-184, 23],
      [-169, 36], [-143, 42], [-129, 41], [-108, 54], [-74, 60], [-51, 57], [-28, 67],
      [-3, 66], [19, 73], [52, 77], [79, 73], [104, 64], [121, 51], [148, 48],
      [175, 38], [192, 26], [209, 22], [230, 9], [246, -15], [253, -42], [254, -60]];
    line(P, edge, 5.5, 6.4, 2, 1.16);
    const bank = [];
    for (let i = 0; i <= 14; i++) bank.push([-257 + 36.5 * i, -65 + 1.8 * sin(.68 * i)]);
    line(P, bank, 3.5, 4.4);
    for (const s of signs) {
      const w = (path, width = 3.8, h = 5.2) => line(P, path.map(([x, y]) =>
        [s * x, y + (s < 0 ? -1.5 - 2.7 * sin(x / 44) : 0)]), width, h, 2);
      w([[251, -49], [209, -35], [159, -10], [139, -5], [121, -7], [85, -25],
        [71, -26], [43, -17], [27, -20], [0, -31]]);
      w([[245, -58], [201, -42], [164, -23], [142, -16], [125, -17], [85, -36], [57, -36],
        [37, -30], [14, -33], [2, -39]], 2.9, 4.2);
      w([[222, -60], [184, -45], [143, -27], [127, -30], [104, -44], [78, -49], [44, -42], [21, -50]], 2.8, 3.9);
      w([[158, -57], [141, -47], [131, -45], [112, -55]], 3, 4.8);
      w([[249, -26], [220, -14], [197, -3], [171, 3], [157, -1]], 2.9, 4.3);
      w([[25, -18], [35, -1], [45, 9], [63, 15], [84, 13], [101, 4], [111, -7]]);
      w([[22, -4], [26, 10], [41, 27], [69, 36], [93, 30], [115, 12], [126, -2]], 2.9, 4.3);
      w([[9, -11], [13, 10], [25, 27], [43, 39], [69, 43], [96, 37], [124, 19]], 2.9, 4.2);
      w([[105, 24], [130, 34], [145, 34], [161, 27], [179, 11]], 3.4);
      w([[18, 32], [26, 46], [40, 53], [66, 52], [90, 48], [106, 40]], 2.8, 4);
      curl(P, s * 62, -1.2, 17, s * 2.74, -s, 3.25, 4.9);
      curl(P, s * 88, -8.9, 12, s * 2.52, -s, 3.25, 4.9);
      curl(P, s * 137, 14, 15.6, s * 2.66, s, 3.35, 4.7);
      curl(P, s * 160, 12, 9.2, s * 2.3, -s, 2.7, 4.15);
      curl(P, s * 190, 9, 10, s * 2.5, s, 2.9, 4.4);
      curl(P, s * 208, 2, 8.3, s * 2.6, s, 2.6, 3.9);
    }
    line(P, [[-10, -21], [-15, 4], [-11, 25], [-1, 46], [10, 56], [15, 65]], 3.9, 5, 2);
    line(P, [[-3, -17], [1, -2], [-1, 21], [3, 33], [14, 44]], 3.4, 4.8, 2);
    curl(P, -17, 48, 14, .36, 1, 3.7, 5);
    curl(P, -41, 42, 8.6, -.87, -1, 3.2, 4.9);
    curl(P, 50, 64, 9.4, .23, -1, 2.9, 4);
  }

  // Retain the surviving lines of the register. No simulated letters.
  function field(angle) {
    const P = panel(angle, 494);
    const rule = (x0, y0, x1, y1, w = 2.05) => {
      const k = Math.ceil(max(abs(x1 - x0) / 60, abs(y1 - y0) / 150));
      const row = [];
      for (let i = 0; i <= k; i++) row.push([x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k]);
      line(P, row, w, 1.45, 1, .99);
    };
    rule(-313, -78, 313, -78);
    rule(-311.5, -150, -311.5, 150, 2.8);
    for (let j = 0, t = -247; j < 9; j++, t += 60) {
      rule(t, -150, t, -78, 1.38);
      if (j % 2 === 1) continue;
      const a = t - 57, b = t + 55, h = 116 + 16 * sin(.8 * j + angle);
      rule(a, -77, a, h);
      rule(b, -77, b, h);
      if (j === 4 || j === 8) {
        rule(a, h, a + 38, h);
        rule(a + 38, h, a + 38, h + 21);
        rule(a + 38, h + 21, b - 37, h + 21);
        rule(b - 37, h + 21, b - 37, h);
        rule(b - 37, h, b, h);
      } else rule(a, h, b, h);
    }
  }
  for (let i = 0; i < 4; i++) {
    boss(i * 90);
    wave(i * 90 + 45);
    field(i * 90);
    field(i * 90 + 45);
  }


  // Standing figures beneath the shoulder. Halos, overlapping hems and
  // the outstretched sleeves are easier to see on the older glass plate.
  // The smallest folds, details of dress and indistinct limbs are studies.
  function robe(angle, dx, h, scale, outside = 0) {
    const Q = panel(angle, h);
    const P = (x, y, z) => Q(dx + scale * x, scale * y, z);
    const ridge = (p, w = 3.1, height = 9, base = 2.8) => line(P, p, w, height, 1, 1.18, base);
    const rim = (p, w = 3.9, height = 6) => line(P, p, w, height, 1, 1.14, -1.2);
    const jewel = (x, y, z, rx, ry, rz, tint = 1.09) => round(P, x, y, z, rx, ry, rz, tint, 7, 4);
    ring(P, 0, 89, 47, 48, 5, 6.8, 23);
    const cascade = [[-32, 77], [-39, 66], [-39, 42], [-44, 20], [-43, -18],
      [-52, -44], [-59, -72], [-41, -80], [-21, -86], [4, -90],
      [36, -83], [54, -73], [49, -46], [39, -21], [44, 11], [38, 44], [34, 68],
      [19, 82], [9, 85], [-11, 86], [-22, 84]];
    medal(P, cascade, 0, -26, [[0, -8], [1, -1, .65], [.94, 4.1, 1.08], [.62, 6.5, .98], [0, 7, .93]]);
    // The flat nimbus and circlet slightly overlap at the hairline.
    jewel(0, 62, 4, 11, 17, 5, .87);
    round(P, 0, 87, 4.5, 17.7, 21.4, 9.7, 1.07, 10, 5);
    jewel(0, 108, 3.8, 19, 10, 8, .8);
    jewel(0, 119, 4.4, 9.1, 8.6, 7.9);
    for (const s of signs) {
      jewel(s * 15.8, 83, 4, 4.3, 11.5, 5.2);
      ridge([[20 * s, 97], [11 * s, 102], [5 * s, 103], [0, 107]], 3.7, 14, 5.8);
      ridge([[s * 3, 88], [s * 8, 90], [s * 13, 89]], 1.8, 14.6, 9.8);
      ridge([[1 * s, 64], [14 * s, 53], [28 * s, 47], [35 * s, 38]], 3.9, 9.6);
      ridge([[s * 27, 44], [s * 15, 37], [s * 8, 25], [s * 3, 19]], 2.9, 10.6);
      ridge([[12 * s, 11], [18 * s, -12], [21 * s, -29], [32 * s, -54], [48 * s, -77]], 3.4, 10);
      ridge([[s * 24, 8], [s * 28, -14], [s * 36, -40], [s * 49, -61]], 2.65, 8.7);
      ridge([[s * 10, -27], [s * 14, -43], [s * 24, -63], [s * 38, -82],
        [s * 34, -91], [s * 20, -97], [s * 12, -97]], 3.5, 9.5);
      ridge([[s * 4, -53], [s * 7, -65], [s * 16, -82], [s * 24, -88]], 2.8, 9.1);
      rim([[s * 37, 47], [s * 46, 36], [s * 53, 14], [s * 62, -13],
        [s * 74, -32], [s * 65, -32], [s * 48, -25], [s * 37, -14]], 4.4, 7.5);
      rim([[s * 35, 31], [s * 43, 8], [s * 52, -12], [s * 61, -23]], 3.1, 6.8);
      rim([[s * 46, -58], [s * 57, -69], [s * 63, -84], [s * 58, -98],
        [s * 46, -102], [s * 41, -109]], 4.2, 6.7);
      // Raised, tapering foot of the image and its folded lobes.
      rim([[s * 11, -106], [s * 22, -114], [s * 40, -117], [s * 55, -115],
        [s * 66, -119], [s * 73, -126], [s * 72, -135], [s * 62, -137], [s * 43, -132],
        [s * 26, -134], [s * 3, -135]], 4.8, 6.4);
      rim([[s * 2, -133], [s * 14, -121], [s * 25, -120], [s * 33, -127]], 3.4, 5.8);
      rim([[s * 2, -129], [s * 4, -110], [s * 14, -102]], 3.1, 7.2);
    }
    ridge([[0, 87], [-1, 82], [2, 80]], 2.5, 16.2, 12.1);
    ridge([[-4, 77], [0, 76], [4, 77]], 1.8, 14, 11.6);
    ridge([[-9, 48], [-6, 24], [-4, -8], [-8, -28], [-18, -51], [-36, -68]], 2.9, 10.4);
    ridge([[4, 26], [3, 0], [-1, -24], [2, -43], [-3, -64], [-17, -85]], 3.75, 10.7);
    ridge([[-36, 11], [-23, 3], [-10, 8], [-4, 21], [0, 35]], 5.4, 11.7);
    ridge([[35, 15], [23, 9], [15, 13], [10, 23], [6, 33]], 5.2, 11.5);
    if (outside) {
      const s = outside;
      rim([[s * 21, 40], [s * 37, 52], [s * 49, 71], [s * 62, 79],
        [s * 74, 82], [s * 84, 75], [s * 81, 65], [s * 68, 62], [s * 58, 57], [s * 47, 38], [s * 36, 24]], 4.3, 7.8);
    }
  }

  function guardian(angle, s) {
    const P = panel(angle, 1572);
    const arc = (p, w = 4, h = 7, z = -1) => line(P, p.map(([x, y]) => [s * x, y]), w, h, 1, 1.14, z);
    const disk = (x, y, z, rx, ry, rz, f = .98) => round(P, x * s, y, z, rx, ry, rz, f, 8, 5);
    // Separated feet, flared skirt and a broad shoulder piece.
    for (const k of signs) {
      arc([[17 * k, -68], [16 * k, -86], [24 * k, -95], [40 * k, -100],
        [46 * k, -112], [32 * k, -111], [9 * k, -104], [6 * k, -93], [4 * k, -79]], 6.3, 8.3);
      arc([[17 * k, -98], [29 * k, -103], [38 * k, -104]], 3.6, 6.2);
      arc([[18 * k, -5], [33 * k, -27], [46 * k, -50], [64 * k, -64],
        [52 * k, -72], [29 * k, -74], [8 * k, -66], [1 * k, -62]], 5.9, 8.9);
      arc([[41 * k, -51], [38 * k, -62], [26 * k, -65], [16 * k, -61]], 3.6, 6.1);
      arc([[4 * k, 67], [24 * k, 68], [40 * k, 63], [50 * k, 54], [54 * k, 42]], 5.5, 8.7);
      arc([[7 * k, 76], [14 * k, 65], [24 * k, 57], [41 * k, 52]], 3.7, 8);
    }
    disk(0, 22, 0, 41, 55, 9, .94);
    disk(0, -33, 0, 27, 38, 8, .87);
    arc([[-37, 43], [-26, 36], [-18, 19], [0, 10], [14, 18], [27, 35], [40, 41]], 4.8, 11.2, 3.2);
    arc([[-33, -2], [-16, -5], [5, -7], [23, -4], [32, -1]], 5.6, 11, 1.5);
    arc([[-18, -12], [-13, -24], [-21, -36], [-22, -53], [-5, -61], [14, -54],
      [19, -41], [12, -30], [10, -16]], 4.2, 10.2, 2.6);
    for (let j = 0; j < 4; j++) arc([[-10, -21 - j * 8], [0, -24 - j * 8], [10, -20 - j * 8]], 2.7, 9.5, 4.9);
    disk(0, 39, 9, 11, 12, 5, 1.16);
    disk(-3, 91, 4, 22, 24, 11, 1.06);
    disk(-2, 112, 1, 24, 13, 9, .84);
    arc([[-32, 86], [-32, 99], [-23, 112], [-22, 122], [-21, 131], [-13, 132],
      [-2, 122], [6, 129], [13, 134], [20, 130], [16, 115], [24, 107], [29, 89]], 5.1, 8.7);
    arc([[-22, 102], [-9, 105], [7, 105], [20, 99]], 4.8, 14, 5);
    arc([[-16, 97], [-4, 93], [6, 95], [14, 97]], 3.8, 15.5, 9.7);
    arc([[-12, 84], [-2, 81], [8, 84]], 2.5, 15, 8.4);
    // Swept sash and arms folded across the breast.
    arc([[-33, 57], [-53, 49], [-64, 39], [-59, 27], [-39, 29], [-16, 38], [14, 59]], 6.4, 13);
    arc([[-49, 43], [-59, 59], [-72, 66], [-78, 75], [-73, 81], [-64, 78], [-58, 69], [-41, 58]], 4, 6);
    arc([[-49, 33], [-39, 18], [-47, 8], [-61, -3], [-75, -11], [-82, -20],
      [-74, -27], [-60, -25], [-47, -16], [-35, -5], [-29, 17]], 5.5, 7.2);
    arc([[36, 52], [54, 48], [63, 44], [65, 35], [56, 30], [38, 28], [24, 36], [12, 51]], 6.7, 11.8);
    arc([[34, 56], [47, 66], [54, 83], [67, 98], [77, 96], [80, 86],
      [75, 82], [69, 86], [66, 76], [62, 61], [51, 40]], 4.8, 7.2);
    disk(9, 54, 11, 8, 10, 5, 1.12);
    disk(-32, 37, 7, 9, 8, 5, 1.05);
  }

  for (let i = 0; i < 4; i++) {
    const a = i * 90;
    if (i % 2 === 0) {
      robe(a, -91, 1561, .851, -1);
      robe(a, 91, 1561, .85, 1);
      robe(a, 0, 1576, 1.039);
    } else robe(a, 0, 1578, .979);
    guardian(a + 33, i % 2 ? -1 : 1);
    robe(a + 62, 0, 1572, 1, i % 2 ? -1 : 1);
  }


  // Raised scars passing over the relief. Their origin is left open. The
  // large lateral trace is visible in the archival and modern images.
  const band = panel(0, 1364);
  function scar() {
    const body = [];
    for (let i = 0; i <= 59; i++) {
      const x = 17.1 * i - 425, y = -3 + 2.4 * sin(1.1 * i) - .8 * cos(1.63 * i);
      const k = 25 + 3 * cos(.45 * i), z = 17 + 2 * sin(.22 * i);
      body.push([[-k, -2, .5], [-k + 3, z - 5, .85], [-k + 8, z, 1.04],
        [k - 7, z + 1, .97], [k, z - 5, .94], [k + 1, -2, .6]]
        .reverse().map(([v, d, c]) => vert(band(x, y + v, d), -c)));
    }
    body.unshift([vert(band(-425, 0, 7), -.79)]);
    body.push([vert(band(583.9, 0, 8), -.81)]);
    loft(body);
    // Irregular lugs, measured against the large striking disc below.
    const masses = [[-358, 2, 78, 51, .19], [-128, 3, 76, 65, -.25], [48, 14, 66, 56, -.04],
      [133, 5, 97, 60, -.31], [333, -10, 95, 69, -.19], [551, -4, 49, 56, -.33]];
    for (let k = 0; k < masses.length; k++) {
      const [x, y, w, h, a] = masses[k];
      const q = circle(24, t => {
        const r = 1 + .13 * sin(t * 3 + k) + .065 * cos(t * 7 - k) + .08 * cos(t * 5 + k);
        const u = w * r * Math.sign(cos(t)) * abs(cos(t)) ** .82;
        const v = h * r * Math.sign(sin(t)) * abs(sin(t)) ** .82;
        return [u * cos(a) - v * sin(a), v * cos(a) + u * sin(a)];
      });
      const rows = [[0, -13, .42], [1, -2, .51], [1, 10, .82], [.97, 23, 1.07],
        [.86, 30, 1.13], [.61, 31, .98], [.42, 30, .91], [.23, k === 4 ? 22 : 33, .88],
        [0, k === 4 ? 20 : 34, .82]];
      loft(rows.map(([s, d, c], j) => s ? q.map(([u, v], i) => {
        const bump = 1.8 * sin(v * s * .136 + k) + 2.1 * cos(u * s * .111 + k)
          + 1.52 * sin((v - u) * s * .18 + k + 1.62) + (j < 4 ? 1.2 * cos(i * 3.34) : 0);
        return vert(band(x + u * s, y + v * s, d + bump), -c * (1 + .023 * bump));
      }) : [vert(band(x, y, d), -c)]));
    }
    line(band, [[260, 2], [286, 28], [311, 35], [328, 36], [350, 26], [371, 20], [388, 7]], 9, 41, 2, -1.08, 20);
    line(band, [[294, 41], [318, 18], [342, 9], [360, -9], [386, -30]], 8, 38, 2, -.92, 19);
  }
  scar();
  function seam(t, y0, y1, w, d, phase) {
    const m = Math.ceil((y1 - y0) / 14), p = [];
    for (let i = 0; i <= m; i++) p.push([3 * sin(i * .34 + phase) + 1.6 * cos(i * 3.7 + phase),
      i * (y1 - y0) / m, .86 + .14 * sin(i * 2.78)]);
    line(panel(t, y0), p, w, d, 1, .93);
  }
  for (const a of [4, 43, 134, 222, 312]) {
    seam(a, 1784, 2004, 6, 6, a);
    seam(a + .3, 1437, 1730, 4.1, 3.9, a);
    const P = panel(a, 1810);
    const p = [[4, 89], [10, 57], [25, 35], [41, 23], [60, 17]];
    for (let i = 1; i <= 14; i++) p.push([60 + 21 * i, 18 + 1.7 * sin(i * 2.3 + a)]);
    line(P, p, 4.2, 5.2);
  }
  seam(63, 21, 311, 3.7, 4.7, 6.2);
  seam(63, 345, 645, 2.9, 2.8, 1.2);
  seam(63, 678, 975, 2.9, 3.1, 1.1);


  // The suspension loop is genuinely open. Continuous sections carry the
  // weight of the casting. Separate ridges model paired scales and whiskers.
  const world = (x, y, z) => [x, y, z];
  function tube(P, path, tint = 1, sides = 8, steps = 2) {
    const curve = spline(path, steps);
    const N = curve.length;
    const axis = new T.Vector3(), u = axis.clone(), v = axis.clone(), A = axis.clone(), B = axis.clone();
    const rows = [];
    for (let i = 0; i < N; i++) {
      const [x, y, z, size] = curve[i], a = curve[max(0, i - 1)], b = curve[min(i + 1, N - 1)];
      if ((i === 0 || i === N - 1) && size === 0) {
        rows.push([vert(P(x, y, z), tint)]);
        continue;
      }
      A.set(x - a[0], y - a[1], z - a[2]);
      B.set(b[0] - x, b[1] - y, b[2] - z);
      const length = A.length() + B.length();
      axis.copy(A.normalize()).add(B.normalize()).normalize();
      if (!u.lengthSq()) {
        if (abs(axis.x) < .67) u.set(1, 0, 0);
        else u.set(0, 1, 0);
      }
      v.crossVectors(axis, u).normalize();
      u.crossVectors(v, axis);
      const bend = 2 - 2 * A.dot(B);
      const r = i && i < N - 1 && bend > 1e-6
        ? min(size, .407 * length / sqrt(bend)) : size;
      if (!i) rows.push([vert(P(x, y, z), tint)]);
      rows.push(circle(sides, t => {
        const l = r * cos(t), h = r * sin(t);
        return vert(P(x + u.x * l + v.x * h, y + u.y * l + v.y * h, z + u.z * l + v.z * h), tint);
      }));
      if (i === N - 1) rows.push([vert(P(x, y, z), tint)]);
    }
    loft(rows);
  }
  function muzzle(P, points, count = 15) {
    const s = spline(points, 2);
    loft(s.map(([z, y, a, b, c]) => a ? circle(count, t => vert(P(a * cos(t), y + b * sin(t), z),
      c * (1 - .19 * max(0, -sin(t))))) : [vert(P(0, y, z), c)]));
  }

  const arch = [[-31, 1989, 216, 74], [-23, 2080, 238, 69], [-25, 2183, 229, 68],
    [-24, 2294, 227, 64], [-11, 2371, 201, 60], [2, 2430, 157, 59],
    [9, 2467, 84, 57], [0, 2482.497, 0, 58], [-9, 2467, -84, 57],
    [-2, 2430, -157, 59], [11, 2371, -201, 60], [24, 2294, -227, 64],
    [25, 2183, -229, 68], [23, 2080, -238, 69], [31, 1989, -216, 74]];
  tube(world, arch, .87, 17, 3);


  // Follow the slight twist of the arch. Keep every scale anchored to
  // its support and leave a clear bore through the loop.
  const course = spline(arch, 6);
  function scalePoint(s, t, theta, r, sink = 1.5) {
    const k = Math.floor(t * 6), f = t * 6 - k;
    const u = course[k], v = course[k + 1];
    const y = u[1] + f * (v[1] - u[1]), z = u[2] + f * (v[2] - u[2]);
    const x = u[0] + f * (v[0] - u[0]), a = u[3] + f * (v[3] - u[3]) - sink;
    const dy = (1 - f) * (v[1] - course[k - 1][1]) + f * (course[k + 2][1] - u[1]);
    const dz = (1 - f) * (v[2] - course[k - 1][2]) + f * (course[k + 2][2] - u[2]);
    const h = a * sin(theta) / hypot(dy, dz);
    return [x + s * a * cos(theta), y - h * dz, z + h * dy, r];
  }
  for (const s of signs) {
    for (const k of signs) {
      const row = [];
      for (let i = 0; i <= 44; i++) {
        const u = 1.9 + 10.2 * i / 44;
        row.push(scalePoint(s, u, k * (1.05 + .09 * sin(u * 1.4)), i === 0 || i === 44 ? 0 : 6.1));
      }
      tube(world, row, .99, 6, 1);
    }
    for (let i = 0; i < 21; i++) {
      const centre = 2.43 + i * .447;
      for (let j = -1; j <= 1; j++) {
        const stroke = [];
        for (let k = 0; k <= 6; k++) {
          const u = k / 3 - 1, offset = u * .335 + j * .65;
          const dx = .33 * (1 - u * u) - (j === 0 ? .18 : 0);
          stroke.push([dx * (i < 10 ? 80 : -80), offset * 59, k === 0 || k === 6 ? .6 : 1]);
        }
        line((x, y, z) => {
          const t = centre + x / 80;
          return scalePoint(s, t, s * y / 59 + .076 * sin(t * .99), 0, -z);
        }, stroke, 4.72, 3.35, 1, 1.05, -3.9);
      }
    }
  }

  function dragon(s) {
    const F = (x, y, z) => [s * (.985 * x - .172 * z), y, s * (.172 * x + .985 * z)];
    const bead = (x, y, z, rx, ry, rz, c = 1, n = 9, m = 5) => round(F, x, y, z, rx, ry, rz, c, n, m);
    const stem = (p, c = 1, n = 7, d = 2) => tube(F, p, c, n, d);
    // The belly rises from the shoulder into the underside of the jaw.
    stem([[0, 1991, 239, 64], [0, 2041, 255, 61], [0, 2092, 274, 53],
      [0, 2141, 273, 47], [0, 2181, 267, 54], [0, 2260, 244, 58]], .89, 14);
    for (let i = 0; i < 6; i++) {
      const y = 2025 + i * 19.6, z = 309 + 13 * sin(.49 * i), a = 54 - i * 2.2;
      stem([[-a, y + 4, z - 27, 2], [-.76 * a, y + 3, z - 10, 4],
        [0, y, z + 5, 4.6], [.76 * a, y + 3, z - 10, 4], [a, y + 4, z - 27, 2]], 1.04, 6);
    }

    // A deep upper jaw, a separate lower jaw and a dark receding palate.
    muzzle(F, [[205, 2229, 0, 0, .78], [220, 2231, 46, 47, .85],
      [254, 2238, 69, 65, .94], [291, 2241, 72, 61, .93],
      [314, 2236, 63, 52, .91], [333, 2223, 51, 42, .91],
      [354, 2209, 47, 30, 1], [377, 2205, 53, 27, .99],
      [393, 2205, 45, 22, .98], [399, 2204, 25, 15, 1.08], [402, 2202, 0, 0, 1.04]], 18);
    muzzle(F, [[247, 2164, 0, 0, .61], [270, 2164, 47, 28, .71],
      [300, 2149, 46, 24, .78], [337, 2138, 40, 18, .9],
      [369, 2142, 37, 15, .97], [384, 2147, 31, 11, 1.08], [392, 2148, 0, 0, 1.03]]);
    bead(0, 2179, 299, 40, 34, 27, .36);
    bead(0, 2161, 336, 29, 9, 40, .77);
    bead(0, 2222, 359, 22, 26, 29, 1);
    stem([[0, 2222, 392, 6.3], [0, 2237, 372, 7],
      [0, 2249, 351, 7.4], [0, 2268, 330, 8.6], [0, 2279, 306, 5]], 1.12);
    for (const k of signs) {
      const stroke = (path, c = 1.04, n = 7, d = 2) =>
        stem(path.map(([x, y, z, r]) => [k * x, y, z, r]), c, n, d);
      const lobe = (x, y, z, a, b, d, c = 1, n, m) => bead(k * x, y, z, a, b, d, c, n, m);
      // Eye socket, eyelid and cast pupil beneath the long arched brow.
      lobe(46, 2242, 326, 27.5, 28, 17.6, .65, 10, 6);
      lobe(46, 2243, 337, 19, 20, 16, 1.13, 10, 6);
      lobe(49, 2243, 350, 10, 11.5, 6, .67);
      lobe(51, 2243, 355, 4, 5.7, 2.4, .49, 8, 4);
      stroke([[23, 2246, 336, 5], [32, 2260, 341, 5.4], [49, 2265, 342, 6.8],
        [66, 2258, 334, 5.2], [75, 2246, 317, 2.1]], 1.09);
      stroke([[24, 2236, 340, 3.5], [33, 2224, 341, 5], [47, 2221, 340, 4.6],
        [62, 2225, 336, 4.4], [71, 2236, 325, 3]], 1.11);
      stroke([[7, 2254, 342, 5], [25, 2274, 334, 9.3], [47, 2277, 333, 10.2],
        [74, 2268, 306, 9.3], [85, 2275, 285, 7.9], [87, 2298, 271, 0]], 1.07, 8, 2);
      stroke([[12, 2277, 323, 4], [28, 2288, 316, 5], [42, 2291, 302, 4.6],
        [56, 2285, 281, 2]], 1.12, 6);

      // A pair of hollow-looking nostrils, folded lip and teeth.
      lobe(27, 2220, 382, 21, 15.6, 17, 1.04);
      lobe(25, 2223, 395, 11.6, 7.4, 5, .38);
      stroke([[11, 2221, 396, 3.4], [17, 2229, 397, 4.2], [28, 2232, 395, 4.4],
        [38, 2225, 394, 4.2], [40, 2220, 392, 2]], 1.12, 6);
      stroke([[0, 2188, 395, 5], [20, 2185, 393, 6.2], [38, 2188, 388, 6.4],
        [52, 2191, 360, 6], [59, 2198, 326, 5], [69, 2208, 303, 2.2]], 1.11);
      stroke([[3, 2155, 387, 4.1], [23, 2155, 379, 5], [40, 2158, 350, 5.4],
        [48, 2166, 317, 5.1], [52, 2175, 291, 2.6]], .94);
      for (const [x, z, h] of [[8, 382, 14], [22, 377, 13], [37, 367, 24], [31, 352, 14]]) {
        stroke([[x, 2193, z, 6.5], [x + 1, 2180, z + 1, 5.9], [x + 2, 2185 - h, z - 2, 0]], 1.17, 7, 1);
      }
      stroke([[16, 2151, 377, 5.3], [17, 2159, 375, 4.5], [19, 2168, 375, 0]], 1.12, 6);
      // Rolled whiskers, with the free ends turning back on themselves.
      stroke([[41, 2206, 363, 11], [62, 2201, 378, 8.3], [80, 2187, 381, 7.8],
        [89, 2163, 376, 6.4], [85, 2138, 377, 6.2], [65, 2126, 386, 5.9],
        [45, 2129, 394, 5.6], [34, 2141, 398, 4.6], [38, 2151, 396, 3.9], [50, 2151, 392, 0]], 1.08, 7, 3);
      stroke([[24, 2139, 352, 9], [27, 2119, 347, 7], [25, 2102, 337, 6.2],
        [18, 2088, 336, 0]], 1.01);
      stroke([[56, 2224, 324, 8], [70, 2217, 300, 8.4], [76, 2224, 271, 10],
        [82, 2241, 252, 2]], .98);
      // Swept ears, separate tines and fine ridges at the horn roots.
      stroke([[51, 2257, 268, 23], [75, 2278, 251, 20], [93, 2300, 219, 14],
        [110, 2325, 205, 0]], 1, 10);
      stroke([[67, 2262, 266, 8], [88, 2293, 236, 7], [100, 2310, 212, 0]], .71);
      stroke([[36, 2269, 262, 21], [54, 2303, 254, 20], [81, 2345, 237, 17],
        [91, 2392, 219, 14], [88, 2437, 202, 10], [78, 2462, 196, 0]], 1.06, 9, 2);
      stroke([[81, 2341, 237, 13], [89, 2368, 225, 11],
        [98, 2388, 203, 7.5], [111, 2404, 183, 0]], .98);
      stroke([[91, 2393, 220, 8], [92, 2413, 218, 8],
        [100, 2427, 218, 6.3], [106, 2450, 215, 0]], 1.07);
      stroke([[41, 2288, 273, 4.1], [59, 2318, 263, 5.1], [74, 2345, 249, 4.5],
        [86, 2374, 238, 0]], 1.14, 6);
      for (let j = 0; j < 4; j++) {
        const y = 2241 - j * 25;
        stroke([[47, y + 25, 270, 16], [62, y + 9, 255, 16 - j],
          [76, y + 6, 237 - j * 6, 13.5 - j], [88, y + 17, 216 - j * 7, 9.5 - j],
          [94, y + 31, 210 - j * 11, 0]], 1, 7);
      }
    }
    stem([[0, 2135, 375, 9], [0, 2114, 366, 9], [0, 2098, 348, 7],
      [0, 2074, 333, 4.9], [0, 2056, 338, 0]], 1.06);

    // Spread claws grip the curved crown. Work down from each knuckle
    // to the measured dome instead of placing the claws on a flat ring.
    function shoulder(x, z) {
      const r = hypot(x, z);
      let i = profile.length - 1;
      while (i > 0 && profile[i - 1][0] < r) i--;
      const [a, y] = profile[i - 1], [b, h] = profile[i];
      return y + (h - y) * (a - r) / (a - b);
    }
    function claw(k, x, z, direction) {
      const y = shoulder(x, z);
      bead(x, y + 39, z, 33, 31, 36, .89, 9, 5);
      for (let j = -1; j <= 1; j++) {
        const tx = k * (x * k + 28 * sin(direction + j * .89));
        const tz = z + 28 * cos(direction + j * .89);
        const a = direction + .75 * j, vx = k * sin(a), vz = cos(a);
        const where = (r, lift, w) => {
          const u = tx + vx * r, v = tz + vz * r;
          return [u, shoulder(u, v) + lift, v, w];
        };
        stem([where(-19, 41, 15), where(4, 48, 13), where(16, 42, 12),
          where(24, 25, 9), where(27, 8, 6), where(24, -3, 0)], 1.04, 6);
        stem([where(-11, 51, 3.4), where(1, 59, 4), where(11, 57, 3.3), where(19, 49, 0)], 1.12, 5);
      }
      stem([[x - k * 12, y + 45, z, 15], [x - k * 33, y + 39, z - 10, 13],
        [x - k * 41, y + 20, z - 21, 8.4], [x - k * 41, y - 3, z - 22, 0]], .99, 7);
    }
    for (const k of signs) {
      const hand = k > 0 ? 153 : 123;
      const z = k > 0 ? 229 : 256;
      const y = shoulder(hand, z);
      const leg = (p, c, n, d) => stem(p.map(([x, h, b, r]) => [x * k, h, b, r]), c, n, d);
      leg([[36, 2142, 247, 30], [62, 2115, 257, 27], [91, 2084, 247, 23],
        [hand - 23, 2081, z + 8, 22], [hand, y + 77, z + 1, 20],
        [hand, y + 41, z, 22]], .95, 9, 2);
      leg([[43, 2158, 254, 10], [68, 2124, 277, 8.1], [96, 2091, 266, 6.4],
        [hand - 20, 2087, z + 27, 5.9], [hand + 12, 2091, z + 19, 0]], 1.16, 7);
      leg([[50, 2132, 274, 7.4], [61, 2110, 282, 6.4], [82, 2086, 272, 4.6],
        [102, 2068, 260, 0]], .99, 6);
      leg([[hand - 16, y + 66, z + 10, 7], [hand - 8, y + 76, z + 19, 6],
        [hand + 7, y + 77, z + 18, 6], [hand + 19, y + 67, z + 4, 4]], 1.09, 6);
      leg([[hand - 6, y + 65, z, 17], [hand + 18, y + 88, z - 10, 14],
        [hand + 24, y + 109, z - 13, 9], [hand + 18, y + 123, z - 12, 0]], .93, 8);
      claw(k, hand * k, z, k > 0 ? .18 : .63);
    }
    // A folded side limb braces the loop. The visible bend and the curling
    // ridge above it are reconstructed in the round on both sides.
    stem([[46, 2260, 210, 35], [92, 2226, 184, 31], [120, 2182, 136, 25],
      [139, 2158, 92, 26], [128, 2136, 67, 23], [104, 2097, 88, 21], [113, 2060, 95, 22]], .84, 9, 2);
    stem([[77, 2262, 206, 5], [101, 2230, 194, 7], [124, 2197, 160, 5.1],
      [144, 2180, 113, 3.8], [159, 2158, 91, 0]], 1.08, 6);
    bead(135, 2158, 90, 31, 32, 30, .95);
    stem([[131, 2144, 96, 8.2], [150, 2176, 98, 8.9], [146, 2207, 84, 6.8],
      [129, 2231, 72, 0]], 1, 6);
    claw(1, 113, 95, 1.98);

  }
  dragon(1);
  dragon(-1);

  // Shading of a pitted, oxidised bronze surface under a broad key and
  // cool fill. All mottling is procedural and stays fixed to the casting.
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('tint', new T.Float32BufferAttribute(tone, 1));
  geometry.setIndex(indices);
  // Angle weighting keeps narrow raised edges from inheriting the normal
  // of an adjacent broad face. Smooth the seams of the closed mouldings.
  const normal = new Float32Array(xyz.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i], b = 3 * indices[i + 1], d = 3 * indices[i + 2];
    const ux = xyz[b] - xyz[a], uy = xyz[b + 1] - xyz[a + 1], uz = xyz[b + 2] - xyz[a + 2];
    const vx = xyz[d] - xyz[a], vy = xyz[d + 1] - xyz[a + 1], vz = xyz[d + 2] - xyz[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = sqrt(nx * nx + ny * ny + nz * nz);
    nx /= len;
    ny /= len;
    nz /= len;
    const dot = ux * vx + uy * vy + uz * vz;
    const alpha = atan2(len, dot), beta = atan2(len, ux * ux + uy * uy + uz * uz - dot);
    for (let j = 0; j < 3; j++) {
      const t = j ? (j === 1 ? beta : PI - alpha - beta) : alpha;
      const k = j ? (j === 1 ? b : d) : a;
      normal[k] += t * nx;
      normal[k + 1] += t * ny;
      normal[k + 2] += t * nz;
    }
  }
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geometry.normalizeNormals();
  const material = new T.ShaderMaterial({
    vertexShader: `
      attribute float tint;
      varying vec3 surface;
      varying vec3 objectPoint;
      varying vec3 outward;
      varying float value;
      void main() {
        surface = (modelMatrix * vec4(position, 1.0)).xyz;
        outward = mat3(modelMatrix) * normal;
        objectPoint = position + vec3(0, 1.27, 0);
        value = tint;
        gl_Position = projectionMatrix * viewMatrix * vec4(surface, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 objectPoint;
      varying vec3 outward;
      varying float value;
      // Eight corner values in two vector operations, so that the grain
      // does not stretch into parallel lines on the turning surface.
      vec4 field(vec4 a) {
        a = fract(a * .1031);
        a *= a + 33.33;
        return fract(2.0 * a * a);
      }
      float grit(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec4 cell = vec4(0., 1., 73., 74.) + dot(i,vec3(1., 73., 179.));
        vec4 v = mix(field(cell), field(cell + 179.), f.z);
        vec2 u = mix(v.xz, v.yw, f.x);
        return mix(u.x, u.y, f.y);
      }
      float stripe(float x, float w) {
        return 1.0 - smoothstep(.12 * w, w, abs(x));
      }
      void main() {
        vec3 p = objectPoint;
        vec3 a = p.xyz + .0021 * sin(p.yzx * 23.);
        vec3 b = p.yzx + .0012 * sin(p.zxy * 41.);
        vec3 c = p.zxy + .0002 * sin(p.xyz * 317.);
        float foot = 1000.0 * max(length(dFdx(p)), length(dFdy(p)));
        float close = 1.0 - smoothstep(.6, 2.72, foot);
        float micro = 1.0 - smoothstep(.18, .91, foot);
        float base = grit(a * 4.6);
        float cloud = grit(b * 15.4 + base * .72);
        float metal = grit(c * 48.3 + cloud);
        float middle = grit(a * 126.6 + 45.87);
        float grain = mix(.5, grit(b * 326.9), .27 + .73 * close);
        float fine = mix(.5, grit(c * 727.7), close);
        float sand = mix(.5, grit(a * 1297.8), micro);
        float pits = smoothstep(.71, .89, .35 * metal + .34 * middle + .31 * grain);
        float spot = .33 * base + .25 * cloud + .18 * middle + .24 * grain;
        float oxide = smoothstep(.676,.85,spot + .1 * fine);
        float fog = .19 * base + .28 * cloud + .24 * metal + .29 * middle;
        float high = smoothstep(1.34, 2.19, p.y);
        float dark = value < 0.0 ? 1.0 : 0.0;
        vec3 n = normalize(outward);
        vec3 burr = vec3(middle - .5, grain - .5, fine - .5) * .174;
        burr += vec3(base - .5, metal - .5, cloud - .5) * .084;
        burr += (sand - .5) * vec3(.23, -.25, .148);
        float h = p.y * 1e3;
        float turn = atan(p.x + .00000001, p.z);
        float sector = fract(turn * .63662 + .5) - .5;
        vec2 disc = vec2(sector * 1262., h - 171.5);
        float ring = length(disc);
        float rub = 1.0 - smoothstep(36., 142., ring);
        float mouth = stripe(h - 27.0, 85.);
        float brow = stripe(h - 2018., 67.) * (1. - smoothstep(.23, .39, length(p.xz)));
        float stain = smoothstep(.7, .88, .6 * cloud + .2 * metal + .2 * grain);
        float hue = .54 * base + .23 * cloud + .23 * metal;
        vec3 warm = mix(vec3(.163,.108,.073),vec3(.38,.282,.184),hue);
        warm = mix(warm,vec3(.16,.152,.134),.49 * (1.0 - fog));
        warm = mix(warm,vec3(.088,.121,.103),oxide * .74);
        warm *= 1.0 - .32 * high - .34 * brow - .12 * mouth;
        warm *= 1.0 - .35 * dark;
        warm = mix(warm,vec3(.043,.073,.066),dark * smoothstep(.48,.86,spot));
        warm *= 1.0 - .35 * rub - .26 * stain;
        float sheen = .65 + .15 * rub + .12 * mouth;
        float shine = abs(value);
        float contact = .25 * stripe(ring - 151., 8.);
        float grind = 1.0 + .28 * (middle - .5) + .35 * (grain - .5)
          + .39 * (fine - .5) + .41 * (sand - .5) - .37 * pits;
        vec3 eye = normalize(cameraPosition - surface);
        vec3 light = normalize(vec3(5,8,4));
        vec3 side = normalize(vec3(-.8,.42,.56));
        n = normalize(n + burr * (1.0 - .5 * rub));
        float key = max(0.0, dot(n,light));
        float fill = max(0.0, dot(n,side));
        float diffuse = .182 + .109 * n.y + .79 * key + .197 * fill;
        vec3 r = reflect(-eye,n);
        float rim = pow(1.0 - max(0., dot(n,eye)), 3.);
        float window = stripe(r.x - .26 * r.y + .36, .29) * smoothstep(-.53,.5,r.z);
        float broad = pow(max(0.,dot(r, side)), 9.);
        float spec = .197 * window + .29 * broad + .63 * pow(max(0.,dot(r, light)), 24.);
        spec += .112 * stripe(r.x + .52 * r.z - .16, .121) * smoothstep(-.91, .7, r.y);
        spec += .147 * rim + .084 * stripe(r.y - .46,.147);
        vec3 colour = warm * diffuse * grind;
        colour += vec3(.92,.766,.588) * spec * sheen * grind * (.78 + .22 * grain);
        colour += vec3(.041,.051,.063) * rim;
        float aged = stripe(h - 1364., 172.) * stripe(turn - .09, 1.05);
        colour = mix(colour, colour * vec3(.36,.64,.61), .68 * aged * oxide);
        colour *= (1.0 - .28 * aged - .1 * dark);
        colour *= shine * (.205 + .795 * shine) * (1.0 - contact);
        // Low directional tones at the roots of the mouldings.
        float lip = .14 * stripe(h - 982., 34.) + .13 * stripe(h - 642., 25.)
          + .12 * stripe(h - 307., 26.) + .18 * stripe(h - 1721., 44.)
          + .12 * stripe(h - 1380., 37.);
        colour *= 1.0 - lip;
        // The downward rim gets soft ground bounce. The upper cavity
        // remains dark in the view through the mouth.
        if (h < 1870.) {
          float underside = (1.0 - smoothstep(2.5, 12.0, h)) * smoothstep(.57,.96,-outward.y);
          vec3 bronze = vec3(.077,.052,.033) * grind * (.82 + .33 * fog);
          colour = mix(colour, bronze, .74 * underside);
          float interior = max(0.0, -dot(p.xz, outward.xz));
          colour += warm * (.22 * interior * (1.0 - smoothstep(12., 1750., h)));
        }
        if (h > 1870.) {
          vec2 q = vec2(.985 * p.x + .172 * p.z, .985 * p.z - .172 * p.x);
          q *= q.y < 0.0 ? -1.0 : 1.0;
          float rho = length(q);
          float cap = 2.03 - .246 * pow(rho / .61, 2.97);
          float nearCap = stripe(p.y - cap, .086);
          float shadow = stripe(length(q - vec2(.153,.229)), .12);
          shadow += stripe(length(q - vec2(-.123,.256)), .119);
          shadow += stripe(length(q - vec2(.113,.095)), .126);
          shadow += stripe(length(q - vec2(.0,.244)), .165);
          colour *= 1.0 - nearCap * min(.82, .69 * shadow);
          float pit = stripe(q.x, .051) * stripe(q.y - .344, .091) * stripe(p.y - 2.176, .046);
          float back = stripe(q.x, .121) * stripe(q.y, .243) * stripe(p.y - 2.24, .279);
          colour *= 1.0 - .47 * pit - .4 * back;
        }
        gl_FragColor = vec4(colour, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'bell';
  root.add(mesh);

  const views = [];
  function view(label, note, angle, level, up, length, fov) {
    const a = angle * rad, k = up * rad;
    const y = (level - 1270) * .001;
    const position = [length * cos(k) * sin(a), y + length * sin(k), length * cos(k) * cos(a)];
    views.push({ label, note, position, target: [0, y, 0], fov, mode: 'orbit', hide: [] });
  }
  view(['평양종 전경', 'Pyongyang Bell'], [
    '1726년에 부어 만든 청동종입니다. 둥근 어깨 아래로 몸통이 서서히 넓어지고 세 줄의 띠가 그 가운데를 감쌉니다.',
    'Cast in 1726, this bronze bell flares gently from a rounded shoulder. Three raised bands encircle the middle.'
  ], 26, 1095, 4, 4.66, 41);
  view(['쌍룡 용뉴', 'Twin dragons'], [
    '종을 매다는 고리를 용뉴라고 합니다. 두 용의 등이 맞닿은 자리 아래로 고리 안쪽이 보입니다.',
    'Two dragons form the suspension loop, called a yongnyu. Their backs meet above the opening.'
  ], 60, 2225, 4, 2.84, 14.85);
  view(['용의 수염과 발톱', 'Whiskers and claws'], [
    '입을 벌린 용의 수염이 둥글게 말립니다. 뿔의 갈래와 발톱 끝은 사진에서 보이는 윤곽을 따라 추정했습니다.',
    'Curled whiskers frame the open jaws. The branching horns and claw tips are inferred from their outlines in photographs.'
  ], 6, 2213, 2, 2.9, 12.3);
  view(['광배와 옷자락', 'Halo and drapery'], [
    '관음보살의 머리 뒤로 둥근 광배가 보입니다. 길게 늘어진 옷자락 옆에는 팔을 치켜든 신장상이 서 있습니다.',
    'A round halo frames the head of Avalokiteshvara. Beside the flowing robes stands a guardian with raised arms.'
  ], 11, 1564, 2, 2.42, 18.5);
  view(['팔괘와 구름무늬', 'Trigrams and clouds'], [
    '둥근 테 안에 긴 획과 끊어진 획을 세 줄씩 놓아 괘를 만들었습니다. 괘 사이에는 마름모꼴 구름이 이어집니다.',
    'Each circle contains a trigram of three solid or broken lines. Diamond-shaped clouds alternate with the circles.'
  ], 61.7, 1218, 0, 2.26, 19.7);
  view(['가로로 남은 흔적', 'Marks across the body'], [
    '가로띠 일부를 덮은 울퉁불퉁한 돌출부는 1909년 유리건판 사진에도 같은 자리에 보입니다.',
    'An uneven strip covers part of a raised band. A glass plate from 1909 shows it in the same place.'
  ], 3, 1366, 4, 2.36, 27.6);
  view(['명문 자리', 'Inscription field'], [
    '종의 내력을 새긴 자리입니다. 칸을 나눈 가는 선을 살리고 사진에서 판독하기 어려운 글자는 생략했습니다.',
    'This band records the history of the bell. Fine rules mark the panels. Lettering that cannot be read from the photographs is omitted.'
  ], 28, 583, 3, 2.54, 28);
  view(['당좌와 물결', 'Striking disc and waves'], [
    '둥근 당좌는 종을 치던 자리입니다. 그 옆으로 가느다란 물결이 겹겹이 솟아오릅니다.',
    'The plain round disc marks where the bell was struck. Layers of fine waves rise beside it.'
  ], 21, 246, 2.3, 2.82, 22.6);
  view(['종구와 속벽', 'Mouth and inner wall'], [
    '종 입구의 지름은 약 1.63m입니다. 두꺼운 아랫단에서 안쪽으로 이어지는 곡선과 두께는 추정했습니다.',
    'The mouth measures about 1.63 metres across. The curve and thickness of the inner wall are estimates.'
  ], 135, 244, -67, 3.2, 34.4);
  const caption = [
    '평양 대동문 곁 평양종을 높이 2.54m로 잡아 복원했습니다. 사진에 가린 면의 장식은 추정했습니다.',
    'This reconstruction of the bell beside Taedong Gate in Pyongyang assumes a height of 2.54 metres. Unseen ornament is inferred.'
  ];
  return { root, views, caption };
}
