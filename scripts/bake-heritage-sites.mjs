#!/usr/bin/env node
// 지방 유적,한옥 상가,바다 누각 자료(public/props/heritage-sites.js, public/props/hanok-lanes.js 자료 public/props/heritage-data.js)
// 입력: raw/osm/heritage-korea.json(scripts/fetch-osm-heritage.mjs, OSM ODbL). 자리,모양만(이름 글 없음)
// 고분 TUMULI [x, z, a, b, yaw(도), h]: 고리 넓이 중심 + 2차 모멘트 타원(같은 넓이), 반경 a ≥ b(m, 0.1 단위), 높이 h = 0.27 × 지름(√(a b) × 2), 1.2 ~ 23 m (추정:
//   천마총 지름 47 m 높이 12.7 m, 황남대총 높이 23 m 비율). 반경 3 m 미만은 뺌
// 한옥 상가 SHOPS 평평 [x, z, 종류(0 가게, 1 카페, 2 식당)] (0.1 m 단위)
// 바다 누각 PAVILIONS [id, 바닥 고리 평평 [x, z, ...], 다리 선 평평 [x, z, ...] (0.1 m 단위)]
// 사용: node scripts/bake-heritage-sites.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import path from 'node:path';
import { xz } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/heritage-korea.json'), OUT = path.join(ROOT, 'public/props/heritage-data.js'), CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log('[heritage] raw/osm/heritage-korea.json 없음 (건너뜀)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const tum = [];
for (const { g } of J.tumuli) {
  const P = g.slice(0, -1).map(([lo, la]) => xz(lo, la));
  // 넓이 중심, 2차 모멘트(꼭짓점 삼각형 합)
  let A = 0, cx = 0, cz = 0;
  for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], c = x0 * z1 - x1 * z0; A += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c; }
  A /= 2; cx /= 6 * A; cz /= 6 * A;
  let xx = 0, zz = 0, xzm = 0;
  for (let i = 0; i < P.length; i++) {
    const x0 = P[i][0] - cx, z0 = P[i][1] - cz, x1 = P[(i + 1) % P.length][0] - cx, z1 = P[(i + 1) % P.length][1] - cz, c = x0 * z1 - x1 * z0;
    xx += (x0 * x0 + x0 * x1 + x1 * x1) * c; zz += (z0 * z0 + z0 * z1 + z1 * z1) * c; xzm += (x0 * z1 + 2 * x0 * z0 + 2 * x1 * z1 + x1 * z0) * c;
  }
  xx /= 12 * A; zz /= 12 * A; xzm /= 24 * A;
  const tr = (xx + zz) / 2, df = Math.sqrt(((xx - zz) / 2) ** 2 + xzm ** 2), l1 = tr + df, l2 = Math.max(1e-6, tr - df);
  // 타원 반경: 모멘트 = a² / 4 → a = 2 √l, 같은 넓이로 맞춤
  let a = 2 * Math.sqrt(l1), b = 2 * Math.sqrt(l2);
  const k = Math.sqrt(Math.abs(A) / (Math.PI * a * b)); a *= k; b *= k;
  if (b < 3) continue;
  const yaw = Math.atan2(-xzm, l1 - zz), h = Math.min(23, Math.max(1.2, 0.27 * 2 * Math.sqrt(a * b)));
  // 황남대총은 남분과 북분이 붙은 쌍무덤(높이 23, 22 m): 고리 하나를 남북 두 봉분으로 나눈다. 갈라진 자리와 반경은 추정
  if (Math.hypot(cx - 197116.3, cz - 191671.9) < 2) { for (const [d, t] of [[-16, 22], [16, 23]]) tum.push([r1(cx), r1(cz + d), r1(a * .736), r1(b * .736), Math.round(yaw * 180 / Math.PI), t]); continue; }
  tum.push([r1(cx), r1(cz), r1(a), r1(b), Math.round(yaw * 180 / Math.PI), r1(h)]);
}
const shops = J.shops.flatMap(({ p: [lo, la], k }) => { const [x, z] = xz(lo, la); return [r1(x), r1(z), { s: 0, c: 1, r: 2 }[k]]; });
const pav = J.pavilions.filter(p => p.ring && p.bridge).map(({ id, ring, bridge }) => [id, ring.slice(0, -1).flatMap(([lo, la]) => xz(lo, la).map(r1)), bridge.flatMap(([lo, la]) => xz(lo, la).map(r1))]);
const body = `// scripts/bake-heritage-sites.mjs 출력(손으로 고치지 않음). OSM(ODbL) tomb=tumulus 면, shop,cafe,restaurant 점, 누각 건물 면,다리 선. 자리,모양만(이름 글 없음)\n`
  + `// TUMULI [x, z, 반경 a, b, yaw 도, 높이(추정)], SHOPS 평평 [x, z, 종류 0 가게 1 카페 2 식당], PAVILIONS [id, 바닥 고리 평평, 다리 선 평평]\n`
  + `export const TUMULI = ${JSON.stringify(tum)};\nexport const SHOPS = ${JSON.stringify(shops)};\nexport const PAVILIONS = ${JSON.stringify(pav)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[heritage] --check: public/props/heritage-data.js differs from the bake'); process.exit(1); } console.log('[heritage] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[heritage] ${tum.length} tumuli (of ${J.tumuli.length}), ${shops.length / 3} shops, ${pav.length} pavilions -> ${(body.length / 1024).toFixed(1)} KB`);
