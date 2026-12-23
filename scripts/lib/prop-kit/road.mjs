// Road and pavement props of public/data/rooftop-props-meta.json. Sizes and shapes are typical Korean street furniture (estimated,
// not surveyed), without makers' marks. Each keeps the ground position, outline and collision box of the model it replaces.
// Arrays are linear colours the night shader looks for (meta.frag): lamps, reflective bands and lit signs keep those exact values.
const STEEL = '#a9b0b5', ZINC = '#b9bfc3', DARK = '#33383d', IRON = '#2d3134', CONC = '#a7a49b', RUBBER = '#26282a';
const BAND = [.91, .93, .97], AMBER = [.78, .45, .01], RETRO = [.97, .96, .49];
const T = Math.PI * 2;

// Hangul for the few words painted on props, as strokes on a unit square: [x, y, w, h] bars, ['o', x, y, r] rings and
// ['/', x0, y0, x1, y1, width] slanted strokes from top to bottom.
const GLYPH = {
  우: [['o', .5, .74, .2], [.06, .38, .88, .1], [.45, .04, .1, .34]],
  체: [[.1, .84, .3, .09], [.02, .66, .46, .09], ['/', .27, .68, .05, .36, .1], ['/', .24, .58, .47, .34, .1], [.5, .5, .14, .09], [.62, .06, .1, .88], [.82, .02, .1, .96]],
  통: [[.22, .88, .58, .08], [.22, .72, .56, .07], [.22, .56, .58, .08], [.22, .56, .09, .4], [.46, .44, .09, .12], [.04, .38, .92, .08], ['o', .5, .17, .15]],
  지: [[.04, .78, .54, .1], ['/', .31, .78, .08, .22, .12], ['/', .33, .56, .54, .22, .11], [.76, .02, .1, .96]],
  하: [[.2, .88, .2, .09], [.04, .72, .52, .09], ['o', .32, .42, .21], [.7, .02, .1, .96], [.8, .46, .17, .1]],
  철: [[.2, .92, .2, .07], [.05, .8, .5, .08], ['/', .3, .8, .08, .48, .11], ['/', .32, .66, .52, .48, .1], [.58, .66, .2, .08], [.76, .44, .1, .54], [.2, .32, .66, .08], [.77, .2, .09, .13], [.2, .16, .66, .08], [.2, .07, .09, .1], [.2, 0, .68, .08]],
  출: [[.4, .94, .2, .06], [.2, .82, .6, .07], ['/', .5, .82, .24, .62, .11], ['/', .52, .74, .76, .62, .1], [.04, .5, .92, .08], [.46, .4, .08, .1], [.16, .31, .68, .07], [.75, .22, .09, .1], [.16, .16, .68, .07], [.16, .07, .09, .1], [.16, 0, .7, .07]],
  구: [[.16, .84, .66, .1], [.72, .5, .1, .36], [.04, .38, .92, .1], [.45, .02, .1, .36]],
};
function word(s, text, x, y, z, h, col, n) {
  const w = h * .96, x0 = x - text.length * w / 2;
  [...text].forEach((ch, i) => { for (const g of GLYPH[ch]) {
    const ox = x0 + i * w + h * .02;
    if (g[0] === 'o') s.disc(ox + g[1] * h * .92, y + g[2] * h, z, g[3] * h, n, col, g[3] * h * .95, g[3] * h * .52);
    else if (g[0] === '/') { const [, a, b, c, d, e] = g, q = e / 2, p = (u, v) => [ox + u * h * .92, y + v * h, z]; s.face([p(a - q, b), p(c - q, d), p(c + q, d), p(a + q, b)], col); }
    else s.plate(ox + (g[0] + g[2] / 2) * h * .92, y + (g[1] + g[3] / 2) * h, z, g[2] * h * .92, g[3] * h, col);
  } });
}
const bolt = (s, x, y, z, r, col, h = r) => s.turn(x, z, [[r, y], [r, y + h]], 6, col, { sharp: true });
const arc = (cx, cy, r, a0, a1, n, f) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return f(cx + Math.cos(a) * r, cy + Math.sin(a) * r); });

function hydrant(s, pick) {
  // rooftops.js paints wear on these two reds (r .42 and .19).
  const RED = [.42, .0144, .0103], DEEP = [.19, .0092, .007], BRASS = '#a98d4f', n = pick(14, 10, 7), m = pick(10, 8, 6);
  s.turn(0, 0, [[.125, -.25], [.125, 0]], pick(8, 6, 5), CONC, { capTop: false });
  s.turn(0, 0, pick(
    [[.168, 0, IRON, 1], [.168, .035, IRON, 1], [.128, .035, DEEP, 1], [.112, .06, DEEP], [.104, .2, RED, 1], [.135, .2, RED, 1], [.135, .232, RED, 1], [.1, .232, RED, 1], [.1, .565, BAND, 1], [.1012, .565, BAND, 1], [.1012, .61, RED, 1], [.132, .61, DEEP, 1], [.132, .632, IRON, 1], [.132, .636, DEEP, 1], [.132, .655, RED, 1], [.112, .655, RED, 1], [.104, .705, RED], [.08, .752, RED], [.044, .784, RED, 1], [.044, .803, BRASS, 1], [.03, .803, BRASS, 1], [.026, .885, BRASS, 1]],
    [[.168, 0, IRON, 1], [.168, .035, IRON, 1], [.12, .035, DEEP, 1], [.104, .2, RED, 1], [.135, .2, RED, 1], [.135, .232, RED, 1], [.1, .232, RED, 1], [.1, .565, BAND, 1], [.1, .61, RED, 1], [.132, .61, DEEP, 1], [.132, .655, RED, 1], [.112, .655, RED, 1], [.104, .705, RED], [.08, .752, RED], [.044, .784, BRASS, 1], [.03, .803, BRASS, 1], [.026, .885, BRASS, 1]],
    [[.168, 0, IRON, 1], [.16, .035, DEEP, 1], [.108, .2, RED, 1], [.1, .565, BAND, 1], [.1, .61, RED, 1], [.132, .61, DEEP, 1], [.12, .655, RED, 1], [.08, .752, RED, 1], [.03, .803, BRASS, 1], [.026, .885, BRASS]]), n, RED);
  const outlet = (yaw, y, r, len, cap) => s.at(0, y, 0, yaw, () => s.at(0, 0, 0, 0, () => {
    s.turn(0, 0, pick([[r, .085], [r, len - .055, RED, 1], [r * 1.28, len - .055, RED, 1], [r * 1.28, len - .04, cap, 1], [r * 1.16, len - .04, cap, 1], [r * 1.16, len - .006, cap, 1], [r * .4, len, cap, 1], [r * .34, len + .022, cap, 1]],
      [[r, .085, RED, 1], [r, len - .05, cap, 1], [r * 1.22, len - .05, cap, 1], [r * 1.16, len, cap, 1], [r * .38, len, cap, 1], [r * .34, len + .022, cap, 1]], [[r, .08, RED, 1], [r * 1.1, len - .05, cap, 1], [r * 1.1, len + .01, cap, 1]]), m, RED);
    if (s.level === 0) for (let k = 0; k < 4; k++) s.at(0, 0, 0, k * T / 4, () => s.box(r * 1.2, len - .036, 0, .014, .026, .018, cap, { skip: 'bl' }));
  }, Math.PI / 2));
  outlet(Math.PI / 2, .47, .046, .199, BRASS); outlet(-Math.PI / 2, .47, .046, .199, BRASS); outlet(0, .43, .064, .202, ZINC);
  if (s.level < 2) {
    for (let k = 0; k < pick(8, 4); k++) { const a = (k + .5) / pick(8, 4) * T; bolt(s, Math.sin(a) * .148, .034, Math.cos(a) * .148, .012, STEEL, .014); if (!s.level) bolt(s, Math.sin(a) * .119, .655, Math.cos(a) * .119, .009, STEEL, .012); }
  }
  if (!s.level) for (const k of [-1, 1]) s.tube([[.196 * k, .418, .0], [.17 * k, .37, .03], [.13 * k, .36, .05], [.098 * k, .4, .04]], .0045, 4, IRON, { caps: false });
}

function postbox(s, pick) {
  const RED = '#bb1a16', DEEP = '#8c100e', n = pick(5, 3, 2), W = .22, y0 = .5, y1 = 1.27, r = .11;
  s.turn(0, 0, [[.1, -.3], [.1, 0]], pick(8, 6, 4), CONC, { capTop: false });
  s.turn(0, 0, s.level < 2 ? [[.15, 0, DARK, 1], [.15, .025, DARK, 1], [.062, .04, DARK, 1], [.055, .47]] : [[.12, 0, DARK, 1], [.055, .04, DARK, 1], [.055, .47]], pick(12, 8, 5), DARK, { capTop: false });
  // Body: one outline with rounded shoulders, front to back.
  const shell = (w, a, b, rr) => [[-w, a], [w, a], ...arc(w - rr, b - rr, rr, 0, Math.PI / 2, n, (x, y) => [x, y]), ...arc(-w + rr, b - rr, rr, Math.PI / 2, Math.PI, n, (x, y) => [x, y])];
  s.box(0, .465, .01, .34, .035, .3, DARK, { skip: s.level === 2 ? 'tb' : 't' });
  s.prism(shell(W, y0, y1, r), -.17, .19, RED);
  if (s.level < 2) { // raised rims at front and back
    const rim = (z0, z1) => { const o = shell(W + .02, y0 - .012, y1 + .01, r + .02), i = shell(W - .006, y0 + .014, y1 - .016, r - .01); o.forEach((p, k) => { const q = o[(k + 1) % o.length], a = i[k], b = i[(k + 1) % o.length]; s.quad([...p, z1], [...q, z1], [...b, z1], [...a, z1], RED); s.quad([...q, z0], [...p, z0], [...a, z0], [...b, z0], RED); s.quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], RED); s.quad([...a, z1], [...b, z1], [...b, z0], [...a, z0], DEEP); }); };
    rim(.165, .206); rim(-.186, -.15);
  } else s.prism(shell(W + .018, y0 - .01, y1 + .01, r), .165, .2, RED, { back: false });
  const F = s.level < 2 ? .1915 : .2015;
  // Two slots, local and elsewhere, under one hood.
  for (const k of [-1, 1]) {
    s.plate(k * .094, 1.075, F, .15, .034, '#150707');
    if (s.level < 2) { s.prism([[k * .094 - .086, 0], [k * .094 + .086, 0], [k * .094 + .086, .012], [k * .094 - .086, .012]].map(([x, y]) => [x, y + 1.098]), .19, .238, DEEP, { back: false }); s.plate(k * .094, 1.025, F, .15, .032, '#e4ded0'); }
    if (!s.level) for (let q = 0; q < 3; q++) s.plate(k * .094 - .035 + q * .035, 1.025, F + .0015, .022, .012, '#5a2320');
  }
  if (s.level < 2) {
    word(s, '우체통', 0, .9, F, .085, '#f0ece2', pick(10, 6));
    s.plate(0, .8, F, .27, .012, '#e9d9b5');
    // Collection door with its card, hinge and lock.
    const d = .665; s.plate(0, d, F, .33, .2, DEEP); s.box(0, d - .092, F + .004, .314, .184, .012, RED, { skip: 'k', bevel: 0 });
    s.plate(-.03, d + .008, F + .0125, .17, .1, '#e7e2d4');
    s.box(.125, d - .02, F + .013, .024, .04, .012, ZINC, { skip: 'k' });
    if (!s.level) { for (let q = 0; q < 4; q++) s.plate(-.03, d + .042 - q * .022, F + .014, .14, q ? .005 : .011, q ? '#6b6a66' : '#a51a16'); for (const y of [-.07, .07]) s.turn(-.166, F + .008, [[.009, d + y - .02], [.009, d + y + .02]], 6, DEEP); }
  } else { s.plate(0, .94, F, .26, .07, '#e2c9c0'); s.plate(-.02, .67, F, .2, .12, '#d3b9b0'); }
}

function bollard(s, pick, x) {
  const G = '#8f9394', n = pick(12, 9, 5);
  s.turn(x, 0, pick([[.072, -.3, RUBBER, 1], [.072, 0, RUBBER, 1], [.094, 0, RUBBER, 1], [.094, .028, RUBBER, 1], [.074, .045, RUBBER, 1], [.074, .07, G, 1], [.068, .07, G, 1], [.066, .56, BAND, 1], [.0675, .56, BAND, 1], [.0675, .625, AMBER, 1], [.0675, .655, BAND, 1], [.0675, .72, G, 1], [.065, .72, G, 1], [.065, .765, RUBBER, 1], [.071, .765, RUBBER, 1], [.071, .79, RUBBER], [.058, .828, RUBBER], [.03, .848, RUBBER]],
    [[.072, -.3, RUBBER, 1], [.094, 0, RUBBER, 1], [.094, .028, RUBBER, 1], [.074, .07, G, 1], [.066, .56, BAND, 1], [.066, .625, AMBER, 1], [.066, .655, BAND, 1], [.066, .72, G, 1], [.065, .765, RUBBER, 1], [.071, .765, RUBBER, 1], [.071, .79, RUBBER], [.05, .835, RUBBER], [.03, .848, RUBBER]],
    [[.09, 0, RUBBER, 1], [.07, .07, G, 1], [.066, .56, BAND, 1], [.066, .625, AMBER, 1], [.066, .655, BAND, 1], [.066, .72, G, 1], [.066, .77, RUBBER, 1], [.04, .848, RUBBER]]), n, G);
}
function bollardFence(s, pick) {
  const F = '#2a2d31', R = '#363a3f';
  for (const x of [-1.42, 1.42]) bollard(s, pick, x);
  for (const x of [-1, 0, 1]) {
    s.box(x, -.3, 0, .058, 1.19, .058, F, { skip: s.level === 2 ? 'bt' : 'b' });
    if (s.level < 2) s.box(x, 0, 0, .13, .016, .13, F, { skip: 'b' });
    s.box(x, .775, 0, .0605, .05, .0605, BAND, { skip: 'tb' });
    if (s.level < 2) s.box(x, .89, 0, .07, .03, .07, F, { bevel: s.level ? 0 : .01 });
    if (!s.level) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bolt(s, x + a * .05, .016, b * .05, .008, STEEL, .01);
  }
  for (const x of [-.5, .5]) {
    for (const [y, h, d] of [[.845, .045, .05], [.14, .035, .036]]) s.box(x, y, 0, .942, h, d, R, { skip: 'lr', bevel: 0 });
    if (s.level < 2) s.box(x, .7, 0, .942, .026, .03, R, { skip: 'lr' });
    const n = pick(8, 7, 4);
    for (let k = 0; k < n; k++) {
      const u = x - .47 + (k + .5) / n * .94;
      if (!s.level) s.tube([[u, .175, 0], [u, .845, 0]], .0095, 6, F, { caps: false }); else s.box(u, .175, 0, .019, .67, .019, F, { skip: 'tb' });
    }
    if (!s.level) for (let k = 0; k < n - 1; k++) s.disc(x - .47 + (k + 1) / n * .94, .785, .0, .032, 8, R, .032, .022), s.at(x - .47 + (k + 1) / n * .94, .785, 0, Math.PI, () => s.disc(0, 0, 0, .032, 8, R, .032, .022));
  }
}

function treeGrate(s, pick) {
  const G = '#3a3f42', E = '#8d8f8a', SOIL = '#3b2f24', o = .72, k = .655;
  const ring = (a, b, y0, y1, col, n = 4) => { const p = (r, i, y) => { const t = (i + .5) / n * T, q = n === 4 ? r * Math.SQRT2 : r; return [Math.sin(t) * q, y, Math.cos(t) * q]; }; for (let i = 0; i < n; i++) { s.quad(p(a, i, y1), p(a, i + 1, y1), p(b, i + 1, y1), p(b, i, y1), col); if (y0 !== y1) { s.quad(p(a, i, y0), p(a, i + 1, y0), p(a, i + 1, y1), p(a, i, y1), col); } } };
  ring(o, k, -.22, .042, E); // granite kerb and its inner wall
  for (const [x, z, yaw] of [[0, -k, 0], [0, k, Math.PI], [-k, 0, Math.PI / 2], [k, 0, -Math.PI / 2]]) s.at(x, 0, z, yaw, () => s.plate(0, .025, 0, 2 * k, .034, E));
  s.face([[-k, .022, k], [k, .022, k], [k, .022, -k], [-k, .022, -k]], SOIL); // just under the iron, so that sloping paving does not show through
  // Cast iron: square frame, rings and spokes over the soil, open for the trunk.
  ring(k, k - .05, .008, .036, G);
  const n = pick(24, 16, 8), rings = pick([[.6, .565], [.52, .485], [.44, .405], [.36, .325], [.28, .235]], [[.6, .56], [.48, .44], [.36, .32], [.28, .235]], [[.56, .5], [.29, .235]]);
  for (const [a, b] of rings) { ring(a, b, .034, .034, G, n); if (s.level < 2) { const p = (r, i, y) => { const t = (i + .5) / n * T; return [Math.sin(t) * r, y, Math.cos(t) * r]; }; for (let i = 0; i < n; i++) s.quad(p(b, i + 1, .01), p(b, i, .01), p(b, i, .034), p(b, i + 1, .034), IRON); } }
  const q = pick(16, 12, 8);
  for (let i = 0; i < q; i++) {
    const t = i / q * T, c = Math.cos(t), d = Math.sin(t), end = Math.min((k - .03) / Math.max(Math.abs(c), Math.abs(d)), .86), w = pick(.013, .014, .022);
    const at = (r, v, y) => [d * r + c * v, y, c * r - d * v];
    s.quad(at(.24, -w, .035), at(end, -w, .035), at(end, w, .035), at(.24, w, .035), G);
    if (!s.level) { s.quad(at(end, -w, .035), at(.24, -w, .035), at(.24, -w, .01), at(end, -w, .01), IRON); s.quad(at(.24, w, .035), at(end, w, .035), at(end, w, .01), at(.24, w, .01), IRON); }
  }
  if (s.level < 2) for (const [a, b] of [[0, 1], [0, -1]]) s.face([[-.006, .0365, b * .24], [-.006, .0365, b * .63], [.006, .0365, b * .63], [.006, .0365, b * .24]].slice()[b > 0 ? 'slice' : 'reverse'](), SOIL); // the joint between the two halves
}

function bikeRack(s, pick) {
  const G = '#8f9a9d', FOOT = '#4b5356', n = pick(10, 7, 4), b = pick(4, 3, 1), H = .83, R = .16, Z = .32;
  for (const x of [-.5, 0, .5]) {
    const top = H - .023, path = [[x, 0, Z], ...arc(Z - R, top - R, R, 0, Math.PI / 2, b, (u, v) => [x, v, u]), ...arc(-Z + R, top - R, R, Math.PI / 2, Math.PI, b, (u, v) => [x, v, u]), [x, 0, -Z]];
    s.tube(path, .023, n, G, { caps: false });
    for (const z of [-Z, Z]) {
      s.tube([[x, .5, z], [x, .57, z]], .0262, n, AMBER, { caps: false });
      s.box(x, 0, z, .115, .012, .115, FOOT, { skip: 'b' });
      s.box(x, -.4, z, .115, .4, .115, CONC, { skip: 'tb' }); // concrete footing: hidden on level ground, meets the pavement on a slope
      if (s.level < 2) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.level ? s.box(x + u * .042, .012, z + v * .042, .014, .009, .014, ZINC, { skip: 'b' }) : bolt(s, x + u * .042, .012, z + v * .042, .0085, ZINC, .01);
    }
    if (s.level < 2) s.tube([[x, .36, Z], [x, .36, -Z]], .013, pick(8, 5), G, { caps: false }); // lock bar
  }
  for (const z of [-Z, Z]) s.box(0, -.03, z, 1.0, .036, .05, FOOT, { skip: 'blr' }); // ground rail that joins the three
}

function parcelLocker(s, pick) {
  const B = '#38464a', L = '#c3c2b4', D = '#1f2526', F = .25, far = s.level === 2;
  s.box(0, 0, 0, 1.36, .1, .56, D, { skip: 'b' });
  s.box(0, .1, -.015, 1.32, 1.65, .53, B, { skip: 'bt' });
  s.beam([[-.29, 1.745], [.29, 1.745], [.29, 1.79], [-.29, 1.849]], -.7, .7, B);
  s.plate(0, 1.7, F + .001, 1.26, .05, '#8fa6a8');
  // Three columns of doors in two sizes. The middle of the last column is the keypad.
  const doors = [];
  for (const [c, rows] of [[0, [.44, .3, .3, .22, .22]], [1, [.44, .3, .3, .22, .22]], [2, [.44, .3]]]) { let y = .125; for (const h of rows) { doors.push([-.43 + c * .43, y, h]); y += h + .012; } }
  for (const [x, y, h] of doors) {
    if (far) { s.plate(x, y + h / 2, F + .003, .405, h - .012, L); continue; }
    s.box(x, y, F + .006, .412, h, .016, L, { skip: 'k', bevel: 0 });
    s.plate(x + .155, y + h / 2, F + .0148, .034, .075, D);
    s.box(x + .155, y + h / 2 - .012, F + .017, .016, .032, .008, ZINC, { skip: 'k' });
    if (!s.level) { s.plate(x - .15, y + h - .035, F + .0148, .05, .022, '#5d6663'); for (const q of [.2, .8]) s.box(x - .207, y + h * q - .02, F + .01, .008, .04, .016, STEEL, { skip: 'k' }); }
  }
  const px = .43;
  s.box(px, .89, F + .006, .412, .765, .02, '#566468', { skip: 'k' });
  s.at(px, 1.39, F + .017, 0, () => {
    s.plate(0, 0, 0, .29, .2, D); s.plate(0, .005, .002, .25, .15, '#3f6c72');
    if (!far) { s.plate(0, .05, .0035, .2, .018, '#c9d6d4'); for (let k = 0; k < 3; k++) s.plate(-.07 + k * .07, -.025, .0035, .052, .05, '#86a3a3'); }
  }, -.12);
  if (!far) {
    s.box(px, 1.14, F + .02, .16, .1, .014, D, { skip: 'k' });
    if (!s.level) for (let i = 0; i < 12; i++) s.plate(px - .045 + i % 3 * .045, 1.218 - (i / 3 | 0) * .021, F + .0275, .03, .013, '#aab0ae');
    s.box(px, 1.06, F + .018, .12, .025, .01, D, { skip: 'k' });
    s.plate(px, .97, F + .0165, .3, .1, '#dcdad0');
  } else { s.plate(px, 1.19, F + .018, .16, .1, D); s.plate(px, .97, F + .018, .3, .1, '#dcdad0'); }
  // Side louvres.
  if (!s.level) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) s.at(k * .661, .3 + i * .035, -.05, k * Math.PI / 2, () => s.plate(0, 0, 0, .22, .014, D));
}

function planter(s, pick) {
  const C = '#a99f8e', C2 = '#978d7c', SOIL = '#4a3828', far = s.level === 2, H = .43;
  const ring = (w, d, e, y) => { const a = w / 2, b = d / 2; return e ? [[-a + e, b], [a - e, b], [a, b - e], [a, -b + e], [a - e, -b], [-a + e, -b], [-a, -b + e], [-a, b - e]].map(([x, z]) => [x, y, z]) : [[-a, b], [a, b], [a, -b], [-a, -b]].map(([x, z]) => [x, y, z]); };
  const e = far ? 0 : .035, loop = (A, B, col) => A.forEach((p, i) => { const j = (i + 1) % A.length; s.quad(p, A[j], B[j], B[i], col); });
  const rings = [[1.16, .46, 0, C2], [1.16, .46, .045, C2], [1.2, .5, .045, C], [1.28, .56, .33, C], [1.34, .62, .345, C], [1.34, .62, .415, C], [1.31, .59, H, C], [1.18, .46, H, C2], [1.15, .43, .355, C2]].filter((_, i) => !far || [0, 3, 4, 5, 7, 8].includes(i)).map(([w, d, y, c], i) => [ring(w, d, e, y), far && !i ? C : c]);
  for (let i = 0; i < rings.length - 1; i++) loop(rings[i][0], rings[i + 1][0], rings[i][1]);
  s.face(rings.at(-1)[0], SOIL);
  if (!far) for (const x of [-.3, .3]) s.quad([x - .24, .1, .2577], [x + .24, .1, .2577], [x + .24, .29, .2762], [x - .24, .29, .2762], C2);
  // Sedge tufts and low flowering plants. Blades are bent strips seen from both sides.
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const GREEN = ['#54702c', '#5f7d33', '#466126', '#6b8439'], BLOOM = ['#d9c44a', '#c9668c', '#e8e2d6'];
  const blade = (x, z, a, len, lean, w, col) => {
    const c = Math.cos(a), d = Math.sin(a), px = -d * w, pz = c * w, top = Math.min(.731, .355 + len);
    const p0 = [x, .355, z], p1 = [x + c * lean * .35, .355 + (top - .355) * .68, z + d * lean * .35], p2 = [Math.max(-.66, Math.min(.66, x + c * lean)), top, Math.max(-.3, Math.min(.3, z + d * lean))];
    const A = [p0[0] - px, p0[1], p0[2] - pz], B = [p0[0] + px, p0[1], p0[2] + pz], C1 = [p1[0] + px, p1[1], p1[2] + pz], D1 = [p1[0] - px, p1[1], p1[2] - pz], up = [c * .3, .9, d * .3];
    if (far) { s.tri(A, B, p2, col, up, up, up); s.tri(B, A, p2, col, up, up, up); return; }
    s.quad(A, B, C1, D1, col, [up, up, up, up]); s.tri(D1, C1, p2, col, up, up, up); s.quad(B, A, D1, C1, col, [up, up, up, up]); s.tri(C1, D1, p2, col, up, up, up);
  };
  const tufts = 5, per = pick(17, 9, 5);
  for (let t = 0; t < tufts; t++) {
    seed = 101 + t * 977;
    const x = -.46 + t * .23, z = (t % 2 ? .05 : -.05);
    for (let k = 0; k < per; k++) { const a = (k + rnd() * .6) / per * T; blade(x + Math.cos(a) * .03, z + Math.sin(a) * .03, a, .2 + .19 * ((k * 7 % 5) / 4), .1 + .09 * rnd(), pick(.008, .011, .02), GREEN[(k + t) % 4]); }
  }
  for (let k = 0; k < pick(12, 8, 4); k++) { // blossoms at the rim
    const x = -.52 + (k + .5) / pick(12, 8, 4) * 1.04, z = k % 2 ? .155 : -.15, r = pick(.036, .042, .055), y = .4 + (k % 3) * .012, c = BLOOM[k % 3];
    const q = Array.from({ length: pick(6, 5, 4) }, (_, i, a) => { const t = i / pick(6, 5, 4) * T; return [x + Math.sin(t) * r, y, z + Math.cos(t) * r]; });
    q.forEach((p, i) => { s.tri(p, q[(i + 1) % q.length], [x, y + r * .6, z], c); if (!far) s.tri(p, [x, .356, z], q[(i + 1) % q.length], GREEN[k % 4]); });
  }
}

function vent(s, pick) {
  const C = '#a7a294', C2 = '#8f8b7e', G = '#5b5f61', D = '#1c1f20', far = s.level === 2;
  s.box(0, -.35, 0, 2.32, .51, 1.04, C2, { skip: 'bt' });
  s.box(0, .16, 0, 2.36, .03, 1.06, C2, { skip: far ? 'b' : 'b', bevel: far ? 0 : .012 });
  for (const x of [-1.07, 1.07]) s.box(x, .19, 0, .16, .53, .96, C, { skip: 'bt' });
  s.box(0, .19, 0, 1.98, .53, .86, D, { skip: 'btlr' });
  // Cover slab with a fall to all sides and a drip groove below.
  s.box(0, .72, 0, 2.42, .06, 1.12, C, { skip: '' });
  s.box(0, .78, 0, 2.42, .07, 1.12, C, { skip: 'b', taper: .1 });
  if (!far) for (const z of [-.52, .52]) s.box(0, .712, z, 2.34, .008, .02, C2, { skip: 't' });
  for (const [z, yaw] of [[.43, 0], [-.43, Math.PI]]) s.at(0, 0, z, yaw, () => {
    const F = .02, frame = (x, w) => { for (const u of [-1, 1]) s.box(x + u * (w / 2 - .02), .205, F, .04, .5, .05, G, { skip: 'bt' }); for (const y of [.205, .665]) s.box(x, y, F, w - .08, .04, .05, G, { skip: 'lr' }); };
    for (const x of [-.495, .495]) {
      frame(x, .97);
      const n = pick(9, 7, 4), step = .42 / n;
      for (let k = 0; k < n; k++) { const y = .245 + k * step; s.quad([x - .445, y, F + .02], [x + .445, y, F + .02], [x + .445, y + step * .5, F - .008], [x - .445, y + step * .5, F - .008], '#6d7376'); if (!far) s.quad([x + .445, y, F + .02], [x - .445, y, F + .02], [x - .445, y - .004, F - .01], [x + .445, y - .004, F - .01], G); }
      if (!s.level) for (const [u, v] of [[-.465, .225], [.465, .225], [-.465, .685], [.465, .685]]) s.disc(x + u, v, F + .0255, .009, 6, ZINC);
    }
    if (!far) { s.plate(-1.07, .52, .051, .09, .13, '#d8d3c4'); s.plate(-1.07, .555, .0525, .07, .025, '#3a5a86'); }
  });
}

function signalBox(s, pick) {
  const B = '#949ea2', B2 = '#a9b2b5', D = '#3f474a', far = s.level === 2, F = .2;
  s.box(0, -.3, 0, .62, .49, .44, CONC, { skip: 'bt' });
  s.box(0, .19, 0, .64, .02, .46, CONC, { skip: 'b' });
  s.box(0, .21, 0, .6, .05, .42, D, { skip: 'bt' });
  s.box(0, .26, 0, .58, 1.03, .4, B, { skip: 'bt' });
  // Rain hood: lip all round, low ridge.
  s.box(0, 1.27, 0, .7, .05, .514, B2, {}); s.box(0, 1.32, 0, .7, .06, .514, B2, { skip: 'b', taper: .07 });
  // Door with rounded edge, louvres, handle, hinges.
  s.box(0, .3, F + .006, .5, .94, .014, B2, { skip: 'k', bevel: 0 });
  const slats = (x, y, w, n, h) => { s.plate(x, y, F + .0135, w + .02, n * h + .02, D); for (let k = 0; k < n; k++) { const v = y - n * h / 2 + k * h; s.quad([x - w / 2, v, F + .026], [x + w / 2, v, F + .026], [x + w / 2, v + h * .7, F + .014], [x - w / 2, v + h * .7, F + .014], B); } };
  slats(0, 1.13, .26, pick(6, 4, 2), pick(.019, .029, .057)); slats(0, .43, .26, pick(6, 4, 2), pick(.019, .029, .057));
  s.plate(-.04, .92, F + .0142, .26, .075, '#e3e2dc'); if (!far) { s.plate(-.04, .937, F + .0156, .2, .014, '#2f5b92'); s.plate(-.04, .912, F + .0156, .16, .009, '#6b7072'); }
  s.at(0, .72, F + .0142, 0, () => { s.tri([-.13, 0, 0], [-.03, 0, 0], [-.08, .088, 0], AMBER); if (!far) { s.tri([-.086, .062, .0014], [-.09, .034, .0014], [-.074, .04, .0014], '#201c10'); s.tri([-.086, .036, .0014], [-.083, .012, .0014], [-.07, .04, .0014], '#201c10'); } });
  if (!far) {
    s.box(.2, .68, F + .02, .034, .13, .018, D, { skip: 'k' }); s.box(.2, .7, F + .036, .014, .085, .014, ZINC, { skip: 'k' });
    for (const y of [.42, .76, 1.1]) s.box(-.256, y, F + .01, .018, .07, .026, D, { skip: 'k' });
    if (!s.level) { for (const x of [-.24, .24]) for (const z of [-.16, .16]) bolt(s, x * 1.24, .2, z * 1.33, .008, ZINC, .02); s.turn(.2, F + .044, [[.008, .665], [.008, .69]], 6, ZINC); }
  }
  // Anti-poster ribs on both sides, hazard band at the foot.
  for (const k of [-1, 1]) if (!far) for (let i = 0; i < pick(7, 5); i++) s.box(k * .2925, .36, -.15 + i * .3 / (pick(7, 5) - 1), .006, .84, .014, D, { skip: 'bt' + (k < 0 ? 'r' : 'l') });
  for (let i = 0; i < 4; i++) s.quad([-.27 + i * .14, .215, .2115], [-.2 + i * .14, .215, .2115], [-.17 + i * .14, .255, .2115], [-.24 + i * .14, .255, .2115], AMBER);
}

// Guide pillar on the pavement: white on dark grey, the scheme Seoul set for its entrance pillars (news.seoul.go.kr/traffic/archives/10258).
// One model stands at every station, so it names none and carries no operator mark. Sizes estimated.
function subwayTotem(s, pick) {
  const S1 = '#b4babd', D = '#25292e', FACE = '#353a40', WHITE = [.85, .91, .97], INK = '#2a3644', PAPER = '#dfe2e2', far = s.level === 2;
  s.box(0, -.35, 0, .42, .36, .3, CONC, { skip: 'bt' });
  s.box(0, 0, 0, .48, .03, .33, IRON, { skip: 'b', bevel: 0 });
  if (s.level < 2) for (const [x, z] of [[-.21, .135], [.21, .135], [.21, -.135], [-.21, -.135]]) s.level ? s.box(x, .03, z, .024, .016, .024, ZINC, { skip: 'b' }) : bolt(s, x, .03, z, .014, ZINC, .018);
  // Slab pillar between two steel edges, set back above a plinth.
  s.box(0, .03, 0, .4, .1, .18, D, { skip: 'b' });
  s.box(0, .13, 0, .32, 3.405, .12, FACE, { skip: 'btlr' });
  for (const x of [-.175, .175]) s.box(x, .13, 0, .03, 3.405, .15, S1, { skip: 'bt', bevel: far ? 0 : .006 });
  // Lit head: train, 지하철, and a steel line under the panel.
  s.box(0, 3.535, 0, .916, .9, .3, D, { bevel: far ? 0 : .02 });
  for (const yaw of [0, Math.PI]) s.at(0, 3.985, 0, yaw, () => {
    const F = .1515;
    s.plate(0, 0, F, .85, .835, FACE, far ? 0 : .02);
    s.at(0, .16, F + .003, 0, () => {
      s.plate(0, .02, 0, .27, .31, WHITE, far ? .03 : .05); s.plate(0, .062, .002, .205, .1, FACE);
      for (const k of [-1, 1]) {
        s.disc(k * .078, -.075, .002, .022, pick(12, 8, 4), FACE);
        s.face([[k * .125 - .015, -.225, 0], [k * .125 + .015, -.225, 0], [k * .05 + .015, -.155, 0], [k * .05 - .015, -.155, 0]], WHITE);
      }
      if (!far) { s.plate(0, .143, .002, .1, .018, FACE); s.plate(0, -.19, 0, .15, .014, WHITE); }
    });
    if (far) s.plate(0, -.235, F + .003, .5, .11, '#a9b0b5'); else word(s, '지하철', 0, -.32, F + .003, .185, WHITE, pick(18, 12));
    // Exit plate and the opening hours and exit list below it.
    s.at(0, -1.445, 0, 0, () => {
      const Z = .0865;
      s.plate(0, .29, Z, .31, .2, AMBER, far ? 0 : .012);
      s.plate(0, -.105, Z, .31, .51, PAPER);
      if (far) { s.plate(0, .29, Z + .0015, .2, .09, INK); s.plate(0, .08, Z + .0015, .25, .06, INK); return; }
      word(s, '출구', 0, .232, Z + .0015, .115, '#17191b', pick(12, 8));
      s.plate(0, .1, Z + .0015, .27, .055, INK); s.plate(-.03, .1, Z + .003, .17, .016, PAPER);
      for (let k = 0; k < 5; k++) { const y = .035 - k * .073; s.plate(-.11, y, Z + .0015, .046, .046, AMBER); s.plate(.03, y + .01, Z + .0015, .18, .015, INK); if (!s.level) s.plate(.008, y - .014, Z + .0015, .136, .008, '#77818c'); }
    });
  });
  s.box(0, 2.13, 0, .37, .84, .17, D, { bevel: far ? 0 : .008 });
}

function shade(s, pick) {
  const N = 8, C = '#2a4570', C2 = '#33517e', HEM = '#e4e6e2', UNDER = '#203658', P = '#6f777c', far = s.level === 2;
  s.turn(0, 0, [[.4, -.35], [.4, 0]], 8, CONC, { capTop: false, phase: T / 16 });
  // Granite drum that weighs the mast down.
  s.turn(0, 0, pick([[.44, 0, '#8b8a86', 1], [.44, .3, '#8b8a86', 1], [.4, .36, '#9a9994', 1]], [[.44, 0, '#8b8a86', 1], [.44, .3, '#8b8a86', 1], [.4, .36, '#9a9994', 1]], [[.44, 0, '#8b8a86', 1], [.42, .36, '#9a9994', 1]]), pick(16, 12, 8), CONC, { phase: T / 16, sharp: false });
  s.turn(0, 0, far ? [[.055, .36], [.04, 2.9]] : [[.12, .36, DARK, 1], [.12, .39, DARK, 1], [.056, .42, P, 1], [.056, 1.05, DARK, 1], [.068, 1.05, DARK, 1], [.068, 1.3, P, 1], [.05, 1.3, P, 1], [.045, 2.62, DARK, 1], [.075, 2.62, DARK, 1], [.075, 2.72, P, 1], [.04, 2.72, P, 1], [.04, 2.95]], pick(12, 8, 5), P, { capTop: false });
  if (!far) { s.tube([[.068, 1.18, 0], [.13, 1.18, 0], [.13, 1.1, 0]], .01, pick(6, 4), ZINC); }
  const p = (r, y, i) => { const t = (i + .5) / N * T; return [Math.sin(t) * r, y, Math.cos(t) * r]; };
  const R = 1.7 / Math.cos(T / 16) * Math.cos(T / 16), rim = 2.4, sag = far ? 0 : .035;
  const cone = (r0, y0, r1, y1, a, b) => { for (let i = 0; i < N; i++) {
    const A = p(r0, y0, i), B = p(r0, y0, i + 1), D = p(r1, y1, i + 1), E = p(r1, y1, i);
    if (far) { s.quad(A, B, D, E, i % 2 ? C2 : C); s.quad(B, A, E, D, UNDER); continue; }
    // Cloth hangs a little between the ribs.
    const M = [(A[0] + B[0]) / 2, y0 + b, (A[2] + B[2]) / 2], K = [(D[0] + E[0]) / 2, y1, (D[2] + E[2]) / 2], Q = [(M[0] + K[0]) / 2, (M[1] + K[1]) / 2 - sag, (M[2] + K[2]) / 2], col = i % 2 ? C2 : C;
    for (const [u, v] of [[A, M], [M, B], [B, D], [D, K], [K, E], [E, A]]) { s.tri(u, v, Q, col); s.tri(v, u, Q, UNDER); }
  } };
  const y = r => 3.0 - (3.0 - rim) * r / R;
  cone(R, rim, .5, y(.5), C, .03);
  cone(.62, y(.62) + .075, .07, 3.045, C, .015);
  s.turn(0, 0, [[.075, 3.03, DARK, 1], [.05, 3.09, DARK, 1]], pick(8, 6, 4), DARK);
  // Valance with a pale hem, seen from both sides.
  for (let i = 0; i < N; i++) {
    const A = p(R, rim, i), B = p(R, rim, i + 1), lo = q => [q[0], q[1] - .15, q[2]], mid = q => [q[0], q[1] - .115, q[2]], M = [(A[0] + B[0]) / 2, rim + .03, (A[2] + B[2]) / 2];
    for (const [a, b, m, col] of [[A, B, mid, i % 2 ? C2 : C]]) { s.quad(m(a), m(b), b, a, col); s.quad(m(b), m(a), a, b, UNDER); if (!far) { s.tri(a, b, M, col); s.tri(b, a, M, UNDER); } }
    s.quad(lo(A), lo(B), mid(B), mid(A), HEM); s.quad(lo(B), lo(A), mid(A), mid(B), HEM);
    if (far) continue;
    // Rib under each seam and its stay.
    const rib = (a, b, w) => s.tube([a, b], w, 4, STEEL, { caps: false });
    rib([A[0] * .97, rim - .012, A[2] * .97], [A[0] * .03, 2.945, A[2] * .03], .012);
    rib([A[0] * .52, y(.52 * R) - .03, A[2] * .52], [A[0] * .035, 2.67, A[2] * .035], .01);
    if (!s.level) s.box(A[0] * .985, rim - .16, A[2] * .985, .03, .03, .03, DARK);
  }
}

// The same shade out of season: ribs folded down round the mast under a tied protective cover. Seocho-gu alone stores over 110 of them this
// way each winter (mediahub.seoul.go.kr/archives/2003457). Drum and mast are those of the open one. Size, colour and folds of the cover are estimates.
function shadeFolded(s, pick) {
  const C = '#3c4a5c', C2 = '#334050', P = '#6f777c', far = s.level === 2, n = pick(16, 10, 6);
  s.turn(0, 0, [[.4, -.35], [.4, 0]], 8, CONC, { capTop: false, phase: T / 16 });
  s.turn(0, 0, far ? [[.44, 0, '#8b8a86', 1], [.42, .36, '#9a9994', 1]] : [[.44, 0, '#8b8a86', 1], [.44, .3, '#8b8a86', 1], [.4, .36, '#9a9994', 1]], pick(16, 12, 8), CONC, { phase: T / 16, sharp: false });
  s.turn(0, 0, far ? [[.055, .36], [.05, 1.4]] : [[.12, .36, DARK, 1], [.12, .39, DARK, 1], [.056, .42, P, 1], [.056, 1.05, DARK, 1], [.068, 1.05, DARK, 1], [.068, 1.3, P, 1], [.05, 1.3, P, 1], [.05, 1.42]], pick(12, 8, 5), P, { capTop: false });
  if (!far) s.tube([[.068, 1.18, 0], [.13, 1.18, 0], [.13, 1.1, 0]], .01, pick(6, 4), ZINC);
  // Cover: soft pleats over the folded ribs, pinched by three straps, gathered at the foot. [radius, height, depth of the pleats]
  const prof = pick([[.075, 1.36, .012], [.15, 1.42, .03], [.185, 1.58, .03], [.158, 1.68, .012], [.158, 1.72, .012], [.2, 1.86, .032], [.19, 2.12, .03], [.156, 2.22, .012], [.156, 2.26, .012], [.182, 2.4, .028], [.162, 2.64, .024], [.128, 2.74, .01], [.128, 2.78, .01], [.135, 2.88, .014], [.075, 3.0, .006], [.03, 3.05, 0]],
    [[.075, 1.36, .012], [.165, 1.45, .03], [.158, 1.7, .012], [.2, 1.88, .032], [.156, 2.24, .012], [.18, 2.42, .028], [.128, 2.76, .01], [.135, 2.88, .014], [.03, 3.05, 0]], [[.1, 1.36, 0], [.18, 1.5, 0], [.17, 2.4, 0], [.13, 2.88, 0], [.03, 3.05, 0]]);
  const m = far ? n : n * 2, at = ([r, y, d], i) => { const a = i / m * T, q = r + (far ? 0 : i % 2 ? -d : d * .3 * (1 + Math.sin(i * 2.4))); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
  for (let k = 1; k < prof.length; k++) for (let i = 0; i < m; i++) s.quad(at(prof[k - 1], i), at(prof[k - 1], i + 1), at(prof[k], i + 1), at(prof[k], i), i % 4 < 2 ? C : C2);
  if (far) return;
  for (const [y, r] of [[1.7, .164], [2.24, .162], [2.76, .133]]) { s.turn(0, 0, [[r, y - .018], [r, y + .018]], n, DARK, { capTop: false }); s.box(0, y - .025, r, .045, .05, .016, STEEL, { skip: 'k' }); }
  s.plate(0, 2.05, .222, .12, .085, '#d9dcd8'); for (const [dy, w] of [[.022, .09], [0, .075], [-.02, .085]]) s.plate(0, 2.05 + dy, .2235, w, .009, '#5b6570');
}

// 따릉이 대여소, QR 방식. Seoul put QR locks on the bikes themselves from 2020, so a new station has no lock posts, no power and no
// rental terminal: a wheel is pushed into a leaning C, a circle of 450.5 mm cut open (mediahub.seoul.go.kr/archives/2001826, 1271901).
// The section of the C, its lean, the colours and the information board are estimates. The board keeps the place and height of the old terminal.
function dockStation(s, pick) {
  // Rack only: the bicycles come from traffic-ext/docked-bikes.js, front axle at z = -.17, turned by about .325 so that the wheels
  // (radius .33) stand in the slots. No green here is bright enough for the lit signs of the night shader: the board has no power.
  const B = '#4a5358', P = '#c6cbca', G = [.012, .27, .085], far = s.level === 2, TURN = .325, R = .22525;
  s.box(.02, -.3, -.53, 5.06, .3, .22, CONC, { skip: 'bt' });
  s.box(.02, 0, -.53, 5.06, .045, .228, B, { skip: 'b', bevel: far ? 0 : .012 });
  // A cradle every 0.9 m: two C cheeks with the wheel between them, joined at the back, on a foot plate.
  const n = pick(18, 11, 6), a0 = .62, a1 = Math.PI * 2 - .3; // the mouth looks at the wheel and a little upwards
  for (const x of [-1.35, -.45, .45, 1.35, 2.25]) s.at(x, 0, -.17, -TURN, () => s.at(0, .265, -.345, -Math.PI / 2, () => { // local +X towards the wheel
    const at = (r, k) => { const t = a0 + (a1 - a0) * k / n; return [Math.cos(t) * r, Math.sin(t) * r]; }, q = .036, w = .022, rin = .15;
    for (const z of far ? [0] : [-q - w, q]) {
      const z0 = far ? -q - w : z, z1 = far ? q + w : z + w;
      for (let k = 0; k < n; k++) {
        const [A, C, D, E] = [at(R, k), at(R, k + 1), at(rin, k + 1), at(rin, k)], v = ([u, y], zz) => [u, y, zz];
        s.quad(v(E, z1), v(A, z1), v(C, z1), v(D, z1), P); s.quad(v(D, z0), v(C, z0), v(A, z0), v(E, z0), P);
        const nr = (i, d) => { const [u, y] = at(d, i); return [u, y, 0]; };
        s.quad(v(A, z1), v(A, z0), v(C, z0), v(C, z1), G, [nr(k, 1), nr(k, 1), nr(k + 1, 1), nr(k + 1, 1)]);
        if (!far) s.quad(v(E, z0), v(E, z1), v(D, z1), v(D, z0), P, [nr(k, -1), nr(k, -1), nr(k + 1, -1), nr(k + 1, -1)]);
      }
      for (const [k, e] of [[0, 1], [n, -1]]) { const [A, C] = [at(rin, k), at(R, k)], f = [[...A, z0], [...C, z0], [...C, z1], [...A, z1]]; s.face(e > 0 ? f : f.reverse(), P); }
    }
    if (!far) { // spacer that closes the slot behind the tyre
      const m = pick(5, 3), c = (r, k) => { const t = 2.5 + 1.5 * k / m; return [Math.cos(t) * r, Math.sin(t) * r]; };
      for (let k = 0; k < m; k++) { const A = c(R - .012, k), C = c(R - .012, k + 1), D = c(.185, k + 1), E = c(.185, k); s.quad([...A, q], [...A, -q], [...C, -q], [...C, q], B); s.quad([...E, -q], [...E, q], [...D, q], [...D, -q], RUBBER); }
      s.box(-.03, -.262, 0, .24, .012, .17, B, { skip: 'b' }); s.box(-.03, -.25, 0, .2, .07, .06, B, { skip: 'b' }); // foot
      if (!s.level) for (const u of [-.12, .06]) for (const z of [-.07, .07]) bolt(s, u, -.25, z, .009, ZINC, .01);
    } else s.box(-.03, -.262, 0, .2, .05, .1, B, { skip: 'bt' });
  }));
  // Information board: name head, how to borrow, map.
  const K = -2.27, Z = -.36, W = '#d3d8d4', INK = '#3d4a46';
  s.box(K, -.3, Z, .44, .3, .34, CONC, { skip: 'bt' });
  s.box(K, 0, Z, .47, .03, .36, B, { skip: 'b' });
  s.box(K, .03, Z, .44, 1.52, .09, P, { skip: 'tb', bevel: far ? 0 : .02 });
  s.box(K, 1.55, Z, .46, .41, .11, G, { skip: far ? 'b' : '', bevel: far ? 0 : .022 });
  if (!far) for (const u of [-1, 1]) s.box(K + u * .19, .03, Z, .05, .05, .14, B, { skip: 'b' });
  for (const yaw of [0, Math.PI]) s.at(K, 0, Z, yaw, () => {
    const F = .0465, H = .0565;
    // A plain bicycle for a sign: two wheels, frame, bar and saddle.
    for (const u of [-.085, .085]) s.disc(u, 1.79, H, .056, pick(14, 9, 6), W, .056, .043);
    if (far) s.plate(0, 1.835, H, .13, .014, W);
    else for (const [a, b, c, d] of [[-.085, 1.79, -.015, 1.79], [-.015, 1.79, .055, 1.86], [-.085, 1.79, -.045, 1.86], [-.045, 1.86, .055, 1.86], [-.015, 1.79, -.052, 1.885], [.085, 1.79, .048, 1.895], [.048, 1.895, .02, 1.9], [-.078, 1.888, -.03, 1.888]]) {
      const l = Math.hypot(c - a, d - b), i = (d - b) / l * .005, j = (c - a) / l * .005; s.face([[a + i, b - j, H], [c + i, d - j, H], [c - i, d + j, H], [a - i, b + j, H]], W);
    }
    s.plate(0, 1.655, H, .3, .045, W); s.plate(0, .86, F, .38, 1.24, W);
    if (far) { s.plate(0, .62, F + .002, .32, .5, '#b9d3c6'); s.plate(0, 1.36, F + .002, .32, .1, G); return; }
    s.plate(0, 1.42, F + .002, .32, .05, G);
    for (let k = 0; k < 3; k++) { // three steps: scan, ride, lock
      const y = 1.32 - k * .13; s.disc(-.135, y, F + .002, .028, pick(12, 8), G);
      s.plate(.035, y + .016, F + .002, .23, .016, INK); s.plate(.0, y - .014, F + .002, .16, .011, '#8b9692');
    }
    // Map of the neighbourhood with the stations around.
    s.plate(0, .62, F + .002, .32, .46, '#b9d3c6');
    for (const [x, y, w, h] of [[.03, .62, .014, .46], [0, .7, .32, .016], [0, .5, .32, .01], [-.09, .56, .009, .27]]) s.plate(x, y, F + .0035, w, h, '#e6e4d8');
    if (!s.level) { for (const [u, v] of [[-.12, .78], [.1, .76], [-.04, .6], [.1, .57], [-.1, .45], [.08, .43]]) s.disc(u, v, F + .005, .012, 6, G); s.disc(.03, .7, F + .006, .016, 8, '#c23b2a'); for (const [x, y] of [[0, .33], [0, .3], [-.05, .27]]) s.plate(x, y, F + .002, .3 + x * 2, .01, '#8b9692'); }
  });
}

function chevron(s, pick) {
  const P = '#8c9296', B = [.07, .08, .1], Y = [.97, .96, .48], K = [.01, .01, .01], AM = [.87, .51, .01], far = s.level === 2;
  s.box(0, -.4, .1, .24, .4, .24, CONC, { skip: 'bt' }); s.box(0, 0, .1, .26, .05, .26, CONC, { skip: 'b', taper: .02 });
  s.turn(0, .1, [[.038, .05], [.038, 2.0]], pick(12, 8, 5), P);
  const F = -.004, H = 1.08, y = 1.6;
  s.box(0, y - H / 2, .03, .8, H, .03, B, { skip: 'k', bevel: 0 });
  s.at(0, 0, 0, Math.PI, () => { // the drivers' side is -Z
    const z = -.0145;
    s.plate(0, y, z, .8, H, K, far ? 0 : .03); s.plate(0, y, z + .002, .74, H - .06, AM, far ? 0 : .025);
    s.face([[.02, .4], [-.27, 0], [.02, -.4], [.27, -.4], [-.02, 0], [.27, .4]].map(([u, v]) => [u, y + v, z + .004]), K);
    for (const v of [-.48, .48]) s.plate(0, y + v, z + .004, .68, .035, Y);
  });
  if (!far) for (const q of [-.3, .3]) { s.box(0, y + q - .02, .052, .5, .04, .015, P, { skip: 'k' }); s.box(0, y + q - .025, .1, .1, .05, .1, DARK, { skip: '' }); }
  // Solar blinker on top.
  s.box(0, 2.14, .03, .22, .045, .16, DARK, { bevel: 0, taper: .015 });
  s.at(0, 2.115, .0, Math.PI, () => { s.box(0, 0, -.03, .1, .03, .06, DARK, { skip: 'b' }); s.disc(0, .035, .0535, .022, pick(10, 8, 5), [.87, .51, .01]); });
}

function guardrail(s, pick) {
  const G = '#a7adb1', G2 = '#8e9599', OR = [.87, .1, 0], far = s.level === 2;
  // W beam: one bent sheet, both faces.
  const w = [[.0, .44], [.055, .465], [.055, .505], [.012, .56], [.012, .6], [.055, .655], [.055, .695], [0, .72]].map(([z, y]) => [z + .075, y]), prof = far ? [w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7]].filter((_, i) => i !== 4) : w;
  for (const [a, b] of [[-3, 3]]) for (let i = 0; i < prof.length - 1; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1]; s.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], G); s.quad([b, y0, z0 - .004], [a, y0, z0 - .004], [a, y1, z1 - .004], [b, y1, z1 - .004], G2); }
  for (const x of [-2, 0, 2]) {
    s.box(x, -.3, -.075, .125, 1.06, .1, G2, { skip: 'b' });
    s.box(x, .47, .03, .1, .22, .12, G2, { skip: far ? 'fk' : 'k' });
    if (!far) { s.box(x, .54, .084, .05, .08, .012, G, { skip: 'k' }); s.disc(x, .58, .0915, .012, 6, DARK); }
    if (!s.level) { s.box(x, .76, -.075, .135, .012, .11, G, { skip: '' }); for (const y of [.5, .66]) s.disc(x, y, .098 + .033, .011, 6, ZINC); }
  }
  // Lapped joint and reflectors.
  if (!far) { for (const x of [-1, 1]) for (let i = 0; i < 7; i++) { const [z0, y0] = w[i], [z1, y1] = w[i + 1]; s.quad([x - .16, y0, z0 + .004], [x + .16, y0, z0 + .004], [x + .16, y1, z1 + .004], [x - .16, y1, z1 + .004], '#9ca2a6'); } }
  for (const x of [-1, 1]) { s.box(x, .56, .105, .1, .055, .03, G2, { skip: 'k' }); s.plate(x, .5875, .1215, .085, .042, x < 0 ? RETRO : AMBER); }
  // Flexible posts on the rail posts.
  for (const x of [-2, 2]) s.turn(x, -.075, pick([[.075, .76, RUBBER, 1], [.075, .79, RUBBER, 1], [.045, .82, OR, 1], [.041, .97, RETRO, 1], [.041, 1.04, OR, 1], [.04, 1.13, RETRO, 1], [.04, 1.2, OR, 1], [.039, 1.29, RETRO, 1], [.039, 1.36, OR, 1], [.038, 1.41, OR], [.022, 1.43, OR]],
    [[.075, .76, RUBBER, 1], [.045, .82, OR, 1], [.041, .97, RETRO, 1], [.041, 1.04, OR, 1], [.04, 1.13, RETRO, 1], [.04, 1.2, OR, 1], [.039, 1.29, RETRO, 1], [.039, 1.36, OR, 1], [.03, 1.43, OR]],
    [[.06, .76, OR, 1], [.041, .97, RETRO, 1], [.041, 1.04, OR, 1], [.04, 1.13, RETRO, 1], [.04, 1.2, OR, 1], [.039, 1.29, RETRO, 1], [.039, 1.36, OR, 1], [.035, 1.43, OR]]), pick(12, 8, 5), OR);
}

function gantry(s, pick) {
  const Z = [.37, .41, .46], B = [.15, .17, .21], K = [.03, .04, .05], GREEN = [0, .16, .06], W = [.83, .85, .83], far = s.level === 2;
  // Legs: four corner posts with lacing. Beam: a box truss.
  for (const x of [-10.5, 10.5]) {
    s.box(x, -.5, 0, .82, .72, 1.24, [.3, .28, .25], { skip: 'b', bevel: far ? 0 : .04 });
    s.box(x, .22, 0, .56, .04, .98, Z, { skip: 'b' });
    for (const u of [-1, 1]) for (const z of [-.4, .4]) if (!far || true) {
      s.box(x + u * .16, .26, z, .1, 7.7, .1, Z, { skip: 'bt' });
      if (!s.level) for (const v of [-1, 1]) bolt(s, x + u * .22, .26, z + v * .07, .02, DARK, .05);
    }
    const n = pick(8, 6, 4), h = 7.6 / n;
    for (let i = 0; i < n; i++) { const y = .3 + i * h, k = i % 2 ? 1 : -1; for (const u of [-1, 1]) s.bar([x + u * .16, y, k * .4], [x + u * .16, y + h, -k * .4], .05, .05, Z, { caps: false, up: [1, 0, 0] }); if (!far) s.bar([x - .16, y, .4], [x + .16, y + h, .4], .04, .04, Z, { caps: false, up: [0, 0, 1] }); if (!far) s.bar([x + .16, y, -.4], [x - .16, y + h, -.4], .04, .04, Z, { caps: false, up: [0, 0, 1] }); }
    s.box(x, 7.9, 0, .46, .1, .96, Z, {});
  }
  const lo = 6.75, hi = 7.85;
  for (const y of [lo, hi]) for (const z of [-.3, .3]) s.box(0, y, z, 20.7, .11, .11, Z, { skip: 'lr' });
  const n = pick(18, 14, 8), w = 20.6 / n;
  for (let i = 0; i < n; i++) { const x = -10.3 + i * w, k = i % 2; for (const z of [-.3, .3]) s.bar([x, k ? hi : lo + .1, z], [x + w, k ? lo + .1 : hi, z], .055, .055, Z, { caps: false, up: [0, 0, 1] }); if (!far) for (const y of [lo + .05, hi + .05]) s.bar([x, y, k ? .3 : -.3], [x + w, y, k ? -.3 : .3], .045, .045, Z, { caps: false }); if (!s.level) s.bar([x, lo + .1, .3], [x, hi, .3], .045, .045, Z, { caps: false, up: [0, 0, 1] }); }
  // Two boards on both sides; the destination text is drawn over them at run time.
  for (const x of [-4.25, 4.25]) {
    s.box(x, 6.27, 0, 7.12, 2.5, .88, B, { skip: 'fk' });
    for (const yaw of [0, Math.PI]) s.at(x, 7.52, 0, yaw, () => {
      const a = 3.56, b = 1.25, F = .47;
      s.plate(0, 0, .44, 2 * a, 2 * b, B); s.plate(0, 0, F - .012, 7.02, 2.4, W, far ? 0 : .09); s.plate(0, 0, F, 6.88, 2.26, GREEN, far ? 0 : .07);
      s.plate(0, -.36, F + .006, 6.2, .035, W);
      for (const u of [-1.7, 1.7]) { s.plate(u, -.6, F + .006, .17, .34, W); s.tri([u - .3, -.72, F + .006], [u, -1.07, F + .006], [u + .3, -.72, F + .006], W); }
    });
    // Catwalk with lamps above the boards.
    for (const z of [-.86, .86]) {
      s.box(x, 8.79, z, 6.6, .075, .2, K, { skip: '' }); s.box(x, 8.775, z, 6.3, .015, .12, RETRO, { skip: 't' });
      for (const u of pick([-2.8, -.95, .95, 2.8], [-2.8, 0, 2.8], [-2.8, 2.8])) s.bar([x + u, 8.72, 0], [x + u, 8.83, z], .05, .05, Z, { caps: false });
    }
    s.box(x, 8.77, 0, 7.12, .03, .88, B, { skip: 'b' });
  }
}

function mirror(s, pick) {
  const OR = [.66, .11, .01], OR2 = [.36, .05, .01], P = '#b3b8bb', G = [.45, .57, .71], far = s.level === 2, Y = 2.33, R = .37;
  s.box(0, -.35, -.08, .3, .37, .28, CONC, { skip: 'b', bevel: 0 });
  s.turn(0, -.08, pick([[.06, .02, DARK, 1], [.06, .04, DARK, 1], [.0365, .05, P, 1], [.0365, 2.34]], [[.06, .02, DARK, 1], [.0365, .05, P, 1], [.0365, 2.34]], [[.0365, .02], [.0365, 2.3]]), pick(10, 7, 4), P);
  const h = .09; for (let k = 0; k < 6; k++) s.turn(0, -.08, [[.0385, .85 + k * h], [.0385, .85 + (k + 1) * h]], pick(10, 7, 4), k % 2 ? [.66, .38, .02] : [.02, .02, .02], { capTop: false });
  // Dished rim, domed glass, a small rain visor.
  s.at(0, Y, 0, 0, () => s.at(0, 0, 0, 0, () => {
    const n = pick(28, 15, 9);
    s.turn(0, 0, far ? [[R, .02, OR, 1], [R, .1, OR, 1], [.31, .11, G, 1], [0, .165, G]] : [[.12, -.02, OR2, 1], [R - .03, .03, OR, 1], [R, .05, OR], [R, .1, OR], [R - .02, .125, OR], [R - .05, .125, OR, 1], [.315, .105, G, 1], [.24, .138, G], [.13, .16, G], [0, .168, G]], n, OR, { capBottom: true });
  }, Math.PI / 2));
  const v = pick(12, 8, 4), a0 = Math.PI * .2, a1 = Math.PI * .8, q = (i, r, z) => { const a = a0 + (a1 - a0) * i / v; return [Math.cos(a) * r, Y + Math.sin(a) * r, z]; };
  for (let i = 0; i < v; i++) { s.quad(q(i, R, .05), q(i, R + .012, .31), q(i + 1, R + .012, .31), q(i + 1, R, .05), OR); s.quad(q(i + 1, R - .02, .11), q(i + 1, R + .008, .31), q(i, R + .008, .31), q(i, R - .02, .11), OR2); }
  if (!far) { s.box(0, Y - .05, -.055, .09, .1, .06, DARK, { skip: '' }); for (const y of [-.1, .1]) s.box(0, Y + y - .012, -.08, .11, .024, .1, STEEL, { skip: '' }); s.box(0, 1.55, -.038, .26, .16, .008, '#e7e4da', { skip: 'k' }); s.plate(0, 1.655, -.0335, .2, .03, '#b0201a'); if (!s.level) { s.plate(0, 1.61, -.0335, .19, .014, '#55595b'); s.plate(0, 1.585, -.0335, .15, .012, '#55595b'); } }
}

// name: [model, class]. Budgets of the classes, detailed / standard / far: small 1,000 / 500 / 150, medium 2,000 / 1,000 / 300,
// large 6,000 / 3,000 / 900.
export const ROAD = {
  'highway-gantry': [gantry, 'large'], 'curve-chevron': [chevron, 'small'], 'road-delineator': [guardrail, 'medium'],
  'seoul-bollard-fence': [bollardFence, 'medium'], 'seoul-hydrant': [hydrant, 'medium'], 'seoul-tree-grate': [treeGrate, 'medium'],
  'ddareungi-station': [dockStation, 'large'], 'seoul-subway-totem': [subwayTotem, 'medium'], 'seoul-crosswalk-shade': [shade, 'medium'], 'seoul-crosswalk-shade-folded': [shadeFolded, 'medium'],
  'bike-rack': [bikeRack, 'medium'], 'parcel-locker': [parcelLocker, 'medium'], 'sedge-planter': [planter, 'medium'],
  'seoul-vent-illustrative-side-louvers-drip-groove': [vent, 'medium'], 'seoul-signal-box': [signalBox, 'medium'],
  'seoul-postbox': [postbox, 'medium'], 'alley-convex-mirror': [mirror, 'small'],
};
