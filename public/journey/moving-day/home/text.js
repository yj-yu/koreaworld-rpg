const conditions = {
  sun: ['창가 칸을 포함해요', 'Cover a window tile'],
  power: ['콘센트 칸을 포함해요', 'Cover an outlet tile'],
  wall: ['등 전체를 벽이나 바깥 테두리에 붙여요', 'Rest the whole back against a wall or edge'],
  door: ['현관 바로 옆에 놓아요', 'Place beside the entrance'],
  shade: ['창가 칸을 피해요', 'Keep off window tiles'],
  touch: ['변을 맞대요', 'Share an edge'],
  apart: ['가장 가까운 칸끼리 가로세로 합계 세 칸 이상', 'At least 3 steps apart, counting across and down'],
  across: ['막힘 없이 서로 마주 봐요', 'Face each other with a clear line between']
};

export function wishText(stage, rule, t) {
  const [kind, i, j] = rule;
  const names = [i, j].filter(Number.isInteger).map(n => t(stage.items[n].name));
  return names.join(' + ') + ' / ' + t(conditions[kind]);
}

export const markers = {
  E: ['현관', 'Entry'],
  D: ['방문', 'Door'],
  B: ['베란다', 'Balcony'],
  S: ['콘센트', 'Outlet'],
  W: ['창가', 'Window'],
  '#': ['벽', 'Wall'],
  '.': ['바닥', 'Floor']
};
export const symbols = { E: '⌂', D: '▯', B: '♧', S: 'ϟ', W: '☀' };
export const directions = [
  ['아래', 'Down'], ['왼쪽', 'Left'], ['위', 'Up'], ['오른쪽', 'Right']
];
const problems = {
  outside: ['집 밖으로 나가요.', 'Part of the item is outside the room.'],
  wall: ['벽이 있어요.', 'There is a wall here.'],
  door: ['문과 베란다는 비워 주세요.', 'Keep doors and balconies clear.'],
  blocked: ['현관에서 이곳까지 갈 수 없어요.', 'No path from the entrance.'],
  overlap: ['다른 가구와 겹쳐요.', 'This would overlap another item.'],
  front: ['앞면이 벽을 향해요. 회전해 보세요.', 'The front faces a wall. Try turning.'],
  access: ['앞으로 갈 수 없어요.', 'The front would be inaccessible.'],
  unchanged: ['이미 이 자리에 있어요.', 'Already here.']
};

export function coordinate(plan, tile) {
  return String.fromCharCode(65 + tile % plan.width) + (1 + Math.floor(tile / plan.width));
}

export function explain(stage, option, t) {
  const { error, affected, door } = option;
  if (error === 'blocked') {
    return coordinate(stage.plan, door) + ' ' + t(markers[stage.plan.cells[door]]) + ' / ' + t(problems[error]);
  }
  if (error === 'access' || error === 'overlap') {
    return t(stage.items[affected].name) + ' / ' + t(problems[error]);
  }
  return t(problems[error]);
}
