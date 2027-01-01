import { fmt, int, pick } from './kit.js';
import { count, measure } from './outdoors.js';

// Simulate the last few spaces even at large sites. The figures for cars,
// passengers and shuttle services below describe the exercise alone.
function shuttle(cap, en, random) {
  const free = int(2, Math.min(cap - 1, 12), random);
  const overflow = int(3, 9, random);
  const cars = free + overflow;
  const people = int(2, 4, random);
  const passengers = people * overflow;
  const seats = int(4, 7, random);
  const trips = Math.ceil(passengers / seats);
  return [
    count(en
      ? `Simulate a weekend rush. Of ${fmt(cap)} registered parking spaces, ${fmt(cap - free)} are occupied. How many cars can still park?`
      : `주말 혼잡을 가정해요. 자료에 나온 주차 공간 ${fmt(cap)}면 중 ${fmt(cap - free)}면을 사용 중이면 몇 대까지 더 주차할 수 있을까요?`,
    free, [free - 1, free + 1], en
      ? `Each car needs one space. ${fmt(cap)} - ${fmt(cap - free)} = ${free}.`
      : `한 대에 한 면씩 쓰니 ${fmt(cap)} - ${fmt(cap - free)} = ${free}대예요.`),
    count(en
      ? `${cars} cars arrive together. With ${free} free spaces, how many must go to a separate lot?`
      : `자동차 ${cars}대가 함께 왔어요. 빈자리가 ${free}면이면 몇 대가 다른 주차장으로 가야 할까요?`,
    overflow, [cars, free], en
      ? `Direct ${cars} - ${free} = ${overflow} cars to the other lot.`
      : `도착한 차에서 주차한 차를 빼요. ${cars} - ${free} = ${overflow}대예요.`),
    count(en
      ? `Each of the ${overflow} diverted cars carries ${people} visitors including the driver. Everyone takes a shuttle. How many passengers is that?`
      : `다른 곳에 주차한 ${overflow}대에 운전자 포함 ${people}명씩 탔어요. 모두 셔틀로 갈아타면 승객은 몇 명일까요?`,
    passengers, [overflow * (people - 1), cars * people], en
      ? `Drivers are included. ${overflow} × ${people} = ${passengers} passengers.`
      : `운전자를 따로 더하지 않아요. ${overflow} × ${people} = ${passengers}명이에요.`),
    count(en
      ? `The shuttle carries ${seats} passengers per run. What is the minimum number of runs to bring all ${passengers} visitors?`
      : `셔틀이 한 번에 승객 ${seats}명을 태워요. ${passengers}명을 다 데려오려면 최소 몇 번 운행해야 할까요?`,
    trips, [trips - 1, trips + 1], en
      ? `Round up to include everyone. ${trips} runs offer ${trips * seats} seats.`
      : `한 명도 남기지 않게 올림해요. ${trips}번 운행하면 ${trips * seats}자리예요.`),
  ];
}

function carpool(cap, en, random) {
  const spaces = int(2, Math.min(10, cap - 1), random);
  const seats = int(3, 5, random);
  const group = seats * spaces - int(1, seats - 1, random);
  const drivers = Math.ceil(group / seats);
  const fare = pick([1200, 1500, 2000], random);
  const saving = fare * (group - drivers);
  return [
    count(en
      ? `Try a carpool plan. Set aside ${fmt(cap - spaces)} of ${fmt(cap)} recorded spaces for other guests. How many spaces remain for your group?`
      : `가상 카풀을 계획해요. 자료상 주차 공간 ${fmt(cap)}면 중 ${fmt(cap - spaces)}면을 다른 손님에게 남기면 우리 일행은 몇 면을 쓸 수 있을까요?`,
    spaces, [spaces - 1, spaces + 1], en
      ? `The group can use ${fmt(cap)} - ${fmt(cap - spaces)} = ${spaces} spaces.`
      : `다른 손님 몫을 빼면 ${fmt(cap)} - ${fmt(cap - spaces)} = ${spaces}면이에요.`),
    count(en
      ? `For ${group} travellers using cars with ${seats} seats including the driver, how many cars must you bring at minimum?`
      : `${group}명이 운전석 포함 ${seats}인승 차로 와요. 최소 몇 대가 필요할까요?`,
    drivers, [drivers - 1, drivers + 1], en
      ? `${drivers - 1} cars carry only ${seats * (drivers - 1)} people. Bring ${drivers} cars.`
      : `${drivers - 1}대는 ${seats * (drivers - 1)}명까지만 태우므로 ${drivers}대가 필요해요.`),
    count(en
      ? `Instead of ${group} separate cars, the group brings ${drivers}. How many fewer vehicles make the journey?`
      : `각자 출발하면 ${group}대지만 함께 타면 ${drivers}대예요. 운행하는 차가 몇 대 줄었을까요?`,
    group - drivers, [drivers, group], en
      ? `Subtract the cars still travelling. ${group} - ${drivers} = ${group - drivers}.`
      : `원래 대수에서 실제 대수를 빼요. ${group} - ${drivers} = ${group - drivers}대예요.`),
    count(en
      ? `Assume each car trip costs ${fmt(fare)} won. How many won do you save by avoiding ${group - drivers} trips?`
      : `차 한 대당 이동비를 ${fmt(fare)}원으로 가정해요. ${group - drivers}대를 줄였다면 몇 원을 아꼈을까요?`,
    saving, [drivers * fare, group * fare], en
      ? `Each avoided trip saves the same amount. ${group - drivers} × ${fmt(fare)} = ${fmt(saving)} won.`
      : `줄인 대수에 이동비를 곱해요. ${group - drivers} × ${fmt(fare)} = ${fmt(saving)}원이에요.`),
  ];
}

function turnover(cap, en, random) {
  const free = int(1, Math.min(6, cap - 2), random);
  const out = int(2, Math.min(9, cap - free), random);
  const slots = free + out;
  const waiting = int(1, 8, random);
  const rate = int(2, 4, random);
  const periods = Math.ceil(waiting / rate);
  return [
    count(en
      ? `Practise directing traffic. The register lists ${fmt(cap)} spaces. Imagine ${free} are vacant. How many cars are parked?`
      : `가상 주차 안내를 맡아요. 등록된 주차 공간 ${fmt(cap)}면 중 ${free}면이 비어 있다면 차가 몇 대 주차돼 있을까요?`,
    cap - free, [cap, free], en
      ? `Occupied spaces equal ${fmt(cap)} - ${free} = ${fmt(cap - free)}.`
      : `전체에서 빈자리를 빼면 ${fmt(cap)} - ${free} = ${fmt(cap - free)}대예요.`),
    count(en
      ? `There are ${free} free spaces. Another ${out} cars leave before arrivals begin. How many cars may enter?`
      : `빈자리가 ${free}면일 때 차 ${out}대가 더 나가요. 이제 몇 대까지 받을 수 있을까요?`,
    slots, [out, free], en
      ? `${free} free spaces plus ${out} departures make ${slots} spaces.`
      : `빈자리에 출차 대수를 더해요. ${free} + ${out} = ${slots}면이에요.`),
    count(en
      ? `${slots + waiting} cars request the ${slots} free spaces. After filling them, how many cars are still waiting?`
      : `차 ${slots + waiting}대가 빈자리 ${slots}면을 기다려요. 자리를 다 채우면 대기 차량은 몇 대일까요?`,
    waiting, [slots, slots + waiting], en
      ? `The remaining queue is ${slots + waiting} - ${slots} = ${waiting} cars.`
      : `입장한 차를 빼면 ${slots + waiting} - ${slots} = ${waiting}대가 남아요.`),
    count(en
      ? `Every 15 minutes ${rate} spaces open up. Nobody else joins the queue of ${waiting} cars. In how many minutes can the last car park?`
      : `15분마다 ${rate}면씩 자리가 나요. 새로 오는 차가 없다면 대기 차량 ${waiting}대 중 마지막 차는 몇 분 뒤에 주차할 수 있을까요?`,
    periods * 15, [periods, waiting * 15], en
      ? `It takes ${periods} intervals of 15 minutes to clear the queue, or ${periods * 15} minutes.`
      : `마지막 차까지 받으려면 15분씩 ${periods}번 기다려요. 모두 ${periods * 15}분이에요.`),
  ];
}

export function build({row, en, random}) {
  const cap = measure(row, 'attraction');
  return cap >= 5 ? pick([shuttle, carpool, turnover], random)(cap, en, random) : [];
}
