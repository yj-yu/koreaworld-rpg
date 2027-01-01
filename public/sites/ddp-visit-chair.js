// The chair a visitor designs: five shapes from the same bent strips and bars, for the plinth (triangles) and for the light wall (silhouette).
// Strips are side views [z, y] in metres of a seat 0.45 m high, given a width across; bars are [x, y, z, x, y, z, radius].
const arc = (cz, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cz + r * Math.cos(t), cy + r * Math.sin(t)]; }), P = Math.PI;
export const DESIGNS = [
  { w: .52, t: .035, strip: [[-.28, .02], [.10, .02], ...arc(.10, .235, .215, -P / 2, P / 2, 8), [-.12, .42], [-.22, .47], [-.28, .60], [-.33, .80], [-.36, .98]] },
  { w: .44, t: .03, strip: [[.21, .45], [-.21, .45]], bars: [[-.2, 0, .2, -.2, .45, .2, .02], [.2, 0, .2, .2, .45, .2, .02], [-.2, 0, -.2, -.2, 1.02, -.27, .02], [.2, 0, -.2, .2, 1.02, -.27, .02], [-.2, .2, .2, .2, .2, .2, .012], [-.2, .24, -.2, .2, .24, -.2, .012]], slats: [.6, .76, .92] },
  { w: .62, t: .05, strip: [[.30, .40], [.16, .37], [-.08, .37], [-.22, .44], [-.31, .60], [-.35, .80], [-.33, .92]], hug: .16, bars: [[0, .02, 0, 0, .37, 0, .035]], base: .28 },
  { w: .36, t: .05, strip: [[.18, .45], [-.18, .45]], bars: [[-.13, .45, .13, -.19, 0, .19, .022], [.13, .45, .13, .19, 0, .19, .022], [-.13, .45, -.13, -.19, 0, -.19, .022], [.13, .45, -.13, .19, 0, -.19, .022], [-.165, .18, .165, .165, .18, -.165, .011], [.165, .18, .165, -.165, .18, -.165, .011]] },
  { w: .46, t: .03, strip: [[.26, 0], [.20, .45], [-.18, .41], [-.29, .86]], bars: [[-.2, .42, -.15, -.2, 0, -.30, .016], [.2, .42, -.15, .2, 0, -.30, .016]] },
];
/** triangles into a Shape: at x, y, z, turned by yaw, k times life size */
export function chairInto(s, design, o, x, y, z, yaw, k) {
  const D = DESIGNS[design], c = Math.cos(yaw), n = Math.sin(yaw), at = (a, b, d) => [x + (a * c + d * n) * k, y + b * k, z + (-a * n + d * c) * k];
  const strip = (Q, w, t, hug = 0) => {
    const N = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const X = hug ? [-1, -.5, .5, 1] : [-1, 1], p = (i, e, u) => { const h = hug * Math.max(0, Math.abs(u) - .5) * 2; return at(u * w / 2 * (1 - h * .3), Q[i][1] + N[i][1] * t * e + h * .45, Q[i][0] + N[i][0] * t * e + h * .5); };
    for (let i = 0; i < Q.length - 1; i++) {
      for (let j = 0; j < X.length - 1; j++) { s.quad(p(i, .5, X[j]), p(i + 1, .5, X[j]), p(i + 1, .5, X[j + 1]), p(i, .5, X[j + 1]), o); s.quad(p(i, -.5, X[j + 1]), p(i + 1, -.5, X[j + 1]), p(i + 1, -.5, X[j]), p(i, -.5, X[j]), o); }
      s.quad(p(i, -.5, -1), p(i + 1, -.5, -1), p(i + 1, .5, -1), p(i, .5, -1), o); s.quad(p(i, .5, 1), p(i + 1, .5, 1), p(i + 1, -.5, 1), p(i, -.5, 1), o);
    }
    for (const i of [0, Q.length - 1]) { const q = [p(i, -.5, -1), p(i, .5, -1), p(i, .5, 1), p(i, -.5, 1)]; if (i) q.reverse(); s.quad(...q, o); }
  };
  strip(D.strip, D.w, D.t, D.hug);
  for (const b of D.bars || []) s.bar(at(b[0], b[1], b[2]), at(b[3], b[4], b[5]), b[6] * k, { ...o, sides: 8 });
  for (const h of D.slats || []) strip([[-.225 - (h - .5) * .1, h - .04], [-.232 - (h - .5) * .1, h + .04]], .38, .02);
  if (D.base) s.bar(at(0, 0, 0), at(0, .025, 0), D.base * k, { ...o, sides: 20 });
}
/** side view on a canvas, s pixels for a metre */
export function chairDraw(c, chair, x, y, s, color, t = 0) {
  const D = DESIGNS[chair[0]], X = z => x - z * s, Y = v => y - v * s; c.strokeStyle = c.fillStyle = color; c.lineJoin = c.lineCap = 'round';
  c.lineWidth = s * .075; c.beginPath(); D.strip.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); c.stroke();
  c.lineWidth = s * .05; for (const b of D.bars || []) { c.beginPath(); c.moveTo(X(b[2]), Y(b[1])); c.lineTo(X(b[5]), Y(b[4])); c.stroke(); }
  if (D.base) { c.fillRect(x - D.base * s, y - s * .05, D.base * 2 * s, s * .05); }
}
