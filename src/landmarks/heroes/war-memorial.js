// [A16] 전쟁기념관 (용산구 용산동1가 · 1994 개관 · 대칭 화강석 본관 + 좌우 반원형 회랑 열주 + 평화의 광장 + 6·25 상징 조형탑)
import { WAR_MEMORIAL_SPEC, localFrame, WATER_UV } from '../index.js';

export function buildWarMemorial(A) {
  const o = WAR_MEMORIAL_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const SK = o.skirt;

  // 1) 본관 화강석 기단(y=2.8m) · 평화의 광장 박석 포장(y=0.06m) · 남측 HDEM 경사 계단(y=0.06→-2.1m)
  box('stone', 0, SK, -45, 154, 2.8 - SK, 94, 0xc4bdb0);
  box('stone', 0, 2.62, -45, 155.2, 0.28, 95.2, 0xdcd6ca);
  box('stone', 0, -1.6, 33, 126, 1.66, 66, 0xd6d0c4); // 평화의 광장 주 박석 (보행 개방)
  for (let lz = 8; lz <= 60; lz += 10) box('stone', 0, 0.07, lz, 108, 0.04, 0.42, 0xbab3a6);
  // 중앙 진입 대계단 (평화의 광장 → 본관 포디움) & 남측 광장 대계단 (HDEM 23.0→20.8m 정합)
  stairs(-24, 24, 2.2, 1, 2.8, 0.0, 0.56, 0xd4cec2);
  stairs(-26, 26, 65.5, 1, 0.06, -2.15, 0.95, 0xcfc9bc);
  // 남측 하단 광장 포장 (조형탑 주변 HDEM -2.15m 정합 · 경사 돌출 방지 컴팩트 에이프런)
  box('stone', 0, SK, 83, 64, -2.18 - SK, 26, 0xcac3b6);

  // 평화의 연못 2기 (광장 좌우 대칭 수반 · WATER_UV 무추가재질 반사 수면 + 화강석 호안)
  const gGlass = A.b.glass, [wr, wg, wb] = A.rgb(0x3a5868, 1.0), [wu, wv] = WATER_UV;
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 19 : -41, x1 = s > 0 ? 41 : -19, cx = s * 30;
    const p0 = V(x0, 0.24, 24), p1 = V(x1, 0.24, 24), p2 = V(x1, 0.24, 52), p3 = V(x0, 0.24, 52);
    gGlass.pushTri(...p0, ...p3, ...p2, wr, wg, wb, wu, wv, wu, wv, wu, wv);
    gGlass.pushTri(...p0, ...p2, ...p1, wr, wg, wb, wu, wv, wu, wv, wu, wv);
    box('stone', cx, -0.4, 23.4, 23.6, 0.92, 1.2, 0xcbc4b7);
    box('stone', cx, -0.4, 52.6, 23.6, 0.92, 1.2, 0xcbc4b7);
    box('stone', x0 - 0.6, -0.4, 38, 1.2, 0.92, 28, 0xcbc4b7);
    box('stone', x1 + 0.6, -0.4, 38, 1.2, 0.92, 28, 0xcbc4b7);
    box('glow', cx, 0.30, 24.15, 20.4, 0.16, 0.24, 0xffd78e);
    box('glow', cx, 0.30, 51.85, 20.4, 0.16, 0.24, 0xffd78e);
  }

  // 2) 전쟁기념관 본관 (대칭 화강석 전시관 + 중앙 후퇴 열주 현관홀 + 북측 별관)
  // 좌·우 대칭 전시관 본체 (lx = ±26..±74, lz = -88..-2, h = 29m)
  for (const s of [-1, 1]) {
    const cx = s * 50;
    box('stone', cx, 2.8, -45, 48, 26.2, 84, 0xd6d0c4);
    for (const y of [11.5, 15.2, 21.5, 28.2]) box('stone', cx, y, -45, 49.4, 0.95, 85.4, 0xe3ddd1);
    // 남측 파사드 절제된 수직 창호 + 묵직한 화강석 필라스터 열주
    box('glass', cx, 5.8, -2.9, 41, 19.2, 0.35, 0x4e6272, 3.6, 4.2);
    box('stone', cx, 14.4, -2.55, 46, 2.1, 0.9, 0xdad4c8); // 중앙 수평 화강석 스팬드럴 띠
    for (let i = 0; i <= 7; i++) {
      const lx = s * (28 + i * 6.2);
      box('stone', lx, 2.8, -2.3, 2.05, 25.4, 1.6, 0xddd7cb);
    }
    // 동·서 외벽 수직 석재 핀
    for (let lz = -80; lz <= -12; lz += 11) {
      box('stone', s * 74.4, 2.8, lz, 1.1, 25.4, 1.4, 0xcfc9bc);
    }
    box('dark', cx, 29.0, -46, 36, 1.1, 64, 0x383d44);
    box('glow', cx, 28.0, -1.8, 44, 0.32, 0.28, 0xffe2ad);
    box('glow', cx, 3.1, -1.9, 44, 0.30, 0.28, 0xffd488);
  }

  // 중앙 기념 현관홀 (lx = -26..+26 · 깊은 후퇴 유리 아트리움 + 거대 8본 열주 + 고전 엔타블러처·아틱)
  box('stone', 0, 2.8, -50, 54, 29.0, 74, 0xd4cec2);
  box('stone', 0, 2.8, -104, 34, 21.5, 36, 0xcfc9bc); // 북측 별관 돌출부 (OSM #43 정합)
  box('glass', 0, 3.2, -12.6, 44, 20.5, 0.6, 0x526878, 3.8, 4.4);
  box('dark', 0, 2.8, -12.1, 16, 7.2, 0.8, 0x262a30); // 중앙 현관 진입구 깊이 음영
  box('stone', 0, 23.6, -6.5, 56, 6.4, 14.5, 0xdcd6ca); // 중앙 거대 열주 상부 엔타블러처
  box('stone', 0, 30.0, -8.0, 58, 1.6, 16.0, 0xe8e2d6); // 상단 처마 코니스
  box('stone', 0, 31.6, -12.0, 42, 4.4, 18.0, 0xd8d2c6); // 중앙 아틱 크라운
  box('metal', 0, 25.4, 0.9, 18, 2.2, 0.35, 0x8e7442); // 중앙 청동 기념 부조 띠
  box('dark', 0, 36.0, -34, 38, 1.2, 46, 0x343940);
  // 중앙 현관 거대 열주 8본 (lx = -21..+21, lz = -0.6) + 기단 상향 투광등
  for (let i = 0; i < 8; i++) {
    const lx = -21 + i * 6.0;
    box('stone', lx, 2.8, -0.6, 2.0, 0.7, 2.2, 0xe0dad0);
    box('stone', lx, 3.5, -0.6, 1.65, 19.6, 1.75, 0xdad4c8);
    box('stone', lx, 23.1, -0.6, 2.1, 0.6, 2.3, 0xe6e0d4);
    box('glow', lx, 3.0, 0.55, 1.15, 1.5, 0.24, 0xffd88c);
  }
  box('glow', 0, 23.45, 0.92, 52, 0.34, 0.28, 0xffe4b4);
  box('glow', 0, 29.85, 0.15, 54, 0.32, 0.28, 0xffe6ba);

  // 3) 좌우 직선 전사자 명비 회랑 (OSM #43 양날개 정합) + 상징 반원형 회랑 열주 (평화의 광장 감싸는 쌍 호형 열주)
  for (const s of [-1, 1]) {
    const gx = s * 67.5;
    box('stone', gx, SK, 48, 9.6, 1.6 - SK, 104, 0xc2bbb0); // 경사 대응 깊은 스커트 기단
    box('stone', gx + s * 3.1, 1.6, 48, 3.4, 8.6, 102, 0xd2ccc0); // 외측 전시 벽체
    box('stone', gx + s * 1.3, 2.2, 46, 0.35, 6.2, 92, 0x626870); // 내측 청회 화강석 명비 패널
    box('stone', gx, 10.2, 48, 10.4, 1.5, 104, 0xdfd9cd); // 회랑 지붕 처마
    // 남단 화강석 엔드 파빌리온 마감 (열린 단면 차단 + 정면 열주 문주 2본)
    box('stone', gx, 1.6, 98.8, 9.8, 8.6, 2.8, 0xd6d0c4);
    box('stone', gx, 11.7, 98.8, 10.6, 0.8, 3.4, 0xe4ded2);
    box('glow', gx, 1.9, 100.3, 7.6, 0.45, 0.25, 0xffd88c);
    box('glow', gx - s * 4.5, 10.05, 48, 0.28, 0.26, 96, 0xffd990);
    for (let lz = 2; lz <= 92; lz += 8.5) {
      box('stone', gx - s * 3.6, 1.6, lz, 1.15, 8.6, 1.15, 0xdcd6ca);
      box('glow', gx - s * 3.0, 1.85, lz, 0.55, 0.9, 0.55, 0xffd688);
    }
  }
  // 좌우 반원형 회랑 열주 (평화의 광장 중심 cz=48, 반경 rx=63·rz=46, 동·서 대칭 호형 열주 + 곡선 엔타블러처)
  const [acx, , acz] = V(0, 0, 48);
  const arcSpan = 0.86;
  for (const baseAng of [0, Math.PI]) {
    const a0 = baseAng - arcSpan, a1 = baseAng + arcSpan;
    A.splitArcWall('stone', acx, -1.8, acz, 62.5, 45.5, 62.5, 45.5, 2.7, a0, a1, 14, 6.8, o.ry, 0xc6bfb2);
    A.splitArcWall('stone', acx, 8.4, acz, 63.0, 46.0, 63.0, 46.0, 1.8, a0, a1, 14, 7.4, o.ry, 0xe0dad0);
    A.splitArcWall('glow', acx, 8.22, acz, 57.2, 40.6, 57.2, 40.6, 0.24, a0 + 0.04, a1 - 0.04, 12, 0.45, o.ry, 0xffdc96);
    A.splitArcWall('glow', acx, 9.75, acz, 63.25, 46.25, 63.25, 46.25, 0.26, a0 + 0.04, a1 - 0.04, 12, 0.35, o.ry, 0xffe2a8);
    const nCol = 10;
    for (let i = 0; i <= nCol; i++) {
      const a = a0 + (a1 - a0) * (i / nCol);
      for (const rOff of [0, 4.4]) {
        const lx = Math.cos(a) * (61.2 - rOff), lz = 48 + Math.sin(a) * (44.2 - rOff);
        const [px, , pz] = V(lx, 0, lz);
        A.frustum('stone', px, 0.9, pz, 0.62, 0.62, 0.54, 0.54, 7.5, 8, o.ry, 0xdad4c8, 0, 0, false, false);
      }
      const lxIn = Math.cos(a) * 57.0, lzIn = 48 + Math.sin(a) * 40.4;
      const [gx, , gz] = V(lxIn, 0, lzIn);
      A.frustum('glow', gx, 1.0, gz, 0.34, 0.34, 0.34, 0.34, 0.65, 6, 0, 0xffd688);
    }
  }

  // 4) 6·25 전쟁 상징 조형탑 (남측 광장 중앙축 lz=84, HDEM -2.1m 정합 · 3단 원형 기단 + 쌍곡 청동·화강석 조형탑)
  const ty = o.towerY;
  const [tx, , tz] = V(0, 0, 84);
  A.frustum('stone', tx, SK, tz, 14.2, 14.2, 13.8, 13.8, ty + 0.7 - SK, 20, 0, 0xc5beb0);
  A.frustum('stone', tx, ty + 0.7, tz, 11.0, 11.0, 10.6, 10.6, 0.75, 20, 0, 0xd2ccc0);
  A.frustum('stone', tx, ty + 1.45, tz, 7.6, 7.6, 7.2, 7.2, 0.85, 16, 0, 0xdcd6ca);
  // 쌍곡 상승 청동·화강석 주탑 날개 (한국전쟁 참전·평화 상징 쌍 날개 + 중앙 청동 지구/기념 링)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const f = k / 5, y0 = ty + 2.3 + k * 3.6;
      const offX = s * (3.6 - f * 1.55 + f * f * 2.4);
      const w = 2.25 - f * 0.6, d = 3.6 - f * 1.1;
      box('stone', offX, y0, 84, w, 3.68, d, k % 2 ? 0xd8d2c6 : 0xcfc9bc);
      box('metal', offX + s * (w * 0.52), y0 + 0.1, 84, 0.42, 3.5, d * 0.84, 0x6f5a38);
    }
    // 기단 주변 청동 군상 부조 블록
    box('metal', s * 5.6, ty + 1.45, 84, 2.0, 3.2, 3.8, 0x5f4e34);
  }
  // 상부 연결 금동 기념 링 + 중앙 수직 상징 검(劍)/탑신 + 야간 집중 투광
  A.ringShell('metal', tx, ty + 14.4, tz, 2.6, 3.5, 2.6, 3.5, 1.6, 16, 1.0, 0, 0x9c7f46);
  A.frustum('metal', tx, ty + 2.3, tz, 0.78, 0.78, 0.24, 0.24, 21.0, 8, 0, 0x8a7040);
  A.ringShell('glow', tx, ty + 2.32, tz, 5.4, 6.1, 5.4, 6.1, 0.28, 16, 1.0, 0, 0xffe09c);
  A.ringShell('glow', tx, ty + 14.9, tz, 3.52, 3.74, 3.52, 3.74, 0.48, 16, 1.0, 0, 0xffe6a8);
  A.frustum('glow', tx, ty + 22.4, tz, 0.36, 0.36, 0.08, 0.08, 1.5, 8, 0, 0xfff0c4);

  // 남측 진입 의장 국기게양대 6기 (금속 폴대)
  for (const s of [-1, 1]) {
    for (const lz of [74, 84, 94]) {
      const [fx, , fz] = V(s * 22, 0, lz);
      A.frustum('stone', fx, ty - 0.5, fz, 0.7, 0.7, 0.55, 0.55, 1.1, 8, 0, 0xd4cec2);
      A.frustum('metal', fx, ty + 0.6, fz, 0.11, 0.11, 0.06, 0.06, 11.5, 6, 0, 0xcfd6de);
    }
  }
}
