// What stands and walks where in the yard of a temple. The outlines of the map and of the landmark models decide what is free; ESTIMATED: every spot chosen on it.
import { ROLES } from '../../../public/temples/places.js';

const room = Object.fromEntries(ROLES.map(r => [r.id, r.r]));
const LANTERNS = 4;
const SWEPT = 6;
const SWEEPERS = 3;
const BESIDE = 1.9; // metres from the middle of the kitchen yard to the row of those who work at the tubs
const YARD = 34; // metres from the middle of the yard within which it is swept
const HUNG = 14; // and within which lanterns hang

const LEG = 95; // longest walk between two corners of the round
const long = line => line.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) : 0), 0);

export function layout(t, x, z, yard) {
  const on = ([a, b]) => [x + a, z + b];
  const face = t.front * Math.PI / 180; // compass heading of the front: 0 north, 90 east
  const yaw = Math.atan2(Math.sin(face), -Math.cos(face));
  const [ax, az] = [Math.sin(yaw), Math.cos(yaw)]; // out of the hall
  const mid = on(t.yard);
  const field = yard.field(...mid);
  const door = field.reach(...on(t.hall));
  const pieces = [];
  const taken = [];
  const walked = []; // ways stay free of things
  const fits = (px, pz, r) => yard.free(px, pz) >= r + .3 && taken.every(q => Math.hypot(q.x - px, q.z - pz) > q.r + r + .4)
    && walked.every(([u, v]) => Math.hypot(u - px, v - pz) > r + .8);
  /** The free spot nearest to (px, pz) for a role, or none within `far` metres */
  function put(role, px, pz, turn, { far = 25, soft = false } = {}) {
    const r = room[role];
    let best = null;
    for (let i = -far; i <= far; i++) {
      for (let j = -far; j <= far; j++) {
        const d = Math.hypot(i, j);
        const [u, v] = [Math.round(px) + i, Math.round(pz) + j];
        if (d <= far && (!best || d < best.d) && field.has(u, v) && (soft ? yard.free(u, v) >= r && pieces.every(q => q.role !== role || Math.hypot(q.x - u, q.z - v) > 2 * r) : fits(u, v, r))) best = { d, u, v };
      }
    }
    if (!best) return null;
    const piece = { role, x: best.u, z: best.v, yaw: turn };
    pieces.push(piece);
    if (!soft) taken.push({ ...piece, r });
    return piece;
  }

  const way = {};
  const walk = (name, from, to) => {
    const line = yard.field(...from).way(...to);
    if (line.length > 1) way[name] = line;
  };
  // whoever comes out of a house or goes into one starts or ends in its wall
  const through = (line, last) => [yard.into(...line[0]), ...line, ...(last ? [yard.into(...line.at(-1))] : [])];
  const quarters = field.reach(...on(t.quarters));
  const gate = field.reach(...on(t.gate));
  walk('file', quarters, door);
  walk('gate', gate, mid);
  const steps = t.pavilion && field.reach(...on(t.pavilion));
  if (steps) walk('bell', quarters, steps);
  // the round of the dawn: out of the hall, past the quarters and the far side of the yard, back to the hall
  const corners = [door, quarters, field.reach(mid[0] + ax * 22, mid[1] + az * 22), field.reach(mid[0] - az * 22, mid[1] + ax * 22), door];
  way.round = [door];
  for (const corner of corners.slice(1)) {
    const line = yard.field(...way.round.at(-1)).way(...corner);
    if (long(line) < LEG) way.round.push(...line.slice(1)); // a corner on another terrace is left out
  }
  for (const line of Object.values(way)) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let k = 0; k <= m; k++) walked.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]);
    }
  }

  const side = (u, v) => [door[0] + az * u + ax * v, door[1] - ax * u + az * v];
  put('shoes', ...side(2.2, 0), yaw, { far: 8 });
  put('burner', ...side(0, 5), yaw, { far: 14 });
  put('spring', ...side(14, 8), yaw - Math.PI / 2, { far: 30 });
  put('board', gate[0], gate[1], Math.atan2(gate[0] - mid[0], gate[1] - mid[1]), { far: 20 });
  put('brooms', ...side(-9, 2), yaw, { far: 25 });
  put('kitchen', ...quarters, yaw, { far: 30 });
  put('jars', ...quarters, yaw, { far: 40 });
  put('bench', ...side(-12, 9), yaw + Math.PI / 2, { far: 30 });
  // the squares of lanterns hang next to each other
  const first = put('lanterns', mid[0], mid[1], yaw, { far: HUNG });
  for (let i = 1; first && i < LANTERNS; i++) if (!put('lanterns', first.x, first.z, yaw, { far: HUNG })) break;
  for (let i = 0; i < SWEPT; i++) if (!put('sweep', mid[0], mid[1], yaw + i * 2.4, { far: YARD, soft: true })) break;
  way.file = through(way.file, true);
  if (way.bell) way.bell = through(way.bell, true);
  // the walks of those who sweep, and to the kitchen: found last, they may pass between the things
  pieces.filter(p => p.role === 'sweep').slice(0, SWEEPERS).forEach((p, i) => {
    walk('sweep' + i, quarters, [p.x, p.z]);
    if (long(way['sweep' + i]) < LEG) way['sweep' + i] = through(way['sweep' + i]);
    else delete way['sweep' + i]; // a stretch on another terrace
  });
  const kitchen = pieces.find(p => p.role === 'kitchen');
  if (kitchen) {
    walk('kitchen', quarters, [kitchen.x + ax * BESIDE, kitchen.z + az * BESIDE]);
    if (way.kitchen) way.kitchen = through(way.kitchen);
  }
  return { pieces, way, door, yaw };
}
