/**
 * build-power-lines.mjs, 수도권 송전탑,송전선 데이터를 data/energy/power-metro.json으로 만든다.
 *   입력: raw/overture/power.json (scripts/fetch-overture-power.py, OSM power=tower/line, ODbL).
 *   탑: OSM 탑 점 + 송전선 꺾인 점(4 m 안 탑이 없으면 새 탑). 높이는 OSM height가 있으면 그대로,
 *       없으면 지나는 선 전압으로 추정(345 kV 60 m, 154 kV 45 m, 모름 40 m, estimated).
 *   경간: 송전선의 이웃 꺾인 점 쌍(탑 번호), 1.3 km 넘는 경간은 뺀다.
 *   출력: { t: [[x, z, h, yaw, est], ...], s: [[a, b, kv], ...] } (x,z는 m, 0.1 m 반올림)
 * 사용: node scripts/build-power-lines.mjs, 다음에 node scripts/bake-power-grid.mjs (전국 자료와 합쳐 게임용 타일로)
 */
import fs from 'node:fs';
const RAW = 'raw/overture/power.json';
if (!fs.existsSync(RAW)) { console.log('[power] raw/overture/power.json 없음, python3 scripts/fetch-overture-power.py 먼저 (건너뜀)'); process.exit(0); }
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const T = [], grid = new Map(), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
const add = (x, z, h, est) => { T.push({ x, z, h, est, kv: 0, dirs: [] }); const k = key(x, z); (grid.get(k) || grid.set(k, []).get(k)).push(T.length - 1); return T.length - 1; };
const find = (x, z, r) => { let best = -1, bd = r * r; const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of grid.get((gx + i) + ',' + (gz + j)) || []) { const d = (T[t].x - x) ** 2 + (T[t].z - z) ** 2; if (d < bd) { bd = d; best = t; } } return best; };
for (const t of J.towers) { const [x, z] = xz(t.lon, t.lat); if (find(x, z, 2) < 0) add(x, z, +t.h || 0, !(+t.h)); }
const S = [], seen = new Set(); let virt = 0, long = 0;
for (const l of J.lines) {
  const kv = Math.max(0, ...String(l.v || '').split(';').map(v => +v / 1000 || 0));
  let prev = -1;
  for (const [lo, la] of l.pts) {
    const [x, z] = xz(lo, la); let t = find(x, z, 4); if (t < 0) { t = add(x, z, 0, true); virt++; }
    T[t].kv = Math.max(T[t].kv, kv);
    if (prev >= 0 && prev !== t) {
      const a = T[prev], b = T[t], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.min(prev, t) + ',' + Math.max(prev, t);
      if (L > 1300) long++; else if (!seen.has(k)) { seen.add(k); S.push([prev, t, kv]); const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; a.dirs.push([ux, uz]); b.dirs.push([ux, uz]); }
    }
    prev = t;
  }
}
// 탑 방향: 지나는 경간 방향 평균(부호 맞춤). 로컬 +Z가 선 방향
const used = new Set(S.flatMap(s => [s[0], s[1]]));
const idx = new Map(), out = [];
T.forEach((t, i) => {
  if (!used.has(i) && !t.h) return; // 선 없는 탑은 높이를 알 때만
  let ux = 0, uz = 0; for (const [a, b] of t.dirs) { const s = ux * a + uz * b < 0 ? -1 : 1; ux += a * s; uz += b * s; }
  const yaw = ux || uz ? Math.atan2(ux, uz) : 0, h = t.h || (t.kv >= 300 ? 60 : t.kv >= 100 ? 45 : 40);
  idx.set(i, out.length); out.push([Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, h, Math.round(yaw * 1000) / 1000, t.h ? 0 : 1]);
});
const spans = S.map(([a, b, kv]) => [idx.get(a), idx.get(b), kv]);
fs.writeFileSync('data/energy/power-metro.json', JSON.stringify({ src: 'OSM via Overture ' + J.release + ' (ODbL), heights estimated unless est=0', t: out, s: spans }));
console.log(`[power] 탑 ${out.length} (선 꺾인 점에서 새로 ${virt}), 경간 ${spans.length} (1.3 km 넘어 뺀 것 ${long}), ${fs.statSync('data/energy/power-metro.json').size} B`);
