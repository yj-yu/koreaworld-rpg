// 원본 열차 기록(korean-train-stats, CC BY 4.0)을 굽는 데 필요한 만큼만 남긴다.
//   요일: 기간 안의 날짜마다 다녔는지를 요일별로 세어 반 넘게 다닌 요일만. 지연: 역 도착 지연(분)의 25, 50, 90 백분위.
const minutes = (hhmm, off) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m + (off || 0) * 1440; };
export const TYPES = ['KTX', '무궁화호', 'ITX-마음', 'ITX-청춘', 'ITX-새마을', '관광열차'];
const TYPE_OF = { KTX: 0, Mugunghwa: 1, 'ITX-Maum': 2, 'ITX-Cheongchun': 3, 'ITX-Saemaeul': 4 };
export const typeOf = name => TYPE_OF[name] ?? 5;
// 날짜 문자열의 요일 (0 일요일). 시간대에 흔들리지 않게 UTC로
export const weekdayOf = date => new Date(date + 'T00:00:00Z').getUTCDay();

/** 다닌 요일 비트 (1 << 요일). 한 번도 다니지 않은 열차는 0 */
export function dayMask(runs) {
  const ran = Array(7).fill(0), seen = Array(7).fill(0);
  for (const r of runs) { const w = weekdayOf(r.date); seen[w]++; if (r.status === 'ok') ran[w]++; }
  return ran.reduce((m, n, w) => (seen[w] && n * 2 > seen[w] ? m | 1 << w : m), 0);
}
export function delayQuantiles(runs) {
  const d = runs.flatMap(r => (r.status === 'ok' ? r.delays : [])).filter(Number.isFinite).map(v => Math.max(0, v)).sort((a, b) => a - b);
  const q = p => (d.length ? d[Math.min(d.length - 1, Math.floor(p * d.length))] : 0);
  return [q(.25), q(.5), q(.9)];
}
/** 정차 [[역 번호, 도착 분, 출발 분], ...]. 첫 역은 도착 = 출발, 마지막 역은 출발 = 도착. 자정을 넘으면 1440을 더한 값 */
export function stopsOf(timetable, index) {
  return timetable.stops.map(s => {
    const a = s.arrival && minutes(s.arrival, s.arrival_day_offset), d = s.departure && minutes(s.departure, s.departure_day_offset);
    return [index.get(s.station_id), a ?? d, d ?? a];
  });
}
/** 가장 늦은 날에 쓴 시각표. 기록에 이름이 없으면 마지막 것 */
export function currentTimetable(train) {
  const last = train.runs.filter(r => r.status === 'ok' && r.timetable).sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1);
  return train.timetables.find(t => t.id === last?.timetable) || train.timetables.at(-1);
}
/** 기록 하나를 [종류, 번호, 요일 비트, 지연 3, 정차]로. 요일이 없거나 두 역이 안 되면 null */
export function compact(train, index) {
  const mask = dayMask(train.runs), stops = stopsOf(currentTimetable(train), index);
  if (!mask || stops.length < 2 || stops.some(s => s[0] === undefined)) return null;
  return [typeOf(train.type), +train.number, mask, delayQuantiles(train.runs), stops];
}
