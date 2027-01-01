// DCC room schedules at dcckorea.or.kr, keys 81, 82 and 85. The four
// equal bays in Center 1, the lecture layout and science fair are estimates.
import { visit } from './forum-space.js';
import { shapes } from './shapes.js';

function model(T, root, theme, side, paint) {
  const s = shapes(T);
  const navy = '#162840',
    white = '#e7ebe9',
    gold = '#d9a34f',
    silver = '#9babb5';
  const moon = theme.moon === side < 0;
  if (moon) {
    s.box(0, 1, 0, 1.35, 0.46, 0.92, white);
    s.box(0, 1.46, 0, 0.81, 0.13, 0.65, gold);
    for (const t of [-1, 1]) {
      for (const u of [-0.82, 0, 0.82]) {
        const v = t * 0.62;
        s.bar([0, 1.14, 0], [u, 0.73, v], 0.048, silver);
        s.bar([u, 0.73, v - 0.14], [u, 0.73, v + 0.14], 0.33, navy, 16);
        s.bar([u, 0.73, v - 0.148], [u, 0.73, v + 0.148], 0.224, silver, 16);
        for (let k = 0; k < 12; k++) {
          const h = (k * Math.PI) / 6;
          s.bar(
            [u + 0.33 * Math.sin(h), 0.73 + 0.33 * Math.cos(h), v - 0.14],
            [u + 0.33 * Math.sin(h), 0.73 + 0.33 * Math.cos(h), v + 0.14],
            0.017,
            '#4e5962',
          );
        }
      }
      s.bar([-0.82, 0.73, t * 0.51], [0.82, 0.73, t * 0.51], 0.038, gold);
      s.box(-0.47, 1.45, t * 0.29, 0.26, 0.19, 0.24, navy);
    }
    s.tube(0.41, 1.59, 0, 0.072, 0.062, 0.86, silver);
    s.box(0.41, 2.45, 0, 0.28, 0.21, 0.54, white);
    for (const t of [-1, 1]) s.bar([0.55, 2.55, t * 0.145], [0.58, 2.55, t * 0.145], 0.079, navy, 12);
    s.bar([-0.5, 1.55, 0], [-1.03, 1.3, 0], 0.077, white);
    s.bar([-1.03, 1.3, 0], [-1.24, 0.74, 0], 0.062, silver);
    s.tube(-1.24, 0.56, 0, 0.11, 0.12, 0.23, gold);
  } else {
    s.tube(0, 0.37, 0, 0.5, 0.36, 0.1, silver);
    s.tube(0, 0.46, 0, 0.049, 0.049, 0.99, silver);
    s.box(0, 1.45, 0, 0.72, 1.06, 0.75, gold);
    s.tube(0, 2.5, 0, 0.26, 0.55, 0.25, white, 24);
    s.bar([0, 2.6, 0], [0, 3.07, 0], 0.022, silver);
    s.ball(0, 3.07, 0, 0.052, gold);
    for (const side of [-1, 1]) {
      s.bar([0, 1.95, 0], [side * 0.68, 1.95, 0], 0.05, silver);
      s.box(1.19 * side, 1.38, 0, 1.24, 1.22, 0.071, silver);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 7; j++)
          s.box(
            (0.7 + i * 0.247) * side,
            1.4 + j * 0.168,
            0,
            0.223,
            0.145,
            0.088,
            (i + j) % 2 ? '#243f80' : '#2a5894',
          );
      s.tube(0.23 * side, 1.2, 0.22, 0.12, 0.073, 0.25, navy);
    }
  }
  const m = s.mesh(paint, 'science-model');
  root.add(m);
  const turn = side < 0 ? 0.72 : -0.72;
  m.rotation.y = turn;
  return {
    label: moon ? '탐사차 전시대 돌리기' : '위성 모형 돌리기',
    seconds: 8,
    update(t) {
      m.rotation.y = turn + Math.PI * (1 - Math.cos(Math.PI * t));
    },
  };
}

export function build(T, options, place, entry, current) {
  const first = place.building === 1;
  const subjects = ['ORBIT', 'ROVERS', 'LUNAR LAB', 'SPACE TECH'];
  const bays = first ? [16.56125, 16.56125, 16.56125, 16.56125] : [32.54, 32.68, 32.68, 32.54];
  const rooms = bays.map((w, i) => ({
    w,
    d: first ? 36.66 : 75,
    h: first ? 10.3 : i === 3 ? 17.5 : 12,
    title: first ? 'DCC   ' + (109 + i) : 'HALL   0' + (i + 1),
    theme: { name: subjects[i], moon: i % 2 === 1, accent: ['#1f537f', '#783c53', '#285f72', '#4f4685'][i] },
  }));
  const decks = [
    {
      rooms,
      directory: first ? '109   110   111   112' : '1   2   3   4',
      stop: '1F   HALL',
      label: '1층으로 내려가기',
    },
  ];
  if (first)
    decks.push({
      stop: '2F   201 + 202',
      directory: '201 + 202    GRAND BALLROOM',
      label: '그랜드볼룸으로 올라가기',
      rooms: [
        {
          title: '201 + 202',
          w: 32,
          d: 64,
          h: 9,
          stage: {
            rows: 30,
            cols: 50,
            pitch: 1.52,
            rise: 0,
            chair: 0.5,
            blocks: [12, 13, 13, 12],
            width: 24,
            depth: 6,
            screen: 'SCIENCE FORUM',
          },
        },
      ],
    });
  return visit(
    T,
    options,
    place,
    entry,
    current,
    { decks, trim: '#e2b45c', ink: '#2b4770', walk: '#c0b8a7' },
    model,
  );
}
