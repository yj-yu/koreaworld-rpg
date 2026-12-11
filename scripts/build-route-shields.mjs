// 국도, 고속국도 노선 번호 표지: OSM 도로 노선 관계(Overture segment routes, ODbL)를 지도 도로(manifest.mapRoads)에 맞추고
// 같은 노선 표지가 1 km 넘게 떨어지도록 길가에 자리를 잡아 public/data/route-shields.json을 만든다.
// 노선 번호는 OSM 자료, 표지 간격,자리,모양은 추정이다. 일방 도로는 진행 방향 오른쪽 한 곳, 양방향 도로는 양쪽에 하나씩.
// 사용: python3 scripts/fetch-overture-road-routes.py, 다음 node scripts/build-route-shields.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHECK = process.argv.includes('--check');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = man.origin, R = man.mapRoads, OW = man.mapOW || '', MW = man.mapW || {};
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/road-routes.json'), 'utf8'));
const px = (lon, lat) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const CELL = 40, grid = new Map(), segs = [], key = (i, j) => i * 100003 + j;
for (const s of src.segments) {
  const id = (s.net === 'KR:expressway' ? 'e' : 'n') + s.ref;
  const P = s.pts.map(([lo, la]) => px(lo, la));
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az);
    if (l < 0.5) continue;
    const k = segs.push([ax, az, bx, bz, (bx - ax) / l, (bz - az) / l, id]) - 1;
    for (let gx = Math.floor((Math.min(ax, bx) - 20) / CELL); gx <= Math.floor((Math.max(ax, bx) + 20) / CELL); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 20) / CELL); gz <= Math.floor((Math.max(az, bz) + 20) / CELL); gz++) {
        const kk = key(gx, gz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); if (a[a.length - 1] !== k) a.push(k);
      }
  }
}
// 도로마다 10 m 표본의 가장 가까운 나란한 노선 조각(폭에 따라 10~20 m 안) 다수결, 표본 40% 넘게 맞아야 그 노선
const roadRoute = R.map((r, ri) => {
  if (r[0] > 2 || r.length < 6) return null;
  const w = MW[ri] || r[1], rad = Math.min(20, Math.max(10, w / 2 + 6)), votes = new Map();
  let n = 0;
  for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], L = Math.hypot(r[i + 2] - ax, r[i + 3] - az);
    if (L < 1) continue;
    const ux = (r[i + 2] - ax) / L, uz = (r[i + 3] - az) / L;
    for (let s = Math.min(5, L / 2); s < L; s += 10) {
      const x = ax + ux * s, z = az + uz * s; n++;
      let bd = rad, id = null;
      for (const k of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
        const [sx, sz, ex, ez, dx, dz, rid] = segs[k];
        if (Math.abs(dx * ux + dz * uz) < 0.85) continue;
        const l2 = (ex - sx) ** 2 + (ez - sz) ** 2, t = Math.max(0, Math.min(1, ((x - sx) * (ex - sx) + (z - sz) * (ez - sz)) / l2));
        const d = Math.hypot(sx + (ex - sx) * t - x, sz + (ez - sz) * t - z);
        if (d < bd) { bd = d; id = rid; }
      }
      if (id) votes.set(id, (votes.get(id) || 0) + 1);
    }
  }
  const best = [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return best && best[1] >= n * 0.4 ? best[0] : null;
});
// 후보: 노선 도로 위 100 m마다(도로 끝 40 m 안은 교차로라 뺌). 같은 노선, 같은 방향 표지와 1 km 안이면 버린다.
const placed = [], SPACE = 1000;
R.forEach((r, ri) => {
  const id = roadRoute[ri]; if (!id) return;
  const w = MW[ri] || r[1], ow = OW[ri] === '1' ? 1 : OW[ri] === '2' ? -1 : 0;
  const cum = [0];
  for (let i = 4; i < r.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]));
  const L = cum[cum.length - 1];
  if (L < 120) return;
  for (let s = 60; s <= L - 60; s += 100) {
    let k = 0; while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const ax = r[2 + k * 2], az = r[3 + k * 2], bx = r[4 + k * 2], bz = r[5 + k * 2], l = Math.hypot(bx - ax, bz - az) || 1, t = (s - cum[k]) / l;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t, ux = (bx - ax) / l, uz = (bz - az) / l;
    for (const d of ow ? [ow] : [1, -1]) {
      const dx = ux * d, dz = uz * d;
      if (placed.some(p => p[6] === id && p[2] * dx + p[3] * dz > 0.3 && Math.hypot(p[0] - x, p[1] - z) < SPACE)) continue;
      placed.push([+x.toFixed(1), +z.toFixed(1), +dx.toFixed(3), +dz.toFixed(3), +(ow ? w / 2 : w / 2).toFixed(1), 0, id]);
    }
  }
});
const res = { src: 'OpenStreetMap road route relations via Overture Maps 2026-11-18 (ODbL); spacing, position and shield shape estimated', s: placed.map(p => [p[0], p[1], p[2], p[3], p[4], p[6]]) };
const f = path.join(ROOT, 'public/data/route-shields.json'), txt = JSON.stringify(res);
const per = {}; for (const p of placed) per[p[6]] = (per[p[6]] || 0) + 1;
console.log(`[route-shields] ${segs.length} route pieces, ${roadRoute.filter(Boolean).length} map roads on a route, ${placed.length} shields`, JSON.stringify(per));
if (CHECK) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === txt; console.log(ok ? '[route-shields] up to date' : '[route-shields] DIFFERS'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(f, txt);
console.log('[route-shields] wrote', f, txt.length, 'bytes');
