// Small things several neighbourhood shops share: a mirrored room, lamps, ceiling fittings, plants, notices.
const { sin, cos, PI, max, min, abs, floor } = Math;
export const spot = (x, z, yaw) => (a, b) => [x + a * cos(yaw) + b * sin(yaw), z - a * sin(yaw) + b * cos(yaw)];   // a: to the right of the front, b: out of it

// The same room the other way round. Pictures stay readable. s 1 leaves the kit as it is.
const other = v => v?.replace(/x/gi, c => (c === 'x' ? 'X' : 'x'));
export function flip(K, s) {
  if (s > 0) return K;
  const turn = o => (o && { ...o, ...(o.ry && { ry: -o.ry }), ...(o.open && { open: other(o.open) }), ...(o.on && { on: other(o.on) }) }), F = { ...K };
  F.box = (x, y, z, a, b, c, col, tag, o) => K.box(-x, y, z, a, b, c, col, tag, turn(o));
  F.lathe = (x, y, z, p, col, tag, o = {}) => K.lathe(-x, y, z, p, col, tag, { ...o, ry: (o.dir === 'x' ? PI : 0) - (o.ry || 0) });
  F.cyl = (x, y, z, r, h, col, tag, o) => F.lathe(x, y, z, [[r, -h / 2], [r, h / 2]], col, tag, o);
  F.tube = (pts, ...r) => K.tube(pts.map(([x, y, z]) => [-x, y, z]), ...r);
  F.sheet = (f, ...r) => K.sheet((u, v) => { const p = f(1 - u, v); return [-p[0], p[1], p[2]]; }, ...r);
  F.mesh = (m, x, y, z, o = {}) => K.mesh(m, -x, y, z, { ...o, ry: -(o.ry || 0) });   // moved over, not mirrored
  F.print = (x, y, z, w, h, yaw, ...r) => K.print(-x, y, z, w, h, -yaw, ...r);
  F.glow = (x, ...r) => K.glow(-x, ...r);
  F.glass = (x, y, z, w, h, yaw = 0, rx = 0) => K.glass(-x, y, z, w, h, -yaw, rx);
  F.wall = (a, b, y0, y1, z, yaw, ...r) => K.wall(-b, -a, y0, y1, z, -yaw, ...r);
  F.shadow = (a, b, c, d, e, f) => K.shadow(-a, b, c, -d, e, f);
  return F;
}
export function settle(s, r) {   // the plan of that room: floor taken, seats, spots, people
  if (s > 0) return r;
  const y = a => (abs(a) === PI ? PI : -a || 0), m = v => v && { ...v, x: -v.x, yaw: y(v.yaw) };
  return { ...r, solid: r.solid.map(([a, b, c, d]) => [-c, b, -a, d]), seats: r.seats.map(([x, z, a, h]) => [-x, z, y(a), h]), spots: r.spots.map(([x, ...q]) => [-x, ...q]), shelves: r.shelves.map(([x, z, a]) => [-x, z, y(a)]),
    cast: r.cast.map(m), counter: [-r.counter[0] || 0, r.counter[1]], till: m(r.till) };
}

// ---- ceiling
export function downlight(K, x, z, col = '#ffe6c4', power = 2.2, r = .055) { K.lathe(x, K.H - .012, z, [[r * 1.35, .012], [r * 1.35, 0], [r, 0]], '#e8e6e2', 'plastic', { cap: false, seg: 12 }); K.glow(x, K.H - .004, z, r * 2, .008, r * 2, col, power, { round: true }); }
export function pendant(K, x, z, y, style, col, light = '#ffdca8', power = 5) {   // y: the height of the lower rim
  const h = K.H - y, seg = K.low ? 12 : 18; K.cyl(x, K.H - .012, z, .05, .024, col, 'plastic', { seg: 10 });
  if (style === 'cone') { K.lathe(x, y, z, [[.19, 0], [.17, .035], [.06, .15], [.03, .2], [.012, .24]], col, 'metal', { seg }); K.lathe(x, y + .003, z, [[.02, .14], [.055, .13], [.165, .03], [.187, 0]], '#efe2cc', 'matte', { seg, cap: false }); }
  else if (style === 'globe') { K.lathe(x, y + .1, z, [[.02, .1], [.03, .16]], col, 'metal', { seg: 8 }); const P = []; for (let i = 0, n = K.low ? 8 : 12; i <= n; i++) { const t = i / n * PI; P.push([max(.002, sin(t) * .1), .1 - cos(t) * .1]); } K.lathe(x, y, z, P, light, 'lit', { seg, cap: false }); }
  else { K.lathe(x, y, z, [[.2, 0], [.21, .05], [.17, .17], [.07, .23], [.012, .25]], '#c79a5e', 'mesh', { seg }); K.lathe(x, y + .002, z, [[.07, .22], [.165, .165], [.2, .05], [.19, 0]], '#e9c48c', 'mesh', { seg, cap: false }); }   // woven
  K.tube([[x, y + .2, z], [x, K.H - .02, z]], .004, '#2b2826', 'plastic', 5); K.glow(x, y + (style === 'globe' ? -.005 : .05), z, .1, style === 'globe' ? .004 : .07, .1, light, power * 6, { round: true });
}
export function track(K, x, z, len, along, n, aim, light = '#fff0d8', power = 2.4, col = '#26282a') {   // a rail with small spotlights; aim: the way they lean (1 or -1 across the rail)
  const g = (a, b) => (along === 'z' ? [x + b, z + a] : [x + a, z + b]); K.box(x, K.H - .02, z, along === 'z' ? .035 : len, .03, along === 'z' ? len : .035, col, 'plastic', { cast: false, bevel: 0 });
  for (let i = 0; i < n; i++) { const a = ((i + .5) / n - .5) * len, [u, w] = g(a, 0), [u2, w2] = g(a, aim * .09), [u3, w3] = g(a, aim * .11); K.tube([[u, K.H - .03, w], [u, K.H - .08, w]], .01, col, 'plastic', 6); K.tube([[u, K.H - .08, w], [u2, K.H - .2, w2]], .034, col, 'plastic', K.low ? 7 : 10); K.glow(u3, K.H - .208, w3, .055, .012, .055, light, power * 12, { round: true }); }
}
export function cassette(K, x, z) { const y = K.H; K.box(x, y - .02, z, .92, .05, .92, '#f1f1ee', 'plastic', { cast: false }); for (const s of [-1, 1]) { K.box(x + s * .35, y - .05, z, .035, .012, .64, '#74787b', '', { cast: false }); K.box(x, y - .05, z + s * .35, .64, .012, .035, '#74787b', '', { cast: false }); } K.box(x, y - .048, z, .5, .01, .5, '#dcdcd8', 'mesh', { cast: false, bevel: 0 }); }

// ---- green
export function leafy(K, x, y, z, { n = 9, len = .4, wide = .1, up = .6, droop = .5, col = ['#3f6b38', '#517f45', '#2f5a34'], stem = 0, cell, tag = 'gloss' } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + K.rnd() * .5, l = len * (.7 + K.rnd() * .45), e = up * (.5 + .8 * (i / n)) + K.rnd() * .2, y0 = y + stem * (.35 + .65 * i / n), dx = sin(a), dz = cos(a);
    if (stem) K.tube([[x, y, z], [x + dx * .02, y0, z + dz * .02], [x + dx * l * .25, y0 + e * l * .4, z + dz * l * .25]], .005, '#5a6b3a', '', 4);
    K.sheet((u, v) => { const t = (stem ? .22 : .02) + v * .95, w = wide * sin(min(1, v * 1.04 + .04) * PI) ** .7 + .002, s = (u - .5) * 2; return [x + dx * l * t + dz * s * w, y0 + e * l * t * 1.5 - droop * l * t * t * 1.4 + abs(s) * w * .35, z + dz * l * t - dx * s * w]; }, 2, K.low ? 3 : 4, col[i % col.length], tag, { both: true, cell });
  }
}
export function pot(K, x, y, z, r, h, col = '#c9795a', tag = 'matte', seg = K.low ? 10 : 14) { K.lathe(x, y, z, [[r * .72, 0], [r * .96, h * .82], [r * 1.04, h * .84], [r * 1.04, h], [r * .92, h], [r * .88, h * .86]], col, tag, { seg, cap: false }); K.cyl(x, y + h * .87, z, r * .9, .006, '#3a2b20', 'matte', { seg }); }
export function trail(K, x, y, z, n, len, col = '#54814a') {   // a hanging plant: strings of small leaves
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + K.rnd(), l = len * (.45 + K.rnd() * .6), r = .09 + K.rnd() * .05, m = K.low ? 5 : 8; for (let k = 0; k < m; k++) { const t = (k + 1) / m, px = x + sin(a) * r * min(1, t * 3), pz = z + cos(a) * r * min(1, t * 3), py = y + .03 - l * t, q = a + (k % 2 ? 1.1 : -1.1), w = .028; K.sheet((u, v) => [px + sin(q) * v * .05 + cos(q) * (u - .5) * w * 2 * sin(v * 2.6 + .3), py - v * .02, pz + cos(q) * v * .05 - sin(q) * (u - .5) * w * 2 * sin(v * 2.6 + .3)], 1, 2, k % 3 ? col : '#7da35f', '', { both: true }); } }
}
export function clock(K, x, y, z, yaw, cell) { const p = spot(x, z, yaw); for (let i = 0; i < 1; i++) { const [a, b] = p(0, .02); K.lathe(a, y, b, [[.14, -.02], [.15, 0], [.15, .02], [.135, .022]], '#2a2a2a', 'plastic', { dir: 'z', ry: yaw, seg: 20 }); const [c, d] = p(0, .0445); K.lathe(c, y, d, [[.134, 0], [.134, .001]], '#ffffff', 'matte', { dir: 'z', ry: yaw, seg: 20, cell }); } }
export const clockArt = (g, w) => { g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.scale(.6, .6); g.strokeStyle = '#23252a'; for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(sin(i * PI / 6) * 50, cos(i * PI / 6) * 50); g.lineTo(sin(i * PI / 6) * 58, cos(i * PI / 6) * 58); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(-24, -26); g.moveTo(0, 0); g.lineTo(10, -48); g.stroke(); };

// ---- colours
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * max(0, min(1, t)))).join()})`; };
export const dots = (g, r, n, w, h, cols, a, b, x0 = 0, y0 = 0) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[floor(r() * cols.length)]; g.beginPath(); const q = a + r() * (b - a); g.ellipse(x0 + r() * w, y0 + r() * h, q, q * (.6 + r() * .4), r() * 3, 0, 7); g.fill(); } };

// The kit seen from a piece of furniture at x, z whose front looks along yaw (quarter turns): right is +x, out of the front is +z.
export function place(K, x0, z0, yaw) {
  const cs = Math.round(cos(yaw)), sn = Math.round(sin(yaw)), X = (x, z) => x0 + x * cs + z * sn, Z = (x, z) => z0 - x * sn + z * cs, P = { ...K };
  P.at = (x, z) => [X(x, z), Z(x, z)]; P.yaw = yaw;
  P.box = (x, y, z, a, b, c, col, tag, o) => (yaw && !o?.rx && !o?.ry && !o?.cell && !o?.open && !/wood|mesh/.test(tag || '') ? K.box(X(x, z), y, Z(x, z), sn ? c : a, b, sn ? a : c, col, tag, o) : K.box(X(x, z), y, Z(x, z), a, b, c, col, tag, { ...o, ry: (o?.ry || 0) + yaw }));
  P.lathe = (x, y, z, p, col, tag, o = {}) => K.lathe(X(x, z), y, Z(x, z), p, col, tag, { ...o, ry: (o.ry || 0) + yaw });
  P.cyl = (x, y, z, r, h, col, tag, o) => P.lathe(x, y, z, [[r, -h / 2], [r, h / 2]], col, tag, o);
  P.tube = (pts, ...r) => K.tube(pts.map(([x, y, z]) => [X(x, z), y, Z(x, z)]), ...r);
  P.sheet = (f, ...r) => K.sheet((u, v) => { const p = f(u, v); return [X(p[0], p[2]), p[1], Z(p[0], p[2])]; }, ...r);
  P.print = (x, y, z, w, h, q, ...r) => K.print(X(x, z), y, Z(x, z), w, h, q + yaw, ...r);
  P.glow = (x, y, z, a, b, c, ...r) => K.glow(X(x, z), y, Z(x, z), sn ? c : a, b, sn ? a : c, ...r);
  P.glass = (x, y, z, w, h, q = 0, rx = 0) => K.glass(X(x, z), y, Z(x, z), w, h, q + yaw, rx);
  P.solid = (a, b, c, d) => { const p = [X(a, b), Z(a, b)], q = [X(c, d), Z(c, d)]; return [min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])]; };
  return P;
}
