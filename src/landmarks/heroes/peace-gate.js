// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — peace-gate (src/landmarks/index.js에서 무변경 이전)
import { PEACE_GATE_SPEC, UV_METRIC, LandmarkAssembler, peaceGateBlockPts } from '../index.js';

export function buildPeaceGate(A) {
  const o = PEACE_GATE_SPEC, ry = o.ry, W = o.wing;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const D = (lx, lz) => { const [x, z] = P(lx, lz); return [x, 0, z]; };
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  const box = (b, lx, y, lz, w, h, d, hex) => { const [x, z] = P(lx, lz); A.box(b, x, y, z, w, h, d, ry, hex); };
  // 법선이 ref 방향을 향하도록 감기 순서를 자동 보정하는 사각면
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const [r, g, bl] = A.rgb(hex, shade);
    const uM = Math.hypot(ux, uy, uz) / UV_METRIC;
    const vM = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
    if (nx * ref[0] + ny * ref[1] + nz * ref[2] >= 0) A.b[bucket].pushQuad(...a, ...b, ...c, ...d, r, g, bl, uM, vM);
    else A.b[bucket].pushQuad(...d, ...c, ...b, ...a, r, g, bl, uM, vM);
  };
  // 로컬 다각형 직립 압출 (팬 중심 fx,fz · 선택적 상·하단 캡)
  const prism = (bucket, pts, fx, fz, y0, h, hex, capTop = true, capBot = false) => {
    const R = LandmarkAssembler.orientPoly(pts);
    const g = A.b[bucket], n = R.length, y1 = y0 + h;
    const c = P(fx, fz);
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n];
      const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
      const sh = 0.86 + 0.14 * Math.abs(Math.cos(Math.atan2(pb[1] - pa[1], pb[0] - pa[0])));
      const [r, gg, bl] = A.rgb(hex, sh);
      g.pushQuad(pa[0], y0, pa[1], pb[0], y0, pb[1], pb[0], y1, pb[1], pa[0], y1, pa[1], r, gg, bl,
        Math.hypot(b[0] - a[0], b[1] - a[1]) / UV_METRIC, h / UV_METRIC);
      if (capTop) {
        const [rT, gT, bT] = A.rgb(hex, 1.04);
        g.pushTri(c[0], y1, c[1], pa[0], y1, pa[1], pb[0], y1, pb[1], rT, gT, bT,
          0, 0, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC);
      }
      if (capBot) {
        const [rB, gB, bB] = A.rgb(hex, 0.72);
        g.pushTri(c[0], y0, c[1], pb[0], y0, pb[1], pa[0], y0, pa[1], rB, gB, bB,
          0, 0, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC);
      }
    }
  };
  const tipX = lz => o.tipIn + (o.halfL - o.tipIn) * (lz / o.halfD) ** 2;

  // 날개 곡면 파라미터: u 0(통로 측)→1(날개 끝), v −1(동측 면)→+1(서측 면)
  const wTip = v => W.tipIn + (W.tipOut - W.tipIn) * v * v;
  const wX = (u, v) => W.xIn + (wTip(v) - W.xIn) * u;
  const wTop = (u, v) => W.yIn + (W.yTip - W.yIn) * Math.pow(u, 1.15) + W.curl * Math.pow(Math.abs(v), 3) * (0.35 + 0.65 * u);
  const wTh = (u, v) => (W.thIn + (W.thTip - W.thIn) * u) * (1 - 0.45 * v ** 4);
  const wBottomAt = (lx, lz) => {
    const v = Math.max(-1, Math.min(1, lz / W.hd));
    const u = Math.max(0, Math.min(1, (Math.abs(lx) - W.xIn) / (wTip(v) - W.xIn)));
    return wTop(u, v) - wTh(u, v);
  };

  // 1) 본체 2동 (양 날개 아래 4층 매스, 오목 날개 끝 외곽)
  for (const s of [-1, 1]) {
    const fx = s * 13;
    prism('stone', peaceGateBlockPts(s, -0.35), fx, 0, o.skirt, 0.6 - o.skirt, 0xbdb5a7);            // 화강석 기단
    prism('dark', peaceGateBlockPts(s, 1.3), fx, 0, 0.6, 3.7, 0x1d2329, false);                     // 1층 후퇴 유리 로비
    prism('stone', peaceGateBlockPts(s, 0), fx, 0, 4.3, o.bodyTop - 4.3, 0xe2dccf, true, true);     // 2~4층 노출콘크리트 (캔틸레버 하부 소핏)
    prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, 4.3, 0.28, 0xcfc8ba, false);                 // 층 돌림띠
    prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, 7.4, 0.28, 0xcfc8ba, false);
    prism('stone', peaceGateBlockPts(s, -0.4), fx, 0, o.bodyTop, 0.65, 0xeee9df, true, true);       // 상부 코니스
    // 1층 열주 (전·후면 + 오목 끝단)
    for (const f of [-1, 1]) {
      for (let lx = 6.8; lx <= 28.5; lx += 3.6) box('stone', s * lx, 0.6, f * (o.halfD - 0.5), 0.9, 3.7, 0.9, 0xe8e3d8);
    }
    for (const lz of [-13, -6.5, 0, 6.5, 13]) box('stone', s * (tipX(lz) - 0.5), 0.6, lz, 0.9, 3.7, 0.9, 0xe8e3d8);
    // 통로 내벽 화강석 징두리
    box('accent', s * (o.passHW - 0.06), -0.6, 0, 0.12, 3.0, o.passD * 2, 0x9c9488);
    // 통로 문설주 파일론 (지면 → 날개 밑면) + 기초 업라이트
    for (const f of [-1, 1]) {
      const lz = f * (o.halfD - 0.9);
      const topY = wBottomAt(s * 5.25, lz) + 0.05;
      box('stone', s * 5.25, o.skirt, lz, 2.1, topY - o.skirt, 1.8, 0xe9e4d9);
      box('glow', s * 5.25, 0.6, f * (o.halfD + 0.2), 1.4, 0.16, 0.24, 0xffe2b0);
      box('glow', s * 17.5, o.bodyTop - 0.28, f * (o.halfD + 0.06), 22, 0.18, 0.12, 0xffdcaa); // 코니스 하부 라인 조명
    }
    // 본체 지붕 → 날개 밑면 경사 받침 기둥 (3열 × 4행)
    for (const lx of [10, 15.5, 20.5]) {
      for (const lz of [-13.5, -5, 5, 13.5]) {
        const [x, z] = P(s * lx, lz);
        const y0 = o.bodyTop + 0.65, y1 = wBottomAt(lx, lz) + 0.04;
        A.frustum('stone', x, y0, z, 0.55, 0.55, 0.4, 0.4, y1 - y0, 4, ry + Math.PI / 4, 0xe4dfd4, 0, 0, false, false);
      }
    }
  }

  // 2) 중앙 보행 통과 통로: 천장 슬래브 + 사신도(동 청룡 · 서 백호) 천장화 + 상부 크라운 + 양면 현판
  box('stone', 0, o.passCeil, 0, o.passHW * 2 + 0.2, 1.6, o.passD * 2, 0xe6e1d6);
  {
    const NX = 4, NZ = 10, hw = o.passHW, y = o.passCeil - 0.02;
    for (let ix = 0; ix < NX; ix++) {
      for (let iz = 0; iz < NZ; iz++) {
        const x0 = -hw + (2 * hw * ix) / NX, x1 = -hw + (2 * hw * (ix + 1)) / NX;
        const z0 = -o.passD + (2 * o.passD * iz) / NZ, z1 = -o.passD + (2 * o.passD * (iz + 1)) / NZ;
        const border = ix === 0 || ix === NX - 1 || iz === 0 || iz === NZ - 1;
        const east = iz < NZ / 2, k = (ix + iz) % 3;
        const hex = border ? ((ix + iz) % 2 ? 0x2c6e58 : 0xa3312a)
          : east ? (k === 0 ? 0x2f8a6a : k === 1 ? 0x2a5f8f : 0xd9a33a)   // 청룡: 청록·군청·금
            : (k === 0 ? 0xe8e4da : k === 1 ? 0x4a4f5a : 0xcfc6b2);       // 백호: 백·먹·담황
        quad('heritage', V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), DOWN, hex, 1.3);
      }
    }
  }
  box('glow', -2.6, o.passCeil - 0.16, 0, 0.25, 0.14, o.passD * 2 - 1.2, 0xffe6bd);
  box('glow', 2.6, o.passCeil - 0.16, 0, 0.25, 0.14, o.passD * 2 - 1.2, 0xffe6bd);
  box('stone', 0, o.passCeil + 1.6, 0, W.xIn * 2, 1.4, o.passD * 2 + 1.0, 0xece7dc);
  for (const f of [-1, 1]) {
    box('heritage', 0, o.passCeil + 0.15, f * (o.passD + 0.07), 5.6, 1.3, 0.14, 0x6b4a2a);   // 현판 테
    box('accent', 0, o.passCeil + 0.3, f * (o.passD + 0.15), 5.0, 1.0, 0.08, 0x1d2a44);      // 현판 바탕(문자 미표현)
  }

  // 3) 양날개 경사 지붕 (외향 상승 + 처마 반곡, 상면 진회색 · 밑면 단청 사신도 · 백색 처마 페시아)
  const NU = 10, NV = 12;
  const paint = (s, iu, iv) => {
    if (iv === 0 || iv === NV - 1 || iu === NU - 1) return (iu + iv) % 2 ? 0x2c6e58 : 0x2b5a96; // 뇌록·군청 테두리
    if (iv === 1 || iv === NV - 2 || iu === NU - 2) return 0xa3312a;                           // 주홍 띠
    if (iu === 0) return 0xe6dfcf;                                                              // 내측 백색 띠
    const k = (iu + Math.round(Math.abs(iv - (NV - 1) / 2))) % 3;
    return s > 0
      ? (k === 0 ? 0xd9a33a : k === 1 ? 0xc0412c : 0xe0703a)   // 남측 날개 주작: 금·주홍·등황 깃털
      : (k === 0 ? 0x2f7d74 : k === 1 ? 0x1f2a44 : 0x37476b);  // 북측 날개 현무: 청록·흑남·남청 귀갑
  };
  for (const s of [-1, 1]) {
    const T = (iu, iv) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v), v * W.hd); };
    const B = (iu, iv, dy = 0) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v) - wTh(u, v) - dy, v * W.hd); };
    for (let iu = 0; iu < NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        quad('stone', T(iu, iv), T(iu + 1, iv), T(iu + 1, iv + 1), T(iu, iv + 1), UP, 0x5a6068, 0.94 + 0.08 * (iu / NU));
        quad('heritage', B(iu, iv), B(iu + 1, iv), B(iu + 1, iv + 1), B(iu, iv + 1), DOWN, paint(s, iu, iv), 1.4); // 그늘진 처마 밑 단청 가독성 보정
      }
      // 전·후면 처마 페시아 + 야간 처마 라인 조명
      quad('accent', T(iu, 0), T(iu + 1, 0), B(iu + 1, 0), B(iu, 0), D(0, -1), 0xebe6dc);
      quad('accent', T(iu, NV), T(iu + 1, NV), B(iu + 1, NV), B(iu, NV), D(0, 1), 0xebe6dc);
      A.beam('glow', ...B(iu, 0, 0.08), ...B(iu + 1, 0, 0.08), 0.07, 0xffd9a0);
      A.beam('glow', ...B(iu, NV, 0.08), ...B(iu + 1, NV, 0.08), 0.07, 0xffd9a0);
    }
    for (let iv = 0; iv < NV; iv++) {
      quad('accent', T(NU, iv), T(NU, iv + 1), B(NU, iv + 1), B(NU, iv), D(s, 0), 0xebe6dc);   // 날개 끝 페시아
      quad('stone', T(0, iv), T(0, iv + 1), B(0, iv + 1), B(0, iv), D(-s, 0), 0xd8d2c6);       // 통로 측 단면
      A.beam('glow', ...B(NU, iv, 0.08), ...B(NU, iv + 1, 0.08), 0.07, 0xffd9a0);
    }
  }

  // 4) 평화의 성화대 (서측 진입축 · 화강석 2단 기단 + 석주 + 청동 성화반 + 야간 발광 불꽃)
  {
    const f = o.flame, y0 = f.y0;
    box('stone', 0, y0 - 0.9, f.lz, 6.2, 1.25, 6.2, 0xc4bdb0);
    box('stone', 0, y0 + 0.35, f.lz, 4.6, 0.5, 4.6, 0xd2ccc0);
    box('accent', 0, y0 + 0.9, f.lz + 2.34, 1.5, 0.75, 0.08, 0x7a6440);                      // 서울 평화 선언 동판(문자 미표현)
    const [x, z] = P(0, f.lz);
    A.frustum('stone', x, y0 + 0.85, z, 0.95, 0.95, 0.72, 0.72, 3.1, 8, ry, 0xe0dacf);
    A.frustum('accent', x, y0 + 3.95, z, 0.72, 0.72, 1.65, 1.65, 0.85, 14, ry, 0x8a6a3c, 0, 0, false, true); // 청동 성화반
    A.frustum('dark', x, y0 + 4.6, z, 1.5, 1.5, 1.5, 1.5, 0.1, 14, ry, 0x1a1512);             // 성화반 내부
    A.frustum('heritage', x, y0 + 4.7, z, 1.05, 1.05, 0.12, 0.12, 2.1, 9, ry, 0xff8a24, 0, 0, false, false);   // 외염(등황, 난색 발광 버킷)
    A.frustum('glow', x, y0 + 4.7, z, 0.62, 0.62, 0.04, 0.04, 3.0, 7, ry + 0.4, 0xffd36a, 0, 0, false, false);    // 백열 내염 코어
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      A.frustum('heritage', x + Math.cos(a) * 0.55, y0 + 4.7, z + Math.sin(a) * 0.55, 0.36, 0.36, 0.03, 0.03, 1.5 + 0.35 * k, 6, ry, 0xffa030, 0, 0, false, false);
    }
    for (const [lx, lz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) {
      box('glow', lx, y0 + 0.85, f.lz + lz, 0.3, 0.12, 0.3, 0xffe2b0);                      // 기단 업라이트
    }
  }
}
