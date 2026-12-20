// 서울 실제 대중교통 자료를 게임 파일로 굽는다 (입력: scripts/fetch-seoul-transit.mjs 가 받은 raw/seoul/transit/)
//   public/data/seoul-bus-real.json     노선(번호, 종류, 배차, 첫차, 막차, 기점, 종점, 정류소 차례) + 정류소(좌표, 이름, ARS, 지나는 노선,
//                                       하루 평균 승하차와 시간대 모양) + 정류소 시간 값 분위 q
//   public/data/seoul-subway-real.json  게임 역(public/data/subway-stations.json)마다 노선별 시간대 하루 평균 승하차와 시간표 + 역 시간 값 분위 q
// 읽는 쪽: public/journey/seoul-transit-core.js readBus, readSubway. 자료가 없는 부분은 비워 둔다(추정해 채우지 않음).
// 사용: node scripts/build-seoul-transit-real.mjs [--in=raw/seoul/transit] [--out=public/data] [--stations=public/data/subway-stations.json]
import fs from 'node:fs';
import path from 'node:path';
import { lineId, stnKey, encTimes, toMin, encProfile, quantiles } from '../public/journey/seoul-transit-core.js';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const IN = arg('in', 'raw/seoul/transit'), OUT = arg('out', 'public/data'), STN = arg('stations', 'public/data/subway-stations.json');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }; // 게임 원점(scripts/build-bus-boards.mjs 와 같음)
const rj = f => JSON.parse(fs.readFileSync(path.join(IN, f), 'utf8'));
const has = f => fs.existsSync(path.join(IN, f));
const r1 = v => Math.round(v * 10) / 10;
const days = ym => new Date(Date.UTC(+String(ym).slice(0, 4), +String(ym).slice(4, 6), 0)).getUTCDate() || 30;

// 시간대 칸 찾기: 새 이름 HR_7_GET_ON_NOPE, 옛 이름 SEVEN_RIDE_NUM / SEVEN_ALIGHT_NUM (MIDNIGHT 은 0시)
const WORD = ['MIDNIGHT', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY', 'TWENTY_ONE', 'TWENTY_TWO', 'TWENTY_THREE'];
function hourly(row) {
  const on = new Array(24).fill(0), off = new Array(24).fill(0); let hit = 0;
  for (const [k, v] of Object.entries(row)) {
    let h = -1, w = '';
    const a = k.match(/^HR_(\d+)_GET_(ON|OFF)/i), b = k.match(/^([A-Z_]+?)_(RIDE|ALIGHT)_NUM$/i);
    if (a) { h = +a[1] % 24; w = a[2].toUpperCase() === 'ON' ? 'on' : 'off'; } else if (b && WORD.includes(b[1].toUpperCase())) { h = WORD.indexOf(b[1].toUpperCase()); w = b[2].toUpperCase() === 'RIDE' ? 'on' : 'off'; }
    if (h < 0) continue;
    (w === 'on' ? on : off)[h] += +v || 0; hit++;
  }
  return hit ? { on, off } : null;
}
const pick = (row, ...re) => { for (const r of re) for (const k of Object.keys(row)) if (r.test(k) && row[k] != null && row[k] !== '') return String(row[k]).trim(); return ''; };

// ---------- 지하철 ----------
function subway() {
  if (!has('subway-hourly.json') && !has('subway-stations.json')) {
    console.log('[subway] 지하철 원자료 없음, 건너뜀');
    return null;
  }
  const game = JSON.parse(fs.readFileSync(STN, 'utf8')).stations, want = new Set();
  for (const s of game) for (const l of s.lines) want.add(l + '|' + stnKey(s.name));
  const st = {}, ent = k => (st[k] ||= {});
  let ym = '', nR = 0, nT = 0;
  if (has('subway-hourly.json')) {
    const j = rj('subway-hourly.json'), D = days(j.ym); ym = j.ym;
    for (const row of j.rows) {
      const l = lineId(pick(row, /^SBWY_ROUT_LN_NM$/, /^LINE_NUM$/, /LN_NM|LINE/)), k = l + '|' + stnKey(pick(row, /^STTN$/, /^SUB_STA_NM$/, /STA.*NM|STTN/));
      const h = hourly(row); if (!l || !h || !want.has(k)) continue;
      const e = ent(k); e.on ||= new Array(24).fill(0); e.off ||= new Array(24).fill(0);
      for (let i = 0; i < 24; i++) { e.on[i] += h.on[i] / D; e.off[i] += h.off[i] / D; }
    }
    for (const e of Object.values(st)) if (e.on) { e.on = e.on.map(Math.round); e.off = e.off.map(Math.round); nR++; }
  }
  if (has('subway-stations.json')) {
    for (const s of rj('subway-stations.json').rows) {
      const k = lineId(s.LINE_NUM) + '|' + stnKey(s.STATION_NM); if (!want.has(k)) continue;
      for (const w of [1, 2, 3]) for (const d of [1, 2]) {
        const f = `subway-tt/${s.STATION_CD}_${w}_${d}.json`; if (!has(f)) continue;
        const rows = rj(f); if (!rows.length) continue;
        const cnt = new Map(), mins = [];
        for (const r of rows) {
          const m = toMin(r.LEFTTIME && !/^00:00:00$/.test(r.LEFTTIME) ? r.LEFTTIME : r.ARRIVETIME); if (!Number.isFinite(m)) continue;
          mins.push(m); const dn = stnKey(r.SUBWAYENAME || r.DESTSTATION_NM || ''); if (dn && dn !== stnKey(s.STATION_NM)) cnt.set(dn, (cnt.get(dn) || 0) + 1);
        }
        if (!mins.length) continue;
        const dest = [...cnt].sort((a, b) => b[1] - a[1])[0]?.[0] || '', e = ent(k), tt = (e.tt ||= []), enc = encTimes(mins);
        tt.push([dest, enc, w, d]);
      }
    }
  }
  // The phone falls back to Saturday for a whole station and line. Removing
  // just one matching direction would hide it when the opposite one differs.
  for (const row of Object.values(st)) {
    const tt = row.tt;
    if (!tt) continue;
    const sat = tt.filter(t => t[2] === 2), sun = tt.filter(t => t[2] === 3);
    if (sun.length && sat.length === sun.length && sun.every(([dest, times, , dir], i) =>
      sat[i][0] === dest && sat[i][1] === times && sat[i][3] === dir)) {
      row.tt = tt.filter(t => t[2] !== 3);
    }
    nT += row.tt.length;
  }
  if (!nT && !nR) {
    console.log('[subway] 일치하는 시간표나 승하차 자료 없음, 건너뜀');
    return null;
  }
  const vals = []; for (const e of Object.values(st)) if (e.on) for (let h = 5; h < 24; h++) vals.push(e.on[h] + e.off[h]);
  const out = { src: '서울 열린데이터광장 CardSubwayTime(역별 시간대 승하차, 하루 평균), SearchSTNTimeTableByIDService(열차 시간표). 공공누리 제1유형', ym, q: quantiles(vals), st };
  return { data: out, summary: `[subway] 게임 역 노선 ${want.size} 가운데 승하차 ${nR}, 시간표 ${nT}줄 (${ym || '승하차 없음'})` };
}

// ---------- 버스 ----------
// The same stop can arrive as 1001, "01001" or "01-001".
function arsCode(value) {
  const digits = String(value ?? '').trim().replace(/^(\d{2})-(\d{3})$/, '$1$2');
  return /^\d{1,5}$/.test(digits) && +digits ? digits.padStart(5, '0') : '';
}
function bus() {
  if (!has('bus-routes.json')) { console.log('[bus] raw bus-routes.json 없음, 건너뜀'); return null; }
  const { routes: R, source, fullSequence } = rj('bus-routes.json'), stops = new Map(), routes = [];
  const inSeoul = (la, lo) => la > 37.41 && la < 37.72 && lo > 126.75 && lo < 127.2;
  for (const r of R) {
    const f = `bus-route/${r.busRouteId}.json`; if (!has(f)) continue;
    const seq = [];
    for (const s of rj(f).sort((a, b) => +a.seq - +b.seq)) {
      const la = +s.gpsY, lo = +s.gpsX;
      // The monthly release covers entire routes. Removing their suburban
      // sections would join distant stops and lose the real direction.
      if (fullSequence ? !(la > 37 && la < 38 && lo > 126 && lo < 128) : !inSeoul(la, lo)) continue;
      // The monthly stop IDs distinguish platforms even when ARS codes repeat.
      const ars = arsCode(s.arsId);
      const id = (!fullSequence && ars) || (s.station ? 'n' + s.station : 'r' + r.busRouteId + ':' + seq.length);
      let e = stops.get(id);
      if (!e) stops.set(id, e = { i: stops.size, x: r1((lo - O.lon) * O.kx), z: r1(-(la - O.lat) * O.kz), name: String(s.stationNm || '').trim(), ars, rs: new Set(), on: null, off: null });
      e.rs.add(routes.length); if (seq.at(-1) !== e.i) seq.push(e.i);
    }
    if (!seq.length) continue;
    // Night services can start at midnight or run past 03:00.
    const first = toMin(r.firstBusTm, false), last = toMin(r.lastBusTm, false);
    const unknown = first === 0 && last === 0 && !+r.term;
    routes.push([String(r.busRouteNm), +r.routeType || 0, +r.term || 0, unknown ? null : first,
      unknown ? null : last < first ? last + 1440 : last, String(r.stStationNm || ''), String(r.edStationNm || ''), seq.join(','), +r.duration || 0]);
  }
  if (!routes.length) {
    console.log('[bus] 정류소가 있는 노선 없음, 건너뜀');
    return null;
  }
  let ym = '', nH = 0;
  if (has('bus-hourly.json')) {
    const j = rj('bus-hourly.json'), D = days(j.ym), byArs = new Map(); ym = j.ym;
    for (const s of stops.values()) if (s.ars) byArs.set(s.ars, s);
    for (const row of j.rows) {
      const s = fullSequence ? stops.get('n' + row.station) : byArs.get(arsCode(pick(row, /ARS/i)));
      const h = fullSequence ? row : hourly(row);
      if (!s || !h) continue;
      s.on ||= new Array(24).fill(0); s.off ||= new Array(24).fill(0);
      for (let i = 0; i < 24; i++) { s.on[i] += h.on[i] / D; s.off[i] += h.off[i] / D; }
    }
  }
  const vals = [], S = [...stops.values()];
  for (const s of S) if (s.on) { nH++; for (let h = 5; h < 24; h++) vals.push(s.on[h] + s.off[h]); }
  const out = {
    src: source || '서울특별시 노선정보조회(버스 노선, 배차, 정류소 차례), 서울 열린데이터광장 CardBusTimeNew(정류소별 시간대 승하차, 하루 평균). 공공누리 제1유형', ym, q: quantiles(vals),
    routes,
    stops: S.map(s => [s.x, s.z, s.name, s.ars, [...s.rs].join(','), s.on ? Math.round(s.on.reduce((a, b) => a + b, 0)) : 0, s.off ? Math.round(s.off.reduce((a, b) => a + b, 0)) : 0, s.on ? encProfile(s.on) : '', s.off ? encProfile(s.off) : '']),
  };
  return { data: out, summary: `[bus] 노선 ${routes.length}, 정류소 ${S.length} (승하차 있음 ${nH}, ${ym || '승하차 없음'})` };
}

if (!fs.existsSync(IN)) { console.log(`[seoul-transit] ${IN} 없음: node scripts/fetch-seoul-transit.mjs 먼저 (건너뜀)`); process.exit(0); }
// Parse both inputs first. A broken second download must not leave a new
// subway timetable beside the previous bus data.
const feeds = { subway: subway(), bus: bus() };
const pending = [];
try {
  for (const [mode, result] of Object.entries(feeds)) {
    if (!result) continue;
    fs.mkdirSync(OUT, { recursive: true });
    const file = path.join(OUT, 'seoul-' + mode + '-real.json');
    const temp = file + '.' + process.pid + '.tmp';
    const fd = fs.openSync(temp, 'wx');
    pending.push({ file, temp, summary: result.summary });
    try { fs.writeFileSync(fd, JSON.stringify(result.data)); }
    finally { fs.closeSync(fd); }
  }
  for (const { temp, file, summary } of pending) {
    fs.renameSync(temp, file);
    console.log(summary);
  }
} finally {
  for (const { temp } of pending) fs.rmSync(temp, { force: true });
}
