// 레이스 상대 차가 달리는 줄(public/data/racing-lines.json)을 게임 지도의 도로에서 뽑는다.
//   node scripts/bake-race-lines.mjs             체크포인트 사이를 가장 짧은 길로 잇고, 도로 폭 안에서 덜 꺾이게 편 뒤 6 m마다 적는다.
//   node scripts/bake-race-lines.mjs --courses   지방 코스의 출발점과 체크포인트도 아래 VIA의 지점을 잇는 실제 길 위에 다시 놓는다.
// 실제 경주 기록이 아니라 도로 자료로 셈한 추정이다. 코스(racing-circuits.json)를 고치면 다시 돌린다. 시험: tests/race-rivals.mjs
import fs from 'node:fs';
import { cellOf, xz, inPoly, segD } from './lib/korea-cells.mjs';
import { noderizeWays } from '../public/traffic-ext/regional.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { bend } from '../public/racing/line-math.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')), { hypot, max, min, floor, round, abs } = Math;
/** 서울 칸 하나의 도로 */
const seoul = (tx, tz) => { let b; try { b = fs.readFileSync(new URL(`../public/chunks/c_${tx}_${tz}.bin`, import.meta.url)); } catch { return []; } return decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads; };
const STEP = 6, EDGE = 2.6; // 줄의 점 간격, 도로 가장자리에서 띄우는 거리(m)

// 지방 코스가 지나는 지점 [위도, 경도]. 게임 지도의 도로 위에서 고른 것
const VIA = {
  'busan-gwangan-haeundae': [[35.1409, 129.1149], [35.1533, 129.1183], [35.1567, 129.1263], [35.1633, 129.1378], [35.1576, 129.1511], [35.1595, 129.1620]],
  'jeju-yongduam-iho': [[33.5168, 126.5050], [33.5202, 126.4961], [33.5175, 126.4869], [33.5110, 126.4838], [33.5091, 126.4718], [33.5047, 126.4664], [33.5033, 126.4573]],
  'gangneung-gyeongpo-anmok': [[37.8084, 128.9033], [37.7990, 128.9147], [37.7882, 128.9252], [37.7819, 128.9343], [37.7756, 128.9426], [37.7732, 128.9461]],
  'daegu-suseong-beomeo': [[35.8427, 128.6243], [35.8462, 128.6247], [35.8575, 128.6261], [35.8588, 128.6380], [35.8588, 128.6460], [35.8552, 128.6536]],
};

// 서울 밖 지도는 건물 윤곽이 좁은 길을 덮는 데가 있다. 줄은 건물 벽에서 CLEAR m 넘게 떨어진 데만 지난다
const CLEAR = 1.9, inSeoul = (x, z) => max(abs(x), abs(z)) < 3e4;
const wall = (x, z, r) => {
  if (inSeoul(x, z)) return false;
  for (let tx = floor((x - 90) / 500); tx <= floor((x + 90) / 500); tx++) for (let tz = floor((z - 90) / 500); tz <= floor((z + 90) / 500); tz++) for (const P of cellOf(tx, tz)?.b || []) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < P.length; i += 2) { a = min(a, P[i]); c = max(c, P[i]); b = min(b, P[i + 1]); d = max(d, P[i + 1]); } if (x < a - r || x > c + r || z < b - r || z > d + r) continue;
    if (inPoly(x, z, P)) return true; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < r) return true;
  }
  return false;
};
/** 점마다 벽 없는 폭의 가운데로 옮긴다. 폭이 없으면 null */
const aside = (M, i) => {
  const [x, z, r] = M[i], a = M[max(0, i - 2)], b = M[min(M.length - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (inSeoul(x, z)) return M[i];
  let best = null; for (let o = -r - 5, from = null; o <= r + 5.01; o += .25) { const ok = !wall(x + nx * o, z + nz * o, CLEAR); if (ok && from === null) from = o; if (from !== null && (!ok || o > r + 4.75)) { const to = ok ? o : o - .25; if (!best || to - from > best[1] - best[0]) best = [from, to]; from = null; } }
  if (!best) return null; const m = (best[0] + best[1]) / 2; return [x + nx * m, z + nz * m, max(0, min(r, (best[1] - best[0]) / 2))];
};
// 건물에 덮인 길을 돌아가려고 더 붙이는 길이(그 길이의 몇 배). 대구는 큰길 하나가 통째로 덮여 있어 멀리 돌아간다
const AROUND = {};
/** 상자 안 도로의 그래프: 서울은 지도 목록, 그 밖은 지역 칸 */
function graphOf(x0, z0, x1, z1) {
  const R = [], F = [];
  for (let tx = floor(x0 / 500); tx <= floor(x1 / 500); tx++) for (let tz = floor(z0 / 500); tz <= floor(z1 / 500); tz++) {
    const C = max(abs(x0), abs(z0)) < 3e4 ? seoul(tx, tz).map(r => [r.w / 2, [...r.pts].flat(), r.c, 0]) : cellOf(tx, tz)?.r || [];
    for (const [hw, P, c, ow] of C) if (c <= 5 && P.length >= 4) { R.push([c, hw * 2, ...P]); F.push(+ow || 0); }
  }
  const [W] = noderizeWays(R, F), A = new Map(), at = new Map(), segs = [];
  const node = (x, z) => { const a = round(x), b = round(z); for (const i of [0, -1, 1, -2, 2]) for (const j of [0, -1, 1, -2, 2]) if (at.has((a + i) + ',' + (b + j))) return (a + i) + ',' + (b + j); at.set(a + ',' + b, [x, z]); return a + ',' + b; };
  W.forEach(r => { for (let i = 2; i + 3 < r.length; i += 2) {
    const u = node(r[i], r[i + 1]), v = node(r[i + 2], r[i + 3]); if (u === v) continue;
    const L = hypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]), w = r[1]; let shut = 0;
    for (let k = 3; k < L; k += 6) if (wall(r[i] + (r[i + 2] - r[i]) * k / L, r[i + 1] + (r[i + 3] - r[i + 1]) * k / L, .3)) shut += 6;
    const add = (a, b) => { if (!A.has(a)) A.set(a, []); A.get(a).push([b, L, w, shut]); };
    add(u, v); add(v, u); segs.push([u, v, L, w]);
  } });
  return { A, at, segs };
}
const near = (G, [x, z], yaw) => {
  let best = null, bd = 40; const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (const s of G.segs) for (const [u, v] of [[s[0], s[1]], [s[1], s[0]]]) {
    const [ax, az] = G.at.get(u), [bx, bz] = G.at.get(v), L = s[2], tx = (bx - ax) / L, tz = (bz - az) / L, t = max(0, min(L, (x - ax) * tx + (z - az) * tz));
    const d = hypot(ax + tx * t - x, az + tz * t - z) + (tx * fx + tz * fz < .3 ? 25 : 0) + (s[3] < 5 ? 12 : 0);
    if (d < bd) { bd = d; best = { u, v, t, L, w: s[3], p: [ax + tx * t, az + tz * t], d }; }
  }
  return best;
};
function path(G, a, b) {
  if (a.u === b.u && a.v === b.v && b.t >= a.t) return [[...a.p, a.w], [...b.p, b.w]];
  const D = new Map([[a.v, a.L - a.t]]), from = new Map(), H = new Set([a.v]);
  while (H.size) {
    let u = null; for (const k of H) if (u === null || D.get(k) < D.get(u)) u = k; H.delete(u); if (u === b.u) break;
    for (const [v, L, w, shut] of G.A.get(u) || []) { const d = D.get(u) + L * (w < 5 ? 3 : 1) + shut * (G.off || 12); if (d < (D.get(v) ?? Infinity) && d < 9000) { D.set(v, d); from.set(v, [u, w]); H.add(v); } }
  }
  if (!D.has(b.u)) return null;
  const o = [[...b.p, b.w]]; for (let k = b.u, w = b.w; k; ) { o.push([...G.at.get(k), w]); const f = from.get(k); if (!f) break; [k, w] = f; } o.push([...a.p, a.w]);
  return o.reverse();
}
const resample = (P, step = STEP) => {
  const o = [[...P[0]]]; let left = step;
  for (let i = 1; i < P.length; i++) { let [ax, az] = P[i - 1]; const [bx, bz, w] = P[i]; let L = hypot(bx - ax, bz - az); while (L >= left) { const k = left / L; ax += (bx - ax) * k; az += (bz - az) * k; o.push([ax, az, w]); L -= left; left = step; } left -= L; }
  const e = P.at(-1), l = o.at(-1); if (hypot(e[0] - l[0], e[1] - l[1]) > 1) o.push([...e]); return o;
};

const RUN = 240; // 결승 뒤에 멈출 자리 (m)
const file = read('data/racing-circuits.json'), lay = process.argv.includes('--courses'), r2 = v => +v.toFixed(2);
/** 지점을 잇는 길 위에 출발점과 약 650 m 간격의 체크포인트를 놓는다. 방향은 그 자리 도로의 방향 */
function layCourse(c, via) {
  const V = via.map(([la, lo]) => xz(lo, la)), xs = V.map(p => p[0]), zs = V.map(p => p[1]), G = graphOf(min(...xs) - 900, min(...zs) - 900, max(...xs) + 900, max(...zs) + 900); G.off = AROUND[c.id];
  let P = []; const S = V.map((p, i) => { const a = V[max(0, i - 1)], b = V[min(V.length - 1, i + 1)]; return near(G, p, Math.atan2(a[0] - b[0], a[1] - b[1])); });
  for (let i = 1; i < V.length; i++) { const q = S[i - 1] && S[i] && path(G, S[i - 1], S[i]); if (!q) throw Error(`${c.id} via ${i}: ${S[i - 1]?.d} ${S[i]?.d}`); P.push(...q); }
  P = resample(P.filter((p, i) => !i || hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .5), 2);
  const wide = i => { const w = P.slice(max(0, i - 20), i + 21).map(p => p[2]).sort((a, b) => a - b); return max(9, min(18, w[w.length >> 1])); };
  const gate = i => { const a = P[max(0, i - 4)], b = P[min(P.length - 1, i + 4)]; return { x: r2(P[i][0]), z: r2(P[i][1]), yaw: +Math.atan2(a[0] - b[0], a[1] - b[1]).toFixed(4), w: wide(i) }; };
  const from = 16, to = P.length - 1, n = round((to - from - 6) * 2 / 650); // 처음 32 m는 출발 격자 뒷줄 자리
  c.grid = gate(from); c.checkpoints = Array.from({ length: n + 1 }, (_, k) => gate(round(from + 6 + (to - from - 6) * k / n))); c.lengthM = round((to - from - 6) * 2);
}
if (lay) {
  for (const c of file.circuits) if (VIA[c.id]) layCourse(c, VIA[c.id]);
  const p = new URL('../public/data/racing-circuits.json', import.meta.url), old = fs.readFileSync(p, 'utf8');
  fs.writeFileSync(p, JSON.stringify(file, null, old.startsWith('{\n') ? old.match(/\n( +)"/)[1].length : 0) + (old.endsWith('\n') ? '\n' : ''));
}
const out = {};
for (const c of file.circuits) {
  const C = [c.grid, ...c.checkpoints], xs = C.map(p => p.x), zs = C.map(p => p.z), G = graphOf(min(...xs) - 900, min(...zs) - 900, max(...xs) + 900, max(...zs) + 900); G.off = AROUND[c.id];
  const S = C.map(p => near(G, [p.x, p.z], p.yaw)); let P = [], bad = [];
  S.forEach((s, i) => { if (!s) bad.push(`checkpoint ${i} is off the road`); });
  for (let i = 1; i < C.length; i++) {
    const q = S[i - 1] && S[i] && path(G, S[i - 1], S[i]), far = hypot(C[i].x - C[i - 1].x, C[i].z - C[i - 1].z), L = q ? q.reduce((a, p, j) => j ? a + hypot(p[0] - q[j - 1][0], p[1] - q[j - 1][1]) : 0, 0) : 0;
    if (!q || L > far * 1.6 + 60) { bad.push(`${i - 1}>${i} ${q ? round(L) + ' m for ' + round(far) : 'no road'}`); P.push([C[i - 1].x, C[i - 1].z, C[i - 1].w || 12], [C[i].x, C[i].z, C[i].w]); } else P.push(...q);
  }
  P = P.filter((p, i) => !i || hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .5);
  // 출발선 뒤로 24 m: 여섯 대가 두 줄로 서는 격자
  { const g = c.grid; for (let k = 1; k <= 4; k++) P.unshift([g.x + Math.sin(g.yaw) * 6 * k, g.z + Math.cos(g.yaw) * 6 * k, g.w]); }
  // 결승 뒤로도 이어서 상대 차가 결승선을 지나 멈출 자리를 준다
  { const e = C.at(-1), s = S.at(-1); let left = RUN, u = s?.u, v = s?.v, [x, z] = s?.p || [e.x, e.z];
    while (v && left > 0) {
      const [bx, bz] = G.at.get(v), L = hypot(bx - x, bz - z), dx = bx - G.at.get(u)[0], dz = bz - G.at.get(u)[1], D = hypot(dx, dz) || 1; if (L > .5) P.push([bx, bz, e.w]); left -= L; x = bx; z = bz;
      let best = null, bc = .85; for (const [k, l, w] of G.A.get(v) || []) { if (k === u || w < 5) continue; const [cx, cz] = G.at.get(k), c = ((cx - x) * dx + (cz - z) * dz) / (hypot(cx - x, cz - z) || 1) / D; if (c > bc) { bc = c; best = k; } } u = v; v = best;
    }
    // 길이 일찍 끝나면 적어도 90 m는 곧게 잇는다
    const n = P.length - 1, yaw = RUN - left > 20 ? Math.atan2(P[n - 1][0] - P[n][0], P[n - 1][1] - P[n][1]) : e.yaw, [ex, ez] = P[n]; for (let k = 1; 6 * k <= 90 - (RUN - left); k++) P.push([ex - Math.sin(yaw) * 6 * k, ez - Math.cos(yaw) * 6 * k, e.w]);
    c.run = RUN - left; }
  // 폭은 코스가 정한 폭과 도로 폭 가운데 좁은 쪽
  const M = resample(P).map(([x, z, w]) => [x, z, max(1, min(w, c.grid.w || 18) / 2 - EDGE)]);
  const N = M.map((p, i) => { const q = aside(M, i); if (!q) bad.push(`wall at ${i} ${round(p[0])},${round(p[1])}`); return q || p; }), L = bend(N);
  for (let i = 4; i + 4 < L.length; i++) { const a = [L[i][0] - L[i - 4][0], L[i][1] - L[i - 4][1]], b = [L[i + 4][0] - L[i][0], L[i + 4][1] - L[i][1]]; if (a[0] * b[0] + a[1] * b[1] < -.4 * hypot(...a) * hypot(...b)) { bad.push(`turns back at ${round(L[i][0])},${round(L[i][1])}`); i += 8; } }
  const flat = L.flatMap(([x, z, r]) => [+x.toFixed(1), +z.toFixed(1), +r.toFixed(1)]), len = L.reduce((a, p, i) => i ? a + hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0) - 24;
  out[c.id] = flat; console.log(c.id, L.length, 'points', round(len), 'm for', c.lengthM, 'and', round(c.run), 'm to stop in', bad.length ? bad.join('; ') : 'ok', 'snap', S.map(s => s ? s.d.toFixed(0) : '-').join(' '));
}
fs.writeFileSync(new URL('../public/data/racing-lines.json', import.meta.url), '{\n' + Object.entries(out).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
