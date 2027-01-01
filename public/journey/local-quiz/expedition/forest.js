import { fmt, int, pick } from './kit.js';
import { count, measure } from './outdoors.js';

// Capacity refers to visitors. It gives no information about the number
// of cabin beds, campsites or available reservations.
function fieldSchool(cap, en, random) {
  const reserve = int(3, 8, random);
  const here = cap - int(32, Math.min(70, cap - reserve), random);
  const places = cap - here - reserve;
  const kids = int(4, 7, random);
  const size = kids + 1;
  const teams = Math.floor(places / size);
  const children = teams * kids;
  const spare = places - teams * size;
  const waiting = size - spare;
  return [
    count(en
      ? `Simulate a forest school. Use the recorded limit of ${fmt(cap)} visitors. With ${fmt(here)} inside and ${reserve} places held for guides, how many places can the school use?`
      : `가상 숲 학교를 열어요. 기록된 수용 인원 ${fmt(cap)}명 중 ${fmt(here)}명이 입장했고 해설사 자리 ${reserve}개를 비워 두면 학교에 몇 자리가 남을까요?`,
    places, [places + reserve, places - reserve], en
      ? `Deduct both visitors and reserved places. ${fmt(cap)} - ${fmt(here)} - ${reserve} = ${places}.`
      : `입장객과 해설사 자리를 모두 빼요. ${fmt(cap)} - ${fmt(here)} - ${reserve} = ${places}자리예요.`),
    count(en
      ? `Each class brings ${kids} children and one teacher. How many whole classes fit in the ${places} school places?`
      : `한 반은 어린이 ${kids}명과 교사 한 명이에요. 학교 몫 ${places}자리에 몇 반까지 함께 들어갈 수 있을까요?`,
    teams, [Math.floor(places / kids), teams - 1], en
      ? `Each class needs ${size} places including its teacher. ${teams} classes use ${teams * size} places.`
      : `교사를 포함해 한 반에 ${size}자리씩 필요해요. ${teams}개 반이 ${teams * size}자리를 써요.`),
    count(en
      ? `Give a sketchbook to each child in the ${teams} classes of ${kids} children. Teachers have their own. How many books are needed?`
      : `각 반 어린이 ${kids}명에게만 관찰 수첩을 한 권씩 줘요. ${teams}개 반에 모두 몇 권이 필요할까요?`,
    children, [teams * size, places], en
      ? `Only the children need books. ${teams} × ${kids} = ${children}.`
      : `어린이 수만 세면 ${teams} × ${kids} = ${children}권이에요.`),
    count(en
      ? `Of the ${places} school places, ${teams * size} are now taken. How many people must leave before another class of ${size} can enter together?`
      : `학교 몫 ${places}자리 중 ${teams * size}자리를 사용해요. 다음 반 ${size}명이 함께 들어오려면 최소 몇 명이 먼저 나가야 할까요?`,
    waiting, [spare, size], en
      ? `There are ${spare} spare places. The class still needs ${size} - ${spare} = ${waiting}.`
      : `빈자리는 ${spare}개예요. ${size} - ${spare} = ${waiting}자리가 더 필요해요.`),
  ];
}

function shifts(cap, en, random) {
  const free = int(5, 14, random);
  const leaving = int(8, 16, random);
  const arriving = free + leaving + int(2, 8, random);
  const admitted = free + leaving;
  const queue = arriving - admitted;
  const perWalk = int(3, 6, random);
  const walks = Math.ceil(queue / perWalk);
  return [
    count(en
      ? `In a mock gate shift, ${fmt(cap - free)} of the recorded ${fmt(cap)} visitor places are taken. How many people can enter immediately?`
      : `가상 입장 관리에 도전해요. 자료상 정원 ${fmt(cap)}명 중 ${fmt(cap - free)}명이 안에 있어요. 지금 몇 명까지 더 받을 수 있을까요?`,
    free, [free * 2, free - 1], en
      ? `Subtract those inside from the limit. ${fmt(cap)} - ${fmt(cap - free)} = ${free}.`
      : `정원에서 입장객을 빼요. ${fmt(cap)} - ${fmt(cap - free)} = ${free}명이에요.`),
    count(en
      ? `There are ${free} free places. Before the next group arrives, ${leaving} visitors leave. How many places are now free?`
      : `빈자리가 ${free}개일 때 다음 일행이 오기 전에 ${leaving}명이 나가요. 이제 빈자리는 몇 개일까요?`,
    admitted, [free, leaving], en
      ? `Each departure releases one place. ${free} + ${leaving} = ${admitted}.`
      : `한 명이 나갈 때마다 한 자리가 생겨요. ${free} + ${leaving} = ${admitted}개예요.`),
    count(en
      ? `A group of ${arriving} agrees to split up. Fill the ${admitted} free places. How many people wait outside?`
      : `${arriving}명이 나눠 들어가기로 했어요. 빈자리 ${admitted}개를 다 채우면 몇 명이 밖에서 기다릴까요?`,
    queue, [arriving - free, arriving - leaving], en
      ? `The queue holds ${arriving} - ${admitted} = ${queue} people.`
      : `도착 인원에서 입장 인원을 빼면 ${arriving} - ${admitted} = ${queue}명이 남아요.`),
    count(en
      ? `The forest is full. Every ten minutes ${perWalk} people leave. How many minutes until all ${queue} waiting visitors are inside if nobody else arrives?`
      : `숲의 정원이 찼어요. 10분마다 ${perWalk}명씩 나가고 새로 오는 사람은 없어요. 기다리는 ${queue}명이 모두 들어가려면 몇 분 걸릴까요?`,
    walks * 10, [walks, (walks + 1) * 10], en
      ? `Every ten minutes, up to ${perWalk} can enter. After ${walks} intervals, ${walks * 10} minutes have passed.`
      : `한 번에 ${perWalk}명씩 들어갈 수 있으니 ${walks}번 기다려야 해요. 모두 ${walks * 10}분이에요.`),
  ];
}

function soundWalk(cap, en, random) {
  const group = int(12, 30, random);
  const spare = int(1, 6, random);
  const groupSize = int(4, 7, random);
  const groups = Math.ceil(group / groupSize);
  const gap = int(3, 8, random);
  const last = (groups - 1) * gap;
  const duration = int(12, 24, random);
  return [
    count(en
      ? `Plan a mock listening walk. Of ${fmt(cap)} recorded visitor places, ${fmt(cap - group - spare)} are in use. Keep ${spare} free for other visitors. How many walkers can join?`
      : `숲 소리 산책을 가상으로 준비해요. 기록된 정원 ${fmt(cap)}명 중 ${fmt(cap - group - spare)}명이 안에 있어요. 다른 방문객 몫 ${spare}자리를 남기면 최대 몇 명이 산책에 참여할까요?`,
    group, [group + spare, group - spare], en
      ? `The walk has ${group + spare} free places minus ${spare} held back, leaving ${group}.`
      : `빈자리 ${group + spare}개 중 ${spare}개를 남기면 ${group}명이 참여해요.`),
    count(en
      ? `To hear quiet sounds, split the ${group} walkers into groups of at most ${groupSize}. What is the minimum number of groups?`
      : `작은 소리도 들리도록 ${group}명이 한 조에 최대 ${groupSize}명씩 움직여요. 최소 몇 조가 필요할까요?`,
    groups, [groups - 1, groups + 1], en
      ? `Include any smaller last group. ${groups} groups have room for up to ${groups * groupSize} walkers.`
      : `마지막 소규모 조도 포함해요. ${groups}개 조는 최대 ${groups * groupSize}명까지 받아요.`),
    count(en
      ? `The first of ${groups} groups leaves now. Another leaves every ${gap} minutes. How many minutes until the last group starts?`
      : `${groups}개 조 중 첫 조가 지금 출발해요. ${gap}분 간격으로 떠나면 마지막 조는 몇 분 뒤에 출발할까요?`,
    last, [groups * gap, (groups - 2) * gap], en
      ? `There are ${groups - 1} gaps between departures. The wait is ${last} minutes.`
      : `출발 사이의 간격은 ${groups - 1}번이라 ${last}분 기다려요.`),
    count(en
      ? `The last group starts ${last} minutes after the first. Each walk lasts ${duration} minutes. How many minutes from first departure to last return?`
      : `마지막 조는 첫 조보다 ${last}분 늦게 떠나요. 산책에 ${duration}분씩 걸리면 첫 출발부터 마지막 귀환까지 몇 분일까요?`,
    last + duration, [duration, last], en
      ? `Add the final walk to the wait. ${last} + ${duration} = ${last + duration} minutes.`
      : `대기 시간에 산책 시간을 더해요. ${last} + ${duration} = ${last + duration}분이에요.`),
  ];
}

export function build({row, en, random}) {
  const cap = measure(row, 'forest');
  if (cap < 60) return [];
  return pick([fieldSchool, shifts, soundWalk], random)(cap, en, random);
}
