// 지방 관공서(시청,군청,구청,보건소,행정복지센터,읍,면사무소)와 병원 앞: 게양대 3, 상징 없는 돌 표지판(일반 낱말만, 실제 이름,로고 없음), 주차장 칸 선.
//   절차적 추정(실측 아님). 자리 근거 = 청크 표지 이름(streamer.korea.buildChunk().signs: 저장소 Overture 상가 점 + 런타임 벡터 타일 POI 이름),
//   그리고 7개 광역시,특별자치시 OSM 관공서(시청,구청,군청,도청),큰 병원 자리(public/props/civic-osm-data.js, 이름 표지보다 먼저, 이름 글 없음)
//   저장소 Overture 점엔 병원(의료 분류 2)이 있고 관공서는 없음(시청 낱말은 '시청점' 같은 가게 지점명뿐): 관공서는 런타임 POI 이름으로만 생김
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 이름: 분류가 음식(0),소매(1)면 제외('스타벅스 전주시청' 같은 지점명). 괄호 뒤붙이 뗀 이름이 관공서 낱말(OFFICE)로 끝나면 관공서, 병원,의료원으로 끝나면(동물,가축,애견,펫,공구,약품 든 이름 제외) 병원
// 건물: 점이 든 건물, 없으면 외곽선 10m 안 가장 가까운 건물. 건물마다 하나. 관공서 바닥 bbox ≥ 150㎡,처마 높이 ≥ 4m, 병원 ≥ 400㎡,≥ 7m
// 정면: 길이 6m+ 변마다 가운데에서 바깥으로 1m씩 30m까지, 처음 닿는 차도(등급 ≤ 5) 거리 − 1.5 = 앞마당 F ≥ 4.5인 변 가운데 길 거리가 가장 짧은 변(다른 건물에 먼저 막히면 제외)
//   (길에 바로 붙은 변(앞마당 < 4.5m)은 건너뜀: 거리 쪽 상가형이면 옆,뒤 앞마당 쪽이 정면)
//   OSM 자리는 60m까지 찾고, 길 닿는 변이 없으면 빈 땅 8m+ 변 중 가장 긴 변(앞마당 = 빈 땅 − 1.5, 20m까지)
//   앞마당 포장(정면 변 전체 × 앞 주차장 앞까지 또는 F − 1, 14m까지, 지형 기본 도시 지면과 같은 회색 판)과 현관 캐노피(정면 가운데, 표지판,게양대 사이, 병원은 깊은 차 대는 지붕 + 기둥 2, 틀,문살 있는 유리 문 판):
//     아래 placeSites 주석. 게양대,표지판은 포장 위에 섬
//   변 좌표 a(변 가운데 0), d(바깥 거리). 무리 반폭 sa = min(l/2, 캐노피 폭/2 + 9)(긴 정면에서도 현관 가까이).
//   게양대 3: a = sa − 2 − gap × i(gap 2.4 m, 짧은 정면은 캐노피 피해 좁힘), d = 포장이 있으면 max(min(3.5, F − 1), 포장 깊이 − 1.5)(포장 앞쪽, 거리에서 보이게), 없으면 min(3.5, F − 1),
//     콘크리트 받침 + 기둥(관공서 10m, 병원 8m) + 무늬 없는 깃발 min(1.85, gap − 0.25) 폭, 2:3(흰, 파랑, 초록)
//   표지판: a = min(−sa + 3, 가장 안쪽 게양대 − 2.35), d = 포장이 있으면 max(min(4, F − 1), 포장 깊이 − 1.2), 없으면 min(4, F − 1), 돌 받침 3.6 × 0.4 × 0.7 + 판 3.4 × 1.1 × 0.25(관공서 짙은 회색에 흰 글자, 병원 흰 판에 초록 글자) + 글자 판(길 쪽)
//   주차장: 앞마당 F ≥ 9.5면 d = F − 6.9 … F − 1.5, a = −l/2 + 5.5 … l/2 − 7.5(표지판,게양대 피함), 아니면 다른 변(길이 10m+) d = 1.5 … 6.9.
//     칸 2.5m(3~16칸), 5m 선 + 안쪽 끝 가로선, 아스팔트 판(윗면 = 최고 지반 + 0.03). 판 2m 격자 점이 모두 건물 밖, 길(등급 ≤ 6) 0.3m 밖일 때만
//   게양대,표지판 자리도 건물 밖, 길 밖일 때만(아니면 그것만 생략)
// 메시 2개(DC +2): 0 단위 상자(가운데 원점, Lambert + instanceColor), 1 글자 판(아틀라스 + morph). 충돌체 없음. 밤 조명 없음
// 7개 광역시,특별자치시 OSM 관공서,큰 병원 자리(scripts/bake-civic-fronts.mjs, ODbL, 이름 글 없음): 이름 표지보다 먼저 씀
import { restCanvas } from '../lib/canvas-rest.js';
import { CIVIC_OSM } from './civic-osm-data.js';
// [BLDG-A] V82 city halls outside the 7 cities (scripts/bake-civic-extra.mjs, OSM townhall nodes, same format; gpu-a shots-1214-w Gimhae)
import { CIVIC_EXTRA } from './civic-extra-data.js';
// 올린 뒤에는 캔버스 픽셀을 놓는다(다시 그리지 않는 고정 아틀라스, iOS에서는 캔버스가 GPU 메모리를 따로 잡는다)
export const WORDS = ['시청', '군청', '구청', '도청', '보건소', '보건지소', '보건진료소', '행정복지센터', '주민센터', '읍사무소', '면사무소', '병원', '의료원', '요양병원'];
import { uploadTransforms } from '../npc/instance-uploads.js';

export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, run, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const NW = WORDS.length, OFFICE = /(시청|군청|구청|도청|보건소|보건지소|보건진료소|행정복지센터|주민센터|읍사무소|면사무소)$/, HOSP = /(요양병원|병원|의료원)$/, NOTH = /동물|가축|애견|펫|공구|약품/;
  const CONC = lin([0.7, 0.69, 0.66]), POLE = lin([0.88, 0.88, 0.9]), STONE = lin([0.55, 0.53, 0.5]), DARK = lin([0.2, 0.21, 0.23]), WHITE = lin([0.93, 0.93, 0.91]);
  // 앞마당 포장 = 지형 기본 도시 지면(src/chunk-format.js COVER_COL[0], 선형 값 그대로: 둘레 회색 광장과 같은 톤, 이음매 줄임)
  // 문: 밝은 청회색 유리 판 + 짙은 틀,가운데 문살,가로 살(불투명 검정 상자로 보였음)
  const PAVE = [0.25, 0.245, 0.23], GLASS = lin([0.44, 0.56, 0.64]), FRAME = lin([0.17, 0.18, 0.2]), CANOPY = lin([0.86, 0.86, 0.84]);
  const ASPH = lin([0.2, 0.2, 0.21]), LINE = lin([0.92, 0.92, 0.9]), GREEN = lin([0.1, 0.45, 0.25]), FLAGS = [[0.96, 0.96, 0.96], [0.12, 0.32, 0.7], [0.15, 0.55, 0.3]].map(lin);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 이름 → { office, w(낱말 번호) } | null
  const kindOf = (name, cat) => {
    const nm = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (cat === 0 || cat === 1) return null;
    let m = nm.match(OFFICE);
    if (m) return { office: true, w: WORDS.indexOf(m[1]) };
    if (NOTH.test(nm)) return null;
    m = nm.match(HOSP);
    return m ? { office: false, w: WORDS.indexOf(m[1]) } : null;
  };
  const segD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length >> 1; i < n; i++) { const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l2 = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)); d = Mmin(d, Mhypot(x - ax - t * dx, z - az - t * dz)); } return d; };
  // OSM 자리를 청크 키로: 'tx,tz' → [[x, z, 관공서 1|0, 낱말]]
  const OSM_BY = new Map();
  for (const e of [...CIVIC_OSM, ...CIVIC_EXTRA]) { const k = Mfloor(e[0] / 500) + ',' + Mfloor(e[1] / 500); (OSM_BY.get(k) || OSM_BY.set(k, []).get(k)).push(e); }
  const osmOf = (tx, tz) => OSM_BY.get(tx + ',' + tz) || [];
  // community centres and hospitals of the nationwide point tiles, fetched for the 16 km tile of the chunk only (no tile, no points: [])
  const civicOf = (tx, tz) => import('../lib/civic-kr.js').then(m => m.sitesOfChunk(tx, tz)).catch(() => []);
  // signs: [[x, z, 0, cat, name]], osm: [[x, z, 관공서 1|0, 낱말]](이름 표지보다 먼저), rd(x, z, pad, hi), H(x, z)
  function placeSites({ coll: list, signs, osm, est, rd, H }) {
    const out = [], used = new Set(), B = list.filter(b => isBldg(b) && b.pts?.length >= 6), sites = [];
    const inB = (x, z) => B.some(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    const free = (x, z, hi = 6, pad = 0.3) => !inB(x, z) && !rd(x, z, pad, hi);
    // est: nationwide points without a name (public/lib/civic-kr-core.js siteRows, the sign word is an estimate), after the named signs so that a real name wins
    const spot = ([x, z, of, w]) => [x, z, { office: !!of, w, osm: true }];
    const cand = [...(osm || []).map(spot), ...(signs || []).map(sg => [sg[0], sg[1], kindOf(sg[4], sg[3])]), ...(est || []).map(spot)];
    for (const [px, pz, k] of cand) {
      if (!k) continue;
      let b = B.find(o => pip(px, pz, o.pts));
      if (!b) { let bd = 10; for (const o of B) { const d = segD(px, pz, o.pts); if (d < bd) { bd = d; b = o; } } }
      if (!b || used.has(b) || globalThis.__koopGates?.on?.(b)) continue; // traffic-ext/base-buildings.js
      const P = b.pts, n = P.length >> 1;
      let g = Infinity, s2 = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; g = Mmin(g, H(P[i * 2], P[i * 2 + 1])); s2 += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
      const h = b.top - (b.ridge ? b.ridge[4] : 0) - g, A = (b.x1 - b.x0) * (b.z1 - b.z0);
      if (k.office ? A < 150 || h < 4 : A < 400 || h < 7) continue;
      // 변 목록: 바깥 법선, 길까지 거리
      const E = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 6) continue;
        const ex = dx / l, ez = dz / l, sgn = s2 < 0 ? -1 : 1, nx = ez * sgn, nz = -ex * sgn, mx = ax + dx / 2, mz = az + dz / 2;
        // OSM 자리(확인된 관공서,병원)는 넓은 마당 안 건물이 많아 60 m까지, open = 처음 막는 건물(또는 길,끝)까지 거리
        let road = 0, open = 0;
        for (let d = 1, dm = k.osm ? 60 : 30; d <= dm; d++) { const x = mx + nx * d, z = mz + nz * d; if (rd(x, z, 0, 5)) { road = d; break; } if (d > 1 && inB(x, z)) break; open = d; }
        E.push({ l, ex, ez, nx, nz, mx, mz, road, open });
      }
      let fr = E.filter(e => e.road - 1.5 >= 4.5).sort((a, c) => a.road - c.road)[0], F = fr ? Mmin(20, fr.road - 1.5) : 0;
      // OSM 자리에 길 닿는 변이 없으면: 빈 땅 8 m 이상인 변 중 가장 긴 변(같으면 빈 땅이 넓은 변), 앞마당 = min(20, 빈 땅 − 1.5)
      if (!fr && k.osm) { fr = E.filter(e => !e.road && e.open >= 8).sort((a, c) => c.l - a.l || c.open - a.open)[0]; if (fr) F = Mmin(20, fr.open - 1.5); }
      if (!fr) continue;
      used.add(b);
      const at = (e, a, d) => [e.mx + e.ex * a + e.nx * d, e.mz + e.ez * a + e.nz * d];
      const yawOf = e => Matan2(e.nx, e.nz);
      const box = (e, a, d, y, s, col) => { const [x, z] = at(e, a, d); out.push({ t: 0, x, y, z, yaw: yawOf(e), s, col }); };
      const site = { b, office: k.office, w: k.w, osm: !!k.osm, front: fr, F, parts: [] };
      sites.push(site);
      // 주차장(먼저: 앞마당 포장이 앞 주차장 앞에서 끝남)
      const strip = (e, a0, a1, d0) => {
        const len = a1 - a0, nst = Mmin(16, Mfloor(len / 2.5));
        if (nst < 3) return false;
        const w = nst * 2.5, am = (a0 + a1) / 2, d1 = d0 + 5.4;
        let lo = Infinity, hi = -Infinity;
        for (let a = am - w / 2; a <= am + w / 2 + 1e-6; a += Mmin(2, w / Math.ceil(w / 2))) for (let d = d0; d <= d1 + 1e-6; d += 1.8) {
          const [x, z] = at(e, a, d);
          if (!free(x, z)) return false;
          const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y);
        }
        if (hi - lo > 1) return false;
        const top = hi + 0.03, dm = (d0 + d1) / 2;
        box(e, am, dm, (top + lo - 0.1) / 2, [w, top - lo + 0.1, 5.4], ASPH);
        for (let i = 0; i <= nst; i++) box(e, am - w / 2 + i * 2.5, dm, top + 0.01, [0.1, 0.02, 5], LINE);
        box(e, am, d0 + 0.2, top + 0.01, [w, 0.02, 0.1], LINE);
        site.parking = { e, am, w, d0, d1, nst };
        return true;
      };
      if (!(F >= 9.5 && strip(fr, -fr.l / 2 + 5.5, fr.l / 2 - 7.5, F - 6.9)))
        for (const e of E.filter(e => e !== fr && e.l >= 10).sort((a, c) => c.l - a.l)) if (strip(e, -e.l / 2 + 1, e.l / 2 - 1, 1.5)) break;
      const frontPark = site.parking?.e === fr ? site.parking : null;
      // 앞마당 포장: 정면 변 전체(양끝 0.5 m 안쪽) × 벽에서 dp(앞 주차장이면 그 앞 0.2 m, 아니면 F − 1, 14 m까지). 2 m 격자 점이 건물,차도(≤ 6) 밖이고 지반 차 ≤ 0.8 m일 때까지 1 m씩 줄임(3 m 미만이면 없음)
      //   윗면 = 최고 지반 + 0.04, 게양대,표지판,기둥은 포장 위에 섬
      let pave = null;
      for (let dp = Mmin(14, frontPark ? frontPark.d0 - 0.2 : F - 1); dp >= 3 && !pave; dp -= 1) {
        const a0 = -fr.l / 2 + 0.5, a1 = fr.l / 2 - 0.5;
        let okp = true, lo = Infinity, hi = -Infinity;
        for (let a = a0; okp && a <= a1 + 1e-6; a += (a1 - a0) / Math.ceil((a1 - a0) / 2)) for (let d = 0.4; d <= dp + 1e-6; d += Mmax(0.5, (dp - 0.4) / Math.ceil((dp - 0.4) / 2))) {
          const [x, z] = at(fr, a, d);
          if (!free(x, z)) { okp = false; break; }
          const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y);
        }
        if (okp && hi - lo <= 0.8) pave = { dp, top: hi + 0.04, lo, a0, a1 };
      }
      if (pave) {
        box(fr, 0, pave.dp / 2, (pave.top + pave.lo - 0.1) / 2, [pave.a1 - pave.a0, pave.top - pave.lo + 0.1, pave.dp], PAVE);
        site.pave = pave; site.parts.push('pave');
      }
      const gy = (x, z, d) => pave && d <= pave.dp ? Mmax(H(x, z), pave.top) : H(x, z);
      // 캐노피 폭(표지판,게양대 사이 l − 12.8 이하)과 무리 반폭 sa: 게양대,표지판을 현관 가까이(캐노피 끝 + 9 m 안, 긴 정면에서 끝으로 멀어지지 않게)
      //   게양대 간격 gap = 2.4 m, 짧은 정면에선 마지막 받침이 캐노피 끝 0.3 m 밖에 오게 좁힘(1.925 m까지), 캐노피 없는 짧은 정면은 1.8 m(깃발 폭 = min(1.85, gap − 0.25), 다음 기둥 0.2 m 앞까지)
      const CW0 = Mmin(k.office ? 10 : 14, fr.l - 12.8), sa = Mmin(fr.l / 2, Mmax(CW0, 4) / 2 + 9), gap = CW0 >= 4 ? Mmin(2.4, (sa - 2.55 - CW0 / 2) / 2) : 1.8, fw = Mmin(1.85, gap - 0.25);
      site.sa = sa; site.gap = gap;
      // 게양대,표지판 앞뒤 자리: 포장이 있으면 포장 앞쪽 끝(거리에서 보이게), 없으면 벽 앞 3.5 / 4 m
      const pd = pave ? Mmax(Mmin(3.5, F - 1), pave.dp - 1.5) : Mmin(3.5, F - 1), sd = pave ? Mmax(Mmin(4, F - 1), pave.dp - 1.2) : Mmin(4, F - 1);
      // 현관 캐노피: 정면 변 가운데, 폭 = min(관공서 10 / 병원 14, l − 12.8)(표지판,게양대 무리 사이) ≥ 4 m. 밑면 관공서 3.8 m / 병원 4.4 m(건물 높이 − 1.5 m 넘으면 없음)
      //   깊이 = min(관공서 3.2 / 병원 7, 앞 주차장 앞 0.6 m 또는 F − 1.2); 2.5 m 이상이면 바깥 모서리 기둥 2(0.4 m, 건물,차도 밖), 아니면 기둥 없는 1.8 m 차양
      //   유리 문 판(폭 min(4.8, 캐노피 − 2), 높이 2.5, 밝은 청회색) + 짙은 틀,가운데 문살,가로 살, 벽에 붙임
      {
        const cw = CW0, cb = k.office ? 3.8 : 4.4, [wx, wz] = at(fr, 0, 0.3), g0 = gy(wx, wz, 0.3);
        if (cw >= 4 && h - (g0 - g) >= cb + 1.5) {
          let D = Mmin(k.office ? 3.2 : 7, frontPark ? frontPark.d0 - 0.6 : F - 1.2), cols = D >= 2.5;
          const cp = cols ? [-1, 1].map(e => at(fr, e * (cw / 2 - 0.4), D - 0.35)) : [];
          if (cols && !cp.every(([x, z]) => free(x, z, 6, 0.4))) cols = false;
          if (!cols) D = Mmin(1.8, F - 1);
          if (D >= 1) {
            box(fr, 0, D / 2, g0 + cb + 0.175, [cw, 0.35, D], CANOPY);
            if (cols) for (const [e, [x, z]] of [-1, 1].map((e, i) => [e, cp[i]])) { const y0 = gy(x, z, D - 0.35); box(fr, e * (cw / 2 - 0.4), D - 0.35, (y0 + g0 + cb) / 2, [0.4, g0 + cb - y0, 0.4], CANOPY); }
            const dw = Mmin(4.8, cw - 2);
            // 틀(벽에 붙임) 위에 유리 판, 가운데 문살,가로 살(2.2 m)
            box(fr, 0, 0.05, g0 + 1.4, [dw + 0.24, 2.8, 0.1], FRAME);
            box(fr, 0, 0.08, g0 + 1.3, [dw, 2.5, 0.1], GLASS);
            box(fr, 0, 0.1, g0 + 1.3, [0.08, 2.5, 0.1], FRAME);
            box(fr, 0, 0.1, g0 + 2.2, [dw, 0.07, 0.1], FRAME);
            site.canopy = { cw, D, cols, cb }; site.parts.push('canopy');
          }
        }
      }
      // 게양대
      // 게양대 3(gap 간격), 깃발 fw × (2/3)fw(1.55 ~ 1.85 m 폭, 진한 무늬 없는 색: 흰, 파랑, 초록), 기둥 끝 아래
      const ph = k.office ? 10 : 8;
      for (let i = 0; i < 3; i++) {
        const a = sa - 2 - gap * i, [x, z] = at(fr, a, pd);
        if (!free(x, z, 9, 0.5)) continue;
        const y = gy(x, z, pd);
        box(fr, a, pd, y + 0.15, [0.5, 0.3, 0.5], CONC);
        box(fr, a, pd, y + 0.3 + ph / 2, [0.1, ph, 0.1], POLE);
        box(fr, a + 0.05 + fw / 2, pd, y + 0.3 + ph - 0.15 - fw / 3, [fw, fw * 2 / 3, 0.03], FLAGS[i]);
        site.parts.push('pole'); (site.poles ||= []).push([a, pd]);
      }
      // 표지판
      {
        // 짧은 정면(캐노피 없음)에서 게양대 받침과 겹치면 바깥(−a)으로 밀어 받침 0.3 m 밖에 둠(건물,길이면 생략)
        const pmin = Mmin(Infinity, ...(site.poles || []).map(p => p[0])), a = Mmin(-sa + 3, pmin - 0.25 - 0.3 - 1.8), d = sd, [x, z] = at(fr, a, d);
        if (free(x, z, 9, 0.5) && free(...at(fr, a - 1.8, d), 9, 0.3) && free(...at(fr, a + 1.8, d), 9, 0.3)) {
          const y = gy(x, z, d);
          box(fr, a, d, y + 0.2, [3.6, 0.4, 0.7], STONE);
          box(fr, a, d, y + 0.4 + 0.55, [3.4, 1.1, 0.25], k.office ? DARK : WHITE);
          const [tx, tz] = at(fr, a, d + 0.13);
          out.push({ t: 1, x: tx, y: y + 0.95, z: tz, yaw: yawOf(fr), s: [3.1, 0.8, 1], col: k.office ? WHITE : GREEN, g: k.w });
          site.parts.push('sign'); site.sign = [a, d];
        }
      }
    }
    placeSites.sites = sites;
    return out;
  }
  const unit = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]);
  // 글자 판 NW장(아틀라스 4 × 4 칸, 칸 256 × 64), 크기 1 × 1, 원점에 접고 morph k가 k번 판만 펼침(town-fronts.js와 같은 방법)
  const AW = 1024, AH = 256, CW = 256, CH = 64;
  function buildTextGeometry() {
    const m = mergeParts(WORDS.map(() => [new THREE.PlaneGeometry(1, 1), [1, 1, 1]]));
    const U = new Float32Array(m.attributes.position.count * 2);
    for (let k = 0; k < NW; k++) for (let i = 0; i < 4; i++) {
      const x = i & 1, y = i < 2 ? 1 : 0, u0 = (k % 4) * CW / AW, v0 = 1 - (Mfloor(k / 4) + 1) * CH / AH;
      U[(k * 4 + i) * 2] = u0 + x * CW / AW; U[(k * 4 + i) * 2 + 1] = v0 + y * CH / AH;
    }
    m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const p = m.attributes.position;
    m.morphAttributes.position = WORDS.map((_, k) => { const a = p.clone(); for (let i = 0; i < a.count; i++) if ((i >> 2) !== k) a.setXYZ(i, 0, 0, 0); return a; });
    p.array.fill(0); m.morphTargetsRelative = true;
    return m;
  }
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = AW; cv.height = AH;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 44px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    WORDS.forEach((wd, k) => c.fillText(wd, (k % 4) * CW + CW / 2, Mfloor(k / 4) * CH + CH / 2 + 2, CW - 24));
    return restCanvas(new THREE.CanvasTexture(cv));
  }
  const MAX = [3000, 200];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mo = { morphTargetInfluences: Array(NW).fill(0) };
    const txt = new THREE.InstancedMesh(buildTextGeometry(), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5 }), MAX[1]);
    txt.setColorAt(0, C.set(1, 1, 1)); txt.setMorphAt(0, mo); txt.morphTexture.needsUpdate = true; txt.count = 0;
    txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    const ctxs = new Map(), poi = new Map(); // 'tx,tz' → 청크 계산 입력(길 색인 rd), { ctx, items | null(받는 중) }
    let all, last = [], shown = [], lx = 0, lz = 0, lr = 0, gone = false;
    const draw = (placed, rebuilding = false) => {
      last = placed;
      const n = [0, 0], items = shown = [];
      for (const [k, e] of poi) if (e.items) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) < lr + 360) items.push(...e.items); }
      for (const it of items) {
        if (n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
        if (it.t) { mo.morphTargetInfluences.fill(0)[it.g] = 1; m.setMorphAt(i, mo); }
      }
      all.forEach((m, t) => {
        m.count = n[t];
        if (t) m.visible = m.count > 0 || !m.frustumCulled;
        if (!m.count) return;
        // createStreetProps sends the first mesh after a rebuild. Late
        // POI results must replace any pending range on both meshes.
        if (t || !rebuilding) uploadTransforms(m, m.count);
        if (m.morphTexture) m.morphTexture.needsUpdate = true;
        m.computeBoundingSphere();
      });
    };
    // 반경 안 지방 청크(계산 입력이 있는 것)의 이름 표지를 한 번씩 읽음(입력이 바뀌면 다시), 먼 청크 기록은 버림
    const fetchPoi = () => {
      const kr = o.streamer.korea;
      for (const M of [poi, ctxs]) for (const k of M.keys()) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) > lr + 1500) M.delete(k); }
      if (!kr?.buildChunk) return;
      for (const [k, ctx] of ctxs) {
        if (poi.get(k)?.ctx === ctx) continue;
        const e = { ctx, items: null };
        poi.set(k, e);
        Promise.all([kr.buildChunk(ctx.tx, ctx.tz), civicOf(ctx.tx, ctx.tz)]).then(([r, est]) => {
          if (gone || poi.get(k) !== e) return;
          e.items = placeSites({ coll: ctx.coll, signs: r?.signs, osm: osmOf(ctx.tx, ctx.tz), est, rd: ctx.rd, H: ctx.H });
          if (e.items.length) draw(last);
        }, () => { e.items = []; });
      }
    };
    const api = createStreetProps({
      ...o, geometry: unit(), maxCount: MAX[0], radius: [700, 420], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { if (isKr(o, ctx.tx, ctx.tz)) ctxs.set(ctx.tx + ',' + ctx.tz, ctx); return []; }, write: () => {},
      onRebuild: (placed, x, z, r) => { lx = x; lz = z; lr = r; fetchPoi(); draw(placed, true); },
      onDispose: () => { gone = true; o.scene.remove(txt); txt.dispose(); txt.geometry.dispose(); txt.material.map.dispose(); txt.material.dispose(); },
    });
    api.meshes = all = [api.mesh, txt];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): civic-sites = 게양대,표지판,주차장 상자, civic-sites-text = 표지판 글자
    api.mesh.name = 'civic-sites'; txt.name = 'civic-sites-text';
    api.poi = poi;
    Object.defineProperty(api, 'items', { get: () => shown }); // 프레임워크 배치는 늘 비어 있음(자리는 비동기 이름 표지에서): 그린 항목을 items로(번들 ext,촬영 대기)
    return api;
  };
  return { kindOf, placeSites, osmOf, buildTextGeometry, create, WORDS };
}
