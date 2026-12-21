// 수도권 운행계통에서 서울 시간표의 적용 범위와 표준 운행시간만 굽는다.
// 기존 역 순서, 역 번호, 출구와 저장된 게임은 건드리지 않는다.
// node scripts/build-seoul-subway-network.mjs [--check] [--times=OA-12034.csv]
// 노선도: https://data.seoul.go.kr/dataList/OA-22535/L/1/datasetView.do (2025-09-29)
// 역별 소속, 위치와 번호: https://www.data.go.kr/data/15013205/standard.do (국가철도공단 2026-06)
// 1~8호선 역간 표준 소요시간: https://data.seoul.go.kr/dataList/OA-12034/S/1/datasetView.do
// 서울교통공사 역간거리 및 소요시간_240810.csv (CP949, seq 9, 이용허락범위 제한 없음).
// --times로 원본을 주면 분:초를 초로 바꾸고 구간별 대조 또는 갱신. 정차시간은 포함하지 않는다.
// 열차 종류를 나누지 않는 보통 열차 모형. 수인분당선 일부 청량리 연장, 경춘선 광운대 지선,
// 급행은 제외. 선로가 같아도 현재 운행하지 않는 경원선 용산~청량리 1호선은 넣지 않는다.
// https://info.korail.com/info/contents.do?key=1446
// 2호선 지선 https://mediahub.seoul.go.kr/archives/2019486
// GTX-A 연신내~서울역 https://www.korea.kr/news/policyNewsView.do?newsId=148938920
import { readFileSync, writeFileSync } from 'node:fs';
import { capitalNetwork } from '../public/metro/capital-network.js';
import { pathToFileURL } from 'node:url';

const FILE = new URL('../public/data/subway-stations.json', import.meta.url);
const SOURCE = new URL('../data/transit/seoul-subway-legs.csv', import.meta.url);
const OUTPUT = new URL('../public/journey/rail-times.js', import.meta.url);

function readLegs(csv) {
  const [head, ...rows] = csv.trim().split(/\r?\n/);
  if (head !== 'line,from,to,seconds,service') throw new Error('Unexpected Seoul subway CSV header');
  return rows.map(row => {
    const fields = row.split(','), [line, a, b, seconds, flag] = fields;
    if (fields.length !== 5 || !line || !a || !b || a === b || !['', 'branch', 'oneWay'].includes(flag)
        || seconds && !/^[1-9]\d{0,2}$/.test(seconds)) throw new Error('Bad subway leg ' + row);
    return fields;
  });
}

// 한 노선에서 한 번만 기록한 각 역간 표준 시간을 양방향에 쓴다. 원본은 지선 첫 역 직전에
// 분기역을 다시 쓰지 않으므로 명시적으로 고쳐서 시청~용답, 하남검단산~둔촌동 등을 만들지 않는다.
const pair = (line, a, b) => line + '|' + [a, b].sort().join('|');
export function importStandardTimes(csv, source) {
  const aliases = { 당고개: '불암산', 총신대입구: '이수', 신내역: '신내' };
  const splits = { '2|용답': '성수', '2|도림천': '신도림', '5|둔촌동': '강동' };
  const times = new Map();
  let lastLine, prev;
  for (const row of source.trim().split(/\r?\n/).slice(1)) {
    const [, line, name, time] = row.split(',').map(x => x.trim());
    if (!/^[1-8]$/.test(line) || !name || !/^\d\d:[0-5]\d$/.test(time)) throw new Error('Bad OA-12034 row ' + row);
    const to = aliases[name] || name, from = splits[line + '|' + to] || prev;
    const [m, s] = time.split(':').map(Number);
    if (line === lastLine) times.set(pair(line, from, to), m * 60 + s);
    lastLine = line;
    prev = to;
  }
  const legs = readLegs(csv);
  for (const leg of legs) {
    const [line, a, b, seconds] = leg, v = times.get(pair(line, a, b));
    if (!v && seconds) throw new Error('Missing OA-12034 time ' + leg);
    leg[3] = v || '';
  }
  return 'line,from,to,seconds,service\n' + legs.map(a => a.join(',')).join('\n') + '\n';
}

// Station names are only unique in combination with the actual line. In particular
// the two Yangpyeong stations are far apart. Never merge them by name or proximity.
export function buildSeoulNetwork(city, csv = readFileSync(SOURCE, 'utf8')) {
  const { stations, links, services } = capitalNetwork(city);
  const ids = new Map(), index = new Map(), times = {}, oneWay = {}, branch = {};
  for (const s of stations) for (const l of s.lines) {
    const key = l + '|' + s.name;
    if (ids.has(key)) throw new Error('Ambiguous Seoul station ' + key);
    ids.set(key, s.id);
  }
  function id(l, name) {
    const key = l + '|' + (name === '신촌(경의중앙)' ? '경의선신촌' : name);
    if (!ids.has(key)) throw new Error('Unknown Seoul station ' + key);
    return ids.get(key);
  }
  for (const [line, edges] of Object.entries(links)) edges.forEach(([a, b], i) => {
    const key = pair(line, a, b);
    if (index.has(key)) throw new Error('Repeated physical link ' + key);
    index.set(key, i);
  });
  for (const [line, a, b, time, flag] of readLegs(csv)) {
    const edge = [id(line, a), id(line, b)], key = pair(line, ...edge), i = index.get(key);
    if (i === undefined) throw new Error('Unserved Seoul link ' + key);
    const row = times[line] ||= Array(links[line].length).fill(-1);
    if (row[i] !== -1) throw new Error('Bad or repeated Seoul link ' + key);
    row[i] = +time;
    if (flag === 'oneWay') (oneWay[line] ||= []).push(edge);
    if (flag === 'branch') (branch[line] ||= []).push(edge);
  }

  // The CSV and the walkable train must agree on the Eungam loop and on
  // where to change to each Line 2 shuttle. Catch reversed or missing flags.
  const loop = services.find(s => s.line === '6').stops;
  const directed = loop.slice(1, loop.lastIndexOf(loop[0]) + 1).map((b, i) => [loop[i], b]);
  const shuttles = services.filter(s => s.line === '2' && s.stops[0] !== s.stops.at(-1)).map(s => s.stops.slice(0, 2));
  if (JSON.stringify(oneWay) !== JSON.stringify({ 6: directed }) ||
      JSON.stringify(branch) !== JSON.stringify({ 2: shuttles })) throw new Error('Service markers disagree with capital stops');
  return { times, oneWay, branch };
}

function sourceModule({ times, oneWay, branch }) {
  const lines = Object.entries(times).map(([line, values]) => '  ' + JSON.stringify(line) + ': ' + JSON.stringify(values));
  return '// Generated by scripts/build-seoul-subway-network.mjs from seoul-subway-legs.csv.\n' +
    '// Indexed by capitalNetwork.links. OA-12034 seconds, 0 unknown, -1 outside local coverage.\n' +
    'export const localTimes = {\n' + lines.join(',\n') + '\n};\n' +
    'export const oneWay = ' + JSON.stringify(oneWay) + ';\n' +
    'export const branch = ' + JSON.stringify(branch) + ';\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check'), path = process.argv.find(s => s.startsWith('--times='))?.slice(8);
  const city = JSON.parse(readFileSync(FILE, 'utf8')), source = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const csv = path ? importStandardTimes(source, new TextDecoder('euc-kr').decode(readFileSync(path))) : source;
  const data = buildSeoulNetwork(city, csv), next = sourceModule(data);
  if (check && (source !== csv || readFileSync(OUTPUT, 'utf8').replace(/\r\n/g, '\n') !== next))
    throw new Error('Run node scripts/build-seoul-subway-network.mjs');
  if (!check && source !== csv) writeFileSync(SOURCE, csv);
  if (!check) writeFileSync(OUTPUT, next);
  const times = Object.values(data.times).flat().filter(v => v >= 0);
  console.log('[seoul-subway] %d local links, %d standard run times', times.length, times.filter(Boolean).length);
}
