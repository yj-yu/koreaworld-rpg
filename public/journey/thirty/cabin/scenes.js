import { titles } from './titles.js';

// Traffic is fictional. Each group has a boarding stop, alighting
// stop, entry and exit door. Either door may be used when marked "*".
const cards = [
  {
    stops: [['샘터', 'Spring'], ['산책로', 'Walk'], ['시청 앞', 'Hall']],
    clue: ['내릴 문이 가까운 자리도 살펴보세요. 같은 문으로 타고 내리면 통로를 덜 지나가요.',
      'Check the exit as well as the entrance. The same door in both directions can save steps.'],
    groups: [['seat', 0, 1, 'F', 'F'], ['seat', 0, 2, 'R', 'R'], ['seat', 1, 2, 'F', '*']],
    extra: ['seat', 0, 1, '*', 'R'],
    targets: [22, 30]
  },
  {
    stops: [['골목', 'Lane'], ['학교 앞', 'School'], ['서점', 'Books']],
    clue: ['두 사람은 붙어 있는 두 칸을 써요. 앞문 가까운 두 자리를 한꺼번에 남겨 보세요.',
      'A pair needs two adjacent places. Leave both seats by the front door free.'],
    groups: [['seat', 0, 2, 'F', 'R'], ['pair', 0, 1, 'F', 'F'], ['pair', 1, 2, '*', 'R']],
    extra: ['pair', 0, 2, 'R', '*'],
    targets: [34, 48]
  },
  {
    stops: [['정문', 'Gate'], ['문화관', 'Arts'], ['미술관', 'Gallery']],
    clue: ['휠체어 표시는 전용 공간 두 칸에 맞아요. 양쪽 전용 공간까지의 통로를 비교하세요.',
      'The wheelchair marker fits either reserved two-space bay. Compare the paths to both.'],
    groups: [['wheel', 0, 2, '*', 'R'], ['seat', 0, 1, 'R', 'F'], ['pair', 1, 2, 'F', '*']],
    extra: ['seat', 0, 2, 'R', 'R'],
    targets: [35, 42]
  },
  {
    stops: [['온실', 'Glasshouse'], ['호수', 'Lake'], ['풀밭', 'Meadow'], ['공원', 'Park']],
    clue: ['유모차도 전용 공간을 써요. 중간에 탈 일행을 위해 뒷문 쪽 공간을 남겨 둘 수 있나요?',
      'Strollers also use a reserved bay. Can you keep the rear bay open for the next group?'],
    groups: [['wheel', 0, 3, '*', 'F'], ['seat', 0, 1, 'R', 'R'],
      ['pram', 1, 2, 'R', 'R'], ['pair', 2, 3, 'F', '*']],
    extra: ['pair', 0, 2, 'R', 'R'],
    targets: [43, 58]
  },
  {
    stops: [['입구', 'Entry'], ['야외극장', 'Theatre'], ['북문', 'North Gate']],
    clue: ['입석 칸은 지나가는 길이기도 해요. 먼저 내릴 일행의 경로를 남겨 두세요.',
      'Standing spaces are part of the aisle. Leave a path for the first group getting off.'],
    groups: [['stand', 0, 2, 'F', 'R'], ['pair', 0, 1, 'F', 'F'],
      ['pram', 0, 2, 'R', '*'], ['stand', 1, 2, '*', 'F']],
    extra: ['seat', 0, 1, '*', 'R'],
    targets: [42, 48]
  },
  {
    stops: [['골목길', 'Alley'], ['장터', 'Market'], ['돌담', 'Stone Wall'], ['나루', 'Pier']],
    clue: ['먼저 내린 일행의 전용 공간을 다음 일행이 다시 쓸 수 있어요.',
      'The next group can reuse the bay just vacated at this stop.'],
    groups: [['pram', 0, 1, 'F', '*'], ['wheel', 0, 3, 'R', 'R'],
      ['stand', 0, 2, 'R', '*'], ['pram', 1, 3, '*', 'F'], ['pair', 2, 3, '*', 'R']],
    extra: ['seat', 0, 2, '*', 'F'],
    targets: [58, 63]
  },
  {
    stops: [['고개', 'Pass'], ['자작나무', 'Birch'], ['광장', 'Plaza'], ['구청', 'Office']],
    walls: [8],
    clue: ['칸막이 아래를 지나려면 입석 칸이 비어야 해요. 두 칸짜리 일행의 동선을 미리 보세요.',
      'The path below the partition needs free standing spaces. Plan ahead for two-space groups.'],
    groups: [['seat', 0, 2, 'R', 'F'], ['wheel', 0, 1, 'F', 'R'],
      ['pram', 1, 3, '*', 'R'], ['pair', 1, 3, 'F', 'F'], ['stand', 2, 3, '*', 'F']],
    extra: ['seat', 0, 1, 'F', '*'],
    targets: [59, 66]
  },
  {
    stops: [['시작점', 'Start'], ['강변', 'River'], ['바람길', 'Breeze'], ['도서관', 'Library']],
    walls: [9],
    clue: ['넓은 통로를 비워 두면 반대쪽 문으로도 갈 수 있어요. 입석 일행이 언제 내리는지 확인하세요.',
      'Keep the wide path clear to reach the other door. Check when standing riders leave.'],
    groups: [['wheel', 0, 2, '*', 'R'], ['pair', 0, 1, 'F', 'R'],
      ['pram', 0, 3, '*', 'F'], ['seat', 1, 3, '*', 'F'],
      ['stand', 1, 2, 'R', 'R'], ['pair', 2, 3, 'R', '*']],
    extra: ['pair', 0, 2, '*', '*'],
    targets: [64, 74]
  }
];

export const roles = {
  seat: { name: ['좌석 한 명', 'Seated rider'], size: 1, places: [2, 3, 18, 19, 20, 21, 22, 23] },
  pair: { name: ['두 사람', 'Pair'], size: 2, places: [2, 18, 20, 22] },
  stand: { name: ['입석 한 명', 'Standing rider'], size: 1, places: [14, 15] },
  wheel: { name: ['휠체어', 'Wheelchair'], size: 2, places: [0, 4] },
  pram: { name: ['유모차', 'Stroller'], size: 2, places: [0, 4] }
};

export function sceneAt(level, hold = false) {
  const raw = cards[level];
  if (!Number.isInteger(level) || !raw) throw new RangeError('Unknown cabin');
  const source = hold ? [...raw.groups, raw.extra] : raw.groups;
  const groups = source.map(([role, from, to, entry, exit], id) => ({
    id, role, from, to, entry, exit, ...roles[role], extra: id === raw.groups.length
  }));
  const events = [];
  for (let stop = 0; stop < raw.stops.length; stop++) {
    // Everyone leaving at this stop moves before the boarding queue.
    for (const group of groups) {
      if (group.to === stop) events.push({ id: group.id, stop, board: false, door: group.exit });
    }
    for (const group of groups) {
      if (group.from === stop) events.push({ id: group.id, stop, board: true, door: group.entry });
    }
  }
  return {
    level, hold, groups, events, walls: raw.walls || [], stops: raw.stops,
    title: titles[level], clue: raw.clue, target: raw.targets[Number(hold)]
  };
}
