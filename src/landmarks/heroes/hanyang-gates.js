// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, hanyang-gates (src/landmarks/index.js에서 무변경 이전)
import { HANYANG_GATE_SPECS } from '../index.js';

export function buildHanyangGate(A, o) {
  const ry = o.ry;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const box = (b, lx, y, lz, w, h, d, hex) => {
    const [x, z] = P(lx, lz);
    A.box(b, x, y, z, w, h, d, ry, hex);
  };
  const col = (lx, y, lz, r, h) => {
    const [x, z] = P(lx, lz);
    A.frustum('heritage', x, y, z, r, r, r * 0.9, r * 0.9, h, 8, 0, 0xa12e22, 0, 0, false, false);
  };
  const W = o.baseW, D = o.baseD, top = o.baseTop, pw = o.passW;
  const hw = W * 0.5, hd = D * 0.5;

  // 1) 석축 기단 (-1.5m 지반 스커트) + 단일 홍예문 (보행 통과 -pw/2..+pw/2)
  A.archPortalWall(0, -1.5, 0, W, top + 1.5, D, ry, [{ x0: -pw * 0.5, x1: pw * 0.5, h: o.passH + 1.5 }], o.stoneHex, 0x15110e);
  // 홍예 통로 바닥: 화강석 박석(예전엔 땅이 그대로 보여 공원 잔디가 깔려 있었음). 윗면은 기준 지면 + 25 cm(통로 안 지형 기울기를 덮음)
  box('stone', 0, -0.6, 0, pw + 0.1, 0.85, D + 0.4, 0xa9a397);
  // 지대석 (좌,우 육축만, 통로 바닥 단차 0)
  for (const s of [-1, 1]) {
    const cx = s * (pw * 0.5 + (hw - pw * 0.5) * 0.5 + 0.2);
    box('stone', cx, -0.6, 0, hw - pw * 0.5 + 0.4, 0.95, D + 0.7, 0xb9b1a2);
  }
  // 홍예 천장 야간 조명 (통로 중앙 상단)
  box('glow', 0, o.passH - 0.55, 0, 0.22, 0.18, D - 1.2, 0xffd9a0);

  // 2) 여장 (전,후면 성가퀴 요철)
  for (const s of [-1, 1]) {
    box('stone', 0, top, s * (hd - 0.45), W - 0.4, 0.7, 0.9, 0xdcd5c9);
    for (let x = -hw + 1.6; x <= hw - 1.6; x += 3.4) {
      box('stone', x, top + 0.7, s * (hd - 0.45), 2.1, 0.6, 0.8, 0xe4ddd0);
    }
  }

  // 3) 복원 성곽 날개 (석축 측면에서 이어지는 낮은 성벽 + 여장)
  for (const wg of o.wings) {
    const cx = wg.dir * (hw + wg.len * 0.5 - 0.2);
    box('stone', cx, -2.0, -0.8, wg.len, top + 0.4, 6.0, 0xc5bdae);
    box('stone', cx, top - 1.6, 1.85, wg.len, 0.65, 0.7, 0xdcd5c9);
    for (let k = 0.9; k < wg.len - 0.5; k += 2.8) {
      box('stone', wg.dir * (hw + k), top - 0.95, 1.85, 1.6, 0.55, 0.65, 0xe4ddd0);
    }
  }

  // 4) 반원 옹성 (정면 바깥, 북측 보행 개구부)
  if (o.ongseong) {
    const og = o.ongseong;
    const [ox, oz] = P(0, hd);
    A.splitArcWall('stone', ox, -2.5, oz, og.r, og.r, og.r - 0.25, og.r - 0.25, og.h + 2.5, og.a0, og.a1, og.segs, og.thick, ry, o.stoneHex);
    A.splitArcWall('stone', ox, og.h, oz, og.r - 0.25, og.r - 0.25, og.r - 0.25, og.r - 0.25, 0.75, og.a0, og.a1, og.segs, 0.85, ry, 0xdcd5c9);
  }

  // 5) 1층 문루, 어두운 목조 판문 코어 + 창방 + 주홍 원형 열주
  const L1 = o.l1;
  // 석축 상단에서 열주 밑면까지 이어지는 문루 바닥.
  box('stone', 0, top, 0, L1.w + 0.9, L1.y - top, L1.d + 1.6, o.stoneHex);
  box('dark', 0, L1.y, 0, L1.w, L1.h, L1.d, 0x5a2a20); // 판문,벽: 주칠(검붉은 밤색). 예전 0x261a16은 그늘에서 새까맸음
  box('heritage', 0, L1.y, 0, L1.w + 0.6, 0.45, L1.d + 0.4, 0x8f2d22);
  const sp1 = L1.w / (L1.cols - 1);
  for (let i = 0; i < L1.cols; i++) {
    const lx = -L1.w * 0.5 + i * sp1;
    col(lx, L1.y, L1.d * 0.5 + 0.35, 0.40, L1.h);
    col(lx, L1.y, -L1.d * 0.5 - 0.35, 0.40, L1.h);
  }
  box('glow', 0, L1.y + L1.h - 0.25, L1.d * 0.5 + 0.95, L1.w + 2, 0.22, 0.22, 0xffd28a);
  box('glow', 0, L1.y + L1.h - 0.25, -L1.d * 0.5 - 0.95, L1.w + 2, 0.22, 0.22, 0xffd28a);
  A.koreanRoof(0, o.roof1.y, 0, o.roof1.w, o.roof1.d, o.roof1.h, ry, 0x343a41, 0x255a45, 0x4f5761);

  // 6) 2층 문루 + 세로 현판 + 상층 우진각 지붕
  const L2 = o.l2;
  box('dark', 0, L2.y, 0, L2.w, L2.h, L2.d, 0x5a2a20);
  const sp2 = L2.w / (L2.cols - 1);
  for (let i = 0; i < L2.cols; i++) {
    const lx = -L2.w * 0.5 + i * sp2;
    col(lx, L2.y, L2.d * 0.5 + 0.3, 0.34, L2.h);
    col(lx, L2.y, -L2.d * 0.5 - 0.3, 0.34, L2.h);
  }
  if (o === HANYANG_GATE_SPECS.sungnyemun) {
    // 국가유산청 현판의 외곽과 먹판 비례를 문루 모델에 맞춰 축소했다.
    box('heritage', 0, L2.y + 0.25, L2.d * 0.5 + 0.55, 1.63, 2.43, 0.2, 0x38634f);
    box('heritage', 0, L2.y + 0.39, L2.d * 0.5 + 0.66, 0.79, 2.15, 0.06, 0xaf894a);
    box('accent', 0, L2.y + 0.525, L2.d * 0.5 + 0.72, 0.69, 1.88, 0.08, 0x1f1b18);
  } else {
    box('heritage', 0, L2.y + 0.25, L2.d * 0.5 + 0.55, 1.75, 2.45, 0.2, 0x5a3a22); // 현판 테두리
    box('accent', 0, L2.y + 0.4, L2.d * 0.5 + 0.68, 1.3, 2.1, 0.12, 0x1f1b18);     // 현판 바탕(먹색)
  }
  box('glow', 0, L2.y + L2.h - 0.2, L2.d * 0.5 + 0.8, L2.w + 1.5, 0.2, 0.2, 0xffd28a);
  box('glow', 0, L2.y + L2.h - 0.2, -L2.d * 0.5 - 0.8, L2.w + 1.5, 0.2, 0.2, 0xffd28a);
  A.koreanRoof(0, o.roof2.y, 0, o.roof2.w, o.roof2.d, o.roof2.h, ry, 0x30353c, 0x255a45, 0x4f5761);
}

export function buildSungnyemun(A) { buildHanyangGate(A, HANYANG_GATE_SPECS.sungnyemun); }

export function buildHeunginjimun(A) { buildHanyangGate(A, HANYANG_GATE_SPECS.heunginjimun); }
