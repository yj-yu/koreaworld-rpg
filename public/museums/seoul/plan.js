// Facing east, the northern galleries are on the left. Distances along
// the axis are compressed to fit the multiplayer room (150 m radius).
import { wings } from './collection.js';
import { free } from '../walk.js';

export const rise = 6, run = 12, steps = 36, end = 124, pit = 8;
export const stairs = [{ start: 6, level: 0 }, { start: 30, level: 1 }];
export const bridges = [[61, 66], [115, end]];
export const doors = [27, 51, 85, 108];
export const tower = -103;
export const stairY = (s, d) => (s.level + Math.min(steps, Math.max(0, Math.ceil((d - s.start) * steps / run))) / steps) * rise;
const rect = (x, z, w, d, h = 5.8) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2, h];
// Compact cases bring small objects up towards eye level. The storage
// walls, scrolls and large furniture keep the full depth of their mounts.
const wallWidth = { helmet: 6.4, orchid: 6.4, axe: 5.8, mural: 4.7, fan: 4.2, amitabha: 3.2, type: 4, cup: 3.5, mask: 1.62 };
const raised = new Set(['dagger','knife','brick','cup','comb','gilt','tile','burner','melon','dragon','helmet','orchid','chest']);
const inBox = (b, x, z, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;

export function plan(m) {
  const floors = [], rooms = [], cases = [], seats = [], signs = [], panels = [], shows = [];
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
        let id = [[2, 1], [3, 4], [6, 7]][i][+(side > 0)];
        if (i === 1 && side > 0 && d === 27) id = 5;
        if (i === 0 && side < 0 && d === 108) id = 1;
        signs.push({ x: side * 17.78, y: y + 3.48, z: -d, side, id });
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
      let start = i === 1 && side > 0 ? 44 : 22;
      for (const bay of wings[i][+(side > 0)]) {
        const length = bay.end - start;
        rooms.push({ ...bay, side, y, start });
        // The inner aisle stays continuous between the exhibition bays.
        if (start > 22 && !(i === 1 && side > 0 && start === 44)) walls.push(rect(side * 25.7, -start, 6.4, .24));
        for (const [index, item] of bay.pieces.entries()) {
          const z = -start - length * (index + .5) / bay.pieces.length;
          const high = raised.has(item.model);
          const [offset, w, d, h, base] = {
            wall: [28.05, Math.min(wallWidth[item.model] || 3.12, length / bay.pieces.length - .6), 1.36, high && !['orchid','helmet'].includes(item.model) ? 2.49 : 3.25, high ? 1.125 : .9],
            desk: [24.6, 1.76, 1.05, 1.38, 1],
            island: [24.6, 1.25, 1.06, 2.19, 1.073],
            tall: [24.6, 1.84, 1.34, 2.7, .64],
            open: [24.6, 1.72, 1.42, 2.6, .54],
            stage: [27, item.model === 'royal' ? 6.8 : 4.8, 3.25, 3.75, .28],
            screen: [26, 4.2, .45, 3.9, .12],
            niche: [27.4, 3.9, 2.45, 3.74, .72],
          }[item.style];
          const x = side * offset, front = [x - side * (d / 2 + 1), z];
          cases.push({ ...item, room: bay.room, x, y, z, w, d, h, base, span: length / bay.pieces.length, front, side, level: i });
          solids.push(rect(x, z, d, w, h));
        }
        start = bay.end;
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
      walls.push(rect(23.5, -44, 11, .36));
      walls.push(rect(20.4, -28, .3, 8));
      solids.push(rect(24.3, -38, 6.7, 2.5, 1.45));
    }
    floors.push({ walls, solids, rails });
  }
  for (const [side, level, d] of [[1, 0, 17], [1, 0, 31], [-1, 0, 31], [-1, 1, 31], [1, 1, 55], [1, 1, 31], [-1, 2, 31], [1, 2, 31]]) {
    panels.push({ x: side * 17.78, y: level * rise, z: -d, yaw: -side * Math.PI / 2 });
  }
  shows.push({ q: m.halls[0].show[0], front: [0, tower + 4.6] });
  for (const k of [0, 1]) shows.push({ q: m.halls[5].show[k], y: rise, front: [22.8 + 3 * k, -35.9] });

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
    return cases.some(b => b.y === y && Math.abs(b.x - x) < b.d / 2 + .8 && Math.abs(b.z - z) < b.w / 2 + .25)
      || (y === rise && Math.abs(x - 24.3) < 3.2 && Math.abs(z + 38) < 2.55)
      || (!y && Math.abs(x) < 4 && Math.abs(z - tower) < 4);
  }

  // Guests take the ground-floor loop. Keep both flights out of their path.
  const walls = [...floors[0].walls, ...[-12, 12].map(x => rect(x, -12, 4.2, run))];
  const views = cases.filter(c => !c.level).map(({ x, z, front }) => ({ x: front[0], z, look: [x, z] }));
  views.push({ x: 0, z: -97, look: [0, tower] }, { x: 5.2, z: -102, look: [0, tower] });
  return { ext: [-30, 30, -end - 1, 1], walls, solids: floors[0].solids, floors, move, visible, examining, entry: { z: -4, pitch: -.11 }, rooms, cases, seats, panels, shows,
    signs, desk, board, views, posts: [{ x: -7.5, z: -22, yaw: 0 }, { x: 8.5, z: -107, yaw: -1.2 }] };
}
