#!/usr/bin/env node
// 7개 광역시,특별자치시 OSM 관공서(시청,구청,군청,도청),큰 병원(raw/osm/civic-fronts-korea.json, scripts/fetch-osm-civic-fronts.mjs, ODbL)을
//   지방 청크 건물(scripts/lib/korea-cells.mjs cellOf)에 붙여 public/props/civic-osm-data.js(CIVIC_OSM)로 굽는다. 이름 글 없음.
//   건물 고르기: 윤곽(way)이면 중심이 윤곽 안인 건물 중 넓이가 가장 큰 것(관공서 bbox ≥ 150㎡,높이 ≥ 4m, 병원 ≥ 400㎡,≥ 7m; public/props/civic-sites.js와 같은 문턱),
//     점(node, relation 중심)이면 점이 든 건물, 없으면 변까지 25 m 안 가장 가까운 건물(같은 문턱). 서울 청크(public/chunks에 있는 청크)는 뺌(서울은 다른 관공서 자료).
//   한 건물엔 하나(먼저 온 것: 관공서 먼저, 같은 종류는 원본 순서). 점 = 건물 안 한 점(중심이 밖이면 꼭짓점에서 중심 쪽으로 옮긴 점), 0.1 m 반올림.
//   출력: export const CIVIC_OSM = [[x, z, 관공서 1|0, 낱말 번호(civic-sites WORDS)], ...] (x, z 순 정렬)
// 사용: node scripts/bake-civic-fronts.mjs [--check]   (raw가 없으면 건너뜀)
import fs from 'node:fs';
import { xz, cellOf, inPoly, segD } from './lib/korea-cells.mjs';

const RAW = 'raw/osm/civic-fronts-korea.json', OUT = 'public/props/civic-osm-data.js', CHECK = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log(`[civic-fronts] ${RAW} 없음 (건너뜀)`); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const st = {}, inc = k => { st[k] = (st[k] || 0) + 1; };
const r1 = v => Math.round(v * 10) / 10;
// 건물 목록: [청크 키, 번호, 꼭짓점, 높이, bbox 넓이, 중심]
const bldgsNear = (x0, z0, x1, z1) => {
  const out = [];
  for (let tx = Math.floor(x0 / 500) - 1; tx <= Math.floor(x1 / 500) + 1; tx++) for (let tz = Math.floor(z0 / 500) - 1; tz <= Math.floor(z1 / 500) + 1; tz++) {
    const c = cellOf(tx, tz);
    if (c.seoul) continue;
    c.b.forEach((P, i) => {
      let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity, cx = 0, cz = 0;
      for (let k = 0; k < P.length; k += 2) { bx0 = Math.min(bx0, P[k]); bx1 = Math.max(bx1, P[k]); bz0 = Math.min(bz0, P[k + 1]); bz1 = Math.max(bz1, P[k + 1]); cx += P[k]; cz += P[k + 1]; }
      cx /= P.length / 2; cz /= P.length / 2;
      // 중심이 자기 건물 칸에 있는 것만(이웃 칸 중복 없음)
      if (Math.floor(cx / 500) !== tx || Math.floor(cz / 500) !== tz) return;
      if (bx1 < x0 - 40 || bx0 > x1 + 40 || bz1 < z0 - 40 || bz0 > z1 + 40) return;
      out.push({ key: `${tx},${tz}#${i}`, P, h: c.bm[i]?.[1] ?? 0, A: (bx1 - bx0) * (bz1 - bz0), cx, cz });
    });
  }
  return out;
};
const ok = (b, office) => office ? b.A >= 150 && b.h >= 4 : b.A >= 400 && b.h >= 7;
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; d = Math.min(d, segD(x, z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1])); } return d; };
const inside = b => {
  if (inPoly(b.cx, b.cz, b.P)) return [b.cx, b.cz];
  for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) for (let k = 0; k < b.P.length; k += 2) { const x = b.P[k] + (b.cx - b.P[k]) * f, z = b.P[k + 1] + (b.cz - b.P[k + 1]) * f; if (inPoly(x, z, b.P) && edgeD(x, z, b.P) > 0.3) return [x, z]; }
  return null;
};
const used = new Set(), out = [];
const els = [...J.elements.filter(e => e.k === 'o'), ...J.elements.filter(e => e.k === 'h')];
for (const e of els) {
  const office = e.k === 'o';
  let pick = null;
  if (e.g) {
    const G = e.g.map(([lo, la]) => xz(lo, la)), F = G.flat();
    const xs = G.map(p => p[0]), zs = G.map(p => p[1]);
    const B = bldgsNear(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    pick = B.filter(b => ok(b, office) && inPoly(b.cx, b.cz, F)).sort((a, b) => b.A - a.A)[0] || null;
    if (!pick) { let cx = 0, cz = 0; for (const p of G) { cx += p[0]; cz += p[1]; } cx /= G.length; cz /= G.length; pick = B.find(b => ok(b, office) && inPoly(cx, cz, b.P)) || null; }
  } else if (e.p) {
    const [x, z] = xz(...e.p), B = bldgsNear(x, z, x, z);
    pick = B.find(b => ok(b, office) && inPoly(x, z, b.P)) || null;
    if (!pick) { let bd = 25; for (const b of B) { if (!ok(b, office)) continue; const d = edgeD(x, z, b.P); if (d < bd) { bd = d; pick = b; } } }
  }
  if (!pick) { inc(office ? 'officeNoBldg' : 'hospNoBldg'); continue; }
  if (used.has(pick.key)) { inc('sameBldg'); continue; }
  const p = inside(pick);
  if (!p) { inc('noInside'); continue; }
  used.add(pick.key);
  out.push([r1(p[0]), r1(p[1]), office ? 1 : 0, e.w]);
  inc(office ? 'office' : 'hospital');
}
out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const txt = `// 자동 생성: scripts/bake-civic-fronts.mjs (OSM ODbL, ${J.timestamp || ''}; 7개 광역시,특별자치시 관공서,큰 병원, 이름 글 없음)\n` +
  `// [x, z, 관공서 1|0, 낱말 번호(public/props/civic-sites.js WORDS)], 점은 지방 청크 건물 안\n` +
  `export const CIVIC_OSM = ${JSON.stringify(out)};\n`;
if (CHECK) {
  const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt;
  console.log(`[civic-fronts] --check: ${out.length} sites, ${same ? 'same' : 'DIFFERENT'}`);
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(OUT, txt);
console.log(`[civic-fronts] ${out.length} sites, ${txt.length} B ${JSON.stringify(st)}`);
