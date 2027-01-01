// UECO exhibitor manual, facility table. The summit and factory exhibits
// are fictional. Rooms 201 to 204 use estimated proportions.
import { visit } from './forum-space.js';
import { shapes } from './shapes.js';

function industry(T, root, theme, side, paint) {
  const metal = '#44525e',
    ice = '#e8ebe6',
    signal = '#ee852c';
  const S = shapes(T);
  if (theme.wind === side < 0) {
    // Blade roots turn with the shaft, not around the display pedestal.
    S.tube(0, 0.38, 0, 0.54, 0.49, 0.12, metal, 24);
    S.tube(0, 0.5, 0, 0.138, 0.079, 2.91, ice, 16);
    S.box(0, 3.37, 0, 0.28, 0.26, 0.66, ice);
    S.box(0, 3.53, -0.16, 0.32, 0.056, 0.25, '#387475');
    S.bar([0, 3.48, 0.23], [0, 3.48, 0.52], 0.076, metal);
    S.tube(0, 0.51, 0, 0.145, 0.134, 0.3, signal);
    root.add(S.mesh(paint, 'tower'));
    const hub = new T.Group();
    hub.position.set(0, 3.48, 0.5);
    root.add(hub);
    const blade = shapes(T);
    blade.ball(0, 0, 0, 0.13, ice, 16);
    for (let j = 0; j < 3; j++) {
      blade.at(new T.Matrix4().makeRotationZ((j * Math.PI * 2) / 3));
      blade.tube(0, 0, 0, 0.051, 0.108, 0.34, ice);
      blade.tube(0, 0.34, 0, 0.108, 0.023, 1.46, ice);
      blade.tube(0, 1.8, 0, 0.023, 0.012, 0.123, signal);
    }
    hub.add(blade.mesh(paint, 'rotor'));
    root.rotation.y = -side * 0.59;
    return {
      label: '풍력 터빈 가동하기',
      seconds: 11,
      update(t) {
        hub.rotation.z = -Math.PI * 8 * (1 - Math.cos(t * Math.PI));
      },
    };
  }
  S.tube(0, 0.38, 0, 0.68, 0.65, 0.16, metal, 28);
  S.tube(0, 0.54, 0, 0.46, 0.37, 0.43, signal, 20);
  S.tube(0, 0.97, 0, 0.38, 0.4, 0.076, metal, 20);
  for (let j = 0; j < 8; j++)
    S.tube(0.55 * Math.sin(j * 0.785), 0.53, 0.55 * Math.cos(j * 0.785), 0.046, 0.046, 0.06, ice, 6);
  root.add(S.mesh(paint, 'work-cell'));
  function link(parent, y, len, thick) {
    const pivot = new T.Group();
    pivot.position.y = y;
    parent.add(pivot);
    const s = shapes(T);
    s.box(0, 0.025, 0, thick, len, thick, signal);
    s.box(0, 0.18, 0, 0.085, len * 0.65, thick + 0.01, metal);
    const r = thick * 0.76;
    s.bar([0, 0, -r], [0, 0, r], r, signal, 18);
    s.bar([0, 0, -r - 0.02], [0, 0, r + 0.02], r * 0.71, metal, 18);
    s.bar([0, 0, -r - 0.03], [0, 0, r + 0.03], r * 0.45, ice, 18);
    pivot.add(s.mesh(paint, 'link'));
    return pivot;
  }
  const base = new T.Group();
  root.add(base);
  const shoulder = link(base, 1.065, 1.45, 0.42),
    elbow = link(shoulder, 1.45, 1.08, 0.31),
    wrist = link(elbow, 1.08, 0.3, 0.19);
  const tongs = shapes(T);
  for (const d of [-1, 1]) {
    tongs.box(d * 0.15, 0.27, 0, 0.05, 0.29, 0.14, metal);
    tongs.box(d * 0.11, 0.54, 0, 0.13, 0.045, 0.15, signal);
  }
  wrist.add(tongs.mesh(paint, 'gripper'));
  function update(t) {
    const turn = Math.cos(2 * t * Math.PI);
    base.rotation.y = 0.89 * turn;
    shoulder.rotation.z = 0.18 + 0.25 * turn;
    elbow.rotation.z = -1.6 + 0.33 * turn;
    wrist.rotation.z = -Math.PI - shoulder.rotation.z - elbow.rotation.z;
  }
  update(0);
  return { label: '로봇 팔 작동하기', seconds: 7, update };
}
export function build(T, options, place, entry, current) {
  const titles = ['A1', 'A2', 'B1', 'B2'];
  const decks = [
    {
      directory: 'A1    A2    B1    B2',
      stop: '1F   EXPO',
      label: '1층으로 내려가기',
      rooms: titles.map((id, i) => ({
        title: 'HALL   ' + id,
        w: 36,
        d: 54,
        h: 12,
        theme: {
          name: ['WIND POWER', 'SMART FACTORY', 'ENERGY', 'ROBOTICS'][i],
          wind: i % 2 === 0,
          accent: ['#006871', '#89472d', '#166350', '#2f5172'][i],
        },
      })),
    },
    {
      directory: 'MEETING   201 - 204',
      stop: '2F   201 - 204',
      label: '회의실 2층으로',
      rooms: titles.map((_, i) => ({ title: 'ROOM   ' + (201 + i), w: 12, d: 16, h: 4.9, meeting: true })),
    },
    {
      directory: 'CONVENTION   A + B + C',
      stop: '3F   A + B + C',
      label: '컨벤션홀 3층으로',
      rooms: [
        {
          title: 'A + B + C',
          w: 47.7,
          d: 28,
          h: 10,
          stage: {
            rows: 18,
            cols: 80,
            pitch: 0.84,
            rise: 0,
            chair: 0.49,
            blocks: [16, 16, 16, 16, 16],
            width: 29,
            depth: 4.3,
            screen: 'ENERGY SUMMIT',
          },
        },
      ],
    },
  ];
  return visit(
    T,
    options,
    place,
    entry,
    current,
    { decks, trim: '#ffd598', ink: '#1d6765', walk: '#b9bdb0' },
    industry,
  );
}
