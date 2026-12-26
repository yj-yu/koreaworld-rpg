// What time of the year does to a roadside. Days of the year count from 0 (1 January), as env.day does.
// Sources: the government's snow clearing season is 15 November to 15 March (Ministry of Land, Infrastructure and Transport, korea.kr 2026).
// ESTIMATED: flowering times to the day, opening hours of stands, and which notice hangs when (forest fire season, holidays, harvest and grave tending
// are at these times of the year, the days are rounded).

const MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
/** Day of the year of a date; the day a leap year adds is left out */
export const date = (month, day) => MONTH[month - 1] + day - 1;

/** Whether a day lies in a span, which may run over the new year */
export const within = (day, from, to) => (from <= to ? day >= from && day <= to : day >= from || day <= to);

export const snowSeason = day => within(day, date(11, 15), date(3, 15));

/** Stands are open by daylight */
export const openHour = hour => hour >= 8 && hour < 19.5;

/** A flower bed on a day: { h: height 0 to 1, bloom: 0 to 1 }. From sowing the plants grow until they flower, after it they are mown */
function grown(day, [sown, first, last, mown]) {
  if (!within(day, sown, mown)) return { h: 0, bloom: 0 };
  const h = Math.min(1, .15 + .85 * (day - sown) / (first - sown));
  const edge = Math.min(day - first, last - day);
  return { h, bloom: Math.max(0, Math.min(1, edge / 8)) };
}

/** Beds of the roadside: cosmos in autumn, tickseed (keumgyeguk) in early summer, rapeseed in spring in the far south */
export const FLOWERS = {
  cosmos: [date(6, 20), date(9, 3), date(10, 28), date(11, 8)],
  tickseed: [date(3, 25), date(5, 18), date(7, 5), date(9, 15)],
  rape: [date(2, 20), date(3, 28), date(5, 4), date(5, 20)],
};
export const flowering = (kind, day) => grown(day, FLOWERS[kind]);

const ALL = [0, 365];
const NOTICES = [
  [[date(2, 1), date(5, 15)], ['산불 조심 기간', '논밭두렁 태우기 금지']],
  [[date(11, 1), date(12, 15)], ['산불 조심 기간', '입산 시 화기 소지 금지']],
  [[date(3, 1), date(6, 10)], ['영농철 농기계 교통사고 예방', '못자리 일손 돕기 신청']],
  [[date(6, 20), date(9, 5)], ['물놀이 안전수칙을 지킵시다', '온열질환 예방 물 그늘 휴식', '집중호우 대비 배수로 정비']],
  [[date(8, 20), date(10, 5)], ['벌초 때 벌 쏘임 주의', '고향 방문을 환영합니다']],
  [[date(9, 20), date(11, 10)], ['도로에서 곡식 말리기 자제', '가을 수확철 농기계 안전운전']],
  [[date(11, 15), date(3, 15)], ['내 집 앞 눈 치우기', '빙판길 안전운전', '한파 대비 수도계량기 보온']],
  [[date(1, 10), date(2, 15)], ['설 명절 고향 방문을 환영합니다']],
  [ALL, ['깨끗한 마을 쓰레기 불법투기 금지', '음주운전은 범죄입니다', '어르신 보행자를 보호합시다', '빈집 정비 신청 안내']],
];

/** Public notices for the boards of a day, the ones of the season first */
export const noticesOn = day => NOTICES.filter(([[from, to]]) => within(day, from, to)).flatMap(([, texts]) => texts);
