// 광장 분수 두 종
import { circle, mix, mul } from './kit.mjs';

const ST = '#c0bbb0', RIM = '#d2cec4', ST2 = '#9d988d', WA = '#5f93a8', WD = '#3f7186', JET = '#d3e4ea', FO = '#dfeaec', DARK = '#4a4d4e', PI = Math.PI;
const pick = (L, a, b, c) => L === 0 ? a : L === 1 ? b : c;

// 솟는 물: 가운데 굵은 줄기와 둘레로 벌어지는 가는 줄기
function plume(m, L, x, z, y0, y1, r) {
  const n = pick(L, 4, 5, 7), h = y1 - y0, spike = (dx, dz, k, q) => {
    const at = t => [x + dx * t, y0 + h * k * (t * 1.9 - t * t * .9), z + dz * t];
    m.tube([at(0), at(.45), at(.8), at(1)], [r * q * .8, r * q, r * q * .7, .004], n, JET);
  };
  m.noAO = true;
  spike(0, 0, 1, 1);
  const c = pick(L, 0, 5, 8); for (let i = 0; i < c; i++) { const a = i / c * PI * 2 + .3, q = i % 2 ? 2.6 : 1.8; spike(Math.cos(a) * r * q, Math.sin(a) * r * q, i % 2 ? .62 : .8, .55); }
  m.noAO = false;
}
function arc(m, L, a, b, h, r) {
  const k = pick(L, 4, 7, 11), pts = Array.from({ length: k + 1 }, (_, i) => { const t = i / k; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * h * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
  m.noAO = true; m.tube(pts, pts.map((_, i) => r * (.7 + .8 * i / k)), pick(L, 3, 3, 4), JET); m.noAO = false;
}
const foam = (m, L, x, z, r, y) => { if (L) m.floor(circle(pick(L, 0, 7, 10), r, x, z), y, FO); };

export function fountainRound(m, L) {
  const n = pick(L, 16, 28, 40), k = pick(L, 8, 16, 24);
  // 수반: 굽, 배부른 옆면, 둥근 갓돌
  m.lathe(L ? [[3, -.6, ST], [3, .05, ST2], [2.95, .08, ST], [2.86, .16, ST], [2.86, .36, ST2], [2.93, .4, RIM], [3, .43, RIM], [3, .48, RIM], [2.97, .5, RIM], [2.62, .5, RIM], [2.6, .47, RIM]] : [[3, -.6, ST], [2.9, .38, RIM], [3, .42, RIM], [3, .5, RIM], [2.6, .5, RIM]], n, ST);
  m.lathe([[2.6, .24], [2.6, L ? .47 : .5]], n, '#7f98a0', { flip: true });
  if (L === 2) for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, c = Math.cos(a), s = Math.sin(a), w = .008; m.quad([c * 2.61 - s * w, .503, s * 2.61 + c * w], [c * 2.96 - s * w, .503, s * 2.96 + c * w], [c * 2.96 + s * w, .503, s * 2.96 - c * w], [c * 2.61 + s * w, .503, s * 2.61 - c * w], ST2); }
  // 물: 가운데로 갈수록 짙고 가장자리는 옅다
  for (const [r0, r1, c0, c1] of [[2.6, 1.7, '#7fadb9', WA], [1.7, .4, WA, WD]]) { const A = circle(n, r0), B = circle(n, r1); A.forEach((p, i) => { const j = (i + 1) % n; m.poly([[B[i][0], .3, B[i][1]], [B[j][0], .3, B[j][1]], [A[j][0], .3, A[j][1]], [p[0], .3, p[1]]], [c1, c1, c0, c0], [0, 1, 0]); }); }
  if (L) for (const r of [1.32, 2.1]) m.line(circle(k, r), .035, .306, '#a9cbd4', { closed: true });
  // 가운데 기둥과 두 단 접시
  const g = pick(L, 8, 14, 20);
  m.lathe(L ? [[.45, .24, ST], [.45, .36, ST], [.34, .42, ST2], [.24, .56, ST], [.22, .74, ST], [.3, .84, ST], [.7, .92, RIM], [.98, 1.04, RIM], [1, 1.09, RIM], [.94, 1.1, RIM], [.9, 1.05, WA]] : [[.4, .24, ST], [.26, .8, ST], [1, 1.04, RIM], [1, 1.09, RIM], [.9, 1.09, RIM], [.9, 1.05, RIM]], g, ST);
  m.floor(circle(g, .91), 1.055, WD);
  m.lathe(L ? [[.2, 1.05, ST], [.13, 1.18, ST], [.12, 1.42, ST], [.18, 1.5, RIM], [.42, 1.58, RIM], [.44, 1.62, RIM], [.38, 1.62, RIM]] : [[.16, 1.05, ST], [.13, 1.5, RIM], [.44, 1.6, RIM], [.4, 1.62, RIM]], pick(L, 6, 10, 16), ST);
  m.floor(circle(pick(L, 6, 10, 16), .4), 1.615, WA);
  plume(m, L, 0, 0, 1.6, 2.6, .07);
  // 접시 밖으로 떨어지는 물과 바깥에서 안으로 쏘는 물줄기
  const e = pick(L, 6, 8, 12); for (let i = 0; i < e; i++) { const a = i / e * PI * 2, c = Math.cos(a), s = Math.sin(a); arc(m, L, [c * .97, 1.08, s * .97], [c * 1.38, .3, s * 1.38], .03, .035); foam(m, L, c * 1.38, s * 1.38, .11, .312); const b = a + PI / e; if (L) { m.lathe([[.045, .24], [.04, .36], [0, .37]], 6, DARK, { cx: Math.cos(b) * 2.3, cz: Math.sin(b) * 2.3 }); } arc(m, L, [Math.cos(b) * 2.3, .34, Math.sin(b) * 2.3], [Math.cos(b) * 1.55, .3, Math.sin(b) * 1.55], .62, .022); foam(m, L, Math.cos(b) * 1.55, Math.sin(b) * 1.55, .1, .314); }
}

export function fountainRect(m, L) {
  const X = 3, Z = 2, w = .3, ix = X - w, iz = Z - w;
  m.skirt(X - .05, Z - .05, -.6, .4, ST);
  if (L) m.skirt(X, Z, -.6, .06, ST2);
  const ch = pick(L, 0, .025, .03);
  for (const s of [-1, 1]) { m.box(-X, .4, s > 0 ? iz : -Z, X, .5, s > 0 ? Z : -iz, RIM, { ch, skip: '' }); m.box(s > 0 ? ix : -X, .4, -iz, s > 0 ? X : -ix, .5, iz, RIM, { ch, skip: 'ns' }); m.quad(...(s > 0 ? [[ix, .24, iz], [-ix, .24, iz], [-ix, .4, iz], [ix, .4, iz]] : [[-ix, .24, -iz], [ix, .24, -iz], [ix, .4, -iz], [-ix, .4, -iz]]), '#7f98a0'); m.quad(...(s > 0 ? [[ix, .24, -iz], [ix, .24, iz], [ix, .4, iz], [ix, .4, -iz]] : [[-ix, .24, iz], [-ix, .24, -iz], [-ix, .4, -iz], [-ix, .4, iz]]), '#7f98a0'); }
  // 갓돌 이음과 옆면 돌판
  if (L) { const n = L === 2 ? 6 : 4; for (let i = 1; i < n; i++) for (const s of [-1, 1]) { const x = -X + 2 * X * i / n, a = s > 0 ? iz + .03 : -Z + .03, b = s > 0 ? Z - .03 : -iz - .03; m.rect(x - .006, a, x + .006, b, .502, ST2); const q = [[x - .008, .06, s * (Z - .048)], [x + .008, .06, s * (Z - .048)], [x + .008, .4, s * (Z - .048)], [x - .008, .4, s * (Z - .048)]]; m.poly(s > 0 ? q : q.reverse(), ST2); } }
  // 물
  m.ground(ix, iz, pick(L, 4, 10, 16), pick(L, 2, 6, 10), .3, (x, z) => mix(WD, '#7fadb9', Math.max(Math.abs(x) / ix, Math.abs(z) / iz) ** 2));
  // 가운데 받침 셋과 높은 물줄기
  for (const [x, h] of [[-1.6, 1.6], [0, 2.2], [1.6, 1.6]]) {
    m.lathe(L ? [[.32, .24, ST], [.32, .36, ST], [.28, .4, RIM], [.12, .4, DARK], [.09, .46, DARK], [0, .46, DARK]] : [[.3, .24, ST], [.3, .4, ST], [0, .4, RIM]], pick(L, 6, 12, 18), ST, { cx: x });
    plume(m, L, x, 0, .42, h, .085); if (L) m.line(circle(pick(L, 8, 14, 20), .5, x, 0), .05, .306, FO, { closed: true });
  }
  // 긴 변에서 안쪽으로 쏘는 낮은 물줄기
  const n = pick(L, 5, 9, 13); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -2.35 + 4.7 * i / (n - 1); if (L) m.lathe([[.035, .24], [.03, .34], [0, .35]], 5, DARK, { cx: x, cz: s * 1.5 }); arc(m, L, [x, .33, s * 1.5], [x, .3, s * .72], .5, L ? .02 : .03); foam(m, L, x, s * .72, .08, .312); }
}
