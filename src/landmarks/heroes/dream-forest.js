// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, dream-forest-tower (A06 커밋 31ffe461 buildDreamForestTower 이전)
import { DREAM_FOREST_SPEC, dreamForestElevatorY, skewBox, WATER_UV } from '../index.js';

// 회전 데크 로컬(lx, lz) → 세계 (box()의 ry 규약)
function deckPt(dk, lx, lz) {
  const cz = (dk.z0 + dk.z1) * 0.5, cs = Math.cos(dk.ry), sn = Math.sin(dk.ry);
  return [lx * cs + lz * sn, cz - lx * sn + lz * cs];
}

// A06. Full-height glazing (jungle.co.kr/magazine/8101) and open roof shade
// (mediahub.seoul.go.kr/archives/2011528). Bay spacing and sections estimated.
// Keep the light on the rim. The concrete slab already closes the underside.
function soffit(A, x, y, z, w, d, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry), t = 0.1;
  for (const s of [-1, 1]) {
    const u = s * (w - t) / 2, v = s * (d - t) / 2;
    A.box('glow', x + cs * u, y - 0.04, z - sn * u, t, 0.04, d, ry, 0xfff0d2, 0, 0, true);
    A.box('glow', x + sn * v, y - 0.04, z + cs * v, w - 2 * t, 0.04, t, ry, 0xfff0d2, 0, 0, true);
  }
}

export function buildDreamForestTower(A) {
  const o = DREAM_FOREST_SPEC, pl = o.plinth, co = o.core, lb = o.lobby;
  // Start inside the station, high enough to clear the bend in the path below.
  const floor = o.elev.y0, el = { ...o.elev, y0: floor + lb.h / 2 };
  const coreZ = y => co.leanZ * (y - co.y0) / (co.y1 - co.y0); // 높이 y에서 코어 중심 z
  // 1) 남쪽 사면과 서쪽 보행로를 비워 둔 화강석 기단.
  const plX = (pl.x0 + pl.x1) * 0.5, plZ = (pl.z0 + pl.z1) * 0.5;
  const plW = pl.x1 - pl.x0, plD = pl.z1 - pl.z0;
  A.box('stone', plX, pl.skirt, plZ, plW, pl.top - pl.skirt, plD, 0, 0xbdbab3);
  A.box('glow', plX, pl.top - 0.18, plZ, plW + 0.06, 0.1, plD + 0.06, 0, 0xffe2b0);
  // 2) 사선 노출콘크리트 코어 (기초 → 상층 지붕, 북측 8.5m 기울기) + 북면 수직 계단실 유리 슬릿 + 남면 비상계단 창
  skewBox(A, 'accent', 0, 0, 0, co.leanZ, co.y0, co.y1, co.w, co.d, 0xc9c6bf, 0, 0, false);
  const addCoreWindow = (side, y0, y1, width, color, bayWidth) => {
    const faceOffset = side * (co.d * 0.5 + 0.05);
    skewBox(A, 'glass', 0, coreZ(y0) + faceOffset, 0, coreZ(y1) + faceOffset,
      y0, y1, width, 0.14, color, bayWidth, 3.2, false);
  };
  addCoreWindow(-1, co.y0 + 2.6, co.y1 - 12.4, 1.7, 0xd8e4ec, 0.85);
  addCoreWindow(1, co.y0 + 5.0, co.y1 - 12.6, 1.1, 0xcfdde6, 0.55);
  // 코어 기단부 출입 유리 로비 (남북 관통 홀)
  A.box('glass', 0, co.y0, 0, co.w + 1.6, 4.0, co.d - 1.2, 0, 0xc4d6e2, 1.4, 4.0);
  A.box('metal', 0, co.y0 + 4.0, 0, co.w + 2.0, 0.45, co.d - 0.8, 0, 0xdfe3e7, 0, 0, true);
  // 3) 2단 캔틸레버 전망 매스 (슬래브, 유리 커튼월, 페시아, 수직 멀리언 핀, 야간 소핏 띠)
  for (const dk of [o.deck1, o.deck2]) {
    const len = dk.z1 - dk.z0, cz = (dk.z0 + dk.z1) * 0.5, h = dk.y1 - dk.y0;
    A.box('accent', 0, dk.y0 - 0.8, cz, dk.w + 0.4, 0.8, len + 0.4, dk.ry, 0xeeeeea, 0, 0, true);
    A.box('metal', 0, dk.y1 - 0.6, cz, dk.w + 0.3, 0.6, len + 0.3, dk.ry, 0xc2cbd2, 0, 0, true);
    soffit(A, 0, dk.y0 - 0.8, cz, dk.w - 0.8, len - 0.8, dk.ry);
    // One storey per viewing room, two panes between the projecting fins.
    const a = (dk.w - 0.3) / 2, b = (len - 0.3) / 2;
    const wall = (u, v, du, dv, n) => {
      const [x, z] = deckPt(dk, u, v), [X, Z] = deckPt(dk, u + du, v + dv);
      const y = dk.y0, top = dk.y1 - 0.6;
      const glass = A.b.glass, tint = A.rgb(0xb7cfdf);
      const U = n / 2, V = dk === o.deck1 ? 0.25 : 0.75; // cafe and observation room use different lit rows
      glass.pushTri(x, y, z, X, y, Z, X, top, Z, ...tint, 0, V, U, V, U, V + 0.25);
      glass.pushTri(x, y, z, X, top, Z, x, top, z, ...tint, 0, V, U, V + 0.25, 0, V + 0.25);
      for (let i = 0; i < n; i++) {
        const [fx, fz] = deckPt(dk, u + du * i / n, v + dv * i / n);
        A.box('metal', fx, y, fz, 0.22, h - 0.6, 0.22, dk.ry, 0xd6dade);
      }
    };
    for (const s of [-1, 1]) {
      wall(s * a, s * b, 0, -2 * s * b, Math.round(len / 3));
      wall(-s * a, s * b, 2 * s * a, 0, Math.round(dk.w / 3));
    }
  }
  // 4) 상층 옥상 전망 데크: 지붕 슬래브 + 강화유리 난간(4면) + 금속 손스침 + 항공장애 마스트(총고 49.7m)
  {
    const dk = o.deck2, len = dk.z1 - dk.z0, cz = (dk.z0 + dk.z1) * 0.5, rh = o.railTop - o.roofTop;
    A.box('accent', 0, dk.y1, cz, dk.w + 0.3, o.roofTop - dk.y1 - 0.04, len + 0.3, dk.ry, 0xf0f0ec);
    A.box('accent', 0, o.roofTop - 0.04, cz, dk.w + 0.3, 0.04, len + 0.3, dk.ry, 0xb19576);
    // Plain glass guards use an unlit texel, with butt joints under the handrail.
    const uv = A.b.glass.uv, first = uv.length;
    for (const s of [-1, 1]) {
      const [xs, zs] = deckPt(dk, s * (dk.w * 0.5 - 0.1), 0);
      A.box('glass', xs, o.roofTop, zs, 0.06, rh, len - 0.26, dk.ry, 0xe6f0f5);
      A.box('metal', xs, o.railTop, zs, 0.12, 0.08, len - 0.32, dk.ry, 0xcfd4d9, 0, 0, true);
      const [xe, ze] = deckPt(dk, 0, s * (len * 0.5 - 0.1));
      A.box('glass', xe, o.roofTop, ze, dk.w - 0.14, rh, 0.06, dk.ry, 0xe6f0f5);
      A.box('metal', xe, o.railTop, ze, dk.w - 0.08, 0.08, 0.12, dk.ry, 0xcfd4d9, 0, 0, true);
    }
    for (let i = first; i < uv.length; i++) uv[i] = WATER_UV[i % 2];
    // Open shade, estimated span and rise. Keep it clear of the mast and rail.
    A.curvedShell('metal', 0, o.roofTop + 2.7, cz, 7.2, 5, 0.16, 8, 1, dk.ry, u => 0.28 * (1 - 4 * u * u), 0xc4ccd2);
    for (const u of [-2.7, 2.7]) for (const v of [-1.9, 1.9]) {
      const [x, z] = deckPt(dk, u, v);
      A.frustum('metal', x, o.roofTop, z, 0.12, 0.12, 0.12, 0.12, 2.75, 8, 0, 0x939ea7, 0, 0, false);
    }
    const mz = coreZ(co.y1);
    A.box('stone', 0, o.roofTop, mz, 3.2, 1.2, 3.2, dk.ry, 0xbdbab3); // 코어 상부 기계실 캡
    A.frustum('metal', 0, o.roofTop + 1.2, mz, 0.24, 0.24, 0.09, 0.09, o.mastTop - o.roofTop - 1.6, 6, 0, 0xd8dde2);
    A.frustum('glow', 0, o.mastTop - 0.4, mz, 0.2, 0.2, 0.16, 0.16, 0.4, 6, 0, 0xff5a48, 0, 0, true, true); // 항공장애등
  }
  // 5) 캔틸레버 사선 지지 스트럿 (코어 북면 → 하층 끝단 하부, 하층 지붕 → 상층 끝단 하부)
  for (const s of [-1, 1]) {
    const y = 17.0, cz0 = coreZ(y) - co.d * 0.5;
    A.beam('metal', s * 2.4, y, cz0 + 0.36, s * 5.6, o.deck1.y0 - 0.5, o.deck1.z0 + 1.2, 0.32, 0xbfc5cc);
    const [tx, tz] = deckPt(o.deck2, s * 5.6, o.deck2.z0 - (o.deck2.z0 + o.deck2.z1) * 0.5 + 1.0);
    A.beam('metal', s * 5.4, o.deck1.y1 - 0.35, o.deck1.z0 + 0.6, tx, o.deck2.y0 - 0.55, tz, 0.22, 0xbfc5cc);
  }
  // 6) 경사 승강기와 금속 하부 받침. 교각 높이는 충돌에 쓰는 원래 경사선을 따른다.
  const ey = z => dreamForestElevatorY(el, z);
  const run = Math.hypot(el.z1 - el.z0, el.y1 - el.y0);
  skewBox(A, 'glass', el.x, el.z0, el.x, el.z1, el.y0, el.y1, el.w, el.d, 0xb3c7d5, el.w / 2, run / 12, false);
  // Closed steel bed between the inclined shaft and the two rails.
  const bed = el.d / 2 - 0.3;
  skewBox(A, 'metal', el.x, el.z0 + bed, el.x, el.z1 + bed, el.y0 - 0.5, el.y1 - 0.5, el.w - 0.16, 0.6, 0x83909a, 0, 0, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.beam('metal', el.x + sx * el.w * 0.5, el.y0, el.z0 + sz * el.d * 0.5, el.x + sx * el.w * 0.5, el.y1, el.z1 + sz * el.d * 0.5, 0.12, 0xe1e5e9);
  }
  for (let k = 1; k < 12; k++) {
    const z = el.z0 + (el.z1 - el.z0) * (k / 12), y = ey(z);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [el.x + sx * el.w * 0.5, y, z + sz * el.d * 0.5]);
    for (let i = 0; i < 4; i++) A.beam('metal', ...c[i], ...c[(i + 1) % 4], 0.08, 0xdfe3e7);
  }
  for (const sx of [-1, 1]) {
    A.beam('metal', el.x + sx * 1.1, el.y0 - 0.5, el.z0 + el.d * 0.5, el.x + sx * 1.1, el.y1 - 0.28, el.z1 + el.d * 0.5 - 0.08, 0.2, 0x9aa3ad);
    const x = el.x + sx * el.w / 2;
    for (const s of [-1, 1]) {
      const dz = s * (el.d / 2 - 0.58);
      skewBox(A, 'metal', x, el.z0 + dz, x, el.z1 + dz, el.y0, el.y1, 0.12, 1.08, 0xbac4cd, 0, 0, false);
    }
    skewBox(A, 'glow', x + sx * 0.05, el.z0 + 1.1, x + sx * 0.05, el.z1 + 1.1, el.y0, el.y1, 0.04, 0.12, 0xcfeaff, 0, 0, false);
  }
  for (const pz of o.piers) {
    const top = dreamForestElevatorY(o.elev, pz) - 1.1;
    A.box('accent', el.x, -2.0, pz, 0.9, top + 2.0, 0.9, 0, 0xbebbb4);
    A.box('metal', el.x, top, pz, el.w + 0.6, 0.45, 1.2, 0, 0xaab2bb, 0, 0, true);
  }
  // 경사 승강 캐빈 (샤프트 상단 1/3 지점, 난색 실내광)
  {
    const z = el.z0 + (el.z1 - el.z0) * 0.62, y = ey(z);
    skewBox(A, 'glow', el.x, z - 1.1, el.x, z + 1.1, y - 0.2, y + 2.0, el.w - 0.7, 1.6, 0xffe6bf);
  }
  // 하부 승강장 (화강석 패드 + 유리 박스 + 캐노피), 상부 연결 브리지(하층 카페 레벨)
  {
    const cz = (lb.z0 + lb.z1) * 0.5, d = lb.z1 - lb.z0;
    // Keep the stone base within the existing lobby collision on the hillside.
    A.box('stone', lb.x, lb.skirt, cz, lb.w, floor - lb.skirt, d, 0, 0xbdbab3);
    const clear = lb.h - 0.2, bay = (lb.w - 0.16) / 4;
    skewBox(A, 'glass', lb.x, cz, lb.x, cz, floor, floor + clear, 4 * bay, d - 0.16, 0xc0d4e0, bay, clear, false);
    A.box('metal', lb.x, floor + clear, cz, lb.w, 0.2, d, 0, 0x84919b, 0, 0, true);
    for (const s of [-1, 1]) {
      const z = cz + s * (d - 0.14) / 2;
      for (const u of [-2, -1, 0, 1, 2]) {
        A.box('metal', lb.x + u * bay, floor, z, 0.1, clear, 0.14, 0, 0x84919b);
      }
    }
    A.box('accent', lb.x, floor + lb.h, cz, lb.w + 1.6, 0.35, d + 2.2, 0, 0xeeeeea, 0, 0, true);
    soffit(A, lb.x, floor + lb.h, cz, lb.w + 1.2, d + 1.8, 0);
    // The landing covers the full inclined cut. Join the bridge at the deck edge.
    const bx0 = o.deck1.w / 2 + 0.2, bx1 = el.x - el.w / 2 - 0.4;
    for (const [x, z, w, depth] of [
      [(bx0 + bx1) / 2, el.z1 - 1.2, bx1 - bx0, 3.4],
      [el.x, el.z1 - 0.3, el.w + 0.8, el.d + 1],
    ]) {
      A.box('accent', x, el.y1 - 0.5, z, w, 0.5, depth, 0, 0xeeeeea, 0, 0, true);
      A.box('metal', x, el.y1 + 2.6, z, w, 0.6, depth, 0, 0xc2cbd2, 0, 0, true);
    }
    const panes = (x, z, w, depth) => skewBox(A, 'glass', x, z, x, z, el.y1, el.y1 + 2.6, w, depth, 0xc0d4e0, w / 2, 2.6, false);
    panes((bx0 + bx1) / 2, el.z1 - 1.2, bx1 - bx0 + 1, 3);
    panes(el.x, el.z1 - 1.3, el.w, 1.6);
    A.box('metal', el.x, el.y1, el.z1 + 0.6, el.w + 0.8, 2.6, 2.4, 0, 0xd6dade);
  }
}
