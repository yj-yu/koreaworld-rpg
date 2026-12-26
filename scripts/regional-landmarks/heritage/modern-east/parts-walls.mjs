// Wall surfaces on a Kit frame (wall at z 0 looking along +z): weatherboards, plaster between posts, render on a plinth, gable triangles.
const { PI, abs, max, min, round } = Math;
/** The four faces of a rectangle: [name, frame, half width]. */
export const faces = (k, X, Z) => [['s', k.at(0, Z), X], ['e', k.at(X, 0, PI / 2), Z], ['n', k.at(0, -Z, PI), X], ['w', k.at(-X, 0, -PI / 2), Z]];
/** Rendered core of a building down into the ground, with a darker plinth standing out a little. */
export function core(k, X, Z, y1, hex, { plinth = .5, out = .06, base = '#8f8a80', deep = 3 } = {}) {
  k.box(-X, X, plinth, y1, -Z, Z, hex, { skip: 'bt', low: .9, amt: .03 }); k.box(-X - out, X + out, -deep, plinth, -Z - out, Z + out, base, { amt: .04 });
}
/** Lapped weatherboards from y0 to y1; wide(y) is the half width at a height, so a gable triangle works too. */
export function boards(k, y0, y1, wide, { hex = '#4b372b', h = .2, amt = .14, lap = .035 } = {}) {
  const W = typeof wide === 'function' ? wide : () => wide, n = max(1, round((y1 - y0) / h));
  for (let i = 0; i < n; i++) {
    const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, p = max(0, W(a)), q = max(0, W(b)), c = k.v(hex, amt);
    k.poly([[-p, a, lap], [p, a, lap], [q, b, .004], [-q, b, .004]], [c, c, c.map(v => v * .8), c.map(v => v * .8)]); k.poly([[-p, a, 0], [p, a, 0], [p, a, lap], [-p, a, lap]], c.map(v => v * .35));
  }
}
/** Plain triangle or trapezoid above a wall: half width w at y0, falling to nothing at y1. */
export const triangle = (k, w, y0, y1, hex, z = 0) => k.poly([[-w, y0, z], [w, y0, z], [0, y1, z]], k.v(hex, .03));
/** Exposed timber frame over plaster: posts at the listed x, rails at the listed heights, broken at the gaps [x0, x1] of doors. */
export function timbers(k, posts, rails, y0, y1, { hex = '#5b3a2c', w = .16, d = .06, half = max(...posts.map(abs)), gaps = [] } = {}) {
  for (const x of posts) k.box(x - w / 2, x + w / 2, y0, y1, 0, d, hex, { skip: 'nbt', amt: .1 });
  const cuts = [-half, ...[...gaps].sort((a, b) => a[0] - b[0]).flat(), half];
  for (const y of rails) for (let i = 0; i < cuts.length; i += 2) k.box(cuts[i], cuts[i + 1], y - w * .42, y + w * .42, 0, d * .8, hex, { skip: 'new', amt: .1 });
}
/** Rows of blocks or mud bricks on part of a wall, joints left as the ground colour behind them. */
export function courses(k, x0, x1, y0, y1, { w = .4, h = .2, hex = '#a98c66', amt = .13, joint = '#7f6a50', gap = .012, z = .02 } = {}) {
  k.poly([[x0, y0, z - .01], [x1, y0, z - .01], [x1, y1, z - .01], [x0, y1, z - .01]], joint);
  const m = max(1, round((y1 - y0) / h)), n = max(1, round((x1 - x0) / w)), W = (x1 - x0) / n, H = (y1 - y0) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const o = j % 2 ? -W / 2 : 0, a = max(x0, x0 + i * W + o) + gap, b = min(x1, x0 + (i + 1) * W + o) - gap, y = y0 + j * H; if (b - a > .05) k.poly([[a, y + gap, z], [b, y + gap, z], [b, y + H - gap, z], [a, y + H - gap, z]], k.v(hex, amt)); }
}
