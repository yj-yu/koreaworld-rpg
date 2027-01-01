// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, peace-gate ([JS-DIET-8] localFrame 재사용)

export const make = ({ PEACE_GATE_SPEC, UV_METRIC, LandmarkAssembler, peaceGateBlockPts, localFrame }) => {
  function buildPeaceGate(A) {
    const o = PEACE_GATE_SPEC, ry = o.ry, W = o.wing, { P, V } = localFrame(A, ry);
    const box = (m, x, y, z, w, h, d, c) => A.box(m, ...V(x, y, z), w, h, d, ry, c, 0, 0, true);
    const D = (lx, lz) => { const [x, z] = P(lx, lz); return [x, 0, z]; };
    const UP = [0, 1, 0], DOWN = [0, -1, 0];
    const quad = (bucket, a, b, c, d, ref, hex, shade = 1, tile = 1) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const [r, g, bl] = A.rgb(hex, shade);
      const uM = tile * Math.hypot(ux, uy, uz) / UV_METRIC, vM = tile * Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
      if ((uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] >= 0) A.b[bucket].pushQuad(...a, ...b, ...c, ...d, r, g, bl, uM, vM);
      else A.b[bucket].pushQuad(...d, ...c, ...b, ...a, r, g, bl, uM, vM);
    };
    // KSPO 올림픽공원 9경 1경 사진 1~3. 수평 처마와 오목한 옆선.
    // 폭 62m, 깊이 37m, 높이 24m. 중간 단면과 줄눈은 사진에서 추정.
    const NV = 16;
    const wTip = v => W.tipIn + (W.tipOut - W.tipIn) * v * v;
    const wTop = v => W.yIn + (24 - W.yIn) * v * v;
    const soffit = v => wTop(v) - W.thIn - W.thTip * (1 - v * v);
    const bottom = z => soffit(z / W.hd);
    const band = .47, pale = 0xdcdedc, grey = 0x858990, glass = 0x171f2a;
    for (const s of [-1, 1]) {
      const pier = peaceGateBlockPts(s);
      // 이전 관리자가 로드된 탭에서는 그 충돌 외곽까지 낮은 기단을 보인다.
      if (pier.length !== 4) {
        const pts = LandmarkAssembler.orientPoly(peaceGateBlockPts(s, -.35));
        const y = o.bodyTop + .65, c = V(s * 13, y, 0);
        for (let i = 0; i < pts.length; i++) {
          const [x, z] = pts[i], [a, b] = pts[(i + 1) % pts.length];
          const l = V(x, y, z), r = V(a, y, b);
          A.b.stone.pushQuad(...V(x, o.skirt, z), ...V(a, o.skirt, b), ...r, ...l, ...A.rgb(0xa5a29e));
          A.b.stone.pushTri(...c, ...l, ...r, ...A.rgb(0xc7c8c4));
        }
      }
      const inner = W.xIn, outer = pier.length === 4 ? s * pier[1][0] : inner + 4.9;
      const front = o.halfD, recess = front - .6;
      const p = (x, y, z) => V(s * x, y, z);
      const side = (x, a, b, y, h, color, dir, material = 'stone') =>
        quad(material, p(x, y, a), p(x, y, b), p(x, h, b), p(x, h, a), D(s * dir, 0), color);
      // 두 주탑의 긴 옆면은 지붕 곡선을 따라 올라가며, 양 날개 외곽은 빈 광장이다.
      for (const [x, dir] of [[inner, -1], [outer, 1]]) {
        for (let i = 0; i < NV; i++) {
          const a = front * (2 * i / NV - 1), b = a + 2 * front / NV;
          quad('stone', p(x, o.skirt, a), p(x, o.skirt, b), p(x, bottom(b) + .1, b), p(x, bottom(a) + .1, a), D(s * dir, 0), pale);
        }
        for (let y = .9 - 5 * band * 2; y < bottom(front) - band; y += band * 2) {
          const z = W.hd * Math.sqrt(Math.max(0, (y + band - soffit(0)) / (soffit(1) - soffit(0))));
          const edge = x + dir * .025;
          if (!z) side(edge, -front, front, y, y + band, grey, dir);
          else for (const f of [-1, 1]) side(edge, f * z, f * front, y, y + band, grey, dir);
        }
      }
      // 외측 중앙의 어두운 벽과 그 위의 수직 창. 관통 여부가 불명확한 부분은 벽으로 둔다.
      const hood = 8.2;
      side(outer + .055, -6.3, 6.3, o.skirt, hood, 0x555c64, 1);
      for (let y = .9 - 5 * band * 2; y < hood - band; y += band * 2)
        side(outer + .075, -6.3, 6.3, y, y + band, 0x373f4a, 1);
      for (const f of [-1, 1]) {
        const face = (m, l, r, z, y, h, c) => quad(m, p(l, y, f * z), p(r, y, f * z), p(r, h, f * z), p(l, h, f * z), D(0, f), c);
        for (const [l, r] of [[inner, 7.5], [8.1, outer]]) {
          face('stone', l, r, front, o.skirt, bottom(front) + .1, pale);
          for (let y = .9 - 5 * band * 2; y < bottom(front) - band; y += 2 * band)
            face('stone', l, r, front + .03, y, y + band, grey);
        }
        face('dark', 7.5, 8.1, recess, o.skirt, bottom(recess) + .1, glass);
        for (const d of [-1, 1]) side(7.8 - .3 * d, f * recess, f * front, o.skirt, bottom(front) + .1, grey, d);
        for (let i = 0; i < 11; i++)
          box('accent', s * 7.8, .65 + i * 1.7, f * (recess + .05), .6, .065, .11, 0x505766);
        box('glow', s * 7.8, .6, f * (recess + .1), .6, .12, .12, 0xffe2b0);
        box('stone', s * (outer + .09), o.skirt, f * 6.45, .22, hood - o.skirt, .3, pale);
        box('dark', s * (outer + .065), 9.15, f * 4.4, .14, 2.75, 1.45, glass);
        for (const z of [3.59, 5.21]) box('stone', s * (outer + .095), 9, f * z, .22, 3.05, .18, pale);
      }
      box('stone', s * (outer + .1), hood, 0, .25, .27, 13.2, pale);
      box('glow', s * (outer + .17), hood - .08, 0, .1, .1, 12.6, 0xffe6bd);
      box('accent', s * (outer + .08), hood + .25, 0, .18, 3.75, .72, grey);
    }
    // 통로 상부의 회백색 패널과 음영 줄눈. 세로 등은 기존 높이에 둔다.
    box('stone', 0, o.passCeil, 0, W.xIn * 2, 1.6, o.passD * 2, 0x8a8883);
    for (let ix = -3; ix < 3; ix++) for (let iz = -5; iz < 5; iz++) {
      const x = ix * 1.4, z = iz * o.passD / 5, y = o.passCeil - .04;
      const p = (u, v) => V(x + u, y, z + v);
      quad('stone', p(0, 0), p(1.37, 0), p(1.37, 2.17), p(0, 2.17), DOWN, (ix + iz) % 2 ? 0xe4e2dd : 0xd2d3d0);
    }
    for (const sx of [-2.6, 2.6]) {
      box('accent', sx, o.passCeil - .12, 0, .45, .11, o.passD * 2, 0x5c6268);
      box('glow', sx, o.passCeil - .16, 0, .25, .14, o.passD * 2 - 1.2, 0xffe6bd);
    }
    // 위성사진의 어두운 중앙 바닥과 양 끝의 흰 보. 상징과 문구는 생략한다.
    const lintel = o.passCeil + 1.6;
    box('stone', 0, lintel, 0, W.xIn * 2, .12, o.passD * 2 - 5, 0x5d5c55);
    for (const f of [-1, 1]) {
      const z = f * (o.passD + .5);
      box('stone', 0, lintel, z - f * 1.5, W.xIn * 2, 4.55, 3, 0xc7c8c7);
      box('stone', 0, lintel + 4.55, z - f * .22, W.xIn * 2, 1.35, .44, 0xd7d8d6);
      for (let i = -3; i < 3; i++) {
        const x = (i + .5) * 1.4;
        const p = (u, h) => V(x + u, lintel + h, z + f * .035);
        quad('accent', p(-.68, .14), p(.68, .14), p(.68, 5.77), p(-.68, 5.77), D(0, f), i % 2 ? 0xeceae3 : 0xe1e1de);
      }
      box('accent', 0, lintel + 1.82, z + f * .18, 8.48, .12, .22, 0x9b927d);
      box('glow', 0, lintel + 1.78, z + f * .23, 8.22, .06, .14, 0xffdaa4);
    }
    // 날개 밑은 사신도 원화 대신 네 가지 바탕색, 곡선과 마름모로 구성한다.
    for (const s of [-1, 1]) {
      const row = i => {
        const v = i * 2 / NV - 1;
        const p = (u, y) => V(s * (W.xIn + u * (wTip(v) - W.xIn)), y, v * W.hd);
        const wave = .067 * Math.sin(v * 2 * Math.PI);
        return {
          top: u => p(u, wTop(v)), low: (u, offset = 0) => p(u, soffit(v) + offset),
          stops: [0, .15 + wave, .26 + wave, .48 + wave, .65 + wave, .79 + wave, 1],
          scroll: .5 + wave + .052 * Math.sin(v * 4 * Math.PI),
          width: .012 + .078 * Math.sin(v * Math.PI) ** 2,
        };
      };
      for (const i of [0, NV]) {
        const { top, low } = row(i);
        quad('accent', top(0), top(1), low(1), low(0), D(0, i ? 1 : -1), 0xeceae4);
        A.beam('glow', ...low(0), ...low(1), .07, 0xffd9a0);
      }
      for (let i = 0; i < NV; i++) {
        const a = row(i), b = row(i + 1), front = i >= NV / 2;
        quad('accent', a.top(0), a.top(1), b.top(1), b.top(0), UP, i % 2 ? 0x94a193 : 0x919e90);
        quad('accent', a.top(1), b.top(1), b.low(1, .1), a.low(1, .1), D(s, 0), 0xebe6dc);
        quad('stone', a.top(0), b.top(0), b.low(0), a.low(0), D(-s, 0), 0xd8d2c6);
        quad('glow', a.low(1, .1), b.low(1, .1), b.low(1), a.low(1), D(s, 0), 0xffd9a0);
        const ink = s < 0 ? (front ? 0x184e95 : 0x9297aa) : (front ? 0xb12439 : 0x272956);
        const colors = [0xa62639, 0xf0dfbc, ink, front === (s > 0) ? 0x1f3883 : 0xac2635, 0xefdbb4, 0x182e70];
        for (let k = 0; k < colors.length; k++)
          quad('heritage', a.low(a.stops[k]), a.low(a.stops[k + 1]), b.low(b.stops[k + 1]), b.low(b.stops[k]), DOWN, colors[k], 1.45);
        // 같은 단면 두 점 사이를 보간해 장식이 굽은 천장에서 뜨지 않게 한다.
        const ribbon = (r, k) => r.low(r.scroll + k * r.width, -.04);
        for (const [l, h, c] of [[-.45, -.15, 0xf0bd72], [-.15, .52, front ? 0x409e90 : 0x775b88]])
          quad('heritage', ribbon(a, l), ribbon(a, h), ribbon(b, h), ribbon(b, l), DOWN, c, 1.4);
        for (const k of [1, 4]) {
          const middle = r => (r.stops[k] + r.stops[k + 1]) / 2;
          const pa = a.low(middle(a)), pb = b.low(middle(b));
          const axis = D(s, 0);
          const tile = (t, u) => pa.map((p, j) => p + (pb[j] - p) * t + (j === 1 ? -.035 : axis[j] * u));
          for (let n = 0; n < 4; n++) {
            const t = (n + .5) / 4, u = .49 * Math.sin(i * 3 + n * 4);
            quad('heritage', tile(t - .115, u + .12), tile(t, u + .38), tile(t + .115, u - .12), tile(t, u - .38), DOWN, [0x152038, 0x9e2028, 0x266876][(i + n + k) % 3], 1.2);
          }
        }
      }
    }
    // 서쪽 수조 두 칸: 위성사진의 흰 바닥과 고인 물. 겨울에는 물을 빼 둔다 (깊이는 추정).
    const { basin: q } = o, F = q.y;
    for (const s of [-1, 1]) {
      const at = (x, z, y = F) => V(s * x, y, z), mx = (q.x0 + q.x1) / 2, mz = (q.z0 + q.z1) / 2;
      quad('stone', at(q.x0, q.z0), at(q.x1, q.z0), at(q.x1, q.z1), at(q.x0, q.z1), UP, 0xcdc9bb, 1, .3);
      for (let i = 0; i < 14; i += 2) {
        const r = i => {
          const t = i % 14 * Math.PI / 7, k = .72 + .1 * Math.sin(3 * t + s) + .06 * Math.cos(5 * t);
          return at(mx + Math.cos(t) * (q.x1 - q.x0) / 2 * k, mz + Math.sin(t) * (q.z1 - q.z0) / 2 * k, F + .02);
        };
        quad('accent', at(mx, mz, F + .02), r(i), r(i + 1), r(i + 2), UP, 0x5f6a4c);
      }
      for (const x of [q.x0, q.x1]) box('stone', s * x, F - 1, mz, .5, 1.2, q.z1 - q.z0 + .5, 0xd6d1c4);
      for (const z of [q.z0, q.z1]) box('stone', s * mx, F - 1, z, q.x1 - q.x0 - .5, 1.2, .5, 0xd6d1c4);
    }
    const f = o.flame, y0 = f.y0, [x, z] = P(0, f.lz);
    box('stone', 0, y0 - 0.9, f.lz, 6.2, 1.25, 6.2, 0xc4bdb0);
    // 올림픽공원 '평화의 성화'. 지름 4.1m, 높이 0.75m, 원형 화강석과 팔각 화구.
    // 기단의 세 언어 새김은 문장을 옮기지 않고 짧은 획으로만 나타낸다.
    const y = y0 + 1.1, ring = (i, r, h = y) => {
      const t = (i + .5) * Math.PI / 12;
      return V(r * Math.cos(t), h, f.lz + r * Math.sin(t));
    };
    const lip = (i, h) => ring(i, i % 3 === 1 ? 1.18 : 1.18 * Math.cos(Math.PI / 8) / Math.cos(Math.PI / 24), h);
    for (let i = 0; i < 24; i++) {
      const a = lip(i);
      quad('stone', ring(i, 2.05), ring(i + 1, 2.05), lip(i + 1), a, UP, 0xe0dbd2);
      if (i % 3 === 1) quad('accent', a, lip(i + 3), lip(i + 3, y - .14), lip(i, y - .14), [x - a[0], 0, z - a[2]], 0x866343);
      const p = (u, h) => ring(i + u, 2.05 * Math.cos(Math.PI / 24) / Math.cos((u - .5) * Math.PI / 12), y - h);
      const slab = (l, r, t, b, c = 0xc8beb1) => quad('stone', p(l, t), p(r, t), p(r, b), p(l, b), [a[0] - x, 0, a[2] - z], c);
      if ([3, 5, 7].includes(i % 12)) {
        slab(0, .12, 0, .75);
        slab(.88, 1, 0, .75);
        for (let j = 0; j < 5; j++) {
          const h = .2 + j * .08;
          slab(.12, .88, j ? h - .055 : 0, h);
          slab(.12, .88, h, h + .025, 0x584337);
        }
        slab(.12, .88, .545, .75);
      } else slab(0, 1, 0, .75);
    }
    A.frustum('dark', x, y - .19, z, 1.18, 1.18, 1.18, 1.18, .05, 8, ry, 0x282023);
    A.frustum('glow', x, y - .14, z, .37, .37, .02, .02, 1.06, 7, ry, 0xffbd49);
    for (let i = 0; i < 6; i++) A.frustum('glow', ...ring(4 * i, .29, y - .14), .2, .18, .02, .02, .48 + i % 4 * .13, 5, ry, 0xff6815);
    for (const lz of [-2.2, 2.2]) for (const lx of [-2.2, 2.2]) box('glow', lx, y - .75, f.lz + lz, .3, .12, .3, 0xffe2b0);
  }

  return buildPeaceGate;
};
