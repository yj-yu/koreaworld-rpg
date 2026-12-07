// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — dream-forest-tower (A06 커밋 31ffe461 buildDreamForestTower 이전)
import { DREAM_FOREST_SPEC, dreamForestElevatorY, skewBox } from '../index.js';

// 회전 데크 로컬(lx, lz) → 세계 (box()의 ry 규약)
function deckPt(dk, lx, lz) {
  const cz = (dk.z0 + dk.z1) * 0.5, cs = Math.cos(dk.ry), sn = Math.sin(dk.ry);
  return [lx * cs + lz * sn, cz - lx * sn + lz * cs];
}

export function buildDreamForestTower(A) {
  const o = DREAM_FOREST_SPEC, pl = o.plinth, co = o.core, el = o.elev, lb = o.lobby;
  const coreZ = y => co.leanZ * (y - co.y0) / (co.y1 - co.y0); // 높이 y에서 코어 중심 z
  // 1) 남쪽 사면과 서쪽 보행로를 비워 둔 화강석 기단.
  const plX = (pl.x0 + pl.x1) * 0.5, plZ = (pl.z0 + pl.z1) * 0.5;
  const plW = pl.x1 - pl.x0, plD = pl.z1 - pl.z0;
  A.box('stone', plX, pl.skirt, plZ, plW, pl.top - pl.skirt, plD, 0, 0xbdbab3);
  A.box('glow', plX, pl.top - 0.18, plZ, plW + 0.06, 0.1, plD + 0.06, 0, 0xffe2b0);
  // 2) 사선 노출콘크리트 코어 (기초 → 상층 지붕, 북측 8.5m 기울기) + 북면 수직 계단실 유리 슬릿 + 남면 비상계단 창
  skewBox(A, 'accent', 0, 0, 0, co.leanZ, co.y0, co.y1, co.w, co.d, 0xc9c6bf);
  const addCoreWindow = (side, y0, y1, width, color, bayWidth) => {
    const faceOffset = side * (co.d * 0.5 + 0.05);
    skewBox(A, 'glass', 0, coreZ(y0) + faceOffset, 0, coreZ(y1) + faceOffset,
      y0, y1, width, 0.14, color, bayWidth, 3.2, false);
  };
  addCoreWindow(-1, co.y0 + 2.6, co.y1 - 12.4, 1.7, 0xd8e4ec, 0.85);
  addCoreWindow(1, co.y0 + 5.0, co.y1 - 12.6, 1.1, 0xcfdde6, 0.55);
  // 코어 기단부 출입 유리 로비 (남북 관통 홀)
  A.box('glass', 0, co.y0, 0, co.w + 1.6, 4.0, co.d - 1.2, 0, 0xc4d6e2, 1.4, 4.0);
  A.box('metal', 0, co.y0 + 4.0, 0, co.w + 2.0, 0.45, co.d - 0.8, 0, 0xdfe3e7);
  // 3) 2단 캔틸레버 전망 매스 (슬래브 · 유리 커튼월 · 페시아 · 수직 멀리언 핀 · 야간 소핏 띠)
  for (const dk of [o.deck1, o.deck2]) {
    const len = dk.z1 - dk.z0, cz = (dk.z0 + dk.z1) * 0.5, h = dk.y1 - dk.y0;
    A.box('accent', 0, dk.y0 - 0.8, cz, dk.w + 0.4, 0.8, len + 0.4, dk.ry, 0xeeeeea, 0, 0, true);
    A.box('glass', 0, dk.y0, cz, dk.w - 0.3, h - 0.6, len - 0.3, dk.ry, 0xb7cfdf, 1.5, 2.7);
    A.box('metal', 0, dk.y1 - 0.6, cz, dk.w + 0.3, 0.6, len + 0.3, dk.ry, 0xe4e7ea);
    A.box('glow', 0, dk.y0 - 0.86, cz, dk.w - 0.8, 0.06, len - 0.8, dk.ry, 0xfff0d2, 0, 0, true);
    const nL = Math.round(len / 3.0), nW = Math.round(dk.w / 3.0);
    for (let k = 0; k <= nL; k++) {
      const lz = -len * 0.5 + (len * k) / nL;
      for (const s of [-1, 1]) { const [x, z] = deckPt(dk, s * (dk.w * 0.5 - 0.08), lz); A.box('metal', x, dk.y0, z, 0.22, h - 0.6, 0.22, dk.ry, 0xd6dade); }
    }
    for (let k = 1; k < nW; k++) {
      const lx = -dk.w * 0.5 + (dk.w * k) / nW;
      for (const s of [-1, 1]) { const [x, z] = deckPt(dk, lx, s * (len * 0.5 - 0.08)); A.box('metal', x, dk.y0, z, 0.22, h - 0.6, 0.22, dk.ry, 0xd6dade); }
    }
  }
  // 4) 상층 옥상 전망 데크: 지붕 슬래브 + 강화유리 난간(4면) + 금속 손스침 + 항공장애 마스트(총고 49.7m)
  {
    const dk = o.deck2, len = dk.z1 - dk.z0, cz = (dk.z0 + dk.z1) * 0.5, rh = o.railTop - o.roofTop;
    A.box('accent', 0, dk.y1, cz, dk.w + 0.3, o.roofTop - dk.y1, len + 0.3, dk.ry, 0xf0f0ec);
    for (const s of [-1, 1]) {
      const [xs, zs] = deckPt(dk, s * (dk.w * 0.5 - 0.1), 0);
      A.box('glass', xs, o.roofTop, zs, 0.06, rh, len, dk.ry, 0xe6f0f5);
      A.box('metal', xs, o.railTop, zs, 0.12, 0.08, len, dk.ry, 0xcfd4d9);
      const [xe, ze] = deckPt(dk, 0, s * (len * 0.5 - 0.1));
      A.box('glass', xe, o.roofTop, ze, dk.w, rh, 0.06, dk.ry, 0xe6f0f5);
      A.box('metal', xe, o.railTop, ze, dk.w, 0.08, 0.12, dk.ry, 0xcfd4d9);
    }
    const mz = coreZ(co.y1);
    A.box('stone', 0, o.roofTop, mz, 3.2, 1.2, 3.2, dk.ry, 0xbdbab3); // 코어 상부 기계실 캡
    A.frustum('metal', 0, o.roofTop + 1.2, mz, 0.24, 0.24, 0.09, 0.09, o.mastTop - o.roofTop - 1.6, 6, 0, 0xd8dde2);
    A.frustum('glow', 0, o.mastTop - 0.4, mz, 0.2, 0.2, 0.16, 0.16, 0.4, 6, 0, 0xff5a48); // 항공장애등
  }
  // 5) 캔틸레버 사선 지지 스트럿 (코어 북면 → 하층 끝단 하부, 하층 지붕 → 상층 끝단 하부)
  for (const s of [-1, 1]) {
    const y = 17.0, cz0 = coreZ(y) - co.d * 0.5;
    A.beam('metal', s * 2.4, y, cz0, s * 5.6, o.deck1.y0 - 0.8, o.deck1.z0 + 1.2, 0.32, 0xbfc5cc);
    const [tx, tz] = deckPt(o.deck2, s * 5.6, o.deck2.z0 - (o.deck2.z0 + o.deck2.z1) * 0.5 + 1.0);
    A.beam('metal', s * 5.4, o.deck1.y1, o.deck1.z0 + 0.6, tx, o.deck2.y0 - 0.8, tz, 0.22, 0xbfc5cc);
  }
  // 6) 경사 엘리베이터 매스: 유리 샤프트(약 44°) + 모서리 프레임 · 링 리브 + 하부 레일 트러스 + 교각 3기 + 야간 측면 띠
  const ey = z => dreamForestElevatorY(el, z);
  skewBox(A, 'glass', el.x, el.z0, el.x, el.z1, el.y0, el.y1, el.w, el.d, 0xc3d8e6, 0.85, 2.2, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.beam('metal', el.x + sx * el.w * 0.5, el.y0, el.z0 + sz * el.d * 0.5, el.x + sx * el.w * 0.5, el.y1, el.z1 + sz * el.d * 0.5, 0.12, 0xe1e5e9);
  }
  for (let k = 1; k < 12; k++) {
    const z = el.z0 + (el.z1 - el.z0) * (k / 12), y = ey(z);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [el.x + sx * el.w * 0.5, y, z + sz * el.d * 0.5]);
    for (let i = 0; i < 4; i++) A.beam('metal', ...c[i], ...c[(i + 1) % 4], 0.08, 0xdfe3e7);
  }
  for (const sx of [-1, 1]) {
    A.beam('metal', el.x + sx * 1.1, el.y0 - 0.5, el.z0 + el.d * 0.5, el.x + sx * 1.1, el.y1 - 0.5, el.z1 + el.d * 0.5, 0.2, 0x9aa3ad);
    skewBox(A, 'glow', el.x + sx * (el.w * 0.5 + 0.03), el.z0, el.x + sx * (el.w * 0.5 + 0.03), el.z1, el.y0 + 0.2, el.y1 + 0.2, 0.04, 0.22, 0xcfeaff, 0, 0, false);
  }
  for (const pz of o.piers) {
    const top = ey(pz) - 1.1;
    A.box('accent', el.x, -2.0, pz, 0.9, top + 2.0, 0.9, 0, 0xbebbb4);
    A.box('metal', el.x, top, pz, el.w + 0.6, 0.45, 1.2, 0, 0xaab2bb);
  }
  // 경사 승강 캐빈 (샤프트 상단 1/3 지점 · 난색 실내광)
  {
    const z = el.z0 + (el.z1 - el.z0) * 0.62, y = ey(z);
    skewBox(A, 'glow', el.x, z - 1.1, el.x, z + 1.1, y - 0.2, y + 2.0, el.w - 0.7, 1.6, 0xffe6bf);
  }
  // 하부 승강장 (화강석 패드 + 유리 박스 + 캐노피) · 상부 연결 브리지(하층 카페 레벨)
  {
    const cz = (lb.z0 + lb.z1) * 0.5, d = lb.z1 - lb.z0;
    A.box('stone', lb.x, lb.skirt, cz, lb.w + 3.0, el.y0 - lb.skirt, d + 3.0, 0, 0xbdbab3);
    A.box('glass', lb.x, el.y0, cz, lb.w, lb.h, d, 0, 0xc0d4e0, 1.4, lb.h);
    A.box('accent', lb.x, el.y0 + lb.h, cz, lb.w + 1.6, 0.35, d + 2.2, 0, 0xeeeeea, 0, 0, true);
    A.box('glow', lb.x, el.y0 + lb.h - 0.06, cz, lb.w + 1.2, 0.05, d + 1.8, 0, 0xfff0d2, 0, 0, true);
    const bx0 = o.deck1.w * 0.5, bx1 = el.x - el.w * 0.5;
    A.box('accent', (bx0 + bx1) * 0.5, el.y1 - 0.5, el.z1 - 1.2, bx1 - bx0 + 0.6, 0.5, 3.4, 0, 0xeeeeea, 0, 0, true);
    A.box('glass', (bx0 + bx1) * 0.5, el.y1, el.z1 - 1.2, bx1 - bx0 + 0.4, 2.6, 3.0, 0, 0xc0d4e0, 1.2, 2.6);
    A.box('metal', el.x, el.y1, el.z1 + 0.6, el.w + 0.8, 3.2, 2.4, 0, 0xd6dade); // 상부 승강장 기계실
  }
}
