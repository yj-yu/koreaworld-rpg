// Floor plan of a literature house as numbers, in the form that the walk, the visitors and the camera of the museums read (public/museums/plan.js). The door is at
// (0, 0), the rooms lie towards -z: a lobby with a reading corner, a hall with the life of the writer, the writer's room behind a rail where the way turns, a hall
// with the books and a scene from the works, and the lobby again. ESTIMATED for every house: sizes and order of the rooms, and on which side the round begins (side).
const { max, PI } = Math;
export const W = 6.4, HIGH = 3.1, LOBBY = 5.6, ROOM = { half: 3.4, deep: 3.7, gap: 2.9 }, TURN = 1.35, STAND = { w: .66, d: .5, h: .94 };
const T = .15, DOORS = 3.3;

export function planHouse(h) {
  const s = h.side, long = max(7.2, 3.6 + h.books.length * 1.35), end = -LOBBY - long, turn = end + TURN;
  const box = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2], P = { side: s, long, end, high: HIGH, guests: [2, 4], walls: [], solids: [], posts: [], views: [], benches: [], ext: [-W - T, W + T, end - ROOM.deep - T, T], deep: LOBBY + long + ROOM.deep };
  const hall = (i, a, b, z0, z1, openings) => ({ i, x0: Math.min(a, b) + T, x1: max(a, b) - T, z0: z0 + T, z1: z1 - T, openings });
  P.halls = [
    { ...hall(0, -W, W, -LOBBY, 0, [['front', 0], ['back', -DOORS], ['back', DOORS]]), lobby: true },
    hall(1, -s * W, 0, end, -LOBBY, [['front', -s * DOORS], [s > 0 ? 'right' : 'left', [turn, TURN - T]], ['back', [-s * ROOM.gap / 2, ROOM.gap / 2 - T]]]),
    hall(2, 0, s * W, end, -LOBBY, [['front', s * DOORS], [s > 0 ? 'left' : 'right', [turn, TURN - T]], ['back', [s * ROOM.gap / 2, ROOM.gap / 2 - T]]]),
    hall(3, -ROOM.half, ROOM.half, end - ROOM.deep, end, [['front', [0, ROOM.gap - T]]]),
  ];
  const wall = (x0, z0, x1, z1) => P.walls.push([x0, z0, x1, z1]);
  wall(-W - T, end, -W + T, 0); wall(W - T, end, W + T, 0); wall(-W, -T, -1, T); wall(1, -T, W, T);
  wall(-W, -LOBBY - T, -DOORS - 1, -LOBBY + T); wall(-DOORS + 1, -LOBBY - T, DOORS - 1, -LOBBY + T); wall(DOORS + 1, -LOBBY - T, W, -LOBBY + T);
  wall(-T, end + 2 * TURN - T, T, -LOBBY); wall(-W, end - T, -ROOM.gap, end + T); wall(ROOM.gap, end - T, W, end + T);
  wall(-ROOM.half - T, end - ROOM.deep, -ROOM.half + T, end); wall(ROOM.half - T, end - ROOM.deep, ROOM.half + T, end); wall(-ROOM.half, end - ROOM.deep - T, ROOM.half, end - ROOM.deep + T);
  const solid = (x, z, w, d, high = 0) => P.solids.push([...box(x, z, w, d), high]), view = (hallNo, x, z, look) => P.views.push({ hall: hallNo, x, z, look });

  // the lobby: desk between the two ways, reading corner on the side of the books, hours beside the door
  P.desk = { x: 0, z: -4.2, w: 2.1, d: .62 }; solid(P.desk.x, P.desk.z, P.desk.w, P.desk.d);
  P.read = { x: s * 4.3, z: -2.5, shelf: { x: s * (W - T - .16), z: -2.5, w: 3.3 } };
  solid(P.read.shelf.x, P.read.shelf.z, .34, 3.3, 1.9); solid(P.read.x, P.read.z, .95, .95); for (const e of [-1, 1]) solid(P.read.x, P.read.z + e * .85, .5, .5);
  P.board = { x: -s * 2.4, z: -T - .03, yaw: PI };
  view(0, -s * 2.4, -1.7, [-s * 2.4, 0]); view(0, P.read.x - s * 1.05, P.read.z, [P.read.x, P.read.z]);
  // the life: one long board on the outer wall, letters and small things in a case along the middle wall
  P.count = h.life.length;
  P.life = { x: -s * (W - T - .03), z0: -LOBBY - .75, z1: end + .55, yaw: s * PI / 2 };
  for (const t of [.2, .5, .8]) { const z = P.life.z0 + (P.life.z1 - P.life.z0) * t; view(1, -s * (W - 1.5), z, [-s * W, z]); }
  P.keep = { x: -s * .52, z: -LOBBY - 2.3, w: .56, d: 2.1 }; solid(P.keep.x, P.keep.z, P.keep.w, P.keep.d); view(1, -s * 1.5, P.keep.z, [P.keep.x, P.keep.z]);
  // the writer's room behind its rail
  P.room = { z: end - .02, back: end - ROOM.deep + T, half: ROOM.half - T };
  solid(0, end + .05, ROOM.gap * 2, .3); for (const x of [-1.4, 1.4]) view(x * s < 0 ? 1 : 2, x, end + 1.1, [x * .5, end - 1.6]);
  P.rail = { x: 0, z: end + 1, look: [0, end - 1.6] };
  // the books on stands along the outer wall, the scene on a table in the middle of the hall
  P.books = h.books.map((q, i) => { const z = -LOBBY - 1.5 - i * 1.35 - (long - 3.6 - h.books.length * 1.35) / 2, x = s * (W - T - STAND.d / 2 - .05); solid(x, z, STAND.d, STAND.w); view(2, x - s * 1.05, z, [x, z]); return { q, x, z, yaw: -s * PI / 2, front: [x - s * .95, z] }; });
  P.scene = { x: s * 2.25, z: -LOBBY - long / 2 + .5, half: .78, high: .8 }; solid(P.scene.x, P.scene.z, 1.56, 1.56);
  view(2, P.scene.x, P.scene.z + 1.4, [P.scene.x, P.scene.z]); view(2, P.scene.x - s * 1.3, P.scene.z, [P.scene.x, P.scene.z]);
  return P;
}
