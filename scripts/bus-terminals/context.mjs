// 터미널 둘레를 저장소 안의 자료로 읽는다: 시도, 시군, 읍면동(읍면동 대표점), 그 자리에 서는 고속, 시외버스와 시내, 농어촌버스.
// 모두 거리로 맞춘 것이다. 터미널 안 승차장이 어느 노선 것인지 적힌 자료는 없다.
// What the in-repo stop and route files say around a terminal: province, county and the routes that call there.
import fs from 'node:fs';
import path from 'node:path';
import { DIR, ROOT, nationalStops } from '../bus/lib.mjs';
import { metres } from './reconcile.mjs';

/** 시도 17곳: [파일 이름, 짧은 이름]. 차례는 public/data/kr-dong-points.json의 sido와 같다 */
export const PROVINCES = [
  ['seoul', '서울'], ['busan', '부산'], ['daegu', '대구'], ['incheon', '인천'], ['gwangju', '광주'], ['daejeon', '대전'], ['ulsan', '울산'], ['sejong', '세종'], ['gyeonggi', '경기'],
  ['gangwon', '강원'], ['chungbuk', '충북'], ['chungnam', '충남'], ['jeonbuk', '전북'], ['jeonnam', '전남'], ['gyeongbuk', '경북'], ['gyeongnam', '경남'], ['jeju', '제주'],
];

const CELL = 0.02, cell = (la, lo) => Math.floor(la / CELL) + '_' + Math.floor(lo / CELL);
/** 점들을 칸에 담아 둘레를 찾는다: within(p, m) → [[거리 m, 점], ...] 가까운 차례 */
export function grid(points) {
  const G = new Map();
  for (const p of points) { const k = cell(p.lat, p.lon); G.has(k) ? G.get(k).push(p) : G.set(k, [p]); }
  return (c, m) => {
    const out = [], n = Math.ceil(m / (CELL * 88240)), ia = Math.floor(c.lat / CELL), io = Math.floor(c.lon / CELL);
    for (let a = -n; a <= n; a++) for (let o = -n; o <= n; o++) for (const p of G.get((ia + a) + '_' + (io + o)) || []) { const d = metres(c, p); if (d <= m) out.push([d, p]); }
    return out.sort((x, y) => x[0] - y[0]);
  };
}

/** 서울 밖 읍면동의 대표점 [{ lat, lon, prov, county, town }] (public/data/kr-dong-points.json, 건물이 모인 자리를 묶은 근사) */
export function dongPoints() {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/kr-dong-points.json'), 'utf8')), b = Buffer.from(j.p, 'base64'), u = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), out = [];
  if (j.sido.join() !== PROVINCES.map(p => p[1]).join()) throw new Error('kr-dong-points.json lists the provinces in another order');
  for (let i = 0; i < u.length; i += 3) { const [prov, county, town] = j.names[u[i + 2]].split('|'); out.push({ lat: u[i] / 1e4 + 33, lon: u[i + 1] / 8000 + 124, prov: +prov, county, town }); }
  return out;
}

/** 터미널이 있는 시도, 시군, 읍면동과 둘레의 공식 정류장 이름을 읽는 도구 { names(p, m), district(p) → { prov, county, town } }
 *  가장 가까운 읍면동 대표점을 따른다(경계 가까이에서는 틀릴 수 있는 근사). 대표점 자료에 서울이 없어,
 *  SEOUL m 안 공식 정류장의 절반 넘게가 서울 것이면 서울로 읽는다. 대표점이 FAR m 안에 없으면 시도를 모른다(-1) */
export function officialContext(stops = nationalStops(), dongs = dongPoints(), { SEOUL = 1000, FAR = 20000 } = {}) {
  const within = grid(stops), dong = grid(dongs);
  return {
    names: (p, m) => within(p, m).map(([, s]) => s.name),
    district(p) {
      const N = within(p, SEOUL);
      if (N.length && N.filter(([, s]) => s.city === '서울특별시').length * 2 > N.length) return { prov: 0, county: '', town: '' };
      for (const m of [2000, FAR]) { const d = dong(p, m)[0]?.[1]; if (d) return { prov: d.prov, county: d.county, town: d.town }; }
      return { prov: -1, county: '', town: '' };
    },
  };
}

const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
/** 고속, 시외, 공항버스가 서는 곳 [{ id, name, lat, lon, routes: Map(종류 → 노선 수) }] (data/bus/coach) */
export function coachStops() {
  const at = new Map();
  for (const kind of ['highway', 'intercity', 'airport']) {
    const j = json(path.join(DIR, 'coach', kind + '.json'));
    for (const r of j.routes) for (const i of new Set(r.stops)) {
      const [id, name, lat, lon] = j.stops[i];
      if (!at.has(id)) at.set(id, { id, name, lat, lon, routes: new Map() });
      const R = at.get(id).routes; R.set(kind, (R.get(kind) || 0) + 1);
    }
  }
  return [...at.values()];
}
/** 시내, 농어촌버스 정류장 [{ lat, lon, routes: [[번호, 종류, 평일 횟수], ...] }] (data/bus/routes/<지역>/<시군>.json) */
export function localStops() {
  const at = new Map(), root = path.join(DIR, 'routes');
  for (const region of fs.readdirSync(root).sort()) for (const f of fs.readdirSync(path.join(root, region)).sort()) {
    const j = json(path.join(root, region, f));
    for (const r of j.routes) {
      const runs = typeof r.wd?.[2] === 'number' && r.wd.length === 3 ? r.wd[2] : r.wd?.length || 0, row = [String(r.no ?? ''), r.kind, runs];
      for (const i of new Set(r.stops)) { const [, , lat, lon] = j.stops[i], k = region + '/' + f + ':' + i; if (!at.has(k)) at.set(k, { lat, lon, routes: [] }); at.get(k).routes.push(row); }
    }
  }
  return [...at.values()];
}
