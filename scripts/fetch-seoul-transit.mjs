// 서울 실제 대중교통 자료 수집기 → raw/seoul/transit/ (git 무시, 다시 돌리면 받은 것은 건너뜀)
//   bus-routes.json        서울 버스 노선 목록(서울특별시 노선정보조회 busRouteInfo/getBusRouteList: 번호, 종류, 배차 간격, 첫차, 막차, 기점, 종점)
//   bus-route/{id}.json    노선별 정류소 차례(getStaionByRoute: 순번, ARS, 정류소 이름, 좌표, 방향)
//   subway-hourly.json     지하철 호선별 역별 시간대별 승하차 인원(서울 열린데이터광장 CardSubwayTime, 가장 최근 달)
//   bus-hourly.json        버스 노선별 정류장별 시간대별 승하차 인원(CardBusTimeNew, 가장 최근 달)
//   subway-stations.json   역 코드(SearchInfoBySubwayNameService)
//   subway-tt/{code}_{week}_{dir}.json  역별 열차 시간표(SearchSTNTimeTableByIDService, 요일 1 평일 2 토 3 휴일, 방향 1 상행,내선 2 하행,외선)
// 키: SEOUL_OPEN_API_KEY(서울 열린데이터광장), DATA_GO_KR_API_KEY(공공데이터포털, 서울특별시 노선정보조회 서비스 활용신청). docs/PUBLIC-API-GUIDE.md
// 사용: node scripts/fetch-seoul-transit.mjs [--only=bus,ridership,timetable] [--ym=202510] [--week=1,2,3]
// 다음: node scripts/build-seoul-transit-real.mjs
import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env')) for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const ONLY = new Set(arg('only', 'bus,ridership,timetable').split(','));
const WEEKS = arg('week', '1,2,3').split(',').map(Number);
const OUT = 'raw/seoul/transit';
const SK = process.env.SEOUL_OPEN_API_KEY, DK = process.env.DATA_GO_KR_API_KEY;
fs.mkdirSync(OUT + '/bus-route', { recursive: true }); fs.mkdirSync(OUT + '/subway-tt', { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wj = (f, o) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(o));
const has = f => fs.existsSync(path.join(OUT, f));

async function getJson(url, tries = 3) {
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      try { return JSON.parse(t); } catch { throw new Error('not JSON: ' + t.slice(0, 160).replace(/\s+/g, ' ')); }
    } catch (e) { if (k >= tries) throw e; await sleep(1000 * k); }
  }
}
// 서울 열린데이터광장: 1000 줄씩. 자료 없음(INFO-200)이면 []
async function seoulAll(service, tail = '', max = 2e6) {
  const rows = [];
  for (let s = 1; s <= max; s += 1000) {
    const j = await getJson(`http://openapi.seoul.go.kr:8088/${SK}/json/${service}/${s}/${s + 999}/${tail}`);
    const b = j[service];
    if (!b) { const c = j?.RESULT?.CODE || j?.CODE; if (c === 'INFO-200') break; throw new Error(`${service}: ${j?.RESULT?.MESSAGE || JSON.stringify(j).slice(0, 160)}`); }
    rows.push(...(b.row || []));
    if (s + 999 >= +b.list_total_count || (b.row || []).length < 1000) break;
    await sleep(120);
  }
  return rows;
}
// 가장 최근 자료가 있는 달(통계는 보통 1~2달 늦게 올라온다)
async function latestYm(service) {
  const want = arg('ym');
  if (want) return want;
  const d = new Date();
  for (let k = 1; k <= 6; k++) {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 1)), ym = `${t.getUTCFullYear()}${String(t.getUTCMonth() + 1).padStart(2, '0')}`;
    const j = await getJson(`http://openapi.seoul.go.kr:8088/${SK}/json/${service}/1/1/${ym}/`);
    if (j[service]?.row?.length) return ym;
  }
  throw new Error(service + ': 최근 6달 자료 없음');
}

// 서울 버스 노선(ws.bus.go.kr). 노선 번호 검색은 부분 일치라 숫자 0~9 와 글자 몇 개로 전부 모은다
async function bus() {
  if (!DK) return console.warn('[bus] DATA_GO_KR_API_KEY 없음, 건너뜀');
  const B = 'http://ws.bus.go.kr/api/rest/busRouteInfo', key = encodeURIComponent(decodeURIComponent(DK));
  const items = j => { const l = j?.msgBody?.itemList; const h = j?.msgHeader; if (h && h.headerCd !== '0' && h.headerCd !== '4') throw new Error(`busRouteInfo ${h.headerCd} ${h.headerMsg}`); return Array.isArray(l) ? l : l ? [l] : []; };
  let routes;
  if (has('bus-routes.json')) routes = JSON.parse(fs.readFileSync(OUT + '/bus-routes.json', 'utf8')).routes;
  else {
    const by = new Map();
    for (const q of [...'0123456789', 'N', 'M', 'A', '심야']) {
      for (const it of items(await getJson(`${B}/getBusRouteList?serviceKey=${key}&strSrch=${encodeURIComponent(q)}&resultType=json`))) by.set(it.busRouteId, it);
      await sleep(150);
    }
    routes = [...by.values()].filter(r => r.routeType !== '9'); // 9 폐지
    wj('bus-routes.json', { src: '서울특별시 노선정보조회 getBusRouteList', fetched: new Date().toISOString(), routes });
  }
  console.log(`[bus] 노선 ${routes.length}`);
  let n = 0;
  for (const r of routes) {
    const f = `bus-route/${r.busRouteId}.json`; if (has(f)) continue;
    try { wj(f, items(await getJson(`${B}/getStaionByRoute?serviceKey=${key}&busRouteId=${r.busRouteId}&resultType=json`))); n++; }
    catch (e) { console.warn(`[bus] ${r.busRouteNm}: ${e.message} (하루 호출 한도면 내일 다시 돌리면 이어 받음)`); if (/22|LIMITED|한도/.test(e.message)) break; }
    await sleep(120);
  }
  console.log(`[bus] 정류소 차례 새로 받은 노선 ${n}`);
}

async function ridership() {
  if (!SK) return console.warn('[ridership] SEOUL_OPEN_API_KEY 없음, 건너뜀');
  for (const [svc, f] of [['CardSubwayTime', 'subway-hourly.json'], ['CardBusTimeNew', 'bus-hourly.json']]) {
    const ym = await latestYm(svc);
    if (has(f) && JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')).ym === ym) { console.log(`[ridership] ${svc} ${ym} 이미 있음`); continue; }
    const rows = await seoulAll(svc, ym + '/');
    wj(f, { src: `서울 열린데이터광장 ${svc}`, ym, fetched: new Date().toISOString(), rows });
    console.log(`[ridership] ${svc} ${ym}: ${rows.length}줄`);
  }
}

async function timetable() {
  if (!SK) return console.warn('[timetable] SEOUL_OPEN_API_KEY 없음, 건너뜀');
  let sts;
  if (has('subway-stations.json')) sts = JSON.parse(fs.readFileSync(OUT + '/subway-stations.json', 'utf8')).rows;
  else { sts = await seoulAll('SearchInfoBySubwayNameService'); wj('subway-stations.json', { src: '서울 열린데이터광장 SearchInfoBySubwayNameService', rows: sts }); }
  console.log(`[timetable] 역 코드 ${sts.length}`);
  let n = 0, bad = 0;
  for (const s of sts) for (const w of WEEKS) for (const d of [1, 2]) {
    const f = `subway-tt/${s.STATION_CD}_${w}_${d}.json`; if (has(f)) continue;
    try { wj(f, await seoulAll('SearchSTNTimeTableByIDService', `${s.STATION_CD}/${w}/${d}/`, 3000)); n++; }
    catch (e) { bad++; if (bad < 6) console.warn(`[timetable] ${s.STATION_NM} ${s.LINE_NUM}: ${e.message}`); }
    await sleep(60);
  }
  console.log(`[timetable] 새로 받은 시간표 ${n}, 실패 ${bad}`);
}

if (ONLY.has('bus')) await bus();
if (ONLY.has('ridership')) await ridership();
if (ONLY.has('timetable')) await timetable();
console.log('다음: node scripts/build-seoul-transit-real.mjs');
