// The counters are journeys, not unique passengers. Daily averages below
// divide annual totals by calendar days, not the number of operating days.
import { stations } from './stations.js';
import { fmt, pick, step } from './kit.js';
export { cities } from './stations.js';

export function build({ cityId, en, random }) {
  const here = stations.find(s => s[0] === cityId);
  if (!here) return [];
  const t = (ko, english) => en ? english : ko;
  const [, ko, english, on, off] = here;
  const name = t(ko, english);
  const total = on + off, gap = Math.abs(on - off);
  const direction = on > off ? t('승차', 'boardings') : t('하차', 'alightings');
  const balance = step(
    t(`2025년 ${name} 간선여객열차 승차 ${fmt(on)}건, 하차 ${fmt(off)}건을 기록했어요. 두 건수의 차이는 얼마인가요?`,
      `In 2025, ${name} recorded ${fmt(on)} intercity rail boardings and ${fmt(off)} alightings. What is the absolute difference?`),
    fmt(gap), [fmt(total), fmt(gap + 100)],
    t(`${direction} 쪽이 ${fmt(gap)}건 더 많아요. 같은 사람이 여러 번 탈 수 있어요.`,
      `For ${direction}, the excess was ${fmt(gap)}. A passenger can travel more than once.`));
  const useBoarding = pick([true, false], random);
  const counter = useBoarding ? t('승차', 'boardings') : t('하차', 'alightings');
  const count = useBoarding ? on : off;
  const mean = Math.round(count / 365);
  const average = step(
    t(`같은 역의 연간 ${counter} ${fmt(count)}건을 365일로 나눠요. 하루 평균을 정수로 반올림하면 몇 건인가요?`,
      `For ${counter} at the same station, spread ${fmt(count)} events across 365 days. What is the daily mean rounded to a whole event?`),
    fmt(mean), [fmt(mean - 1), fmt(mean + 1)],
    t(`기준은 달력의 365일이에요. 평균 ${fmt(mean)}건은 특정 날짜의 실적을 뜻하지 않아요.`,
      `The denominator is 365 calendar days. The mean of ${fmt(mean)} is not an observation for a particular date.`));
  const batch = pick([100, 250, 500], random);
  const pages = Math.ceil(count / batch);
  const remaining = pages * batch - count;
  const storage = step(
    t(`모의 기록부 한 장에 ${batch}건씩 적어요. ${fmt(count)}건을 빈칸 없이 순서대로 적고 나면 마지막 장에 몇 칸이 남나요?`,
      `A mock register holds ${batch} events per page. After entering ${fmt(count)} events consecutively, how many spaces remain on the last page?`),
    fmt(remaining), [fmt((remaining + 1) % batch), fmt((remaining + 2) % batch)],
    t(`${fmt(pages)}장에 들어가는 ${fmt(pages * batch)}칸에서 기록 건수를 빼요.`,
      `Across ${fmt(pages)} pages there are ${fmt(pages * batch)} spaces. Subtract the event count.`));
  const other = pick(stations.filter(s => s !== here && s[0].split(' ')[0] === cityId.split(' ')[0]), random);
  const otherName = other[en ? 2 : 1], otherTotal = other[3] + other[4];
  const candidates = [name, otherName, t('두 역이 같음', 'Same total')];
  const i = total === otherTotal ? 2 : total > otherTotal ? 0 : 1;
  const compare = step(
    t(`2025년 승하차를 합해 비교해요. ${name}은 승차 ${fmt(on)}건과 하차 ${fmt(off)}건, ${otherName}은 승하차 합계 ${fmt(otherTotal)}건이에요. 어느 역이 더 많나요?`,
      `Compare 2025 combined traffic. ${name} had ${fmt(on)} boardings and ${fmt(off)} alightings. ${otherName} had ${fmt(otherTotal)} combined. Which station had more?`),
    candidates[i], candidates.filter((_, j) => i !== j),
    t(`${name}의 합계는 ${fmt(total)}건이에요. 두 역의 차이는 ${fmt(Math.abs(total - otherTotal))}건이에요.`,
      `${name} totals ${fmt(total)} events. The two stations differ by ${fmt(Math.abs(total - otherTotal))} events.`));
  return [balance, average, storage, compare];
}
