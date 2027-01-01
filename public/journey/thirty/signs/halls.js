// A schematic hall has five columns, three rows. Positions are zero
// based here, numbered 1 to 15 for players. Corridors are one-way.
// Times are fictional walking estimates, independent of drawing lengths.
const path = (from, to, duration, closes) => ({ from, to, duration, closes });
const stairs = (from, to, duration) => ({ from, to, duration, stairs: true });
const rider = (start, goal, offset, due, stepFree = false) => ({ start, goal, offset, due, stepFree });

const halls = [
  {
    note: ['열차 승강장까지 안내판 세 개를 놓으세요. 돌아가는 통로는 출입구로 이어져요.',
      'Place three signs to reach the train. A wrong turn leads back to the entrance.'],
    tip: ['2번 방향 통로는 일찍 닫혀요. 시간이 늦으면 아래쪽으로 안내하세요.',
      'The way to 2 closes early. Send late arrivals through the lower hall.'],
    budget: 3, riders: [rider(5, 9, 0, 165)],
    edges: [
      path(5,6,12), path(6,1,14,30), path(6,11,20), path(6,5,13),
      path(1,2,18), path(2,7,12), path(11,12,22), path(12,7,15),
      path(7,8,21,75), path(7,13,20), path(13,8,14),
      path(8,3,15), path(8,9,23), path(3,2,17)
    ]
  },
  {
    note: ['두 입구에서 같은 출구를 찾아요. 합류한 뒤에는 한 장으로 두 사람을 안내할 수 있어요.',
      'Two entrances lead to one exit. After the paths merge, one sign can guide both people.'],
    tip: ['마지막 지름길은 두 사람이 모두 문이 닫히기 전에 도착해야 해요.',
      'The final shortcut only works if both people reach its gate before closing.'],
    budget: 3, riders: [rider(0, 9, 0, 150), rider(10, 9, 10, 150)],
    edges: [
      path(0,1,15), path(10,11,10), path(1,2,9,34), path(1,6,14),
      path(11,6,11), path(11,12,22), path(2,7,18), path(12,7,27),
      path(6,7,25), path(7,8,15,62), path(7,3,19), path(8,9,14),
      path(3,4,23), path(4,9,21)
    ]
  },
  {
    note: ['반대편 승강장으로 가는 두 사람이 중앙에서 마주쳐요. 서로 다른 출구를 적을 수 있어요.',
      'Two travellers meet in the middle but need opposite platforms. Label their exits separately.'],
    tip: ['출구별 화살표를 쓰면 같은 갈림길에서도 두 방향을 안내할 수 있어요.',
      'Exit-specific arrows can send people in different directions at one fork.'],
    budget: 3, riders: [rider(0, 4, 0, 124), rider(10, 14, 6, 112)],
    edges: [
      path(0,1,13), path(10,11,11), path(1,6,12), path(11,6,13),
      path(6,2,12,49), path(6,7,21), path(6,12,18), path(2,3,12),
      path(2,7,18), path(12,13,17), path(7,6,16), path(7,3,19),
      path(7,13,21), path(3,4,14), path(13,14,15)
    ]
  },
  {
    note: ['유모차를 미는 승객 B는 계단을 지날 수 없어요. 다른 승객은 계단도 이용해요.',
      'Traveller B has a stroller and cannot use stairs. The other traveller can.'],
    tip: ['계단을 피하는 길에서 다시 갈라지는 지점을 찾아보세요.',
      'Look for the next split after the step-free paths merge.'],
    budget: 4, riders: [rider(5, 4, 0, 148), rider(10, 14, 8, 137, true)],
    edges: [
      path(5,6,17), path(10,11,13), path(6,1,14,28), path(6,7,19),
      path(11,6,15), stairs(11,12,9), stairs(1,2,11), path(2,3,13), path(3,4,15),
      path(7,8,21), path(7,12,17), path(8,9,19), path(9,4,20),
      path(12,13,19), path(13,14,18)
    ]
  },
  {
    note: ['야간 통제 전에 지하 통로를 빠져나가세요. 한 출구를 찾는 두 사람이 각기 다른 시간에 출발해요.',
      'Get through the underpass before night access ends. Two people leave at different times for one exit.'],
    tip: ['마지막 갈림길에서 안내를 잘못하면 같은 통로로 돌아와요.',
      'A wrong arrow at the last fork sends people around the same corridor.'],
    budget: 5, riders: [rider(0, 9, 0, 157), rider(5, 9, 17, 145, true)],
    edges: [
      path(0,1,8), path(5,6,8), path(1,2,12,31), path(1,6,17), path(2,3,14),
      path(3,8,11), path(3,4,16), path(4,9,17), path(6,7,16), path(6,11,14),
      stairs(7,8,10), path(7,12,19,66), path(11,12,19), path(12,13,20),
      path(12,7,14), path(13,8,12), path(8,9,16)
    ]
  },
  {
    note: ['세 승객이 세 출구를 찾고 있어요. 공통 화살표를 놓을 곳과 나눠 쓸 곳을 구분하세요.',
      'Three people, three exits. Decide where everyone can share an arrow and where they need separate ones.'],
    tip: ['아래쪽 승객은 합류하지 않고 곧장 자기 출구로 갈 수 있어요.',
      'The traveller below can head straight to their exit without merging.'],
    budget: 5, riders: [rider(0, 4, 0, 142), rider(5, 9, 14, 121), rider(10, 14, 30, 130)],
    edges: [
      path(0,1,11), path(5,6,16), path(10,11,14), path(1,2,14,27), path(1,6,19),
      path(2,3,12), path(3,4,15), path(6,7,21), path(6,12,18),
      path(11,6,16), path(11,12,20), path(7,3,18), path(7,8,14),
      path(7,13,22), path(8,9,15), path(12,13,17), path(13,14,18)
    ]
  },
  {
    note: ['8번 갈림길에는 두 장만 붙어요. 세 사람이 모두 그곳에서 갈라지지 않도록 우회로를 찾아요.',
      'Fork 8 has room for two signs. Avoid sending three different exit requests through it.'],
    tip: ['아래쪽 출구를 찾는 승객에게 7번에서 미리 방향을 알려 주세요.',
      'Send the traveller for the lower exit off at 7, before the last fork.'],
    budget: 7, slots: { 6: 3 }, riders: [rider(10, 4, 0, 145), rider(0, 14, 8, 152), rider(5, 9, 13, 115)],
    edges: [
      path(10,11,10), path(0,1,13), path(5,6,12), path(11,7,16,35), path(11,6,23),
      path(1,6,17), path(1,2,13), path(2,7,15), path(6,7,21), path(6,12,18),
      path(12,13,14), path(7,3,19), path(7,8,14), path(7,13,14),
      path(3,4,16), path(8,9,18), path(13,14,17)
    ]
  },
  {
    note: ['양끝 승객이 서로 반대편으로 가요. 갈림길마다 두 장까지 붙여 세 사람 모두 길을 잃지 않게 하세요.',
      'Travellers at opposite ends need to cross. Two signs per fork must guide all three through.'],
    tip: ['지름길이 닫혔다면 맨 아래 입구에서 온 승객을 13번으로 먼저 보내 보세요.',
      'If the shortcut has closed, send the traveller from the lower entrance toward 13 first.'],
    budget: 8, riders: [rider(0, 14, 0, 149), rider(10, 4, 7, 138), rider(5, 9, 13, 108, true)],
    edges: [
      path(0,1,11), path(10,11,13), path(5,6,15), path(1,6,19), path(1,2,13,25),
      path(11,6,20), path(11,12,18), path(6,7,17), path(6,2,16), stairs(6,12,18),
      path(2,7,17), path(2,3,12), path(12,7,15), path(12,13,19),
      path(7,3,16), path(7,8,18), path(7,13,19), path(3,4,17), path(8,9,17), path(13,14,16)
    ]
  }
];

export const hallCount = halls.length;
export function hall(level) {
  if (!Number.isInteger(level) || level < 0 || level >= hallCount) throw new RangeError('Unknown hall');
  return buildHall(level, halls[level]);
}

export function buildHall(level, board) {
  const nodes = [...new Set(board.edges.flatMap(edge => [edge.from, edge.to]))].sort((a,b) => a - b);
  const outgoing = Array.from({ length: 15 }, (_, i) => board.edges.filter(edge => edge.from === i));
  const forks = nodes.filter(id => outgoing[id].length >= 2);
  const capacity = outgoing.map((_, i) => board.slots?.[i] || 2);
  const goals = [...new Set(board.riders.map(r => r.goal))];
  return { ...board, level, nodes, outgoing, forks, capacity, goals };
}
