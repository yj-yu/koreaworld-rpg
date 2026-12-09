// [A15] 국립중앙박물관 (용산구 용산동6가 · 2005 개관 · 동서 404m 화강석 수평 매스 + 열린마당 + 거울못 · 청자정)
import { NMK_SPEC, localFrame, WATER_UV } from '../index.js';

export function buildNationalMuseum(A) {
  const o = NMK_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const SK = o.skirt;

  // 1) 열린마당(중앙 보행 통경축, lx = -64..+4) 지반 밀착 화강석 포장 + 남측 거울못 진입 보도
  //    플레이어는 heightAt() 지면을 따라 걸으므로 통로 바닥은 지면 +0.08m(무단차 보행 통과)로 두고 좌우 날개 기단으로 계단 접속
  box('stone', -30, -0.9, 6, 70, 0.98, 76, 0xd8d2c6);
  box('stone', -30, -0.8, 76, 44, 0.88, 66, 0xcfc9bc); // 남측 광장 진입 박석축
  // 열린마당 중앙 석조 수로/바닥 줄눈 패턴
  for (let lz = -26; lz <= 38; lz += 8) box('stone', -30, 0.08, lz, 58, 0.04, 0.45, 0xbab3a6);
  // 남측 진입 단차 계단 (거울못 북안 → 열린마당 남측 광장)
  stairs(-56, -4, 42, 1, 0.45, 0.0, 0.75, 0xd4cec2);

  // 2) 동관(상설전시관, lx = +4..+186) & 서관(기획전시실·극장 용, lx = -196..-64) 화강석 수평 매스
  //    성곽처럼 낮고 장대한 수평 비례 + 저층 깊은 열주 회랑 + 상층 수직 화강석 루버 + 후퇴 유리 클리어스토리
  for (const w of [o.east, o.west]) {
    const cx = (w.x0 + w.x1) * 0.5, cz = (w.z0 + w.z1) * 0.5;
    const W = w.x1 - w.x0, D = w.z1 - w.z0, H = w.h;

    // 화강석 포디움 기단 (동측 HDEM +1.7m 경사를 덮는 y=2.2m 수평 단 + −3m 스커트)
    box('stone', cx, SK, cz, W + 4.0, 2.2 - SK, D + 4.0, 0xc4bdb0);
    box('stone', cx, 2.05, cz, W + 4.6, 0.28, D + 4.6, 0xdad4c8); // 기단 갓돌

    // 저층 로비 후퇴 커튼월 (y = 2.2..11.0m) + 남·북측 회랑 대열주(12m 리듬)
    box('glass', cx, 2.2, cz, W - 4.0, 8.8, D - 7.0, 0x8ea9be, 4.0, 4.4);
    const nPier = Math.max(4, Math.round(W / 12));
    for (let i = 0; i <= nPier; i++) {
      const lx = w.x0 + 2.0 + (W - 4.0) * (i / nPier);
      for (const sz of [w.z0 + 1.5, w.z1 - 1.5]) {
        box('stone', lx, 2.2, sz, 2.1, 9.0, 2.6, 0xd8d2c6);
      }
    }
    // 동·서 외곽 단부 수직 석재 피어
    for (const sx of [w.x0 + 1.5, w.x1 - 1.5]) {
      for (let k = 0; k < 4; k++) {
        const lz = w.z0 + 6 + (D - 12) * (k / 3);
        box('stone', sx, 2.2, lz, 2.6, 9.0, 2.2, 0xd4cec2);
      }
    }

    // 주 전시관 화강석 상부 매스 (y = 11.0..H-5.5m) — 수평 띠창 + 깊은 수직 화강석 핀 리듬
    const mainTop = H - 5.5;
    box('stone', cx, 11.0, cz, W, mainTop - 11.0, D, 0xd5cfc3);
    // 수평 돌림띠 (층간 코니스 · 11m / 20m / 상단 처마)
    for (const y of [11.0, 19.6, mainTop - 0.8]) {
      box('stone', cx, y, cz, W + 1.4, 0.9, D + 1.4, 0xe2dcd0);
    }
    // 남·북 파사드 수평 리본 유리창 (2단)
    for (const y of [13.2, 22.0]) {
      box('glass', cx, y, w.z1 + 0.12, W - 8.0, 3.6, 0.25, 0x93aec3, 3.8, 3.6);
      box('glass', cx, y, w.z0 - 0.12, W - 8.0, 3.6, 0.25, 0x93aec3, 3.8, 3.6);
    }
    // 남측 파사드 수직 화강석 루버 핀 (입체 음영)
    const nFin = Math.round(W / 6.5);
    for (let i = 1; i < nFin; i++) {
      const lx = w.x0 + (W * i) / nFin;
      box('stone', lx, 11.8, w.z1 + 0.45, 0.65, mainTop - 12.6, 0.9, 0xcac3b6);
    }

    // 상층 후퇴 클리어스토리 유리 매스 + 캔틸레버 화강석 지붕 페시아 + 옥상 어두운 기계실 코어
    box('glass', cx, mainTop, cz, W - 12.0, 3.4, D - 12.0, 0x9db8cc, 4.2, 3.4);
    box('stone', cx, mainTop + 3.4, cz, W - 6.0, 1.5, D - 6.0, 0xe0dad0);
    box('dark', cx, mainTop + 4.9, cz, W - 26.0, 0.6, D - 26.0, 0x3a3e44);

    // 열린마당 측 내면 포디움 계단 (열린마당 바닥 0.08m → 전시관 로비 2.2m)
    const innerX = w.dir > 0 ? w.x0 - 2.0 : w.x1 + 2.0;
    for (let s = 0; s < 5; s++) {
      box('stone', innerX - w.dir * (s * 0.75 + 0.4), -0.4, cz, 0.8, 2.2 - s * 0.42 + 0.4, 34.0, s % 2 ? 0xd0cabd : 0xdad4c8);
    }

    // 야간 열주 기단·상층 코니스 난색 경관조명 (glow 버킷, TOD 자동 연동)
    box('glow', cx, 2.35, w.z1 - 0.1, W - 4.0, 0.36, 0.36, 0xffd58e);
    box('glow', cx, 2.35, w.z0 + 0.1, W - 4.0, 0.32, 0.32, 0xffd58e);
    box('glow', cx, 10.85, w.z1 + 0.65, W - 6.0, 0.34, 0.28, 0xffe2ad);
    box('glow', cx, mainTop + 3.15, w.z1 - 2.9, W - 10.0, 0.32, 0.30, 0xffe5b8);
    for (let i = 0; i <= nPier; i++) {
      const lx = w.x0 + 2.0 + (W - 4.0) * (i / nPier);
      box('glow', lx, 2.4, w.z1 - 0.1, 1.1, 1.4, 0.22, 0xffda94);
    }
  }

  // 3) 열린마당 상공 상징 수평 하늘지붕 (동관↔서관 연결 거대 보 · 남산 통경 프레임, 높이 29~34m, 하부 58m×29m 완전 개방)
  box('stone', -30, 30.2, 6, 76, 3.8, 62, 0xd8d2c6);
  box('stone', -30, 34.0, 6, 78, 1.2, 64, 0xe5dfd4);
  box('dark', -30, 29.5, 6, 68, 0.7, 56, 0x2c3036); // 깊은 음영 소핏 천장
  // 하늘지붕 하부 격자 보 + 야간 통경축 프레임 조명
  for (let lz = -18; lz <= 30; lz += 12) {
    box('stone', -30, 29.0, lz, 68, 0.85, 1.2, 0xcac3b6);
    box('glow', -30, 28.88, lz, 64, 0.26, 0.36, 0xffe0a4);
  }
  box('glow', -30, 33.85, 38.1, 74, 0.32, 0.26, 0xffe4b2);
  // 열린마당 양측 거대 문주 파일런 (동관 서단 lx=+4, 서관 동단 lx=-64)
  for (const px of [-64.5, 4.5]) {
    for (const pz of [-24, 34]) {
      box('stone', px, 2.2, pz, 4.2, 28.5, 4.2, 0xdcd6ca);
      box('glow', px, 2.4, pz + (pz > 0 ? 2.18 : -2.18), 3.2, 1.6, 0.25, 0xffe0a4);
    }
  }

  // 4) 거울못 (Mirror Pond · 남서측 실제 HDEM 수면 분지 정합, WATER_UV 무추가재질 반사 수면)
  const mp = o.pond;
  const mcx = (mp.x0 + mp.x1) * 0.5, mcz = (mp.z0 + mp.z1) * 0.5;
  const mw = mp.x1 - mp.x0, md = mp.z1 - mp.z0;
  // 수면 쿼드 (glass 버킷 + WATER_UV 고정 텍셀 = 추가 재질·Draw Call 0, 매끈한 거울 반사)
  {
    const g = A.b.glass, [r, gr, bl] = A.rgb(0x3b5866, 1.0), [u, v] = WATER_UV;
    const p0 = V(mp.x0, mp.y, mp.z0), p1 = V(mp.x1, mp.y, mp.z0);
    const p2 = V(mp.x1, mp.y, mp.z1), p3 = V(mp.x0, mp.y, mp.z1);
    g.pushTri(...p0, ...p3, ...p2, r, gr, bl, u, v, u, v, u, v);
    g.pushTri(...p0, ...p2, ...p1, r, gr, bl, u, v, u, v, u, v);
  }
  // 거울못 사면 화강석 호안 갓돌 (상단 +0.68m, 스커트 −2.6m) + 북안 전망 데크 + 야간 수변 반영등
  const rimH = 3.28;
  box('stone', mcx, -2.6, mp.z0 - 1.2, mw + 4.8, rimH, 2.4, 0xc8c1b4);
  box('stone', mcx, -2.6, mp.z1 + 1.2, mw + 4.8, rimH, 2.4, 0xc8c1b4);
  box('stone', mp.x0 - 1.2, -2.6, mcz, 2.4, rimH, md, 0xc8c1b4);
  box('stone', mp.x1 + 1.2, -2.6, mcz, 2.4, rimH, md, 0xc8c1b4);
  box('stone', mcx, -0.3, mp.z0 - 3.8, mw * 0.72, 0.98, 3.4, 0xd8d1c4); // 북안 박물관 조망 테라스
  // 야간 거울못 내측 수면 반영 띠 + 석등 볼라드
  box('glow', mcx, mp.y + 0.08, mp.z0 + 0.15, mw - 2.0, 0.22, 0.32, 0xffd792);
  box('glow', mcx, mp.y + 0.08, mp.z1 - 0.15, mw - 2.0, 0.22, 0.32, 0xffd792);
  for (let lx = mp.x0 + 10; lx <= mp.x1 - 10; lx += 16) {
    box('glow', lx, 0.72, mp.z0 - 0.8, 0.6, 0.35, 0.6, 0xffe0a6);
    box('glow', lx, 0.72, mp.z1 + 0.8, 0.6, 0.35, 0.6, 0xffe0a6);
  }

  // 5) 청자정 (Cheongjajeong · 고려 청자기와 팔각정, OSM c_0_9 #24 실측 위치 정합)
  const cj = o.pav;
  const [cxW, , czW] = [cj.wx, 0, cj.wz]; // 세계 오프셋 직접 사용 (OSM #24 정확 중심)
  // 팔각 화강석 기단 (상단 +1.15m) + 남안 연결 석교
  A.frustum('stone', cxW, -2.6, czW, 5.4, 5.4, 5.1, 5.1, 3.75, 8, Math.PI / 8, 0xcbc4b7);
  A.frustum('stone', cxW, 1.15, czW, 5.3, 5.3, 5.3, 5.3, 0.22, 8, Math.PI / 8, 0xdcd6ca);
  A.box('stone', cxW, -2.0, czW + 5.8, 3.0, 3.1, 9.6, 0, 0xcfc8bb); // 남안→청자정 돌다리
  // 팔각 주홍 기둥 8본 + 계자난간 + 중앙 마루
  A.frustum('heritage', cxW, 1.37, czW, 4.2, 4.2, 4.2, 4.2, 0.24, 8, Math.PI / 8, 0x7a4c2e);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = cxW + Math.cos(a) * 3.9, pz = czW + Math.sin(a) * 3.9;
    A.frustum('stone', px, 1.37, pz, 0.32, 0.32, 0.28, 0.28, 0.24, 6, 0, 0xd8d1c4);
    A.frustum('heritage', px, 1.61, pz, 0.21, 0.21, 0.19, 0.19, 3.35, 8, 0, 0x9c2d20, 0, 0, false, false);
  }
  // 팔각 난간 띠 + 단청 창방
  A.ringShell('heritage', cxW, 1.75, czW, 3.95, 4.25, 3.95, 4.25, 0.72, 8, 1.0, Math.PI / 8, 0x863622);
  A.frustum('heritage', cxW, 4.75, czW, 4.5, 4.5, 4.8, 4.8, 0.42, 8, Math.PI / 8, 0x2a6650);
  // 고려 청자기와 팔각지붕 (비취 청자빛 3단 현수선 지붕 + 청동 절병통 상륜)
  A.frustum('heritage', cxW, 5.15, czW, 6.2, 6.2, 4.1, 4.1, 1.15, 8, Math.PI / 8, 0x4b8a76);
  A.frustum('heritage', cxW, 6.30, czW, 4.1, 4.1, 1.9, 1.9, 1.45, 8, Math.PI / 8, 0x569a84);
  A.frustum('heritage', cxW, 7.75, czW, 1.9, 1.9, 0.35, 0.35, 1.15, 8, Math.PI / 8, 0x5fa68f);
  A.frustum('heritage', cxW, 8.90, czW, 0.32, 0.32, 0.08, 0.08, 1.05, 8, 0, 0x9e824c);
  // 청자정 야간 처마·내부 등불 조명 (거울못 수면 반영)
  A.frustum('glow', cxW, 4.25, czW, 0.75, 0.75, 0.55, 0.55, 0.85, 8, 0, 0xffd584);
  A.ringShell('glow', cxW, 5.02, czW, 4.9, 5.28, 4.9, 5.28, 0.24, 8, 1.0, Math.PI / 8, 0xffe0a4);
  A.ringShell('glow', cxW, 0.35, czW, 5.15, 5.45, 5.15, 5.45, 0.22, 8, 1.0, Math.PI / 8, 0xffd78c);
}
