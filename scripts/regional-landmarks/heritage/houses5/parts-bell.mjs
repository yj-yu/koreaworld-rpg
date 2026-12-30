// Bell tower of steel angles as village churches set up in the middle of the twentieth century.
/** Four legs from half width r0 at the foot to r1 at height h, braced in `bays` fields, a bell under a small tin roof. */
export function bellTower(k, x, z, h, { foot = -1, r0 = .75, r1 = .42, bays = 5, hex = '#5b4a40', bell = '#6d6650', roof = '#7a5a48' } = {}) {
  const t = k.at(x, z), r = y => r0 + (r1 - r0) * Math.max(0, y) / h, P = (i, y) => { const s = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i % 4]; return [s[0] * r(y), y, s[1] * r(y)]; };
  for (let i = 0; i < 4; i++) {
    t.beam(P(i, foot), P(i, h), .08, .08, hex, { ends: '' });
    for (let j = 0; j < bays; j++) { const a = h * j / bays, c = h * (j + 1) / bays; t.beam(P(i, c), P(i + 1, c), .05, .05, hex, { ends: '' }); if (j < bays - 1) for (const [p, q] of [[a, c], [c, a]]) t.beam(P(i, p), P(i + 1, q), .035, .035, hex, { ends: '' }); }
  }
  t.box(-r1 - .1, r1 + .1, h * .8 - .04, h * .8 + .02, -r1 - .1, r1 + .1, hex, { skip: '' });
  t.cyl(0, 0, h * .84, h * .84 + .12, .3, .27, 10, bell); t.cyl(0, 0, h * .84 + .12, h * .84 + .42, .27, .16, 10, bell, { cap: true }); t.box(-.03, .03, h * .84 + .4, h, -.03, .03, hex, { skip: 'bt' });
  const e = r1 + .4, y = h - .02, T = [0, y + .42]; // small pitched roof, ridge along x
  for (const s of [1, -1]) { const f = t.at(0, 0, s > 0 ? 0 : Math.PI); f.poly([[-e, y, e], [e, y, e], [e, T[1], 0], [-e, T[1], 0]], roof); f.poly([[e, y - .04, e], [-e, y - .04, e], [-e, T[1] - .04, 0], [e, T[1] - .04, 0]], f.v(roof).map(v => v * .55)); f.poly([[-e, y - .04, e], [e, y - .04, e], [e, y, e], [-e, y, e]], roof); }
}
