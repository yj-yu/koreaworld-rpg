// [BLDG-D 93] 제주 동문시장,칠성로 자리 굽기(리드 요청: 동문시장 33.5120,126.5260, 칠성로 33.5140,126.5240)
// 입력: data/osm-jeju-dongmun-chilseong.json (OpenStreetMap ODbL, OSM API v0.6 2026-12-13, bldg-a가 세계 x, z 0.1 m로 바꿈)
// 출력: public/props/jeju-market-data.js
//   DONGMUN: 시장 고리(amenity=marketplace relation 20998698 동문시장 24 + 20996629 골목시장 3, 모두 outer), pad(고리 밖 골목 띠 m), 원 { lat, lon, r }
//   CHILSEONG: 제주칠성로 선(highway=pedestrian 7), pad(길 띠 m), 원
//   zone: block-yards가 마당,칸을 놓지 않을 다각형(시장 고리 + 고리 변 PAD 띠 + 칠성로 PAD 띠)
// 실행: node scripts/bake-jeju-markets.mjs [--check]  (--check: 다시 구운 내용이 저장된 파일과 같은지만 봄)
import fs from 'node:fs';
const CHECK = process.argv.includes('--check');
const SRC = 'data/osm-jeju-dongmun-chilseong.json', OUT = 'public/props/jeju-market-data.js';
export const PAD = 8, CIRCLE_PAD = 20, MARKET_RELS = [20998698, 20996629], STREET_NAME = '제주칠성로';
const d = JSON.parse(fs.readFileSync(SRC, 'utf8')), M = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const r1 = v => Math.round(v * 10) / 10, flat = a => a.map(r1);
const rings = MARKET_RELS.flatMap(id => { const R = d.marketRelations.find(q => q.id === id); if (!R) throw new Error('market relation missing ' + id); return R.members.filter(m => m.role === 'outer').map(m => flat(m.ring)); });
const lines = d.streets.filter(s => s.tags?.name === STREET_NAME && s.tags?.highway === 'pedestrian').map(s => flat(s.line));
if (!rings.length || !lines.length) throw new Error('no market rings or street lines in ' + SRC);
const circleOf = (sets, pad) => {
  const pts = sets.flatMap(R => { const o = []; for (let i = 0; i < R.length; i += 2) o.push([R[i], R[i + 1]]); return o; });
  const cx = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2, cz = (Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2;
  return { lat: +(M.lat - cz / M.kz).toFixed(6), lon: +(M.lon + cx / M.kx).toFixed(6), r: Math.ceil(Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[1] - cz))) + pad) };
};
// 선 조각(닫힌 고리면 마지막 변 포함)마다 pad m 띠 직사각형
const band = (L, pad, closed) => {
  const o = [], n = L.length >> 1;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, ax = L[2 * i], az = L[2 * i + 1], dx = L[2 * j] - ax, dz = L[2 * j + 1] - az, l = Math.hypot(dx, dz);
    if (l < 0.5) continue;
    const ex = dx / l, ez = dz / l, nx = -ez * pad, nz = ex * pad, bx = ax - ex * pad, bz = az - ez * pad, cx = ax + dx + ex * pad, cz = az + dz + ez * pad;
    o.push(flat([bx + nx, bz + nz, cx + nx, cz + nz, cx - nx, cz - nz, bx - nx, bz - nz]));
  }
  return o;
};
const zone = [...rings, ...rings.flatMap(R => band(R, PAD, true)), ...lines.flatMap(L => band(L, PAD, false))];
const js = `// scripts/bake-jeju-markets.mjs 출력(손으로 고치지 말 것). OpenStreetMap(ODbL) 면,선: data/osm-jeju-dongmun-chilseong.json, 세계 x, z 0.1 m, 닫는 점 없는 평면 고리
// DONGMUN: 동문시장(relation 20998698), 골목시장(relation 20996629) 블록 고리, pad = 고리 밖 골목 띠 m, circle = 고리를 덮는 원 { lat, lon, r }
// CHILSEONG: 제주칠성로(highway=pedestrian) 선, pad = 길 띠 m, circle = 선을 덮는 원
// zone: block-yards EX_POLYS(시장 고리 + 고리 변 띠 + 칠성로 띠)
export const DONGMUN = ${JSON.stringify({ rings, pad: PAD, circle: circleOf(rings, CIRCLE_PAD) })};
export const CHILSEONG = ${JSON.stringify({ lines, pad: PAD, circle: circleOf(lines, CIRCLE_PAD) })};
export const JEJU_MARKET_ZONE = ${JSON.stringify(zone)};
`;
if (CHECK) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === js;
  console.log(ok ? '[OK] jeju markets up to date' : '[STALE] rerun node scripts/bake-jeju-markets.mjs');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, js);
console.log(`[bake-jeju-markets] rings ${rings.length}, lines ${lines.length}, zone ${zone.length} -> ${OUT} ${fs.statSync(OUT).size} B`);
