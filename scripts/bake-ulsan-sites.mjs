// [BLDG-D 90] 울산 태화강 국가정원 정원,성남동 젊음의거리 자리 굽기(gpu-a shots-1215-h)
// 입력: data/osm-ulsan-taehwa-seongnam.json (OpenStreetMap ODbL, OSM API v0.6 2026-12-13, bldg-a가 세계 x, z 0.1 m로 바꿈)
// 출력:
//   public/props/ulsan-sites-data.js: TAEHWA(공원 고리, 대숲 고리, 대숲 길, 꽃밭 판, 산책길), SEONGNAM(상가 면 고리, 젊음의거리 선, 시장 원)
//   public/props/garden-walks.json: bldg-b(npc/regional-crowd.js pedLines, car-free.js)가 읽는 { sites: { taehwa: { w, f } } }
//     w = [[0(자갈,정원 길), x0, z0, x1, z1, ...]], f = [[1(대숲) | 2(꽃밭), x, z, ...]] 평면 고리
// 꽃밭(OSM에 없음, 추정): 대숲 길이 아닌 공원 길을 따라 BED_STEP m마다 길 양쪽 번갈아 BED_OFF m 옆, BED_L × BED_W m 판(길 방향),
//   가운데가 공원 고리 안, 숲 고리 밖, 잔디밭 TH2 원(LAWN_R m) 밖, 귀퉁이,변 가운데,가운데 9점이 모든 길에서 1.5 m 넘게, 다른 꽃밭 가운데와 BED_GAP m 넘게
// 실행: node scripts/bake-ulsan-sites.mjs [--check]  (--check: 다시 구운 내용이 저장된 두 파일과 같은지만 봄)
import fs from 'node:fs';
const CHECK = process.argv.includes('--check');
const SRC = 'data/osm-ulsan-taehwa-seongnam.json', OUT_JS = 'public/props/ulsan-sites-data.js', OUT_JSON = 'public/props/garden-walks.json';
// ZONE_PAD: 젊음의거리 선 둘레 띠(block-yards가 마당,칸을 놓지 않음), ARC_PAD: 아케이드를 남길 띠(sokcho-market clip)
export const ZONE_PAD = 20, ARC_PAD = 20, BED_STEP = 24, BED_OFF = 5, BED_L = 6, BED_W = 2.5, BED_GAP = 8, LAWN_R = 60, BAMBOO_WAY = 1414018513, BAMBOO_WALK = 288568653;
const d = JSON.parse(fs.readFileSync(SRC, 'utf8')), M = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const r1 = v => Math.round(v * 10) / 10, flat = a => a.map(r1);
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) { const xi = P[2 * i], zi = P[2 * i + 1], xj = P[2 * j], zj = P[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const lineD = (x, z, L) => { let m = Infinity; for (let i = 0; i + 3 < L.length; i += 2) m = Math.min(m, segD(x, z, L[i], L[i + 1], L[i + 2], L[i + 3])); return m; };
const T = d.taehwaGarden, S = d.seongnam;
const park = T.park.rings.map(flat), woods = T.woods.ways.map(w => [+w.way, flat(w.ring)]), paths = T.paths.ways.map(w => [+w.way, flat(w.line)]);
const bamboo = woods.find(w => w[0] === BAMBOO_WAY)?.[1], walk = paths.find(p => p[0] === BAMBOO_WALK)?.[1];
if (!bamboo || !walk) throw new Error('bamboo grove way or walk missing in ' + SRC);
const lawn = [(129.2988 - M.lon) * M.kx, -(35.5473 - M.lat) * M.kz];
// 꽃밭 판 [x, z, yaw]
const beds = [];
for (const [id, L] of paths) {
  if (id === BAMBOO_WALK) continue;
  let acc = BED_STEP / 2, side = 1;
  for (let i = 0; i + 3 < L.length; i += 2) {
    const ax = L[i], az = L[i + 1], dx = L[i + 2] - ax, dz = L[i + 3] - az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ex = dx / len, ez = dz / len;
    for (let s = 0; s < len; s += 1) {
      if (++acc < BED_STEP) continue;
      acc = 0; side = -side;
      const x = ax + ex * s - ez * BED_OFF * side, z = az + ez * s + ex * BED_OFF * side;
      if (!park.some(P => pip(x, z, P)) || woods.some(([, P]) => pip(x, z, P)) || Math.hypot(x - lawn[0], z - lawn[1]) < LAWN_R) continue;
      const cn = [[1, 1], [1, 0], [1, -1], [0, 1], [0, 0], [0, -1], [-1, 1], [-1, 0], [-1, -1]].map(([a, b]) => [x + ex * a * BED_L / 2 - ez * b * BED_W / 2, z + ez * a * BED_L / 2 + ex * b * BED_W / 2]);
      if (cn.some(([px, pz]) => paths.some(([, Q]) => lineD(px, pz, Q) < 1.5))) continue;
      if (beds.some(b => Math.hypot(b[0] - x, b[1] - z) < BED_GAP)) continue;
      beds.push([r1(x), r1(z), Math.round(Math.atan2(-ez, ex) * 1000) / 1000]);
    }
  }
}
const bedRing = ([x, z, yaw]) => { const ex = Math.cos(yaw), ez = -Math.sin(yaw); return flat([[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b]) => [x + ex * a * BED_L / 2 - ez * b * BED_W / 2, z + ez * a * BED_L / 2 + ex * b * BED_W / 2])); };
// 성남동: 상가 면 고리, 젊음의거리 선, 둘을 덮는 시장 원
const retail = S.retailAreas.map(a => flat(a.ring)), youth = S.youthStreets.ways.map(w => flat(w.line));
const pts = [...retail, ...youth].flatMap(R => { const o = []; for (let i = 0; i < R.length; i += 2) o.push([R[i], R[i + 1]]); return o; });
const cx = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2, cz = (Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2;
const cr = Math.ceil(Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[1] - cz))) + 20);
// 젊음의거리 조각마다 ZONE_PAD m 띠 직사각형(block-yards exP)
const band = (L, pad) => { const o = []; for (let i = 0; i + 3 < L.length; i += 2) { const ax = L[i], az = L[i + 1], dx = L[i + 2] - ax, dz = L[i + 3] - az, l = Math.hypot(dx, dz); if (l < 0.5) continue; const ex = dx / l, ez = dz / l, nx = -ez * pad, nz = ex * pad, bx = ax - ex * pad, bz = az - ez * pad, cx2 = ax + dx + ex * pad, cz2 = az + dz + ez * pad; o.push(flat([bx + nx, bz + nz, cx2 + nx, cz2 + nz, cx2 - nx, cz2 - nz, bx - nx, bz - nz])); } return o; };
const zone = [...retail, ...youth.flatMap(L => band(L, ZONE_PAD))];
const circ = { lat: +(M.lat - cz / M.kz).toFixed(6), lon: +(M.lon + cx / M.kx).toFixed(6), r: cr };
const head = `// scripts/bake-ulsan-sites.mjs 출력(손으로 고치지 말 것). OpenStreetMap(ODbL) 면,선: data/osm-ulsan-taehwa-seongnam.json, 세계 x, z 0.1 m, 닫는 점 없는 평면 고리\n`;
const js = head + `// TAEHWA: 태화강 국가정원 relation 11313014 공원 고리, 대숲 = natural=wood way ${BAMBOO_WAY}(십리대숲으로 봄, 대나무 태그 없음), 대숲 길 = way ${BAMBOO_WALK}(십리대밭 산책로),
//   꽃밭 [x, z, yaw] = OSM에 없어 공원 길 따라 추정(굽는 규칙은 스크립트 머리말), 산책길 = 공원 안 footway,path,pedestrian,cycleway,steps 선
// SEONGNAM: 성남동 젊음의 거리 landuse=retail way 551841925, 551841927 고리, 젊음의거리,젊음의1~3거리 선(OSM residential,service), 둘을 덮는 원 { lat, lon, r },
//   arcPad(아케이드 남길 띠 m), zone(block-yards 뺄 다각형 = 상가 면 + 젊음의거리 ZONE_PAD m 띠)
export const TAEHWA = ${JSON.stringify({ park, bamboo, walk, beds, bed: [BED_L, BED_W], lawn: [r1(lawn[0]), r1(lawn[1]), LAWN_R], paths: paths.map(p => p[1]) })};
export const SEONGNAM = ${JSON.stringify({ retail, youth, circle: circ, arcPad: ARC_PAD, zone })};
`;
const json = JSON.stringify({ src: 'OpenStreetMap contributors (ODbL), via data/osm-ulsan-taehwa-seongnam.json; beds estimated (scripts/bake-ulsan-sites.mjs)', sites: { taehwa: { w: paths.map(p => [0, ...p[1]]), f: [[1, ...bamboo], ...beds.map(b => [2, ...bedRing(b)])] } } }) + '\n';
if (CHECK) {
  const ok = fs.existsSync(OUT_JS) && fs.readFileSync(OUT_JS, 'utf8') === js && fs.existsSync(OUT_JSON) && fs.readFileSync(OUT_JSON, 'utf8') === json;
  console.log(ok ? '[OK] ulsan sites up to date' : '[STALE] rerun node scripts/bake-ulsan-sites.mjs');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT_JS, js); fs.writeFileSync(OUT_JSON, json);
console.log(`[bake-ulsan-sites] beds ${beds.length}, paths ${paths.length}, bamboo ${bamboo.length >> 1} pts, retail ${retail.length}, youth ${youth.length}, circle ${JSON.stringify(circ)} -> ${OUT_JS} ${fs.statSync(OUT_JS).size} B, ${OUT_JSON} ${fs.statSync(OUT_JSON).size} B`);
