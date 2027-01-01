#!/usr/bin/env node
// OpenStreetMap의 버스 노선(relation)을 받아 다니는 길로 바꾼다. 충청권 변환기들이 쓴다. 자료는 ODbL
// 받기: node scripts/bus/cities/osm-routes.mjs <relation 번호> [...]  → raw/bus/osm/r<번호>.json (저장소에 넣지 않음). 변환기를 --fetch로 부르면 그 노선들을 받는다
// Downloads OSM bus route relations (ODbL) one at a time and turns them into travelled paths.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW } from '../lib.mjs';

const DIR = path.join(RAW, 'osm'), M = (a, b) => Math.hypot((a[0] - b[0]) * 89e3, (a[1] - b[1]) * 111e3);
export async function fetchRoutes(ids) {
  fs.mkdirSync(DIR, { recursive: true });
  for (const id of ids) {
    const f = path.join(DIR, `r${id}.json`); if (fs.existsSync(f)) continue;
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 700 + 2000 * i));
      try { fs.writeFileSync(f, execFileSync('curl', ['-sSf', '-m', '60', '-A', 'bus-route-import/1.0', `https://www.openstreetmap.org/api/0.6/relation/${id}/full.json`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); break; } catch { if (i === 5) throw Error(`relation ${id}을 못 받았어요`); }
    }
  }
}
/** { id, tags, stops: [{ name, lat, lon }], ways: [{ n: [노드], one }], at: 노드 → [경도, 위도] } */
export function load(id) {
  const E = JSON.parse(fs.readFileSync(path.join(DIR, `r${id}.json`), 'utf8')).elements, N = new Map(), W = new Map(); let rel;
  for (const e of E) if (e.type === 'node') N.set(e.id, e); else if (e.type === 'way') W.set(e.id, e); else if (e.id === +id) rel = e;
  const stops = [], ways = [];
  for (const m of rel.members) {
    if (m.type === 'node') { const n = N.get(m.ref), t = n?.tags || {}; if (t.highway === 'bus_stop' || t.public_transport || /stop|platform/.test(m.role)) stops.push({ name: t.name || '', lat: n.lat, lon: n.lon }); }
    else if (m.type === 'way' && !/platform/.test(m.role)) { const w = W.get(m.ref), t = w?.tags || {}; if (w && t.highway && t.highway !== 'platform') ways.push({ n: w.nodes, one: t.oneway === '-1' ? -1 : /yes|1|true/.test(t.oneway || '') || t.junction === 'roundabout' ? 1 : 0 }); }
  }
  return { id, tags: rel.tags, stops, ways, at: n => [N.get(n).lon, N.get(n).lat] };
}
/** 차례가 섞인 노선(왕복이 한 relation): 노선에 든 길만으로 가장 먼 두 끝을 찾아 갔다가 돌아온다. from: [경도, 위도]이면 그 가까운 끝에서 떠난다. { path, turn(m), cover(왕복이 지난 길의 몫) } */
export function thereAndBack({ ways, at }, from) {
  const A = new Map(), U = new Map(), put = (G, a, b, d) => { if (!G.has(a)) G.set(a, []); G.get(a).push([b, d]); };
  let total = 0; const len = new Map();
  for (const w of ways) for (let i = 1; i < w.n.length; i++) {
    const a = w.n[i - 1], b = w.n[i], d = M(at(a), at(b)), k = a < b ? a + ',' + b : b + ',' + a;
    if (!len.has(k)) { len.set(k, d); total += d; }
    put(U, a, b, d); put(U, b, a, d);
    // 적힌 일방통행을 거슬러 가는 것은 길이 없을 때만(무겁게)
    put(A, a, b, w.one === -1 ? d * 20 : d); put(A, b, a, w.one === 1 ? d * 20 : d);
  }
  // 끊긴 조각은 60 m 안의 끝끼리 잇는다
  const ends = [...new Set(ways.flatMap(w => [w.n[0], w.n.at(-1)]))];
  for (const a of ends) for (const b of ends) if (a < b) { const d = M(at(a), at(b)); if (d < 60) { for (const G of [A, U]) { put(G, a, b, d * 3 + 1); put(G, b, a, d * 3 + 1); } } }
  const dij = (G, s) => { const D = new Map([[s, 0]]), P = new Map(), H = [[0, s]]; while (H.length) { let m = 0; for (let i = 1; i < H.length; i++) if (H[i][0] < H[m][0]) m = i; const [d, u] = H.splice(m, 1)[0]; if (d > D.get(u)) continue; for (const [v, w] of G.get(u) || []) if (d + w < (D.get(v) ?? Infinity)) { D.set(v, d + w); P.set(v, u); H.push([d + w, v]); } } return { D, P }; };
  const far = s => [...dij(U, s).D].reduce((a, b) => b[1] > a[1] ? b : a)[0];
  // 가장 큰 덩어리에서 시작한다
  let seed = ways[0].n[0], best = 0; for (const w of ways.filter((_, i) => i % 8 === 0)) { const n = dij(U, w.n[0]).D.size; if (n > best) { best = n; seed = w.n[0]; } }
  let a = far(seed), b = far(a); if (from && M(at(b), from) < M(at(a), from)) [a, b] = [b, a];
  const go = (s, t) => { const { P } = dij(A, s), o = [t]; while (o[0] !== s) { const p = P.get(o[0]); if (p === undefined) return null; o.unshift(p); } return o; };
  const x = go(a, b), y = go(b, a); if (!x || !y) return null;
  const all = [...x, ...y.slice(1)], used = new Set(); let c = 0;
  for (let i = 1; i < all.length; i++) { const p = all[i - 1], q = all[i], k = p < q ? p + ',' + q : q + ',' + p; if (!used.has(k)) { used.add(k); c += len.get(k) || 0; } }
  const L = o => o.reduce((s, n, i) => i ? s + M(at(o[i - 1]), at(n)) : 0, 0);
  return { path: all.map(at), turn: L(x), length: L(all), cover: c / total };
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await fetchRoutes(process.argv.slice(2));
