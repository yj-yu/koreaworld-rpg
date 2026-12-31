// Outbound terminal rows [first, last, departures] in minutes since midnight.
// Source: MOLIT and Korea National Railway, KOGL Type 1, via iseohyun/transit.
// June 2026 snapshot in public/data/metro-times/{busan,daegu}.json.
// A first/last range does not imply a train at every minute in between.
import { fmt, pick, step } from './kit.js';

export const terminals = [
  ['경남 양산시', 'busan-2', '양산', 'Yangsan', [312, 1404, 152], [312, 1404, 141]],
  ['경남 김해시', 'busan-bgl', '가야대', 'Kaya University', [300, 1399, 197], [300, 1399, 197]],
  ['경북 경산시', 'daegu-1', '하양', 'Hayang', [330, 1377, 74], [330, 1377, 61]],
  ['경북 경산시', 'daegu-2', '영남대', 'Yeungnam University', [330, 1386, 146], [330, 1386, 122]],
];
export const cities = [...new Set(terminals.map(t => t[0]))];

const clock = m => [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':');

export function build({ cityId, en, random }) {
  const stops = terminals.filter(s => s[0] === cityId);
  if (!stops.length) return [];
  const [, , ko, english, wd, hol] = pick(stops, random);
  const t = (ko, english) => en ? english : ko;
  const day = pick([0, 1], random);
  const title = day ? t('휴일', 'holiday') : t('평일', 'weekday');
  const [first, last, count] = day ? hol : wd;
  const span = last - first;
  const window = step(
    t(`2026년 6월 자료로 읽는 ${ko} 출발 ${title} 시간표예요. 첫차 ${clock(first)}부터 막차 ${clock(last)}까지 몇 분 차이인가요?`,
      `Read the June 2026 archive for departures from ${english} on a ${title}. How many minutes separate the first train at ${clock(first)} and the last at ${clock(last)}?`),
    fmt(span), [fmt(span + 60), fmt(span - 60)],
    t(`자정부터 ${first}분과 ${last}분 사이의 차이에요. 실제 이용 전에는 최신 시간을 확인해요.`,
      `These are minute ${first} and minute ${last} after midnight. Check current times before traveling.`));
  const intervals = step(
    t(`그 방향 열차는 하루 ${count}회 출발해요. 첫차부터 막차까지 이웃한 출발 사이의 간격은 몇 개일까요?`,
      `There are ${count} departures in that direction. How many intervals separate consecutive departures from first to last?`),
    fmt(count - 1), [fmt(count), fmt(count + 1)],
    t(`첫차에는 앞차가 없으니 ${count - 1}개예요.`,
      `The first departure has no predecessor, leaving ${count - 1} intervals.`));
  const seconds = Math.round(span * 60 / (count - 1));
  const headway = step(
    t(`${span}분에 간격이 ${count - 1}개예요. 평균 간격을 초 단위로 반올림하면 몇 초인가요?`,
      `There are ${span} minutes across ${count - 1} intervals. What is the mean interval in seconds, rounded to the nearest second?`),
    fmt(seconds), [fmt(seconds - 60), fmt(seconds + 60)],
    t(`${span * 60}초를 간격 수로 나눠요. 시간대마다 배차는 다를 수 있어요.`,
      `Divide ${span * 60} seconds by the interval count. Actual gaps can vary throughout the day.`));
  const diff = wd[2] - hol[2];
  const comparison = step(
    t(`같은 방향의 평일 출발은 ${wd[2]}회, 휴일은 ${hol[2]}회예요. 평일 이틀을 휴일 이틀로 바꿔 집계하면 출발 횟수는 몇 회 줄까요?`,
      `Compare ${wd[2]} weekday departures and ${hol[2]} holiday departures in this direction. How many departures are lost if two weekdays are replaced by two holidays?`),
    fmt(2 * diff), [fmt(2 * diff + 1), fmt(2 * diff + 2)],
    t(`하루 차이는 ${diff}회예요. 이틀이면 ${2 * diff}회예요.`,
      `The difference is ${diff} per day, or ${2 * diff} over two days.`));
  return [window, intervals, headway, comparison];
}
