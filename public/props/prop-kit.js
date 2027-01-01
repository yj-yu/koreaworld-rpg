// 소품을 코드로 만드는 작은 도구. three 없이 숫자 배열만 만든다(게임, 굽는 스크립트, 노드 검사가 함께 씀).
// 색은 linear RGB, 단위는 미터, +Y 위, +Z 앞. 면마다 법선이 따로라 모서리가 살고, 둥근 몸통(lathe, 굵은 bar)만 둘레 방향이 부드럽다.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const TAU = Math.PI * 2;
/** '#rrggbb' → linear RGB. m = 밝기 곱 */
export const hex = (s, m = 1) => [1, 3, 5].map(i => { const v = parseInt(s.slice(i, i + 2), 16) / 255; return m * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); });

export function kit() {
  const P = [], N = [], C = [], I = [];
  const vert = (p, n, c) => { P.push(...p); N.push(...n); C.push(...c); return P.length / 3 - 1; };
  // 반시계 방향(앞에서 볼 때) 볼록 다각형
  const poly = (pts, c, n = norm(pts.length === 4 ? cross(sub(pts[2], pts[0]), sub(pts[3], pts[1])) : cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])))) => {
    const o = P.length / 3; for (const p of pts) vert(p, n, c);
    for (let i = 2; i < pts.length; i++) I.push(o, o + i - 1, o + i);
  };
  // 국소 좌표계: o 원점, u 오른쪽, v 위, n 바깥(u × v = n)
  const frame = (o, u, v) => {
    const n = cross(u, v), at = (a, b, d = 0) => [0, 1, 2].map(i => o[i] + u[i] * a + v[i] * b + n[i] * d);
    const F = {
      at,
      quad: (a0, b0, a1, b1, c, d = 0) => poly([at(a0, b0, d), at(a1, b0, d), at(a1, b1, d), at(a0, b1, d)], c, n),
      shape: (pts, c, d = 0) => poly(pts.map(([a, b]) => at(a, b, d)), c, n),
      // 상자. skip: 뺄 면(k 뒤, f 앞, l r b t)
      box(a0, b0, d0, a1, b1, d1, c, skip = 'k') {
        const q = (x, ...s) => { if (!skip.includes(x)) poly(s.map(p => at(...p)), c); };
        q('f', [a0, b0, d1], [a1, b0, d1], [a1, b1, d1], [a0, b1, d1]);
        q('k', [a1, b0, d0], [a0, b0, d0], [a0, b1, d0], [a1, b1, d0]);
        q('l', [a0, b0, d0], [a0, b0, d1], [a0, b1, d1], [a0, b1, d0]);
        q('r', [a1, b0, d1], [a1, b0, d0], [a1, b1, d0], [a1, b1, d1]);
        q('t', [a0, b1, d1], [a1, b1, d1], [a1, b1, d0], [a0, b1, d0]);
        q('b', [a0, b0, d0], [a1, b0, d0], [a1, b0, d1], [a0, b0, d1]);
      },
      // 네모 테두리(두께 w, 앞으로 d0~d1). thin = 앞면과 바깥 옆면만
      rim(a0, b0, a1, b1, w, d0, d1, c) {
        F.box(a0, b0, d0, a1, b0 + w, d1, c); F.box(a0, b1 - w, d0, a1, b1, d1, c);
        F.box(a0, b0 + w, d0, a0 + w, b1 - w, d1, c, 'ktb'); F.box(a1 - w, b0 + w, d0, a1, b1 - w, d1, c, 'ktb');
      },
      // 가로 살 환기창. L 0 = 한 면(섞인 색), 1 = 줄무늬 면, 2 = 기운 살
      louver(a0, b0, a1, b1, n, c, dark, L, d = 0) {
        const mix = c.map((v, i) => v * .55 + dark[i] * .45);
        if (!L) return F.quad(a0, b0, a1, b1, mix, d + .012);
        const s = (b1 - b0) / n, w = Math.min(.05, (a1 - a0) * .06);
        if (L > 1) {
          F.quad(a0, b0, a1, b1, dark, d + .004);
          for (let i = 0; i < n; i++) { const y = b0 + s * i; poly([at(a0, y, d + .05), at(a1, y, d + .05), at(a1, y + s * .72, d + .01), at(a0, y + s * .72, d + .01)], c); }
          F.rim(a0 - w, b0 - w, a1 + w, b1 + w, w, d, d + .06, c);
        } else for (let i = 0; i < n; i++) { const y = b0 + s * i; F.quad(a0, y, a1, y + s * .6, c, d + .012); F.quad(a0, y + s * .6, a1, y + s, dark, d + .012); }
      },
      // 창: 유리 면 + 틀, mul = 세로 칸 수
      window(a0, b0, a1, b1, mul, c, glass, L, d = 0) {
        F.quad(a0, b0, a1, b1, glass, d + .01);
        if (!L) { for (let i = 1; i < mul; i++) { const x = a0 + (a1 - a0) * i / mul; F.quad(x - .025, b0, x + .025, b1, c, d + .02); } return; }
        const w = .05, e = L > 1 ? .06 : .035;
        F.rim(a0 - w, b0 - w, a1 + w, b1 + w, w, d, d + e, c);
        for (let i = 1; i < mul; i++) { const x = a0 + (a1 - a0) * i / mul; F.box(x - .02, b0, d, x + .02, b1, d + e * .8, c, L > 1 ? 'ktb' : 'ktblr'); }
      },
      door(a0, b0, a1, b1, c, trim, L, d = 0) {
        F.quad(a0, b0, a1, b1, c, d + .015);
        if (!L) return;
        const w = .06; F.box(a0 - w, b0, d, a0, b1 + w, d + .05, trim, 'kb'); F.box(a1, b0, d, a1 + w, b1 + w, d + .05, trim, 'kb'); F.box(a0, b1, d, a1, b1 + w, d + .05, trim, 'klr');
        F.box(a1 - .13, (b0 + b1) / 2 - .04, d + .015, a1 - .05, (b0 + b1) / 2, d + .075, trim);
        if (L > 1) { const h = b1 - b0, k = c.map(v => v * .72); F.rim(a0 + .1, b0 + h * .1, a1 - .16, b0 + h * .44, .025, d + .015, d + .03, k); F.rim(a0 + .1, b0 + h * .54, a1 - .16, b0 + h * .92, .025, d + .015, d + .03, k); for (const y of [.12, .5, .86]) F.box(a0 - .03, b0 + h * y, d, a0 + .02, b0 + h * y + .1, d + .065, trim); }
      },
    };
    return F;
  };
  const W = frame([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const K = {
    poly, frame,
    /** 축 정렬 상자. skip: 뺄 면(f +z, k -z, l -x, r +x, b 밑, t 위). 기본은 밑면만 뺀다 */
    box: (x0, y0, z0, x1, y1, z1, c, skip = 'b') => W.box(x0, y0, z0, x1, y1, z1, c, skip || '-'),
    /** 벽 좌표계: 면 f(+z), k(-z), r(+x), l(-x)의 벽. a = 바깥에서 볼 때 오른쪽, b = 높이 */
    wall: (side, dist, y = 0, c = 0) => side === 'f' ? frame([c, y, dist], [1, 0, 0], [0, 1, 0]) : side === 'k' ? frame([c, y, -dist], [-1, 0, 0], [0, 1, 0])
      : side === 'r' ? frame([dist, y, c], [0, 0, -1], [0, 1, 0]) : frame([-dist, y, c], [0, 0, 1], [0, 1, 0]),
    /** 위를 보는 좌표계: a = +x, b = -z */
    top: (y, x = 0, z = 0) => frame([x, y, z], [1, 0, 0], [0, 0, -1]),
    /** 두 점 사이 막대. n = 4면 w × h 각재, 크면 지름 w 둥근 관. caps: 끝 막기 */
    bar(a, b, w, c, { h = w, n = 4, caps = false, up = [0, 1, 0] } = {}) {
      const d = norm(sub(b, a)); if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > .95) up = [0, 0, 1];
      const u = norm(cross(d, up)), v = cross(u, d);
      const ring = p => Array.from({ length: n }, (_, i) => { const t = TAU * (i + .5) / n; return n === 4 ? add(add(p, u, (i === 0 || i === 3 ? 1 : -1) * w / 2), v, (i < 2 ? 1 : -1) * h / 2) : add(add(p, u, Math.cos(t) * w / 2), v, Math.sin(t) * w / 2); });
      const A = ring(a), B = ring(b);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (n === 4) poly([A[j], A[i], B[i], B[j]], c);
        else { const nn = k => norm(sub(A[k], a)), o = P.length / 3; vert(A[j], nn(j), c); vert(A[i], nn(i), c); vert(B[i], nn(i), c); vert(B[j], nn(j), c); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      }
      if (caps) { poly(A, c); poly(B.slice().reverse(), c); }
    },
    path(pts, w, c, o = {}) { for (let i = 1; i < pts.length; i++) K.bar(pts[i - 1], pts[i], w, c, o); },
    /** 회전체: prof = [[반지름, 높이], ...] 아래에서 위로(바깥 면), 색은 하나 또는 칸마다. 위에서 아래로 주면 안쪽 면 */
    lathe(x, z, prof, n, c, { sx = 1, sz = 1, smooth = true, t0 = .5 } = {}) {
      const cs = Array.isArray(c[0]) ? c : null;
      for (let i = 1; i < prof.length; i++) {
        const [r0, y0] = prof[i - 1], [r1, y1] = prof[i], col = cs ? cs[(i - 1) % cs.length] : c, L = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
        for (let k = 0; k < n; k++) {
          const a = TAU * (k + t0) / n, b = TAU * (k + 1 + t0) / n, m = (a + b) / 2, na = smooth ? a : m, nb = smooth ? b : m;
          const p = (r, y, t) => [x + Math.cos(t) * r * sx, y, z - Math.sin(t) * r * sz], q = t => norm([Math.cos(t) * nr / sx, ny, -Math.sin(t) * nr / sz]), o = P.length / 3;
          vert(p(r0, y0, a), q(na), col); vert(p(r0, y0, b), q(nb), col); vert(p(r1, y1, b), q(nb), col); vert(p(r1, y1, a), q(na), col);
          if (r0 > 1e-6) I.push(o, o + 1, o + 2); if (r1 > 1e-6) I.push(o, o + 2, o + 3);
        }
      }
    },
    /** 받침 없는 붉은 항공 장애등 */
    beacon(x, y, z, post, red, L) {
      K.box(x - .04, y, z - .04, x + .04, y + .5, z + .04, post, 'bt');
      if (L) K.box(x - .1, y + .46, z - .1, x + .1, y + .52, z + .1, post, L > 1 ? '-' : 'b');
      K.lathe(x, z, [[.15, y + .5], [.15, y + .7], [0, y + .82]], L ? 8 : 4, red, { smooth: L > 0 });
      if (L > 1) for (const t of [0, 1]) K.box(x - (t ? .17 : .015), y + .52, z - (t ? .015 : .17), x + (t ? .17 : .015), y + .72, z + (t ? .015 : .17), post);
    },
    /** 사다리: 벽 좌표계 F의 a 위치, b0~b1 */
    ladder(F, a, b0, b1, c, L, d = .16, w = .42, { t = .045, n = Math.round((b1 - b0) / (L > 1 ? .28 : .42)) } = {}) {
      for (const s of [-1, 1]) K.bar(F.at(a + s * w / 2, b0, d), F.at(a + s * w / 2, b1, d), t, c);
      if (L) for (let i = 1; i < n; i++) K.bar(F.at(a - w / 2, b0 + (b1 - b0) * i / n, d), F.at(a + w / 2, b0 + (b1 - b0) * i / n, d), t * .7, c);
      if (L > 1) for (const y of [.12, .5, .88].map(k => b0 + (b1 - b0) * k)) for (const s of [-1, 1]) K.bar(F.at(a + s * w / 2, y, 0), F.at(a + s * w / 2, y, d), t * .7, c);
    },
    /** 크기 바꾸기(단위 크기 인스턴스용). 법선도 맞춘다 */
    scale(sx, sy, sz) { for (let i = 0; i < P.length; i += 3) { P[i] *= sx; P[i + 1] *= sy; P[i + 2] *= sz; const n = norm([N[i] / sx, N[i + 1] / sy, N[i + 2] / sz]); N[i] = n[0]; N[i + 1] = n[1]; N[i + 2] = n[2]; } return K; },
    get tris() { return I.length / 3; },
    done: () => ({ position: P, normal: N, color: C, index: I }),
  };
  return K;
}
