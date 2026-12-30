#!/usr/bin/env node
// 고속버스, 시외버스, 공항버스: data/bus/coach/*.json → public/bus/coach/index.json(노선)과 t_{gx}_{gz}.json(8 km 타일)
// 정류장 사이는 게임 지도의 도로에서 가장 빠른 길로 잇고(추정), 게임이 그 길을 따라가게 1.4 km쯤마다 지나는 점을 놓는다.
// 쓰는 곳과 형식: public/traffic-ext/bus-net.js. 사용: node --max-old-space-size=9000 scripts/bake-coach.mjs (5분쯤)
import fs from 'node:fs';
import path from 'node:path';
import { placeKerbs } from './bus/coach/kerbs.mjs';
import { koreaRoads } from './bus/coach/roads.mjs';
import { xz } from './lib/korea-cells.mjs';
import { minutes } from './bus/lib.mjs';
import { EST, KINDS, TILE } from '../public/traffic-ext/bus-net.js';

const ROOT = path.resolve(import.meta.dirname, '..'), SRC = path.join(ROOT, 'data/bus/coach'), OUT = path.join(ROOT, 'public/bus/coach');
const stops = new Map(), routes = [];
for (const kind of ['highway', 'intercity', 'airport']) {
  const j = JSON.parse(fs.readFileSync(path.join(SRC, kind + '.json'), 'utf8')), S = j.stops.map(([id, name, lat, lon]) => { if (!stops.has(id)) stops.set(id, { id, name, lat, lon, to: new Set(), dep: [0, 0] }); return stops.get(id); });
  for (const r of j.routes) routes.push({ ...r, kind, S: r.stops.map(i => S[i]) });
}
let t0 = Date.now(); const all = [...stops.values()], G = koreaRoads(all), log = s => console.log(`[coach] ${s} (${Math.round((Date.now() - t0) / 1000)}초)`);
for (const s of all) { const [x, z] = xz(s.lon, s.lat); s.p = G.snap(x, z) || G.snap(x, z, 1200); }
log(`길 ${G.nodes}점, 못 붙은 정류장 ${all.filter(s => !s.p).map(s => s.name).join(', ') || '없음'}`);
for (const r of routes) r.S = r.S.filter(s => s.p);
const runs = routes.filter(r => r.S.length > 1).flatMap(r => r.one ? [{ r, S: r.S, back: 0 }] : [{ r, S: r.S, back: 0 }, { r, S: [...r.S].reverse(), back: 1 }]);
for (const { S } of runs) for (let i = 1; i < S.length; i++) S[i - 1].to.add(S[i]);
// 정류장마다 길의 두 방향으로 떠나 본다. legs: '정류장|방향|정류장|방향' → { sec, m, marks }
const legs = new Map(); let n = 0;
for (const a of all) if (a.to.size) {
  const ends = [...a.to].map(b => b.p);
  for (const dir of [0, 1]) { G.from(a.p, dir, ends); for (const b of a.to) for (const end of [0, 1]) { const p = G.path(a.p, b.p, end); if (p && p.dir === dir) legs.set(`${a.id}|${dir}|${b.id}|${end}`, { sec: p.sec, m: p.m, marks: G.marks(p) }); } }
  for (const b of a.to) { const c = d => Math.min(...[0, 1].map(e => legs.get(`${a.id}|${d}|${b.id}|${e}`)?.sec ?? Infinity)); a.dep[c(1) < c(0) ? 1 : 0]++; }
  if (!(++n % 100)) log(`정류장 ${n}`);
}
// 터미널에서는 모든 버스가 한 자리에서 떠난다(가장 많은 노선이 떠나는 방향). 가운데 정류장과 종점에는 들어오는 방향 그대로 선다
// 되짚어 나와야 하는 정류장(막다른 터미널)은 돌아 나오는 값을 치르고 방향을 바꾼다. 돌려줌: 정류장마다 [들어온 방향, 나간 방향]
const TURN = 900, side = s => (s.dep[1] > s.dep[0] ? 1 : 0), dirs = ({ S }) => {
  let best = [0, 1].map(d => (d === side(S[0]) ? [0, [[d, d]]] : null));
  for (let i = 1; i < S.length; i++) {
    const into = [0, 1].map(x => [0, 1].reduce((b, e) => { const o = best[e], l = o && legs.get(`${S[i - 1].id}|${e}|${S[i].id}|${x}`); return l && (!b || o[0] + l.sec < b[0]) ? [o[0] + l.sec, o[1]] : b; }, null));
    best = [0, 1].map(d => { const a = into[d], b = into[1 - d]; return a && (!b || a[0] <= b[0] + TURN) ? [a[0], [...a[1], [d, d]]] : b ? [b[0] + TURN, [...b[1], [1 - d, d]]] : null; });
  }
  return best.filter(Boolean).sort((a, b) => a[0] - b[0])[0]?.[1]; };
const names = [], nameAt = new Map(), nm = (s, at) => { if (!nameAt.has(s)) { nameAt.set(s, names.length); names.push([s.name, Math.round(at[0]), Math.round(at[1])]); } return nameAt.get(s); };
const T = new Map(), kerb = new Map(), R = []; let lost = 0;
const tile = (x, z) => { const k = Math.floor(x / TILE) + '_' + Math.floor(z / TILE); if (!T.has(k)) T.set(k, { s: [], at: new Map(), w: new Map() }); return T.get(k); };
const day = d => { if (typeof d[2] === 'number') { const a = minutes(d[0]), b = minutes(d[1]); return [a, b < a ? b + 1440 : b, d[2]]; } const L = d.map(minutes); for (let i = 1; i < L.length; i++) if (L[i] < L[i - 1]) L[i] += 1440; return L.length > 3 ? L : L.length === 3 ? [...L, -1] : [L[0], L.at(-1), L.length]; };
const number = new Map();
for (const q of runs) {
  const D = dirs(q); if (!D) { lost++; if (process.argv.includes('--lost')) console.log('  길 없음', q.S.map(s => s.name).join(' > ')); continue; }
  const P = []; let d = 0;
  q.S.forEach((s, i) => {
    if (i) { const l = legs.get(`${q.S[i - 1].id}|${D[i - 1][1]}|${s.id}|${D[i][0]}`); for (const [k, m] of l.marks) P.push(['m' + k, G.spots[k], d + m, -1]); d += l.m; }
    const back = D[i][0], k = s.id + '|' + back; if (!kerb.has(k)) { const c = G.chains[s.p.i], [x, z, tx, tz] = G.point(s.p.i, G.pos(s.p)), f = back ? -1 : 1, o = c.h + 1.8; kerb.set(k, [x - tz * f * o, z + tx * f * o, tx * f, tz * f]); }
    P.push([k, kerb.get(k), d, nm(s, kerb.get(k))]);
  });
  const { r } = q; if (!number.has(r)) { number.set(r, R.length); const est = r.est.reduce((a, k) => a | EST[k], 0); R.push([r.no, KINDS.indexOf(r.kind), r.S.map(s => nm(s)), est, day(r.wd), Math.round(d / 1000)]); } else { const q = R[number.get(r)]; q[5] = Math.min(q[5], Math.round(d / 1000)); } // 돌아 나오는 길이 붙은 쪽 말고 짧은 쪽을 길이로 적는다
  const rid = number.get(r) * 2 + q.back; let cur = null, run = null; const shut = () => { if (!run) return; const k = run.ix.join(); if (!cur.w.has(k)) cur.w.set(k, [run.ix, []]); cur.w.get(k)[1].push(rid, run.i, Math.round(run.d / 10)); };
  P.forEach(([key, [x, z, tx, tz], m, name], i) => { const t = tile(x, z); if (t !== cur) { shut(); cur = t; run = { i, d: m, ix: [] }; } if (!t.at.has(key)) { t.at.set(key, t.s.length); t.s.push([Math.round(x * 10), Math.round(z * 10), Math.round(tx * 100), Math.round(tz * 100), ...(name < 0 ? [] : [name])]); } run.ix.push(t.at.get(key)); }); shut();
}
placeKerbs(names, T);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); let bytes = 0, top = 0;
const put = (f, v) => { const s = JSON.stringify(v); bytes += s.length; top = Math.max(top, s.length); fs.writeFileSync(path.join(OUT, f), s); };
put('index.json', { t: [...T.keys()].sort(), s: names, r: R }); const size = bytes;
for (const [k, t] of T) put(`t_${k}.json`, { s: t.s, w: [...t.w.values()] });
log(`노선 ${R.length}(한 방향씩 ${runs.length - lost}), 길을 못 찾음 ${lost}, 타일 ${T.size}, ${(bytes / 1e6).toFixed(2)} MB(노선 목록 ${(size / 1e3).toFixed(0)} KB, 가장 큰 파일 ${(top / 1e3).toFixed(0)} KB)`);
