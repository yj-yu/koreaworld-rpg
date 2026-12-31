// These exercises use the game's route model. No actual departure times
// or guaranteed connections are inferred from the cumulative seconds.
import { RAIL_DATA } from '../../rail-data.js';
import { stations } from './stations.js';
import { fmt, pick, step } from './kit.js';
export { cities } from './stations.js';

function link(line, from, to) {
  const a = line[2].indexOf(from), b = line[2].indexOf(to);
  return {
    stops: Math.abs(a - b),
    seconds: Math.abs(line[3][b] - line[3][a]),
  };
}

// Choose a simple change between two named lines. Exclude a reversal
// through a station already visited and journeys with a direct service.
export function connections(cityId) {
  const origin = stations.find(s => s[0] === cityId);
  if (!origin) return [];
  const names = new Map(stations.map(s => [s[1], s]));
  const station = id => names.get(RAIL_DATA.stations[id][0]);
  const from = RAIL_DATA.stations.findIndex(s => s[0] === origin[1]);
  const direct = RAIL_DATA.lines.filter(l => l[2].includes(from));
  const options = [];
  for (const a of direct) for (const b of RAIL_DATA.lines) {
    if (b[2].includes(from)) continue;
    for (const end of b[2]) {
      if (!station(end) || direct.some(l => l[2].includes(end))) continue;
      let best;
      for (const mid of a[2]) {
        if (!station(mid) || !b[2].includes(mid)) continue;
        const segment = (line, x, y) => {
          const i = line[2].indexOf(x), j = line[2].indexOf(y);
          return line[2].slice(Math.min(i, j), Math.max(i, j) + 1);
        };
        const before = segment(a, from, mid);
        if (segment(b, mid, end).some(id => id !== mid && before.includes(id))) continue;
        const first = link(a, from, mid), second = link(b, mid, end);
        const seconds = first.seconds + second.seconds;
        if (best && best.seconds <= seconds) continue;
        best = { origin, via: station(mid), end: station(end), first, second, seconds };
      }
      if (best) options.push(best);
    }
  }
  return options;
}

export function build({ cityId, en, random }) {
  const choices = connections(cityId);
  if (!choices.length) return [];
  const { origin, via, end, first, second, seconds } = pick(choices, random);
  const name = station => station[en ? 2 : 1];
  const t = (ko, english) => en ? english : ko;
  const ride = step(
    t(`게임 철도 모형에서 ${name(origin)} → ${name(via)} 구간은 ${first.stops}칸, ${name(via)} → ${name(end)} 구간은 ${second.stops}칸이에요. 한 칸마다 다음 역이 나와요. 출발역을 포함하고 환승역은 한 번만 세면 역을 몇 번 만날까요?`,
      `Game rail model, ${name(origin)} → ${name(via)} spans ${first.stops} links and ${name(via)} → ${name(end)} spans ${second.stops}. Each link leads to the next stop. Count the start and the shared stop once. How many stops in all?`),
    fmt(first.stops + second.stops + 1), [fmt(first.stops + second.stops), fmt(first.stops + second.stops + 2)],
    t(`첫 구간의 역 ${first.stops + 1}개에 환승 뒤 새로 지나는 ${second.stops}개를 더해요.`,
      `Count ${first.stops + 1} stops on the first leg and ${second.stops} further stops after the change.`));
  const train = step(
    t(`게임의 두 구간 예상 승차 시간은 ${fmt(first.seconds)}초와 ${fmt(second.seconds)}초예요. 환승 대기를 빼고 합한 뒤 분 단위로 반올림하면 몇 분인가요?`,
      `Estimated time aboard is ${fmt(first.seconds)} seconds and ${fmt(second.seconds)} seconds. Exclude transfer time. Add first, then round to the nearest minute, halves up. How many minutes?`),
    fmt(Math.round(seconds / 60)), [fmt(Math.round(seconds / 60) - 1), fmt(Math.round(seconds / 60) + 1)],
    t(`총 ${fmt(seconds)}초를 60으로 나눠 반올림해요.`,
      `Divide the combined ${fmt(seconds)} seconds by 60 and round.`));
  const access = RAIL_DATA.access / 60, change = RAIL_DATA.transfer / 60;
  const travel = Math.round(seconds / 60), total = travel + access + change;
  const door = step(
    t(`게임에서는 승차 ${travel}분에 출발 준비 ${access}분을 한 번만 더하고 환승마다 ${change}분을 더해요. 한 번 갈아타면 총 몇 분인가요?`,
      `The model adds ${travel} minutes aboard, a one-time ${access} minute access allowance and ${change} minutes per change. How many minutes with one change?`),
    fmt(total), [fmt(total + access), fmt(total - change)],
    t(`두 열차를 타도 준비는 한 번이에요. 승차 외에 ${access + change}분이 더 들어요.`,
      `Two trains still require only one access allowance. Add ${access + change} minutes to time aboard.`));
  const margin = pick([5, 10, 15], random);
  const budget = 2 * total + margin;
  const visit = step(
    t(`돌아올 때도 같은 모형으로 ${total}분씩 걸려요. 왕복과 방문에 총 ${budget}분을 쓰면 목적지에 몇 분 머물 수 있나요?`,
      `The return uses the same model, ${total} minutes each way. With ${budget} minutes for the round trip and visit, how many minutes can you stay?`),
    fmt(margin), [fmt(margin + access), fmt(margin + total)],
    t(`왕복에는 준비와 환승을 매번 포함해 ${total * 2}분이 필요해요.`,
      `The two journeys including access and transfer on each take ${total * 2} minutes.`));
  return [ride, train, door, visit];
}
