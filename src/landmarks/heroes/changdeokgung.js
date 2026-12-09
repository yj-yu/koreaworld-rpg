// [A17] 창덕궁 돈화문 · 인정전 (종로구 와룡동 · 국보 돈화문 5×2칸 중층 보행통과 정문 & 인정전 2단 월대 중층 팔작지붕 정전)
import { DONHWAMUN_SPEC, INJEONGJEON_SPEC, localFrame } from '../index.js';

// 1) 돈화문 (Donhwamun · 정면 5칸 × 측면 2칸 2층 목조 정문 · 중앙 3칸 보행 통과)
export function buildDonhwamun(A) {
  const o = DONHWAMUN_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const D = o.D, SK = o.skirt;
  const col = (lx, y0, lz, r, h) => {
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, y0, z, r, r, r * 0.9, r * 0.9, h, 10, 0, 0xa22d20, 0, 0, false, false);
  };

  // 화강석 장대석 기단: 중앙 3칸 보행 통로(lx=-6.6..+6.6)는 박석 바닥(y=0.45m로 동측 미세 경사 흡수), 좌·우 외곽 1칸은 높은 석축 기단
  box('stone', 0, -1.2, 0, 14.0, 1.65, 12.2, 0xd4cdc0); // 중앙 3칸 보행 통과 박석 바닥 (y=+0.45m)
  for (const dir of [1, -1]) {
    stairs(-6.6, 6.6, dir * 6.1, dir, 0.45, -0.35, 0.55, 0xd0c9bc);
  }
  // 좌·우 외곽 기단 및 궁장 석축 (동측 HDEM +2.2m 경사를 덮는 스커트 + 동측 단차 기단)
  for (const s of [-1, 1]) {
    const dSide = s > 0 ? 2.55 : D;
    box('stone', s * 9.5, SK, 0, 5.8, dSide - SK, 12.2, 0xc4bdb0);
    box('stone', s * 9.5, dSide - 0.22, 0, 6.2, 0.25, 12.6, 0xdad3c6);
    // 좌·우 궁장 담장 접속부 (화강석 기단 + 적갈 궁장벽 + 기와 얹음)
    box('stone', s * 13.6, SK, -0.5, 2.8, 2.8 - SK, 1.2, 0xc6bfb2);
    box('heritage', s * 13.6, 2.8, -0.5, 2.8, 1.5, 1.0, 0xb87654);
    box('heritage', s * 13.6, 4.3, -0.5, 3.1, 0.45, 1.5, 0x353b42);
  }

  // 1층 5×2칸 주홍 원기둥 (6×3 격자 = 18본) + 주초석 + 개방 판문 3쌍(90° 안쪽 열림) + 홍살
  const L1H = 4.6, y1Top = 0.45 + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) {
    const outer = ix === 0 || ix === o.c1x.length - 1;
    const baseY = ix === o.c1x.length - 1 ? 2.55 : (outer ? D : 0.45);
    for (const lz of o.c1z) {
      box('stone', o.c1x[ix], baseY, lz, 0.88, 0.34, 0.88, 0xd6cfc2);
      col(o.c1x[ix], baseY + 0.32, lz, 0.31, y1Top - baseY - 0.32);
    }
  }
  // 좌·우 외곽칸 회벽 마감 + 중앙 3칸 개방 판문(안쪽 열림) 및 문 위 홍살
  for (const s of [-1, 1]) {
    const dSide = s > 0 ? 2.55 : D;
    box('stone', s * 8.8, dSide + 0.1, 0, 3.9, y1Top - dSide - 0.5, 0.48, 0xdfd8cc);
    box('heritage', s * 8.8, dSide + 1.5, 0, 4.1, 0.24, 0.56, 0x7c251c);
  }
  for (let k = 1; k <= 3; k++) {
    const x0 = o.c1x[k] + 0.32, x1 = o.c1x[k + 1] - 0.32, w = (x1 - x0) * 0.44;
    for (const [ex, s] of [[x0, 1], [x1, -1]]) box('heritage', ex + s * 0.08, 0.48, -w * 0.55, 0.14, 3.55, w, 0x822219);
    box('heritage', (x0 + x1) * 0.5, 4.05, 0, x1 - x0, 0.28, 0.34, 0x6f281c);
    for (let lx = x0 + 0.22; lx < x1 - 0.12; lx += 0.36) box('heritage', lx, 4.33, 0, 0.07, 0.56, 0.07, 0x9f2a1f);
  }
  // 1층 창방·평방 단청 + 1층 곡선 팔작지붕 (OSM #31 외곽 29.5×15.8m 정합)
  for (const lz of [o.c1z[0], o.c1z[2]]) box('heritage', 0, y1Top - 0.44, lz, 22.8, 0.44, 0.44, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.44, 0, 0.44, 0.44, 10.4, 0x2b6650);
  A.koreanRoof(...V(0, y1Top + 0.72, 0), o.roof1.w, o.roof1.d, o.roof1.h, o.ry, 0x333940, 0x255b46, 0x4f5761);

  // 2층 문루 (5×2칸 누각 · 계자난간 · 분합문 격자벽 · 돈화문 현판 · 2층 팔작지붕 총고 ~16.1m)
  const y2 = y1Top + 2.45, L2H = 3.85, y2Top = y2 + L2H;
  box('heritage', 0, y2 - 0.34, 0, 20.6, 0.38, 9.6, 0x6c3b24);
  // 2층 사면 계자난간
  for (const s of [-1, 1]) {
    box('heritage', 0, y2 + 0.04, s * 4.55, 20.0, 0.24, 0.22, 0x8f2d22);
    box('heritage', 0, y2 + 0.82, s * 4.55, 20.2, 0.16, 0.26, 0x9e3224);
    box('heritage', s * 10.0, y2 + 0.04, 0, 0.22, 0.24, 9.1, 0x8f2d22);
    box('heritage', s * 10.0, y2 + 0.82, 0, 0.26, 0.16, 9.3, 0x9e3224);
  }
  for (const lx of o.c2x) {
    for (const lz of o.c2z) col(lx, y2, lz, 0.26, L2H);
  }
  // 2층 창호(분합문) 목조 벽체 + 중앙 한지 격자 + 돈화문 무문자 편액
  box('heritage', 0, y2 + 0.2, 0, 17.6, L2H - 0.6, 6.8, 0x6a2e20);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const cx = (o.c2x[k] + o.c2x[k + 1]) * 0.5;
      box('stone', cx, y2 + 1.0, s * 3.46, 2.7, 1.9, 0.12, 0xeadfc8);
    }
  }
  box('heritage', 0, y2Top - 0.85, o.c2z[1] + 0.62, 3.0, 1.25, 0.18, 0xb88e42);
  box('dark', 0, y2Top - 0.73, o.c2z[1] + 0.72, 2.55, 0.96, 0.10, 0x1b1815);
  A.koreanRoof(...V(0, y2Top + 0.65, 0), o.roof2.w, o.roof2.d, o.roof2.h, o.ry, 0x2f353c, 0x255b46, 0x525a64);

  // 야간 경관조명 (1·2층 처마 밑 난색 띠 + 중앙 3칸 통로 온등 + 기단 모서리 투광)
  for (const s of [-1, 1]) {
    box('glow', 0, y1Top - 0.16, s * 5.65, 24.4, 0.22, 0.22, 0xffd284);
    box('glow', 0, y2Top - 0.16, s * 4.55, 19.6, 0.20, 0.20, 0xffda90);
    box('glow', s * 11.8, y1Top - 0.16, 0, 0.22, 0.22, 10.6, 0xffd284);
    box('glow', s * 10.2, (s > 0 ? 2.55 : D) + 0.06, 5.8, 0.6, 0.32, 0.6, 0xffe2ae);
  }
  for (const lx of [-4.4, 0, 4.4]) box('glow', lx, y1Top - 0.55, 0, 1.6, 0.18, 4.2, 0xffda94);
}

// 2) 인정전 (Injeongjeon · 2단 화강석 월대 + 어계·답도 + 품계석 + 중층 팔작지붕 정전)
export function buildInjeongjeon(A) {
  const o = INJEONGJEON_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const SK = o.skirt, W1 = 1.35, W2 = 2.75;
  const col = (lx, y0, lz, r, h) => {
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, y0, z, r, r, r * 0.9, r * 0.9, h, 10, 0, 0xa22d20, 0, 0, false, false);
  };

  // 1) 2단 화강석 월대 (하월대 33.4×27.6m y=1.35m + 상월대 28.4×22.4m y=2.75m · 동측 행각 #41 비침범 정합)
  box('stone', 0, SK, 0, 33.4, W1 - SK, 27.6, 0xc3bcb0);
  box('stone', 0, W1 - 0.22, 0, 33.9, 0.25, 28.1, 0xdcd5c8);
  box('stone', 0, W1, 0, 28.4, W2 - W1, 22.4, 0xc8c1b4);
  box('stone', 0, W2 - 0.22, 0, 28.9, 0.25, 22.9, 0xe0d9cc);

  // 하·상월대 석조 난간대(돌난간 + 엄지기둥) — 정면 중앙 어계 개구부(lx=-5.2..+5.2) 제외
  for (const [yB, hx, hz] of [[W1, 16.35, 13.45], [W2, 13.85, 10.85]]) {
    for (const s of [-1, 1]) {
      box('stone', s * hx, yB, 0, 0.38, 0.82, hz * 2, 0xd6cfc2);
      box('stone', s * ((hx + 5.2) * 0.5), yB, hz, hx - 5.2, 0.82, 0.38, 0xd6cfc2);
      box('stone', 0, yB, -hz, hx * 2, 0.82, 0.38, 0xd6cfc2);
      // 모서리·중앙 엄지기둥
      for (const lz of [-hz, 0, hz]) box('stone', s * hx, yB, lz, 0.58, 1.18, 0.58, 0xe2dbd0);
      box('stone', s * 5.2, yB, hz, 0.62, 1.24, 0.62, 0xe2dbd0);
    }
  }
  // 정면(+Z) 2단 어계 대계단 + 중앙 봉황문 답도(경사 어로 석판) + 소맷돌 + 상월대 청동 드므 2기
  const r1 = stairs(-5.0, 5.0, 13.9, 1, W1, 0.0, 0.42, 0xd2cbc0);
  const r2 = stairs(-4.8, 4.8, 11.2, 1, W2, W1, 0.42, 0xd4cdc0);
  // 중앙 답도 경사석 (하·상월대 어계 중앙)
  A.beam('stone', ...V(0, W1 + 0.06, 13.8), ...V(0, 0.14, 13.9 + r1), 1.35, 0xe2dbd0);
  A.beam('stone', ...V(0, W2 + 0.06, 11.1), ...V(0, W1 + 0.14, 11.2 + r2), 1.30, 0xe2dbd0);
  for (const s of [-1, 1]) {
    box('stone', s * 5.3, SK, 13.9 + r1 * 0.5, 0.68, W1 + 0.15 - SK, r1 + 0.2, 0xc8c1b4);
    box('stone', s * 5.1, W1, 11.2 + r2 * 0.5, 0.64, W2 - W1 + 0.15, r2 + 0.2, 0xccc5b8);
    // 상월대 정면 좌우 청동 드므(방화수 용기)
    const [dx, , dz] = V(s * 7.8, 0, 9.6);
    A.frustum('metal', dx, W2, dz, 0.68, 0.68, 0.82, 0.82, 0.72, 10, 0, 0x4f4938);
  }
  // 조정(남측 마당) 삼도 어도 박석 + 품계석 열(정1품~정9품 상징 석비)
  box('stone', 0, -0.4, 28, 6.2, 0.48, 22, 0xd8d1c4);
  for (const s of [-1, 1]) {
    for (let lz = 20; lz <= 36; lz += 4.0) box('stone', s * 4.4, 0.0, lz, 0.36, 1.05, 0.24, 0xd6cfc2);
  }

  // 2) 1층 정전 (정면 5칸 × 측면 4칸 주홍 열주 + 빗살 분합문 + 단청 공포 + 1층 팔작지붕 32.6×26.2m)
  const L1H = 5.0, y1Top = W2 + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) {
    for (let iz = 0; iz < o.c1z.length; iz++) {
      if (ix > 0 && ix < o.c1x.length - 1 && iz > 0 && iz < o.c1z.length - 1) continue;
      box('stone', o.c1x[ix], W2, o.c1z[iz], 0.92, 0.36, 0.92, 0xd8d1c4);
      col(o.c1x[ix], W2 + 0.34, o.c1z[iz], 0.34, L1H - 0.34);
    }
  }
  // 1층 정전 내벽 + 전통 빗살 분합문 (주홍 문살 + 미색 한지 창호)
  box('heritage', 0, W2 + 0.2, 0, 21.8, L1H - 0.5, 16.0, 0x76261c);
  for (let k = 0; k < 5; k++) {
    const cx = (o.c1x[k] + o.c1x[k + 1]) * 0.5;
    box('stone', cx, W2 + 0.75, 8.08, 3.4, 3.1, 0.14, 0xefe4cc);
    box('stone', cx, W2 + 0.75, -8.08, 3.4, 3.1, 0.14, 0xe8dcc4);
    // 분합문 세로 주홍 문살 + 가로 인방 (전통 4짝 격자 비례)
    for (const dx of [-0.85, 0, 0.85]) box('heritage', cx + dx, W2 + 0.75, 8.17, 0.10, 3.1, 0.08, 0x86281c);
    box('heritage', cx, W2 + 1.85, 8.17, 3.45, 0.12, 0.08, 0x86281c);
  }
  for (const lz of [o.c1z[0], o.c1z[4]]) box('heritage', 0, y1Top - 0.48, lz, 23.8, 0.48, 0.48, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.48, 0, 0.48, 0.48, 18.0, 0x2b6650);
  A.koreanRoof(...V(0, y1Top + 0.8, 0), o.roof1.w, o.roof1.d, o.roof1.h, o.ry, 0x333940, 0x255b46, 0x4f5761);

  // 3) 2층 중층 정전 (5×4칸 고창 + 인정전 편액 + 장엄 2층 팔작지붕 + 대한제국 이화문 용마루 금빛 장식, 총고 ~21.6m)
  const y2 = y1Top + 2.85, L2H = 4.25, y2Top = y2 + L2H;
  for (let ix = 0; ix < o.c2x.length; ix++) {
    for (let iz = 0; iz < o.c2z.length; iz++) {
      if (ix > 0 && ix < o.c2x.length - 1 && iz > 0 && iz < o.c2z.length - 1) continue;
      col(o.c2x[ix], y2, o.c2z[iz], 0.28, L2H);
    }
  }
  box('heritage', 0, y2 + 0.15, 0, 17.8, L2H - 0.45, 12.6, 0x72281e);
  for (let k = 0; k < 5; k++) {
    const cx = (o.c2x[k] + o.c2x[k + 1]) * 0.5;
    box('stone', cx, y2 + 0.9, 6.38, 2.7, 2.2, 0.12, 0xefe4cc);
  }
  // 정면 인정전 무문자 편액 (처마 아래 선명히 노출 · 금테 + 먹색 바탕)
  box('heritage', 0, y2Top - 0.92, o.c2z[4] + 0.65, 3.3, 1.45, 0.18, 0xc29848);
  box('dark', 0, y2Top - 0.80, o.c2z[4] + 0.75, 2.85, 1.12, 0.10, 0x1a1714);
  A.koreanRoof(...V(0, y2Top + 0.75, 0), o.roof2.w, o.roof2.d, o.roof2.h, o.ry, 0x2e343b, 0x245944, 0x525a64);
  // 창덕궁 인정전 고유 용마루 금동 이화문(배꽃 문양) 5기 장식
  for (let i = -2; i <= 2; i++) {
    box('metal', i * 2.8, y2Top + o.roof2.h + 1.15, 0, 0.62, 0.62, 0.86, 0xc9a24c);
  }

  // 4) 야간 전통 경관조명 (2단 월대 갑석 외곽·어계 난색 투광 + 1·2층 처마 밑 황금 띠 + 정전 상부 란마 온등)
  for (const s of [-1, 1]) {
    box('glow', 0, y1Top - 0.18, s * 9.8, 26.8, 0.24, 0.24, 0xffd282);
    box('glow', 0, y2Top - 0.16, s * 7.6, 22.0, 0.22, 0.22, 0xffda8e);
    box('glow', s * 13.0, y1Top - 0.18, 0, 0.24, 0.24, 19.6, 0xffd282);
    box('glow', s * 10.6, y2Top - 0.16, 0, 0.22, 0.22, 15.2, 0xffda8e);
    // 하·상월대 갑석 외곽 투광 띠 + 조정 어도 석등
    box('glow', s * 17.0, W1 - 0.18, 0, 0.24, 0.20, 27.6, 0xffd68a);
    box('glow', s * 14.5, W2 - 0.18, 0, 0.24, 0.20, 22.4, 0xffdc96);
    for (const lz of [22, 32]) box('glow', s * 3.6, 0.15, lz, 0.42, 0.35, 0.42, 0xffe0a4);
  }
  box('glow', 0, W1 - 0.18, 14.08, 33.0, 0.22, 0.24, 0xffd88e);
  box('glow', 0, W2 - 0.18, 11.48, 28.0, 0.22, 0.24, 0xffde98);
  box('glow', 0, W2 + 4.02, 8.20, 12.8, 0.22, 0.16, 0xffd88a); // 1층 정전 상부 란마 온등
}
