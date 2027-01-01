// 경북 시군 변환기들이 같이 쓰는 함수 (data/bus/README.md)
// Shared helpers of the Gyeongbuk converters
import { execFileSync } from 'node:child_process';
import { key, nationalStops } from '../lib.mjs';
import { fill, graphOf } from '../path.mjs';

export const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
export const dist = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 90.2e3);
export const NONE = ['06:00', '06:00', 0];
export const portal = (pk, name, date, what) => ({ name, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${pk}/fileData.do`, date, for: what });
export const STOPS = portal(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치');

/** [위도 남, 북, 경도 서, 동] 안의 정류장을 이름으로 찾는 목록. 여러 시군 파일에 겹쳐 있는 같은 자리(8 m)는 하나만 쓴다 */
export function names([s, n, w, e], first = '') {
  const M = new Map(), list = nationalStops().filter(p => p.lat > s && p.lat < n && p.lon > w && p.lon < e).sort((a, b) => b.city.includes(first) - a.city.includes(first));
  for (const p of list) { const k = key(p.name); if (!k) continue; if (!M.has(k)) M.set(k, []); if (!M.get(k).some(o => dist(o, p) < 8)) M.get(k).push(p); }
  return M;
}
/** 가는 방향의 오른쪽에 있는 짝으로 바꾼다. twins(s): 같은 이름의 정류장들 */
export function rightSide(L, twins) {
  return L.map((s, i) => {
    const a = L[i - 1] || s, b = L[i + 1] || s, vx = (b.lon - a.lon) * 90.2e3, vy = (b.lat - a.lat) * 111e3, len = Math.hypot(vx, vy); if (len < 60) return s;
    const side = p => (vx * (p.lat - s.lat) * 111e3 - vy * (p.lon - s.lon) * 90.2e3) / len; // 0보다 작으면 s보다 오른쪽
    let best = s, bd = -4; for (const t of twins(s)) if (t !== s && dist(s, t) < 90 && side(t) < bd) { best = t; bd = side(t); }
    return best;
  });
}
const flat = v => String(v).replace(/[\s()[\].,_/-]/g, ''), grams = v => { const o = new Set(); for (let i = 0; i + 1 < v.length; i++) o.add(v.slice(i, i + 2)); return o; };
const FZ = new WeakMap();
/** 글자가 조금 다른 이름 찾기: '경주역.KTX'와 '경주역(KTX)', '내일1리.윗서더리'와 '내일1리'. 두 글자씩 겹치는 비율이 0.62보다 낮으면 없다고 본다 */
export function fuzzy(n, M) {
  if (!FZ.has(M)) FZ.set(M, { list: [...M.values()].flat().map(s => ({ s, f: flat(s.name), g: grams(flat(s.name)) })), done: new Map() });
  const { list, done } = FZ.get(M); if (done.has(n)) return done.get(n);
  const f = flat(n), g = grams(f), t = n.split(/[.,()/]/).map(flat).filter(v => v.length > 2); let best = .62, hit = [];
  if (f.length > 1) for (const e of list) {
    let c = 0; for (const x of g) if (e.g.has(x)) c++;
    const v = e.f === f ? 2 : Math.max(2 * c / (g.size + e.g.size || 1), t.includes(e.f) ? .75 : 0);
    // 숫자가 다르면 다른 마을이다: 신당1리와 신당2리
    if (v < best || (f.match(/\d+/g) || []).join() !== (e.f.match(/\d+/g) || []).join() && v < .75) continue;
    if (v > best + 1e-9) hit = []; best = v; hit.push(e.s);
  }
  const o = hit.length ? hit : null; done.set(n, o); return o;
}
/** 이름을 차례대로 적은 노선을 정류장으로. 같은 이름이 여럿이면 전체 길이가 가장 짧아지는 쪽을 고르고, 가는 방향의 오른쪽 짝을 쓴다. { stops, lost, at: 이름마다의 자리(없으면 -1) } */
export function chain(list, M, { alias = {}, loose = false, near = true, home = null } = {}) {
  const lost = [], C = [], at = [];
  const find = (n, M, near) => {
    const k = key(n), c = M.get(k); if (c) return c;
    if (loose && k.length > 1) { const q = [...M.keys()].filter(o => o.includes(k)).sort((a, b) => a.length - b.length); if (q.length) return q.filter(o => o.length <= q[0].length + 2).flatMap(o => M.get(o)); }
    return near ? fuzzy(n, M) : null;
  };
  for (const n of list) {
    // home: 같은 이름이 여러 시군에 있으면 그 시군 것부터 찾는다
    const v = alias[n] ?? n, c = home && find(v, home) || find(v, M) || near && (home && find(v, home, true) || find(v, M, true));
    if (!c) { lost.push(n); at.push(-1); continue; }
    at.push(C.length); C.push(c);
  }
  if (!C.length) return { stops: [], lost, at };
  let cost = C[0].map(() => 0); const from = [];
  for (let i = 1; i < C.length; i++) { const f = [], next = C[i].map((s, j) => { let b = Infinity; C[i - 1].forEach((p, q) => { const d = cost[q] + dist(p, s) + (p === s ? 150 : 0); if (d < b) { b = d; f[j] = q; } }); return b; }); from.push(f); cost = next; }
  let j = cost.indexOf(Math.min(...cost)); const out = [C.at(-1)[j]]; for (let i = from.length - 1; i >= 0; i--) { j = from[i][j]; out.push(C[i][j]); }
  return { stops: rightSide(out.reverse(), s => M.get(key(s.name)) || []), lost, at };
}
/** 잇달아 같은 정류장을 빼고, max(m)보다 멀리 튄 정류장 하나를 뺀다 */
export function tidy(L, max = 6000) {
  let o = L.filter((s, i) => !i || s.id !== L[i - 1].id);
  for (let go = true; go;) { go = false; for (let i = 0; i < o.length; i++) { const a = o[i - 1], b = o[i + 1], s = o[i]; if (a && b ? dist(a, s) > max && dist(s, b) > max && dist(a, b) < Math.max(max, dist(a, s) * .7) : o.length > 2 && (a || b) && dist(a || b, s) > max * 2.5) { o.splice(i, 1); go = true; break; } } }
  // 한자리의 두 이름을 오가는 되돌이(터미널과 그 앞 정류장)를 없앤다
  for (let i = 0; i + 2 < o.length; i++) if (key(o[i].name) === key(o[i + 2].name) && dist(o[i], o[i + 1]) < 200 && dist(o[i], o[i + 2]) < 200) o.splice(i, 2), i--;
  return o.filter((s, i) => !i || s.id !== o[i - 1].id);
}
/** 하루 횟수와 배차간격(분)으로 첫차와 막차를 추정한다: 농어촌은 06:30, 자주 다니는 시내는 05:50 무렵에 시작 */
export function hours(n, gap) {
  if (n <= 1) return ['08:00', '08:00', 1];
  const start = n >= 25 ? 350 : n >= 10 ? 380 : 410, span = Math.min(n >= 25 ? 1010 : n >= 10 ? 920 : 780, (n - 1) * (gap || 240));
  return [hm(start), hm(start + span), n];
}
/** xlsx의 첫 장을 줄마다 칸 배열로 (칸 자리는 그대로, 시각은 하루를 1로 하는 숫자) */
export function xlsx(f, sheet = 1) {
  const get = n => { try { return execFileSync('unzip', ['-p', f, n], { maxBuffer: 1 << 28 }).toString('utf8'); } catch { return ''; } };
  const un = v => v.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&');
  const text = x => un([...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(m => m[1]).join('')), SS = [...get('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => text(m[1]));
  return [...get(`xl/worksheets/sheet${sheet}.xml`).matchAll(/<row[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(r => {
    const o = []; for (const m of (r[1] || '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const i = [...m[1]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1, v = /<v>([^<]*)/.exec(m[3] || '')?.[1];
      o[i] = /t="s"/.test(m[2]) ? SS[+v] : /inlineStr/.test(m[2]) ? text(m[3]) : v == null ? '' : /t="str"/.test(m[2]) ? un(v) : +v;
    }
    return Array.from(o, v => v ?? '');
  });
}
const root = v => key(v).replace(/(건너편|건너|맞은편|앞|옆)$/, '').replace(/([^0-9])[12]$/, '$1');
/** 길을 따라 채운 목록에서 'OO앞'과 'OO건너'처럼 길 양쪽에 있는 짝은 가는 방향의 오른쪽 하나만 남긴다 */
export function oneSide(L) {
  const o = [...L];
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j <= i + 3 && j < o.length; j++) {
    const a = o[i], b = o[j]; if (root(a.name) !== root(b.name) || dist(a, b) > 250) continue;
    let p = o[i - 1] || a, q = o[j + 1] || b; if (dist(p, q) < 80) { p = o[i - 2] || p; q = o[j + 2] || q; }
    const vx = (q.lon - p.lon) * 90.2, vy = (q.lat - p.lat) * 111, side = s => vx * (s.lat - p.lat) * 111 - vy * (s.lon - p.lon) * 90.2;
    if (dist(p, q) < 80) continue; // 돌아 나오는 곳은 양쪽을 다 지난다
    o.splice(side(a) < side(b) ? j : i, 1); i--; break;
  }
  return o;
}
/** 경유지 이름 목록을 정류장 목록으로 바꾸는 함수를 만든다: 이름으로 찾고, 길을 따라 사이를 채우고, 길 양쪽 짝을 하나로 줄인다. 못 찾은 이름은 lost에 센다 */
export function viaFiller(BOX, city, { alias = {}, max = 15e3, gap = 9e3, extra = [] } = {}) {
  const M = names(BOX, city), list = nationalStops().filter(s => s.lat > BOX[0] && s.lat < BOX[1] && s.lon > BOX[2] && s.lon < BOX[3]), G0 = graphOf([...M.values()].flat()), pair = new Map(), lost = new Map(), memo = new Map();
  // 시의 정류장 파일에만 있는 이름: 60 m 안의 전국 정류장에 붙인다
  for (const e of extra) { e.city = city; const k = key(e.name); if (!k || M.has(k)) continue; let b = e, d = 60; for (const s of list) { const v = dist(s, e); if (v < d) { d = v; b = s; } } M.set(k, [b]); }
  // 같은 두 곳 사이의 길은 한 번만 찾는다
  const G = { ...G0, route: (a, b) => { const k = a + '|' + b; if (!pair.has(k)) pair.set(k, G0.route(a, b)); return pair.get(k); } };
  // 정류장 없이 3 km 넘게 이어지면 새 국도로 질러간 것이다. 두 곳 사이에 정류장이 늘어선 옛길이 있고 1.35배보다 길지 않으면 그리로 간다
  const bent = new Map();
  const bend = (a, b) => {
    const k = a.id + '|' + b.id; if (bent.has(k)) return bent.get(k); bent.set(k, null);
    const D = dist(a, b), base = fill(G, [a, b], list).km, C = list.filter(s => { const p = dist(a, s), q = dist(s, b); return p > 600 && q > 600 && p + q < D * 1.3; }).sort((p, q) => Math.abs(dist(a, p) - D / 2) - Math.abs(dist(a, q) - D / 2)).slice(0, 6);
    let best = null; for (const s of C) { const f = fill(G, [a, s, b], list); if (!f.miss.length && f.km < base * 1.35 && f.stops.length > (best?.length ?? 4)) best = f.stops; }
    bent.set(k, best); return best;
  };
  const mend = (L, deep = 0) => deep > 1 ? L : L.flatMap((s, i) => { const b = L[i + 1]; if (!b || dist(s, b) < 3000) return [s]; const f = bend(s, b); return f ? mend(f, deep + 1).slice(0, -1) : [s]; });
  const home = new Map(); for (const [k, L] of M) { const h = L.filter(s => s.city.includes(city)); if (h.length) home.set(k, h); }
  const run = via => {
    const k = via.join('|'); if (memo.has(k)) return memo.get(k);
    const c = chain(via, M, { alias, loose: true, home }); c.lost.forEach(n => lost.set(n, (lost.get(n) || 0) + 1));
    const V = tidy(c.stops, max), S = V.length < 2 ? [] : tidy(oneSide(mend(fill(G, V, list).stops)), gap), o = S.length < 2 ? null : S; memo.set(k, o); return o;
  };
  /** 공개된 정류장 수(want)와 크게 다르면, 잘못 짚은 경유지 하나를 뺐을 때 더 맞는지 본다. len: S에서 견줄 값을 내는 함수 */
  const fit = (via, want, len = S => S.length) => {
    let S = run(via), v = via; if (!(want > 0)) return S; const off = S => S ? Math.abs(Math.log(len(S) / want)) : 9;
    while (v.length > 2 && off(S) > .25) { let b = null, bd = off(S) - .1; for (let i = 1; i < v.length - 1; i++) { const w = v.filter((_, j) => j !== i), T = run(w); if (off(T) < bd) { bd = off(T); b = w; } } if (!b) break; v = b; S = run(v); }
    return S;
  };
  // A registry match supplies both endpoint objects, bypassing the name
  // search and its name-keyed cache. Do not bridge a missing road segment.
  const between = (a, b) => {
    const path = fill(G, [a, b], list);
    if (path.miss.length) return null;
    return tidy(oneSide(mend(path.stops)), gap);
  };
  return Object.assign(run, { fit, between, M, lost, report: () => console.log('자리를 모르는 이름', lost.size, [...lost].sort((a, b) => b[1] - a[1]).slice(0, 60).map(v => v.join(' ')).join(', ')) });
}
