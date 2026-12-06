// data/world.json (fallback: public/data/world.json) 겹침 점검: 건물끼리, 건물과 차도, 서울대 에셋 자리와 city 건물·길
// 결과: audit/conflicts.json (목록), audit/inventory.json (real-world-reconstruction 감사용 목록)
// 사용: node scripts/audit-conflicts.mjs [--fix]   --fix면 겹친 건물 중 작은 쪽을 world.json에서 뺀다
import fs from 'node:fs';

const WORLD_PATH = fs.existsSync('data/world.json')
  ? 'data/world.json'
  : 'public/data/world.json';
if (!fs.existsSync(WORLD_PATH)) {
  console.error('Missing world.json (checked data/world.json and public/data/world.json)');
  process.exit(1);
}

const W = JSON.parse(fs.readFileSync(WORLD_PATH, 'utf8'));
const FIX = process.argv.includes('--fix');
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
const area = P => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(s / 2); };

const B = W.b.map((a, i) => { const P = a.slice(2); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, cx = 0, cz = 0; for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); cx += P[k]; cz += P[k + 1]; } const n = P.length / 2; return { i, P, x0, z0, x1, z1, cx: cx / n, cz: cz / n, A: area(P), src: i < W.bml ? 'osm' : 'overture', h: a[0] }; });
const G = 25, grid = new Map(), key = (i, j) => i * 100003 + j;
const add = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
const near = (x0, z0, x1, z1) => { const s = new Set(); for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) for (const o of grid.get(key(i, j)) || []) s.add(o); return s; };
for (const b of B) add(b, b.x0, b.z0, b.x1, b.z1);

// 1) 건물끼리 겹침: 꼭짓점·가운데가 상대 안에 들어가는가
const probes = b => { const out = [[b.cx, b.cz]]; for (let k = 0; k < b.P.length; k += 2) { out.push([b.P[k], b.P[k + 1]]); const n = (k + 2) % b.P.length; out.push([(b.P[k] + b.P[n]) / 2, (b.P[k + 1] + b.P[n + 1]) / 2]); } return out; };
const bb = [];
for (const a of B) for (const o of near(a.x0, a.z0, a.x1, a.z1)) {
  if (o.i <= a.i || o.x1 < a.x0 || o.x0 > a.x1 || o.z1 < a.z0 || o.z0 > a.z1) continue;
  let inside = 0; for (const [x, z] of probes(a)) if (pip(x, z, o.P)) inside++;
  for (const [x, z] of probes(o)) if (pip(x, z, a.P)) inside++;
  // 꼭짓점이 상대 변 위에 걸치기만 한 맞붙은 건물(빌라 줄)은 겹침이 아니다: 가운데가 들어가거나 두 점 넘게 들어가야
  if (inside >= 3 || pip(a.cx, a.cz, o.P) || pip(o.cx, o.cz, a.P)) bb.push({ a: a.i, b: o.i, src: a.src + '/' + o.src, at: [Math.round(a.cx), Math.round(a.cz)], areas: [Math.round(a.A), Math.round(o.A)] });
}
// 2) 차도(동네길 이상) 가운데선이 건물 안을 지나감
const roads = W.r.map((a, i) => ({ i, c: a[0], w: a[1], bridge: a[2] & 1, P: a.slice(3) }));
const br = [];
for (const r of roads) {
  if (r.c > 4) continue;
  for (let k = 0; k + 3 < r.P.length; k += 2) {
    const ax = r.P[k], az = r.P[k + 1], bx = r.P[k + 2], bz = r.P[k + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5));
    for (const o of near(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) {
      if (o._hitRoad === r.i) continue;
      for (let s = 0; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; if (pip(x, z, o.P)) { o._hitRoad = r.i; br.push({ building: o.i, src: o.src, road: r.i, cls: r.c, bridge: !!r.bridge, at: [Math.round(x), Math.round(z)] }); break; } }
    }
  }
}
const nonBridgeRoadConflicts = br.filter(x => !x.bridge).length;

// 3) 서울대 에셋 자리 침범
const poly = W.snu?.poly || [];
const inCampus = (x, z) => poly.length && pip(x, z, poly);
const bc = B.filter(b => inCampus(b.cx, b.cz)).map(b => b.i);
const rc = roads.filter(r => { for (let k = 0; k < r.P.length; k += 2) if (inCampus(r.P[k], r.P[k + 1])) return true; return false; }).map(r => r.i);

const out = { generated: new Date().toISOString(), source: WORLD_PATH, buildings: B.length, osm: W.bml, overture: B.length - W.bml, roads: roads.length,
  buildingOverlap: bb.length, buildingOverlapBySource: bb.reduce((m, x) => (m[x.src] = (m[x.src] || 0) + 1, m), {}),
  buildingOnRoad: br.length, buildingOnRoadNonBridge: nonBridgeRoadConflicts,
  buildingOnRoadBySource: br.reduce((m, x) => (m[x.src + (x.bridge ? '+bridge' : '')] = (m[x.src + (x.bridge ? '+bridge' : '')] || 0) + 1, m), {}),
  campusBuildings: bc.length, campusRoads: rc.length };
console.log(out);
fs.mkdirSync('audit', { recursive: true });
fs.writeFileSync('audit/conflicts.json', JSON.stringify({ ...out, list: { bb, br, bc, rc } }, null, 1));

if (FIX) {
  // 겹친 쌍은 작은 쪽을 뺀다 (OSM과 Overture가 겹치면 Overture를). 다리 아래로 지나는 길은 그대로 둔다
  const drop = new Set();
  for (const x of bb) { const a = B[x.a], b = B[x.b]; const loser = a.src !== b.src ? (a.src === 'overture' ? a : b) : (a.A < b.A ? a : b); drop.add(loser.i); }
  for (const x of br) if (!x.bridge) drop.add(x.building); // 차도가 관통하면 길을 살린다 (고가·필로티 구조물)
  for (const idx of bc) drop.add(idx);
  const keep = W.b.filter((_, i) => !drop.has(i));
  const osmKept = W.b.slice(0, W.bml).filter((_, i) => !drop.has(i)).length;
  // 이름 번호 다시 매기기
  const remap = new Map(); let n = 0; W.b.forEach((_, i) => { if (!drop.has(i)) remap.set(i, n++); });
  W.bn = W.bn.filter(([i]) => remap.has(i)).map(([i, nm]) => [remap.get(i), nm]);
  W.b = keep; W.bml = osmKept;
  // 서울대 에셋 자리로 들어간 길 조각은 잘라 낸다
  if (poly.length) {
    const nr = [], nrn = [], rnm = new Map(W.rn);
    W.r.forEach((a, i) => { const head = a.slice(0, 3), P = a.slice(3); let run = [];
      const flush = () => { if (run.length >= 4) { if (rnm.has(i)) nrn.push([nr.length, rnm.get(i)]); nr.push([...head, ...run]); } run = []; };
      for (let k = 0; k < P.length; k += 2) { if (inCampus(P[k], P[k + 1])) flush(); else run.push(P[k], P[k + 1]); } flush(); });
    console.log('fix: roads', W.r.length, '→', nr.length); W.r = nr; W.rn = nrn;
  }
  fs.writeFileSync(WORLD_PATH, JSON.stringify(W));
  console.log('fix: removed', drop.size, 'buildings →', W.b.length, 'saved to', WORLD_PATH);
}

// 감사 목록 (real-world-reconstruction audit_map.py 형식)
const rev = 'city-' + (process.env.REV || 'local');
const inv = [
  ...B.map(b => ({ id: 'building:' + b.src + ':' + b.i, kind: 'building', revision: rev, center_xz: [Math.round(b.cx), Math.round(b.cz)], source: b.src })),
  ...roads.map(r => ({ id: 'road:' + r.i, kind: 'road', revision: rev, cls: r.c })),
  ...(W.snu ? [{ id: 'landmark:snu-campus', kind: 'landmark', revision: rev, note: 'gwanak-rpg 에셋' }] : []),
];
fs.writeFileSync('audit/inventory.json', JSON.stringify(inv));

const hasConflict = bb.length > 0 || nonBridgeRoadConflicts > 0 || bc.length > 0 || rc.length > 0;
if (!FIX && hasConflict) {
  console.error(`[FAIL] Conflict audit failed: buildingOverlap=${bb.length}, buildingOnRoadNonBridge=${nonBridgeRoadConflicts}, campusBuildings=${bc.length}, campusRoads=${rc.length}`);
  process.exit(1);
}
