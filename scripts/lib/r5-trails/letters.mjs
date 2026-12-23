// Korean place names drawn as plain strokes, composed from their parts (our own drawing, no font).
const ring = Array.from({ length: 8 }, (_, i) => { const p = k => [.5 + Math.cos(k / 8 * Math.PI * 2) * .5, .5 + Math.sin(k / 8 * Math.PI * 2) * .5]; return [...p(i), ...p(i + 1)]; });
const S = { // Consonants in a unit box, y up.
  g: [[0, 1, 1, 1], [1, 1, .8, 0]], n: [[0, 1, 0, 0], [0, 0, 1, 0]], d: [[0, 1, 1, 1], [0, 1, 0, 0], [0, 0, 1, 0]],
  r: [[0, 1, 1, 1], [1, 1, 1, .5], [0, .5, 1, .5], [0, .5, 0, 0], [0, 0, 1, 0]], m: [[0, 1, 1, 1], [0, 0, 1, 0], [0, 1, 0, 0], [1, 1, 1, 0]],
  b: [[0, 1, 0, 0], [1, 1, 1, 0], [0, .5, 1, .5], [0, 0, 1, 0]], s: [[.5, 1, 0, 0], [.42, .6, 1, 0]], o: ring,
  j: [[0, 1, 1, 1], [.5, 1, 0, 0], [.42, .5, 1, 0]], c: [[.3, 1, .7, 1], [0, .76, 1, .76], [.5, .76, 0, 0], [.42, .4, 1, 0]],
  k: [[0, 1, 1, 1], [1, 1, .8, 0], [0, .5, .9, .5]], t: [[0, 1, 1, 1], [0, .5, 1, .5], [0, 1, 0, 0], [0, 0, 1, 0]],
  p: [[0, 1, 1, 1], [0, 0, 1, 0], [.3, 1, .3, 0], [.7, 1, .7, 0]], h: [[.3, 1, .7, 1], [0, .74, 1, .74], ...ring.map(q => q.map((v, i) => i % 2 ? v * .56 : .2 + v * .6))],
};
const FIRST = ['g', 'g', 'n', 'd', 'd', 'r', 'm', 'b', 'b', 's', 's', 'o', 'j', 'j', 'c', 'k', 't', 'p', 'h'];
const LAST = { 1: 'g', 4: 'n', 7: 'd', 8: 'r', 16: 'm', 17: 'b', 19: 's', 21: 'o' };
const fit = (list, x0, x1, y0, y1) => list.map(([a, b, c, d]) => [x0 + a * (x1 - x0), y0 + b * (y1 - y0), x0 + c * (x1 - x0), y0 + d * (y1 - y0)]);
function strokes(ch) {
  const n = ch.charCodeAt(0) - 0xac00; if (n < 0 || n > 11171) return [];
  const v = Math.floor(n % 588 / 28), t = LAST[n % 28], lo = t ? .4 : 0, H = 1 - lo, y = f => lo + f * H;
  const out = t ? fit(S[t], .2, .84, .02, .28) : [], up = [8, 12, 13, 17, 18].includes(v), mix = [9, 10, 11, 14, 15, 16, 19].includes(v);
  out.push(...fit(S[FIRST[Math.floor(n / 588)]], up ? .2 : .06, up ? .8 : .52, y(up ? .5 : mix ? .48 : .14), y(.94)));
  const flat = up ? [.03, .97] : [.02, .66], mid = (flat[0] + flat[1]) / 2;
  if (up || mix) {
    const over = [8, 9, 10, 11, 12].includes(v), base = over ? .06 : v === 18 || v === 19 ? .2 : .32;
    out.push([flat[0], y(base), flat[1], y(base)]);
    if (v === 12 || v === 17) for (const u of [.34, .66]) out.push([u, y(base), u, y(over ? .32 : .02)]);
    else if (v !== 18 && v !== 19) out.push([mid, y(base), mid, y(over ? .36 : .02)]);
  }
  if (!up) {
    const two = [1, 3, 5, 7, 10, 15].includes(v), x = two ? .72 : .8; out.push([x, y(1), x, y(0)]); if (two) out.push([.92, y(1), .92, y(0)]);
    if ([0, 1, 9, 10].includes(v)) out.push([x, y(.52), two ? .92 : .98, y(.52)]);
    if ([2, 3].includes(v)) for (const u of [.36, .66]) out.push([x, y(u), .98, y(u)]);
    if ([4, 5, 14, 15].includes(v)) out.push([.58, y(.52), x, y(.52)]);
    if ([6, 7].includes(v)) for (const u of [.36, .66]) out.push([.56, y(u), x, y(u)]);
  }
  return out;
}
export const textWidth = (text, size) => ([...text].length * 1.18 - .18) * size;
/** Centred line on the plane z = const, read from +z (dir 1) or -z (dir -1). */
export function text(b, str, { x = 0, y, z, size, hex = 0xdedbd0, w = .06, dir = 1, bucket = 0 }) {
  const s = x - dir * textWidth(str, size) / 2;
  [...str].forEach((ch, i) => { for (const [x0, y0, x1, y1] of strokes(ch)) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l * w, uy = (y1 - y0) / l * w, p = (u, v) => [s + dir * (i * 1.18 + u) * size, y + v * size, z];
    b.pushQuad(bucket, p(x0 - ux - uy, y0 - uy + ux), p(x1 + ux - uy, y1 + uy + ux), p(x1 + ux + uy, y1 + uy - ux), p(x0 - ux + uy, y0 - uy - ux), hex, [0, 0, dir]);
  } });
}
