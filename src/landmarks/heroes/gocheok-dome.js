// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — gocheok-dome (src/landmarks/index.js에서 무변경 이전)
import { GOCHEOK_DOME_PLINTH_SCALE } from '../../districts.js';
import { GOCHEOK_SPEC, GOCHEOK_DOME_OUTLINE, LandmarkAssembler } from '../index.js';

export function buildGocheokDome(A) {
  const o = GOCHEOK_SPEC, P0 = GOCHEOK_DOME_OUTLINE;
  const P = k => LandmarkAssembler.orientPoly(P0, k);
  const [ax, az] = o.apex;
  const wall = P(o.wallK);
  // 1) 화강석 기단 + 보행 단차 (DEM 요철 대비 -9m 스커트, 상면 +1.0m)
  A.polyPrism('stone', P(GOCHEOK_DOME_PLINTH_SCALE), o.skirt, 1.0 - o.skirt, 0xb9bdc1);
  // 2) 저층 로비 유리 커튼월 + 상부 은회색 외벽
  A.polyPrism('glass', wall, 1.0, o.glassTop - 1.0, 0x9fb6c8, false);
  A.polyPrism('accent', wall, o.glassTop, o.wallTop - o.glassTop, 0xc6ccd3, false);
  // 3) 야간 LED 띠 (저층 상단 · 처마 하단)
  const led = P(o.wallK + 0.0005);
  A.polyPrism('glow', led, o.glassTop + 0.35, 0.45, 0x7fd4ff, false);
  A.polyPrism('glow', led, o.wallTop - 1.0, 0.8, 0xbfe6ff, false);
  // 4) 외벽 수직 루버 핀 (~3m 간격, 벽면과 접하는 1.4m 깊이 · metal 버킷 병합)
  for (let i = 0; i < wall.length; i++) {
    const a = wall[i], b = wall[(i + 1) % wall.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], len = Math.hypot(ex, ez);
    const cnt = Math.max(1, Math.round(len / 3.0)), ry = Math.atan2(-ez / len, ex / len);
    for (let k = 0; k < cnt; k++) {
      const t = (k + 0.5) / cnt;
      A.box('metal', a[0] + ex * t, o.glassTop + 1.2, a[1] + ez * t, 0.32, o.wallTop - o.glassTop - 2.6, 1.4, ry, 0xdfe4ea);
    }
  }
  // 5) 처마 페시아 + 은빛 비대칭 타원 돔 지붕 (편심 정점 → 총고 67.5m)
  const H = o.top - o.eaveY;
  const roofRings = 10;
  A.polyPrism('metal', wall, o.wallTop, o.eaveY - o.wallTop, 0xaab3bd, false);
  // PTFE-coated membrane uses the less metallic facade finish.
  A.polyDome('accent', wall, o.eaveY, H, ax, az, roofRings, 0xc3cbd4, 0xeef2f6, o.expo);
  // 6) 지붕 방사형 구조 리브 (외곽 2정점마다 1개 · 정점 수렴)
  let outer = A.domeRing(wall, ax, az, 1, o.eaveY, H, o.expo);
  for (let k = 1; k <= 8; k++) {
    const inner = A.domeRing(wall, ax, az, 1 - k / roofRings, o.eaveY, H, o.expo);
    for (let i = 0; i < wall.length; i += 2) {
      const a = outer[i], b = inner[i];
      A.beam('metal', a[0], a[1] + 0.2, a[2], b[0], b[1] + 0.2, b[2], 0.55, 0x8e99a6);
    }
    outer = inner;
  }
  // 7) 지붕 크라운 야간 LED 링. 0.4~0.5 구간의 실제 메시 표면에서 보간한다.
  {
    const g = A.b.glow, [r, gr, bl] = A.rgb(0xd8f0ff, 1.0);
    const r1 = A.domeRing(wall, ax, az, 0.40, o.eaveY + 0.03, H, o.expo);
    const r05 = A.domeRing(wall, ax, az, 0.50, o.eaveY + 0.03, H, o.expo);
    const r0 = r1.map((p, i) => p.map((v, axis) => v + (r05[i][axis] - v) * 0.3));
    for (let i = 0; i < wall.length; i++) {
      const j = (i + 1) % wall.length;
      g.pushQuad(...r0[i], ...r0[j], ...r1[j], ...r1[i], r, gr, bl);
    }
  }
}
