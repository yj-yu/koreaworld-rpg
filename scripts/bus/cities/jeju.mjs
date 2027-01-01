#!/usr/bin/env node
// 제주: 제주버스정보시스템이 내려주는 공식 시간표(공공데이터포털 3043887이 가리키는 파일, 이용허락 제한 없음)로 만든다.
// 시간표에는 노선마다 방향별 경유지와 모든 출발 시각이 있다. 급행은 서는 정류장을 모두 적어 그대로 쓰고, 나머지는 경유지 사이를 게임 지도의 도로로 이어 정류장을 채운다(추정).
// 먼저: node scripts/bus/cities/jeju.mjs --get            시간표 받기 → raw/bus/jeju/
//       node scripts/bus/get.mjs 15129754                 방향별 정류장 수(대조용)
// 이 사이트는 중간 인증서를 보내지 않는다. 받기가 인증서에서 막히면 그 인증서를 더한 CA 묶음을 CURL_CA_BUNDLE로 준다(확인을 끄지 않는다)
// 사용: node scripts/bus/cities/jeju.mjs [--compare]
// Jeju: official timetables give every departure and the via points of each direction. Stops between via points are filled along roads and marked as an estimate.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { RAW, clean, key, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { xz } from '../../lib/korea-cells.mjs';
import { roadGraph } from '../path.mjs';

const argv = process.argv.slice(2), COMPARE = argv.includes('--compare'), DIR = path.join(RAW, 'jeju');
if (argv.includes('--get')) {
  const B = 'https://bus.jeju.go.kr', ask = (...a) => execFileSync('curl', ['-sSf', '-m', '60', '--retry', '4', '--retry-all-errors', '-A', 'Mozilla/5.0', ...a], { maxBuffer: 1 << 26 }), list = {};
  fs.mkdirSync(DIR, { recursive: true });
  for (let t = 0; t < 10; t++) for (const r of JSON.parse(ask('-d', 'GROUTE_TYPE=' + t, B + '/publicTrafficInformation/getBusRouteNum'))) list[r.GSCHEDULE_ID] ||= [t, r.GSCHEDULE_NM];
  for (const id in list) { const f = path.join(DIR, id + '.xlsx'); if (!fs.existsSync(f)) fs.writeFileSync(f, ask(`${B}/data/schedule/downScheduleExcel?gscheduleId=${id}`)); }
  fs.writeFileSync(path.join(DIR, 'list.json'), JSON.stringify(list)); console.log('시간표', Object.keys(list).length); process.exit(0);
}

/** xlsx → [{ title, rows: [[글자, ...], ...] }] */
function sheets(file) {
  const b = fs.readFileSync(file), end = b.lastIndexOf('PK\x05\x06'), F = new Map();
  for (let i = 0, p = b.readUInt32LE(end + 16); i < b.readUInt16LE(end + 10); i++) {
    const n = b.readUInt16LE(p + 28), h = b.readUInt32LE(p + 42), s = h + 30 + b.readUInt16LE(h + 26) + b.readUInt16LE(h + 28), d = b.subarray(s, s + b.readUInt32LE(p + 20));
    F.set(b.toString('utf8', p + 46, p + 46 + n), (b.readUInt16LE(p + 10) ? zlib.inflateRawSync(d) : d).toString('utf8')); p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  const text = x => x.replace(/<[^>]*>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, h, v) => String.fromCodePoint(parseInt(v, h ? 16 : 10))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const shared = [...(F.get('xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => text(m[1]));
  return [...F.get('xl/workbook.xml').matchAll(/<sheet name="([^"]*)"[^>]*sheetId="(\d+)"/g)].map(m => ({
    title: text(m[1]), rows: [...F.get(`xl/worksheets/sheet${m[2]}.xml`).matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map(r => {
      const o = []; for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const i = [...c[1]].reduce((a, q) => a * 26 + q.charCodeAt(0) - 64, 0) - 1, v = text(c[3] || ''); o[i] = (/t="s"/.test(c[2]) ? shared[+v] : v).trim(); }
      return Array.from(o, v => v ?? '');
    }),
  }));
}

// 정류장 이름의 [동], [남]은 길 어느 쪽인지, (가상정류소), (종점), (하차전용)은 관리용 표시라 뺀다
const tidy = n => clean(n).replace(/\[(동|서|남|북)\]/g, '').replace(/\((가상정류소|가상|종점|출발지|하차전용)\)/g, '').trim();
const STOPS = nationalStops().filter(s => s.city.includes('제주특별자치도') && !/가상|시티투어/.test(s.name)).map(s => ({ ...s, side: /\[(동|서|남|북)\]/.exec(s.name)?.[1], name: tidy(s.name), k: key(tidy(s.name)), at: xz(s.lon, s.lat) }));
const dist = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);

// 시간표의 줄임말을 공식 정류장 이름에 맞춘다
const SAME = { 공항: '제주국제공항입구', 제주공항: '제주국제공항입구', 제주국제공항: '제주국제공항입구', 터미널: '제주버스터미널', 버스터미널: '제주버스터미널', 제주터미널: '제주버스터미널', 시청: '제주시청', 여상: '제주여자상업고등학교', 제대: '제주대학교', 제주대: '제주대학교', 국제부두: '국제여객선터미널', 제주부두: '국제여객선터미널', 신제주로터리: '제주도청신제주로터리', 도청: '제주도청신제주로터리', 제주도청: '제주도청신제주로터리', 운진항: '모슬포남항여객선터미널', 모슬포남항: '모슬포남항여객선터미널', 칼호텔: '서귀포칼호텔', 서귀포터미널: '서귀포버스터미널', 신서귀포터미널: '서귀포버스터미널', 서귀포구터미널: '서귀포시구버스터미널', 구터미널: '서귀포시구버스터미널', 서귀여고: '서귀포여자고등학교', 서귀여중: '서귀포여자중학교', 서귀고: '서귀포고등학교', 중앙여고: '제주중앙여자고등학교', 중앙여중: '제주중앙여자중학교', 제주여고: '제주여자중고등학교', 제주여중고: '제주여자중고등학교', 신성여고: '신성여자중고등학교', 신성여중고: '신성여자중고등학교', 남주고: '남주중고등학교', 삼성여고: '삼성여자고등학교', 컨벤션센터: '제주국제컨벤션센터', 오일장: '제주민속오일장', 서귀포오일시장: '서귀포향토오일시장', 오일시장: '서귀포향토오일시장', 함덕해수욕장: '함덕환승정류장', 함덕서우봉해변: '함덕환승정류장', 조천: '조천환승정류장', 정존마을: '정존마을', 중앙로사거리: '중앙로', 관덕정: '관덕정', 신제주: '제주도청신제주로터리',
  제주민속오일시장: '제주민속오일장', 외도부영12차아파트: '외도부영1차아파트', 외도부영12차: '외도부영1차아파트', 하귀휴먼시아12단지: '하귀휴먼시아1단지', 한림공고: '한림항공우주고등학교', 법원: '제주지방법원', 오현고: '오현중고등학교', 오현중고교: '오현중고등학교', 첨단과학단지: '첨단과기단지입구교학촌아파트', 남군농협: 'NH농협남제주지점', 제주국제대학교환승주차장: '국제대학교환승주차장', 제주대병원: '제주대학교병원', 제주대학병원: '제주대학교병원', 사대부속고등학교: '사대부고', 사대부중: '제주사대부설중학교', 사대부중고: '제주사대부설중학교', 강창학경기장: '강창학종합경기장', 남원체육관: '남원생활체육관', 금능으뜸원해변: '금능해수욕장', 김녕성세기해변: '김녕해수욕장', 영실지소: '한라산국립공원영실지소', 서광동리보건진료소: '서광동보건진료소', 제주교육대학교: '제주대학교교육대학', 송당: '송당리마을', 구몰리동: '구몰니동', 삼양: '삼양종점', 신례리: '신례초등학교', 동홍동청소년문화의집: '동홍청소년문화의집', 약근천: '켄싱턴리조트악근천', 서광넙개오름: '서광리넙게오름', 서광리넙개오름: '서광리넙게오름', 화북공업단지: '공업단지', 제주여상: '제주여자상업고등학교', 파라나스호텔: '파르나스호텔', 서중: '제주서중학교', 모슬포운진항: '모슬포남항여객선터미널', 곽지과물해변: '곽지해수욕장', 제주여중고등학교: '제주여자중고등학교', 신성여중고등학교: '신성여자중고등학교', 연동대림아파트: '연동대림1차아파트', 제주시보건소: '제주보건소정문', 해병9여단: '해병대제9여단', 용두암현대아파트: '용두암현대1차아파트', 용담로터리: '용담사거리', 출입국관리사무소: '성화마을', 관음사등산로입구: '관음사탐방로입구', 선흘2리마을: '선흘2리노인회관', 광양사거리: '광양', 남주고등학교: '남주중고등학교', 성읍동문동: '성읍동문통', 김녕장례식장: '김녕장례문화센터', 강정크루즈터미널: '강정크루즈여객터미널' };
const norm = v => key(v).replace(/[\u00b7→※*:]/g, '').replace(/^구\.?/, '').replace(/([가-힣]{2,}?)R$/, '$1로터리').replace(/A$|아파트$/, '아파트').replace(/5거리/, '오거리').replace('로타리', '로터리').replace(/정류소$/, '정류장').replace(/해변$/, '해수욕장').replace(/여중고$/, '여자중고등학교').replace(/여고$/, '여자고등학교').replace(/여중$/, '여자중학교').replace(/([가-힣]{2,})초$|초교$/, (m, a) => (a || '') + '초등학교').replace(/([가-힣]{2,})중$/, '$1중학교').replace(/([가-힣]{2,})고$/, '$1고등학교').replace(/대교$/, '대교');
const NAMES = new Map(); // 이름(과 빗금으로 나뉜 이름, 괄호 안 이름) → 정류장
for (const s of STOPS) for (const n of new Set([s.name, ...s.name.split(/[\/,]/), ...[...s.name.matchAll(/\(([^)]*)\)/g)].map(m => m[1])].flatMap(v => { const k = key(v); return [k, k.replace(/환승정류장$/, ''), k.replace(/^제주(시|국제)?/, '')]; }))) if (n.length > 1) { if (!NAMES.has(n)) NAMES.set(n, new Set()); NAMES.get(n).add(s); }
const KEYS = [...NAMES.keys()], found = new Map(), lost = new Map();
/** 시간표에 적힌 이름 → { L: 후보 정류장, sure: 이름이 똑같은가 } */
function candidates(name) {
  if (found.has(name)) return found.get(name);
  const side = /[\[(](동|서|남|북)(?:쪽)?[\])]\s*$/.exec(name)?.[1], raw = name.replace(/[\[(](동|서|남|북)(?:쪽)?[\])]\s*$/, '');
  const inside = [...raw.matchAll(/\(([^)]*)\)/g)].map(m => m[1]), parts = [raw.replace(/\([^)]*\)/g, ''), ...raw.replace(/\([^)]*\)/g, '').split('/'), ...inside].map(v => v.trim()).filter(Boolean);
  let L = new Set(), sure = false;
  for (const p of parts) { for (const k of new Set([key(p), norm(p), SAME[key(p)], SAME[norm(p)]].filter(Boolean))) for (const e of [k, k + '리', k + '동', k.replace(/(리|동|마을)$/, '')]) if (e.length > 1) for (const s of NAMES.get(e) || []) L.add(s); if (L.size) { sure = true; break; } }
  if (!L.size) for (const p of parts) { const k = norm(p); if (k.length < 3) continue; for (const n of KEYS) if (n.includes(k) || n.length > 3 && k.includes(n)) for (const s of NAMES.get(n)) L.add(s); if (L.size) break; }
  if (side && [...L].some(s => s.side === side)) { L = new Set([...L].filter(s => s.side === side)); }
  const v = { L: [...L].slice(0, 60), sure, side: !!side }; found.set(name, v); return v;
}
/** 경유지 이름들 → 정류장. 이은 거리가 가장 짧은 조합을 고르고, 크게 돌아가게 하는 이름은 다른 곳을 가리킨다고 보고 건너뛴다 */
function resolve(names) {
  const C = names.map(candidates), at = C.map((c, i) => c.L.map(s => ({ i, s }))), N = at.flat(), skip = Array(names.length + 1).fill(0);
  C.forEach((c, i) => { skip[i + 1] = skip[i] + (!c.L.length ? 0 : c.sure ? 15000 : 2500); });
  at.forEach((Q, i) => { for (const q of Q) { q.c = skip[i]; for (let j = Math.max(0, i - 6); j < i; j++) for (const p of at[j]) { const d = p.c + skip[i] - skip[j + 1] + dist(p.s, q.s); if (d < q.c || !q.from && i && d < q.c + 1) { q.c = d; q.from = p; } } } });
  let e = null; for (const q of N) { const t = q.c + skip[names.length] - skip[q.i + 1]; if (!e || t < e.t) e = { t, q }; }
  const out = []; for (let q = e?.q; q; q = q.from) out.push([q.i, q.s, C[q.i].side]); out.reverse();
  names.forEach((n, i) => { if (!out.some(o => o[0] === i)) lost.set(n, (lost.get(n) || 0) + 1); });
  return out;
}
// 이름에 가는 방향이 적힌 정류장: [동쪽으로, 남쪽으로]
const WAY = { '아라방면': [0, 1], '광양방면': [0, -1], '노형로 방향': [-1, 0], '동광로 방향': [1, 0] }, wayOf = s => WAY[/\((아라방면|광양방면|노형로 방향|동광로 방향)\)/.exec(s.name)?.[1]];
/** 가는 방향의 오른쪽 정류장으로 바꾼다: 200 m 안에 이름이 같은 짝이 있으면 */
function sides(L, namedOnly, fixed) {
  return L.map((s, i) => {
    if (namedOnly && !wayOf(s) || fixed?.has(s)) return s;
    const a = L[i - 1] || s, b = L[i + 1] || s, dx = b.at[0] - a.at[0], dz = b.at[1] - a.at[1];
    const twins = (NAMES.get(s.k) ? [...NAMES.get(s.k)] : []).filter(o => o !== s && o.k === s.k && dist(o, s) < 200); if (!twins.length || !(dx || dz)) return s;
    if (wayOf(s)) return [s, ...twins].filter(wayOf).reduce((m, o) => { const f = q => wayOf(q)[0] * dx + wayOf(q)[1] * dz; return f(o) > f(m) ? o : m; });
    const r = o => ((o.at[1] - s.at[1]) * dx - (o.at[0] - s.at[0]) * dz) / Math.hypot(dx, dz); // z는 남쪽: 오른쪽이 +
    return twins.reduce((m, o) => r(o) > r(m) + 3 ? o : m, s);
  });
}
const same = L => L.filter((s, i) => !i || s.k !== L[i - 1].k || dist(s, L[i - 1]) > 400);
/** 골목 안쪽 경유지에 들렀다 되돌아 나오며 같은 정류장을 두 번 지나는 곳은 처음 것만 남긴다 */
const straight = L => L.filter((s, i) => !L.slice(Math.max(0, i - 3), i).some(o => o.k === s.k && dist(o, s) < 400));
const MAIN = roadGraph([33.2, 126.14, 33.57, 126.99]), CHUJA = roadGraph([33.93, 126.27, 33.98, 126.36], 200), G = { snap: (x, z) => MAIN.snap(x, z) || CHUJA.snap(x, z), route: (a, b) => MAIN.route(a, b) || CHUJA.route(a, b) }, WIDE = 32; // 제주 큰길은 중앙차로와 넓은 보도가 있어 정류장이 길 가운데에서 25 m 넘게 떨어진 곳이 많다
const grid = new Map(); for (const s of STOPS) { const k = Math.floor(s.at[0] / 200) + ',' + Math.floor(s.at[1] / 200); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
/** 게임 지도에서 길이 끊긴 곳(공항 안, 국제여객선터미널)은 길에 닿는 가장 가까운 정류장부터 잇는다 */
const hooks = new Map();
const hook = s => { if (!hooks.has(s)) hooks.set(s, G.snap(...s.at) ? s.at : STOPS.filter(o => dist(o, s) < 900 && G.snap(...o.at)).sort((a, b) => dist(a, s) - dist(b, s))[0]?.at || s.at); return hooks.get(s); };
const legs = new Map(), broken = new Set();
/** 두 정류장 사이의 길가 정류장을 지나는 차례대로 { mid, m }. 가는 방향 왼쪽 정류장은 300 m 안에 오른쪽 정류장이 없을 때만 */
function leg(a, b) {
  const k = a.id + '>' + b.id; if (legs.has(k)) return legs.get(k);
  const P = G.route(hook(a), hook(b)), got = new Map(); let at = 0;
  if (!P) { broken.add(a.name + ' ~ ' + b.name); const v = { mid: [], m: dist(a, b) }; legs.set(k, v); return v; }
  for (let j = 1; j < P.length; j++) {
    const [ax, az] = P[j - 1], [bx, bz] = P[j], L = Math.hypot(bx - ax, bz - az); if (L < .1) continue;
    for (let gx = Math.floor((Math.min(ax, bx) - WIDE) / 200); gx <= Math.floor((Math.max(ax, bx) + WIDE) / 200); gx++) for (let gz = Math.floor((Math.min(az, bz) - WIDE) / 200); gz <= Math.floor((Math.max(az, bz) + WIDE) / 200); gz++) for (const s of grid.get(gx + ',' + gz) || []) {
      const [x, z] = s.at, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))), d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
      if (d < WIDE && d < (got.get(s)?.d ?? WIDE)) got.set(s, { d, right: (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0, at: at + t * L });
    }
    at += L;
  }
  const L = [...got].filter(([s]) => s !== a && s !== b && s.k !== a.k && s.k !== b.k).sort((p, q) => p[1].at - q[1].at);
  const v = { mid: L.filter(([s, q]) => q.right || !L.some(([, p]) => p.right && Math.abs(p.at - q.at) < 300)).map(([s]) => s), m: at };
  legs.set(k, v); return v;
}

const mins = v => { const m = /(\d{1,2}):(\d{2})/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
const hm = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), OFF = ['06:00', '06:00', 0];
const national = new Map(); // 번호 → 방향별 정류장 수
for (const r of readRaw('15129754')) if (/제주|^급행버스$|^관광지순환버스$/.test(r['교통수단 상세구분명'])) { const no = r['노선번호'].replace(/-\d+$/, ''); if (+r['경유정류장수'] > 1) national.set(no, [...(national.get(no) || []), +r['경유정류장수']]); }

const list = JSON.parse(fs.readFileSync(path.join(DIR, 'list.json'), 'utf8')), T = new Map(), ends = new Map(), dropped = []; // '번호|경유지' → { no, type, names, rows: { wd, sat, sun } }
for (const [id, [type, label]] of Object.entries(list)) {
  if (type === 7) continue; // 시티투어
  for (const { title, rows } of sheets(path.join(DIR, id + '.xlsx'))) {
    const no = /^\s*([\d-]*\d)/.exec(title)?.[1], h = rows.findIndex(r => r.some(c => c.replace(/\s/g, '') === '구분'));
    if (!no || h < 1 || /짝수일/.test(title)) { dropped.push(title); continue; } // 우도의 홀수일과 짝수일 노선은 하루씩 번갈아 다닌다. 홀수일 것만 쓴다
    const raw = rows.slice(0, h).flat().sort((a, b) => (b.match(/[-→~]/g) || []).length - (a.match(/[-→~]/g) || []).length)[0]; let via = raw;
    const head = /[\[(](\d{3}(?:-\d+)?(?=번|\])|\d+(?:-\d+)?(?=번))(?![^\])]*종점)[^\])]*[\])]/g, heads = [...via.matchAll(head)], own = heads.findIndex(m => m[1] === no); // 한 칸에 '[251번] ... [252번] ...'처럼 여러 노선이 적혀 있다
    if (own >= 0) via = via.slice(heads[own].index + heads[own][0].length, heads[own + 1]?.index);
    via = via.split(/※|\*|\/ ?\*/)[0].replace(/^[\d-]+번\s*:/, '');
    const last = new RegExp(`\\[${no}번 종점: ([^\\]]*)\\]`).exec(raw)?.[1] || ends.get(no); if (last) ends.set(no, last); // 601번은 600번 길을 가다 먼저 끝난다
    const names = via.replace(/\[(?!(?:동|서|남|북)\])[^\]]*\]/g, '').replace(/\(([^)]*)\)/g, m => m.replace(/[-→~\n]/g, ',')).split(/[-→>~↔\n]+/).map(v => v.trim()).filter(v => v.length > 1 && !/^\([^()]*\)$/.test(v)); // 이름 전체가 괄호 안이면 일부 시간만 들르는 곳이다
    if (last && names.includes(last)) names.splice(...(/^공항|^제주/.test(names[0]) ? [names.indexOf(last) + 1, 99] : [0, names.indexOf(last)]));
    const H = rows[h].map(c => c.replace(/\s/g, '')), nc = H.findIndex(c => c === '노선번호'), cols = H.map((c, i) => i).filter(i => H[i] && !/구분|노선번호|비고/.test(H[i])), note = H.findIndex(c => /비고/.test(c));
    const trips = [];
    for (const r of rows.slice(h + 1)) {
      if (nc >= 0 && r[nc] && r[nc].replace(/번|\s|\([^)]*\)/g, '') !== no) continue;
      const memo = (r[note] || '').replace(/\s/g, ''), t = cols.map(c => mins(r[c])); if (t.filter(v => v !== null).length < 2 || /크루즈입항일|운행중단/.test(r.join('').replace(/\s/g, ''))) continue;
      const a = t.findIndex(v => v !== null), b = t.findLastIndex(v => v !== null); let day = 0; // 자정을 넘긴 시각은 24시부터 센다
      const u = t.map((v, i) => { if (v === null) return null; const p = t.slice(0, i).findLast(q => q !== null); if (p != null && v < p - 600) day = 1440; return v + day; }); if (u[a] < 210) for (let i = 0; i < u.length; i++) if (u[i] !== null) u[i] += 1440;
      const we = /(주말|공휴일)운행/.test(memo) && !/안함|미운행/.test(memo) || /평일운행안함/.test(memo), wk = !we && /(토|휴일).*(안함|미운행)/.test(memo);
      trips.push({ u, a, b, days: we ? 'sat sun' : wk ? 'wd' : 'wd sat sun' });
    }
    if (!trips.length || names.length < 2) { dropped.push(title); continue; }
    const day = /토요일/.test(title) ? 'sat' : /휴일/.test(title) ? 'hol' : /평일/.test(title) ? 'wd' : 'all', k = no;
    if (!T.has(k)) T.set(k, []); T.get(k).push({ no, type, title, names, trips, day, cols: cols.length, label });
  }
}

const compact = L => { const v = [...new Set(L)].sort((a, b) => a - b); return v.length ? v.length > 2 ? v.map(hm) : [hm(v[0]), hm(v.at(-1)), v.length] : OFF; };
const kindOf = (s, loop) => s.type === 9 ? 'night' : s.type === 6 ? 'airport' : s.type === 0 ? 'village' : s.type === 4 || /^50[01]/.test(s.no) || /급행|수요맞춤/.test(s.title + s.label) ? 'express' : s.type === 5 ? 'rural' : loop ? 'loop' : 'city';
const routes = [], report = [], cuts = [];
for (const [no, S] of T) {
  // 평일 시트와 휴일 시트는 같은 방향끼리 한 노선으로 묶는다: 처음과 끝 경유지가 같고 요일이 다르면 짝
  const dirs = [];
  for (const s of S) {
    const same = dirs.find(d => s.day !== 'all' && !d.some(o => o.day === s.day || o.day === 'all') && d[0].cols === s.cols && d[0].names.slice(0, 3).some(n => s.names.slice(0, 3).includes(n)) && d[0].names.slice(-3).some(n => s.names.slice(-3).includes(n)));
    if (same) same.push(s); else if (!dirs.some(d => d.length === 1 && d[0].day === s.day && d[0].names.join() === s.names.join() && JSON.stringify(d[0].trips) === JSON.stringify(s.trips))) dirs.push([s]);
  }
  dirs.forEach((d, di) => {
    const s = d.find(o => o.day === 'wd') || d[0], R = resolve(s.names), days = new Set(d.map(o => o.day)); if (R.length < 2) { dropped.push(s.title); return; }
    const loop = R[0][1].k === R.at(-1)[1].k || dist(R[0][1], R.at(-1)[1]) < 400, kind = kindOf(s, loop), fixed = new Set(R.filter(r => r[2]).map(r => r[1]));
    // 정류장과 처음부터의 거리
    const via = same(sides(R.map(r => r[1]), false, fixed)); let stops = [via[0]], m = 0, listed = kind === 'express' || kind === 'airport';
    for (let i = 1; i < via.length; i++) { const l = leg(via[i - 1], via[i]); m += l.m; if (!listed) stops.push(...l.mid); stops.push(via[i]); }
    if (!listed && s.names.length > stops.length * .75) { listed = true; stops = via; } // 정류장을 거의 다 적어 놓은 시간표는 적힌 것만 쓴다
    stops = straight(sides(same(stops), listed, fixed)); if (stops.length < 2) { dropped.push(s.title); return; }
    const D = [0]; for (let i = 1; i < stops.length; i++) D.push(D[i - 1] + dist(stops[i - 1], stops[i]));
    // 표의 칸마다 처음부터 끝까지의 시간 가운데 어디쯤인지: 중간에서 떠나거나 끝나는 차를 그 자리의 정류장에 맞춘다
    const all = d.flatMap(o => o.trips), A = Math.min(...all.map(t => t.a)), Z = Math.max(...all.map(t => t.b)), full = all.filter(t => t.a === A && t.b === Z), med = v => v.sort((a, b) => a - b)[v.length >> 1];
    const spot = c => { if (c === A) return 0; if (c === Z) return stops.length - 1; const q = full.filter(t => t.u[c] !== null).map(t => (t.u[c] - t.u[A]) / Math.max(1, t.u[Z] - t.u[A])); if (!q.length) return null; const x = med(q) * D.at(-1); let b = 0; D.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(D[b] - x)) b = i; }); return b; };
    const G2 = new Map();
    for (const o of d) for (const t of o.trips) {
      const a = spot(t.a), b = spot(t.b), k = a === null || b === null || b - a < 1 ? '0-' + (stops.length - 1) : a + '-' + b; if (a === null || b === null || b - a < 1) cuts.push(no);
      if (!G2.has(k)) G2.set(k, { wd: [], sat: [], sun: [] });
      const on = o.day === 'all' ? t.days.split(' ') : o.day === 'sat' ? ['sat'] : o.day === 'hol' ? (days.has('sat') ? ['sun'] : ['sat', 'sun']) : days.has('hol') || days.has('sat') ? ['wd'] : /평일/.test(o.title) && S.some(q => /휴일/.test(q.title)) ? ['wd'] : t.days.split(' ');
      for (const w of on) G2.get(k)[w].push(t.u[t.a]);
    }
    let n = 0;
    for (const [k, g] of [...G2].sort((a, b) => b[1].wd.length - a[1].wd.length)) {
      const [a, b] = k.split('-').map(Number), L = stops.slice(a, b + 1), wd = compact(g.wd), sat = compact(g.sat), sun = compact(g.sun), exact = listed && R.length >= s.names.length * .9, part = a > 0 || b < stops.length - 1;
      const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y), est = exact && !part ? [] : ['stops'];
      routes.push({ id: no + '-' + 'abcdefgh'[di] + (n++ || ''), no, kind, from: L[0].name, to: L.at(-1).name, stops: L, wd, ...(!eq(sat, wd) && { sat }), ...((!eq(sun, wd) || !eq(sat, wd)) && { sun }), ...(est.length && { est }) });
    }
    report.push([no, 'abcdefgh'[di], stops.length, (national.get(no) || national.get(no.replace(/-\d$/, '')) || []).sort((x, y) => x - y).join(','), (m / 1000).toFixed(1), R.length + '/' + s.names.length, G2.size, all.length, s.title]);
  });
}
const L = (n, what) => ({ name: what, license: '이용허락범위 제한 없음', url: `https://www.data.go.kr/data/${n}/fileData.do` });
writeCity('jeju', 'jeju', {
  city: '제주특별자치도',
  sources: [
    { ...L(3043887, '제주특별자치도_제주버스시간표정보 (제주버스정보시스템 시간표 엑셀)'), date: '2026-12-24', for: '번호, 방향별 경유지, 평일과 휴일의 출발 시각' },
    { ...L(15067528, '국토교통부_전국 버스정류장 위치정보'), date: '2026-11-09', for: '정류장 이름과 자리' },
    { ...L(15129754, '국토교통부_대중교통 노선현황'), date: '2026-07-03', for: '방향별 정류장 수(대조)' },
  ],
  routes,
});
if (broken.size) console.log('길로 못 이은 구간', [...broken].join('; '));
if (dropped.length) console.log('넣지 않은 시간표', dropped.join('; '));
if (COMPARE) {
  console.log('자리를 못 찾은 이름', lost.size, [...lost].sort((a, b) => b[1] - a[1]).map(([n, c]) => n + ' ' + c).join(', '));
  console.log('중간 출발 자리를 못 정한 차', cuts.length, [...new Set(cuts)].join(' '));
  console.log(['번호', '방향', '정류장', '공식 정류장 수', 'km', '찾은 경유지', '나눈 수', '편', '시트'].join('\t') + '\n' + report.map(r => r.join('\t')).join('\n'));
}
