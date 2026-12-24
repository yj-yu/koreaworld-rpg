// Furniture that several kit rooms share, set down in a frame of its own: x to the right, y up, z to the front, turned by yaw.
const { cos, sin, PI, abs, min, max } = Math;
export function frame(K, ox, oz, yaw = 0, oy = 0) {
  const c = cos(yaw), s = sin(yaw), at = (x, z) => [ox + x * c + z * s, oz - x * s + z * c], side = abs(s) > .7;
  const F = { K, yaw, at,
    box(x, y, z, w, h, d, col, tag, o) { const [a, b] = at(x, z); K.box(a, y + oy, b, w, h, d, col, tag, { ...o, ry: yaw + (o?.ry || 0) }); },
    lathe(x, y, z, p, col, tag, o) { const [a, b] = at(x, z); K.lathe(a, y + oy, b, p, col, tag, { ...o, ry: yaw + (o?.ry || 0) }); },
    cyl(x, y, z, r, h, col, tag, o) { F.lathe(x, y, z, [[r, -h / 2], [r, h / 2]], col, tag, o); },
    tube(pts, r, col, tag, seg) { K.tube(pts.map(([x, y, z]) => { const [a, b] = at(x, z); return [a, y + oy, b]; }), r, col, tag, seg); },
    print(x, y, z, w, h, ry, cell, o) { const [a, b] = at(x, z); K.print(a, y + oy, b, w, h, yaw + ry, cell, o); },
    glow(x, y, z, w, h, d, col, power, o) { const [a, b] = at(x, z); K.glow(a, y + oy, b, side ? d : w, h, side ? w : d, col, power, o); },
    glass(x, y, z, w, h, ry = 0, rx = 0) { const [a, b] = at(x, z); K.glass(a, y + oy, b, w, h, yaw + ry, rx); },
    sheet(f, nu, nv, col, tag, o) { K.sheet((u, v) => { const [x, y, z] = f(u, v), [a, b] = at(x, z); return [a, y + oy, b]; }, nu, nv, col, tag, o); },
    // a flat panel with a picture on its face, leaning by rx: screens, consoles
    panel(x, y, z, w, h, d, ry, rx, cell, { col = '#141619', edge = .012, tag = 'plastic', light = '#ffffff', lit = true } = {}) { F.box(x, y, z, w, h, d, col, tag, { ry, rx, cast: false }); const t = d / 2 + .002, f = cos(rx) * t; F.print(x + sin(ry) * f, y - sin(rx) * t, z + cos(ry) * f, w - edge * 2, h - edge * 2, ry, cell, { rx, lit, col: light }); },
    // the patch of floor it blocks, in room space
    block(x0, z0, x1, z1) { const p = [at(x0, z0), at(x1, z1)]; return [min(p[0][0], p[1][0]), min(p[0][1], p[1][1]), max(p[0][0], p[1][0]), max(p[0][1], p[1][1])]; },
  };
  return F;
}
// Water dispenser on the floor, taps to the front.
export function water(F, cups = true) {
  F.box(0, .56, 0, .3, 1.1, .33, '#eef0f0', 'plastic'); F.box(0, .88, .158, .22, .3, .03, '#23272b', 'gloss', { cast: false }); F.box(0, 1.115, 0, .3, .02, .33, '#c9ced1', 'plastic', { cast: false });
  for (const [x, c] of [[-.05, '#3f7fc4'], [.05, '#c8453a']]) { F.cyl(x, .95, .19, .012, .05, '#d8dcdf', 'chrome', { seg: 7 }); F.box(x, .985, .19, .03, .014, .04, c, 'plastic', { cast: false }); }
  F.box(0, .745, .2, .2, .02, .1, '#7b8186', 'metal', { cast: false }); F.glow(.08, 1.055, .167, .02, .008, .003, '#7fe0a0', 0); F.box(0, .3, .168, .24, .4, .006, '#e2e5e5', 'plastic', { cast: false });
  if (cups) { F.cyl(.185, .92, .05, .036, .34, '#cfd6da', 'gloss', { seg: 9 }); for (let i = 0; i < 3; i++) F.cyl(.185, .735 - i * .012, .05, .033, .02, '#fbfaf6', 'paper', { seg: 9 }); }
}
// Lockers: cell shows four doors in a row, one above the other two at a time.
export function lockers(F, cols, cell, col = '#7d868c', h = 1.86, rows = 3) {
  const w = .3, W = cols * w; F.box(0, .05, -.01, W, .1, .4, '#2b2e32', '', { cast: false }); F.box(0, .1 + h / 2, 0, W, h, .42, col, 'metal');
  for (let i = 0; i < cols; i += 2) for (let r = 0; r < rows; r++) { const q = (i / 2 + r) % 2; F.print((i + 1) * w - W / 2, .1 + h * (r + .5) / rows, .213, w * 2 - .008, h / rows - .012, 0, [cell[0] + q * cell[2] / 2, cell[1], cell[2] / 2, cell[3]], { tag: 'gloss' }); }
}
export const lockerArt = (body, edge) => (g, w, h) => { for (let i = 0; i < 4; i++) { const x = i * w / 4, d = w / 4; g.fillStyle = body; g.fillRect(x, 0, d, h); g.strokeStyle = edge; g.lineWidth = 2.5; g.strokeRect(x + 2, 2, d - 4, h - 4); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 4; k++) g.fillRect(x + d * .3, h * (.12 + k * .035), d * .4, 1.6); g.fillStyle = '#f4f4f0'; g.fillRect(x + d * .32, h * .32, d * .36, h * .12); g.fillStyle = '#23282d'; g.font = `800 ${h * .1}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(17 + i * 7), x + d / 2, h * .385); g.fillStyle = '#d9dde0'; g.beginPath(); g.arc(x + d * .8, h * .55, d * .07, 0, 7); g.fill(); g.fillStyle = '#c8392f'; g.fillRect(x + d * .78, h * .56, d * .05, h * .1); } };
// Clean towels, rolled, in rows on a shelf.
export function towels(F, n, tiers, cols = ['#f3f1ea', '#e7e9e6', '#c9d6d6']) { for (let t = 0; t < tiers; t++) for (let i = 0; i < n; i++) F.cyl((i - (n - 1) / 2) * .112, t * .1 + .052, 0, .052, .3, cols[(i * 5 + t) % 3], 'cloth', { dir: 'z', seg: 9 }); }
// A small split unit or a ceiling cooler
export function cooler(K, x, z, col = '#eeeeeb') { const y = K.H; K.box(x, y - .02, z, .95, .05, .95, col, 'plastic', { cast: false }); for (const s of [-1, 1]) { K.box(x + s * .36, y - .05, z, .035, .012, .66, '#6b6f72', '', { cast: false }); K.box(x, y - .05, z + s * .36, .66, .012, .035, '#6b6f72', '', { cast: false }); } }
export const PIH = PI / 2;
