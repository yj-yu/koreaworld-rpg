// 출동 거점(경찰서, 지구대, 소방서, 응급실 병원)마다 어느 건물이 그 건물이고 어느 벽이 정면인지 고른다. scripts/fit-base-buildings.mjs가 쓴다.
//   건물 후보: 저장소의 건물 자료(서울 청크, 밖은 m_ 타일)와 게임이 실행 중에 더하는 OSM 건물(OpenFreeMap z14 타일, raw/osm-tiles에 받아 둔다)
//   크기와 용도가 맞는 건물이 없으면 가까운 길가의 빈 땅에 새 건물을 놓는다(서울 밖만). 고른 결과는 모두 추정이고 data/base-buildings/<지역>.json이 이긴다
import fs from 'node:fs';
import path from 'node:path';
import { O, xz, cellOf, inPoly, segD, railOf } from './korea-cells.mjs';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), TILES = path.join(ROOT, 'raw/osm-tiles');
const { min, max, abs, hypot, floor, round, log2, PI, sin, cos, atan2 } = Math;
export const area = P => { let a = 0; for (let i = 0, n = P.length; i < n; i += 2) a += P[i] * P[(i + 3) % n] - P[(i + 2) % n] * P[i + 1]; return a / 2; };
export const distTo = (x, z, P) => { if (inPoly(x, z, P)) return 0; let d = Infinity; for (let i = 0, n = P.length; i < n; i += 2) d = min(d, segD(x, z, P[i], P[i + 1], P[(i + 2) % n], P[(i + 3) % n])); return d; };
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };

// ---- 종류마다 알맞은 크기(m2), 새로 지을 때의 [너비, 깊이, 층], 층 높이 ----
/** 거점의 갈래: hq 경찰서, box 지구대와 파출소, fire 소방서, centre 119안전센터, post 119지역대, er 병원 */
export const formOf = (kind, name, form) => form ? form : kind === 'police' ? 'hq' : kind === 'box' ? 'box' : kind === 'hospital' ? 'er' : /소방서$/.test(name) ? 'fire' : /지역대$/.test(name) ? 'post' : 'centre';
export const FORMS = {
  hq: { size: [250, 5000], build: [42, 17, 5], floors: [3, 6], fh: 3.7 },
  box: { size: [45, 450], build: [15, 9.5, 2], floors: [1, 4], fh: 3.4 },
  fire: { size: [250, 3500], build: [36, 16, 3], floors: [2, 6], fh: 4 },
  centre: { size: [90, 1400], build: [22, 13, 2], floors: [2, 5], fh: 4 },
  post: { size: [50, 500], build: [15, 11, 1], floors: [1, 3], fh: 4.4 },
  er: { size: [250, 20000], build: [46, 20, 5], floors: [2, 24], fh: 3.9 },
};

// ---- OSM 건물과 물 (게임은 서울 밖에서 이것을 저장소 건물의 빈틈에 더한다) ----
const lx = lo => (lo + 180) / 360 * 16384, ly = la => (1 - Math.asinh(Math.tan(la * PI / 180)) / PI) / 2 * 16384;
const tlo = x => x / 16384 * 360 - 180, tla = y => Math.atan(Math.sinh(PI * (1 - 2 * y / 16384))) * 180 / PI;
const llOf = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const tilesAt = (x, z, r) => { const [n, w] = llOf(x - r, z - r), [s, e] = llOf(x + r, z + r), out = []; for (let a = floor(lx(w)); a <= floor(lx(e)); a++) for (let b = floor(ly(n)); b <= floor(ly(s)); b++) out.push(a + '_' + b); return out; };
const vt = new Map(); let decode = null;
/** 이 자리들에 드는 타일을 받아 둔다 */
export async function fetchTiles(spots, r = 110) {
  const need = [...new Set(spots.flatMap(([x, z]) => tilesAt(x, z, r)))].filter(k => !fs.existsSync(path.join(TILES, k + '.pbf')));
  if (need.length) {
    fs.mkdirSync(TILES, { recursive: true });
    const tpl = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0]; let done = 0;
    await Promise.all(Array.from({ length: 24 }, async () => { while (need.length) {
      const k = need.pop(), [a, b] = k.split('_'), url = tpl.replace('{z}', 14).replace('{x}', a).replace('{y}', b);
      for (let t = 0; ; t++) try { const q = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!q.ok && q.status !== 404 && q.status !== 204) throw Error(q.status); fs.writeFileSync(path.join(TILES, k + '.pbf'), q.ok ? Buffer.from(await q.arrayBuffer()) : Buffer.alloc(0)); done++; break; } catch (e) { if (t > 3) throw Error(`${url}: ${e.message}`); await new Promise(f => setTimeout(f, 400 * (t + 1))); }
    } }));
    console.log(`${done} OSM tiles`);
  }
  decode ||= (await import('../../src/korea-stream.js')).decodeMVT;
}
function tile(k) {
  if (vt.has(k)) return vt.get(k);
  const f = path.join(TILES, k + '.pbf'), out = { b: [], w: [] }, [mx, my] = k.split('_').map(Number); vt.set(k, out);
  if (vt.size > 400) vt.delete(vt.keys().next().value);
  if (!fs.existsSync(f) || !fs.statSync(f).size) return out;
  const raw = fs.readFileSync(f), rd = decode(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const ring = (r, e) => { const n = r.length - (r[0] === r.at(-2) && r[1] === r.at(-1) ? 2 : 0), P = []; for (let i = 0; i < n; i += 2) P.push(...xz(tlo(mx + r[i] / e), tla(my + r[i + 1] / e)).map(v => round(v * 10) / 10)); return P; };
  const signed = r => { let a = 0; for (let i = 0; i + 3 < r.length; i += 2) a += r[i] * r[i + 3] - r[i + 2] * r[i + 1]; return a; };
  for (const q of rd('building')) if (q.type === 3 && !q.props.hide_3d) for (const r of q.rings) if (signed(r) > 0) { const P = ring(r, q.extent); if (P.length >= 6 && abs(area(P)) >= 13) out.b.push({ P, h: +q.props.render_height || 0 }); }
  for (const q of rd('water')) if (q.type === 3) for (const r of q.rings) if (signed(r) > 0) out.w.push(ring(r, q.extent));
  return out;
}

// ---- 둘레: 건물, 길, 물, 철도 ----
const kinds = new Map(); // 서울 청크의 [종류, 높이, 높이 추정]
function seoulKinds(tx, tz) { const k = tx + '_' + tz; if (!kinds.has(k)) { const raw = fs.readFileSync(path.join(ROOT, `public/chunks/c_${k}.bin`)); kinds.set(k, decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)).buildings.map(b => [b.k, b.h, b.hEst])); } return kinds.get(k); }
export function around(x, z, R) {
  const B = [], roads = [], water = [], rail = [], seoul = !!cellOf(floor(x / 500), floor(z / 500)).seoul;
  for (let tx = floor((x - R) / 500); tx <= floor((x + R) / 500); tx++) for (let tz = floor((z - R) / 500); tz <= floor((z + R) / 500); tz++) {
    const c = cellOf(tx, tz), K = c.seoul ? seoulKinds(tx, tz) : c.bm;
    c.b.forEach((P, i) => { if (distTo(x, z, P) < R && abs(area(P)) > 2) B.push({ P, k: K[i]?.[0], h: K[i]?.[1], est: !!K[i]?.[2], A: abs(area(P)), s: c.seoul ? [tx, tz] : undefined }); });
    for (const [hw, P, cl, bridge] of c.r) for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < R + 20) roads.push([P[i], P[i + 1], P[i + 2], P[i + 3], hw, cl, bridge]);
    if (!c.seoul) for (const q of railOf(tx, tz)) if (segD(x, z, ...q) < R) rail.push(q);
  }
  if (!seoul) for (const k of tilesAt(x, z, R)) { const t = tile(k); water.push(...t.w); for (const b of t.b) { if (distTo(x, z, b.P) > R) continue; const [cx, cz] = mid(b.P); if (!B.some(o => inPoly(cx, cz, o.P) || inPoly(...mid(o.P), b.P))) B.push({ ...b, k: 0, h: b.h > 6.5 ? b.h : 8, est: b.h <= 6.5, A: abs(area(b.P)), osm: true }); } }
  return { B, roads, water, rail, seoul };
}
const crossed = (P, roads) => roads.some(([ax, az, bx, bz, , c, br]) => { if (c > 2 || br) return false; const n = max(1, Math.ceil(hypot(bx - ax, bz - az) / 2)); for (let i = 0; i <= n; i++) if (inPoly(ax + (bx - ax) * i / n, az + (bz - az) * i / n, P)) return true; return false; });

// ---- 정면: 길이 보이고 앞이 트인 벽 ----
/** 벽마다 { i, L, x, z(가운데), nx, nz, d 길까지, c 길 등급, open 트인 깊이 } */
export function walls(P, { B, roads }) {
  const out = [], n = P.length / 2, sg = area(P) < 0 ? -1 : 1, others = B.filter(b => b.P !== P).map(b => b.P);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = hypot(dx, dz); if (L < 3) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, x = ax + dx / 2, z = az + dz / 2; let d = 0, c = 9, open = 0; const w = min(L / 2 - .4, 2.2);
    for (let t = 1; t <= 48; t++) {
      const q = [0, -w, w].map(s => [x + nx * t + ux * s, z + nz * t + uz * s]);
      if (q.some(([a, b]) => (t > 1.5 && inPoly(a, b, P)) || others.some(o => inPoly(a, b, o)))) break;
      const r = roads.filter(r => r[5] <= 6 && r[5] > 0 && !r[6] && segD(...q[0], ...r) < r[4]).sort((a, b) => a[5] - b[5])[0]; if (r) { d = t; c = r[5]; break; }
      open = t;
    }
    out.push({ i, L, x, z, nx, nz, ux, uz, d, c, open });
  }
  return out;
}
export function frontOf(P, ctx, form, facing = null) {
  const garage = ['fire', 'centre', 'post'].includes(form), want = { hq: 26, er: 30, fire: 26, centre: 12, post: 8, box: 9 }[form]; let best = null;
  for (const e of walls(P, ctx)) {
    let s = min(e.L, want) / want * 14 + (e.d ? 12 - e.d * .35 + (e.c <= 3 ? 5 : e.c === 4 ? 2 : 0) : min(e.open, 12) * .5 - 6);
    if (garage && (e.L < 5.4 || e.d < 4 || e.d > 38)) s -= 14;
    if (e.d && e.d < 2.5 || !e.d && e.open < 3) s -= 10;
    if (facing != null) s = 100 * (e.nx * sin(facing * PI / 180) - e.nz * cos(facing * PI / 180)) + min(e.L, 40) * .8;
    if (!best || s > best.s) best = { ...e, s };
  }
  return best;
}

// ---- 건물 고르기 ----
/** 윤곽 상자의 가운데: 같은 건물인지 견줄 때 쓴다 */
export const boxMid = P => [0, 1].map(k => { const L = P.filter((_, i) => i % 2 === k); return (Math.min(...L) + Math.max(...L)) / 2; });
export function choose(base, form, ctx, taken = []) {
  const { size: [lo, hi] } = FORMS[form], hosp = form === 'er', R = hosp ? 70 : 45; let best = null;
  for (const b of ctx.B) {
    const d = distTo(base.x, base.z, b.P); if (b.hero || d > R || b.A < lo * .45 || taken.some(t => Math.hypot(...boxMid(b.P).map((v, i) => v - t[i])) < 1.5)) continue;
    if (crossed(b.P, ctx.roads)) continue;
    let c = d + (b.A < lo ? 8 + 25 * (1 - b.A / lo) : 0) + (b.A > hi ? 10 + 12 * min(2, log2(b.A / hi)) : 0);
    c += b.k === 1 ? 26 : b.k === 2 ? (form === 'hq' || hosp ? 10 : 3) : b.k === 4 || b.k === 7 ? -4 : 0;
    if (b.h > 34 && !hosp) c += 16;
    if (hosp) c -= min(18, max(0, log2(b.A * b.h / 5000)) * 4);
    if (!best || c < best.c) best = { c, d, b };
  }
  return best;
}
/** 빈 땅에 새 건물: 길을 보는 네모 */
export function place(base, form, ctx, size, reach = 85) {
  const [W0, D0] = size || FORMS[form].build, garage = ['fire', 'centre', 'post'].includes(form), set = garage ? 8 : form === 'box' ? 4 : 7; let best = null;
  const bad = (P, pad) => {
    const [cx, cz] = mid(P), R = hypot(P[0] - cx, P[1] - cz) + pad;
    const pts = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, L = hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]), n = Math.ceil(L / 2); for (let k = 0; k < n; k++) pts.push([P[i * 2] + (P[j * 2] - P[i * 2]) * k / n, P[i * 2 + 1] + (P[j * 2 + 1] - P[i * 2 + 1]) * k / n]); }
    pts.push([cx, cz]);
    for (const o of ctx.B) if (distTo(cx, cz, o.P) < R && (pts.some(([x, z]) => distTo(x, z, o.P) < pad) || inPoly(o.P[0], o.P[1], P))) return true;
    for (const r of ctx.roads) if (segD(cx, cz, ...r) < R + r[4] && (pts.some(([x, z]) => segD(x, z, ...r) < r[4] + 1.6) || inPoly((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, P))) return true;
    for (const r of ctx.rail) if (pts.some(([x, z]) => segD(x, z, ...r) < 6)) return true;
    return ctx.water.some(w => pts.some(([x, z]) => inPoly(x, z, w)));
  };
  for (const k of [1, .82, .66]) {
    const W = W0 * k, D = D0 * max(k, .75);
    for (const r of ctx.roads) {
      const [ax, az, bx, bz, hw, c, br] = r; if (c > 6 || c < 1 || br) continue;
      const L = hypot(bx - ax, bz - az); if (L < 1) continue; const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let s = 0; s <= L; s += 4) for (const e of [-1, 1]) for (const back of [set, set + 6]) {
        const nx = -uz * e, nz = ux * e, o = hw + back + D / 2, cx = ax + ux * s + nx * o, cz = az + uz * s + nz * o, d = hypot(cx - base.x, cz - base.z); if (d > reach) continue;
        const cost = d + (1 - k) * 40 + (c > 4 ? 5 : 0) + (back - set) * .6; if (best && cost >= best.cost) continue;
        const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [cx + ux * a * W / 2 + nx * b * D / 2, cz + uz * a * W / 2 + nz * b * D / 2]);
        if (!bad(P, 1.5)) best = { cost, P, d };
      }
    }
    if (best) return best;
  }
  return null;
}
