// [A22] 노들섬 복합문화공간 (용산구 이촌동 한강대교 서측 · 2019 개장 · 적벽돌·목재 단차 파빌리온 + 노들마당 잔디광장·데크 + 한강 수변 산책로)
import { NODEUL_SPEC, localFrame, gridGround } from '../index.js';

export function buildNodeulIsland(A) {
  const o = NODEUL_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const SK = o.skirt;
  const BRK = 0xa64f3b, BRK2 = 0x964432, WOOD = 0xba8856, DECK = 0xb08052, STL = 0x3f4750, ZINC = 0x525c66;

  // 1) 중앙 보행 통경 광장 (lx = -7.5..+3.5, 지면 밀착 무단차 보행 통과 · 남측 노들마당 ↔ 북측 한강 수변 데크 직결)
  box('stone', -2.0, -1.6, -2.5, 12.2, 1.68, 33.6, 0xd6cfc2);
  for (let lz = -16; lz <= 10; lz += 5.2) box('stone', -2.0, 0.08, lz, 10.6, 0.04, 0.42, 0xbab3a6);

  // 2) 동측 파빌리온 — 노들섬 라이브하우스 & 갤러리 (lx = +3.5..+34.0, lz = -19.0..+13.0 · 적벽돌 1F + 목재 루버 2F 단차 + 옥상 테라스)
  const E = o.east, ecx = (E.x0 + E.x1) * 0.5, ecz = (E.z0 + E.z1) * 0.5;
  const eW = E.x1 - E.x0, eD = E.z1 - E.z0;
  box('stone', ecx, SK, ecz, eW + 1.0, 0.48 - SK, eD + 1.0, 0xc4bdb0);
  box('accent', ecx + 0.6, 0.48, ecz, eW - 1.2, 6.2, eD - 1.2, BRK);
  box('glass', E.x0 + 0.45, 0.55, ecz, 0.35, 5.4, eD - 6.0, 0x94b2c6, 3.2, 3.6);
  box('glass', ecx + 0.8, 0.55, E.z1 - 0.45, eW - 6.4, 5.2, 0.35, 0x98b6ca, 3.4, 3.6);
  box('glass', ecx + 0.8, 0.55, E.z0 + 0.45, eW - 7.0, 4.8, 0.35, 0x94b2c6, 3.4, 3.6);
  for (let lx = E.x0 + 3.5; lx <= E.x1 - 2.5; lx += 5.4) {
    box('accent', lx, 0.48, E.z1 - 0.3, 0.68, 6.2, 0.55, BRK2);
    box('accent', lx, 0.48, E.z0 + 0.3, 0.68, 6.2, 0.55, BRK2);
  }
  box('accent', ecx, 6.68, ecz, eW + 0.2, 0.34, eD + 0.2, DECK);
  box('accent', 21.8, 7.02, -3.0, 23.2, 5.5, 27.6, WOOD);
  box('glass', 10.15, 7.3, -3.0, 0.35, 4.4, 21.0, 0x9ab8cc, 3.2, 3.6);
  box('glass', 21.8, 7.4, 10.85, 19.0, 3.8, 0.35, 0x9ab8cc, 3.4, 3.6);
  for (let lx = 11.4; lx <= 32.2; lx += 1.9) box('accent', lx, 7.1, 11.12, 0.22, 5.3, 0.42, 0xc89660);
  for (let lz = -15.4; lz <= 9.6; lz += 2.2) box('accent', 9.92, 7.1, lz, 0.42, 5.3, 0.22, 0xc89660);
  box('metal', 21.8, 12.52, -3.0, 24.4, 0.68, 28.8, ZINC);
  box('glass', 21.8, 13.2, -3.0, 14.0, 0.78, 9.0, 0xa2c0d4, 3.2, 2.2);
  box('metal', 21.8, 13.98, -3.0, 15.0, 0.32, 9.8, STL);
  box('metal', E.x0 + 0.25, 7.92, ecz, 0.14, 0.12, eD - 0.6, STL);
  for (let lz = E.z0 + 1.0; lz <= E.z1 - 1.0; lz += 3.4) box('metal', E.x0 + 0.25, 7.02, lz, 0.10, 0.94, 0.10, STL);

  // 3) 서측 파빌리온 — 노들서가 & 뮤직라운지 (lx = -38.0..-7.5, lz = -18.0..+13.0 · 계단식 단차 테라스 + 옥상 퍼걸러)
  const W = o.west, wcx = (W.x0 + W.x1) * 0.5, wcz = (W.z0 + W.z1) * 0.5;
  const wW = W.x1 - W.x0, wD = W.z1 - W.z0;
  box('stone', wcx, SK, wcz, wW + 1.0, 0.48 - SK, wD + 1.0, 0xc4bdb0);
  box('accent', wcx - 0.4, 0.48, wcz, wW - 1.0, 5.1, wD - 1.0, 0xae5640);
  box('glass', W.x1 - 0.35, 0.55, wcz, 0.35, 4.5, wD - 5.2, 0x9cb8cc, 3.0, 3.4);
  box('glass', wcx - 0.4, 0.55, W.z0 + 0.35, wW - 5.6, 4.4, 0.35, 0x9cb8cc, 3.2, 3.4);
  box('glass', W.x0 + 0.35, 0.55, wcz, 0.35, 4.4, wD - 6.0, 0x9cb8cc, 3.2, 3.4);
  box('glass', wcx - 0.4, 0.55, W.z1 - 0.35, wW - 5.6, 4.4, 0.35, 0x9cb8cc, 3.2, 3.4);
  box('accent', wcx, 5.58, wcz, wW + 0.2, 0.32, wD + 0.2, DECK);
  box('accent', -24.4, 5.9, -0.5, 22.8, 4.6, 22.8, 0xc4925e);
  box('glass', -24.4, 6.2, -12.0, 18.6, 3.6, 0.35, 0xa2bfd4, 3.0, 3.2);
  box('glass', -35.9, 6.2, -0.5, 0.35, 3.6, 17.0, 0xa2bfd4, 3.0, 3.2);
  box('glass', -12.9, 6.2, -0.5, 0.35, 3.6, 17.0, 0xa2bfd4, 3.0, 3.2);
  for (let lx = -34.6; lx <= -14.2; lx += 2.0) box('accent', lx, 5.95, 11.02, 0.22, 4.5, 0.40, 0xb6824e);
  box('metal', -24.4, 10.5, -0.5, 23.8, 0.45, 23.8, ZINC);
  for (const px of [-33.0, -24.4, -15.8]) for (const pz of [-9.5, 8.5]) box('metal', px, 10.95, pz, 0.24, 2.5, 0.24, STL);
  for (let lx = -33.6; lx <= -15.2; lx += 2.3) box('accent', lx, 13.35, -0.5, 0.22, 0.24, 19.6, WOOD);
  box('metal', -24.4, 13.45, -9.5, 18.8, 0.24, 0.26, STL);
  box('metal', -24.4, 13.45, 8.5, 18.8, 0.24, 0.26, STL);
  stairs(-7.5, -5.0, 12.2, -1, 5.58, 0.08, 0.42, 0xbc8c5c);

  // 4) 동·서 파빌리온 연결 2층 목재·강철 스카이브리지 (하부 5.5m 완전 개방)
  box('metal', -2.0, 5.48, 0.0, 12.6, 0.42, 6.4, STL);
  box('accent', -2.0, 5.90, 0.0, 12.6, 0.16, 6.4, DECK);
  for (const sz of [-3.05, 3.05]) {
    box('metal', -2.0, 6.95, sz, 12.2, 0.12, 0.14, STL);
    for (let lx = -7.2; lx <= 3.2; lx += 1.3) box('accent', lx, 6.06, sz, 0.14, 0.92, 0.10, WOOD);
  }

  // 5) 남측 야외 목재 데크 테라스 + 소공연 캐노피 + 노들마당 HDEM 추종 잔디 원형극장 (lz = +13..+54 · 보행 완전 개방)
  box('accent', -2.0, -1.2, 17.4, 73.0, 1.56, 8.8, DECK);
  for (let s = 0; s < 3; s++) {
    box('accent', -2.0, -1.0, 22.4 + s * 1.15, 71.0 - s * 2.0, 1.32 - s * 0.10, 1.18, s % 2 ? WOOD : DECK);
  }
  for (const px of [-8.0, 8.0]) for (const pz of [14.0, 18.2]) box('metal', px, 0.36, pz, 0.28, 4.4, 0.28, STL);
  box('metal', 0.0, 4.72, 16.1, 17.4, 0.28, 5.2, ZINC);
  box('accent', 0.0, 4.56, 16.1, 16.6, 0.14, 4.6, WOOD);

  // 노들마당 HDEM 지반 추종 천연 잔디 광장(6×4 격자) + 화강석 경계석 + 좌우 계단식 목재 객석 (남동 사면 +1.57m 무매몰 정합)
  const gLawn = gridGround([-36, -12, 12, 36], [22, 38, 54], [[-0.08, -0.08, -0.08, 0.19], [0.02, -0.04, -0.08, 0.38], [0.02, 0.02, 0.56, 1.57]]);
  const gH = A.b.accent, nx = 6, nz = 4;
  for (let ix = 0; ix < nx; ix++) {
    const x0 = -33.0 + (63.0 * ix) / nx, x1 = -33.0 + (63.0 * (ix + 1)) / nx;
    for (let iz = 0; iz < nz; iz++) {
      const z0 = 25.0 + (28.0 * iz) / nz, z1 = 25.0 + (28.0 * (iz + 1)) / nz;
      const [r, g, b] = A.rgb(iz % 2 ? 0x5c8e46 : 0x62964c, 1.0);
      gH.pushQuad(
        ...V(x0, gLawn(x0, z1) + 0.14, z1), ...V(x1, gLawn(x1, z1) + 0.14, z1),
        ...V(x1, gLawn(x1, z0) + 0.14, z0), ...V(x0, gLawn(x0, z0) + 0.14, z0), r, g, b, 2, 2
      );
    }
  }
  // 남측 화강석 산책 경계석 + 볼라드 (지반 추종 6분할)
  for (let ix = 0; ix < 6; ix++) {
    const lx = -33.0 + (63.0 * (ix + 0.5)) / 6, gy = gLawn(lx, 53.5);
    box('stone', lx, gy - 1.2, 53.5, 11.2, 1.44, 1.8, 0xd4cdc0);
    box('glow', lx, gy + 0.24, 52.8, 0.32, 0.68, 0.32, 0xffd892);
  }
  // 좌·우측 지반 추종 목재 원형극장 스탠드 벤치 (4분할)
  for (const s of [-1, 1]) {
    const bx = s < 0 ? -34.2 : 31.2;
    for (let k = 0; k < 4; k++) {
      const lz = 28.5 + k * 6.8, gy = gLawn(bx, lz);
      box('stone', bx, gy - 1.2, lz, 2.0, 1.46, 6.9, 0xcbc4b7);
      box('accent', bx + s * 1.5, gy - 1.2, lz, 1.4, 1.82, 6.7, DECK);
      box('accent', bx + s * 2.9, gy - 1.2, lz, 1.4, 2.22, 6.5, WOOD);
      box('glow', bx + s * 0.82, gy + 0.38, lz, 0.12, 0.12, 5.8, 0xffd488);
    }
  }

  // 6) 북측·서측 한강 수변 목재 산책로 보드워크 + 남산·여의도63 조망 데크 + 슬림 스틸 난간
  box('accent', -2.0, -2.2, -24.0, 77.0, 2.42, 10.0, DECK); // 북측 수변 보드워크 (남산타워 조망)
  box('accent', -2.0, -2.2, -31.2, 24.0, 2.44, 4.6, WOOD);  // 남산 조망 돌출 데크
  box('accent', -41.6, -2.2, -6.0, 7.6, 2.44, 45.0, WOOD);  // 서측 한강·여의도 63빌딩 노을 보드워크 (남측 데크↔북측 보드워크 직결)
  const railH = (x0, x1, z) => {
    box('metal', (x0 + x1) * 0.5, 1.18, z, x1 - x0, 0.10, 0.12, STL);
    box('metal', (x0 + x1) * 0.5, 0.72, z, x1 - x0, 0.06, 0.08, STL);
    for (let lx = x0; lx <= x1 + 0.1; lx += 3.2) box('metal', lx, 0.22, z, 0.09, 1.0, 0.09, STL);
  };
  railH(-45.2, -14.0, -28.85);
  railH(-14.0, 10.0, -33.35);
  railH(10.0, 36.2, -28.85);
  // 서측 63빌딩 조망 보드워크 연속 난간
  box('metal', -45.25, 1.18, -6.0, 0.12, 0.10, 45.0, STL);
  box('metal', -45.25, 0.72, -6.0, 0.08, 0.06, 45.0, STL);
  for (let lz = -28.2; lz <= 16.0; lz += 3.4) box('metal', -45.25, 0.22, lz, 0.09, 1.0, 0.09, STL);

  // 7) 야간 수변 산책로·파빌리온 난색 경관조명 (glow 버킷 · TOD 자동 연동)
  box('glow', -29.6, 1.04, -28.72, 30.8, 0.12, 0.14, 0xffd488);
  box('glow', -2.0, 1.04, -33.22, 23.6, 0.12, 0.14, 0xffe0a2);
  box('glow', 23.1, 1.04, -28.72, 25.8, 0.12, 0.14, 0xffd488);
  box('glow', -45.12, 1.04, -6.0, 0.14, 0.12, 44.2, 0xffe0a2);
  for (let lx = -38; lx <= 34; lx += 9) box('glow', lx, 0.24, -27.6, 0.32, 0.72, 0.32, 0xffe2a8);
  for (let lz = -24; lz <= 12; lz += 9) box('glow', -43.8, 0.24, lz, 0.32, 0.72, 0.32, 0xffe2a8);
  // 남측 데크·무대·스카이브리지·파빌리온 처마·퍼걸러 난색 투광
  box('glow', -2.0, 0.32, 21.85, 70.0, 0.14, 0.16, 0xffd284);
  box('glow', 0.0, 4.46, 16.1, 15.6, 0.14, 0.24, 0xffe6b2);
  box('glow', -2.0, 5.40, 0.0, 11.4, 0.14, 0.36, 0xffe0a4);
  box('glow', ecx, 6.58, E.z1 + 0.08, eW - 2.0, 0.22, 0.22, 0xffd690);
  box('glow', 21.8, 12.38, 11.0, 22.0, 0.24, 0.22, 0xffe2a8);
  box('glow', wcx, 5.48, W.z1 + 0.08, wW - 2.0, 0.22, 0.22, 0xffd690);
  box('glow', wcx, 5.48, W.z0 - 0.08, wW - 2.0, 0.22, 0.22, 0xffd690);
  box('glow', -24.4, 10.36, -12.0, 21.6, 0.22, 0.22, 0xffe2a8);
  box('glow', -24.4, 13.26, 8.5, 18.0, 0.16, 0.18, 0xffe4ad);
}
