// 지방 간선 가로수: 실측이 있는 길(public/props/regional-trees/, 산림청과 대구시의 그루별 자료)은 그 수종과 빈 곳을 따르고, 없는 길은 수종을 지역마다 다르게(추정, estimated). 기존 가로수 체계(streamer 가로수 풀 gink/zelk/pine, 같은 재질,DC +0) 그대로
// 지금: 서울 청크는 서울시 가로수 격자(은행 0, 활엽 1, 침엽 2), 지방 시가지 청크(건물 25동 넘음)는 추정(-1) → 길 첫 점 해시로 은행 42% / 느티 58%, 전국 같음, 바닷가 소나무 없음
// 바꿈: streamer 가로수 배치 함수(sidewalk-props-placement placeBoulevardTrees, bus-stops가 setTreePlacer로 넣음)를 감싸 결과 중 지방 청크(manifest에 없는 청크) 나무의
//   수종(k: 0 은행, 1 활엽(느티,벚,이팝,양버즘 자리), 2 침엽(해송,메타세쿼이아 자리))과 높이만 바꿈. 자리,수,간격,피하기 규칙은 그대로
// 수종: 길(가장 가까운 간선 c ≤ 3 길, 첫 점) 하나는 한 수종(가로수 줄은 길마다 같음), 길 가운데 점의 시도(가장 가까운 시군구 중심 korea.regions) 비율 표 + 시군구 덮어쓰기
//   바닷가: 길 가운데 점에서 개관 바다 칸(korea.macroCoverAt 3, 2 km 칸, 0 / 1.25 / 2.5 km 8방향)이 있고 지형 타일 물 칸(배치 인자 coverAt 3, 0.3 / 0.6 km 8방향)도 있으면
//     침엽 비율을 0.55 이상으로(해송 줄), 나머지는 비율대로 줄임(개관만으론 해변 띠가 육지 칸, 지형 물만으론 강변도 들어감)
//   높이: 침엽 7.5 + r × 2.2, 그 밖 8.8 + r × 2.2(r = 원래 높이에서 되찾은 같은 해시, 서울 격자 침엽 높이와 같은 식)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 메시 없음(항목 = 바꾼 나무 수 기록용 빈 목록)
// 지방 국립대 캠퍼스 길 가로수 줄(public/props/campus-data.js 윤곽, scripts/bake-regional-campuses.mjs): 같은 가로수 풀,재질에 나무를 더함(아래 campusTrees)
import { CAMPUSES } from './campus-data.js';
import { createSurvey } from './regional-trees/around.js';
import { mixOf } from './regional-trees/mix.js';
import { palmy } from '../nature/jeju-places.js'; // 제주 중문, 공항 앞 야자수 길에는 다른 가로수를 세우지 않음
export function make(L) {
  const { hash } = L;
  const { hypot: Mhypot, floor: Mfloor, max: Mmax } = Math;
  // 시도 비율 [은행, 활엽, 침엽]: 실측 자료가 있는 시도는 센 값, 나머지는 추정 (regional-trees/mix.js)
  const COAST_P = 0.55;
  const ring8 = (R, out = []) => { for (const r of R) for (let i = 0; i < 8; i++) out.push([Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]); return out; };
  const MAC = ring8([1250, 2500], [[0, 0]]), FINE = ring8([300, 600], [[0, 0]]);
  const isKr = (manifest, x, z) => !!manifest?.chunks && !manifest.chunks[Mfloor(x / 500) + ',' + Mfloor(z / 500)];
  const regionOf = (regions, x, z) => { let best = null, bd = Infinity; for (const r of regions || []) { const d = Mhypot(x - r.x, z - r.z); if (d < bd) { bd = d; best = r; } } return best; };
  const coastal = (macroCoverAt, coverAt, x, z) => !!macroCoverAt && !!coverAt && MAC.some(([a, b]) => macroCoverAt(x + a, z + b) === 3) && FINE.some(([a, b]) => coverAt(x + a, z + b) === 3);
  // 비율 [g, b, p] → 바닷가 덮어쓰기
  const ratios = (reg, coast) => {
    let r = mixOf(reg);
    if (coast && r[2] < COAST_P) { const k = (1 - COAST_P) / Mmax(1e-9, r[0] + r[1]); r = [r[0] * k, r[1] * k, COAST_P]; }
    return r;
  };
  const pick = (r, u) => (u < r[0] ? 0 : u < r[0] + r[1] ? 1 : 2);
  // 길 하나의 수종: 가운데 점의 지역,바닷가, 첫 점 해시(같은 길 = 같은 수종)
  const speciesOf = (road, ctx) => {
    const P = road.pts, m = P[P.length >> 1], reg = regionOf(ctx.regions, m[0], m[1]), coast = coastal(ctx.macroCoverAt, ctx.coverAt, m[0], m[1]);
    return { k: pick(ratios(reg, coast), hash(P[0][0] * 1.37 + 11, P[0][1] * 0.73 - 5)), reg, coast };
  };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; return Mhypot(x - ax - dx * t, z - az - dz * t); };
  // list: 가로수 배치 결과 [{ x, y, z, c, k, h, rot }], args.roads: 배치에 쓴 길. 반환: 새 목록(지방 나무만 새 항목, 끝에 캠퍼스 길 나무), remap.last = { kr, changed, roads, coast, campus }
  // 생성기 판(remapSteps: 캠퍼스 길 선분마다 yield, 스트리머가 프레임 3 ms 예산으로 나눠 돌림), remap = 끝까지 돌린 값
  const drain = g => { let r; while (!(r = g.next()).done); return r.value; };
  function remap(list, args, ctx) { return drain(remapSteps(list, args, ctx)); }
  function* remapSteps(list, args, ctx) {
    const st = { kr: 0, changed: 0, roads: 0, coast: 0 }, art = (args.roads || []).filter(r => !r.bridge && r.c >= 1 && r.c <= 3 && r.pts?.length > 1), memo = new Map();
    remap.last = st;
    if (args.cz > 43e4) list = list.filter(t => t.c > 3 || !palmy(t.x, t.z));
    const out = list.map(t => {
      if (!isKr(ctx.manifest, t.x, t.z)) return t;
      st.kr++;
      if (!t.e) return args.realTrees?.open?.(t.x, t.z) ? { ...t, soil: 1 } : t; // 실측 수종. soil: 시가지 밖 흙에 선 나무라 보호판이 없음
      let best = null, bd = Infinity;
      for (const r of art) {
        if (r.c !== t.c) continue;
        for (let i = 1; i < r.pts.length; i++) { const d = segD(t.x, t.z, r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]) - r.w / 2; if (d < bd) { bd = d; best = r; } }
      }
      if (!best || bd > 8) return t;
      let sp = memo.get(best);
      if (!sp) { memo.set(best, sp = speciesOf(best, { ...ctx, coverAt: args.coverAt })); st.roads++; if (sp.coast) st.coast++; }
      const r0 = t.h - (t.k === 2 ? 7.5 : 8.8), h = (sp.k === 2 ? 7.5 : 8.8) + r0;
      if (sp.k === t.k && h === t.h) return t;
      st.changed++;
      return { ...t, k: sp.k, h };
    });
    const add = yield* campusSteps(out, args, ctx);
    st.campus = add.length;
    return add.length ? out.concat(add) : out;
  }
  // 캠퍼스 길 가로수 줄(추정): 배치 반경(args.cx, cz, R) 안 캠퍼스 안길(campus-data roads, OSM; 전국 도로 타일엔 캠퍼스 안길이 거의 없음) 양쪽, 길 가장자리 + 1.8m, 약 12m 간격(6m+ 선분, 끝 2m 안쪽), 한 번에 600그루까지(가까운 것부터)
  //   빼는 곳: 윤곽 밖, 건물(args.blds) 안, 어느 길(배치 길 등급 ≤ 7, 캠퍼스 안길) 가장자리 1m 안, 운동장 사각형 + 2m 안, 정문 10m 안, 나무(이미 있는 가로수,더한 나무) 4m 안
  //   수종: 길마다 하나(길 첫 점 해시: 은행 0 45 % / 느티 1 55 %), 높이 8.5 + 해시 × 2.5m, 지반 = args.heightAt
  const CAMPUS_MAX = 600;
  const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  function campusTrees(list, args, ctx) { return drain(campusSteps(list, args, ctx)); }
  function* campusSteps(list, args, ctx) {
    const out = [], R = args.R ?? 360, cx = args.cx ?? 0, cz = args.cz ?? 0, roads = args.roads || [];
    for (const c of CAMPUSES) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < c.poly.length; i += 2) { x0 = Math.min(x0, c.poly[i]); x1 = Math.max(x1, c.poly[i]); z0 = Math.min(z0, c.poly[i + 1]); z1 = Math.max(z1, c.poly[i + 1]); }
      if (x1 < cx - R || x0 > cx + R || z1 < cz - R || z0 > cz + R || !isKr(ctx.manifest, (x0 + x1) / 2, (z0 + z1) / 2)) continue;
      // 배치 반경 안의 후보에 필요한 32 m 칸만 색인한다.
      x0 = Math.max(x0, cx - R); x1 = Math.min(x1, cx + R);
      z0 = Math.max(z0, cz - R); z1 = Math.min(z1, cz + R);
      const col = x => Mfloor((x - x0) / 32), row = z => Mfloor((z - z0) / 32);
      const width = col(x1) + 1, last = row(z1), lanes = [], buildings = [];
      const index = (grid, item, left, top, right, bottom) => {
        const endX = Math.min(width - 1, col(right)), endZ = Math.min(last, row(bottom));
        for (let j = Math.max(0, row(top)); j <= endZ; j++)
          for (let i = Math.max(0, col(left)); i <= endX; i++) (grid[j * width + i] ||= []).push(item);
      };
      let work = 0;
      for (const b of args.blds || []) {
        if (++work % 128 === 0) yield;
        if (b.pts && b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1)
          index(buildings, b, b.x0, b.z0, b.x1, b.z1);
      }
      // 4 m 칸 양쪽에 8 m 여유를 두고 이미 있는 나무를 그대로 참조한다.
      const G = new Map(), stride = Math.ceil((x1 - x0) / 4) + 6;
      const cell4 = (x, z) => Mfloor((z - z0) / 4) * stride + Mfloor((x - x0) / 4);
      const taken = (x, z) => {
        const k = cell4(x, z);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const trees = G.get(k + a + b * stride);
          if (trees) for (const t of trees) if (Mhypot(t.x - x, t.z - z) < 4) return true;
        }
        return false;
      };
      const mark = t => {
        const k = cell4(t.x, t.z), trees = G.get(k);
        if (trees) trees.push(t); else G.set(k, [t]);
      };
      for (const t of list) {
        if (++work % 128 === 0) yield;
        if (t.x > x0 - 8 && t.x < x1 + 8 && t.z > z0 - 8 && t.z < z1 + 8) mark(t);
      }
      const inField = (x, z) => {
        for (const f of c.fields) {
          const dx = x - f[0], dz = z - f[1];
          if (Math.abs(dx * f[2] + dz * f[3]) < f[4] + 2 && Math.abs(-dx * f[3] + dz * f[2]) < f[5] + 2) return true;
        }
        return false;
      };
      const addLane = (ax, az, bx, bz, pad) => {
        const left = Math.min(ax, bx) - pad, right = Math.max(ax, bx) + pad;
        const top = Math.min(az, bz) - pad, bottom = Math.max(az, bz) + pad;
        if (right >= x0 && left <= x1 && bottom >= z0 && top <= z1)
          index(lanes, { ax, az, bx, bz, pad }, left, top, right, bottom);
      };
      for (const r of roads) if (r.c <= 7 && r.pts?.length > 1) {
        for (let i = 1; i < r.pts.length; i++) {
          if (++work % 128 === 0) yield;
          const a = r.pts[i - 1], b = r.pts[i];
          addLane(a[0], a[1], b[0], b[1], r.w / 2 + 1);
        }
      }
      // 캠퍼스 안길은 원래의 [폭, 종류, 추정, x, z, ...] 배열에서 직접 읽는다.
      for (const r of c.roads) for (let i = 5; i < r.length; i += 2) {
        if (++work % 128 === 0) yield;
        addLane(r[i - 2], r[i - 1], r[i], r[i + 1], r[0] / 2 + 1);
      }
      for (const r of c.roads) {
        const k = hash(r[3] * 0.91 + 17, r[4] * 1.13 - 9) < 0.45 ? 0 : 1, hw = r[0] / 2;
        for (let i = 5; i < r.length; i += 2) {
          const ax = r[i - 2], az = r[i - 1], bx = r[i], bz = r[i + 1], l = Mhypot(bx - ax, bz - az);
          if (l < 6) continue;
          const ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.max(1, Math.round((l - 4) / 12));
          for (let j = 0; j <= n; j++) {
            if (j % 4 === 0) yield;
            const t = 2 + (l - 4) * j / n;
            side: for (let e = 1; e >= -1; e -= 2) {
              const x = ax + ux * t - uz * e * (hw + 1.8), z = az + uz * t + ux * e * (hw + 1.8);
              if (Mhypot(x - cx, z - cz) > R || !pipF(x, z, c.poly) || taken(x, z) || inField(x, z)) continue;
              if (c.gate && Mhypot(x - c.gate[0], z - c.gate[1]) < 10) continue;
              const cell = row(z) * width + col(x);
              if (lanes[cell]) for (const q of lanes[cell]) if (segD(x, z, q.ax, q.az, q.bx, q.bz) < q.pad) continue side;
              if (buildings[cell]) for (const b of buildings[cell]) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pipF(x, z, b.pts)) continue side;
              const h1 = hash(x * 3.1 + 7, z * 2.3 - 1), y = args.heightAt ? args.heightAt(x, z) : 0;
              if (!Number.isFinite(y)) continue;
              out.push({ x, y, z, c: 5, k, h: 8.5 + h1 * 2.5, rot: h1 * 2 * Math.PI, campus: c.id });
              mark(out[out.length - 1]);
            }
          }
        }
      }
    }
    // 상한 CAMPUS_MAX(가로수 풀 8192/종을 청크 나무와 나눠 씀; 넘치면 그 종 가로수 전체가 빠지므로): 배치 가운데에 가까운 것부터
    if (out.length > CAMPUS_MAX) { const d = t => (t.x - (args.cx ?? 0)) ** 2 + (t.z - (args.cz ?? 0)) ** 2; out.sort((a, b) => d(a) - d(b) || a.x - b.x || a.z - b.z); out.length = CAMPUS_MAX; }
    return out;
  }
  // 실측이 있는 지방 자리는 그 값(수종 1 ~ 5, 빈 곳 0), 없으면 원래 규칙(시가지 추정 -1, 들판 0). 서울 청크는 서울시 격자 그대로
  const surveyed = (args, { manifest, survey }) => {
    if (!survey || !args.realTrees) return args;
    const base = args.realTrees;
    return { ...args, realTrees: { at(x, z) { const code = isKr(manifest, x, z) ? survey.at(x, z) : -1; return code < 0 ? base.at(x, z) : code; }, open: (x, z) => base.at(x, z) === 0 } };
  };
  // 배치 함수 감싸기(생성기 판 steps도). wrapped = 원래 함수
  const wrap = (orig, ctx) => {
    const w = args => { args = surveyed(args, ctx); return remap(orig(args), args, ctx); };
    w.steps = function* (args) { args = surveyed(args, ctx); const list = orig.steps ? yield* orig.steps(args) : orig(args); return yield* remapSteps(list, args, ctx); };
    w.wrapped = orig; w.survey = ctx.survey;
    return w;
  };
  const create = o => {
    const st = o.streamer;
    let w = null, dead = false;
    // 새 타일이 오면 배치 함수를 다시 넣어 둘레를 다시 심게 한다
    const survey = createSurvey({ changed: () => { if (!dead && w && st.treePlacer === w) st.setTreePlacer(w); } });
    const ctx = { manifest: o.manifest, survey, get regions() { return st?.korea?.regions || []; }, macroCoverAt: (x, z) => st?.korea?.macroCoverAt?.(x, z) };
    // bus-stops가 나중에 다시 넣어도 다음 update에서 다시 감쌈
    const install = () => {
      const cur = st?.treePlacer;
      if (dead || !cur || cur === w || !st.setTreePlacer) return;
      w = wrap(cur.wrapped || cur, ctx);
      st.setTreePlacer(w);
    };
    install();
    return {
      items: [], busy: false, get wrapper() { return w; },
      update(dt, p) { install(); if (p) survey.follow(p.x, p.z, dt, isKr(o.manifest, p.x, p.z)); },
      dispose() { dead = true; survey.dispose(); if (w && st?.treePlacer === w) st.setTreePlacer(w.wrapped); },
    };
  };
  return { ratios, regionOf, coastal, speciesOf, remap, remapSteps, campusTrees, CAMPUS_MAX, wrap, create };
}
