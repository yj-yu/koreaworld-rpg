// iseohyun/transit의 한국 고속, 시외버스 노선 파일(countries/kr/bus/intercity.json)을 읽는 법: 고정한 커밋, 조건, 줄 하나의 모양.
// 원본은 국토교통부 TAGO 고속버스정보와 시외버스정보(공공누리 제1유형)를 하루(sampleDate) 조회한 결과다:
// 터미널 쌍마다 그날의 출발 시각, 도착 시각, 등급, 어른 요금. 지나는 곳, 요일별 차이, 전체 노선 목록은 없다(234쌍뿐).
// Where the upstream express and intercity coach file lives, its terms, and how one route row is read.
import { clean } from '../bus/lib.mjs';

export const PIN = {
  repo: 'iseohyun/transit',
  sha: '7e18f771f700eee5c8331ecd2150be90a9c7b597',
  routes: 'countries/kr/bus/intercity.json',
  terminals: 'countries/kr/bus/terminals.json',
  files: ['countries/kr/bus/intercity.json', 'countries/kr/bus/terminals.json', 'countries/kr/manifest.json', 'sources.json'],
};
export const rawUrl = f => `https://raw.githubusercontent.com/${PIN.repo}/${PIN.sha}/${f}`;
/** 노선 파일에 쓰여야 하는 원본과 조건. 받은 manifest와 sources.json이 이와 다르면 받기를 멈춘다 */
export const TERMS = {
  'tago-express-bus': '공공누리 제1유형 (KOGL Type 1)',
  'tago-intercity-bus': '공공누리 제1유형 (KOGL Type 1)',
};
export const KINDS = ['express', 'intercity'];
/** 시외버스 줄의 23:59 출발은 시각이 정해지지 않은 줄로 본다(가정): 아홉 줄 모두 시외버스 일반 등급이고,
 *  같은 구간의 다른 차보다 훨씬 오래 걸리거나 하루 한 번뿐인 구간에 홀로 있다. 시각표에는 넣지 않고 수만 센다 */
export const UNTIMED = '23:59';

const HM = /^(\d\d):(\d\d)$/;
/** 'HH:MM' → 분. 고속버스의 24:00(자정 출발)은 1440. 읽을 수 없으면 NaN */
export function minutes(s) {
  const m = HM.exec(s); if (!m) return NaN;
  const v = +m[1] * 60 + +m[2];
  return +m[2] < 60 && v <= 1440 ? v : NaN;
}

/** 원본 노선 줄 → { kind, from, to, fromId, toId, fromName, toName, min, max, deps: [[출발 분, 걸리는 분, 등급, 요금]], untimed } 또는 버린 까닭(글자) */
export function readRoute(r) {
  if (!KINDS.includes(r.kind)) return 'unknown kind';
  if (!r.fromTerminalId || !r.toTerminalId || !r.fromId || !r.toId) return 'no terminal id';
  if (!Array.isArray(r.departures) || !r.departures.length) return 'no departures';
  if (r.departures.length !== r.count) return 'count differs from the departure list';
  const deps = []; let untimed = 0;
  for (const [dep, arr, grade, fare] of r.departures) {
    const a = minutes(dep), b = minutes(arr);
    if (Number.isNaN(a) || Number.isNaN(b) || !grade || !(fare > 0)) return 'unreadable departure';
    if (r.fares?.[grade] !== fare) return 'fare differs from the fare table';
    if (r.kind === 'intercity' && dep === UNTIMED) { untimed++; continue; }
    deps.push([a, ((b - a) % 1440 + 1440) % 1440, grade, fare]);
  }
  deps.sort((p, q) => p[0] - q[0] || p[1] - q[1] || (p[2] < q[2] ? -1 : p[2] > q[2] ? 1 : 0));
  return { kind: r.kind, from: r.fromTerminalId, to: r.toTerminalId, fromId: r.fromId, toId: r.toId, fromName: clean(r.from), toName: clean(r.to), min: r.minMin, max: r.maxMin, fares: r.fares, deps, untimed };
}

/** intercity.json과 terminals.json → { routes, terminals: Map(TAGO 번호 → { id, name, osm, lat, lon }), skipped: Map(까닭 → 수), builtAt, sampleDate } */
export function parseUpstream(json, terminalsJson) {
  if (json?.v !== 1 || !Array.isArray(json.routes) || json.departureFields?.join() !== 'dep,arr,grade,fare') throw new Error('unexpected intercity.json format');
  const place = new Map(terminalsJson.terminals.map(t => [t.id, t])), routes = [], skipped = new Map(), terminals = new Map();
  const note = (id, slug, name) => {
    const t = place.get(slug), was = terminals.get(id);
    if (was && was.name !== name) throw new Error(`terminal ${id} is named both ${was.name} and ${name}`);
    terminals.set(id, { id, name, osm: t?.osmId || '', lat: Number.isFinite(t?.lat) ? +t.lat.toFixed(5) : null, lon: Number.isFinite(t?.lng) ? +t.lng.toFixed(5) : null });
  };
  for (const row of json.routes) {
    const r = readRoute(row);
    if (typeof r === 'string') { skipped.set(r, (skipped.get(r) || 0) + 1); continue; }
    note(r.from, r.fromId, r.fromName); note(r.to, r.toId, r.toName); routes.push(r);
  }
  routes.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : a.to > b.to ? 1 : 0));
  return { routes, terminals, skipped, builtAt: json.builtAt, sampleDate: json.sampleDate };
}
