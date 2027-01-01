// 교통 그래프에 동네 간선(청크 도로선 c3, OSM tertiary)을 붙인다: public/data/side-roads.json
// ({ roads: mapRoads와 같은 [등급, 폭, x0, z0, ...] 줄, ow: 줄마다 일방 표시 '1' 선 방향, '0' 양방향 }).
// src/lazy-entry.js가 manifest.mapRoads, tunnel-roads, road-links 뒤에 붙인다(앞쪽 선 번호와 그 번호로 매긴 자료는 그대로).
// manifest.mapRoads는 c0~c2뿐이라 정밀도로지도의 좌회전 포켓 17곳 가운데 15곳이 그래프에 없는 길로 꺾였다.
// 선의 모양과 폭, 일방 표시는 그려진 청크 도로선(OSM ODbL) 그대로다. 간선도로와 만나는 끝은 이미 있는 교차점(두 선이 꼭짓점을
// 함께 쓰는 자리나 선 끝)으로 12 m 안에서 옮겨 붙여, 기존 간선을 새로 자르지 않는다(간선 번호, deckKey 유지). 붙을 데가 없는
// 막다른 가지는 차가 길 끝에서 되돌지 않도록 반복해서 잘라 낸다(실제 막다른 길도 빠짐, 단순화).
// Usage: node scripts/build-side-roads.mjs [--check]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { RFLAG_ONEWAY, RFLAG_BRIDGE } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/data/side-roads.json');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const tun = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/tunnel-roads.json'), 'utf8'));
const lk = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/road-links.json'), 'utf8'));
const base = man.mapRoads.concat(tun, lk.roads);
const SNAP = 12, key = (i, j) => i * 100003 + j;
const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

// 기존 그래프 교차점: buildRoadGraph와 같이 4 m 칸을 두 선 넘게 지나는 꼭짓점과 선 끝.
const touch = new Map(), k4 = (x, z) => key(Math.round(x / 4), Math.round(z / 4));
for (const r of base) if (r[0] <= 4 && r.length >= 6) { const s = new Set(); for (let i = 2; i + 1 < r.length; i += 2) s.add(k4(r[i], r[i + 1])); for (const k of s) touch.set(k, (touch.get(k) || 0) + 1); }
const nodeG = new Map(), NG = 20;
for (const r of base) if (r[0] <= 4 && r.length >= 6) for (let i = 2; i + 1 < r.length; i += 2) {
  if (i !== 2 && i !== r.length - 2 && (touch.get(k4(r[i], r[i + 1])) || 0) < 2) continue;
  push(nodeG, key(Math.floor(r[i] / NG), Math.floor(r[i + 1] / NG)), [r[i], r[i + 1]]);
}
const nearNode = (x, z) => {
  let hit = null, hd = SNAP;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of nodeG.get(key(Math.floor(x / NG) + i, Math.floor(z / NG) + j)) || []) {
    const d = Math.hypot(p[0] - x, p[1] - z); if (d < hd) { hd = d; hit = p; }
  }
  return hit;
};
// 간선 청크 차도(c <= 2) 선분: 동네길 끝이 간선 차도 위에 있는지 본다.
const artG = new Map(), AG = 25;
const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };

const ways = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/chunks')).sort()) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const raw = fs.readFileSync(path.join(ROOT, 'public/chunks', f));
  for (const r of decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)).roads) {
    if (r.c <= 2) {
      for (let i = 2; i + 1 < r.pts.length; i += 2) {
        const s = [r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], r.w];
        for (let gi = Math.floor(Math.min(s[0], s[2]) / AG); gi <= Math.floor(Math.max(s[0], s[2]) / AG); gi++)
          for (let gj = Math.floor(Math.min(s[1], s[3]) / AG); gj <= Math.floor(Math.max(s[1], s[3]) / AG); gj++) push(artG, key(gi, gj), s);
      }
    } else if (r.c === 3 && !(r.flags & RFLAG_BRIDGE) && r.pts.length >= 4) ways.push({ w: r.w, ow: r.flags & RFLAG_ONEWAY ? 1 : 0, pts: Array.from(r.pts, v => Math.round(v * 10) / 10) });
  }
}
const onArterial = (x, z) => { for (const s of artG.get(key(Math.floor(x / AG), Math.floor(z / AG))) || []) if (segD(x, z, s) < s[4] * 0.5 + 2) return true; return false; };

// 꼭짓점 그래프(0.5 m로 묶음). 청크 경계에서 끊긴 길은 같은 꼭짓점으로 이어진다.
const V = new Map(), verts = [];
const vid = (x, z) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); let id = V.get(k); if (id == null) { id = verts.length; V.set(k, id); verts.push({ x, z, adj: [] }); } return id; };
const segs = [];
for (const w of ways) for (let i = 2; i + 1 < w.pts.length; i += 2) {
  const a = vid(w.pts[i - 2], w.pts[i - 1]), b = vid(w.pts[i], w.pts[i + 1]);
  if (a === b) continue;
  const s = { a, b, w: w.w, ow: w.ow, dead: false };
  segs.push(s); verts[a].adj.push(s); verts[b].adj.push(s);
}
const live = v => verts[v].adj.filter(s => !s.dead);
// 간선에 붙는 끝: 간선 차도 위에 있고 12 m 안에 기존 교차점이 있는 동네길 꼭짓점. 간선을 가로지르는 동네길도 거기서 끊는다.
// 붙을 교차점이 없는 간선 위 꼭짓점은 동네길을 끊어(신호 없는 횡단 금지) 양쪽을 막다른 가지로 남긴다.
let cut = 0;
for (const [i, v] of verts.entries()) if (onArterial(v.x, v.z)) { const n = nearNode(v.x, v.z); if (n) v.snap = n; else if (live(i).length > 1) { for (const s of live(i)) s.dead = true; cut++; } }
// 붙지 않는 막다른 가지를 잘라 낸다.
let pruned = 0;
for (let changed = true; changed;) {
  changed = false;
  for (const [i, v] of verts.entries()) { const l = live(i); if (l.length === 1 && !v.snap) { l[0].dead = true; pruned++; changed = true; } }
}
// 교차점(가지 수가 2가 아닌 꼭짓점)에서 끊어 선을 만든다.
const isJ = i => live(i).length !== 2 || verts[i].snap;
const done = new Set(), roads = [], ow = [];
let km = 0, snaps = 0;
for (const s0 of segs) {
  if (s0.dead || done.has(s0)) continue;
  // 한쪽 교차점까지 거슬러 간다.
  let start = s0.a, s = s0;
  for (let guard = 0; !isJ(start) && guard < 1e5; guard++) { const o = live(start).find(t => t !== s); if (!o || o === s0) break; s = o; start = s.a === start ? s.b : s.a; }
  const chain = [start]; let cur = start, seg = s, fwd = 0, back = 0, L = 0, ws = [];
  for (let guard = 0; guard < 1e5; guard++) {
    done.add(seg);
    const nx = seg.a === cur ? seg.b : seg.a, d = Math.hypot(verts[nx].x - verts[cur].x, verts[nx].z - verts[cur].z);
    L += d; ws.push(seg.w);
    if (seg.ow) { if (seg.a === cur) fwd += d; else back += d; }
    chain.push(nx); cur = nx;
    if (isJ(cur) || cur === start) break;
    seg = live(cur).find(t => !done.has(t)); if (!seg) break;
  }
  if (L < 5) continue;
  // 40 m마다, 굽은 곳은 꺾임마다 한 점(지도 도로선과 같은 밀도), 정수 좌표. 붙는 끝은 기존 교차점으로 옮긴다.
  const P = chain.map(i => verts[i]), line = [];
  const end = (v) => v.snap ? (snaps++, v.snap) : [Math.round(v.x), Math.round(v.z)];
  line.push(...end(P[0]));
  let lx = P[0].x, lz = P[0].z, hx = 0, hz = 0;
  for (let n = 1; n < P.length - 1; n++) {
    const { x, z } = P[n], nx = P[n + 1].x, nz = P[n + 1].z, l = Math.hypot(nx - x, nz - z) || 1, tx = (nx - x) / l, tz = (nz - z) / l, d = Math.hypot(x - lx, z - lz);
    if (d >= 40 || d > 8 && (hx || hz) && hx * tx + hz * tz < 0.985) { line.push(Math.round(x), Math.round(z)); lx = x; lz = z; }
    hx = tx; hz = tz;
  }
  const e = end(P.at(-1));
  if (line.length > 2 && Math.hypot(e[0] - line.at(-2), e[1] - line.at(-1)) < 3) line.length -= 2;
  line.push(...e);
  if (line.length < 4 || Math.hypot(line[2] - line[0], line[3] - line[1]) < 1) continue;
  const o = fwd >= L * 0.75 ? '1' : back >= L * 0.75 ? '2' : '0';
  roads.push([3, Math.round(ws.sort((a, b) => a - b)[ws.length >> 1] * 10) / 10, ...line]); ow.push(o); km += L / 1000;
}
// 기존 선의 꼭짓점과 같은 4 m 칸에 놓인 새 꼭짓점은 기존 간선을 새로 자른다. 붙인 끝이 아니면 0이어야 한다.
const baseK = new Set(); for (const r of base) if (r[0] <= 4 && r.length >= 6) for (let i = 2; i + 1 < r.length; i += 2) baseK.add(k4(r[i], r[i + 1]));
const nodeK = new Set(); for (const a of nodeG.values()) for (const p of a) nodeK.add(k4(p[0], p[1]));
let clash = 0;
for (let q = roads.length - 1; q >= 0; q--) { const r = roads[q]; let bad = false; for (let i = 2; i + 1 < r.length; i += 2) { const k = k4(r[i], r[i + 1]); if (baseK.has(k) && !nodeK.has(k)) bad = true; } if (bad) { clash++; roads.splice(q, 1); ow.splice(q, 1); } }
// The short residential ring at Mangwon has a second way out through
// the underpass. Restore the branch pruned before that bore was mapped.
// Never snap a vertex in the bore to the motorway above it.
{
  const buf=fs.readFileSync(path.join(ROOT,'public/chunks/c_-15_2.bin'));
  const local=decodeChunk(Uint8Array.from(buf).buffer,true).roads;
  const points=i=>Array.from(local[i].pts,x=>Math.round(x*10)/10);
  const a=points(33).slice(-2),b=points(28).slice(0,2);
  assert.deepEqual(a,[-7207,1279.4]);
  assert.deepEqual(b,[-7143.1,1206.4]);
  assert.deepEqual(points(66).slice(-2),b);
  const x=points(22).slice(0,2),y=points(11).slice(-2).map(Math.round);
  assert.ok(roads.some(r=>r[2]===y[0] && r[3]===y[1]));
  const line=[...x];
  for(const id of [22,25,13,11]) {
    const p=points(id);
    assert.deepEqual(line.slice(-2),p.slice(0,2));
    line.push(...p.slice(2));
  }
  line.splice(-2,2,...y);
  // The .25 marker binds only these two directions to the tunnel floor.
  roads.push([3,6.25,...a,...b],[3,13.3,...line]);
  ow.push('0','0');
  for(const i of [20,27,28,26]) {
    const r=local[i];
    assert.equal(r.flags,RFLAG_ONEWAY);
    roads.push([r.c,Math.round(r.w*10)/10,...points(i)]);
    ow.push('1');
  }
  for(const p of roads.slice(-6))for(let i=4;i<p.length;i+=2)km+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/1000;
}
const json = JSON.stringify({ roads, ow: ow.join('') });
console.log(`[side-roads] ${ways.length} c3 chunk ways, ${roads.length} lines (${km.toFixed(1)} km, ${ow.filter(c => c !== '0').length} one-way), ${snaps} ends joined to existing junctions, ${pruned} dead-end segments pruned, ${cut} arterial crossings without a junction cut, ${clash} lines dropped (would split a road), ${(json.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== json) { console.error('[side-roads] public/data/side-roads.json is stale: run node scripts/build-side-roads.mjs'); process.exit(1); }
} else fs.writeFileSync(OUT, json);
