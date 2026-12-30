#!/usr/bin/env node
// 항구에 매어 둔 배(추정 배치, estimated): 지역 여객선 터미널 옆 여객선과 어항,수협 공판장 옆 어선.
//   항구 자리: data/bus/official/osm-stops.tsv.gz 정류장 이름(OSM via Overture, ODbL). 여객선(여객(선) 터미널, 선착장)과 어항(항, 어판장,
//     위판장, 공판장, 수협), 그리고 m_ 타일 간판(여객선 이름, 400 m 칸에 수산,횟집 6곳 이상)을 종류별로 400 m 안끼리 묶는다.
//     2 km 개요 격자 바다 칸 6 km 안만(강,호수 뺌). 서울 청크 안은 뺀다(한강은 public/hanriver/han-water.js).
//   물: 런타임이 실제로 물(cover 3)로 그리는 칸(scripts/lib/render-terrain.mjs가 src/korea-stream.js buildTerrain을 브라우저와 같은
//     온라인 MVT 바다 면, terrarium DEM으로 돌림, 캐시 raw/terrain-cache)이면서, ESA WorldCover 40 m 물 칸(lc 13, CC BY 4.0)이고
//     메움 범위(건물 외곽 + 25 m, 다리 아닌 길 30 m) 밖. WorldCover만 쓰던 판(V10)은 2,337척 중 1,544척만 그려진 물 위였다.
//   배는 그려진 물 비율(반경 40 m 원뿔) 0.5~0.65 등고선을 따라 물가와 나란히, 선체 9점과 둘레 여유 8점(끝 1.5 m, 옆 1.5 m)이 모두 물, 어선은 12.5 m 간격, 여객선은 74 m 간격. 자리 반경 700 m 안.
//   여객선 자리 2척, 어항 자리 10~24척. 런타임(public/hanriver/port-boats.js)이 실제 지형 칸이 바다(cover 3)일 때만 그린다.
// 출력: public/data/port-boats.bin (형식은 아래 쓰기 부분)
//   해수욕장 둘레 120 m에는 어선을, 25 m에는 여객선을 매지 않는다(scripts/lib/bathing-beaches.mjs).
// 사용: node scripts/bake-port-boats.mjs [--check]
//   --beaches: 모두 다시 굽지 않고, 지금 파일에서 해수욕장 앞 배만 같은 항구의 다른 물가로 옮긴다(해수욕장 외곽선을 더한 뒤)
//   --rendered: after --beaches, recheck every hull on the drawn water and repair grounded boats locally.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { cellOf, hash, seoulChunk, segD } from './lib/korea-cells.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { renderTerrain } from './lib/render-terrain.mjs';
import { osmStops } from './lib/osm-stops.mjs';
import { beachRepair, blockedBerth } from './lib/port-beach-repair.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/port-boats.bin'), CHECK = process.argv.includes('--check');
const BEACHES = process.argv.includes('--beaches');
const repair = BEACHES && beachRepair(fs.readFileSync(OUT));
// Checking the existing slots needs neither terrain downloads nor the full
// nationwide stop and shop inventories. An already clean bake is a no-op.
if (repair && (CHECK || !repair.lost.length)) {
  console.log('[port-boats] beach conflicts:', repair.lost.length, 'kept:', repair.fixed.length);
  process.exit(repair.lost.length ? 1 : 0);
}
// WorldCover 40 m 칸
const LC = new Map();
const lcTile = (gx, gz) => { const k = gx + '_' + gz; if (!LC.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null; if (fs.existsSync(f)) { const u = zlib.inflateRawSync(fs.readFileSync(f)); if (u.readUInt32LE(0) === 0x434c4b53) t = { n: u.readUInt16LE(4), u }; } LC.set(k, t); } return LC.get(k); };
const lcAt = (gi, gj) => { const t = lcTile(Math.floor(gi / 400), Math.floor(gj / 400)); if (!t) return 255; const i = gi - Math.floor(gi / 400) * t.n, j = gj - Math.floor(gj / 400) * t.n; return t.u[8 + j * t.n + i]; };
// 메워지는 땅까지 거리: 건물 외곽 + 25 m, 다리 아닌 길 30 m (음수면 땅)
const reclaimD = (x, z) => {
  let d = 1e9; const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = cellOf(tx + a, tz + b);
    for (const B of c.b) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); } d = Math.min(d, Math.hypot(Math.max(0, x0 - 25 - x, x - x1 - 25), Math.max(0, z0 - 25 - z, z - z1 - 25)) || -1); }
    for (const [, P, , br] of c.r) if (!br) for (let i = 0; i + 3 < P.length; i += 2) d = Math.min(d, segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) - 30);
  }
  return d;
};
const RT = await renderTerrain(process.env.PB_OFFLINE === '1' ? { offline: true } : {});
// 물: 그려진 물 칸(가장 가까운 10 m 칸, 런타임 coverAt와 같음) + WorldCover 물 칸 + 메움 밖
const water = (x, z) => RT.coverNow(x, z) === 3 && lcAt(Math.floor(x / 40), Math.floor(z / 40)) === 13 && reclaimD(x, z) > 0;

if (process.argv.includes('--rendered')) {
  const { repairHulls } = await import('./lib/port-hull-repair.mjs');
  const FD = await import('../public/traffic-ext/ferries-data.js');
  const routes = FD.FERRIES?.routes || FD.default?.routes || FD.routes;
  const berths = routes.flatMap(r => [r.a, r.b].map(e => [...e.c, 30]));
  const bytes = fs.readFileSync(OUT);
  if (beachRepair(bytes).lost.length) throw Error('Run --beaches first');
  const { out, changes } = await repairHulls(bytes, RT, water, berths);
  const rotations = changes.filter(c => c.x === c.next.x && c.z === c.next.z);
  console.log('[port-boats] grounded:', changes.length, 'turned in place:', rotations.length,
    'service berths:', changes.filter(c => c.anchored));
  if (!CHECK && changes.length) fs.writeFileSync(OUT, out);
  process.exit(CHECK && changes.length ? 1 : 0);
}

// 바다 가까이: 2 km 개요 격자(public/data/korea-overview.bin) 바다 칸(cover 3)이 3칸(6 km) 안에 있어야 한다(강,호수 물가 뺌)
const ovB = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin')), OV = decodeTerrainOverview(ovB.buffer.slice(ovB.byteOffset, ovB.byteOffset + ovB.byteLength));
const coastal = (x, z) => { const ci = Math.round((x - OV.x0) / OV.cell), cj = Math.round((z - OV.z0) / OV.cell); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = ci + a, j = cj + b; if (i >= 0 && j >= 0 && i < OV.nx && j < OV.nz && OV.cover[j * OV.nx + i] === 3) return true; } return false; };
// 그려진 물 비율(반경 40 m 원뿔 가중치, 10 m 칸): 배 줄은 이 값의 등고선을 따르고 방향은 기울기에 직각
const frac = (x, z) => { let s = 0, w = 0; const gi = Math.round(x / 10), gj = Math.round(z / 10); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const cx = (gi + a) * 10, cz = (gj + b) * 10, q = Math.max(0, 1 - Math.hypot(cx - x, cz - z) / 40); if (q) { w += q; s += q * (RT.coverNow(cx, cz) === 3); } } return w ? s / w : 0; };
// 1) 항구 자리
const FERRY = /여객선|여객\s*터미널|여객선터미널|선착장|연안부두/, FISH = /([가-힣]{1,4}항(입구|앞)?$)|([가-힣]{1,4}항[.\s(])|어판장|위판장|공판장|수협|어시장/, NOT = /공항|항공|차고지|종점|버스|고속|시외|화물|국제공항/;
const sites = [];
for (const [x, z, nm = ''] of osmStops()) {
  if (NOT.test(nm) || seoulChunk(Math.floor(x / 500), Math.floor(z / 500))) continue;
    const k = FERRY.test(nm) ? 1 : FISH.test(nm) ? 0 : -1; if (k < 0) continue;
    const g = sites.find(g => g.k === k && Math.hypot(g.x / g.n - x, g.z / g.n - z) < 400);
    if (g) { g.x += x; g.z += z; g.n++; g.names.add(nm); } else sites.push({ x, z, n: 1, k, names: new Set([nm]) });
  }
// 1b) 간판(public/korea m_ 타일 가게 이름, OSM via Overture): 수산,횟집,회센터,회초장,어시장 가게가 400 m 칸에 6곳 이상이면 어항, 여객선 이름이면 여객선 자리
{
  const bins = new Map(), ferryS = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
    const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', f)));
    for (let sl = 0; sl < 1024; sl++) {
      const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
      const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); let o = o0; const nb = m.readUInt16LE(o); o += 2;
      for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
      for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
        const x = tx * 500 - 250 + m.readUInt16LE(o) / 64, z = tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, nm = m.subarray(o + 6, o + 6 + m[o + 5]).toString('utf8'); o += 6 + m[o + 5];
        if (/여객선|여객터미널|국제여객/.test(nm)) ferryS.push([x, z]);
        else if (/수산|횟집|회센[타터]|회초장|회식당|어시장|선어|활어|건어물/.test(nm)) { const k2 = Math.floor(x / 400) + ',' + Math.floor(z / 400), b = bins.get(k2) || bins.set(k2, [0, 0, 0]).get(k2); b[0] += x; b[1] += z; b[2]++; }
      }
    }
  }
  const add = (x, z, k) => { const g = sites.find(g => g.k === k && Math.hypot(g.x / g.n - x, g.z / g.n - z) < 400); if (g) g.names.add('signs'); else sites.push({ x, z, n: 1, k, names: new Set(['signs']) }); };
  for (const [x, z] of ferryS) add(x, z, 1);
  for (const [, [x, z, n]] of [...bins].sort()) if (n >= 6) add(x / n, z / n, 0);
}
for (let i = sites.length - 1; i >= 0; i--) if (!coastal(sites[i].x / sites[i].n, sites[i].z / sites[i].n)) sites.splice(i, 1);
// 2) 자리마다 물가 칸(5 m 격자) 찾고 배 놓기
const st = { sites: sites.length, ferrySites: 0, fishSites: 0, noWater: 0, ferries: 0, fishing: 0 }, rows = [], taken = [];
const free = (x, z, r) => !taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < r + q);
// 차도선 선석(scripts/bake-ferries.mjs가 이 배들을 피해 고른 자리, public/traffic-ext/ferries-data.js의 양 끝)은 비워 둔다.
// 도로가 바뀐 뒤 다시 구우면 새 배가 그 선석에 들어가 항로가 사라졌다(여수: 선석에서 25 m 안에 계류 여객선).
// 선석 둘레 30 m에는 배를 두지 않는다. 항로를 새로 구울 때는 이 굽기 다음에 bake-ferries를 돌린다.
try {
  const FD = await import(new URL('../public/traffic-ext/ferries-data.js', import.meta.url).href), R = FD.FERRIES?.routes || FD.default?.routes || FD.routes || [];
  for (const r of R) for (const e of [r.a, r.b]) if (e?.c) taken.push([e.c[0], e.c[1], 30]);
  st.berthsKept = R.length * 2;
} catch { st.berthsKept = 0; }
// --beaches: the boats of the present file stay where they are, only the harbours that lose some to a bathing beach look for other places
const jobs = repair && repair.assignments(sites);
if (repair) for (const slot of repair.fixed) taken.push(slot);
for (const S of sites) {
  const slots = repair && jobs.get(S);
  if (repair && !slots) continue;
  const few = slots?.length;
  const cx = S.x / S.n, cz = S.z / S.n, cand = [];
  // 자리 둘레 1 km 지형 타일을 미리 만든다(경계 너머 40 m까지)
  for (let tx = Math.floor((cx - 760) / 1000); tx <= Math.floor((cx + 760) / 1000); tx++) for (let tz = Math.floor((cz - 760) / 1000); tz <= Math.floor((cz + 760) / 1000); tz++) await RT.tileOf(tx, tz);
  for (let gz = -700; gz <= 700; gz += 5) for (let gx = -700; gx <= 700; gx += 5) {
    const x = Math.round(cx + gx), z = Math.round(cz + gz); if (gx * gx + gz * gz > 490000) continue;
    if (!water(x, z)) continue;
    const f = frac(x, z); if (f >= 0.5 && f <= 0.65) cand.push([Math.hypot(gx, gz), x, z, f]);
  }
  if (!cand.length) { st.noWater++; continue; }
  cand.sort((a, b) => a[0] - b[0]);
  const want = few || (S.k ? 2 : 10 + Math.floor(hash(Math.round(cx), Math.round(cz)) * 15)), len = S.k ? 46 : 11.5, hw = S.k ? 5.5 : 1.8, gap = S.k ? 14 : 0.5;
  let got = 0;
  for (const [, x, z] of cand) {
    if (got >= want) break;
    // 물가와 나란한 방향: 매끈한 물 비율 기울기에 직각(물 쪽이 +)
    const gxv = frac(x + 6, z) - frac(x - 6, z), gzv = frac(x, z + 6) - frac(x, z - 6), L = Math.hypot(gxv, gzv); if (L < 0.01) continue;
    const nx = gxv / L, nz = gzv / L, ux = -nz, uz = nx;
    // 배 중심은 바다 쪽으로 반폭 + 1 m 밀어 낸다. 저장 정밀도(0.1 m, 1/256 바퀴)로 맞춘 뒤 검사한다.
    const bx = Math.round((x + nx * (hw + 1)) * 10) / 10, bz = Math.round((z + nz * (hw + 1)) * 10) / 10;
    if (!free(bx, bz, len / 2 + gap) || blockedBerth(bx, bz, S.k)) continue;
    const yaw = Math.round(Math.atan2(ux, uz) / (2 * Math.PI) * 256 + (hash(got, Math.round(bx)) < 0.5 ? 128 : 0)) & 255, fx = Math.sin(yaw * Math.PI / 128), fz = Math.cos(yaw * Math.PI / 128);
    // 선체 9점(끝, 가운데, 양옆, 런타임 검사와 같은 점)과 둘레 여유 8점이 모두 물
    let ok = true;
    for (const [a, s] of [[0, 0], [len / 2, 0], [-len / 2, 0], [0, hw], [0, -hw], [len / 2, hw], [len / 2, -hw], [-len / 2, hw], [-len / 2, -hw], [len / 2 + 1.5, 0], [-len / 2 - 1.5, 0], [0, hw + 1.5], [0, -hw - 1.5], [len / 2 + 1.5, hw + 1.5], [len / 2 + 1.5, -hw - 1.5], [-len / 2 - 1.5, hw + 1.5], [-len / 2 - 1.5, -hw - 1.5]]) if (!water(bx + fx * a + fz * s, bz + fz * a - fx * s)) { ok = false; break; }
    if (!ok) continue;
    if (repair) repair.replace(slots[got], Math.round(bx * 10), Math.round(bz * 10), yaw);
    else rows.push(Math.round(bx * 10), Math.round(bz * 10), yaw, S.k);
    taken.push([bx, bz, len / 2]); got++;
  }
  if (got) { st[S.k ? 'ferrySites' : 'fishSites']++; st[S.k ? 'ferries' : 'fishing'] += got; } else st.noWater++;
}
// 'PBOT' u32, u16 판 1, u8 플래그(1 = 추정 배치 estimated), u8 0, u32 개수, 배마다 i32 x*10, i32 z*10, u8 방향(1/256 바퀴), u8 종류(0 어선, 1 여객선)
const buf = repair ? repair.encode() : Buffer.alloc(12 + rows.length / 4 * 10);
const n = (buf.length - 12) / 10;
if (!repair) {
  buf.writeUInt32LE(0x544f4250, 0); buf.writeUInt16LE(1, 4); buf[6] = 1; buf.writeUInt32LE(n, 8);
  for (let i = 0; i < n; i++) { const o = 12 + i * 10; buf.writeInt32LE(rows[i * 4], o); buf.writeInt32LE(rows[i * 4 + 1], o + 4); buf[o + 8] = rows[i * 4 + 2]; buf[o + 9] = rows[i * 4 + 3]; }
} else {
  st.relocated = n - repair.fixed.length;
  st.omitted = repair.lost.length - st.relocated;
}
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(buf); console.log(`[port-boats] --check: ${n} boats, ${same ? 'same' : 'MISMATCH'} (terrain ${JSON.stringify(RT.stats)})`); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, buf);
console.log(`[port-boats] ${n} boats, ${buf.length} B`, JSON.stringify(st), 'terrain', JSON.stringify(RT.stats));
process.exit(0);
