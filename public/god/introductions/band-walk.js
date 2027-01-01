import { evening } from '../../journey/busk-core.js';

export const streets = [
  ['기타 수리점', 'Guitar shop', 12, 55],
  ['느티나무 평상', 'Zelkova bench', 23, 19],
  ['헌책방', 'Used books', 51, 13],
  ['세탁소', 'Laundry', 81, 27],
  ['연습실', 'Practice room', 45, 49],
  ['야간 인쇄소', 'Night press', 88, 68],
  ['구름다리', 'Sky bridge', 29, 85],
  ['작은 광장', 'Little square', 60, 82],
];

export const lanes = [
  [0, 1, 12], [0, 4, 16], [0, 6, 14], [1, 2, 13], [1, 4, 12],
  [2, 3, 12], [2, 4, 14], [3, 4, 18], [3, 5, 17], [4, 6, 15],
  [4, 7, 13], [6, 7, 11], [5, 7, 10],
];

export const players = [
  { at: 0, name: ['나', 'You'], part: ['기타', 'Guitar'] },
  { at: 1, name: ['명희', 'Myeonghui'], part: ['해금', 'Haegeum'],
    line: ['햇살이 있을 때만 여기 나와요. 저녁엔 무대에서 봐요.', 'I sit here only in daylight. See you on stage tonight.'] },
  { at: 5, name: ['건우', 'Geonu'], part: ['드럼', 'Drums'],
    line: ['마지막 전단까지 다 접었어요. 이제 스틱을 잡아 볼까요?', 'Last flyer folded. Time to pick up my sticks.'] },
  { at: 2, name: ['지안', 'Jian'], part: ['베이스', 'Bass'],
    line: ['저음이 비는 곳에 책장 넘기는 소리를 담고 싶어요.', 'I want to fit the sound of turning pages between bass notes.'] },
  { at: 3, name: ['소라', 'Sora'], part: ['건반', 'Keys'],
    line: ['건조기 끝나는 소리를 듣고 화음을 떠올렸어요.', 'The dryer chime gave me an idea for a chord.'] },
  { at: 6, name: ['윤', 'Yun'], part: ['방울', 'Bells'],
    line: ['다리 위 발소리처럼 가볍게 흔들어 볼게요.', 'I’ll keep it light, like feet on the bridge.'] },
];

// A fictional neighbourhood clock. The last minute is the end of
// a conversation, so joining at closing time is too late.
export const nights = [
  { title: ['평상에서 광장까지', 'Bench to square'], start: 940, stage: 7, doors: 1130, goal: [1, 2],
    windows: [null, [940, 994], [1090, 1120], [960, 1020], [1000, 1050], [1010, 1060]] },
  { title: ['헌책방 낭독회', 'Bookshop reading'], start: 960, stage: 2, doors: 1145, goal: [1, 3, 4],
    windows: [null, [970, 1025], [1080, 1110], [960, 996], [1030, 1060], [1045, 1080]] },
  { title: ['다리 위의 밤', 'Bridge at night'], start: 945, stage: 6, doors: 1140, goal: [2, 4, 5],
    windows: [null, [960, 1010], [1095, 1115], [985, 1015], [1000, 1040], [955, 984]] },
  { title: ['마지막 인쇄', 'Last print run'], start: 950, stage: 5, doors: 1110, goal: [1, 2, 3, 4, 5],
    windows: [null, [950, 997], [1090, 1105], [970, 1010], [1000, 1035], [1040, 1075]] },
];
export const clock = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
export const has = (s, i) => !!(s.mask & (1 << i));
export const roster = s => players.map((_, i) => i).filter(i => has(s, i));
export const ready = (night, s) => s.at === night.stage && s.minute <= night.doors &&
  evening(night.doors / 60) && night.goal.every(i => has(s, i));
export const begin = night => ({ at: 0, minute: night.start, mask: 1, practiced: false, walked: 0 });
export function paths(at) {
  return lanes.filter(([a, b]) => a === at || b === at).map(([a, b, cost]) =>
    ({ to: a === at ? b : a, cost }));
}

export function step(night, s, id) {
  let next;
  if (id === 'invite') {
    const index = players.findIndex(p => p.at === s.at);
    if (index < 1 || has(s, index)) return null;
    const [open, close] = night.windows[index];
    const minute = Math.max(s.minute, open) + 6;
    if (minute > close) return null;
    next = { ...s, minute, mask: s.mask | (1 << index) };
  } else if (id === 'practice') {
    if (s.at !== 4 || s.practiced || s.mask === 1) return null;
    next = { ...s, minute: s.minute + 15, practiced: true };
  } else {
    const road = paths(s.at).find(e => e.to === id);
    if (!road) return null;
    next = { ...s, at: id, minute: s.minute + road.cost, walked: s.walked + road.cost };
  }
  return next.minute <= night.doors ? next : null;
}

export function trace(night, ids) {
  if (!Array.isArray(ids) || ids.length > 40) return null;
  const states = [begin(night)];
  for (const id of ids) {
    const s = step(night, states.at(-1), id);
    if (!s) return null;
    states.push(s);
  }
  return states;
}

// For a fixed line-up and location the earlier arrival can always
// wait for the same opening. Keep the shorter walk on equal arrivals.
export function plan(night, initial, full = false) {
  const queue = [{ s: initial, ids: [] }];
  const seen = new Set();
  let best, value = -1;
  while (queue.length) {
    queue.sort((a, b) => b.s.minute - a.s.minute || b.s.walked - a.s.walked);
    const row = queue.pop();
    const { s, ids } = row;
    const key = [s.at, s.mask, s.practiced].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    if (ready(night, s)) {
      if (!full) return row;
      const quality = roster(s).length * 2 + Number(s.practiced);
      if (quality > value) {
        best = row;
        value = quality;
      }
    }
    if (night.goal.some(i => !has(s, i) && s.minute + 6 > night.windows[i][1])) continue;
    for (const id of ['invite', 'practice', ...paths(s.at).map(p => p.to)]) {
      const next = step(night, s, id);
      if (next) queue.push({ s: next, ids: [...ids, id] });
    }
  }
  return best ?? null;
}
