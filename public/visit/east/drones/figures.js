// Pictures for drones: clouds of coloured points that together make a figure. Pure. Each figure gives exactly n lights in metres round the
// middle of the show, x to the right of the audience, y up, z away from it. Invented, simple pictures: no characters of anybody.
const { sin, cos, PI, sqrt, abs, floor, min, max, hypot } = Math, TAU = 2 * PI, GOLDEN = 2.399963;
const WHITE = 0xffffff, GOLD = 0xffc23c, RED = 0xff3a34, BLUE = 0x3f8cff, SKY = 0x7fd8ff, GREEN = 0x35d06a, PINK = 0xff7ab8, ORANGE = 0xff8a2a, VIOLET = 0xa77bff;

/** evenly spaced along lines: [[x, y, z?], ...] each with its colour, by length */
function lines(n, L) {
  const len = L.map(({ p }) => p.slice(1).reduce((a, q, i) => a + hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)), all = len.reduce((a, b) => a + b, 0), out = [];
  for (let i = 0; i < n; i++) {
    let s = (i + .5) / n * all, k = 0; while (k < L.length - 1 && s > len[k]) s -= len[k++]; const { p, c } = L[k]; let j = 0, d = 0;
    for (; j < p.length - 1; j++) { d = hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]); if (s <= d || j === p.length - 2) break; s -= d; }
    const u = d ? min(1, s / d) : 0, a = p[j], b = p[j + 1]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * u, c]);
  }
  return out;
}
const curve = (f, m = 40, a = 0, b = 1) => Array.from({ length: m + 1 }, (_, i) => f(a + (b - a) * i / m));
const ring = (x, y, r, m = 32, ry = r) => curve(t => [x + sin(t * TAU) * r, y + cos(t * TAU) * ry], m);
/** a filled disc of points with a colour from its place */
const disc = (n, x, y, r, col) => Array.from({ length: n }, (_, i) => { const d = sqrt((i + .5) / n), a = i * GOLDEN; return [x + cos(a) * d * r, y + sin(a) * d * r, 0, col(d, a)]; });
const part = (n, shares) => { const s = shares.reduce((a, b) => a + b, 0), out = shares.map(v => floor(n * v / s)); out[0] += n - out.reduce((a, b) => a + b, 0); return out; };

const GLYPH = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
/** digits as thick strokes: every cell of the 3 x 5 pattern is a small cloud */
export function number(n, text, size = 9, c = GOLD) {
  const cells = []; [...text].forEach((ch, k) => [...GLYPH[ch]].forEach((v, i) => v === '1' && cells.push([(k - (text.length - 1) / 2) * 4 + i % 3 - 1, 2 - floor(i / 3)])));
  return Array.from({ length: n }, (_, i) => { const [x, y] = cells[i % cells.length], j = floor(i / cells.length), m = Math.ceil(sqrt(n / cells.length)); return [(x + (j % m + .5) / m - .5) * size, (y + (floor(j / m) + .5) / m - .5) * size, 0, i % 11 ? c : WHITE]; });
}
export const FIGURES = {
  pad: n => { const m = Math.ceil(sqrt(n * 2.5)); return Array.from({ length: n }, (_, i) => [(i % m - m / 2) * 1.6, -78, (floor(i / m) - n / m / 2) * 1.6, 0]); },          // on the ground, dark
  sun(n) { const [a, b, c] = part(n, [5, 3, 2]); return [...disc(a, 0, -4, 20, d => (d < .7 ? GOLD : ORANGE)), ...lines(b, Array.from({ length: 16 }, (_, i) => { const t = i / 16 * TAU, r = i & 1 ? 35 : 41; return { p: [[cos(t) * 25, -4 + sin(t) * 25], [cos(t) * r, -4 + sin(t) * r]], c: ORANGE }; })), ...lines(c, [0, 1, 2].map(i => ({ p: curve(t => [(t - .5) * 110, -38 - i * 5 + 2 * sin(t * 26 + i)], 60), c: [SKY, BLUE, BLUE][i] })))]; },
  tree(n) { const [a, b, c, d] = part(n, [7, 2, 1.2, 1]), H = 62; return [...Array.from({ length: a }, (_, i) => { const u = sqrt((i + .5) / a), t = i * GOLDEN, r = 23 * u * (1 - .16 * (floor(u * 5) & 1)); return [cos(t) * r, 28 - H * u, sin(t) * r * .6, i % 9 === 4 ? RED : i % 9 === 7 ? GOLD : GREEN]; }), ...lines(b, [{ p: curve(t => [sin(t * TAU * 4) * 23 * t, 28 - H * t], 90), c: WHITE }]), ...lines(c, [{ p: curve(t => { const r = floor(t * 10) & 1 ? 3 : 7; return [sin(floor(t * 10) / 10 * TAU) * r, 34 + cos(floor(t * 10) / 10 * TAU) * r]; }, 10), c: GOLD }]), ...lines(d, [{ p: [[-3, -34], [-3, -44], [3, -44], [3, -34]], c: ORANGE }])]; },
  gift(n) { return lines(n, [{ p: [[-24, -28], [24, -28], [24, 12], [-24, 12], [-24, -28]], c: RED }, { p: [[-27, 12], [27, 12], [27, 21], [-27, 21], [-27, 12]], c: RED }, { p: [[-3, -28], [-3, 21]], c: GOLD }, { p: [[3, -28], [3, 21]], c: GOLD }, { p: [[-24, -8], [24, -8]], c: GOLD }, { p: curve(t => [-11 - 11 * cos(t * TAU), 29 + 8 * sin(t * TAU)]), c: GOLD }, { p: curve(t => [11 + 11 * cos(t * TAU), 29 + 8 * sin(t * TAU)]), c: GOLD }]); },
  snowman(n) { return lines(n, [{ p: ring(0, -20, 20, 40), c: WHITE }, { p: ring(0, -20, 18, 40), c: SKY }, { p: ring(0, 12, 14, 36), c: WHITE }, { p: [[-13, 24], [13, 24]], c: RED }, { p: [[-9, 24], [-9, 38], [9, 38], [9, 24]], c: RED }, { p: ring(-5, 14, 1.4, 8), c: BLUE }, { p: ring(5, 14, 1.4, 8), c: BLUE }, { p: [[0, 10], [9, 8], [0, 7.6]], c: ORANGE }, { p: [[-13, 0], [13, 0], [15, -14]], c: GREEN }, { p: [[-19, -12], [-34, 2]], c: ORANGE }, { p: [[19, -12], [34, 2]], c: ORANGE }]); },
  whale(n) { const body = t => { const a = t * PI; return [-34 + 62 * t, 15 * sin(a) ** .8 * (1 - .35 * t) - 4 + 10 * t * t]; }; return lines(n, [{ p: curve(body, 50), c: BLUE }, { p: curve(t => { const [x, y] = body(t); return [x, -8 - (y + 4) * .45 + 13 * t * t]; }, 50), c: SKY }, { p: [[28, 7], [38, 22], [43, 12], [50, 24], [40, 5], [28, 5]], c: BLUE }, { p: ring(-22, 0, 1.6, 10), c: WHITE }, { p: [[-10, -9], [-2, -20], [4, -10]], c: SKY }, { p: curve(t => [-16 - 10 * t, 12 + 26 * t - 14 * t * t]), c: WHITE }, { p: curve(t => [-16 + 10 * t, 12 + 26 * t - 14 * t * t]), c: WHITE }, ...[0, 1].map(i => ({ p: curve(t => [(t - .5) * 116, -30 - 6 * i + 2.4 * sin(t * 24 + i * 2)], 70), c: SKY }))]); },
  gull(n) { return lines(n, [...[1, -1].flatMap(s => [{ p: curve(t => [s * 52 * t, 16 * sin(t * PI * .9) + 6 * t, -10 * t]), c: WHITE }, { p: curve(t => [s * 52 * t, 16 * sin(t * PI * .9) * (.72 + .28 * t) - 7 * (1 - t) + 6 * t, -10 * t]), c: SKY }]), { p: curve(t => [4 * sin(t * PI), -14 + 26 * t]), c: WHITE }, { p: curve(t => [-4 * sin(t * PI), -14 + 26 * t]), c: WHITE }, { p: [[-1.5, 12], [0, 17], [1.5, 12]], c: ORANGE }]); },
  heart(n) { return Array.from({ length: n }, (_, i) => { const t = i * GOLDEN, k = i % 3 ? 1 : sqrt((i + .5) / n), r = 1.95 * k; return [16 * sin(t) ** 3 * r, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * r, 0, i % 3 ? PINK : RED]; }); },
  bridge(n) { const d = x => -14 + 5 * (1 - (x / 70) ** 2), main = x => (abs(x) < 34 ? -8 + 34 * (x / 34) ** 2 : 26 * (1 - (abs(x) - 34) / 36) - 6); return lines(n, [{ p: curve(t => [-70 + 140 * t, d(-70 + 140 * t)]), c: WHITE }, { p: curve(t => [-70 + 140 * t, d(-70 + 140 * t) - 4]), c: SKY }, { p: curve(t => [-70 + 140 * t, main(-70 + 140 * t)], 70), c: GOLD }, ...[-34, 34].map(x => ({ p: [[x, -30], [x, 28]], c: WHITE })), ...Array.from({ length: 17 }, (_, i) => { const x = -64 + i * 8; return { p: [[x, d(x)], [x, max(d(x), main(x))]], c: VIOLET }; }), { p: curve(t => [(t - .5) * 150, -32 + 2 * sin(t * 30)], 70), c: BLUE }]); },
  sheep(n) { return lines(n, [{ p: curve(t => { const a = t * TAU, r = 1 + .12 * abs(sin(a * 5)); return [2 + 27 * cos(a) * r, -4 + 17 * sin(a) * r]; }, 90), c: WHITE }, { p: curve(t => { const a = t * TAU, r = 1 + .12 * abs(sin(a * 4)); return [2 + 17 * cos(a) * r, -4 + 9 * sin(a) * r]; }, 70), c: SKY }, { p: ring(-31, 6, 8, 28, 10), c: GOLD }, { p: curve(t => [-26 + 7 * t * cos(t * 9), 15 + 7 * t * sin(t * 9)]), c: ORANGE }, { p: ring(-34, 8, 1.2, 8), c: WHITE }, ...[-12, -5, 9, 16].map(x => ({ p: [[x, -20], [x, -33]], c: GOLD }))]); },
};
/** n lights of the figure called name; 'n2027' writes that number */
export function figure(name, n) { return /^n\d+$/.test(name) ? number(n, name.slice(1)) : FIGURES[name](n); }
