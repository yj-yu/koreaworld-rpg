// Operator's plan and ride photographs, with the pagoda at the southwest:
// https://www.childrenpark.net/sub/intro.html . The plan is pictorial.
// World anchors use the Seoul grid and the mapped park boundary (OSM way
// 417133466). Deck sizes, exact gates and cycle lengths are estimates.
import { turns, about, axisTurn, mul, spin, ramp, ease, STILL } from '../everland/turns.js';
import { railway } from './course.js';
const { PI, sin, cos, sqrt } = Math;
export const tau = 2 * PI,
  booth = [9297, 1731];
const east = PI / 2,
  north = PI,
  west = -east;
export const survey = [
  // kind, label, centre X/Z, width/depth, queue faces, metres along edge
  ['ship', '슈퍼바이킹', 9280, 1767, 35, 12, north, -7],
  ['dino', '디노기차', 9272, 1685, 16, 42, east, 0],
  ['magic', '매직스윙', 9318, 1750, 24, 11, north, 0],
  ['frog', '개구리점프', 9339, 1747, 9, 8, north, 0],
  ['bear', '스윙베어', 9359, 1718, 15, 15, north, 0],
  ['coaster', '패밀리코스터', 9320, 1685, 66, 84, east, 2],
  ['flume', '후룸라이드', 9332, 1625, 64, 37, east, -8],
  ['drop', '드롭타워', 9362, 1660, 10, 10, 0, 0],
  ['jump', '슈퍼점프', 9337, 1591, 19, 19, west, 0],
  ['horses', '회전목마', 9379, 1663, 17, 17, 0, -2],
  ['cups', '회전컵', 9394, 1685, 13, 13, west, 0],
  ['chairs', '회전그네', 9379, 1630, 19, 19, 0, 0],
  ['bumper', '범퍼카', 9381, 1602, 22, 15, 0, 0],
  ['swing', '스윙거', 9381, 1602, 22, 15, east, 0],
  ['mini', '미니바이킹', 9407, 1615, 11, 6, 0, 0],
  ['lady', '무당벌레', 9400, 1635, 9, 9, 0, 0],
  ['train', '꼬마기차', 9402, 1660, 11, 17, west, 0],
];
export const rides = survey.map(([kind, name, x, z, w, d, face, shift]) => {
  const len = face === east || face === west ? w / 2 : d / 2;
  const [a, , b] = spin(about(face), [shift, 0, len]);
  const front = (u, v) => [x + a + u * cos(face) + v * sin(face), z + b - u * sin(face) + v * cos(face)];
  const ride = {
    kind,
    name,
    x,
    z,
    deck: [w, d],
    face,
    front,
    reach: 1.42,
    at: [37.5665 - z / 110950, 126.978 + x / 88237.38064104556],
    gate: [a + sin(face) * 1.2, b + cos(face) * 1.2],
    seats: [],
    T: 30,
    stay: 13,
  };
  const seats = ride.seats;
  const seat = (part, p, q = STILL) => seats.push({ part, p, q });
  if (['coaster', 'flume', 'dino', 'train'].includes(kind)) {
    const way = (ride.way = railway(kind)),
      suspended = kind === 'coaster';
    const cars = kind === 'flume' ? 1 : suspended ? 6 : 4;
    const pitch = suspended ? 2.15 : kind === 'dino' ? 2.65 : 2.1;
    ride.T = way.T;
    for (let i = 0; i < cars; i++) for (const h of [-1, 1]) seat(kind + i, [0.38 * h, suspended ? 1.08 : 0.68, 0]);
    ride.pose = ({ t }) => {
      const s = way.distance(t),
        out = {};
      for (let i = 0; i < cars; i++) out[kind + i] = way.frame(s - i * pitch, suspended);
      return out;
    };
  } else if (kind === 'ship' || kind === 'mini' || kind === 'magic') {
    const big = kind === 'ship',
      log = kind === 'magic',
      arm = big ? 13 : log ? 8 : 3.8;
    const beat = tau * sqrt(arm / 9.81) * 1.06;
    ride.T = beat * (big ? 6 : 5);
    const pivot = (ride.pivot = arm + (big ? 1.6 : 1));
    for (const h of [-1, 1])
      for (let i = 0; i < (big ? 4 : 2); i++)
        for (const z of [-0.42, 0.42])
          seat(kind + 'Hull', [h * (0.6 + i * (big ? 1.25 : 0.83)), 0.53 + i * i * 0.071, z], about(-h * east));
    ride.pose = ({ t }) => {
      const a = (big ? 1.08 : log ? 0.86 : 0.78) * sin((t * tau) / beat) * ramp(t, ride.T * 0.35, ride.T, ride.T * 0.35);
      return { [kind + 'Hull']: { p: [arm * sin(a), pivot - arm * cos(a), 0], q: axisTurn([0, 0, 1], a) } };
    };
  } else if (kind === 'drop' || kind === 'frog') {
    const tall = kind === 'drop';
    ride.T = tall ? 31 : 23;
    for (let j = 0; j < (tall ? 4 : 1); j++)
      for (let i = 0; i < (tall ? 4 : 7); i++) {
        const q = about(j * east);
        seat(kind + 'Lift', spin(q, [(i - (tall ? 1.5 : 3)) * 0.65, 0.56, tall ? 1.82 : 1]), q);
      }
    ride.pose = ({ t }) => {
      const y = tall
        ? 29 * (ease(t / 17) - ease((t - 20) / 3.4)) + 1.3 * ramp(t - 23, 1, 7, 5)
        : (3.7 + 2.2 * cos(1.6 * t)) * ramp(t, 5, ride.T, 4);
      return { [kind + 'Lift']: { p: [0, 0.35 + y, 0], q: STILL } };
    };
  } else {
    const [n, radius, height, loops] = (ride.arc = {
      chairs: [12, 4.1, 7.8, 5],
      horses: [12, 5.5, 1.55, 2],
      cups: [7, 4.2, 0.84, 3],
      swing: [8, 4, 6.1, 4],
      bear: [6, 4.7, 1.04, 3],
      lady: [6, 2.9, 0.8, 3],
      jump: [8, 6.2, 1.2, 4],
      bumper: [7, 6, 0.58, 3],
    }[kind]);
    if (kind === 'horses') ride.icon = '🎠';
    const chairs = kind === 'chairs';
    for (let j = 0; j < n; j++) {
      const part = kind + j;
      seat(part, [0, 0, 0], about(kind === 'cups' || kind === 'bear' ? PI : east));
      if (kind === 'horses') seat(part, [0, 0, -1.75], about(east));
    }
    ride.pose = ({ t }) => {
      const a = turns(t, ride.T, loops, 6),
        f = ramp(t, 6, ride.T, 6);
      const out = { [kind + 'Hub']: { p: [0, 0, 0], q: about(a) } };
      for (let j = 0; j < n; j++) {
        const b = a + (tau * j) / n,
          q = about(b);
        const tilt = chairs ? 0.62 * f : 0,
          y = chairs
            ? -4.8 * cos(tilt)
            : kind === 'jump'
              ? f * (1.6 + 1.6 * sin(2 * b + t))
              : kind === 'horses'
                ? 0.22 * f * sin(4 * b)
                : 0;
        const z = radius + 4.8 * sin(tilt);
        const p = spin(q, [0, height + y, z]);
        let rot = q;
        if (chairs) rot = mul(q, axisTurn([1, 0, 0], -tilt));
        if (kind === 'bear' || kind === 'cups') rot = about(b + turns(t, ride.T, j % 2 ? 5 : -4, 5));
        if (kind === 'bumper') {
          p[0] *= 1.36;
          p[2] *= 0.77;
          rot = about(Math.atan2(0.77 * sin(b), 1.36 * cos(b)));
        }
        out[kind + j] = { p, q: rot };
      }
      return out;
    };
  }
  return ride;
});
