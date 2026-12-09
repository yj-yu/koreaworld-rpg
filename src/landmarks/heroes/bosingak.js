// [A18] 보신각 (종로구 관철동 종로네거리 · 1979 중건 정면 5칸·측면 4칸 중층 팔작지붕 종루 + 보신각종)
import { BOSINGAK_SPEC, localFrame } from '../index.js';

export function buildBosingak(A) {
  const o = BOSINGAK_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const D = o.D, SK = o.skirt;

  // 1) 화강석 장대석 기단 (지반 경사 대응 −2.4m 스커트) + 갑석 + 전·후면 화강석 계단 및 소맷돌
  box('stone', 0, SK, 0, o.baseW, D - SK, o.baseD, 0xc5beb0);
  box('stone', 0, D - 0.22, 0, o.baseW + 0.5, 0.25, o.baseD + 0.5, 0xdad3c6);
  // 2단 기단 테두리 화강석 띠
  box('stone', 0, D * 0.45, 0, o.baseW + 0.18, 0.14, o.baseD + 0.18, 0xb8b0a1);
  // 정면(+Z, 종로네거리 북서향) 중앙 3칸 대계단 + 좌우 경사 소맷돌
  const hz = o.baseD * 0.5;
  const runF = stairs(-5.0, 5.0, hz + 0.2, 1, D, -1.15, 0.42, 0xd0c9bc);
  for (const sx of [-5.35, 5.35]) {
    for (let k = 0; k < 4; k++) {
      box('stone', sx, SK, hz + 0.2 + runF * (k + 0.5) / 4, 0.65, D + 0.2 - k * ((D + 1.1) / 4) - SK, runF / 4 + 0.04, 0xc3bbb0);
    }
  }
  // 후면(−Z) 보조 계단
  stairs(-3.2, 3.2, -(hz + 0.2), -1, D, -0.75, 0.42, 0xcbc4b7);

  // 기단 가장자리 전통 석조 난간대 (전면 계단 개구부 제외)
  for (const sx of [-1, 1]) {
    box('stone', sx * (o.baseW * 0.5 - 0.35), D, 0, 0.36, 0.72, o.baseD - 0.8, 0xd4cdc0);
    // The front stone balustrade has open bays and waisted supports.
    // Profiles and spacing are visual estimates within the existing span.
    const railZ = hz - 0.35;
    box('stone', sx * 7.8, D, railZ, 5.2, 0.12, 0.36, 0xc5beb0);
    box('stone', sx * 7.8, D + 0.56, railZ, 5.2, 0.16, 0.36, 0xd4cdc0);
    for (const lx of [5.38, 10.22]) {
      box('stone', sx * lx, D + 0.12, railZ, 0.36, 0.44, 0.36, 0xcac3b7);
    }
    for (let i = 1; i <= 7; i++) {
      const [x, , z] = V(sx * (5.38 + i * 0.605), 0, railZ);
      A.frustum('stone', x, D + 0.12, z, 0.24, 0.18, 0.11, 0.10, 0.22, 4, o.ry, 0xcac3b7, 0, 0, false);
      A.frustum('stone', x, D + 0.34, z, 0.11, 0.10, 0.24, 0.18, 0.22, 4, o.ry, 0xd0c9bd, 0, 0, false);
    }
  }
  box('stone', -6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);
  box('stone', 6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);

  // 2) 1층 개방 주랑 (정면 5칸 × 측면 4칸 주홍 원기둥 + 화강석 주초석 + 단청 창방)
  const col = (lx, y0, lz, r, h) => {
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, y0, z, r, r, r * 0.9, r * 0.9, h, 10, 0, 0xa22e22, 0, 0, false, false);
  };
  const L1H = 4.1, y1Top = D + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) {
    for (let iz = 0; iz < o.c1z.length; iz++) {
      const edge = ix === 0 || ix === o.c1x.length - 1 || iz === 0 || iz === o.c1z.length - 1;
      const core = (ix === 2 || ix === 3) && (iz === 1 || iz === 3);
      if (!edge && !core) continue; // 아래층 개방 구조 (외주 18본 + 종가 지지 내진주 4본)
      const lx = o.c1x[ix], lz = o.c1z[iz];
      box('stone', lx, D, lz, 0.86, 0.34, 0.86, 0xd3ccc0);
      col(lx, D + 0.32, lz, core ? 0.34 : 0.30, L1H - 0.32);
    }
  }
  // 1층 외주 창방·평방 단청 보
  for (const lz of [o.c1z[0], o.c1z[4]]) box('heritage', 0, y1Top - 0.46, lz, o.c1x[5] * 2 + 0.8, 0.46, 0.44, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.46, 0, 0.44, 0.46, o.c1z[4] * 2 + 0.8, 0x2b6650);
  // 1층 처마 지붕 (OSM #149 외곽 25.6×20.0m 정합)
  A.koreanRoof(...V(0, y1Top + 0.72, 0), o.roof1.w, o.roof1.d, o.roof1.h, o.ry, 0x333940, 0x255b46, 0x4f5761);

  // 3) 2층 누각 종루 (y = 7.75..11.55m · 계자난간 · 주홍 열주 · 개방 종실)
  const y2 = 7.75, L2H = 3.85, y2Top = y2 + L2H;
  box('heritage', 0, y2 - 0.38, 0, 17.6, 0.42, 13.0, 0x6b3a24); // 2층 우물마루 바닥판
  // 사면 계자난간 (전통 누각 난간 + 동자주 + 손스침)
  const rx = 8.55, rz = 6.25;
  for (const s of [-1, 1]) {
    box('heritage', 0, y2 + 0.04, s * rz, rx * 2, 0.24, 0.22, 0x8f2d22);
    box('heritage', 0, y2 + 0.84, s * rz, rx * 2 + 0.2, 0.16, 0.26, 0x9e3224);
    box('heritage', s * rx, y2 + 0.04, 0, 0.22, 0.24, rz * 2, 0x8f2d22);
    box('heritage', s * rx, y2 + 0.84, 0, 0.26, 0.16, rz * 2 + 0.2, 0x9e3224);
  }
  for (let lx = -8.0; lx <= 8.01; lx += 1.6) {
    for (const s of [-1, 1]) box('heritage', lx, y2 + 0.24, s * rz, 0.14, 0.62, 0.14, 0xb88b44);
  }
  for (let lz = -5.6; lz <= 5.61; lz += 1.4) {
    for (const s of [-1, 1]) box('heritage', s * rx, y2 + 0.24, lz, 0.14, 0.62, 0.14, 0xb88b44);
  }
  // 2층 주홍 원기둥 (정면 5칸 × 측면 4칸 외주 + 종가 내진주)
  for (let ix = 0; ix < o.c2x.length; ix++) {
    for (let iz = 0; iz < o.c2z.length; iz++) {
      const edge = ix === 0 || ix === o.c2x.length - 1 || iz === 0 || iz === o.c2z.length - 1;
      if (!edge) continue;
      col(o.c2x[ix], y2, o.c2z[iz], 0.26, L2H);
    }
  }
  for (const lz of [o.c2z[0], o.c2z[4]]) box('heritage', 0, y2Top - 0.42, lz, o.c2x[5] * 2 + 0.7, 0.42, 0.40, 0x2b6650);
  for (const lx of [o.c2x[0], o.c2x[5]]) box('heritage', lx, y2Top - 0.42, 0, 0.40, 0.42, o.c2z[4] * 2 + 0.7, 0x2b6650);

  // 4) 중앙 보신각종 (높이 3.18m · 입지름 2.28m 실측 비례 범종 + 목조 종가 + 당목)
  box('heritage', 0, y2Top - 0.65, 0, 6.2, 0.52, 0.55, 0x7c251c); // 대들보 종가
  for (const sx of [-2.4, 2.4]) col(sx, y2, 0, 0.28, L2H - 0.35);
  // 청동 범종 (용뉴 + 견부 + 유곽 몸통 + 하대 구연, metal 버킷으로 청동 광택)
  A.frustum('metal', 0, y2 + 0.48, 0, 1.16, 1.16, 1.02, 1.02, 0.72, 14, 0, 0x5c533c, 0, 0, false, true);
  A.frustum('metal', 0, y2 + 1.20, 0, 1.02, 1.02, 0.86, 0.86, 1.25, 14, 0, 0x695e43, 0, 0, false, false);
  A.frustum('metal', 0, y2 + 2.45, 0, 0.86, 0.86, 0.56, 0.56, 0.52, 14, 0, 0x564d38, 0, 0, true, false);
  A.frustum('metal', 0, y2 + 2.97, 0, 0.24, 0.24, 0.16, 0.16, 0.48, 8, 0, 0x8f7744); // 용뉴 고리
  // 타종 당목 (범종 옆 수평 매달린 나무 막대)
  A.beam('heritage', ...V(1.65, y2 + 1.25, 0), ...V(4.2, y2 + 1.25, 0), 0.16, 0x7a4a28);
  for (const lx of [2.1, 3.6]) A.beam('heritage', ...V(lx, y2 + 1.3, 0), ...V(lx, y2Top - 0.5, 0), 0.05, 0x3b322b);

  // 5) 정면 현판 (보신각 무문자 전통 편액 · 금테 + 먹색 바탕) + 2층 주 팔작지붕 (총고 ~17.3m)
  box('heritage', 0, y2Top - 0.25, o.c2z[4] + 0.55, 2.8, 1.25, 0.18, 0xb88e42);
  box('heritage', 0, y2Top - 0.12, o.c2z[4] + 0.65, 2.4, 0.98, 0.10, 0x1d1916);
  A.koreanRoof(...V(0, y2Top + 0.65, 0), o.roof2.w, o.roof2.d, o.roof2.h, o.ry, 0x2f353c, 0x255b46, 0x525a64);

  // 6) 야간 황금빛 경관조명 (1·2층 처마 밑 띠 + 보신각종 상·하부 투광 링 + 기단·주초 상향등, TOD 자동 연동)
  for (const s of [-1, 1]) {
    box('glow', 0, y1Top - 0.18, s * (o.c1z[4] + 0.85), o.baseW - 0.8, 0.22, 0.22, 0xffd182);
    box('glow', 0, y2Top - 0.16, s * (o.c2z[4] + 0.72), 16.4, 0.20, 0.20, 0xffd88e);
    box('glow', s * (o.c1x[5] + 0.85), y1Top - 0.18, 0, 0.22, 0.22, o.baseD - 0.8, 0xffd182);
    box('glow', s * (o.c2x[5] + 0.72), y2Top - 0.16, 0, 0.20, 0.20, 11.8, 0xffd88e);
  }
  // 종실 내부 보신각종 상·하부 황금빛 투광 링 + 정면 계단 상단 조명 + 기단 4모서리 투광기
  A.ringShell('glow', 0, y2 + 0.06, 0, 1.25, 1.60, 1.25, 1.60, 0.16, 12, 1.0, 0, 0xffe29e);
  A.ringShell('glow', 0, y2Top - 0.26, 0, 0.80, 1.05, 0.80, 1.05, 0.12, 12, 1.0, 0, 0xffd88a);
  box('glow', 0, D + 0.02, hz + 0.15, 9.6, 0.12, 0.20, 0xffe0a4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box('glow', sx * (o.baseW * 0.5 - 0.7), D + 0.04, sz * (o.baseD * 0.5 - 0.7), 0.45, 0.28, 0.45, 0xffe4b4);
  }
}
