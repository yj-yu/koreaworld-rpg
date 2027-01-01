// A reserve training centre outside the Seocho site: turns one row (regions/*.js) into a whole plan of the form of plan.js. No browser needed.
//   regionPlan({ id, label, name, lat, lon, level, side, town }) -> PLAN
//     label     the city, for the list of things to do (ui/things-to-do.js). name: the whole name, on the sign and in the rooms
//     lat, lon  middle of the mock town, on open ground near the published address. level: height the ground is graded to (scripts/level-reserve-regions.mjs)
//     side      where the halls and the gate lie, seen from the mock town: 'n' | 's' | 'e' | 'w'
//     town      0 to 5: which arrangement of houses (TOWNS), 3 to 5 are the same ones with north and south exchanged
// est: arrangement, sizes, colours and the use of every hall are made for the game, alike at all centres on purpose. None is a plan of a real base.
import { COVER, FENCE, POLES, TOWN, doorAt, walls } from './plan.js';

const H = Math.PI / 2, { round, max, min } = Math;
/** Graded ground in metres from the middle of the town, for each side: [u0, v0, u1, v1] */
export const YARD = { s: [-44, -36, 44, 94], n: [-44, -94, 44, 36], e: [-42, -38, 100, 38], w: [-100, -38, 42, 38] };
// a: along the edge of the town, b: away from it. Quarter turns only, so every wall stays along x or z
const TURN = { s: [(a, b) => [a, 32 + b], 0], n: [(a, b) => [-a, -32 - b], Math.PI], e: [(a, b) => [38 + b, -a], H], w: [(a, b) => [-38 - b, a], -H] };

// Shops of the mock town. Kinds of shop only, no real business is named
const SHOPS = [['편의점', '약국', '분식', '세탁소', '은행', 'PC방', '부동산', '철물점'], ['슈퍼', '약국', '국밥', '이발소', '우체국', '문구점', '정육점', '사진관'], ['빵집', '약국', '치킨', '미용실', '은행', '당구장', '꽃집', '전파사']];
const HOMES = [0x7d8287, 0x858a8e, 0x8b9094, 0x8a8578, 0x7b8580];
// The west half of a town: [u0, v0, u1, v1, floors] of two houses north and two south of the lane. The east half mirrors it, so neither squad has the better side.
// mid: the house with the flag. gaps: middles of the alleys between the houses. desks: a counter in the outer northern and the inner southern house
const TOWNS = [
  { north: [[-27, -13, -17, -5.2, 2], [-14, -14, -5, -5.2, 2]], south: [[-27, 5.2, -17, 13, 1], [-14, 5.2, -5, 14, 2]], mid: [-5.5, -27, 5.5, -19, 2], gaps: [-15.5, -15.5], desks: [[-22, -10.4], [-9.6, 10.6]] },
  { north: [[-28, -15, -19, -5.2, 1], [-15, -12.5, -5, -5.2, 2]], south: [[-28, 5.2, -16, 12, 2], [-12.4, 5.2, -5, 15, 1]], mid: [-7, -27.5, 7, -19.5, 1], gaps: [-17, -14.2], desks: [[-23.5, -11.5], [-8.7, 11.4]] },
  { north: [[-27, -12.5, -18, -5.2, 2], [-14, -15, -5, -5.2, 1]], south: [[-25.5, 5.2, -15.5, 14, 1], [-12, 5.2, -5, 12.6, 2]], mid: [-6, -28, 6, -19.4, 2], gaps: [-16, -13.8], desks: [[-22.5, -9.8], [-8.5, 9.8]] },
];
const turnedOver = v => -v || 0;

function townPlan(index, tones) {
  const T = TOWNS[index % 3], over = index >= 3, names = SHOPS[index % 3], f = over ? turnedOver : v => v;
  const rows = [...T.north, ...T.north.map(([a, b, c, d, n]) => [-c, b, -a, d, n]).reverse(), ...T.south, ...T.south.map(([a, b, c, d, n]) => [-c, b, -a, d, n]).reverse()];
  const houses = rows.map(([u0, a, u1, b, floors], i) => {
    const v0 = min(f(a), f(b)), v1 = max(f(a), f(b)), w = u1 - u0, d = v1 - v0, front = v0 > 0 ? 'n' : 's', back = front === 'n' ? 's' : 'n';
    // doors and windows of the east half mirror those of the west half as well
    const at = s => (u0 < 0 ? s : 1 - s) * w;
    return { id: (i < 4 ? 'n' : 's') + (i % 4 + 1), name: names[(i + index) % 8], ink: i, u0, v0, u1, v1, floors, front, tone: HOMES[(i * 2 + index + tones) % 5],
      open: { [front]: [['door', at(.28), 1.1], ['window', at(.68), 1.8]], [back]: [['window', at(.3), 1.4], ['door', at(.75), 1.1]], w: [['window', d / 2, 1.4]], e: [['window', d / 2, 1.4]] } };
  });
  const [u0, a, u1, b, floors] = T.mid, v0 = min(f(a), f(b)), v1 = max(f(a), f(b)), w = u1 - u0, d = v1 - v0, front = over ? 'n' : 's', back = over ? 's' : 'n';
  houses.push({ id: 'mid', name: '주민센터', ink: 8, u0, v0, u1, v1, floors, front, tone: 0x9a9c98, open: { [front]: [['window', w * .22, 1.6], ['door', w / 2, 1.4], ['window', w * .78, 1.6]], [back]: [['window', w / 2, 1.6]], w: [['door', d / 2, 1.1]], e: [['door', d / 2, 1.1]] } });
  // the things to crouch behind are those of the first town: only what stood in an alley or a house moves with it
  const place = q => {
    const s = Math.sign(q.u) || 1; let { u, v } = q;
    if (q.k === 'desk') [u, v] = [-s * T.desks[v < 0 ? 0 : 1][0], T.desks[v < 0 ? 0 : 1][1]];
    else if (q.k === 'crate' && v > -12) u = -s * T.gaps[0]; else if (q.k === 'tyres' && v > 5) u = -s * T.gaps[1];
    return { ...q, u, v: f(v), r: over ? turnedOver(q.r) : q.r };
  };
  return { houses, cover: COVER.map(place), flag: { u: 0, v: f((a + b) / 2) }, ends: over ? [-31.8, -b] : [b + .1, 31.8], over };
}

/** Four halls that stand by themselves, all with their doors to the drill ground. a, b: see TURN. e: edge with the door */
const HALLS = [
  { id: 'reception', name: '안보교육관', h: 11, floors: 3, e: 1, box: [-37, 24, -22, 54] },
  { id: 'gear', name: '장구류 대여소', h: 4.6, floors: 1, e: 3, box: [24, 26, 37, 46] },
  { id: 'screen', name: '영상모의사격장', h: 7.4, floors: 2, e: 2, box: [-37, 5, -13, 19] },
  { id: 'range', name: '실내사격장', h: 8, floors: 1, e: 2, box: [5, 5, 37, 19] },
];
const PAINT = [[0xd9d4c6, 0x5d6f63], [0xd2cdbd, 0x6b5f4d], [0xd5d8d6, 0x4f6170], [0xddd6c8, 0x55664c]];

export function regionPlan({ id, name, lat, lon, level, side = 's', town = 0 }) {
  // the map of the game (visit/places.js xz)
  const x = round((lon - 126.978) * 88237.38), z = round((37.5665 - lat) * 110950), [put, yaw] = TURN[side], at = (a, b) => { const [u, v] = put(a, b); return [x + u, z + v]; };
  let mark = 0; for (const c of id) mark = mark * 31 + c.charCodeAt(0) >>> 0;
  const { houses, cover, flag, ends, over } = townPlan(town, mark % 5), [tone, band] = PAINT[mark % 4], f = over ? turnedOver : v => v, spot = (u, v, more) => ({ x: x + u, z: z + v, ...more });
  const T = { x, z, x0: x - 38, x1: x + 38, z0: z - 32, z1: z + 32, level, lane: TOWN.lane, side: TOWN.side, walk: TOWN.walk, ends,
    starts: { blue: spot(-34, 0, { yaw: H }), red: spot(34, 0, { yaw: -H }) }, flag: spot(flag.u, flag.v), desk: spot(-30, f(-24), { yaw: over ? Math.PI : 0 }),
    board: { s: { ...spot(-7, 32.06), yaw: 0 }, n: { ...spot(7, -32.06), yaw: Math.PI }, e: { ...spot(38.06, 7), yaw: H }, w: { ...spot(-38.06, -7.2), yaw: -H } }[side] };
  const halls = HALLS.map(({ box: [a0, b0, a1, b1], ...h }) => ({ ...h, own: true, s: .5, tone: h.id === 'range' ? 0xb9bdbb : tone, band, pts: [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)].flat() }));
  const door = Object.fromEntries(halls.map(h => [h.id, doorAt(h, h.s)])), [gx, gz] = at(0, 58), [sx, sz] = at(12, 40), along = at(-1, 58);
  const doors = { ...door, cpr: doorAt(halls[0], .24), drone: spot(-32, f(25), { yaw: H }) };
  // the fence of the first town, with a third way in on the side of the halls (the west and the east side are open already)
  const fence = FENCE.flatMap(q => q[1] === q[3] && (side === 's' && q[1] > 0 || side === 'n' && q[1] < 0) ? [[q[0], q[1], -3, q[3]], [3, q[1], q[2], q[3]]] : [q]);
  return {
    id, name, est: true, town: T, doors, halls, houses, cover: cover.map(q => ({ ...q, x: x + q.u, z: z + q.v })), fence, poles: { ...POLES, at: POLES.at.map(([u, v]) => [u, f(v)]) },
    arena: { id, x, z, y: () => level, bounds: { x0: T.x0, x1: T.x1, z0: T.z0, z1: T.z1 }, starts: T.starts, flag: T.flag, desk: T.desk },
    gate: { x: gx, z: gz, ux: along[0] - gx, uz: along[1] - gz, half: 3.4, wings: [14, 14] }, stand: { x: sx, z: sz, yaw: yaw - H }, yard: YARD[side].map((v, i) => v + (i & 1 ? z : x)),
  };
}
export { walls };
