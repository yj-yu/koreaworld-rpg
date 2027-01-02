// 정밀도로지도(NGII HD, 공공누리 제1유형)의 좌회전 차로 링크가 있는데 교통 그래프에서는 그 방향으로 갈 수 없는 교차로에
// 좌회전 연결선을 더한다: public/data/turn-links.json ({ roads: [등급, 폭, x0, z0, x1, z1, ...], ow: '1'... }).
// 지도 도로선은 넓은 교차로를 서로 떨어진 노드로 그려, 진입 간선 끝 노드와 꺾어 들어갈 길(반대편 분리 차로)의 시작 노드가
// 이어지지 않은 곳이 있다(서울대입구 14767, 종로3가 169, 신촌 9500). 연결선은 진입 간선 끝 노드에서 측량 좌회전 링크가 닿는
// 간선의 시작 노드까지 두 기존 노드를 그대로 쓰므로(4 m 칸 일치) 기존 간선을 자르지 않는다. 모양은 두 방향을 잇는 곡선(추정).
// 그 뒤에는 끊긴 큰길을 그려진 도로선을 따라 이은 선을 붙인다(scripts/lib/open-ends.mjs: 여의도역 남쪽 차도처럼 막다른 끝으로 남은 본선).
// src/lazy-entry.js가 side-roads.json 뒤에 붙인다. 지도 도로선, road-links, side-roads, 정밀도로지도 타일이 바뀌면 다시 돌린다.
// Usage: node scripts/build-turn-links.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './lib/han-river.mjs';
import { buildRoadGraph, turnOf } from '../src/traffic/index.js';
import { openEnds } from './lib/open-ends.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data/turn-links.json');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const man = J('public/chunks/manifest.json'), tun = J('public/data/tunnel-roads.json'), lk = J('public/data/road-links.json'), sd = J('public/data/side-roads.json');
const roads = man.mapRoads.concat(tun, lk.roads, sd.roads);
const G = buildRoadGraph(roads, man.places, man.zones, man.mapOW + '0'.repeat(tun.length) + lk.ow + sd.ow, man.mapW, man);
const { edges, nodes } = G;

// HD 차로 링크(시작 x, z, 끝 X, Z), 2 km 타일.
const idx = J('public/data/hd/index.json'), links = [];
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const n of nodes) { x0 = Math.min(x0, n[0]); x1 = Math.max(x1, n[0]); z0 = Math.min(z0, n[1]); z1 = Math.max(z1, n[1]); }
const W = [4, 3, 5, 5, 6, 6];
for (const id of Object.keys(idx)) {
  const [i, j] = id.split('_').map(Number);
  if ((i + 1) * 2000 < x0 || i * 2000 > x1 || (j + 1) * 2000 < z0 || j * 2000 > z1) continue;
  const f = path.join(ROOT, 'public/data/hd', id + '.bin');
  if (!fs.existsSync(f)) continue;
  const b = fs.readFileSync(f), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const counts = W.map((_, k) => dv.getUint32(4 + 4 * k, true));
  let o = 28;
  for (let k = 0; k < 4; k++) o += 2 * W[k] * counts[k];
  for (let r = 0; r < counts[4]; r++, o += 12) links.push([i * 2000 + dv.getInt16(o, true) / 10, j * 2000 + dv.getInt16(o + 2, true) / 10, i * 2000 + dv.getInt16(o + 4, true) / 10, j * 2000 + dv.getInt16(o + 6, true) / 10]);
}
const heads = new Map(), hk = (x, z) => Math.floor(x / 2) * 100003 + Math.floor(z / 2);
links.forEach((l, r) => { const k = hk(l[0], l[1]); const a = heads.get(k); if (a) a.push(r); else heads.set(k, [r]); });

// 진입 간선 e의 정지선 근처에서 앞으로 가는 링크부터 갈래를 모두 따라가, 왼쪽으로 꺾여 25 m 더 간 끝을 모은다(hd-traffic.js pocketKind와 같은 방식).
function leftEnds(e) {
  const p = e.pts, ex = p.at(-2), ez = p.at(-1), hx = e.dx1, hz = e.dz1, half = e.ow || e.sep ? e.w : e.w * 0.5;
  const seen = new Set(), todo = [], out = [];
  for (let i = Math.floor(ex / 2) - 15; i <= Math.floor(ex / 2) + 15; i++) for (let j = Math.floor(ez / 2) - 15; j <= Math.floor(ez / 2) + 15; j++)
    for (const r of heads.get(i * 100003 + j) || []) {
      const [x, z, X, Z] = links[r], len = Math.hypot(X - x, Z - z);
      if (len < .5 || ((X - x) * hx + (Z - z) * hz) / len < .8) continue;
      const al = (x - ex) * hx + (z - ez) * hz, off = (z - ez) * hx - (x - ex) * hz;
      if (al < -25 || al > 3 || off < -half - 2 || off > half + 2) continue;
      seen.add(r); todo.push([r, 0, null]);
    }
  while (todo.length && seen.size < 600) {
    const [r, d, t] = todo.pop(), [x, z, X, Z] = links[r], len = Math.hypot(X - x, Z - z) || 1;
    const ux = (X - x) / len, uz = (Z - z) / len, F = ux * hx + uz * hz, Gl = ux * hz - uz * hx;
    if (Gl < -.7 || F < -.7) continue;
    const turned = t ?? (Gl > .7 ? d : null);
    let next = false;
    if (d + len < 120 && (turned == null || d + len < turned + 25))
      for (let i = Math.floor(X / 2) - 1; i <= Math.floor(X / 2) + 1; i++) for (let j = Math.floor(Z / 2) - 1; j <= Math.floor(Z / 2) + 1; j++)
        for (const q of heads.get(i * 100003 + j) || []) {
          const [a, b, A, B] = links[q], l = Math.hypot(A - a, B - b);
          if (seen.has(q) || l < .3 || Math.hypot(a - X, b - Z) > .8 || ((A - a) * ux + (B - b) * uz) / l < .3) continue;
          seen.add(q); todo.push([q, d + len, turned]); next = true;
        }
    if (!next && turned != null && Gl > .5) out.push([X, Z, ux, uz]);
  }
  return out;
}
const hasLeft = e => (nodes[e.v]?.[3] || []).some(id => { const c = edges[id]; if (c.v === e.u || c.dead) return false; if (turnOf(e, c) === 1) return true; return c.L < 35 && (nodes[c.v]?.[3] || []).some(j => { const d = edges[j]; return d.v !== c.u && turnOf(e, d) === 1 && turnOf(c, d) === 1; }); });
const egrid = new Map(), EG = 50;
for (const c of edges) { if (c.dead || c.ys) continue; const s = new Set(); for (let i = 0; i < c.pts.length; i += 2) s.add(Math.floor(c.pts[i] / EG) * 100003 + Math.floor(c.pts[i + 1] / EG)); for (const k of s) { const a = egrid.get(k); if (a) a.push(c); else egrid.set(k, [c]); } }

const out = [], seenPair = new Set();
let cand = 0, already = 0, noTarget = 0;
for (const e of edges) {
  if (e.dead || e.ys || e.u < 0 || e.c > 3 || e.L < 15) continue;
  const ends = leftEnds(e);
  if (!ends.length) continue;
  cand++;
  if (hasLeft(e)) { already++; continue; }
  const V = nodes[e.v];
  let best = null, bs = Infinity;
  for (const [X, Z, ux, uz] of ends) {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of egrid.get((Math.floor(X / EG) + i) * 100003 + Math.floor(Z / EG) + j) || []) {
      if (c.u === e.v || c.v === e.u || c.u < 0) continue;
      const p = c.pts;
      for (let k = 0; k + 3 < p.length; k += 2) {
        const sx = p[k + 2] - p[k], sz = p[k + 3] - p[k + 1], sl = Math.hypot(sx, sz);
        if (sl < .1 || (sx * ux + sz * uz) / sl < .6) continue;
        const t = ((X - p[k]) * sx + (Z - p[k + 1]) * sz) / sl;
        if (t < -3 || t > sl + 3) continue;
        const d = Math.abs((X - p[k]) * sz - (Z - p[k + 1]) * sx) / sl, U = nodes[c.u], du = Math.hypot(U[0] - V[0], U[1] - V[1]);
        // 꺾어 들어갈 간선의 시작 노드가 진입 끝 노드에서 70 m 안, 측량 끝점 4 m 안
        if (d < 5 && du > 6 && du < 190 && d + du * .1 < bs) { bs = d + du * .1; best = c; }
        break;
      }
    }
  }
  const dbg = process.env.TL_DEBUG && process.env.TL_DEBUG.split(';').some(q => { const [a, b] = q.split(':').map(Number); return Math.hypot(V[0] - a, V[1] - b) < 3; });
  if (dbg) console.log('TL', e.id, 'ends', ends.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), 'best', best?.id, best && nodes[best.u]);
  if (!best) { noTarget++; continue; }
  // 진입 끝 노드가 교차로보다 앞에 있으면(좌회전 차로가 다음 간선까지 이어짐) 곧게 이어지는 간선을 두 칸(120 m)까지 따라가
  // 꺾어 들어갈 노드에 가장 가까운 노드에서 잇는다.
  const U = nodes[best.u];
  let a = e, Vn = e.v, bestD = Math.hypot(U[0] - nodes[e.v][0], U[1] - nodes[e.v][1]);
  for (let h = 0, cur = e, run = 0; h < 2; h++) {
    const nx = (nodes[cur.v]?.[3] || []).map(i => edges[i]).find(c => c.v !== cur.u && !c.dead && turnOf(cur, c) === 0 && c.dx0 * e.dx1 + c.dz0 * e.dz1 > .8);
    if (!nx || (run += nx.L) > 120) break;
    const d = Math.hypot(U[0] - nodes[nx.v][0], U[1] - nodes[nx.v][1]);
    if (d < bestD && nx.v !== best.u) { bestD = d; a = nx; Vn = nx.v; }
    cur = nx;
  }
  const P0 = nodes[Vn], key = Vn + ':' + best.u;
  if (bestD < 6 || bestD > 70 || seenPair.has(key) || (nodes[Vn][3] || []).some(i => edges[i].v === best.u || edges[i].v === best.v)) { noTarget++; continue; }
  // A slip can join a one-way approach before the stop line (Hajung).
  // If its sole exit already feeds this exact left turn, a cubic from
  // the merge would cut diagonally through the island and viaduct.
  const exits = nodes[Vn][3];
  if (exits.length === 1 && a.ow) {
    const lane = edges[exits[0]];
    // Same heading tolerance as the through lane search above.
    if (lane.ow && !lane.dead && !lane.ys && lane.L <= 120 && turnOf(a, lane) === 2 &&
      lane.dx0 * a.dx1 + lane.dz0 * a.dz1 > .8 &&
      nodes[lane.v][3].some(i => {
        const c = edges[i];
        return c.v === best.u && !c.dead && !c.ys && turnOf(lane, c) === 1 && turnOf(c, best) === 0;
      })) { already++; continue; }
  }
  // 진입 방향과 나갈 방향을 잇는 3차 곡선(교차로 안 좌회전 궤적 추정). 시작과 끝은 기존 노드 좌표 그대로.
  const D = bestD * 0.4, line = [P0[0], P0[1]];
  const ax = P0[0] + a.dx1 * D, az = P0[1] + a.dz1 * D, bx = U[0] - best.dx0 * D, bz = U[1] - best.dz0 * D;
  for (const t of [.33, .67]) { const s = 1 - t; line.push(Math.round(s * s * s * P0[0] + 3 * s * s * t * ax + 3 * s * t * t * bx + t * t * t * U[0]), Math.round(s * s * s * P0[1] + 3 * s * s * t * az + 3 * s * t * t * bz + t * t * t * U[1])); }
  line.push(U[0], U[1]);
  const conn = { dx0: line[2] - line[0], dz0: line[3] - line[1] }, l0 = Math.hypot(conn.dx0, conn.dz0) || 1;
  if (dbg) console.log('TL line', line.join(','), 'from', a.id);
  // 시작이 오른쪽으로 꺾이거나 나갈 길이 왼쪽이 아니면 좌회전 연결선이 아니다.
  if (-(conn.dx0 / l0) * a.dz1 + (conn.dz0 / l0) * a.dx1 > .3 || best.dx0 * a.dz1 - best.dz0 * a.dx1 < .5) { noTarget++; continue; }
  seenPair.add(key);
  out.push([Math.max(e.c, best.c), 3.5, ...line]);
}
const lefts = out.length, all = () => buildRoadGraph(roads.concat(out), man.places, man.zones, man.mapOW + '0'.repeat(tun.length) + lk.ow + sd.ow + '1'.repeat(lefts), man.mapW, man);
const open = openEnds(ROOT, all(), roads.concat(out));
const json = JSON.stringify({ roads: out.concat(open.lines), ow: '1'.repeat(lefts) + open.ow });
console.log(`[turn-links] ${links.length} HD links, ${cand} approaches with a surveyed left turn, ${already} already have a left exit, ${out.length} connectors added, ${noTarget} with no target edge, ${open.lines.length} lines over open ends of main roads (${open.st.km.toFixed(1)} km), ${(json.length / 1024).toFixed(1)} KB`);
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== json) { console.error('[turn-links] public/data/turn-links.json is stale: run node scripts/build-turn-links.mjs'); process.exit(1); }
} else fs.writeFileSync(OUT, json);
if (process.argv.includes('--stats')) {
  // 연결선을 붙인 그래프에서 측량 좌회전이 있는 진입로 가운데 바로(또는 짧은 간선 하나 건너) 좌회전할 수 있는 비율
  const G2 = all();
  const reach = (g, e, depth) => { const go = (c0, n, d, run) => (g.nodes[n]?.[3] || []).some(id => { const c = g.edges[id]; if (c.v === c0.u || c.dead) return false; if (turnOf(e, c) === 1 && (c0 === e || turnOf(c0, c) === 1)) return true; return d > 1 && turnOf(c0, c) === 0 && run + c.L < 150 && go(c, c.v, d - 1, run + c.L); }); return go(e, e.v, depth, 0); };
  let a = 0, b = 0, n = 0;
  for (const e of G2.edges) { if (e.dead || e.ys || e.u < 0 || e.c > 3 || e.L < 15) continue; if (!leftEnds(e).length) continue; n++; if (reach(G2, e, 1)) a++; if (reach(G2, e, 3)) b++; }
  console.log(`[turn-links] with connectors: ${n} approaches with a surveyed left, ${(100 * a / n).toFixed(1)}% turn left at the next node, ${(100 * b / n).toFixed(1)}% within three straight edges (150 m)`);
  let a0 = 0, b0 = 0, n0 = 0;
  for (const e of edges) { if (e.dead || e.ys || e.u < 0 || e.c > 3 || e.L < 15) continue; if (!leftEnds(e).length) continue; n0++; if (reach(G, e, 1)) a0++; if (reach(G, e, 3)) b0++; }
  console.log(`[turn-links] before: ${n0} approaches, ${(100 * a0 / n0).toFixed(1)}% next node, ${(100 * b0 / n0).toFixed(1)}% within 150 m`);
}
