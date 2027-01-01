// A tabletop dispatch game. Timetables and group sizes are invented for
// each round. The only geographic inputs are points on the city's circuit.
import { fmt, int, pick, step } from './kit.js';
import { survey } from './survey.js';

function clock(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(v => String(v).padStart(2, '0')).join(':');
}

export function build({ cityId, en, random }) {
  const data = survey(cityId, en, random);
  if (!data) return [];
  const { points: [a, b, c], legs: [ab, bc, ca] } = data;
  const t = (ko, english) => en ? english : ko;
  const min = n => fmt(n) + t('분', ' min');
  const count = n => fmt(n) + t('대', ' shuttles');

  const party = int(23, 55, random);
  const seats = pick([8, 11, 14], random);
  const usable = seats - 1;
  const fleet = Math.ceil(party / usable);
  const assembly = step(
    t(`모의 답사 ${a.label} → ${b.label} → ${c.label}. 참가자 ${party}명이 함께 출발해요. 차량마다 승객석 ${seats}개 중 하나는 안내석이에요. 최소 몇 대가 필요한가요?`,
      `Simulated trip, ${a.label} → ${b.label} → ${c.label}. All ${party} participants leave together. Each shuttle has ${seats} passenger seats including one reserved for a guide. What is the minimum fleet?`),
    count(fleet), [count(fleet - 1), count(fleet + 1)],
    t(`한 대에 참가자 ${usable}명씩 타요. ${fleet - 1}대에는 ${(fleet - 1) * usable}명만 탈 수 있어요.`,
      `Each shuttle carries ${usable} participants. With ${fleet - 1} shuttles only ${(fleet - 1) * usable} fit.`));

  const start = 480 + int(0, 18, random) * 5;
  const speed = pick([200, 250, 300], random);
  const travel = leg => Math.ceil(leg.meters / speed);
  const first = travel(ab), second = travel(bc), last = travel(ca);
  const stop = pick([10, 15, 20], random);
  const ready = start + first + stop;
  const arrival = step(
    t(`A에서 ${clock(start)}에 출발해요. 게임 속 차량은 A와 B 사이 약 ${fmt(ab.meters)} m를 분당 ${speed} m씩 직선으로 가요. 이동 시간을 분 단위로 올리고 B에 ${min(stop)} 머물면 언제 다시 출발하나요?`,
      `Leave A at ${clock(start)}. In the game the shuttle goes straight to B, about ${fmt(ab.meters)} m at ${speed} m per minute. Round travel up to whole minutes and stay ${min(stop)}. When do you leave B?`),
    clock(ready), [clock(ready - stop), clock(ready + 1)],
    t(`이동 ${min(first)}에 체류 ${min(stop)}을 더하면 출발 후 ${min(first + stop)}이에요.`,
      `Travel takes ${min(first)} and the visit takes ${min(stop)}, totaling ${min(first + stop)}.`));

  const cycle = pick([10, 12, 15, 20], random);
  const wait = int(0, cycle - 1, random);
  const atC = ready + second;
  const entry = atC + wait;
  const previous = entry - cycle;
  const slot = step(
    t(`B에서 ${clock(ready)}에 떠나 C까지 ${min(second)} 걸려요. 모의 해설은 ${clock(previous)}부터 ${min(cycle)} 간격으로 시작해요. 도착 즉시 참여할 수 있다면 가장 빠른 시작은 언제인가요?`,
      `Leave B at ${clock(ready)}. C is ${min(second)} away. Simulated talks start at ${clock(previous)} and repeat every ${min(cycle)}. You may join at the start time. Which is the first talk you can attend?`),
    clock(entry), [clock(previous), clock(entry + cycle)],
    t(`도착은 ${clock(atC)}예요. 그때부터 ${min(wait)} 기다리면 ${clock(entry)} 해설을 들어요.`,
      `Arrive at ${clock(atC)}. Wait ${min(wait)} for the ${clock(entry)} talk.`));

  const talk = pick([20, 25, 30], random);
  const margin = int(4, 18, random);
  const deadline = entry + talk + last + margin;
  const dispatch = step(
    t(`C에서 ${clock(entry)}에 시작한 해설이 ${min(talk)} 동안 이어져요. A까지 귀환에 ${min(last)} 걸리고 ${clock(deadline)}까지 돌아와야 해요. 해설 뒤 자유 시간은 최대 몇 분인가요?`,
      `At C the ${clock(entry)} talk lasts ${min(talk)}. Allow ${min(last)} to return to A by ${clock(deadline)}. How much free time can you take after the talk?`),
    min(margin), [min(margin + last), min(margin - 1)],
    t(`해설은 ${clock(entry + talk)}에 끝나고 늦어도 ${clock(deadline - last)}에는 떠나야 해요.`,
      `The talk ends at ${clock(entry + talk)} and the latest departure is ${clock(deadline - last)}.`));

  const total = ab.meters + bc.meters + ca.meters;
  const log = step(
    t(`차량 ${count(fleet)}가 모두 같은 모의 코스를 달려요. 세 구간은 각각 ${fmt(ab.meters)}, ${fmt(bc.meters)}, ${fmt(ca.meters)} m예요. 차량 전체 이동 거리를 합하면 몇 미터인가요?`,
      `All ${count(fleet)} complete the same simulated loop. The legs measure ${fmt(ab.meters)}, ${fmt(bc.meters)} and ${fmt(ca.meters)} m. What is the combined fleet distance in meters?`),
    fmt(total * fleet), [fmt(total), fmt((total - ca.meters) * fleet)],
    t(`한 바퀴 ${fmt(total)} m에 차량 수 ${fleet}을 곱해요. 참가자 수와 무관해요.`,
      `Multiply the ${fmt(total)} m loop by ${fleet} vehicles. Passenger count does not affect the distance.`));
  return [assembly, arrival, slot, dispatch, log];
}
