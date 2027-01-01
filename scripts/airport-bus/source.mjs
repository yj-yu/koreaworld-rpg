// 한국공항공사 전국공항 버스노선(iseohyun/transit의 countries/kr/bus/airport.json)을 읽는 법: 고정한 커밋, 조건, 저장소에 넣는 줄임 꼴.
// 원본은 공사 누리집의 공항별 버스 안내를 그대로 옮긴 글이다. 정류장에 자리가 없고(이름만), 시각과 배차는 사람이 쓴 글이며,
// 2020년 무렵의 알림(코로나19 운휴, 감회)이 남은 줄이 있어 줄마다 언제 것인지 알 수 없다. 그래서 읽은 값은 '공사가 실은 값'이지 오늘의 실측이 아니다.
// Where the Korea Airports Corporation airport bus list lives upstream, its terms, and the reduced rows kept in the repository.
import { clean } from '../bus/lib.mjs';

export const PIN = {
  repo: 'iseohyun/transit',
  sha: '7e18f771f700eee5c8331ecd2150be90a9c7b597',
  file: 'countries/kr/bus/airport.json',
  files: ['countries/kr/bus/airport.json', 'countries/kr/manifest.json', 'sources.json'],
};
export const rawUrl = f => `https://raw.githubusercontent.com/${PIN.repo}/${PIN.sha}/${f}`;
/** 이 파일에 쓰여야 하는 원본과 조건. 받은 manifest와 sources.json이 이와 다르면 받기를 멈춘다 */
export const SOURCE = 'kac-airport-bus', TERMS = '공공누리 제1유형 (KOGL Type 1)';
/** 지방 공항 13곳(인천과 김포는 서울 쪽 자료가 따로 있다). 차례는 public/airports/sites.js */
export const AIRPORTS = ['CJU', 'PUS', 'CJJ', 'TAE', 'MWX', 'YNY', 'KWJ', 'USN', 'RSU', 'KPO', 'HIN', 'KUV', 'WJU'];

/** 줄바꿈은 두고 줄마다 다듬는다(가운뎃점과 줄표는 저장소 규칙대로 바꾼다). 배차 글은 줄이 뜻을 가른다 */
export const tidy = v => String(v ?? '').split('\n').map(clean).filter(Boolean).join('\n');
const NOTE = /코로나|운휴|중단|중지|미\s*운행/;

/** 원본 한 줄 → 저장소에 넣는 줄. 전화번호, 운수회사, 겹치는 글(routeText)은 넣지 않는다. 회사 칸에 적힌 운휴 알림만 note로 남긴다 */
export function reduceRow(r) {
  const out = { id: r.id, airport: r.airport, no: tidy(r.busNo), category: tidy(r.category) };
  if (r.boarding) out.boarding = tidy(r.boarding);
  if (r.stops?.length) out.stops = r.stops.map(clean).filter(Boolean);
  for (const [k, to] of [['cashFare', 'cash'], ['cardFare', 'card']]) if (Number.isInteger(r[k])) out[to] = r[k];
  for (const k of ['first', 'last']) if (r[k]) out[k] = clean(r[k]);
  if (r.interval) out.interval = tidy(r.interval);
  if (NOTE.test(r.company || '')) out.note = tidy(r.company);
  return out;
}

/** 원본 파일 → { built, rows(지방 공항만), skipped: 공항별로 넣지 않은 줄 수 } */
export function parseUpstream(j) {
  if (j.v !== 1 || !Array.isArray(j.routes) || j.count !== j.routes.length) throw new Error('unexpected airport bus file shape');
  const rows = [], skipped = new Map(), seen = new Set();
  for (const r of j.routes) {
    if (!r.id || seen.has(r.id) || !j.airports[r.airport]?.includes(r.id)) throw new Error('bad or repeated row id ' + r.id);
    seen.add(r.id);
    if (AIRPORTS.includes(r.airport)) rows.push(reduceRow(r)); else skipped.set(r.airport, (skipped.get(r.airport) || 0) + 1);
  }
  return { built: j.builtAt, rows, skipped };
}

/** 줄임 파일의 글: 줄 하나에 노선 하나(바뀐 줄만 보이게) */
export const toFile = (meta, rows) => `{\n"meta": ${JSON.stringify(meta)},\n"rows": [\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]\n}\n`;
