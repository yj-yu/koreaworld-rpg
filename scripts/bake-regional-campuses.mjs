#!/usr/bin/env node
// 지방 국립대 캠퍼스 4곳(경북대, 부산대, 전남대, 충남대) 자료를 public/props/campus-data.js로 굽는다(추정 배치, estimated). 이름,글 없음(id만)
//   입력: raw/osm/campuses-korea.json (node scripts/fetch-osm-campuses.mjs, OSM via Overpass, ODbL). 없으면 건너뜀(--check도 0으로 끝남)
//   윤곽: 이름이 그 대학인 amenity=university 닫힌 길(세계 좌표 0.1 m, 1 m 허용으로 줄임)
//   캠퍼스 안길: OSM highway(service 주차 통로,진입로 뺌, residential, unclassified, tertiary, living_street, pedestrian) 선분 가운데가 윤곽 안, 전국 도로 타일 길 위 아닌 토막
//   운동장: 가운데가 윤곽 안인 leisure=pitch/track/stadium 닫힌 길 → 최소 넓이 사각형 [가운데 x, z, 긴 축 ux, uz, 반 길이, 반 폭, 종류]
//     종류 0 축구,풋살,다목적(sport 없음 포함, 넓이 ≥ 1500 ㎡), 1 육상 트랙(track running, stadium), 2 야구, 3 코트(테니스,농구,배구,배드민턴,족구,풋살 1500 ㎡ 미만 등)
//     겹침: 트랙 안 축구장은 둘 다 둠(축구장이 트랙 안쪽 위), 같은 종류 가운데 5 m 안 중복은 하나
//   정문: 이름이 정문인 OSM 문(barrier=gate, entrance=main은 대개 건물 현관이라 안 씀) 중 윤곽 변 40 m 안에서 윤곽 가운데에 가장 가까운 것,
//     없으면 캠퍼스 안길(등급 4~6)이 윤곽을 지나는 점 중 40 m 안 바깥 간선(등급 ≤ 3)이 가장 큰 길(작은 등급, 넓은 폭, 넓은 안길 순)인 점(추정)
//     → 가장 가까운 차도(등급 ≤ 6) 선분에 붙임: [x, z, 길 방향 ux, uz, 길 폭 w, 추정 1|0]
// 사용: node scripts/bake-regional-campuses.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { xz, inPoly, segD, cellOf } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/campuses-korea.json'), OUT = path.join(ROOT, 'public/props/campus-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[campuses] raw/osm/campuses-korea.json 없음, node scripts/fetch-osm-campuses.mjs 먼저 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), r1 = v => Math.round(v * 10) / 10;
const W = ([lo, la]) => xz(lo, la);
// Douglas-Peucker(열린 점 목록)
const dp = (P, eps) => { if (P.length < 3) return P; let k = 0, dm = 0; for (let i = 1; i < P.length - 1; i++) { const d = segD(P[i][0], P[i][1], P[0][0], P[0][1], P.at(-1)[0], P.at(-1)[1]); if (d > dm) { dm = d; k = i; } } return dm > eps ? [...dp(P.slice(0, k + 1), eps).slice(0, -1), ...dp(P.slice(k), eps)] : [P[0], P.at(-1)]; };
const area = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };
// 최소 넓이 사각형(볼록 껍질 변 방향마다 회전)
const hull = P => { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length > 1 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); } for (const q of p.reverse()) { while (up.length > 1 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
const mar = P => {
  const H = hull(P); let best = null;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of H) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) { const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; best = { A, cx: uc * ux - vc * uz, cz: uc * uz + vc * ux, ux, uz, hl: (u1 - u0) / 2, hw: (v1 - v0) / 2 }; }
  }
  // 긴 축 = u
  if (best.hw > best.hl) best = { ...best, ux: -best.uz, uz: best.ux, hl: best.hw, hw: best.hl };
  return best;
};
const roadsNear = (x, z) => { const out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) out.push(...cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r); return out; };
const st = {}, inc = (k, n = 1) => { st[k] = (st[k] || 0) + n; };
const out = [];
for (const [id] of J.campuses) {
  const cand = J.elements.filter(e => e.k === 'u' && e.ids.includes(id) && e.parts.length === 1);
  if (!cand.length) { inc('noOutline'); continue; }
  const big = cand.map(e => e.parts[0].map(W)).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  if (big.length > 3 && big[0][0] === big.at(-1)[0] && big[0][1] === big.at(-1)[1]) big.pop();
  const poly = dp([...big, big[0]], 1).slice(0, -1), flat = poly.flat();
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x; cz += z; } cx /= poly.length; cz /= poly.length;
  const edgeD = (x, z) => { let d = Infinity; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; d = Math.min(d, segD(x, z, a[0], a[1], b[0], b[1])); } return d; };
  // 운동장
  const fields = [];
  for (const e of J.elements) {
    if (!'pts'.includes(e.k) || !e.closed) continue;
    const P = e.g.map(W); P.pop();
    let fx = 0, fz = 0; for (const [x, z] of P) { fx += x; fz += z; } fx /= P.length; fz /= P.length;
    if (!inPoly(fx, fz, flat)) continue;
    const A = Math.abs(area(P)), sp = e.sport, R = mar(P);
    const kind = e.k === 't' || e.k === 's' || sp === 'running' || sp === 'athletics' ? 1 : sp === 'baseball' ? 2 : ['soccer', 'multi', ''].includes(sp) || (sp === 'futsal' && A >= 1500) ? (A >= 1500 ? 0 : 3) : 3;
    if (kind === 1 && (R.hw < 25 || R.hl < 50)) { inc('trackSmall'); continue; }
    if (fields.some(f => f[6] === kind && Math.hypot(f[0] - R.cx, f[1] - R.cz) < 5)) { inc('dupField'); continue; }
    if (R.hl < 5 || R.hw < 4 || R.hl > 140) { inc('oddField'); continue; }
    fields.push([r1(R.cx), r1(R.cz), +R.ux.toFixed(4), +R.uz.toFixed(4), r1(R.hl), r1(R.hw), kind]); inc('field' + kind);
  }
  // 캠퍼스 안길: 선분 가운데가 윤곽 안이고 전국 도로 타일 길(등급 ≤ 6, 반폭 + 1 m) 위가 아닌 선분의 이어진 토막, 0.5 m 허용으로 줄임, 6 m 미만 토막 뺌
  //   [폭, 종류 0 일반 1 service 2 보행, 폭 추정 1|0, x, z, ...]. 폭 = OSM width 태그, 없으면 종류 기본 6 / 4.5 / 4 m(추정)
  const roads = [], tileRoad = (x, z) => roadsNear(x, z).some(([hw, L, c]) => { if (c > 6) return false; for (let k = 0; k + 3 < L.length; k += 2) if (segD(x, z, L[k], L[k + 1], L[k + 2], L[k + 3]) < hw + 1) return true; return false; });
  for (const e of J.elements) {
    if (e.k !== 'r') continue;
    const P = e.g.map(W), w = e.w || [6, 4.5, 4][e.kind], est = e.w ? 0 : 1;
    let run = [];
    const flush = () => { if (run.length > 1) { const S = dp(run, 0.5); let L = 0; for (let i = 1; i < S.length; i++) L += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); if (L >= 6) { roads.push([r1(w), e.kind, est, ...S.flatMap(([x, z]) => [r1(x), r1(z)])]); inc('road' + e.kind); inc('roadM', Math.round(L)); } } run = []; };
    for (let i = 1; i < P.length; i++) {
      const mx = (P[i - 1][0] + P[i][0]) / 2, mz = (P[i - 1][1] + P[i][1]) / 2;
      if (inPoly(mx, mz, flat) && !tileRoad(mx, mz)) { if (!run.length) run.push(P[i - 1]); run.push(P[i]); } else flush();
    }
    flush();
  }
  // 정문
  const mains = J.elements.filter(e => e.k === 'g' && e.main === 1).map(e => ({ p: xz(e.lo, e.la) })).filter(g => edgeD(...g.p) < 40).sort((a, b) => Math.hypot(a.p[0] - cx, a.p[1] - cz) - Math.hypot(b.p[0] - cx, b.p[1] - cz));
  let gp = mains[0]?.p, est = 0;
  // 추정: 캠퍼스 안길(등급 4~6, 다리 아님)이 윤곽 변을 지나는 점 중, 40 m 안 바깥 간선(등급 ≤ 3)이 가장 높은 등급(작은 c), 그다음 넓은 간선, 그다음 넓은 안길
  if (!gp) {
    est = 1; let bs = null;
    const seen = new Set();
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      // 캠퍼스 안길(굽기 전 OSM 길, 윤곽을 지나는 선분) + 전국 타일 등급 4~6 길
      const cand = [...J.elements.filter(e => e.k === 'r' && e.kind !== 2).map(e => [(e.w || [6, 4.5, 4][e.kind]) / 2, e.g.map(W).flat(), 5, 0]), ...roadsNear((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)];
      for (const [hw, L, c, br] of cand) {
        if (c < 4 || c > 6 || br) continue;
        if (Math.min(...L.filter((_, m) => m % 2 === 0)) > Math.max(a[0], b[0]) + 1 || Math.max(...L.filter((_, m) => m % 2 === 0)) < Math.min(a[0], b[0]) - 1) continue;
        for (let k = 0; k + 3 < L.length; k += 2) {
          const [p, q, r, s] = [L[k], L[k + 1], L[k + 2], L[k + 3]], d = (r - p) * (b[1] - a[1]) - (s - q) * (b[0] - a[0]); if (Math.abs(d) < 1e-9) continue;
          const t = ((a[0] - p) * (b[1] - a[1]) - (a[1] - q) * (b[0] - a[0])) / d, u = ((a[0] - p) * (s - q) - (a[1] - q) * (r - p)) / d;
          if (!(t >= 0 && t <= 1 && u >= 0 && u <= 1)) continue;
          const x = p + (r - p) * t, z = q + (s - q) * t, key = Math.round(x) + ',' + Math.round(z); if (seen.has(key)) continue; seen.add(key);
          let ac = 9, aw = 0;
          for (const [h2, L2, c2, b2] of roadsNear(x, z)) { if (c2 > 3 || b2) continue; for (let m = 0; m + 3 < L2.length; m += 2) if (segD(x, z, L2[m], L2[m + 1], L2[m + 2], L2[m + 3]) - h2 < 40 && (c2 < ac || (c2 === ac && h2 * 2 > aw))) { ac = c2; aw = h2 * 2; } }
          const sc = [ac, -aw, -hw * 2];
          if (ac <= 3 && (!bs || sc[0] < bs.sc[0] || (sc[0] === bs.sc[0] && (sc[1] < bs.sc[1] || (sc[1] === bs.sc[1] && sc[2] < bs.sc[2]))))) bs = { sc, p: [x, z] };
        }
      }
    }
    gp = bs?.p;
  }
  let gate = null;
  if (gp) {
    let best = null;
    // 붙일 길: 전국 타일 차도(등급 ≤ 6) + 캠퍼스 안길(보행 뺌)
    for (const [hw, L, c, br] of [...roadsNear(...gp), ...roads.filter(r => r[1] !== 2).map(r => [r[0] / 2, r.slice(3), 5, 0])]) { if (c > 6 || br) continue; for (let k = 0; k + 3 < L.length; k += 2) { const d = segD(gp[0], gp[1], L[k], L[k + 1], L[k + 2], L[k + 3]); if (!best || d < best.d) best = { d, hw, a: [L[k], L[k + 1]], b: [L[k + 2], L[k + 3]] }; } }
    if (best && best.d < 25) {
      const dx = best.b[0] - best.a[0], dz = best.b[1] - best.a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((gp[0] - best.a[0]) * dx + (gp[1] - best.a[1]) * dz) / (l * l)));
      gate = [r1(best.a[0] + dx * t), r1(best.a[1] + dz * t), +(dx / l).toFixed(4), +(dz / l).toFixed(4), r1(best.hw * 2), est]; inc(est ? 'gateEst' : 'gateOsm');
    } else inc('gateNoRoad');
  } else inc('noGate');
  out.push({ id, poly: poly.map(([x, z]) => [r1(x), r1(z)]).flat(), gate, fields, roads });
}
const text = `// 생성 파일: node scripts/bake-regional-campuses.mjs (OSM via Overpass, ODbL; ${J.timestamp || ''}). 손으로 고치지 말 것
// 지방 국립대 캠퍼스 4곳 추정 자료(이름,글 없음): poly 윤곽 [x, z, ...] 0.1 m, gate [x, z, 길 방향 ux, uz, 길 폭, 추정 1|0], fields [[x, z, 긴 축 ux, uz, 반 길이, 반 폭, 종류 0 축구 1 트랙 2 야구 3 코트]],
//   roads [[폭, 종류 0 일반 1 service 2 보행, 폭 추정 1|0, x, z, ...]]
export const CAMPUSES = ${JSON.stringify(out)};
`;
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; console.log(`[campuses] --check: ${out.length} campuses, ${same ? 'same' : 'MISMATCH'}`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, text);
console.log(`[campuses] ${out.length} campuses, ${text.length} B`, JSON.stringify(st), out.map(c => `${c.id}: ${c.poly.length / 2} pts, ${c.fields.length} fields, ${c.roads.length} roads, gate ${c.gate ? (c.gate[5] ? 'est' : 'osm') : 'none'}`).join(' | '));
