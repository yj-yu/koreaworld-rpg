// 부산, 울산, 경남 변환기들이 같이 쓰는 함수
// Helpers shared by the Busan, Ulsan and Gyeongnam converters
import fs from 'node:fs';
import zlib from 'node:zlib';
import { xz } from '../../lib/korea-cells.mjs';
import { clean, key, minutes, nationalStops } from '../lib.mjs';

export const dist = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 90.5e3);
export const clock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
export const source = (pk, name, date, use) => ({ name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${pk}/fileData.do`, date, for: use });
/** 표 프로그램이 날짜로 바꿔 버린 노선 번호를 되돌린다: 'Jan-32' → '32-1', '01월 23일' → '23-1' */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function routeNo(v) {
  const s = clean(v).replace(/^'/, '').replace(/번$/, ''); let m = /^([A-Z][a-z]{2})-(\d+)$/.exec(s); if (m) return `${+m[2]}-${MON.indexOf(m[1]) + 1}`;
  m = /^(\d+)-([A-Z][a-z]{2})$/.exec(s); if (m) return `${MON.indexOf(m[2]) + 1}-${+m[1]}`;
  m = /^(\d+)월 (\d+)일$/.exec(s); return m ? `${+m[2]}-${+m[1]}` : s;
}
/** 출발 시각 목록 → 형식에 맞는 값. 자정 뒤 출발은 24시를 넘겨 적는다 */
export function times(list) {
  const L = [...new Set(list.map(t => { const m = minutes(t); return m < 180 ? m + 1440 : m; }))].sort((a, b) => a - b).map(clock);
  return !L.length ? ['06:00', '06:00', 0] : L.length > 3 ? L : [L[0], L.at(-1), L.length];
}
/** 갔다가 돌아오는 노선이면 돌아서는 자리(출발지에서 가장 먼 정류장), 아니면 0 */
export function turnOf(L, name) {
  if (L.length < 4 || dist(L[0], L.at(-1)) > 1500) return 0;
  const mid = name && L.findIndex((s, i) => i > L.length * .2 && i < L.length * .85 && (key(s.name).includes(key(name)) || key(name).includes(key(s.name)))); if (mid > 0) return mid;
  let t = 0; for (let i = 1; i < L.length - 1; i++) if (dist(L[0], L[i]) > dist(L[0], L[t])) t = i; return t;
}
/** 잇달아 같은 정류장이 나오면 하나만 남긴다 */
export const noRepeat = L => L.filter((s, i) => !i || s.id !== L[i - 1].id);
/** 노선의 정류장 가운데 자리를 모르는 것({ name })을 앞뒤 정류장에서 가까운 같은 이름의 전국 정류장으로 바꾼다. 못 찾으면 lost에 적고 뺀다 */
export function locate(L, lost, far = 4000) {
  const all = nationalStops();
  return noRepeat(L.map((s, i) => {
    if (s.lat) return s;
    const near = [...L.slice(0, i).reverse(), ...L.slice(i + 1)].find(q => q.lat), k = key(s.name);
    const a = L.slice(0, i).findLast(q => q.lat), b = L.slice(i + 1).find(q => q.lat), d = q => (a ? dist(a, q) : 0) + (b ? dist(b, q) : 0);
    const hit = near && all.filter(q => key(q.name) === k && dist(near, q) < far).sort((x, y) => d(x) - d(y))[0];
    if (!hit) lost.set(s.name, (lost.get(s.name) || 0) + 1);
    return hit;
  }).filter(Boolean));
}
export const report = lost => lost.size && console.log('자리를 모르는 정류장', lost.size, [...lost.keys()].slice(0, 40).join(', '));
let names;
/** 부산, 울산, 경남의 정류장을 비교용 이름으로 묶은 것 */
export function byName() {
  if (names) return names; names = new Map();
  for (const s of nationalStops()) if (/^(부산|울산|경상남도|거제|거창|남해|밀양|사천|산청|의령|진주|창녕|창원|통영|하동|함안|함양|합천)/.test(s.city)) { const k = key(s.name); if (k) names.set(k, [...names.get(k) || [], s]); }
  return names;
}
/** 이름만 있는 정류장 차례 → 자리. 같은 이름의 정류장들 가운데 이은 거리가 가장 짧은 짝을 고르고, 길 건너 짝끼리는 가는 방향의 오른쪽 것을 쓴다 */
export function matchNames(list, lost = new Map(), { far = 13000, only } = {}) {
  const N = byName(), C = [];
  for (const n of list) {
    let c = []; for (const k of [clean(n), clean(n).replace('주민센터', '행정복지센터'), clean(n).replace(/([읍면동])사무소$/, '$1행정복지센터'), ...clean(n).split(/[.,]/)].map(key)) if (k.length > 1 && !c.length) c = N.get(k) || N.get(k.replace(/(입구|앞|종점|기점|정문)$/, '')) || N.get(k + '앞') || N.get(k + '입구') || [];
    if (only) { c = c.filter(only); const k = key(n).replace(/(입구|마을|종점|마을회관)$/, ''); if (!c.length && k.length > 1) c = [...N].filter(([q]) => q.startsWith(k) && q.length <= k.length + 5).flatMap(v => v[1]).filter(only); }
    if (c.length) C.push(c); else lost.set(n, (lost.get(n) || 0) + 1);
  }
  if (C.length < 2) return [];
  // 앞뒤 어느 쪽과도 멀리 떨어진 이름은 다른 고장의 같은 이름이라 건너뛸 수 있게 벌점으로 둔다
  let cost = C[0].map(() => 0); const back = [];
  for (let i = 1; i < C.length; i++) {
    const nb = [], nc = C[i].map(s => { let b = Infinity, w = 0; C[i - 1].forEach((p, j) => { const d = dist(p, s), v = cost[j] + d + (p.id === s.id ? 400 : 0) + (d > far ? 5e4 : 0); if (v < b) { b = v; w = j; } }); nb.push(w); return b; });
    back.push(nb); cost = nc;
  }
  let j = cost.indexOf(Math.min(...cost)); const L = [C.at(-1)[j]]; for (let i = C.length - 1; i > 0; i--) { j = back[i - 1][j]; L.push(C[i - 1][j]); } L.reverse();
  // 그 노선의 자리가 아닌 다른 고장의 같은 이름: 들르면 5 km 넘게 돌아가는 곳은 뺀다
  let q = L.map((s, i) => [s, C[i]]);
  for (let again = true; again && q.length > 2;) {
    again = false;
    q = q.filter(([s], i) => { const a = q[i - 1]?.[0], b = q[i + 1]?.[0], out = a && b ? dist(a, s) + dist(s, b) - dist(a, b) > 5000 && dist(a, s) > 1.2 * dist(a, b) : dist(s, (a || b)) > far; if (out && !again) { again = true; lost.set(s.name, (lost.get(s.name) || 0) + 1); return false; } return true; });
  }
  // 그래도 한 번에 far보다 멀리 뛰면 이름이 겹친 다른 고장이다. 가장 긴 토막만 남긴다
  const parts = [[]]; q.forEach((v, i) => { if (i && dist(q[i - 1][0], v[0]) > far) parts.push([]); parts.at(-1).push(v); }); q = parts.sort((a, b) => b.length - a.length)[0];
  return noRepeat(rightSide(q.map(v => v[0]), q.map(v => v[1])));
}
/** 길 건너 짝(90 m 안의 같은 이름) 가운데 가는 방향의 오른쪽 정류장으로 바꾼다 */
export function rightSide(L, C = L.map(s => byName().get(key(s.name)) || [s])) {
  return L.map((s, i) => {
    const a = L[i - 1] || s, b = L[i + 1] || s, dx = (b.lon - a.lon) * 90.5, dy = (b.lat - a.lat) * 111; if (Math.hypot(dx, dy) < .05) return s;
    const side = q => ((q.lon - s.lon) * 90.5 * dy - (q.lat - s.lat) * 111 * dx) / Math.hypot(dx, dy);
    return C[i].filter(q => dist(q, s) < 90).sort((p, q) => side(q) - side(p))[0] || s;
  });
}
const LONG = [[/\bTR\b|TR$|Tr$/i, '터미널'], [/([가-힣])A(?=[\s(]|$)/, '$1아파트'], [/([가-힣])R$/, '$1로터리'], [/UNI/, '유앤아이'], [/(면|읍|동)(사무소|주민센터)$/, '$1행정복지센터'], [/면소$/, '면행정복지센터']];
/** 경유지 이름을 정류장으로: 정확히 같은 이름, 앞이 같은 이름, 들어 있는 이름 차례로 벌점을 두고 전체 거리가 가장 짧은 짝을 고른다. 못 찾거나 멀리 도는 이름은 miss에 */
export function resolve(names, list, { cap = 9000, miss = [] } = {}) {
  const C = [];
  for (const raw of names) {
    let n = clean(raw).replace(/\(.*?\)/g, ''); if (!list.some(s => key(s.name) === key(n))) for (const [a, b] of LONG) n = n.replace(a, b);
    const k = key(n).replace(/(행|방면)$/, ''); if (k.length < 2) continue;
    const c = []; for (const s of list) { const q = key(s.name); const p = q === k ? 0 : q.startsWith(k) ? 500 : k.length > 2 && q.includes(k) ? 900 : k.length > 3 && q.length > 2 && k.startsWith(q) ? 1200 : -1; if (p >= 0) c.push([s, p]); }
    if (c.length) C.push([raw, c]); else miss.push(raw);
  }
  for (;;) {
    if (C.length < 2) return C.map(c => c[1][0][0]);
    let cost = C[0][1].map(c => c[1]); const back = [];
    for (let i = 1; i < C.length; i++) { const nb = []; cost = C[i][1].map(([s, p]) => { let b = Infinity, w = 0; C[i - 1][1].forEach(([q], j) => { const v = cost[j] + dist(q, s); if (v < b) { b = v; w = j; } }); nb.push(w); return b + p; }); back.push(nb); }
    let j = cost.indexOf(Math.min(...cost)); const L = [C.at(-1)[1][j][0]]; for (let i = C.length - 1; i > 0; i--) { j = back[i - 1][j]; L.push(C[i - 1][1][j][0]); } L.reverse();
    // 가장 크게 돌아가게 하는 경유지는 같은 이름의 다른 곳으로 보고 뺀다(기점과 종점은 두고)
    let w = -1, m = cap; for (let i = 1; i < L.length - 1; i++) { const d = dist(L[i - 1], L[i]) + dist(L[i], L[i + 1]) - dist(L[i - 1], L[i + 1]); if (d > m) { m = d; w = i; } }
    if (w < 0) return noRepeat(L); miss.push(C[w][0]); C.splice(w, 1);
  }
}
/** 경유지 정류장 사이를 길로 채운다. round면 같은 길로 돌아오는 정류장까지. { stops, turn, km, miss } */
export function along(fill, graph, list, via, round = true) {
  const V = noRepeat(via); if (V.length < 2) return null;
  // 큰길과 이어지지 않은 구내 길에 붙은 정류장은 옆 정류장(900 m 안)을 거쳐 큰길로 나간다
  const go1 = (a, b) => graph.route(xz(a.lon, a.lat), xz(b.lon, b.lat)), beside = s => list.filter(q => q !== s && dist(q, s) < 900).sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 14);
  for (let i = 1; i < V.length; i++) { if (go1(V[i - 1], V[i])) continue; const b = beside(V[i]).find(q => go1(V[i - 1], q)); if (b) { V.splice(i, 0, b); i++; continue; } const a = beside(V[i - 1]).find(q => go1(q, V[i])); if (a) { V.splice(i, 0, a); i++; } }
  const a = fill(graph, V, list), go = noRepeat(a.stops); if (!round) return { stops: go, turn: 0, km: a.km, miss: a.miss };
  const b = fill(graph, [...V].reverse(), list), back = noRepeat(b.stops).slice(1);
  return { stops: noRepeat([...go, ...back]), turn: go.length - 1, km: +(a.km + b.km).toFixed(1), miss: [...a.miss, ...b.miss] };
}
/**
 * 차례를 모르는 정류장 묶음(노선별 정류장 목록)을 다니는 차례로: 길 건너 짝을 한 곳으로 묶어 A에서 B까지 가장 짧은 길로 잇고, 갈 때와 올 때 오른쪽 정류장을 나눈다.
 * 부산 노선 157개의 정류장을 섞어 다시 이어 보니 실제로 잇달은 두 정류장의 78 %(가운뎃값)가 세 칸 안에 그대로 이어졌다
 */
export function orderSet(S, A, B) {
  const G = []; for (const s of [...S].sort((a, b) => key(a.name) < key(b.name) ? -1 : 1)) { const g = G.find(g => g.k === key(s.name) && g.s.some(q => dist(q, s) < 220)); if (g) g.s.push(s); else G.push({ k: key(s.name), s: [s] }); }
  for (const g of G) { g.lat = g.s.reduce((a, q) => a + q.lat, 0) / g.s.length; g.lon = g.s.reduce((a, q) => a + q.lon, 0) / g.s.length; }
  const n = G.length; if (n < 3) return null;
  const near = q => G.reduce((a, g, i) => dist(g, q) < dist(G[a], q) ? i : a, 0), D = G.map(a => G.map(b => dist(a, b) ** 1.15));
  let s = A ? near(A) : 0, e = B ? near(B) : -1;
  if (!A || e < 0 || e === s) { const far = i => D[i].indexOf(Math.max(...D[i])); if (!A) s = far(far(0)); if (e < 0 || e === s) e = far(s); }
  // 가장 싸게 끼워 넣기, 그다음 뒤집기와 옮기기로 다듬는다
  let P = [s, e]; const left = new Set(G.keys()); left.delete(s); left.delete(e);
  while (left.size) { let b = Infinity, w, at; for (const c of left) for (let i = 1; i < P.length; i++) { const d = D[P[i - 1]][c] + D[c][P[i]] - D[P[i - 1]][P[i]]; if (d < b) { b = d; w = c; at = i; } } P.splice(at, 0, w); left.delete(w); }
  for (let better = true, r = 0; better && r < 60; r++) {
    better = false;
    for (let i = 1; i < n - 2; i++) for (let j = i + 1; j < n - 1; j++) if (D[P[i - 1]][P[j]] + D[P[i]][P[j + 1]] < D[P[i - 1]][P[i]] + D[P[j]][P[j + 1]] - 1e-6) { P = [...P.slice(0, i), ...P.slice(i, j + 1).reverse(), ...P.slice(j + 1)]; better = true; }
    for (let L = 1; L <= 3; L++) for (let i = 1; i + L < n; i++) { const seg = P.slice(i, i + L), rest = [...P.slice(0, i), ...P.slice(i + L)], cut = D[P[i - 1]][P[i]] + D[P[i + L - 1]][P[i + L]] - D[P[i - 1]][P[i + L]]; let b = cut - 1e-6, at = -1, rev = false;
      for (let j = 1; j < rest.length; j++) for (const v of [false, true]) { const x = v ? seg.at(-1) : seg[0], y = v ? seg[0] : seg.at(-1), d = D[rest[j - 1]][x] + D[y][rest[j]] - D[rest[j - 1]][rest[j]]; if (d < b) { b = d; at = j; rev = v; } }
      if (at > 0) { rest.splice(at, 0, ...(rev ? seg.reverse() : seg)); P = rest; better = true; } }
  }
  const go = [], back = [];
  P.forEach((g, i) => {
    const a = G[P[i - 1] ?? g], b = G[P[i + 1] ?? g], dx = (b.lon - a.lon) * 90.5, dy = (b.lat - a.lat) * 111, side = q => (q.lon - a.lon) * 90.5 * dy - (q.lat - a.lat) * 111 * dx, L = [...G[g].s].sort((p, q) => side(q) - side(p));
    if (i === 0 || i === n - 1) { go.push(L[0]); if (L.length > 1) back.push(L.at(-1)); }
    else if (L.length > 1) { go.push(L[0]); back.push(L.at(-1)); } else (side(L[0]) >= 0 ? go : back).push(L[0]);
  });
  return { stops: noRepeat([...go, ...back.reverse(), ...(back[0] === go[0] || dist((back.at(-1) || go[0]), go[0]) < 1 ? [] : [go[0]])]), turn: go.length - 1 };
}
/** 요일별 [첫차, 막차, 횟수] 여럿을 하나로 */
export const merge = L => { const V = L.filter(v => v && v[2] > 0); if (!V.length) return null; const a = Math.min(...V.map(v => minutes(v[0]))), b = Math.max(...V.map(v => minutes(v[1]))); return [clock(a), clock(b), V.reduce((s, v) => s + v[2], 0)]; };
/** 한 곳만 크게(m) 돌아가게 하는 정류장을 뺀다: 이름이 겹친 다른 동네 */
export function trim(L, m = 5000) {
  for (let q = [...L]; ;) { let w = -1, b = m; for (let i = 1; i < q.length - 1; i++) { const d = dist(q[i - 1], q[i]) + dist(q[i], q[i + 1]) - dist(q[i - 1], q[i + 1]); if (d > b) { b = d; w = i; } } if (w < 0) return noRepeat(q); q.splice(w, 1); }
}
/** xlsx의 시트마다 [이름, 줄 목록]. 표 프로그램 없이 읽는다 */
export function readXlsx(file) {
  const b = fs.readFileSync(file), F = new Map(); let p = b.lastIndexOf(Buffer.from('PK\x05\x06')), n = b.readUInt16LE(p + 10); p = b.readUInt32LE(p + 16);
  for (; n--;) { const m = b.readUInt16LE(p + 10), len = b.readUInt32LE(p + 20), k = b.readUInt16LE(p + 28), o = b.readUInt32LE(p + 42), at = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28), d = b.subarray(at, at + len); F.set(b.toString('utf8', p + 46, p + 46 + k), () => (m ? zlib.inflateRawSync(d) : d).toString('utf8')); p += 46 + k + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  const un = s => s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const S = [...(F.get('xl/sharedStrings.xml')?.() || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => un(m[1])), rel = new Map([...F.get('xl/_rels/workbook.xml.rels')().matchAll(/<Relationship [^>]*>/g)].map(([t]) => [/Id="([^"]*)/.exec(t)[1], /Target="\/?(?:xl\/)?([^"]*)/.exec(t)[1]]));
  return [...F.get('xl/workbook.xml')().matchAll(/<sheet [^>]*>/g)].map(([t]) => [un(/name="([^"]*)/.exec(t)[1]), [...F.get('xl/' + rel.get(/r:id="([^"]*)/.exec(t)[1]))().matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(m => { const r = []; for (const c of (m[1] || '').matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const col = [.../r="([A-Z]+)/.exec(c[1])[1]].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1, v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1]; r[col] = /t="s"/.test(c[1]) ? S[+v] : v != null ? un(v) : un(c[2] || ''); } return r; })]);
}
