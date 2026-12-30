// 공항공사 버스 안내 한 줄을 읽는다: 노선 번호, 가는 쪽, 그날의 출발(시각 목록, 횟수, 배차간격).
// 글로 쓴 자료라 읽는 규칙을 좁게 잡는다. 규칙에 맞지 않으면 지어내지 않고 '모름'으로 둔다.
//   - 운휴나 감회 알림(코로나19)이 붙은 줄은 그 글이 스스로 평소 운행이 아니라고 하므로 시각을 쓰지 않는다(halted, reduced).
//   - 시각은 그 줄에 처음 적힌 정류장에서 떠나는 시각으로 본다(가정). 공항이 처음이면 공항 출발이다.
// Reading one row of the airport bus listing. Narrow rules, and "unknown" rather than a guess.
import { key } from '../bus/lib.mjs';

const DAY = 1440;
/** 'H:MM' → 분. 30시 넘거나 60분 넘으면 null */
export const minutes = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? '').trim()); return m && +m[1] < 30 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };

/** 노선 번호: '307번(해운대구청행)' → 307, '원주행(2-1)' → 2-1, '747 오송역' → 747, '9000(급행)' → 9000, '빛가람 1160' → 빛가람1160 */
export function routeNo(no) {
  const inside = /행\s*\(([^)]+)\)\s*$/.exec(no);
  let s = (inside ? inside[1] : no.replace(/\([^)]*\)?/g, '')).replace(/번/g, '').trim();
  const lead = /^(\d[\w-]*)\s+\S/.exec(s); if (lead) s = lead[1];
  return s.replace(/\s+/g, '');
}

/** 공항 청사 앞 정류장 이름인가: 청주공항, 공항, 국제선, 공항청사 앞. 공항시장, 공항역, 공항입구는 아니다 */
export const atAirport = name => { const k = key(name); return /^(국제선|국내선)/.test(k) || /공항/.test(k) && !/공항(시장|역|사거리|주유소|입구|로)/.test(k); };
const stopName = s => s.replace(/^[->\s]+/, '').replace(/\s*[:(].*$/, '').trim();

/** 이 줄이 스스로 평소 운행이 아니라고 하나: 'halted' 운휴, 'reduced' 감회, 아니면 '' */
export function abnormal(row) {
  const t = (row.interval || '') + ' ' + (row.note || '');
  if (/운휴|운행\s*중지|운행\s*중단|미\s*운행/.test(t)) return 'halted';
  return /결행|감회/.test(t) ? 'reduced' : '';
}

/** 첫차와 막차(분). 둘 다 24:00이면 시각이 없는 것이고(항공편에 맞춰 다니는 셔틀), 막차가 03시 전이면 자정을 넘긴 것으로 본다 */
export function span(row) {
  let a = minutes(row.first), b = minutes(row.last);
  if (a == null || b == null || a >= DAY) return null;
  if (b < a) { if (b > 180) return null; b += DAY; }
  return [a, b];
}

const TIME = /(?<![\d:])(\d{1,3}):(\d{2})(?!\d)(\s*\(([^)]*)\))?/g;
/** 글에서 시각을 차례로 꺼낸다 → { all: [[분, 붙은 말]], bad: 읽지 못한 시각 수(115:40 같은 오타) } */
export function timesIn(text) {
  const all = []; let bad = 0;
  for (const m of text.matchAll(TIME)) { const t = minutes(m[1] + ':' + m[2]); t == null ? bad++ : all.push([t, key(m[4] || '')]); }
  return { all, bad };
}
const rising = L => L.every((t, i) => !i || t > L[i - 1]);
/** 시각만 적힌 글인가: 시각, 괄호 안, 가르는 글자, '출발', '월요일~일요일'을 빼면 남는 것이 없다 */
const pure = text => !text.replace(TIME, '').replace(/\([^)]*\)/g, '').replace(/출발|월요일~일요일|[\s,/*☞]/g, '');
/** 알림 글(★, ※, **)부터는 버린다 */
const body = text => text.split(/\*\*|★|※|＊/)[0].trim();

const HEAD = /^(?:약|평균|배차(?:간격)?\s*:?)?\s*(\d+)\s*(분|시간)?\s*(?:[~-]\s*(\d+)\s*)?\(?(분|시간)?\)?\s*(?:간격)?\s*(?:운행)?\s*(?:\(.*\))?$/;
/** 배차간격 한 줄 → [가장 짧게, 가장 길게](분) 또는 null. '약 40분', '70~95분', '40(분)', '약 1시간(일 20회)', '매시간 1시간 간격' */
export function headway(line) {
  const s = line.trim(), m = HEAD.exec(/^매시간\s*1시간\s*간격$/.test(s) ? '1시간' : s), unit = m && (m[4] || m[2]);
  if (!unit) return null;
  const k = unit === '시간' ? 60 : 1, lo = +m[1] * (m[2] === '시간' || !m[2] && k === 60 ? 60 : 1), hi = m[3] ? +m[3] * k : lo;
  return lo > 0 && hi >= lo && hi <= 600 ? [lo, hi] : null;
}
/** 하루 횟수가 꼭 하나 적혀 있으면 그 수: '일 20회', '1일 7회', '4회/일', '하루 7회', '일5편' */
export function dailyRuns(text) {
  const N = [...text.matchAll(/(?:1일|일|하루)\s*(\d+)\s*(?:회|편)|(\d+)\s*회\s*\/\s*일/g)].map(m => +(m[1] || m[2]));
  return N.length === 1 && N[0] > 0 ? N[0] : null;
}

/** 한 줄의 운행 → { how, wd, hol, flags }
 *  how: 'list' 출발 시각 목록, 'single' 하루 한 번, 'count' 첫차, 막차, 적힌 횟수, 'headway' 첫차, 막차, 간격에서 셈한 횟수,
 *       'hours' 첫차와 막차만, 'halted' | 'reduced' 평소 운행이 아님, 'none' 읽지 못함
 *  wd, hol: 평일과 휴일의 하루. { T: 출발 시각들(분) } 또는 { a: 첫차, b: 막차, n: 횟수(모르면 null) }. hol이 undefined면 평일과 같고, null이면 그날은 없다
 *  flags: range 간격이 범위라 가운데 값으로 셈함, differs 목록이 첫차, 막차 칸과 다름, bad 읽지 못한 시각이 있음 */
export function schedule(row) {
  const off = abnormal(row); if (off) return { how: off, flags: {} };
  const S = span(row), text = body(row.interval || ''), lines = text.split('\n'), flags = {};
  const marked = lines.find(l => /공항\s*출발\s*>/.test(l)), { all, bad } = timesIn(marked ?? text), T = all.map(t => t[0]);
  if (bad) flags.bad = bad;
  if (T.length && rising(T) && (marked || pure(text))) {
    if (S && (T[0] !== S[0] || T.at(-1) !== S[1])) flags.differs = true;
    const only = w => ({ T: all.filter(t => !t[1] || !/운행/.test(t[1]) || w.test(t[1])).map(t => t[0]) }), wd = only(/^평일/), hol = only(/주말|공휴일/);
    return wd.T.length === T.length ? { how: 'list', wd, flags } : { how: 'list', wd, hol, flags };
  }
  if (!S) return { how: 'none', flags };
  if (S[0] === S[1]) return { how: 'single', wd: { T: [S[0]] }, flags };
  const days = d => (/평일/.test(text) && !/휴일/.test(text) ? { wd: d, hol: null } : /토,\s*일|주말/.test(text) ? { wd: null, hol: d } : { wd: d });
  const [a, b] = S, n = dailyRuns(lines[0]), H = headway(lines[0]);
  if (n > 1) return { how: 'count', ...days({ a, b, n }), flags };
  const two = /평일\s*(\d+)\s*분[\s\S]*휴일\s*(\d+)\s*분/.exec(text), count = h => ({ a, b, n: Math.round((b - a) / h) + 1 });
  if (two) return { how: 'headway', wd: count(+two[1]), hol: count(+two[2]), flags };
  if (H) { if (H[0] !== H[1]) flags.range = true; return { how: 'headway', ...days(count((H[0] + H[1]) / 2)), flags }; }
  return { how: 'hours', wd: { a, b, n: null }, flags };
}

/** '☞'로 이은 경유 글에서 정류장 이름을 꺼낸다: '* 1회 : 무안국제공항(13:45) ☞ 무안버스터미널(14:00)' */
const chain = text => (text.includes('☞') ? text.split('\n')[0].replace(/^.*?:\s*(?=\S+\s*\()/, '').split('☞').map(stopName).filter(Boolean) : []);
const place = s => s.replace(/\([^)]*\)?/g, '').replace(/리무진\s*버스|리무진|시외버스|행$/g, '').trim();

/** 시외, 리무진 줄의 양 끝 → { dir: 'from' 공항에서 떠남 | 'to' 공항으로 옴 | 'via' 공항을 거침, names: 공항 아닌 쪽 끝으로 적힌 곳들(마지막이 주된 곳),
 *  alias: 같은 곳의 다른 이름, stops } */
export function ends(row) {
  const stops = (row.stops?.length ? row.stops : chain(row.interval || '')).map(stopName).filter(Boolean), arrow = row.no.split(/→|->/).map(place);
  if (arrow.length === 2) {
    const dir = atAirport(arrow[0]) ? 'from' : atAirport(arrow[1]) ? 'to' : 'via', far = dir === 'to' ? arrow[0] : arrow[1], also = stops.length ? (dir === 'to' ? stops[0] : stops.at(-1)) : '';
    return { dir, names: [far].filter(n => n && !atAirport(n)), alias: also && !atAirport(also) ? [also] : [], stops };
  }
  const dir = !stops.length || atAirport(stops[0]) ? 'from' : atAirport(stops.at(-1)) ? 'to' : stops.some(atAirport) ? 'via' : 'from';
  let names = place(row.no.replace(/^\d+\s*/, '')).split(/[/,-]/).map(place).filter(n => n && !atAirport(n));
  if (stops.length > 1 && !names.some(n => stops.some(s => key(s).includes(key(n))))) names = [dir === 'to' ? stops[0] : stops.at(-1)];
  return { dir, names, alias: [], stops };
}

/** 시내버스 줄이 가는 쪽: 처음 적힌 정류장이 공항이면 'from', 아니면 그 정류장 이름이 기점이다 */
export function origin(row) {
  const first = row.stops?.length ? stopName(row.stops[0]) : '';
  return first ? { fromAirport: atAirport(first), name: first } : null;
}
