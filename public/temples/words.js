// What a temple says to the player: its board, what goes on now, the way one behaves. Every line has its English in public/i18n/en.json.
import { clock, gateAt, nextOf } from './day.js';
import { kimchiDay, retreat, toBirthday } from './season.js';

/** Parts of the day somebody in the yard hears or sees begin, told once each */
export const BEGINS = {
  round: '도량석: 스님이 목탁을 치며 도량을 돌아 새벽을 깨웁니다',
  dawnSet: '새벽예불을 알리는 사물이 울립니다. 범종은 {n}번',
  eveningSet: '저녁예불을 알리는 사물이 울립니다. 범종은 {n}번',
  late: '사시예불: 부처님께 마지를 올리는 시간입니다',
  work: '울력: 대중이 함께 도량을 돌봅니다',
};
export const QUIET = '스님들이 쉬는 시간입니다. 조용히 걸어 주세요';
export const CLOSED = '지금은 개방 시간이 아닙니다. 개방 시간 {a}~{b}';

const KIMCHI = ['', '김장 첫날: 밭에서 뽑은 배추를 다듬어 쌓습니다', '김장 둘째 날: 배추를 소금에 절입니다', '김장 셋째 날: 양념을 버무려 독에 담습니다'];

/** Lines of the board in the order they are read: [text, slots] */
export function boardLines(place, t, L) {
  const { day, said } = place;
  const lines = [];
  if (said.includes('close')) lines.push(['{name}. 개방 시간 {a}~{b}', { name: L(place.name), a: clock(day.open ?? day.breakfast), b: clock(t.winter && day.closeWinter ? day.closeWinter : day.close) }]);
  else lines.push(['{name}. 저녁 예불이 끝나면 조용히 해 주세요', { name: L(place.name) }]);
  const next = nextOf(place.table, t.hour, ['round', 'dawnSet', 'late', 'eveningSet']);
  const names = { round: '도량석', dawnSet: '새벽 사물', late: '사시예불', eveningSet: '저녁 사물' };
  lines.push(['다음은 {what} {h}', { what: L(names[next.id]), h: clock(next.from) }]);
  const n = toBirthday(t.ms);
  if (n === 0) lines.push(['오늘은 부처님오신날입니다', {}]);
  else if (n > 0 && t.lanterns) lines.push(['부처님오신날까지 {n}일. 마당에 연등을 달았습니다', { n }]);
  const kimchi = kimchiDay(place, t.ms);
  if (kimchi) lines.push([KIMCHI[kimchi], {}]);
  else if (retreat(t.ms)) lines.push([retreat(t.ms) === 'winter' ? '동안거 중입니다. 선방 가까이 가지 마세요' : '하안거 중입니다. 선방 가까이 가지 마세요', {}]);
  return lines;
}

/** What to tell somebody who comes in now, or null */
export function greeting(place, t) {
  const gate = gateAt(place, t.hour, t.winter);
  if (gate === 'open') return null;
  if (gate === 'quiet') return [QUIET, {}];
  const { day } = place;
  return [CLOSED, { a: clock(day.open ?? day.breakfast), b: clock(t.winter && day.closeWinter ? day.closeWinter : day.close) }];
}
