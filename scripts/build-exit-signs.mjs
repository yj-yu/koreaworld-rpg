// 도시고속도로 나들목 출구 표지: OSM highway=motorway_junction(Overture base/infrastructure, ODbL) 이름,번호를
// 지도 도로(manifest.mapRoads 등급 0, 일방 mapOW)에 붙여 public/data/exit-signs.json을 만든다.
// 표지는 분기점 60 m 앞 진행 방향 오른쪽 길가에 둔다. 이름,번호는 OSM 자료, 표지 모양,위치는 한국 고속도로 표지를 본뜬 추정이다.
// 사용: python3 scripts/fetch-overture-motorway-junctions.py, 다음 node scripts/build-exit-signs.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHECK = process.argv.includes('--check');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = man.origin, R = man.mapRoads, OW = man.mapOW || '', MW = man.mapW || {};
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw/overture/motorway-junctions.json'), 'utf8'));
const px = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const BACK = 60;
// (x, z)에서 끝나는(진행 기준) 다른 등급 0 일방선 중 방향이 이어지는 것: [선 번호, 방향]
const inbound = (x, z, not, ux, uz) => {
  let b = null;
  R.forEach((r, ri) => {
    if (ri === not || r[0] !== 0 || (OW[ri] !== '1' && OW[ri] !== '2')) return;
    const s = OW[ri] === '1' ? 1 : -1, n = r.length, ex = s > 0 ? r[n - 2] : r[2], ez = s > 0 ? r[n - 1] : r[3];
    if (Math.hypot(ex - x, ez - z) > 3) return;
    const px = s > 0 ? r[n - 4] : r[4], pz = s > 0 ? r[n - 3] : r[5], L = Math.hypot(ex - px, ez - pz) || 1, c = ((ex - px) * ux + (ez - pz) * uz) / L;
    if (c > 0.8 && (!b || c > b[2])) b = [ri, s, c];
  });
  return b;
};
const out = [];
for (const [lat, lon, name, ref] of raw) {
  if (!name) continue;
  const [x, z] = px(lat, lon);
  // 가장 가까운 등급 0 일방 도로선(25 m 안)
  let best = null;
  R.forEach((r, ri) => {
    if (r[0] !== 0 || (OW[ri] !== '1' && OW[ri] !== '2')) return;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], dx = r[i + 2] - ax, dz = r[i + 3] - az, l2 = dx * dx + dz * dz;
      if (!l2) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < 25 && (!best || d < best.d)) best = { d, ri, i, t };
    }
  });
  if (!best) continue;
  // 진행 방향으로 BACK m 되돌아간 점과 그 자리 진행 방향. 선 끝에 닿으면 그 점으로 들어오는 등급 0 일방선으로 이어 간다.
  let ri = best.ri, r = R[ri], s = OW[ri] === '1' ? 1 : -1, i = best.i, t = best.t, left = BACK, cx, cz, ux, uz, hops = 0;
  for (;;) {
    const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3], L = Math.hypot(bx - ax, bz - az) || 1;
    ux = (bx - ax) / L * s; uz = (bz - az) / L * s;
    const here = s > 0 ? t * L : (1 - t) * L;
    if (here >= left) { const k = left / L, tt = s > 0 ? t - k : t + k; cx = ax + (bx - ax) * tt; cz = az + (bz - az) * tt; break; }
    left -= here;
    const last = s > 0 ? i <= 2 : i + 4 >= r.length - 1;
    if (!last) { if (s > 0) { i -= 2; t = 1; } else { i += 2; t = 0; } continue; }
    // 이 선의 진행 기준 시작점
    const sx = s > 0 ? r[2] : r[r.length - 2], sz = s > 0 ? r[3] : r[r.length - 1];
    const nx = inbound(sx, sz, ri, ux, uz);
    if (!nx || ++hops > 6) { cx = sx; cz = sz; break; }
    [ri, s] = nx; r = R[ri];
    if (s > 0) { i = r.length - 4; t = 1; } else { i = 2; t = 0; }
  }
  const w = MW[ri] || r[1];
  out.push({ x: +cx.toFixed(1), z: +cz.toFixed(1), ux: +ux.toFixed(3), uz: +uz.toFixed(3), w, name, ref: ref ? ref.split(';')[0] : '' });
}
// 같은 이름, 같은 방향, 150 m 안의 표지는 하나만
const keep = [];
for (const o of out) if (!keep.some(k => k.name === o.name && k.ux * o.ux + k.uz * o.uz > 0.7 && Math.hypot(k.x - o.x, k.z - o.z) < 150)) keep.push(o);
const res = { src: 'OpenStreetMap motorway_junction via Overture Maps 2026-11-18 (ODbL); sign shape and position estimated', s: keep.map(o => [o.x, o.z, o.ux, o.uz, o.w, o.name, o.ref]) };
const f = path.join(ROOT, 'public/data/exit-signs.json'), txt = JSON.stringify(res);
console.log(`[exit-signs] ${raw.length} junction points, ${out.length} on one-way expressway lines, ${keep.length} signs`);
if (CHECK) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === txt; console.log(ok ? '[exit-signs] up to date' : '[exit-signs] DIFFERS'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(f, txt);
console.log('[exit-signs] wrote', f, txt.length, 'bytes');
