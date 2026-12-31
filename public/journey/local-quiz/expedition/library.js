// A survey gives seat and book totals, never live occupancy or circulation.
// Both scenarios are fictional events run against the same recorded limits.
import { int, pick, fmt, step } from './kit.js';

function survey(row) {
  if (row?.[1] !== 'library' || row[6] !== '15013109') return;
  const a = /도서 ([\d,]+)권과 열람 좌석 ([\d,]+)석/.exec(row[4]);
  const b = / ([\d,]+) books and ([\d,]+) reading seats\./.exec(row[5]);
  if (!a || !b || a[1] !== b[1] || a[2] !== b[2]) return;
  const amounts = a.slice(1).map(v => /^(?:[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d+)$/.test(v)
    ? Number(v.replaceAll(',', '')) : NaN);
  if (amounts[0] >= 100 && amounts[0] <= 10000000 && amounts[1] >= 16 && amounts[1] <= 100000)
    return amounts;
}

export function build({row, en, random}) {
  const limits = survey(row);
  if (!limits) return [];
  const [books, seats] = limits;
  const say = (ko, english) => en ? english : ko;
  const number = (n, suffix) => say(fmt(n) + suffix, fmt(n));
  const around = (n, suffix) => [n - 1,n + 1].map(v => number(v, suffix));
  const moving = pick([false,true], random);
  const unit = int(3,6,random);
  const reserve = int(1,Math.floor(seats / 3),random);
  const people = Math.floor((seats - reserve) / unit) * unit;
  const teams = people / unit;
  const title = moving ? say('모의 장서 점검', 'Practice inventory') : say('모의 독서 모임', 'Practice book club');
  const result = [
    step(say(`${title}을 준비해요. 자료에 나온 ${fmt(seats)}석 중 ${fmt(reserve)}석을 비워 두고 ${unit}명씩 앉히면 온전한 팀이 최대 몇 팀일까요?`,
             `${title}. Set aside ${fmt(reserve)} of the ${fmt(seats)} seats in the survey. How many complete teams of ${unit} fit?`),
      number(teams,'팀'), around(teams,'팀'),
      say(`사용할 수 있는 ${fmt(seats - reserve)}석에 팀원 ${fmt(people)}명이 앉고 ${seats - reserve - people}석이 더 남아요.`,
          `Of ${fmt(seats - reserve)} available seats, teams fill ${fmt(people)} and leave ${seats - reserve - people} unused.`)),
  ];

  if (moving) {
    const batch = pick([10,20,25], random);
    const boxes = Math.floor(books / batch);
    const loads = Math.ceil(boxes / teams);
    const final = boxes - teams * (loads - 1);
    const minutes = int(2,5,random);
    result.push(step(
      say(`자료에 나온 도서 ${fmt(books)}권을 ${batch}권씩 묶어 점검해요. 부족한 마지막 묶음은 따로 두면 꽉 찬 묶음은 몇 개일까요?`,
          `Group the ${fmt(books)} recorded books into bundles of ${batch} for inspection. Setting loose books aside, how many full bundles are there?`),
      number(boxes,'묶음'), around(boxes,'묶음'),
      say(`${fmt(boxes * batch)}권을 묶으면 낱권은 ${books % batch}권입니다.`,
          `${fmt(boxes * batch)} books fill complete bundles with ${books % batch} loose books.`)));
    result.push(step(
      say(`${fmt(teams)}팀이 한 차례에 한 팀당 한 묶음씩 점검해요. ${fmt(boxes)}묶음을 끝내려면 최소 몇 차례가 필요할까요?`,
          `Each of ${fmt(teams)} teams checks one bundle per round. What is the fewest rounds to check ${fmt(boxes)} bundles?`),
      number(loads,'차례'), around(loads,'차례'),
      say(`${fmt(loads - 1)}차례 뒤에도 ${fmt(final)}묶음이 남아요.`,
          `After ${fmt(loads - 1)} rounds there are still ${fmt(final)} bundles left.`)));
    const rest = int(2,4,random);
    const elapsed = loads * minutes + Math.floor((loads - 1)/rest) * 5;
    result.push(step(
      say(`총 ${fmt(loads)}차례를 한 차례에 ${minutes}분씩 진행해요. ${rest}차례마다 일이 남아 있을 때만 5분 쉬면 총 몇 분일까요?`,
          `Each of ${fmt(loads)} rounds takes ${minutes} minutes. Rest for 5 minutes every ${rest} rounds only if work remains. How many minutes in total?`),
      number(elapsed,'분'), [Math.max(0,elapsed - 5),elapsed + 5].map(n => number(n,'분')),
      say(`점검 ${fmt(loads * minutes)}분에 휴식 ${fmt(Math.floor((loads - 1)/rest))}회를 더해요.`,
          `Allow ${fmt(loads * minutes)} minutes of work plus ${fmt(Math.floor((loads - 1)/rest))} breaks.`)));
  } else {
    const per = int(2,5,random);
    const target = teams * per;
    const chosen = Math.min(books, target);
    const usable = Math.min(teams, Math.floor(books / per));
    const cart = int(6,12,random);
    const journeys = Math.ceil(chosen / cart);
    const display = int(1,per - 1,random);
    const returns = chosen - usable * display;
    result.push(step(
      say(`팀마다 ${per}권씩 총 ${fmt(teams)}팀을 위해 책을 골라요. 자료상 장서 ${fmt(books)}권에서 모자라면 전부 꺼냅니다. 몇 권을 꺼낼까요?`,
          `Pick ${per} books for each of ${fmt(teams)} teams. If short, take all ${fmt(books)} recorded books. How many do you take?`),
      number(chosen,'권'), around(chosen,'권'),
      say(`필요한 ${fmt(target)}권과 장서 ${fmt(books)}권 중 작은 쪽을 택해요.`,
          `Take the smaller of ${fmt(target)} requested and ${fmt(books)} available.`)));
    result.push(step(
      say(`책을 한 번에 ${cart}권까지 옮길 수 있어요. ${fmt(chosen)}권을 전부 옮기려면 최소 몇 번 실어야 할까요?`,
          `One trolley holds up to ${cart} books. What is the fewest loads to move ${fmt(chosen)} books?`),
      number(journeys,'번'), around(journeys,'번'),
      say(`${fmt(journeys - 1)}번 가득 싣고 마지막에 ${chosen - (journeys - 1) * cart}권을 실어요.`,
          `After ${fmt(journeys - 1)} full loads, the last holds ${chosen - (journeys - 1) * cart} books.`)));
    result.push(step(
      say(`${fmt(chosen)}권을 ${per}권씩 나눠 완성한 세트마다 ${display}권씩 전시해요. 낱권까지 포함해 반납할 책은 몇 권일까요?`,
          `Make sets of ${per} from the ${fmt(chosen)} books. Display ${display} from each complete set. How many go back, including loose books?`),
      number(returns,'권'), around(returns,'권'),
      say(`${fmt(usable)}세트에서 ${fmt(usable * display)}권을 전시하고 나머지를 반납해요.`,
          `${fmt(usable)} sets contribute ${fmt(usable * display)} display books. Return the rest.`)));
  }
  return result;
}
