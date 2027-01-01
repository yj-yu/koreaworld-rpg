// BEXCO English brochure, Exhibition Centers I and II. The two decks
// follow the published subdivisions. Ship exhibits and seat map are estimates.
import { visit } from './forum-space.js';
import { shapes } from './shapes.js';

function port(T, root, theme, side, paint) {
  const sail = theme.sail === (side === -1);
  const s = shapes(T),
    white = '#f6f0e2',
    hull = '#193658',
    teak = '#bc8152',
    flag = '#e56743';
  s.box(0, 0.38, 0, 1.86, 0.11, 0.55, teak);
  for (const u of [-0.62, 0.62]) s.box(u, 0.49, 0, 0.095, 0.14, 0.53, hull);
  const len = 1.83;
  const rail = (i, d, y) => {
    const a = i / 14;
    return [len * (2 * a - 1), y + 0.12 * a ** 5, d * 0.5 * (0.55 + 0.57 * Math.sin(a * Math.PI)) * (1 - a ** 6)];
  };
  for (let i = 0; i < 14; i++) {
    for (const d of [-1, 1]) {
      const low = (j) => {
        const [x, y, z] = rail(j, d, 0.58);
        return [x * 0.86, y, z * 0.4];
      };
      const a = low(i),
        b = low(i + 1),
        c = rail(i + 1, d, 1.07),
        e = rail(i, d, 1.07);
      if (d > 0) s.quad(a, b, c, e, hull);
      else s.quad(b, a, e, c, hull);
      s.bar(c, e, 0.032, white);
      if (i % 2 === 0) s.bar(e, rail(i, d, 1.23), 0.012, white);
      s.bar(rail(i, d, 1.23), rail(i + 1, d, 1.23), 0.012, white);
      if (i % 2 && i < 12) s.ball(...rail(i, d, 0.965), 0.042, flag, 7);
    }
    s.quad(rail(i, 1, 1.07), rail(i + 1, 1, 1.07), rail(i + 1, -1, 1.07), rail(i, -1, 1.07), teak);
  }
  s.quad(rail(0, -1, 1.07), [-1.58, 0.58, -0.11], [-1.58, 0.58, 0.11], rail(0, 1, 1.07), hull);
  if (sail) {
    s.tube(0, 1.07, 0, 0.042, 0.02, 2.73, white);
    for (const d of [-1, 1]) {
      const p = (j, h) => [
        d * (0.04 + h * (1 - j / 10) * 1.45),
        1.38 + j * 0.224,
        Math.sin(h * Math.PI) * 0.24 * (1 - j / 10),
      ];
      for (let j = 0; j < 10; j++)
        for (let k = 0; k < 5; k++) {
          const q = [p(j, k / 5), p(j, (k + 1) / 5), p(j + 1, (k + 1) / 5), p(j + 1, k / 5)];
          const c = [2, 3].includes(j) ? (d === 1 ? flag : '#2e8fa9') : white;
          s.quad(...q, c);
          s.quad(...q.reverse(), c);
        }
      s.bar([0, 3.74, 0], [d * 1.68, 1.15, 0], 0.009, white);
    }
    s.box(-0.2, 3.61, 0, 0.4, 0.155, 0.017, flag);
  } else {
    s.box(0.3, 1.06, 0, 1.33, 0.47, 0.74, white);
    s.box(0.53, 1.53, 0, 0.82, 0.36, 0.72, hull);
    s.box(0.53, 1.88, 0, 0.98, 0.08, 0.86, white);
    for (const d of [-1, 1]) {
      for (let i = 0; i < 5; i++) s.box(i * 0.22 - 0.12, 1.27, d * 0.371, 0.137, 0.154, 0.015, hull);
      for (let i = 0; i < 4; i++) s.box(i * 0.24 + 0.16, 1.53, d * 0.375, 0.026, 0.35, 0.023, white);
      s.bar([-1.17, 1.07, d * 0.3], [-1.35, 1.93, d * 0.31], 0.045, flag);
    }
    s.bar([-1.35, 1.93, -0.31], [-1.35, 1.93, 0.31], 0.044, flag);
    s.bar([-1.35, 1.93, 0], [-1.35, 1.44, 0], 0.017, hull);
    s.ball(-1.35, 1.32, 0, 0.143, '#ffb329');
    s.tube(0.44, 1.96, 0, 0.039, 0.039, 0.51, hull);
    s.box(0.44, 2.46, 0, 0.61, 0.083, 0.096, white);
    s.ball(0.7, 2.05, 0, 0.121, white, 12);
  }
  const ship = s.mesh(paint, 'vessel');
  root.add(ship);
  const angle = side * 0.44;
  ship.rotation.y = angle;
  return {
    seconds: 9,
    label: sail ? '범선 전시대 돌리기' : '해양 관측선 돌리기',
    update(t) {
      ship.rotation.y = angle + Math.PI * (1 - Math.cos(Math.PI * t));
    },
  };
}

export function build(T, options, place, entry, current) {
  const first = place.building === 1;
  function bays(prefix, widths, h) {
    return widths.map((w, i) => ({
      title: 'HALL   ' + (prefix ? prefix + 'ABCDEF'[i] : ['1', '2A', '2B', '3A', '3B'][i]),
      w,
      d: prefix ? 48 : 108,
      h,
      vault: prefix ? 0 : 10,
      theme: {
        sail: i % 2 === 0,
        name: ['MARINE', 'HARBOR', 'OCEAN TECH', 'YACHTS', 'BLUE LAB', 'PORT'][i],
        accent: ['#18446b', '#107884', '#315088', '#176964', '#41427e', '#925539'][i],
      },
    }));
  }
  const decks = first
    ? [
        {
          directory: '1    2A    2B    3A    3B',
          stop: '1F   HALL',
          label: '1층으로 내려가기',
          rooms: bays('', [81, 40.5, 40.5, 40.5, 40.5], 12.5),
        },
        {
          directory: 'BEXCO   AUDITORIUM',
          stop: 'AUDITORIUM',
          label: '오디토리움으로 올라가기',
          rooms: [
            {
              title: 'AUDITORIUM',
              w: 54,
              d: 74,
              h: 13,
              stage: {
                rows: 58,
                cols: 69,
                pitch: 0.98,
                rise: 0.153,
                chair: 0.54,
                blocks: [11, 12, 11, 12, 12, 11],
                screen: 'OCEAN FORUM',
                depth: 7,
                width: 34,
              },
            },
          ],
        },
      ]
    : [
        {
          directory: '4A   4B   4C   4D   4E   4F',
          stop: '1F   4A - 4F',
          label: '1층으로 내려가기',
          rooms: bays('4', [33, 38, 31, 38, 31, 36], 12),
        },
        {
          directory: '5A   5B   5C   5D   5E',
          stop: '3F   5A - 5E',
          label: '5홀로 올라가기',
          rooms: bays('5', [42, 37, 40, 45, 42], 10),
        },
      ];
  return visit(
    T,
    options,
    place,
    entry,
    current,
    { decks, trim: '#8bdbed', ink: '#913f55', walk: '#a4b6c4' },
    port,
  );
}
