// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, gwanghwamun (src/landmarks/index.js에서 무변경 이전)

export function buildGwanghwamun(A) {
  // 월대(2023 복원)와 해치상은 광화문광장 히어로 GLB(gwanghwamun-square, scripts/gwanghwamun/gen_square.py)가 실측 크기로 그린다
  // 3개 보행 통과형 반원 홍예문 석축 (중앙 어칸 -2.8..+2.8 h=7.1 보존!)
  A.archPortalWall(0, -1.5, 0, 48, 9.1, 11.5, 0, [
    { x0: -9.8, x1: -5.8, h: 6.0 },
    { x0: -2.8, x1: 2.8, h: 7.1 },
    { x0: 5.8, x1: 9.8, h: 6.0 },
  ], 0xd0c9bc, 0x1a1612);
  // 좌,우 궁장 성벽 날개 + 석조 지붕 캡
  for (const side of [-1, 1]) {
    A.box('stone', side * 44, -3, -2, 40, 8.2, 3.2, 0, 0xc8c1b6);
    A.box('heritage', side * 44, 5.2, -2, 40.6, 0.65, 3.8, 0, 0x3b4048);
  }
  // 성벽 여장 (전,후면 요철 성가퀴)
  A.box('stone', 0, 7.6, 4.9, 46.8, 0.72, 0.95, 0, 0xdcd5c9);
  A.box('stone', 0, 7.6, -4.9, 46.8, 0.72, 0.95, 0, 0xdcd5c9);
  for (let x = -21; x <= 21; x += 3.5) {
    A.box('stone', x, 8.32, 4.9, 2.2, 0.65, 0.85, 0, 0xe4ddd0);
    A.box('stone', x, 8.32, -4.9, 2.2, 0.65, 0.85, 0, 0xe4ddd0);
  }
  // 1층 문루, 주홍 원형 기둥 열주 + 어두운 목조 격자문 + 흰색 '광화문' 현판
  A.box('dark', 0, 7.8, 0, 29.6, 3.6, 7.4, 0, 0x261a16);
  A.box('heritage', 0, 7.8, 0, 30.2, 0.55, 7.8, 0, 0x8f2d22);
  for (let i = -3; i <= 3; i++) {
    const px = i * 4.8;
    A.frustum('heritage', px, 7.8, 4.05, 0.42, 0.42, 0.38, 0.38, 3.8, 8, 0, 0xa12e22, 0, 0, false, false);
    A.frustum('heritage', px, 7.8, -4.05, 0.42, 0.42, 0.38, 0.38, 3.8, 8, 0, 0xa12e22, 0, 0, false, false);
  }
  // 광화문 흰색 현판 (중앙 어칸 상단) + 야간 처마 은은한 경관조명
  A.box('accent', 0, 9.7, 4.45, 3.2, 1.35, 0.25, 0, 0xf4efe4);
  A.box('heritage', 0, 9.55, 4.35, 3.6, 1.65, 0.18, 0, 0x2a2420);
  A.box('glow', 0, 7.7, 5.2, 40, 0.24, 0.24, 0, 0xffd28a);
  A.box('glow', 0, 11.4, 4.5, 30, 0.22, 0.22, 0, 0xffd28a);
  // 1층 곡선 팔작지붕
  A.koreanRoof(0, 11.9, 0, 38.5, 14.2, 3.6, 0, 0x363b42, 0x255a45, 0x525a64);
  // 2층 중층 문루 + 주홍 열주 + 상부 곡선 팔작지붕
  A.box('dark', 0, 14.7, 0, 22.0, 2.9, 5.8, 0, 0x261a16);
  for (let i = -2.5; i <= 2.5; i += 1) {
    const px = i * 4.2;
    A.frustum('heritage', px, 14.7, 3.15, 0.36, 0.36, 0.33, 0.33, 3.0, 8, 0, 0xa12e22, 0, 0, false, false);
    A.frustum('heritage', px, 14.7, -3.15, 0.36, 0.36, 0.33, 0.33, 3.0, 8, 0, 0xa12e22, 0, 0, false, false);
  }
  A.box('glow', 0, 17.3, 3.6, 22, 0.20, 0.20, 0, 0xffd28a);
  A.koreanRoof(0, 17.8, 0, 30.5, 11.8, 4.8, 0, 0x30353c, 0x255a45, 0x525a64);
}
