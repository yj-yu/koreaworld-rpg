// Facing east, the northern galleries are on the left. Distances along
// the axis are compressed to fit the multiplayer room (150 m radius).
import { free } from '../walk.js';

export const rise = 6, run = 12, steps = 36, end = 124, pit = 8;
export const stairs = [{ start: 6, level: 0 }, { start: 30, level: 1 }];
export const bridges = [[61, 66], [115, end]];
export const doors = [27, 51, 85, 108];
export const tower = -103;
export const stairY = (s, d) => (s.level + Math.min(steps, Math.max(0, Math.ceil((d - s.start) * steps / run))) / steps) * rise;
const rect = (x, z, w, d, h = 5.8) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2, h];
const inBox = (b, x, z, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;

export function plan(m) {
  const floors = [], cases = [], seats = [], signs = [], panels = [], shows = [];
  const desk = { x: 5.8, z: -11 }, board = { x: -5.8, z: -11 };
  for (let i = 0; i < 3; i++) {
    const walls = [rect(0, 0, 60, .32), rect(0, -end, 60, .32)];
    const solids = [], rails = [], y = i * rise;
    for (const side of [-1, 1]) {
      const line = (x, from, to, w = .38) => walls.push(rect(side * x, -(from + to) / 2, w, to - from));
      line(29, 0, end);
      line(18, 0, 25);
      for (let k = 0; k < doors.length; k++) {
        const d = doors[k];
        line(18, d + 2, (doors[k + 1] || end + 2) - 2);
        if (!k) walls.push(rect(side * 23.5, -22, 11, .4));
        signs.push({ x: side * 17.78, y: y + 3.48, z: -d, side, id: i === 1 && side < 0 && d === 85 ? 5 : [[1, 2], [3, 4], [6, 7]][i][+(side > 0)] });
      }
      if (i) {
        rails.push(rect(side * 12, -stairs[i - 1].start, 4, .14, 1.1));
        let d = 0;
        for (const [a, b] of bridges) {
          rails.push(rect(side * pit, -(d + a) / 2, .14, a - d, 1.1));
          d = b;
        }
      }
      for (const s of stairs) if (i === s.level || i === s.level + 1) {
        for (const edge of [10, 14]) rails.push(rect(side * edge, -s.start - run / 2, .14, run, 1.1));
      }
      for (const d of [34, 43, 58, 72, 80, 94, 101, 115]) {
        if (i === 1 && side < 0 && (d === 72 || d === 80)) continue;
        const x = side * (d % 2 ? 25 : 22.6);
        cases.push({ x, y, z: -d, side, level: i, k: cases.length });
        solids.push(rect(x, -d, 1.35, 3.4, 2.6));
      }
      for (const x of [5.1, 7.8]) solids.push(rect(side * x, -21, .94, .96, 6));
      for (const d of [23, 56, 76, 97, 113]) {
        seats.push({ x: side * 15.8, y, z: -d });
        solids.push(rect(side * 15.8, -d, .85, 3.4, .55));
      }
    }
    if (i) for (const [a, b] of bridges) {
      for (const d of [a, b]) if (d < end) rails.push(rect(0, -d, 16, .16, 1.1));
    }
    if (!i) {
      solids.push(rect(0, tower, 7.4, 7.4, 14), rect(desk.x, desk.z, 4.8, 1.35, 1.12), rect(board.x, board.z, 3.2, .6, 2.4));
      for (const d of [38, 78]) for (const sign of [-1, 1]) {
        seats.push({ x: sign * 6.3, y, z: -d });
        solids.push(rect(sign * 6.3, -d, .85, 3.4, .55));
      }
    }
    if (i === 1) {
      for (const d of [65, 91]) walls.push(rect(-23.5, -d, 11, .36));
      walls.push(rect(-20.4, -83, .3, 8));
      solids.push(rect(-24.3, -84.5, 6.7, 2.5, 1.45));
    }
    floors.push({ walls, solids, rails });
  }
  for (const [side, level, d] of [[1, 0, 17], [-1, 0, 31], [1, 0, 31], [-1, 1, 31], [1, 1, 31], [-1, 1, 89], [-1, 2, 31], [1, 2, 31]]) {
    panels.push({ x: side * 17.78, y: level * rise, z: -d, yaw: -side * Math.PI / 2 });
  }
  shows.push({ q: m.halls[0].show[0], front: [0, tower + 4.6] });
  for (const k of [0, 1]) shows.push({ q: m.halls[5].show[k], y: rise, front: [-25.8 + 3 * k, -82.4] });

  // Horizontal steps and the walk surface use the same risers. Crossing a
  // stair sideways, stepping through a slab or walking out into the void fails.
  function support(x, z, y, r) {
    const d = -z, a = Math.abs(x), i = Math.round(y / rise);
    if (i && a < pit && !bridges.some(([p, q]) => d >= p && d <= q)) return;
    const f = floors[i];
    if (i === 0 && a < 7.5 && d < 1.05) return;
    if (!f || !free(f, x, z, r) || f.rails.some(b => inBox(b, x, z, r))) return;
    if (a >= 10 && a <= 14) for (const s of stairs) {
      if ((i === s.level || i === s.level + 1) && d >= s.start && d <= s.start + run) return stairY(s, d);
    }
    return i * rise;
  }
  function move(c, x, z) {
    const y = c.y || 0, next = support(x, z, y, .3);
    if (Math.abs(next - y) <= .2) Object.assign(c, { x, y: next, z });
  }
  function visible(x, y, z) {
    const i = Math.floor(y / rise), f = floors[i], h = y - i * rise;
    if (!f || z > -.2 || f.walls.some(b => inBox(b, x, z, .12))) return false;
    if (z > -.96 && Math.abs(x) < 7.5 && y < 3.5) return false;
    if (z > -1.4 && Math.abs(x) < 11.2 && y >= 3.4 && y < 4.25) return false;
    if (Math.abs(x) < 3.6 && Math.abs(z - tower) < 3.6 && y < 14) return false;
    const slab = Math.abs(x) >= pit || bridges.some(([a, b]) => -z >= a && -z <= b);
    const s = stairs.find(t => Math.abs(Math.abs(x) - 12) < 2 && -z >= t.start && -z <= t.start + run);
    if (s && i === s.level && y < stairY(s, -z) + .13) return false;
    if (slab && (h < .1 || h > 5.4) && !(s && i === s.level)) return false;
    if (h < 1.24 && f.rails.some(b => inBox(b, x, z, .12))) return false;
    return !f.solids.some(b => h < b[4] && inBox(b, x, z, .12));
  }

  // Move up to eye level when looking closely at an exhibit. The avatar
  // would otherwise sit between the camera and the piece.
  function examining(c, yaw) {
    const x = c.x - 2 * Math.sin(yaw), z = c.z - 2 * Math.cos(yaw), y = c.y || 0;
    return cases.some(b => b.y === y && Math.abs(b.x - x) < 1.2 && Math.abs(b.z - z) < 1.8)
      || (y === rise && Math.abs(x + 24.3) < 3.2 && Math.abs(z + 84.5) < 2.55)
      || (!y && Math.abs(x) < 4 && Math.abs(z - tower) < 4);
  }

  // Guests take the ground-floor loop. Keep both flights out of their path.
  const walls = [...floors[0].walls, ...[-12, 12].map(x => rect(x, -12, 4.2, run))];
  const views = cases.filter(c => !c.level).map(({ x, z, side }) => ({ x: x - 2 * side, z, look: [x, z] }));
  views.push({ x: 0, z: -97, look: [0, tower] }, { x: 5.2, z: -102, look: [0, tower] });
  return { ext: [-30, 30, -end - 1, 1], walls, solids: floors[0].solids, floors, move, visible, examining, entry: { z: -4, pitch: -.11 }, cases, seats, panels, shows,
    signs, desk, board, views, posts: [{ x: -7.5, z: -22, yaw: 0 }, { x: 8.5, z: -107, yaw: -1.2 }] };
}
