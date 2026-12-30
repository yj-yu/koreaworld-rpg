// 교통 그래프에서 나아갈 길이 없는 큰길 끝과 들어오는 길이 없는 큰길 시작을, 그려진 청크 도로선을 따라 이어 준다.
// scripts/link-map-road-gaps.mjs는 7 m 안에 다른 선의 꼭짓점이 있으면 이어진 끝으로 보았다. 그런데 그 꼭짓점이 맞은편 일방 차도이거나
// 들어오기만 하는 길이면 차는 거기서 더 갈 수 없다. 여의도역 남쪽 차도가 그렇게 끊겨, 모든 차가 길 끝에서 돌거나 골목으로 몰렸다.
// 여기서는 방향까지 본다: 끝에서 일방 표시를 지키며 걸어가 다시 달릴 수 있는 교차점까지의 선을 만든다. 모양과 폭은 그려진 도로 그대로다(추정 아님).
// 기존 간선은 자르지 않는다(간선 번호 유지). 고가와 다리는 따로 이어지므로(streamer) 걷지 않는다.
import { decodeChunk } from '../../src/chunk-decode.js';
import { RFLAG_ONEWAY, RFLAG_BRIDGE } from '../../src/chunk-format.js';
import fs from 'node:fs';
import path from 'node:path';

const { hypot, round, floor, max, min } = Math;
const START = 8, REACH = 6, WALK = 1300, LAP = 30, CG = 25;
const key = (i, j) => i * 100003 + j, push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
const k4 = (x, z) => key(round(x / 4), round(z / 4));

export function openEnds(ROOT, G, roads) {
  const { edges, nodes } = G;
  // 방향 있는 청크 도로 그래프 (0.5 m로 묶은 꼭짓점)
  const V = new Map(), P = [], out = [], inn = [];
  const vid = (x, z) => { const k = round(x * 2) + ',' + round(z * 2); let i = V.get(k); if (i == null) { V.set(k, i = P.length); P.push([x, z]); out.push([]); inn.push([]); } return i; };
  const deck = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'public/chunks')).sort()) {
    if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
    const b = fs.readFileSync(path.join(ROOT, 'public/chunks', f));
    for (const r of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads) {
      if (r.c > 3) continue;
      const Q = r.pts, ow = r.flags & RFLAG_ONEWAY;
      for (let i = 2; i + 1 < Q.length; i += 2) {
        const a = vid(Q[i - 2], Q[i - 1]), c = vid(Q[i], Q[i + 1]), L = hypot(Q[i] - Q[i - 2], Q[i + 1] - Q[i - 1]);
        if (a === c) continue;
        if (r.flags & RFLAG_BRIDGE) { deck.add(a); deck.add(c); continue; }
        for (const [p, q] of ow ? [[a, c]] : [[a, c], [c, a]]) { const s = { a: p, b: q, L, w: r.w, c: r.c, ow: !!ow, ux: (P[q][0] - P[p][0]) / L, uz: (P[q][1] - P[p][1]) / L, on: 0 }; out[p].push(s); inn[q].push(s); }
      }
    }
  }
  const vg = new Map(); P.forEach((p, i) => push(vg, key(floor(p[0] / CG), floor(p[1] / CG)), i));
  const nearV = (x, z, r) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of vg.get(key(floor(x / CG) + i, floor(z / CG) + j)) || []) { const d = hypot(P[v][0] - x, P[v][1] - z); if (d < r) o.push([v, d]); } return o; };
  // 이미 간선이 그 방향으로 달리는 청크 선분
  const eg = new Map();
  const lay = (p, id) => { for (let i = 0; i + 3 < p.length; i += 2) { const s = [p[i], p[i + 1], p[i + 2], p[i + 3], id]; for (let a = floor((min(s[0], s[2]) - 4) / CG); a <= floor((max(s[0], s[2]) + 4) / CG); a++) for (let b = floor((min(s[1], s[3]) - 4) / CG); b <= floor((max(s[1], s[3]) + 4) / CG); b++) push(eg, key(a, b), s); } };
  for (const e of edges) if (!e.dead && !e.ys) lay(e.pts, e.id);
  const covered = s => {
    const x = (P[s.a][0] + P[s.b][0]) / 2, z = (P[s.a][1] + P[s.b][1]) / 2;
    for (const q of eg.get(key(floor(x / CG), floor(z / CG))) || []) {
      const dx = q[2] - q[0], dz = q[3] - q[1], l = hypot(dx, dz) || 1;
      if ((dx * s.ux + dz * s.uz) / l < .94) continue;
      const t = max(0, min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / l / l));
      if (hypot(q[0] + dx * t - x, q[1] + dz * t - z) < 4) return true;
    }
    return false;
  };
  // 교차점: 나가는 길과 들어오는 길
  const into = nodes.map(() => []); for (const e of edges) if (!e.dead && e.v >= 0) into[e.v].push(e);
  const onward = n => nodes[n][3].map(i => edges[i]).filter(e => !e.dead);
  const ng = new Map(), addN = (x, z, o, i, id) => push(ng, key(floor(x / CG), floor(z / CG)), { x, z, o, i, id });
  nodes.forEach((n, id) => { if (!n.ring && !n.routed) addN(n[0], n[1], onward(id).map(e => [e.dx0, e.dz0, e.v]), into[id].map(e => [e.dx1, e.dz1, e.u]), id); });
  const nearN = (x, z) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of ng.get(key(floor(x / CG) + i, floor(z / CG) + j)) || []) if (hypot(n.x - x, n.z - z) < REACH) o.push(n); return o; };
  const busy = new Set(); for (const r of roads) if (r[0] <= 4) for (let i = 2; i + 1 < r.length; i += 2) busy.add(k4(r[i], r[i + 1]));

  // back: 들어오는 길을 찾아 거꾸로 걷는다
  function walk(x, z, hx, hz, from, avoid, back) {
    const best = new Map(), Q = []; let deckly = false;
    const add = (v, d, lap, ux, uz, prev, s) => { const k = v, b = best.get(k); if (b != null && b <= d) return; best.set(k, d); let i = Q.length; Q.push(null); while (i && Q[i - 1].d < d) { Q[i] = Q[i - 1]; i--; } Q[i] = { v, d, lap, ux, uz, prev, s }; };
    for (const [v, d] of nearV(x, z, START)) { if (deck.has(v)) deckly = true; add(v, d, 0, hx, hz, null, null); }
    while (Q.length) {
      const q = Q.pop(); if (best.get(q.v) < q.d) continue;
      if (q.s) for (const n of nearN(P[q.v][0], P[q.v][1])) {
        if (n.id === from || n.id === avoid) continue;
        if ((back ? n.i : n.o).some(([dx, dz, to]) => to !== from && dx * q.ux + dz * q.uz > -.3)) return { q, n };
      }
      for (const s of (back ? inn : out)[q.v]) {
        const dot = s.ux * q.ux + s.uz * q.uz; if (dot < (q.s ? -.2 : -.1)) continue;
        const d = q.d + s.L + (1 - dot) * 12, lap = q.lap + (covered(s) ? s.L : 0);
        if (d > WALK || lap > LAP) continue;
        add(back ? s.a : s.b, d, lap, s.ux, s.uz, q, s);
      }
    }
    return deckly ? 1 : 0;
  }
  const lines = [], ow = [], st = { ends: 0, starts: 0, joined: 0, deck: 0, none: 0, km: 0 };
  function lay2(x, z, r, back) {
    const S = []; for (let q = r.q; q.s; q = q.prev) S.push(q.s); if (!back) S.reverse();
    // 40 m마다, 굽은 곳은 꺾임마다 한 점(지도 도로선과 같은 밀도). 기존 선의 꼭짓점 칸(4 m)은 비켜 간다: 겹치면 그 선이 새로 잘린다
    const A = back ? [r.n.x, r.n.z] : [x, z], B = back ? [x, z] : [r.n.x, r.n.z], L = [...A]; let lx = A[0], lz = A[1], k = 0, wl = 0, one = 0; const cl = [0, 0, 0, 0];
    S.forEach((s, i) => {
      k += s.L; wl += s.L * s.w; cl[s.c] += s.L; if (s.ow) one += s.L;
      const n = S[i + 1]; if (!n) return;
      const [px, pz] = P[s.b], d = hypot(px - lx, pz - lz);
      if (hypot(px - B[0], pz - B[1]) < 6 || !(d >= 40 || d > 6 && s.ux * n.ux + s.uz * n.uz < .99 || d > 6 && hypot(lx + (B[0] - lx) * .5 - px, lz + (B[1] - lz) * .5 - pz) < 0)) return;
      for (const [ax, az] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = round(px) + ax, Z = round(pz) + az; if (!busy.has(k4(X, Z))) { L.push(X, Z); lx = X; lz = Z; break; } }
    });
    L.push(...B);
    if (hypot(L[2] - L[0], L[3] - L[1]) < 1 || k < 4 && L.length < 6 && hypot(B[0] - A[0], B[1] - A[1]) < 7) return false;
    lines.push([cl.indexOf(max(...cl)), round(wl / k * 10) / 10, ...L]); ow.push('1'); st.km += k / 1000; st.joined++;
    lay(L, -1); for (let i = 2; i + 3 < L.length; i += 2) { busy.add(k4(L[i], L[i + 1])); const a = hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]) || 1, b = hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]) || 1; addN(L[i], L[i + 1], [[(L[i + 2] - L[i]) / a, (L[i + 3] - L[i + 1]) / a, -2]], [[(L[i] - L[i - 2]) / b, (L[i + 1] - L[i - 1]) / b, -2]], -3 - lines.length); }
    return true;
  }
  const big = e => !e.dead && e.c <= 3 && !e.ys && !e.kr && !e.ring && !e.bridge && e.u >= 0 && e.v >= 0;
  const list = { end: [], start: [], none: [] };
  for (const e of edges) if (big(e) && !onward(e.v).some(o => o.v !== e.u)) {
    st.ends++; const n = nodes[e.v], r = walk(n[0], n[1], e.dx1, e.dz1, e.v, e.u, false);
    if (r?.q && lay2(n[0], n[1], r, false)) { list.end.push([e, r]); nodes[e.v].joined = 1; } else if (r === 1) st.deck++; else { st.none++; list.none.push(e); }
  }
  for (const e of edges) if (big(e) && !into[e.u].some(i => i.u !== e.v)) {
    if (ng.get(key(floor(nodes[e.u][0] / CG), floor(nodes[e.u][1] / CG)))?.some(q => q.id < -2 && hypot(q.x - nodes[e.u][0], q.z - nodes[e.u][1]) < 1)) continue;
    if (lines.some(l => hypot(l.at(-2) - nodes[e.u][0], l.at(-1) - nodes[e.u][1]) < 7)) continue; // 위에서 이미 이어졌다
    st.starts++; const n = nodes[e.u], r = walk(n[0], n[1], e.dx0, e.dz0, e.u, e.v, true);
    if (r?.q && lay2(n[0], n[1], r, true)) list.start.push([e, r]); else if (r === 1) st.deck++; else st.none++;
  }
  return { lines, ow: ow.join(''), st, list };
}
