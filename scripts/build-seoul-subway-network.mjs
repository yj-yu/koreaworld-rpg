// 서울 역 사이 연결과 운행시간을 다시 만든다. 원본 Overture 다운로드 없이도 실행 가능.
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
import { pathToFileURL } from 'node:url';

const FILE = new URL('../public/data/subway-stations.json', import.meta.url);
const SOURCE = new URL('../data/transit/seoul-subway-legs.csv', import.meta.url);
// 7호선이 서울을 잠시 벗어나는 두 역과 2호선 신촌과 별개인 경의선 신촌.
// 국가철도공단 S1107, I4108. 출입구는 기존 scripts/build-station-exits.mjs로 굽는다.
const EXTRA = [
  ['cheolsan', '철산', '광명시', 37.47616, 126.868217, 'Q69018'],
  ['gwangmyeong-sageori', '광명사거리', '광명시', 37.47927, 126.854854, 'Q69027'],
  ['sinchon-gyeongui', '신촌(경의중앙)', '서대문구', 37.559768, 126.942308, 'Q59840'],
];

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

export function buildSeoulNetwork(doc, csv = readFileSync(SOURCE, 'utf8')) {
  const stations = doc.stations;
  for (const [id, name, gu, lat, lon, wikidata] of EXTRA) {
    const station = stations.find(s => s.id === id);
    if (!station) stations.push({ id, name, gu, lat, lon, lines: [], depth: 15, depthEst: true, src: 'kric', wikidata });
    else if (station.src === 'kric') Object.assign(station, { name, gu, lat, lon, wikidata });
  }
  const byName = new Map(stations.map(s => [s.name, s]));
  const member = new Map(stations.map(s => [s.id, new Set()]));
  if (byName.size !== stations.length || member.size !== stations.length) throw new Error('Duplicate Seoul station id or name');
  function id(name) {
    const s = byName.get(name);
    if (!s) throw new Error('Unknown Seoul station ' + name);
    return s.id;
  }
  const routes = {}, links = {}, seconds = {}, oneWay = {}, branch = {}, seen = new Set();
  for (const [line, a, b, time, flag] of readLegs(csv)) {
    const key = pair(line, a, b);
    if (!Object.hasOwn(doc.lines, line) || seen.has(key)) throw new Error('Bad or repeated Seoul link ' + key);
    seen.add(key);
    const edge = [id(a), id(b)];
    for (const st of edge) member.get(st).add(line);
    (links[line] ||= []).push(edge);
    (seconds[line] ||= []).push(+time); // 0 = 미제공, 소요시간 0초가 아님
    if (flag === 'oneWay') (oneWay[line] ||= []).push(edge);
    if (flag === 'branch') (branch[line] ||= []).push(edge);
    // 한 줄만 읽는 구버전 노선도에는 본선만 준다. 갈림길 양 끝을 잇지 않는다.
    const main = routes[line] ||= [a];
    if (main.at(-1) === a) main.push(b);
  }
  // 종착이 서로 다른 지선 끼리는 분기역에서 갈아탄다 (양방향). 2호선 별도 셔틀은 branch.
  const turnback = {
    '1': [['구일', '구로', '가산디지털단지'].map(id)],
    '5': [['길동', '강동', '둔촌동'].map(id)],
    '경의중앙': [['홍대입구', '가좌', '신촌(경의중앙)'].map(id)],
  };
  // 수서의 GTX-A는 서울 밖으로만 간다. 서울역~수서는 아직 잇지 않는다.
  const coverageEnds = { 'GTX-A': [id('수서')] };
  member.get(id('수서')).add('GTX-A');
  for (const st of stations) {
    const lines = member.get(st.id);
    if (!lines.size) throw new Error('Add a verified Seoul subway leg for ' + st.name);
    // 기존 역의 대표 색상과 노선 순서를 가능한 한 보존.
    st.lines = [...new Set([...st.lines.filter(line => lines.has(line)), ...lines])];
  }
  doc.stationsSource = doc.stationsSource.split(/ \/ |\. 노선은 /)[0] +
    ' / 국가철도공단 역사정보(3역), Wikidata(CC0). 깊이는 추정(depthEst). 서울교통공사 노선도 및 역간 표준 초(OA-22535, OA-12034, 0은 미제공). 서울 구간 일반열차 모형';
  return Object.assign(doc, { routes, links, seconds, oneWay, branch, turnback, coverageEnds });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check'), path = process.argv.find(s => s.startsWith('--times='))?.slice(8);
  const raw = readFileSync(FILE, 'utf8'), source = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const csv = path ? importStandardTimes(source, new TextDecoder('euc-kr').decode(readFileSync(path))) : source;
  const doc = buildSeoulNetwork(JSON.parse(raw), csv), next = JSON.stringify(doc);
  if (check && (source !== csv || raw.trim() !== next)) throw new Error('Run node scripts/build-seoul-subway-network.mjs');
  if (!check && source !== csv) writeFileSync(SOURCE, csv);
  if (!check && raw !== next) writeFileSync(FILE, next);
  const times = Object.values(doc.seconds).flat();
  console.log('[seoul-subway] %d stations, %d links, %d standard run times', doc.stations.length, times.length, times.filter(Boolean).length);
}
