import { sunTimes, hhmm } from '../../journey/sun-core.js';

// Archived Seoul notice, not a recurring timetable. Times in KST,
// negative before midnight. No road or subway advice for live travel.
export const event = {
  start: -45, bell: 0, end: 25, strokes: 33, closure: [-360, 420],
  source: 'https://www.seoul.go.kr/story/bell/mobile.html',
  roads: [
    ['종로', 'Jongno'], ['청계천로', 'Cheonggyecheon-ro'], ['우정국로', 'Ujeongguk-ro'],
  ],
};
export const rise = Math.round(sunTimes(37.5512, 126.9882, 2027, 1, 1).rise);
export const time = t => hhmm((t + 1440) % 1440);
export const restricted = t => t >= event.closure[0] && t < event.closure[1];

export const friends = [
  {
    name: ['정상형', 'Sanghyeong'], id: '06fe354a19ba46e2a32a743962f79a5c',
    offer: ['가게를 일찍 닫고 보온병을 챙겼어요. 한 잔 더 마실 수 있어요.',
      'I closed the shop early and brought my flask. We have one extra cup.'],
    tea: 3, warmth: 6, interest: 0,
  },
  {
    name: ['전재근', 'Jaegeun'], id: '027f473ceac34a25a5efcfb4b7ebb89c',
    offer: ['야간 작업할 때 쓰는 담요를 가져왔어요. 조금 더 따뜻하게 출발해요.',
      'I brought my night shift blanket. We start a little warmer.'],
    tea: 2, warmth: 8, interest: 1,
  },
  {
    name: ['구진솔', 'Jinsol'], id: '07a3d305a9474ed99aa819fe011da588',
    offer: ['폴라로이드로 오늘 밤을 남기고 싶어요. 첫 사진은 이미 찍었어요.',
      'Let’s photograph tonight. I already have one print of us.'],
    tea: 2, warmth: 6, interest: 2,
  },
];

function choice(ko, en, minutes, warmth, interest) {
  return { label: [ko, en], minutes, warmth, interest };
}

// Seven invented stops. Interest 0: neighbours, 1: quiet, 2: photographs.
export const trail = [
  {
    place: ['보신각 옆 골목', 'Beside Bosingak'],
    question: ['종소리가 가셔도 발밑이 아직 울려요. 어디로 나갈까요?', 'My shoes still feel the bell. Which way out?'],
    actions: [
      choice('사람들을 따라 천천히 걷기', 'Follow the departing crowd', 42, -1, 0),
      choice('조용한 옆길로 걷기', 'Take the quiet side lane', 28, -2, 1),
      choice('종각 지붕을 그려 가기', 'Sketch the pavilion roof', 53, -2, 2),
    ],
  },
  {
    place: ['청계천 다리', 'Cheonggyecheon bridge'],
    question: ['불빛이 물에 길게 번졌어요. 올해 오래 기억할 일을 하나씩 골라 봐요.',
      'The lights stretch across the water. What should we remember about last year?'],
    actions: [
      choice('따뜻한 곳에서 안부 나누기', 'Trade stories somewhere warm', 86, 3, 0),
      choice('물소리를 들으며 걷기', 'Walk to the sound of the stream', 43, -1, 1),
      choice('다리마다 다른 반사광 찍기', 'Frame the lights under each bridge', 62, -2, 2),
    ],
  },
  {
    place: ['을지로 인쇄 골목', 'Euljiro print lane'],
    question: ['셔터 밑으로 빛이 새요. 해가 바뀌어도 일하는 사람이 있네요.',
      'Light under a shutter. Some people worked right through midnight.'],
    actions: [
      choice('야간 근무자에게 인사하기', 'Greet a night worker', 44, -1, 0),
      choice('쉼터에서 일기 쓰기', 'Write in a warm shelter', 92, 3, 1),
      choice('간판이 담긴 흑백 사진 남기기', 'Make a monochrome print of the signs', 58, -1, 2),
    ],
  },
  {
    place: ['명동 뒷길', 'Behind Myeongdong'],
    question: ['아직 새벽이에요. 어느 가게가 가장 먼저 문을 열까요?',
      'Still before dawn. Which shop do you think will open first?'],
    actions: [
      choice('김이 오르는 국물 나누기', 'Share a steaming bowl of soup', 94, 4, 0),
      choice('비어 있는 거리를 가로지르기', 'Cut across the empty street', 36, -2, 1),
      choice('실내에서 사진 정리하기', 'Sort the prints indoors', 74, 2, 2),
    ],
  },
  {
    place: ['남산 자락', 'Foot of Namsan'],
    question: ['올라가기 전에 서로의 걸음에 맞춰 봐요. 여태 해 온 일도 좀 들려주세요.',
      'Let’s match our pace before climbing. Tell me what you have been doing.'],
    actions: [
      choice('늦게 온 이웃을 기다리기', 'Wait for a neighbour to catch up', 63, -1, 0),
      choice('따뜻한 실내에서 장비 정리', 'Organise our bags indoors', 78, 2, 1),
      choice('전망이 트인 길로 오르기', 'Climb to the first clear view', 41, -2, 2),
    ],
  },
  {
    place: ['소나무 언덕', 'Pine ridge'],
    question: ['바람에 나뭇가지가 한쪽으로 쏠려요. 저 아래가 우리가 출발한 곳이에요.',
      'The branches lean in the wind. We started all the way down there.'],
    actions: [
      choice('뒤따라오는 사람에게 길 비켜 주기', 'Make room on the path', 46, -2, 0),
      choice('바람을 피해 돌아가기', 'Take the sheltered bend', 70, -1, 1),
      choice('도시의 마지막 야경 담기', 'Catch the last city lights', 57, -3, 2),
    ],
  },
  {
    place: ['남산 전망대 앞', 'Below the lookout'],
    question: ['동쪽 하늘이 밝아 오네요. 새해 첫 장면을 어디서 볼까요?',
      'The eastern sky is getting lighter. Where shall we watch?'],
    actions: [
      choice('뒤편에서 함께 자리 찾기', 'Find space at the back with others', 42, -1, 0),
      choice('조용한 난간으로 오르기', 'Walk to a quiet railing', 33, -2, 1),
      choice('멀리 탑이 보이는 자리 고르기', 'Find a frame with the distant tower', 54, -2, 2),
    ],
  },
];

export function departure(friend) {
  if (!Number.isInteger(friend) || !friends[friend]) return null;
  const { warmth, tea } = friends[friend];
  return { friend, step: 0, minutes: event.end, warmth, tea, photos: Number(friend === 2), stories: 0, common: 0 };
}

export function take(state, move) {
  if (!state || !Number.isInteger(move) || move < 0 || move > 5 || state.step >= trail.length) return null;
  const cup = Number(move >= 3), pick = move % 3;
  if (cup > state.tea) return null;
  const action = trail[state.step].actions[pick];
  const warmth = Math.min(8, Math.min(8, state.warmth + cup * 3) + action.warmth);
  if (warmth < 1) return null;
  return {
    friend: state.friend, step: state.step + 1, minutes: state.minutes + action.minutes + cup * 5,
    tea: state.tea - cup, warmth,
    stories: state.stories + Number(pick === 0), photos: state.photos + Number(pick === 2),
    common: state.common + Number(friends[state.friend].interest === pick),
  };
}

export function summit(state) {
  if (state?.step !== trail.length) return null;
  const wait = Math.max(0, rise - state.minutes);
  const warming = Math.floor(wait / 30);
  const cost = Math.max(0, warming + 1 - state.warmth);
  const cups = Math.ceil(cost / 3);
  const late = Math.max(0, state.minutes - rise);
  return { wait, late, warming, cups, ending: late ? 'late' : cups > state.tea ? 'shelter' : 'sunrise' };
}

export function retrace(friend, picks) {
  if (!Array.isArray(picks) || picks.length > trail.length) return null;
  let state = departure(friend);
  if (!state) return null;
  const log = [];
  for (const move of picks) {
    const after = take(state, move);
    if (!after) return null;
    log.push({ before: state, move, after });
    state = after;
  }
  return { state, log, finish: summit(state) };
}

// Count the continuations for each first choice. Memoise physical state
// only. The art and conversation counters do not gate arrival.
export function advice(state) {
  const cache = new Map();
  function count(s) {
    if (!s || s.minutes > rise) return 0;
    if (s.step === trail.length) return Number(summit(s).ending === 'sunrise');
    const key = [s.step, s.minutes, s.tea, s.warmth].join('/');
    if (!cache.has(key)) {
      let n = 0;
      for (let i = 0; i < 6; i++) n += count(take(s, i));
      cache.set(key, n);
    }
    return cache.get(key);
  }
  return Array.from({ length: 6 }, (_, i) => count(take(state, i)));
}
