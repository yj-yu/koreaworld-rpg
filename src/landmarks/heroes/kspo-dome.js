// [A19] 올림픽체조경기장 KSPO DOME (송파구 방이동 올림픽공원 · 1986 개관 · 세계 최초 원형 케이블 서스펜션 PTFE 돔 + 외주 경사 V-스트럿 + 야간 링 LED)
import { KSPO_DOME_SPEC, localFrame } from '../index.js';

export function buildKspoDome(A) {
  const o = KSPO_DOME_SPEC;
  const N = o.segs, SK = o.skirt;
  const PI2 = Math.PI * 2;
  const ptR = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

  // 1) 원형 콘크리트 콘코스 기단 (남측 HDEM -2.11m 경사 대응 -3.4m 스커트) + 갓돌 + 상단 기단 드럼
  A.frustum('stone', 0, SK, 0, o.plinthR, o.plinthR, o.plinthR, o.plinthR, o.plinthY - SK, N, 0, 0xcac3b6);
  A.ringShell('stone', 0, o.plinthY - 0.16, 0, o.plinthR - 1.4, o.plinthR + 0.65, o.plinthR - 1.4, o.plinthR + 0.65, 0.36, N, 1, 0, 0xe0dad0);
  A.ringShell('stone', 0, o.plinthY + 0.02, 0, o.drumR + 2.2, o.drumR + 4.4, o.drumR + 2.2, o.drumR + 4.4, 0.08, N, 1, 0, 0xb8b1a4);
  A.frustum('stone', 0, o.plinthY, 0, o.drumR + 1.6, o.drumR + 1.6, o.drumR, o.drumR, o.foyerY - o.plinthY, N, 0, 0xd4cec2);
  A.ringShell('stone', 0, o.foyerY - 0.18, 0, o.drumR - 0.5, o.drumR + 0.45, o.drumR - 0.5, o.drumR + 0.45, 0.24, N, 1, 0, 0xe4dfd5);

  // 방사형 8방향 진입 대계단 및 경사 측벽 (올림픽공원 광장 접속 · 계단 구배 추종 단차 소맷돌)
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * PI2;
    const { box, stairs } = localFrame(A, ang);
    const hw = k % 2 === 0 ? 7.2 : 4.8;
    const run = stairs(-hw, hw, o.plinthR - 0.2, 1, o.plinthY, -2.0, 0.42, 0xd2cbc0);
    for (const s of [-1, 1]) {
      for (let t = 0; t < 4; t++) {
        const yTop = o.plinthY + 0.22 - t * 1.12;
        box('stone', s * (hw + 0.38), SK, o.plinthR - 0.1 + run * (t + 0.5) / 4, 0.72, yTop - SK, run / 4 + 0.08, 0xc4bdb0);
      }
    }
    box('glow', 0, o.plinthY + 0.04, o.plinthR + 0.2, hw * 1.9, 0.14, 0.22, 0xffe0a4);
  }

  // 2) 360° 후퇴 유리 포이어 로비(y=5.2..11.4m) + 외주 콘크리트 압축링 페시아 + 강철 트러스 링 & 경사 V-스트럿 24쌍
  A.frustum('glass', 0, o.foyerY, 0, o.foyerR, o.foyerR, o.foyerR, o.foyerR, 6.2, N, 0, 0x8fb0c8, 3.2, 3.6, false);
  // 압축링 페시아 & 깊은 처마 소핏
  A.ringShell('stone', 0, 11.4, 0, 58.6, 63.2, 59.0, 63.4, 2.45, N, 1, 0, 0xdcd7ce);
  A.ringShell('metal', 0, 11.08, 0, 59.4, 63.6, 59.4, 63.6, 0.34, N, 1, 0, 0x4b5560);
  // 외주 강철 트러스 상·하현재 링 + 워렌 사재 32구간
  A.ringShell('metal', 0, 11.2, 0, 63.3, 64.1, 63.3, 64.1, 0.36, N, 1, 0, 0x7e8b98);
  A.ringShell('metal', 0, 13.68, 0, 62.6, 63.5, 62.6, 63.5, 0.42, N, 1, 0, 0x9aa7b4);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * PI2, a1 = ((i + 1) / N) * PI2, am = (a0 + a1) * 0.5;
    A.beam('metal', ...ptR(63.7, a0, 11.38), ...ptR(63.05, am, 13.85), 0.16, 0x8693a0);
    A.beam('metal', ...ptR(63.05, am, 13.85), ...ptR(63.7, a1, 11.38), 0.16, 0x8693a0);
  }
  // 24쌍 외주 경사 강철 V-스트럿 + 기단 받침 주초 + 야간 상향 투광등
  const NV = 24, dV = PI2 / NV;
  for (let i = 0; i < NV; i++) {
    const a = (i + 0.5) * dV;
    const base = ptR(65.4, a, o.plinthY + 0.45);
    const [bx, , bz] = base;
    A.box('stone', bx, o.plinthY - 0.1, bz, 1.5, 0.72, 1.5, -a, 0xcac3b6);
    A.beam('metal', ...base, ...ptR(63.4, a - dV * 0.44, 13.55), 0.30, 0xd8dfe6);
    A.beam('metal', ...base, ...ptR(63.4, a + dV * 0.44, 13.55), 0.30, 0xd8dfe6);
    A.beam('metal', ...ptR(64.4, a, 7.8), ...ptR(o.foyerR + 0.3, a, 7.8), 0.22, 0x8e9aa6);
    A.box('glow', bx * 0.992, o.plinthY + 0.62, bz * 0.992, 0.62, 0.24, 0.62, -a, 0xffdca0);
  }

  // 3) 반투명 백색 PTFE 케이블 서스펜션 돔 지붕 (David Geiger 4단 동심 텐션링 + 방사형 골·마루 물결 셸)
  const rings = [
    { r: 62.6, y: 13.9, col: 0xe6edf4 },
    { r: 47.2, y: 19.8, col: 0xedf2f7 },
    { r: 32.0, y: 24.6, col: 0xf3f6fa },
    { r: 17.6, y: 28.2, col: 0xf7f9fc },
    { r: 8.5, y: 29.9, col: 0xfafcff },
  ];
  const gAcc = A.b.accent;
  const domePt = (r, y, i, amp) => {
    const a = (i / N) * PI2;
    const wave = (i & 1 ? -0.45 : 1.0) * amp; // 16본 방사형 능선 케이블 ↔ 골짜기 케이블 텐션 필로우
    return [Math.cos(a) * r, y + wave, Math.sin(a) * r];
  };
  for (let j = 0; j < rings.length - 1; j++) {
    const R0 = rings[j], R1 = rings[j + 1];
    const amp0 = j === 0 ? 0.14 : 0.36, amp1 = j === rings.length - 2 ? 0.12 : 0.36;
    const stepDrop = j > 0 ? 0.45 : 0; // 동심 텐션링 단차 음영
    const [r0, g0, b0] = A.rgb(R0.col, 0.95);
    const [r1, g1, b1] = A.rgb(R1.col, 1.02);
    for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N;
      const p00 = domePt(R0.r, R0.y + stepDrop, i, amp0);
      const p10 = domePt(R0.r, R0.y + stepDrop, i1, amp0);
      const p11 = domePt(R1.r, R1.y, i1, amp1);
      const p01 = domePt(R1.r, R1.y, i, amp1);
      const sh = i & 1 ? 0.94 : 1.02;
      gAcc.pushQuad(...p10, ...p00, ...p01, ...p11,
        ((r0 + r1) * 0.5) * sh, ((g0 + g1) * 0.5) * sh, ((b0 + b1) * 0.5) * sh, 1, 1);
    }
  }

  // 동심 텐션링 강철 링 3단 + 플라잉 스트럿 + 16본 방사형 리지 케이블 리브
  for (let j = 1; j <= 3; j++) {
    const rk = rings[j];
    A.ringShell('metal', 0, rk.y - 0.08, 0, rk.r - 0.55, rk.r + 0.55, rk.r - 0.55, rk.r + 0.55, 0.56, N, 1, 0, 0x8d9aa7);
    // 동심 텐션링 야간 은은한 한색/백색 반투명 발광 띠
    A.ringShell('glow', 0, rk.y + 0.06, 0, rk.r + 0.42, rk.r + 0.72, rk.r + 0.42, rk.r + 0.72, 0.28, N, 1, 0, j === 2 ? 0xbfe2ff : 0xdcf0ff);
  }
  for (let i = 0; i < N; i += 2) {
    for (let j = 0; j < rings.length - 1; j++) {
      const R0 = rings[j], R1 = rings[j + 1];
      const a0 = domePt(R0.r, R0.y + (j > 0 ? 0.45 : 0) + 0.16, i, j === 0 ? 0.14 : 0.36);
      const a1 = domePt(R1.r, R1.y + 0.16, i, j === rings.length - 2 ? 0.12 : 0.36);
      A.beam('metal', ...a0, ...a1, 0.20, 0x9aa7b4);
      if (i % 4 === 0) A.beam('glow', a0[0], a0[1] + 0.14, a0[2], a1[0], a1[1] + 0.14, a1[2], 0.10, 0xcce8ff);
    }
  }

  // 4) 중앙 텐션 오큘러스 천창 랜턴 + 백색 PTFE 정상 캡 (최고 높이 ~31.7m)
  A.ringShell('metal', 0, 29.75, 0, 8.0, 9.0, 8.0, 9.0, 0.45, 16, 1, 0, 0x7c8a98);
  A.frustum('glass', 0, 30.1, 0, 8.35, 8.35, 8.2, 8.2, 0.95, 16, 0, 0xa2c4dc, 2.4, 2.0, false);
  A.dome('accent', 0, 31.0, 0, 8.6, 0.85, 8.6, 16, 3, 0xfafcff);
  A.ringShell('glow', 0, 30.2, 0, 8.42, 8.75, 8.42, 8.75, 0.36, 16, 1, 0, 0xffe4a8);

  // 5) 야간 외주 링 한색 LED 헤일로 + 처마 하부 난색 워시 조명 (TOD 자동 연동)
  A.ringShell('glow', 0, 13.72, 0, 63.48, 63.98, 63.48, 63.98, 0.38, N, 1, 0, 0x9ad8ff);
  A.ringShell('glow', 0, 11.12, 0, 62.65, 63.15, 62.65, 63.15, 0.28, N, 1, 0, 0xffd690);
  A.ringShell('glow', 0, o.foyerY + 0.08, 0, o.foyerR + 0.25, o.foyerR + 0.55, o.foyerR + 0.25, o.foyerR + 0.55, 0.24, N, 1, 0, 0xffe0a6);
}
