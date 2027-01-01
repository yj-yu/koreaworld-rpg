import { outingMinutes, walkReceipt } from './cape-walk.js';
import { layout, receipt } from './south-docks.js';
import { CITIES, ROUTES, SERVICE } from '../../traffic-ext/intercity.js';
import { comboPct } from '../../quests/shift.js';

// A self-contained board game. Only coach frequency and the service window
// follow the traffic model. Times, costs, people and work are fictional.
export const towns = {
  seoul: CITIES.seoul.slice(0, 2), daejeon: CITIES.daejeon.slice(0, 2),
  sejong: CITIES.sejong.slice(0, 2), jeonju: CITIES.jeonju.slice(0, 2),
  gwangju: CITIES.gwangju.slice(0, 2), iksan: ['익산', 'Iksan'],
  naju: ['나주', 'Naju'], mokpo: ['목포', 'Mokpo'], haenam: ['해남', 'Haenam'],
  cape: ['땅끝', 'Ttangkkeut'],
};

export const encounters = {
  seoul: ['나루', 'Naru', '새벽 꽃시장 물통 나르기', 'Carry buckets at the flower market',
    '빈 통 두 개를 포개 건네며 버스 타는 곳을 알려 줬다.', 'Stacked the empty buckets and pointed me to the coach.'],
  sejong: ['기찬', 'Gichan', '복숭아밭에 종이봉지 씌우기', 'Bag peaches on the branch',
    '바람에 봉지가 날아가 둘이 밭 끝까지 뛰었다.', 'We raced a paper bag to the end of the orchard.'],
  daejeon: ['해리', 'Haeri', '역 앞 빵집 식빵 썰기', 'Slice loaves by the station',
    '꼬다리가 제일 맛있다며 한 쪽씩 나눠 먹었다.', 'We shared the best part of the loaf, the crust.'],
  iksan: ['규민', 'Gyumin', '창고에서 쌀 포대 재기', 'Weigh sacks at the granary',
    '낡은 눈금 저울 위로 참새가 한 마리 앉았다.', 'A sparrow landed on the old scale.'],
  jeonju: ['다정', 'Dajeong', '시장 콩나물 다듬기', 'Trim sprouts at the market',
    '마지막 바구니를 비우니 시장 등이 켜졌다.', 'The market lights came on as we emptied the last basket.'],
  gwangju: ['선우', 'Seonu', '골목 떡집에서 상자 접기', 'Fold boxes for rice cakes',
    '접는 법을 잊지 말라며 작은 종이 상자를 접어 줬다.', 'Folded a tiny box for me to remember the steps.'],
  naju: ['봄결', 'Bomgyeol', '과수원 배 선별하기', 'Grade pears at the orchard',
    '모양이 삐뚤어도 향이 진한 배를 찾는 법을 배웠다.', 'I learnt to pick a fragrant pear, even a crooked one.'],
  mokpo: ['하늬', 'Hani', '부두에서 그물 정리하기', 'Coil nets on the pier',
    '배에 적힌 이름마다 다른 이야기가 있었다.', 'Every boat name came with a story.'],
  haenam: ['재영', 'Jaeyeong', '밭에서 고구마 담기', 'Pack sweet potatoes in the field',
    '마지막 상자에 붉은 흙으로 작은 지도를 그려 줬다.', 'Traced a little map in red earth on the last box.'],
};

const coach = (from, to, mins, fare) => {
  const frequency = ROUTES.find(([a, b]) => a === from && b === to)[2];
  return { from, to, mins, fare, kind: 'coach', first: SERVICE[0] * 60,
    step: Math.ceil((SERVICE[1] - SERVICE[0]) * 60 / frequency), last: SERVICE[1] * 60 - 1 };
};
const local = (from, to, mins, fare, first, step, kind = 'local') =>
  ({ from, to, mins, fare, first, step, last: 21 * 60, kind });
export const roads = [
  coach('seoul', 'daejeon', 125, 8500),
  coach('seoul', 'sejong', 110, 6900),
  coach('seoul', 'jeonju', 175, 13400),
  coach('seoul', 'gwangju', 220, 19100),
  local('seoul', 'daejeon', 68, 12700, 360, 55, 'rail'),
  local('sejong', 'daejeon', 55, 1400, 380, 35),
  local('sejong', 'iksan', 116, 4900, 480, 180),
  coach('daejeon', 'gwangju', 155, 9600),
  local('daejeon', 'iksan', 66, 4600, 390, 90, 'rail'),
  local('daejeon', 'jeonju', 100, 5800, 430, 70),
  local('iksan', 'jeonju', 30, 1700, 380, 35),
  local('iksan', 'naju', 109, 7400, 420, 130, 'rail'),
  local('jeonju', 'gwangju', 90, 5600, 370, 55),
  local('jeonju', 'mokpo', 150, 9800, 450, 230),
  local('gwangju', 'naju', 44, 1800, 360, 45),
  local('gwangju', 'haenam', 110, 7800, 435, 125),
  local('naju', 'mokpo', 39, 3200, 386, 80, 'rail'),
  local('naju', 'haenam', 86, 5300, 410, 120),
  local('mokpo', 'haenam', 65, 4200, 370, 50),
  local('haenam', 'cape', 58, 2700, 380, 90),
  local('haenam', 'cape', outingMinutes, 0, 360, 30, 'hike'),
];

export const day = 1440;
export const limit = 2 * day + 1080;
export const startTrip = () => ({
  at: 'seoul', time: 390, money: 10000, stamina: 10, streak: 0, shifts: 0, met: [], log: [],
});
export function nextDeparture(r, time) {
  const base = time - time % day;
  const dep = r.first + Math.max(0, Math.ceil((time % day - r.first) / r.step)) * r.step;
  const last = r.kind === 'hike' ? 600 : r.last;
  return base + (dep > last ? day + r.first : dep);
}

export function choices(s) {
  if (s.at === 'cape' || s.end) return [];
  const out = [];
  function offer(id, cost, effort, depart, duration, to = s.at, kind = id, blocked) {
    const time = depart + duration;
    const reason = blocked || (time > limit ? 'late' : cost > s.money ? 'fare' :
      effort > s.stamina ? 'tired' : null);
    out.push({ id, cost, effort, depart, time, to, kind, reason });
  }
  const today = s.time - s.time % day;
  for (const r of roads) if (r.from === s.at) {
    const dep = nextDeparture(r, s.time);
    const effort = r.kind === 'hike' ? 9 : Math.ceil(r.mins / 100);
    offer(r.kind + '-' + r.to, r.fare, effort, dep, r.mins, r.to, r.kind,
      dep >= today + day ? 'overnight' : null);
  }
  const early = ['sejong', 'naju', 'haenam', 'mokpo'].includes(s.at);
  const open = today + (early ? 330 : 420);
  const close = today + (early ? 960 : 1140);
  const begin = Math.max(open, s.time);
  const pay = early ? 4800 : 4200;
  offer('work', -Math.round(pay * (100 + comboPct(s.streak)) / 100), 3, begin, 100, s.at, 'work',
    s.shifts >= 2 ? 'quota' : begin + 100 > close ? 'closed' : null);
  offer('meal', 1400, -4, s.time, 35, s.at, 'meal', s.stamina === 10 ? 'full' : s.time + 35 >= today + day ? 'closed' : null);
  offer('room', 2900, -10, s.time, today + day + 360 - s.time);
  offer('bench', 0, -6, s.time, today + day + 480 - s.time);
  return out;
}

export function travel(s, id) {
  if (s.end || s.at === 'cape') return null;
  if (id === 'fly' || id === 'jump') return { ...s, end: id };
  if (typeof id !== 'string') return null;
  const manual = id.startsWith('dock-');
  const walking = id.startsWith('walk-');
  const a = choices(s).find(x => x.id === (manual ? 'work' : walking ? 'hike-cape' : id));
  if (!a || a.reason) return null;
  if (walking) {
    a.walk = walkReceipt(a.depart, id.slice(5));
    if (!a.walk) return null;
    a.id = id;
  }
  if (manual) {
    const earned = receipt(layout(s.at, s.shifts === 1), id.slice(5));
    if (!earned) return null;
    a.id = id;
    a.cost -= earned.bonus;
    a.handling = { ...earned, second: s.shifts === 1 };
  }
  const work = a.kind === 'work';
  const moved = s.at !== a.to;
  const tomorrow = Math.floor(s.time / day) !== Math.floor(a.time / day);
  const next = {
    at: a.to, time: a.time, money: s.money - a.cost,
    stamina: Math.min(10, s.stamina - a.effort),
    streak: work ? s.streak + 1 : 0,
    shifts: (moved || tomorrow ? 0 : s.shifts) + Number(work),
    met: work && !s.met.includes(s.at) ? [...s.met, s.at] : s.met,
    log: [...s.log, { ...a, from: s.at, before: s.time }],
  };
  if (next.at !== 'cape' && choices(next).every(x => x.reason)) next.end = 'stranded';
  return next;
}

// No stored coordinates, balance or achievements are trusted on replay.
export const maxTurns = 60;
export function replayTrip(ids) {
  if (!Array.isArray(ids) || ids.length > maxTurns) return null;
  const book = [startTrip()];
  for (const id of ids) {
    const next = travel(book.at(-1), id);
    if (!next) return null;
    book.push(next);
  }
  return book;
}

export function retrace(ids) {
  return replayTrip(ids)?.at(-1) ?? null;
}
