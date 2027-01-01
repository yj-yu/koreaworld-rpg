// 전국 500m 칸 건물 윤곽,도로선 읽기(서울은 public/chunks 청크, 밖은 public/korea m_,r_ 16km 매크로 타일, 읽기만).
// scripts/bake-site-vehicles.mjs, scripts/bake-regional-parking.mjs가 같이 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), KR = path.join(ROOT, 'public/korea'), CHK = path.join(ROOT, 'public/chunks');
export const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
export const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const MDL = [[124, 37.62], [126.1, 37.72], [126.68, 37.95], [127.0, 38.0], [127.2, 38.28], [127.6, 38.32], [128.1, 38.33], [128.32, 38.62], [132, 38.62]];
// 남한 안(대략 군사분계선 남쪽, 규슈 뺌), scripts/build-korea-bus-stops.mjs와 같은 선
export const korea = (lo, la) => {
  if (lo > 129.6 && la < 34.9) return false;
  for (let i = 0; i + 1 < MDL.length; i++) if (lo >= MDL[i][0] && lo <= MDL[i + 1][0]) return la < MDL[i][1] + (MDL[i + 1][1] - MDL[i][1]) * (lo - MDL[i][0]) / (MDL[i + 1][0] - MDL[i][0]);
  return true;
};
export const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
export const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const seoulChunk = (tx, tz) => fs.existsSync(path.join(CHK, `c_${tx}_${tz}.bin`));
// 칸 = { b: 건물 윤곽 [x,z,...] 목록, bm: 서울 밖 건물마다 [종류, 높이] (서울 청크는 빈 목록), r: [반폭, 선 [x,z,...], c, 다리] 목록, s: 가게 점 [x, z] 목록(서울 s_*.json, 밖은 m_ 타일 간판), seoul }
const cell = new Map(), mac = new Map();
const macro = (p, gx, gz) => { const k = p + gx + '_' + gz; if (!mac.has(k)) { const f = path.join(KR, `${p}_${gx}_${gz}.bin`); mac.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); } return mac.get(k); };
const slot = (b, tx, tz) => { if (!b) return null; const sl = ((tz & 31) << 5) | (tx & 31), o0 = b.readUInt32LE(4 + sl * 4), o1 = b.readUInt32LE(8 + sl * 4); return o1 > o0 + 2 ? [o0, o1] : null; };
export const cellOf = (tx, tz) => {
  const k = tx + ',' + tz; if (cell.has(k)) return cell.get(k);
  const c = { b: [], bm: [], r: [], s: [], seoul: false }; cell.set(k, c);
  if (cell.size > 6000) cell.delete(cell.keys().next().value);
  const f = path.join(CHK, `c_${tx}_${tz}.bin`);
  if (fs.existsSync(f)) {
    const raw = fs.readFileSync(f), d = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
    c.seoul = true;
    for (const B of d.buildings) c.b.push(B.pts);
    for (const R of d.roads) if (R.c <= 6) c.r.push([R.w * 0.5, R.pts, R.c, 0]);
    const sf = path.join(CHK, `s_${tx}_${tz}.json`);
    if (fs.existsSync(sf)) for (const [x, z, , , label] of JSON.parse(fs.readFileSync(sf, 'utf8'))) if (label) c.s.push([tx * 500 + x, tz * 500 + z]);
    return c;
  }
  const m = macro('m', tx >> 5, tz >> 5), ms = slot(m, tx, tz), cx0 = tx * 500, cz0 = tz * 500, dc = (q, b) => b - 250 + q / 64;
  if (ms) {
    let o = ms[0]; const nb = m.readUInt16LE(o); o += 2;
    for (let k = 0; k < nb; k++) {
      const hd = m.readUInt16LE(o), ay = m[o + 3], nv = hd & 15, h8 = m[o + 2]; o += 4;
      // bm: 건물 종류(src/korea-stream.js readSlot과 같은 kd, 2 주택), 높이(m), 높이가 추정이면 1
      c.bm.push([hd >>> 4 & 7, h8 <= 180 ? Math.max(3.5, h8 * .5) : 90 + (h8 - 180) * 5, hd >> 12 & 1]);
      if (!nv) {
        const cx = dc(m.readUInt16LE(o), cx0), cz = dc(m.readUInt16LE(o + 2), cz0), hw = m[o + 4] * .25, hh = m[o + 5] * .25, a = ay * Math.PI / 256; o += 6;
        const ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hh, nz = Math.cos(a) * hh;
        c.b.push([cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz]);
      } else { const P = []; for (let i = 0; i < nv; i++, o += 4) P.push(dc(m.readUInt16LE(o), cx0), dc(m.readUInt16LE(o + 2), cz0)); c.b.push(P); }
    }
    // 간판(가게) 점: u8 개수, 개수 x (u16 x, u16 z, u8 업종, u8 이름 길이, 이름), src/korea-stream.js readSlot과 같은 형식
    for (let k = 0, ns = o < ms[1] ? m[o++] : 0; k < ns && o + 6 <= ms[1]; k++) { c.s.push([dc(m.readUInt16LE(o), cx0), dc(m.readUInt16LE(o + 2), cz0)]); o += 6 + m[o + 5]; }
  }
  regionalRoads(tx, tz, c.r);
  return c;
};

function regionalRoads(tx, tz, roads) {
  const cx0 = tx * 500, cz0 = tz * 500;
  const r = macro('r', tx >> 5, tz >> 5), rs = slot(r, tx, tz);
  if (rs) {
    let o = rs[0]; const nr = r.readUInt16LE(o), ox = cx0 + 250, oz = cz0 + 250; o += 2;
    for (let k = 0; k < nr; k++) { const rc = r[o], fl = r[o + 1], w = r.readUInt16LE(o + 2) * .1, np = r.readUInt16LE(o + 4); o += 6; const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + r.readInt16LE(o) * .1, oz + r.readInt16LE(o + 2) * .1); roads.push([w * 0.5, P, rc, fl & 1]); }
  }
}

// Coach routing visits each cell once. Avoid opening building and shop
// packs or statting a Seoul chunk file for every cell in the country.
export function roadReader() {
  const chunks = new Set(fs.readdirSync(CHK).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)));
  return (tx, tz) => {
    if (chunks.has(`c_${tx}_${tz}.bin`)) return cellOf(tx, tz).r;
    const roads = [];
    regionalRoads(tx, tz, roads);
    return roads;
  };
}
// 서울 밖 지상 철도(public/korea/rw_{gx}_{gz}.json 16 km 타일, scripts/build-korea-railways.mjs, OSM via Overture, ODbL): 선분 [ax, az, bx, bz, 상태] (상태 0 지상, 1 고가, 2 차도 안 건널목)
//   500 m 칸마다 그 칸 ±20 m에 걸치는 선분만(runtime public/props-ext/railways.js와 같은 풀이: 0.1 m 누적 차이값, s >> 2 = 고가 여유, s & 3 = 상태)
const rwT = new Map(), rwC = new Map();
const rwTile = (gx, gz) => { const k = gx + '_' + gz; if (!rwT.has(k)) { const f = path.join(KR, `rw_${k}.json`), S = []; if (fs.existsSync(f)) for (const [, a] of JSON.parse(fs.readFileSync(f, 'utf8')).t || []) { let x = 0, z = 0, s = 0, px = null, pz = null, ps = 0; for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; const X = x / 10, Z = z / 10; if (px !== null) S.push([px, pz, X, Z, Math.max(ps & 3, s & 3) === 1 ? 1 : (s & 3)]); px = X; pz = Z; ps = s; } } rwT.set(k, S); } return rwT.get(k); };
export const railOf = (tx, tz) => {
  const k = tx + ',' + tz; if (rwC.has(k)) return rwC.get(k);
  const x0 = tx * 500 - 20, z0 = tz * 500 - 20, x1 = x0 + 540, z1 = z0 + 540, out = [];
  for (let gx = Math.floor(x0 / 16000); gx <= Math.floor(x1 / 16000); gx++) for (let gz = Math.floor(z0 / 16000); gz <= Math.floor(z1 / 16000); gz++)
    for (const q of rwTile(gx, gz)) if (Math.max(q[0], q[2]) >= x0 && Math.min(q[0], q[2]) <= x1 && Math.max(q[1], q[3]) >= z0 && Math.min(q[1], q[3]) <= z1) out.push(q);
  if (rwC.size > 6000) rwC.delete(rwC.keys().next().value);
  rwC.set(k, out); return out;
};
// 점들 중 하나라도 선로 가운데선에서 d m 안이면 true (이웃 3 × 3 칸 선분)
export const nearRail = (pts, d) => { const tx = Math.floor(pts[0][0] / 500), tz = Math.floor(pts[0][1] / 500); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ax, az, bx, bz] of railOf(tx + a, tz + b)) if (pts.some(([x, z]) => segD(x, z, ax, az, bx, bz) < d)) return true; return false; };
export const near = (x, z, f) => { const tx = Math.floor(x / 500), tz = Math.floor(z / 500); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (f(cellOf(tx + a, tz + b))) return true; return false; };
// 차체 점들이 건물 안이거나 도로선에서 반폭 + gap 안이면 막힘
export const blocked = (pts, gap) => near(pts[0][0], pts[0][1], c =>
  c.b.some(B => pts.some(([x, z]) => inPoly(x, z, B))) ||
  c.r.some(([hw, P]) => { for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + gap)) return true; return false; }));
