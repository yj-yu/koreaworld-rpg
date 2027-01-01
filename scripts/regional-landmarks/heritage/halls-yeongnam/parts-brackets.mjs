// Bracket sets of the group: tiers of cross arms and long arms on a capital block, with bearing blocks and carved tongues.
// Everything is drawn in a wall frame (x along the wall, +z out of it, y up).
// Outline of an arm of height h that reaches L, as [z, y] from the wall outwards along the bottom and back along the top.
const PROFILE = {
  up: (L, h) => [[0, 0], [L + .04, 0], [L + .2, .07], [L + .36, .23], [L + .3, .25], [L + .1, h], [0, h]],
  down: (L, h) => [[0, 0], [L + .02, 0], [L + .18, -.04], [L + .34, -.17], [L + .33, -.06], [L + .12, h], [0, h]],
  round: (L, h) => [[0, 0], [L - .08, 0], [L + .06, h * .42], [L + .06, h], [0, h]],
};
// The outline cut out of a beam w wide with its foot at y. The end face gets its own colour.
function arm(g, y, L, h, w, kind, c, end, under = true) {
  const P = PROFILE[kind](L, h).map(([z, v]) => [z, y + v]), x = w / 2, col = g.v(c, .07), low = col.map(v => v * .7), tip = (P.length - 1) >> 1;
  g.poly([...P].reverse().map(([z, v]) => [x, v, z]), col); g.poly(P.map(([z, v]) => [-x, v, z]), col);
  for (let i = under ? 0 : tip; i <= tip; i++) { const [a, b] = [P[i], P[i + 1]]; g.poly([[-x, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [-x, b[1], b[0]]], i === tip ? g.v(end) : low); }
}

/**
 * One set. y is the top of the plate beam, h the height up to the eave purlin.
 * tiers = steps outwards, step = reach of each in metres. tongue: 'up' (curved up), 'down' (drooping), 'round' (cut round, none).
 * lod 1 leaves out the inner arms, lod 2 (rear) the bearing blocks and undersides too. pal = { cap, arm: [], side: [], block, end }.
 */
export function bracketSet(f, x, d, y, h, { tiers = 3, step = .3, tongue = 'up', pal, lod = 0, half = .46, lotus = null } = {}) {
  const g = f.at(x, d, 0, y), c0 = .17, th = (h - c0) / tiers;
  g.box(-.2, .2, .06, c0, -.1, .24, pal.cap, { skip: 'ntb' });
  g.poly([[-.12, 0, .16], [.12, 0, .16], [.2, .06, .24], [-.2, .06, .24]], g.v(pal.cap));
  for (let t = 0; t < tiers; t++) {
    const y0 = c0 + th * t, L = step * (t + 1), hue = pal.arm[t % pal.arm.length], side = pal.side[t % pal.side.length];
    arm(g, y0 + th * .07, L, th * .66, .12, tongue, hue, pal.end, lod < 2);
    if (lotus && !lod) g.box(-.09, .09, y0 + th * .55, y0 + th * .95, L + .02, L + .16, lotus, { skip: 'nb' });
    for (const [plane, a] of t && !lod ? [[t, half * .78], [t - 1, half * 1.12]] : [[t, half]]) {
      const z = step * plane;
      g.box(-a, a, y0 + th * .22, y0 + th * .7, z - .05, z + .06, side, { skip: lod > 1 ? 'ntew' : 'nt' });
      if (lod < 2) for (const s of [-1, 1]) g.box(s * (a - .08) - .085, s * (a - .08) + .085, y0 + th * .7, y0 + th, z - .06, z + .09, pal.block, { skip: lod ? 'ntbew' : 'ntb' });
    }
  }
}

/** Diagonal arms at a hip corner. k stands at the corner column, sx and sz are the signs of the corner. */
export function cornerSet(k, x, z, y, h, { tiers = 3, step = .3, tongue = 'up', pal } = {}) {
  const g = k.at(x, z, Math.atan2(Math.sign(x), Math.sign(z)), y), th = (h - .17) / tiers;
  for (let t = 0; t < tiers; t++) {
    const y0 = .17 + th * (t + .4), L = step * 1.42 * (t + 1);
    arm(g, y0 - th * .35, L + .06, th * .7, .17, tongue, pal.arm[t % pal.arm.length], pal.end);
  }
}

/** Carved board between the columns (hwaban): a panel cut like a cloud with a flower in the middle, h tall. */
export function flowerBoard(f, x, d, y, h, { hex, core, w = 1.1 } = {}) {
  const g = f.at(x, d, 0, y), P = [[-.32, 0], [.32, 0], [.42, .3], [.5, .55], [.4, .8], [.22, 1], [-.22, 1], [-.4, .8], [-.5, .55], [-.42, .3]];
  g.poly(P.map(([u, v]) => [u * w, v * h, .07]), g.v(hex));
  const oval = (x, y, r, z, c, n = 6, tall = r, turn = 0) => g.poly(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, u = Math.cos(a) * r, v = Math.sin(a) * tall; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), z]; }), g.v(c));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI; oval(Math.cos(a) * h * .21, h * .5 + Math.sin(a) * h * .21, h * .13, .1 + (i % 2) * .008, core, 5, h * .08, a); }
  oval(0, h * .5, h * .11, .125, hex); for (const s of [-1, 1]) for (const v of [.3, .7]) oval(s * w * .37, h * v, w * .075, .09, core, 5, h * .07, s * (v - .5) * 3);
}

/** Short wing shaped arm of a government style house (ikgong): one or two beaks out of the column head and a cross arm. */
export function wingArm(f, x, d, y, h, { pal, beaks = 1 } = {}) {
  const g = f.at(x, d, 0, y);
  g.box(-.19, .19, 0, .16, -.1, .2, pal.cap, { skip: 'nt' });
  for (let i = 0; i < beaks; i++) {
    const v = -.12 + i * h * .5, L = .42 + i * .16;
    g.beam([0, v, 0], [0, v, L], .12, h * .4, pal.arm[0], { ends: '' });
    g.beam([0, v + .02, L], [0, v - .16, L + .3], .1, h * .22, pal.arm[0], { endCol: pal.end });
  }
  g.box(-.48, .48, h * .42, h * .72, -.05, .09, pal.side[0], { skip: 'nt' });
  for (const s of [-1, 0, 1]) g.box(s * .4 - .09, s * .4 + .09, h * .72, h, -.06, .12, pal.block, { skip: 'ntb' });
}
