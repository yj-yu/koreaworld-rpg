import { field, rig, sun } from './solar.js';

const spec = {
  hour: field(['첫 시각', 'First reading'], 8, 14, .5, 'hour'),
  season: field(['계절', 'Season'], 0, 2, 1, 'season'),
  height: field(['막대 길이', 'Rod height'], .5, 2, .25),
  turn: field(['눈금 회전', 'Scale rotation'], -60, 60, 15, 'angle')
};

function record(title, note, hour, season, height, turn, intervals) {
  return { title, note, settings: { hour, season, height, turn }, intervals };
}

export const records = [
  record(['아침의 서쪽', 'West at dawn'],
    ['오전에는 해가 동쪽에 있어서 그림자는 서쪽을 향해요. 시각을 앞으로 돌려 보세요.',
      'The morning sun is in the east, casting shadows west. Move the clock forward.'],
    [9, 11], 1, 1, 0, [0]),
  record(['우물가의 정오', 'Noon at the well'],
    ['막대가 두 배 길면 정오의 그림자도 두 배 길어요. 두 눈금 사이가 0.5m예요.',
      'Twice the rod height gives twice the shadow length at noon. The rings are 0.5 m apart.'],
    12, 0, [.5, 1.5], 0, [0]),
  record(['여름의 낮', 'High summer'],
    ['같은 시각에도 계절에 따라 해의 높이가 달라져요. 해가 높으면 그림자는 짧아요.',
      'The same hour has different solar elevations across seasons. Higher sun gives shorter shadows.'],
    13, [0, 2], 1.5, 0, [0]),
  record(['찻잔 두 개', 'Two cups'],
    ['한 시간 간격으로 찍은 자국이에요. 먼저 방향을 맞추고 두 그림자의 길이를 비교하세요.',
      'The marks are an hour apart. Match the direction first, then compare both lengths.'],
    [9.5, 13], 1, [.75, 1.75], 0, [0, 1]),
  record(['기울어진 눈금', 'A shifted scale'],
    ['시계판 위 북쪽을 찾아요. 양수 각도면 나침반과 그림자가 함께 시계 방향으로 돌아가요.',
      'Locate north on the dial. Positive angles rotate the compass and shadows clockwise together.'],
    11, [2, 0], 1, [30, -30], [0, 2]),
  record(['동지의 꽃', 'Winter flower'],
    ['첫 관측부터 매시간 기록했어요. 오전에서 오후로 넘어가면 서쪽 그림자가 동쪽으로 바뀌어요.',
      'These hourly marks cross noon. Shadows shift from west to east as morning turns to afternoon.'],
    [13, 11.5], 0, [1.75, .75], [-45, 30], [0, 1, 2]),
  record(['뜰에 새긴 세 점', 'Three courtyard marks'],
    ['이웃한 두 점 사이 간격도 단서예요. 춘분에는 그림자 끝이 일직선 위를 지나가요.',
      'Spacing matters. At the equinox, the tip travels along a straight line.'],
    [8, 10.5], [2, 1], [.75, 1.5], 15, [0, .5, 2]),
  record(['오래된 관측소', 'Old observatory'],
    ['북쪽 눈금도 막대도 사라졌어요. 그림자의 휘어짐으로 계절을 찾고 방향과 크기를 복원하세요.',
      'The rod and north mark are gone. Read the season from the curve, then recover the angle and scale.'],
    [11, 13.5], [1, 2], [1, 2], [-30, 45], [0, .5, 1.5, 2])
];

export function tip(hour, season, height, turn) {
  const sky = sun(hour, season);
  const a = turn * Math.PI / 180;
  const x = height * (sky.dx * Math.cos(a) - sky.dy * Math.sin(a));
  const y = height * (sky.dx * Math.sin(a) + sky.dy * Math.cos(a));
  return { x, y, hour, altitude: sky.altitude };
}

export function sundial(level) {
  const card = records[level];
  const observe = ({ hour, season, height, turn }) =>
    card.intervals.map(offset => tip(hour + offset, season, height, turn));
  const match = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= .025;
  return { ...card, ...rig(spec, card.settings, observe, match) };
}
