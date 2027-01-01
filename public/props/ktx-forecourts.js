// 지방 KTX역 앞마당(동대구, 부산, 광주송정, 대전) 빈 땅에 자전거 거치대 줄, 의자, 길 가장자리 볼라드. 절차적 추정(실측 아님: 거치대,의자,볼라드 자리 데이터 없음)
// 문(public/props-ext/ktx-stations.json, scripts/bake-ktx-stations.mjs, OSM ODbL; est 1 = 추정 문): [x, z, yaw(밖 = (−sin, −cos)), est]
//   같은 방향(10° 안), 서로 80 m 안 문끼리 한 무리. 무리 가운데, 벽 방향 u = (oz, −ox), 범위 = 문 u 최소 − 22 ~ 최대 + 22 m
// 깊이 R(u): 벽 선(문 선)에서 밖으로 0.5 m씩 40 m까지 가며 처음 길(등급 ≤ 6, 0.3 m 안) 또는 건물을 만난 거리(종류 함께), 없으면 40
//   깊이는 그 u의 선만 보므로 어느 청크가 계산해도 같음(소품마다 자기 선 둘레 40 m 안만 봄)
// 소품(빈 땅만: 건물 안,변 pad 안 아님, 길 등급 ≤ 6 pad + 0.2 m 안 아님, 이미 놓은 이 모듈 소품 1 m 안 아님):
//   볼라드: u를 1.6 m 간격, 그 선 깊이가 길(4 ~ 40 m)이면 깊이 − 0.8 m에 하나. 0.18 × 0.9 m 짙은 회색 + 흰 띠 둘(public/props/ped-streets.js 볼라드와 같은 모양,색)
//   자전거 거치대 한 줄: 무리 끝 문 바깥 6 m부터 0.9 m 간격 10개(바깥 쪽 먼저, 안 되면 다른 쪽, 깊이 2.5 / 4 m, 그 선 깊이 ≥ 6 m), 하나라도 안 되면 그 자리 안 씀
//     거치대 = ㄷ자 강관(기둥 둘 0.05 × 0.8 m, 벽 수직 0.7 m 간격 + 위 가로대), 은회색
//   의자: u = 무리 가운데에서 7 m 간격(±3.5, ±10.5, ...), 어느 문 축에서 5 m 안과 거치대 줄 범위는 비움, 깊이 = 선 깊이 / 2(3.5 ~ 12 m), 선 깊이 ≥ 7 m. 등받이가 벽 쪽, 무리마다 6개까지
//     모양,색 = ped-streets.js 의자(나무 판 1.6 × 0.45, 등받이, 쇠 다리 둘)
// 높이 = 놓는 점 heightAt. 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 ktx-forecourts. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 지방 역 앞 표지,택시 승차장,버스 정류장(구미,강릉, 추정): public/props/station-fronts.js, 아래 create가 같이 만듦
import { make as makeFronts } from './station-fronts.js';
export const SPAN = 22, DEPTH = 40, RACKS = 10, NEAR_ON = 2000, NEAR_OFF = 3000;
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { max: Mmax, min: Mmin, atan2: Matan2, hypot: Mhypot, floor: Mfloor, cos: Mcos, sin: Msin, abs: Mabs, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const WOOD = lin([0.55, 0.38, 0.22]), IRON = lin([0.18, 0.18, 0.2]), BOL = lin([0.2, 0.2, 0.22]), STRIPE = [1, 1, 1], RACK = lin([0.66, 0.67, 0.7]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 역 문 → 무리 [{ name, cx, cz, ox, oz, ux, uz, us: [문 u] }]
  const groupsOf = S => {
    const out = [];
    for (const [name, , , doors] of S || []) {
      const G = [];
      for (const [x, z, yd] of doors) {
        const y = yd * PI / 180;
        let g = G.find(g => Mabs(((yd - g.yd + 540) % 360) - 180) < 10 && Mhypot(x - g.x0, z - g.z0) < 80);
        if (!g) G.push(g = { name, yd, x0: x, z0: z, y, pts: [] });
        g.pts.push([x, z]);
      }
      for (const g of G) {
        const ox = -Msin(g.y), oz = -Mcos(g.y), ux = oz, uz = -ox;
        let cx = 0, cz = 0; for (const [x, z] of g.pts) { cx += x; cz += z; } cx /= g.pts.length; cz /= g.pts.length;
        out.push({ name, cx, cz, ox, oz, ux, uz, us: g.pts.map(([x, z]) => (x - cx) * ux + (z - cz) * uz).sort((a, b) => a - b) });
      }
    }
    return out;
  };
  // 반환 [{ x, y, z, yaw, s, col }], 기록 placeSteps.last = { groups, bollards, racks: [{ x, z }], benches: [{ x, z }] }
  function* placeSteps(ctx) {
    const { tx, tz, bAt, rd, H, ktx } = ctx, C0 = 500;
    const rec = { groups: 0, bollards: 0, racks: [], benches: [], depth: [] };
    placeSteps.last = rec;
    const groups = (ktx || []).filter(g => Mhypot(g.cx - (tx + 0.5) * C0, g.cz - (tz + 0.5) * C0) < 400);
    if (!groups.length) return [];
    const out = [], mine = [];
    const inChunk = (x, z) => Mfloor(x / C0) === tx && Mfloor(z / C0) === tz;
    const nearB = (x, z, pad) => { const seen = new Set(); for (const [dx, dz] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) for (const o of bAt(x + dx, z + dz)) { if (seen.has(o) || !isBldg(o)) continue; seen.add(o); if (pip(x, z, o.pts)) return true; const P = o.pts; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < pad) return true; } return false; };
    const free = (x, z, pad) => !nearB(x, z, pad) && !rd(x, z, pad + 0.2, 6) && !mine.some(([a, b]) => Mhypot(a - x, b - z) < 1);
    const push = (x, y, z, yaw, s, col) => { if (inChunk(x, z)) out.push({ x, y, z, yaw, s, col }); };
    for (const g of groups) {
      rec.groups++;
      yield;
      const { cx, cz, ox, oz, ux, uz, us } = g, yaw = Matan2(-uz, ux);
      const P = (u, d) => [cx + ux * u + ox * d, cz + uz * u + oz * d];
      // 선 깊이(그 u만 봄)
      const depthAt = u => { for (let d = 1; d <= DEPTH; d += 0.5) { const [x, z] = P(u, d); if (rd(x, z, 0.3, 6)) return [d, 'road']; if (nearB(x, z, 0)) return [d, 'bldg']; } return [DEPTH, 'open']; };
      const u0 = us[0] - SPAN, u1 = us[us.length - 1] + SPAN;
      // 볼라드
      for (let u = Math.ceil(u0 / 1.6) * 1.6; u <= u1; u += 1.6) {
        const [R, k] = depthAt(u);
        if (k !== 'road' || R < 4) continue;
        const [x, z] = P(u, R - 0.8);
        if (!free(x, z, 0.3)) continue;
        mine.push([x, z]);
        const y = H(x, z);
        push(x, y + 0.45 - 0.075, z, yaw, [0.18, 0.9 + 0.15, 0.18], BOL);
        for (const h of [0.62, 0.8]) push(x, y + h, z, yaw, [0.2, 0.07, 0.2], STRIPE);
        if (inChunk(x, z)) rec.bollards++;
      }
      yield;
      // 거치대 줄
      let rack = null;
      for (const side of [1, -1]) {
        const ue = side > 0 ? us[us.length - 1] + 6 : us[0] - 6;
        for (const d of [2.5, 4]) {
          const pos = [];
          for (let i = 0; i < RACKS; i++) {
            const u = ue + side * 0.9 * i, [R] = depthAt(u), [x, z] = P(u, d);
            if (R < 6 || !free(x, z, 0.5) || !free(...P(u, d - 0.4), 0.3) || !free(...P(u, d + 0.4), 0.3)) break;
            pos.push([u, x, z]);
          }
          if (pos.length === RACKS) { rack = { side, ue, d, pos }; break; }
        }
        if (rack) break;
      }
      if (rack) {
        for (const [u, x, z] of rack.pos) {
          mine.push([x, z]);
          const y = H(x, z);
          for (const dd of [-0.35, 0.35]) { const [px, pz] = P(u, rack.d + dd); push(px, y + 0.4, pz, yaw, [0.05, 0.8, 0.05], RACK); }
          push(x, y + 0.8, z, yaw, [0.05, 0.05, 0.75], RACK);
          if (inChunk(x, z)) rec.racks.push({ x, z });
        }
      }
      const ru = rack ? [Mmin(rack.ue, rack.ue + rack.side * 0.9 * (RACKS - 1)) - 2, Mmax(rack.ue, rack.ue + rack.side * 0.9 * (RACKS - 1)) + 2] : [1, -1];
      yield;
      // 의자(가운데에서 바깥으로 번갈아)
      let nb = 0;
      for (let k = 0; nb < 6 && k < 14; k++) {
        const u = (k % 2 ? -1 : 1) * (3.5 + 7 * (k >> 1));
        if (u < u0 || u > u1 || us.some(q => Mabs(u - q) < 5) || (u >= ru[0] && u <= ru[1])) continue;
        const [R] = depthAt(u);
        if (R < 7) continue;
        const d = Mmin(12, Mmax(3.5, R / 2)), [x, z] = P(u, d);
        if (!free(x, z, 1)) continue;
        mine.push([x, z]); nb++;
        const y = H(x, z);
        push(x, y + 0.45, z, yaw, [1.6, 0.06, 0.45], WOOD);
        // 등받이는 벽 쪽(−o)
        push(x - ox * 0.22, y + 0.75, z - oz * 0.22, yaw, [1.6, 0.4, 0.05], WOOD);
        for (const b of [-0.65, 0.65]) push(x + ux * b, y + 0.15, z + uz * b, yaw, [0.06, 0.54, 0.42], IRON);
        if (inChunk(x, z)) rec.benches.push({ x, z });
      }
    }
    return out;
  }
  const MAX = 2000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    let ktx = null;
    // 역 문 자료(번들 밖, 이 모듈 옆 ../props-ext): 받기 전에는 계산이 기다림(yield), 실패면 빈 목록
    (o.ktxStations ? Promise.resolve(o.ktxStations) : fetch(new URL('../props-ext/ktx-stations.json', import.meta.url)).then(r => (r.ok ? r.json() : null)).then(j => j?.s))
      .then(s => { ktx = groupsOf(s); }, () => { ktx = []; });
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [420, 260], move: 60, target: 'coll', col: true,
      compute: function* (ctx) {
        if (!isKr(o, ctx)) return [];
        while (!ktx) yield 'wait';
        return yield* placeSteps({ ...ctx, ktx });
      },
      write: (it, i, m) => {
        Q.setFromAxisAngle(UP, it.yaw);
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
      },
    });
    api.mesh.name = 'ktx-forecourts';
    // 역 앞 층은 기준점(STATIONS) 하나라도 NEAR_ON m 안에 들면 만들고 모두 NEAR_OFF m 밖이면 해제(다른 곳에선 메시,DC 없음)
    const FM = makeFronts(L), O = o.manifest?.origin, fst = O ? FM.stationsOf(O) : [], up = api.update, dp = api.dispose;
    let fr = null;
    api.update = (t, p) => {
      up(t, p);
      const d = p ? Mmin(Infinity, ...fst.map(s => Mhypot(p.x - s.x, p.z - s.z))) : Infinity;
      if (!fr && d < NEAR_ON) fr = FM.create(o); else if (fr && d > NEAR_OFF) { fr.dispose(); fr = null; }
      fr?.update(t, p);
    };
    Object.defineProperty(api, 'fronts', { get: () => fr });
    api.dispose = () => { dp(); fr?.dispose(); fr = null; };
    return api;
  };
  return { groupsOf, placeSteps, place: o => run(placeSteps(o)), create };
}
