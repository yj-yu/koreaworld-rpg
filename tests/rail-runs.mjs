// 곧은 선로를 긴 조각으로 잇기(public/props-ext/rail-runs.js): 모양은 8 mm 안에서 그대로이고, 삼각형은 준다
import assert from 'node:assert/strict';
import { RUN_MAX, RUN_TOL, mergeSpans, pack, railRuns } from '../public/props-ext/rail-runs.js';

const done = g => { let r; do r = g.next(); while (!r.done); return r.value; };
// 곧은 200 m 뒤에 반지름 400 m로 굽은 200 m
const S = []; let x = 0, z = 0;
for (let i = 0, a = 0; i <= 80; i++) { S.push([x, z, 10 + i * .02, 0, i * 5]); if (i >= 40) a += 5 / 400; x += 5 * Math.cos(a); z += 5 * Math.sin(a); }
const zero = () => 0, runs = railRuns(S, () => 1, zero, zero);
assert.equal(runs[0][0], 0); assert.equal(runs.at(-1)[1], 80);
runs.forEach(([i, j], n) => {
  if (n) assert.equal(i, runs[n - 1][1], 'no hole between runs');
  const a = S[i], b = S[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert.ok(L <= RUN_MAX + 1e-6);
  for (let m = i + 1; m < j; m++) assert.ok(Math.abs((S[m][0] - a[0]) * (b[1] - a[1]) - (S[m][1] - a[1]) * (b[0] - a[0])) / L <= RUN_TOL);
});
assert.equal(runs.filter(r => r[1] <= 40).length, 5, 'the straight 200 m is five 40 m pieces');
assert.equal(runs.filter(r => r[0] >= 41).length, 39, 'the curve keeps its 5 m pieces');
assert.deepEqual(railRuns(S.slice(0, 9), i => i === 3 ? 0 : 1, zero, zero).map(r => r.slice(0, 2)), [[0, 3], [4, 8]], 'a gap stays a gap');
assert.deepEqual(railRuns(S.slice(0, 9), () => 1, zero, s => s[4] > 12 ? 1 : 0).map(r => r.slice(0, 2)), [[0, 2], [2, 3], [3, 8]], 'the edge of a shaded hall stays where it was');

// 노반 윗면과 비탈 두 띠, 칸마다 기둥 하나
const build = shade => {
  const P = [], N = [], C = [], A = [], I = [], spans = [];
  const quad = (q, c, u) => { const o = P.length / 3; q.forEach((p, k) => { P.push(...p); N.push(0, 1, 0); C.push(c(k), 50, 50); A.push(u[k], 1); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i + 1 < S.length; i++) {
    const a = S[i], b = S[i + 1], v0 = P.length / 3, at = (s, o, y) => [s[0], s[2] + y, s[1] + o], c = k => shade && (k < 2 ? i : i + 1) >= 6 ? 20 : 60, u = [a[4], a[4], b[4], b[4]];
    quad([at(a, -1, .3), at(a, 1, .3), at(b, 1, .3), at(b, -1, .3)], c, u);
    quad([at(a, 1, .3), at(a, 2, 0), at(b, 2, 0), at(b, 1, .3)], c, u);
    quad([at(a, 1, 1), at(a, 1, 2), at(a, 1.1, 2), at(a, 1.1, 1)], c, [0, 0, 0, 0]);
    spans.push([v0, P.length / 3, i ? 1 : 0]);
  }
  return { P, N, C, A, I, spans };
};
for (const shade of [false, true]) {
  const m = build(shade), full = m.P.slice(), before = m.I.length / 3, dead = done(mergeSpans(m.P, m.C, m.A, m.spans, () => false)), g = done(pack(m.P, m.N, m.C, m.A, m.I, dead, () => false));
  const n = g.fI.length / 3, quads = n / 2;
  assert.equal(g.fP.length / 3, quads * 4); assert.ok(g.fI.every(i => i < g.fP.length / 3));
  assert.ok(n < before * .75, `${n} of ${before} triangles`);
  const Q = Array.from({ length: quads }, (_, q) => [0, 1, 2, 3].map(k => [...g.fP.slice(12 * q + 3 * k, 12 * q + 3 * k + 3)]));
  assert.equal(Q.filter(q => q[0][0] === q[3][0]).length, 80, 'posts are left alone');
  // 처음 점은 모두 새 띠의 긴 변 위에 남는다
  const edges = Q.flatMap(q => [[q[0], q[3]], [q[1], q[2]]]);
  for (let v = 0; v < full.length / 3; v++) {
    const p = full.slice(3 * v, 3 * v + 3);
    assert.ok(edges.some(([a, b]) => { const d = b.map((w, k) => w - a[k]), e = p.map((w, k) => w - a[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = Math.max(0, Math.min(1, (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / l)); return Math.hypot(...e.map((w, k) => w - d[k] * t)) < RUN_TOL + 1e-4; }), `vertex ${v} left the surface`);
  }
  if (shade) assert.ok(Q.some((_, q) => g.fC[12 * q] === 60 && g.fC[12 * q + 9] === 20), 'the shade edge keeps its own 5 m piece');
}
console.log('PASS rail-runs', runs.length, 'pieces for 80 steps');
