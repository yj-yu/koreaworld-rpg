// Cloth for the shop rooms: garments on hangers, folded stacks, curtains, towels, and shop dummies without a face.
// Everything is lofted from a few rings, so a coat on a rail costs about 150 triangles.
const { PI, sin, cos, max, min, floor } = Math;

// A local frame: a is to the right, b to the front of somebody who looks along yaw.
export const frame = (x, z, yaw) => { const c = cos(yaw), s = sin(yaw); return (a, b) => [x + a * c + b * s, z - a * s + b * c]; };
// Rings from bottom to top: [y, right, front, half width, half depth]. The seam is at the back, so a picture has its middle in front.
// fold: how deep the pleats are at the hem; they fade towards the top.
export function loft(K, at, rings, col, tag = '', { cell, nu = K.low ? 8 : 12, fold = 0, pleats = 5, ph = 0, both = false } = {}) {
  const n = rings.length - 1;
  K.sheet((u, v) => {
    const k = min(n - 1, floor(v * n)), f = v * n - k, p = rings[k], q = rings[k + 1], m = i => p[i] + (q[i] - p[i]) * f, t = u * PI * 2 + PI, w = 1 + fold * (1 - v) * sin(t * pleats + ph);
    const [x, z] = at(m(1) + sin(t) * m(3) * (1 + (w - 1) * .25), m(2) + cos(t) * m(4) * w); return [x, m(0), z];
  }, nu, n, col, tag, { cell, both });
}
// One garment on its hanger. y: the rail it hangs from. yaw: the way its front looks.
export function garment(K, x, y, z, yaw, kind, col, { cell, wire = '#b9bdc2', size = 1, thick = 1 } = {}) {
  const at = frame(x, z, yaw), s = y - .085, r = K.rnd() * 6, t = thick, k = size, L = (a, b) => loft(K, at, a, col, '', b);
  K.tube([[...hook(0, s - .015)], [...hook(0, y - .02)], [...hook(.018, y + .006)], [...hook(0, y + .016)]], .0028, wire, 'chrome', 4);
  function hook(a, h) { const [u, w] = at(a, 0); return [u, h, w]; }
  if (kind === 'pants' || kind === 'skirt') {
    const [u, w] = at(0, 0); K.box(u, s, w, .36, .018, .02, '#c8a27a', 'wood', { ry: yaw, bevel: 0, cast: false });
    if (kind === 'skirt') { L([[s - .72 * k, 0, 0, .27, .05 * t], [s - .4, 0, 0, .22, .045 * t], [s - .02, 0, 0, .16, .03 * t], [s, 0, 0, .15, .006]], { cell, fold: .5, pleats: 7, ph: r }); return; }
    L([[s - .30, 0, 0, .195, .034 * t], [s - .16, 0, 0, .19, .034 * t], [s - .015, 0, 0, .165, .024 * t], [s, 0, 0, .16, .005]], { cell, ph: r });
    for (const q of [-1, 1]) L([[s - 1.02 * k, q * .1, .004 * q, .085, .024 * t], [s - .6, q * .1, 0, .088, .028 * t], [s - .27, q * .098, 0, .096, .032 * t]], { cell, nu: 7, fold: .15, ph: r }); return;
  }
  const len = { tee: .64, shirt: .72, knit: .6, jacket: .66, coat: 1.08, dress: 1.12 }[kind] || .66, wide = { tee: .235, shirt: .23, knit: .255, jacket: .25, coat: .25, dress: .185 }[kind] || .23, deep = { coat: .062, jacket: .058, knit: .05 }[kind] || .036, hem = kind === 'dress' ? .29 : wide + .012;
  L([[s - len * k, 0, 0, hem, deep * t], [s - len * k * .55, 0, 0, (hem + wide) / 2, deep * t * 1.05], [s - .2, 0, 0, wide, deep * t], [s - .075, 0, 0, wide * .9, deep * t], [s - .02, 0, 0, .1, .035 * t], [s + .012, 0, 0, .062, .03 * t], [s + .004, 0, 0, .05, .02 * t]], { cell, fold: kind === 'dress' ? .45 : .16, pleats: kind === 'dress' ? 6 : 3, ph: r });
  const sl = { tee: .24, dress: .2 }[kind] || (kind === 'coat' ? .64 : .58); for (const q of [-1, 1]) L([[s - .05 - sl, q * (wide + .05), .012, .048, .03 * t], [s - .05 - sl * .5, q * (wide + .035), 0, .058, .036 * t], [s - .1, q * (wide - .012), 0, .056, .036 * t], [s - .045, q * (wide - .07), 0, .03, .02 * t]], { nu: 6, ph: r, cell: kind === 'tee' || kind === 'shirt' || kind === 'coat' || kind === 'jacket' ? undefined : cell });
}
// A rail full of garments between two points at height y. plan(i) gives [kind, colour, { cell }] for the i-th piece.
export function hang(K, x0, z0, x1, z1, y, step, plan, side = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = floor(L / step), yaw = Math.atan2(x1 - x0, z1 - z0) + (side < 0 ? PI : 0);
  let d = 0; for (let i = 0; i < n; i++) { if (K.rnd() < .06) continue; d += (K.rnd() - .5) * .01; const f = (i + .5) / n + d / L, [kind, col, o] = plan(i); garment(K, x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f, yaw + (K.rnd() - .5) * .22, kind, col, o); }
}
// Folded clothes or towels on top of each other. cols: one colour for each piece.
export function pile(K, x, y, z, yaw, w, d, cols, h = .035, cell) { cols.forEach((c, i) => { const j = () => (K.rnd() - .5) * .012; K.box(x + j(), y + h * (i + .5), z + j(), w * (.97 + K.rnd() * .05), h * .97, d, c, 'cloth', { ry: yaw + (K.rnd() - .5) * .05, bevel: h * .36, cast: false, cell, on: 'y' }); }); return y + h * cols.length; }
export const roll = (K, x, y, z, r, len, col, dir = 'z') => K.lathe(x, y, z, [[r * .3, -len / 2], [r * .92, -len / 2 + .004], [r, -len / 2 + .02], [r, len / 2 - .02], [r * .92, len / 2 - .004], [r * .3, len / 2 - .012]], col, 'cloth', { dir, seg: K.low ? 8 : 10 });
// A curtain from (x0, z0) to (x1, z1), hung on rings from its rail.
export function curtain(K, x0, z0, x1, z1, y0, y1, col, { waves, deep = .035, rail = true, tag = '', cell } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0) || .01, ux = (x1 - x0) / L, uz = (z1 - z0) / L, n = waves || max(3, Math.round(L / .11)), ph = K.rnd() * 6;
  K.sheet((u, v) => { const w = sin(u * n * PI * 2 + ph) * deep * (1 - v * .35) + sin(u * 7 + ph) * deep * .4 * (1 - v), a = (u + sin(u * n * PI * 4) * .12 / n) * L; return [x0 + ux * a - uz * w, y0 + v * (y1 - y0), z0 + uz * a + ux * w]; }, min(90, n * (K.low ? 5 : 8)), 4, col, tag, { both: true, cell });
  if (rail) for (let i = 0; i < n; i++) { const a = (i + .5) / n * L; K.lathe(x0 + ux * a, y1 + .012, z0 + uz * a, [[.014, -.006], [.014, .006]], '#c9ced3', 'chrome', { seg: 6, dir: Math.abs(ux) > .5 ? 'x' : 'z' }); }
}
// A shop dummy without a face, standing on its plate, dressed. look: [kind, colours, cells]
export function dummy(K, x, y, z, yaw, skin, look = {}, tall = 1) {
  const at = frame(x, z, yaw), Y = v => y + .02 + v * tall, R = a => a.map(([h, ...o]) => [Y(h), ...o]), S = (a, o) => loft(K, at, R(a), skin, 'plastic', { nu: K.low ? 8 : 11, ...o }), C = (a, c, o) => loft(K, at, R(a), c, '', { nu: K.low ? 10 : 16, ...o });
  K.lathe(x, y, z, [[.19, 0], [.19, .008], [.18, .014]], '#c9ced3', 'chrome', { seg: 18 }); const [px, pz] = at(.09, -.05); K.cyl(px, y + .25, pz, .009, .5, '#c9ced3', 'chrome', { seg: 6 });
  const { top, topC = '#ece7dc', topCell, over, overC, overCell, low = 'pants', lowC = '#2b2d33', lowCell, shoes = '#1d1c1c', bag } = look, bare = low === 'skirt' || low === 'none';
  const head = [[.036, 1.5], [.044, 1.545], [.062, 1.585], [.078, 1.65], [.079, 1.7], [.066, 1.755], [.036, 1.79], [.006, 1.8]]; const [hx, hz] = at(0, .015); K.lathe(hx, Y(0), hz, head.map(([r, h]) => [r, h * tall]), skin, 'plastic', { seg: K.low ? 10 : 14, sq: 1.18, ry: yaw });
  S([[1.38, 0, 0, .12, .07], [1.44, 0, 0, .075, .055], [1.48, 0, .004, .045, .045], [1.53, 0, .01, .042, .042]]);
  for (const q of [-1, 1]) {
    const f = q * .012 + .01; if (bare) S([[.07, q * .085, f, .03, .036], [.3, q * .085, f - .01, .047, .05], [.48, q * .085, f, .045, .05], [.7, q * .085, f, .068, .075], [.86, q * .08, 0, .08, .09]]);
    S([[.76, q * .235, .07, .016, .03], [.86, q * .232, .06, .022, .034], [.95, q * .23, .045, .026, .03]], { nu: 7 });
    const [sx, sz] = at(q * .085, .045 + f); K.box(sx, Y(.022), sz, .078, .044, .23, shoes, 'leather', { ry: yaw, bevel: .018, cast: false }); { const [u, w] = at(q * .085, f); K.box(u, Y(.055), w, .07, .07, .12, shoes, 'leather', { ry: yaw, bevel: .02, cast: false }); }
    if (!bare) C([[.055, q * .092, f, .08, .085], [.45, q * .092, f, .082, .088], [.72, q * .09, f, .092, .1], [.9, q * .075, 0, .1, .118]], lowC, { nu: K.low ? 7 : 10, cell: lowCell, fold: .08, pleats: 3 });
  }
  if (!bare) C([[.82, 0, 0, .172, .122], [.95, 0, 0, .172, .122], [1.07, 0, 0, .13, .1]], lowC, { cell: lowCell });
  else if (low === 'skirt') C([[.42, 0, 0, .265, .215], [.62, 0, 0, .232, .182], [.86, 0, 0, .182, .132], [1.05, 0, 0, .128, .1]], lowC, { cell: lowCell, fold: .14, pleats: 9 });
  const o = over ? .012 : 0, hem = low === 'skirt' ? 1.03 : { tee: .86, knit: .9, shirt: .84, dress: .46 }[top] ?? .88, fl = top === 'dress' ? .1 : .0;
  C([[hem, 0, 0, .18 + fl, .13 + fl], [hem + (1.08 - hem) * .6, 0, 0, .17 + fl * .3, .125 + fl * .3], [1.1, 0, 0, .15 - o, .115 - o], [1.27, 0, .008, .168 - o, .128 - o], [1.38, 0, 0, .178 - o, .092 - o], [1.435, 0, 0, .112, .068], [1.46, 0, 0, .066, .056], [top === 'knit' ? 1.505 : 1.455, 0, .004, .05, .05]], topC, { cell: topCell, fold: top === 'dress' ? .13 : .04, pleats: top === 'dress' ? 8 : 4 });
  const slv = (c, r, end, cell) => { for (const q of [-1, 1]) C([[end, q * .232, .055, r * .8, r * .85], [1.12, q * .232, .01, r, r], [1.33, q * .2, 0, r * 1.05, r * 1.15], [1.405, q * .165, 0, r * .72, r * .9], [1.43, q * .13, 0, r * .3, r * .5]], c, { nu: K.low ? 7 : 9, cell }); };
  if (!over) slv(topC, .048, top === 'tee' || top === 'dress' ? 1.16 : .92, top === 'dress' ? topCell : undefined);
  else { // an open coat or jacket: a sheet that leaves the front free
    const e = over === 'coat' ? .42 : .84, g = over === 'coat' ? .24 : .2, rg = [[e, .235 * g / .2, .17], [.9, .205, .155], [1.12, .178, .138], [1.28, .19, .146], [1.385, .19, .104], [1.44, .115, .078], [1.475, .075, .066]], n = rg.length - 1;
    K.sheet((u, v) => { const k = min(n - 1, floor(v * n)), f = v * n - k, m = i => rg[k][i] + (rg[k + 1][i] - rg[k][i]) * f, t = PI + (u - .5) * (2 * PI - .62 - .3 * (1 - v)), [a, b] = at(sin(t) * m(1), cos(t) * m(2) * (1 + .05 * (1 - v) * sin(t * 5))); return [a, Y(m(0)), b]; }, K.low ? 12 : 20, n, overC, '', { cell: overCell, both: true });
    slv(overC, .058, .9);
  }
  if (bag) { const [bx, bz] = at(.29, .06); K.box(bx, Y(.66), bz, .1, .2, .27, bag, 'leather', { ry: yaw, bevel: .02, cast: false }); K.tube([[...h3(.29, .76, -.03)], [...h3(.27, .9, 0)], [...h3(.27, .9, .1)], [...h3(.29, .76, .14)]], .006, bag, 'leather', 5); }
  function h3(a, h, b) { const [u, w] = at(a, b); return [u, Y(h), w]; }
}
// Weaves and prints on near white: the colour of the garment comes from its vertices.
export const WEAVE = {
  rib: r => (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { g.fillStyle = `rgba(0,0,0,${.12 + r() * .08})`; g.fillRect(i, 0, 1.6, h); } g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h * .93, w, h * .07); },
  stripe: (r, col = '#27344f') => (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = col; for (let y = h * .14; y < h; y += 13) g.fillRect(0, y, w, 5.5); },
  check: r => (g, w, h) => { g.fillStyle = '#efece6'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 11) { g.fillStyle = 'rgba(40,34,30,.3)'; g.fillRect(i, 0, 4, h); g.fillRect(0, i, w, 4); g.fillStyle = 'rgba(150,60,40,.35)'; g.fillRect(i + 7, 0, 1, h); g.fillRect(0, i + 7, w, 1); } },
  denim: r => (g, w, h) => { g.fillStyle = '#e4e8ee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '10,20,40' : '255,255,255'},${r() * .2})`; g.fillRect(r() * w, r() * h, .8, 3 + r() * 6); } g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(w * .3, 0, w * .12, h * .8); g.fillRect(w * .58, 0, w * .12, h * .8); g.fillStyle = 'rgba(200,140,60,.8)'; g.fillRect(w * .49, 0, 1.2, h); },
  floral: r => (g, w, h) => { g.fillStyle = '#f3eee4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 230; i++) { const x = r() * w, y = r() * h, c = ['#a8595a', '#c98f74', '#77855f', '#8a7a94', '#cfae6a'][i % 5]; g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + sin(k * 1.257) * 1.3, y + cos(k * 1.257) * 1.3, .95, 0, 7); g.fill(); } } },
  shirt: r => (g, w, h) => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(0,0,0,${r() * .05})`; g.fillRect(r() * w, 0, 1 + r() * 4, h); } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(w * .475, 0, 1, h); g.fillRect(w * .525, 0, 1, h); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(60,60,60,.75)'; g.beginPath(); g.arc(w / 2, h * (.1 + i * .15), 1.7, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.22)'; g.strokeRect(w * .57, h * .24, w * .08, h * .13); },
  cable: r => (g, w, h) => { g.fillStyle = '#ebe9e4'; g.fillRect(0, 0, w, h); for (let x = 6; x < w; x += 16) for (let y = 0; y < h; y += 9) { g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x, y + 2, x + 4, y + 9); g.moveTo(x + 4, y); g.quadraticCurveTo(x, y + 6, x - 4, y + 9); g.stroke(); } },
  rug: r => (g, w, h) => { g.fillStyle = '#6e3a30'; g.fillRect(0, 0, w, h); const b = (m, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(m, m, w - 2 * m, h - 2 * m); }; b(5, '#2c3448', 7); b(11, '#cdb48a', 1.5); b(17, '#8a5038', 6); b(22, '#cdb48a', 1); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = 28 + i * (w - 56) / 8, y = 28 + j * (h - 56) / 8, s = (i + j) % 2 ? 2.6 : 4.4; g.fillStyle = ['#cdb48a', '#2c3448', '#a8674a'][(i * 2 + j) % 3]; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill(); } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,220'},${r() * .12})`; g.fillRect(r() * w, r() * h, 2, .8); } },
  coat: r => (g, w, h) => { g.fillStyle = '#efefec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${r() * .08})`; g.fillRect(r() * w, r() * h, 2, 1); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(w * .5, h * .3, 1.4, h * .7); g.beginPath(); g.moveTo(w * .47, 0); g.lineTo(w * .5, h * .32); g.lineTo(w * .53, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * (.5 + s * .07), 0); g.lineTo(w * (.5 + s * .085), h * .13); g.lineTo(w * .5, h * .32); g.stroke(); g.strokeRect(w * (.5 + s * .13) - w * .04, h * .55, w * .08, 3); } for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(20,20,20,.8)'; g.beginPath(); g.arc(w * .515, h * (.38 + i * .12), 2.2, 0, 7); g.fill(); } },
};
// What a mirror shows: a soft bright room, a little darker than the real one. Shapes only, slightly blurred by overdrawing.
export const mirrorArt = (r, { wall = '#c9c2b7', floor: fl = '#8d8478', ceil = '#dedad2', things = ['#7d6f60', '#a39584', '#5d564e', '#b7ab9b'], sky = '#eef5fa' } = {}) => (g, w, h) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h); g.fillStyle = ceil; g.fillRect(0, 0, w, h * .24); g.fillStyle = fl; g.beginPath(); g.moveTo(0, h * .82); g.lineTo(w, h * .76); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  const soft = (x, y, a, b, c, n = 6, s = 1) => { for (let i = n; i >= 0; i--) { g.globalAlpha = .28; g.fillStyle = c; const e = i * .008 * w * s; g.fillRect(x * w - e, y * h - e, a * w + 2 * e, b * h + 2 * e); } g.globalAlpha = 1; };
  soft(.62, .3, .3, .42, sky, 7); soft(.76, .3, .012, .42, '#6d6a66', 2); for (let i = 0; i < 4; i++) soft(.1 + i * .24, .07 + (i % 2) * .05, .13, .022, '#ffffff', 5);
  for (let i = 0; i < 7; i++) soft(.03 + i * .085, .5 + r() * .08, .06, .26 + r() * .06, things[i % things.length], 3); for (let i = 0; i < 3; i++) soft(.05, .34 + i * .07, .46, .008, '#8a7f72', 2); for (let i = 0; i < 16; i++) soft(.06 + i * .028, .305 + (i % 3) * .07, .014, .034, things[(i * 3) % things.length], 1, .5);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(255,255,255,${.035 + .012 * i})`; const a = -.2 + i * .07; g.beginPath(); g.moveTo(w * (a + .35), 0); g.lineTo(w * (a + .55), 0); g.lineTo(w * (a + .1), h); g.lineTo(w * (a - .1), h); g.fill(); }
};
