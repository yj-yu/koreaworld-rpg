// Floor plan of a museum as numbers: a lobby inside the door and its halls in two columns behind it, one round trip that ends in the lobby again. The door is at
// (0, 0), the rooms lie towards -z. ESTIMATED for every museum: how many metres, where the doors are, which case stands where. Published: the halls and their themes.
import { SHAPES } from './shapes/index.js';
const { abs, max, min, PI } = Math;
export const W = 11, HIGH = 4.4, LOBBY = 9.5, DOOR = { half: 1, high: 2.55 }, EYE = 1.05;
const T = .15;            // half a wall
const AISLE = 2.5;        // where the doors lie beside the middle wall, metres from it
const WALLCASE = { deep: .8, high: 2.5, foot: .75 };

/** Room that a piece takes: { w, d (metres on the floor), h, open: stands free on a low plinth, base: height it stands at } */
export function standOf({ k, size: q }) {
  if (!SHAPES[k]) throw Error('no shape ' + k);
  const h = { arhats: q.h * 1.1, mirror: q.d, face: q.d, landscape: q.s, coffin: q.d, wheels: q.h, shoes: q.h, moulds: .06, zither: .12, boat: .4, album: q.h * .9, plate: q.h, cannon: .5, mortar: .7 }[k] ?? q.h;
  const w = { arhats: q.h * .72 * q.n, crown: q.d + .06, halo: .2, branch: q.d, bell: q.d, coffin: q.l, zither: q.l, boat: q.l, album: q.w * 2, mortar: q.d * 2.4, cannon: q.d * 1.5, niche: q.w, seated: h * .8, standing: h * .45, incense: h * .4, lantern: 1, jar: h * .75, stele: h * .66, guardian: q.w, rider: q.l, wheels: q.w, moulds: .2, shoes: .3, flame: q.w, landscape: q.s }[k] ?? h * 1.1;
  const d = { boat: q.w, cannon: q.l, mortar: q.l * 1.1, guardian: q.l, coffin: q.d, zither: q.w, moulds: q.l, shoes: q.l, album: .45, lantern: 1, niche: q.w }[k] ?? w;
  const open = h > .85 || max(w, d) > 1.2;
  return { w, d, h, open, base: open ? (h > 1.6 ? .22 : h > .6 ? .55 : .4) : max(.8, min(1.02, 1.42 - h * .5)) };
}

export function planMuseum(m) {
  const n = m.halls.length, left = Math.ceil(n / 2), need = h => max(8.5, 4.6 + h.show.reduce((a, s) => a + max(2.7, standOf(s).d + 2.2), 0));
  const columns = [m.halls.slice(0, left), m.halls.slice(left)], deep = max(...columns.map(c => c.reduce((a, h) => a + need(h), 0)));
  const P = { halls: [{ i: 0, lobby: true, x0: -W + T, x1: W - T, z0: -LOBBY + T, z1: -T, openings: [] }], walls: [], solids: [], shows: [], islands: [], cases: [], panels: [], benches: [], posts: [], views: [], ext: [-W - T, W + T, -LOBBY - deep - T, T], deep: LOBBY + deep, high: HIGH, guests: [4, 9] };
  const [lobby] = P.halls, link = (side, hall, at) => hall.openings.push([side, at]);
  // halls: up the left column, down the right one
  columns.forEach((c, right) => {
    let z = right ? -P.deep : -LOBBY;
    const spare = (deep - c.reduce((a, h) => a + need(h), 0)) / c.length, s = right ? 1 : -1;
    c.forEach((row, k) => {
      const long = need(row) + spare, z0 = right ? z : z - long, hall = { i: P.halls.length, row, right: !!right, x0: right ? T : -W + T, x1: right ? W - T : -T, z0: z0 + T, z1: z0 + long - T, openings: [] };
      P.halls.push(hall);
      z = right ? z + long : z - long;
      hall.doorX = s * (k % 2 ? W - AISLE - .4 : AISLE); // where one comes in; doors change sides so that nobody walks past a hall
    });
  });
  const wall = (x0, z0, x1, z1) => P.walls.push([x0, z0, x1, z1]);
  const across = (z, x0, x1, gaps) => { let at = x0; for (const g of [...gaps].sort((a, b) => a - b)) { wall(at, z - T, g - DOOR.half, z + T); at = g + DOOR.half; } wall(at, z - T, x1, z + T); };
  for (const c of [0, 1]) { // walls between the halls of a column and the lobby
    const list = P.halls.filter(h => !h.lobby && +h.right === c), order = c ? [...list].reverse() : list, x = c ? [0, W] : [-W, 0];
    order.forEach((h, k) => {
      const before = k ? order[k - 1] : lobby, at = c && k === 0 ? AISLE : c ? order[k - 1].doorX : h.doorX;
      across(h.z1 + T, ...x, [at]);
      link('front', h, at); link('back', before, at);
      if (c) { if (k === 0) h.outX = at; }
    });
  }
  const top = P.halls[left], first = P.halls[left + 1], turn = -P.deep + min(3.2, (top.z1 - top.z0) / 2, (first.z1 - first.z0) / 2);
  link('right', top, turn); link('left', first, turn);
  wall(-W - T, -P.deep, -W + T, 0); wall(W - T, -P.deep, W + T, 0); wall(-W, -P.deep - T, W, -P.deep + T);
  wall(-T, -P.deep, T, turn - DOOR.half); wall(-T, turn + DOOR.half, T, -LOBBY);
  wall(-W, -T, -DOOR.half, T); wall(DOOR.half, -T, W, T); lobby.openings.push(['front', 0]);

  const solid = (x, z, w, d, high) => P.solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, high]);
  for (const h of P.halls.slice(1)) {
    const s = h.right ? 1 : -1, cx = s * (W / 2 + .5), face = h.right ? PI : 0, dir = h.right ? -1 : 1, long = h.z1 - h.z0, show = h.row.show, room = show.map(q => max(2.7, standOf(q).d + 2.2)), total = room.reduce((a, b) => a + b, 0);
    // pieces one behind the other in the middle, each facing whoever comes in
    let z = h.right ? h.z0 + (long - total) / 2 : h.z1 - (long - total) / 2;
    show.forEach((q, k) => {
      const st = standOf(q), at = z + (h.right ? 1 : -1) * room[k] / 2, w = st.open ? st.w + .5 : max(.62, st.w + .3), d = st.open ? st.d + .5 : max(.62, st.d + .3);
      z += (h.right ? 1 : -1) * room[k];
      const S = { q, st, x: cx, z: at, yaw: face, hall: h.i, w, d, front: [cx, at + dir * (d / 2 + .95)] };
      P.shows.push(S);
      solid(cx, at, w + (st.open ? .3 : 0), d + (st.open ? .3 : 0), 0);
      P.views.push({ hall: h.i, x: S.front[0], z: S.front[1], look: [cx, at] });
    });
    if (!show.length) {
      const mid = (h.z0 + h.z1) / 2;
      P.islands.push({ hall: h.i, x: cx, z: mid, w: .95, d: 2.8, age: h.row.age });
      solid(cx, mid, .95, 2.8, 0);
      P.views.push({ hall: h.i, x: cx - s * 1.3, z: mid, look: [cx, mid] });
    }
    // a long case for the pots of the age along the outer wall, clear of doors on that side
    const near = side => h.openings.some(([k, x]) => k === side && abs(x) > W / 2), z0 = h.z0 + (near('back') ? 1.7 : .7), z1 = h.z1 - (near('front') ? 1.7 : .7), ox = s * (W - T - WALLCASE.deep / 2);
    P.cases.push({ ...WALLCASE, x: ox, z0, z1, side: s, hall: h.i, age: h.row.age });
    solid(ox, (z0 + z1) / 2, WALLCASE.deep, z1 - z0, WALLCASE.high);
    P.views.push({ hall: h.i, x: ox - s * 1.1, z: (z0 + z1) / 2, look: [ox, (z0 + z1) / 2] });
    // the board that opens the hall: on the wall beside the door, in front of whoever has just come in
    const turned = h === first, bz = turned ? turn + 2.9 : h.right ? h.z0 : h.z1;
    P.panels.push(turned ? { hall: h.i, x: T + .03, z: bz, yaw: PI / 2 } : { hall: h.i, x: cx + s * (abs(h.doorX) > W / 2 ? -2.2 : 1.1), z: bz - dir * .03, yaw: face + PI });
    // a bench against the middle wall and a chair-less post for the guard in the far corner
    const by = (h.z0 + h.z1) / 2 + (h.right ? 1.2 : -.6), bx = s * (T + .3);
    if (abs(by - turn) > 2.4 && long > 9) { P.benches.push({ x: bx, z: by, hall: h.i }); solid(bx, by, .45, 1.7, 0); }
    P.posts.push({ hall: h.i, x: s * .75, z: h.right ? h.z1 - .8 : h.z0 + (h === top ? long - .9 : .8), yaw: s < 0 ? -PI / 2 : PI / 2 });
  }
  // the lobby: information desk on the right, plan of the house on the left, benches
  P.desk = { x: 6.9, z: -7.3, w: 3.2, d: .8 }; solid(P.desk.x, P.desk.z, P.desk.w, P.desk.d, 0);
  P.board = { x: -6.2, z: -LOBBY + T + .03, yaw: 0 };
  for (const z of [-2.6, -5]) { P.benches.push({ x: -8.2, z, hall: 0 }); solid(-8.2, z, .45, 1.7, 0); }
  P.views.push({ hall: 0, x: -6.2, z: -LOBBY + 1.9, look: [-6.2, -LOBBY] }, { hall: 0, x: 6.4, z: -5.9, look: [6.9, -7.3] });
  return P;
}
/** The hall in which a point lies; in a doorway the one it is nearer to */
export function hallAt(P, x, z) {
  let best = P.halls[0], far = Infinity;
  for (const h of P.halls) { const d = max(h.x0 - x, x - h.x1, 0) + max(h.z0 - z, z - h.z1, 0); if (d < far) { far = d; best = h; } }
  return best;
}
