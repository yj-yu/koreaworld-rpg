// 정류장 자리가 없는 순서 자료에 자리를 붙인다: 이름이 같은 공식 정류장 가운데 앞뒤와 가장 짧게 이어지고 가는 방향의 오른쪽에 있는 것을 고른다.
// Gives coordinates to a stop order list that has names only. Used by the Gangwon converters.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { xz } from '../../lib/korea-cells.mjs';
import { DIR, clean, key, nationalStops } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';

const [X0, Z0] = xz(128, 37.5), KX = xz(129, 37.5)[0] - X0, KZ = xz(128, 38.5)[1] - Z0;
/** 띄어쓰기, 괄호, 흔한 줄임말을 맞춘 이름 */
export const plain = v => key(v).replace(/아파트|APT|\d단지$/gi, 'A').replace(/마을회관|노인회관|회관/g, '회관').replace(/초등학교/g, '초교').replace(/중학교/g, '중').replace(/고등학교/g, '고').replace(/주민센터|행정복지센터|면사무소|읍사무소/g, '사무소').replace(/종점$/, '').toLowerCase();
let osm;
/** OpenStreetMap 정류장(ODbL). 공식 목록에 없는 이름에만 쓴다 */
export const osmStops = () => (osm ||= zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'official/osm-stops.tsv.gz'))).toString('utf8').trimEnd().split('\n').map(l => { const [x, z, , , name] = l.split('\t'); return { id: `OSM${x}_${z}`, name: clean(name), x: x / 10, z: z / 10, lat: +(37.5 + (z / 10 - Z0) / KZ).toFixed(6), lon: +(128 + (x / 10 - X0) / KX).toFixed(6), osm: true }; }).filter(s => s.name));
/** lines: [[{ id, name }, ...], ...], box: [남, 서, 북, 동], alias: { 이름: 지금 이름 }. 돌려주는 값: Map(id → 정류장), 못 찾은 것은 lost */
export function place(lines, box, alias = {}) {
  const inBox = s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3], by = new Map(), add = (k, s) => { if (!by.has(k)) by.set(k, []); by.get(k).push(s); };
  const N = nationalStops().filter(inBox).map(s => { const [x, z] = xz(s.lon, s.lat); return { ...s, x, z }; });
  for (const s of N) add(plain(s.name), s);
  for (const s of osmStops().filter(inBox)) { const k = plain(s.name); if (!by.get(k)?.some(o => !o.osm && Math.hypot(o.x - s.x, o.z - s.z) < 400)) add(k, s); }
  const cand = new Map(), names = new Map(), keys = [...by.keys()];
  for (const L of lines) for (const s of L) {
    if (cand.has(s.id)) continue; names.set(s.id, s.name);
    const k = plain(alias[s.name] || s.name); let c = by.get(k);
    if (!c && k.length >= 3) c = keys.filter(q => q.length >= 3 && (q.includes(k) || k.includes(q)) && Math.min(q.length, k.length) / Math.max(q.length, k.length) > .55).flatMap(q => by.get(q));
    // 이름을 점으로 이은 정류장은 한쪽만 맞아도 된다
    if (!c?.length) c = String(s.name).split(/[.,]/).map(plain).filter(q => q.length >= 2 && by.has(q)).flatMap(q => by.get(q));
    cand.set(s.id, c || []);
  }
  const at = new Map();
  /** 한 노선을 앞에서 뒤로 훑어 가장 짧게 이어지는 후보를 고른다 */
  const pick = L => {
    const P = L.filter(s => cand.get(s.id).length); if (P.length < 2) return;
    let cost = cand.get(P[0].id).map(() => 0); const back = [];
    for (let i = 1; i < P.length; i++) {
      const A = cand.get(P[i - 1].id), B = cand.get(P[i].id), nx = [], bk = [];
      for (const b of B) { let m = Infinity, w = 0; A.forEach((a, j) => { const d = Math.hypot(a.x - b.x, a.z - b.z), c = cost[j] + d + (d > 5e3 ? d * 3 : 0); if (c < m) { m = c; w = j; } }); nx.push(m); bk.push(w); }
      cost = nx; back.push(bk);
    }
    let j = cost.indexOf(Math.min(...cost)); const ch = [];
    for (let i = P.length - 1; i >= 0; i--) { ch[i] = cand.get(P[i].id)[j]; if (i) j = back[i - 1][j]; }
    ch.forEach((c, i) => {
      const a = ch[Math.max(0, i - 1)], b = ch[Math.min(ch.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      // 길 건너 짝(60 m 안)이면 오른쪽 것 (z는 남쪽이 +)
      const near = cand.get(P[i].id).filter(q => Math.hypot(q.x - c.x, q.z - c.z) < 60), side = q => (dx * (q.z - c.z) - dz * (q.x - c.x)) / l;
      const best = near.sort((p, q) => side(q) - side(p))[0]; const m = at.get(P[i].id) || new Map(); m.set(best, (m.get(best) || 0) + 1); at.set(P[i].id, m);
    });
  };
  for (const L of lines) pick(L);
  const out = new Map(); for (const [id, m] of at) out.set(id, [...m].sort((a, b) => b[1] - a[1])[0][0]);
  // 같은 이름이 엉뚱한 곳에 하나만 있던 것: 앞뒤 모두에서 멀리 벗어나면 버린다
  for (let turn = 0; turn < 3; turn++) for (const L of lines) {
    const P = L.filter(s => out.has(s.id)), d = (a, b) => a && b ? Math.hypot(out.get(a.id).x - out.get(b.id).x, out.get(a.id).z - out.get(b.id).z) : 0;
    for (let i = 0; i < P.length; i++) { const u = d(P[i - 1], P[i]), v = d(P[i], P[i + 1]), w = d(P[i - 1], P[i + 1]); if (Math.min(u || v, v || u) > 3000 && u + v > 3 * w) { out.delete(P[i].id); break; } }
  }
  return { at: out, lost: [...names].filter(([id]) => !out.has(id)).map(([, n]) => n) };
}
/** 이름이 바뀌어 못 찾은 정류장: 앞뒤 사이의 길가에 아직 쓰지 않은 공식 정류장이 꼭 그 수만큼 있으면 차례대로 짝짓는다(추정). 짝지은 수를 돌려준다 */
export function placeBetween(lines, at, box) {
  const graph = roadGraph(box, 0), used = new Set([...at.values()].map(s => s.id)), N = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), seen = new Set(); let n = 0;
  for (const L of lines) for (let i = 1; i < L.length; i++) {
    if (at.has(L[i].id) || !at.has(L[i - 1].id)) continue;
    let j = i; while (j < L.length && !at.has(L[j].id)) j++;
    const a = L[i - 1].id, k = a + '>' + L[j]?.id; if (j >= L.length || j - i > 4 || seen.has(k)) continue; seen.add(k);
    const mid = fill(graph, [at.get(a), at.get(L[j].id)], N).stops.slice(1, -1).filter(s => !used.has(s.id));
    if (mid.length === j - i) mid.forEach((s, q) => { at.set(L[i + q].id, s); used.add(s.id); n++; });
  }
  return n;
}
