// Tracks as the game draws them: a ride of coasters.mjs, or the simple ones on the ground, as points in space with their supports, cut into pieces.
import { bends, far, smooth, wayOf } from './way.mjs';
import { coasters } from './coasters.mjs';
import { pieces, piece, thin } from './lines.mjs';
import { heightsOf, passes, roofAt } from './site.mjs';
import { readTracks } from './tracks.mjs';
import { TYPES } from '../../../../public/grounds/rides/format.js';
import { spread } from '../../../../public/grounds/rides/coaster/supports.js';
import { onRoad } from '../clear.mjs';
import { fromSegment } from '../shapes.mjs';

const [CHAIN, BRAKE] = [1, 2];
const LIFT_LEGS = 8;  // metres from which a support has two legs
const PLATFORM = 6.6; // metres round the track in its station that the platform and its stair take
const HOLD = 1.3;     // metres that a support needs to another part of the track
const SPAN = { coaster: 11, small: 5, alpine: 5, tube: 8, pedal: 8 }; // metres from one support to the next

const faceOf = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[1])); // which way is right of the way from a to b

/** Points { x, z, y, face, bank, s (metre of the way) } of a coaster, its loops in place of the metres they stand on */
function spaced(c) {
  const { way, h, ride, loops, n } = c;
  const W = i => way[(i + n) % n];
  const out = [];
  let i = 0;
  while (i < n) {
    const loop = loops.find(l => i === Math.ceil(l.at - l.shape.on / 2));
    if (loop) {
      const { on, points } = loop.shape;
      const from = loop.at - on / 2;
      const [a, b] = [W(loop.at - 4), W(loop.at + 4)];
      const long = far(a, b);
      const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const [mx, mz] = W(loop.at);
      const face = faceOf(a, b);
      points.forEach(([u, v], k) => {
        if (k % 3) return;
        const along = u - on / 2;
        const aside = 2.4 * (k / (points.length - 1) - .5); // the way out runs beside the way in
        out.push({ x: mx + dx * along - dz * aside, z: mz + dz * along + dx * aside, y: h[loop.at] + v, face, bank: 0, s: from + on * k / (points.length - 1), loop: true, high: v });
      });
      i = Math.floor(from + on) + 1;
      continue;
    }
    out.push({ x: W(i)[0], z: W(i)[1], y: h[i], face: faceOf(W(i - 1), W(i + 1)), bank: ride.bank[i], s: i });
    i++;
  }
  // the way moves aside before and after a loop so that both meet
  for (const l of loops) {
    const [a, b] = [W(l.at - 4), W(l.at + 4)];
    const long = far(a, b);
    for (const p of out) {
      if (p.loop) continue;
      const d = p.s - l.at;
      const end = l.shape.on / 2;
      const t = Math.max(0, 1 - (Math.abs(d) - end) / 9);
      if (Math.abs(d) < end || t <= 0) continue;
      const aside = Math.sign(d) * 1.2 * t * t * (3 - 2 * t);
      p.x -= (b[1] - a[1]) / long * aside;
      p.z += (b[0] - a[0]) / long * aside;
    }
  }
  return out;
}

/** face without jumps by a whole turn, so that differences stay small */
function unwound(P) {
  let last = P[0].face;
  return P.map(p => {
    const face = p.face + 2 * Math.PI * Math.round((last - p.face) / (2 * Math.PI));
    last = face;
    return { ...p, face };
  });
}

/** What is built of a track: cut where a building of the game stands round it. drive(point): chain, brakes or nothing */
function cutUp({ id, type, look, points, closed, relief, station = null, drive = () => 0, hidden = () => false }) {
  const P = unwound(points);
  const n = P.length;
  const changes = new Set(P.map((_, i) => i).filter(i => i && (drive(P[i]) !== drive(P[i - 1]) || hidden(P[i]) !== hidden(P[i - 1]))));
  const kept = thin(n, i => [P[i].x, P[i].y, P[i].z, P[i].bank * 1.2, P[i].face * .3], { off: type === 'coaster' ? .13 : .12, most: 8, cuts: changes });
  if (closed && n - 1 - kept.at(-2) < 2) kept.splice(-2, 1);
  const line = kept.map(i => P[i]);
  if (closed) line.push({ ...line[0], face: line.at(-1).face + ((line[0].face - line.at(-1).face + 3 * Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, last: true });
  // supports: every some metres, where each foot has room and no leg goes through another part of the track or the station
  const inStation = (x, z) => station && !!station.find(q => Math.hypot(q.x - x, q.z - z) < PLATFORM);
  const legsOf = (p, high) => (type === 'alpine' || type === 'tube' || (type === 'coaster' && high > LIFT_LEGS) ? 2 : 1);
  const stands = p => {
    if (hidden(p) || p.high !== undefined || Math.abs(p.bank) > 1.2) return false;
    const high = p.y - relief.at(p.x, p.z);
    return (legsOf(p, high) > 1 ? [-1, 1] : [0]).every(e => {
      const out = e * spread(high);
      const [x, z] = [p.x + Math.cos(p.face) * out, p.z + Math.sin(p.face) * out];
      const passes = P.some(q => Math.abs(q.s - p.s) > 5 && q.y < p.y - 1.5 && fromSegment(q.x, q.z, [p.x, p.z], [x, z]) < HOLD);
      return !passes && !inStation(x, z) && roofAt(x, z, relief, .8) === null && !onRoad(x, z, 1);
    });
  };
  const posts = new Map();
  let last = -Infinity;
  line.slice(0, closed ? -1 : undefined).forEach((p, i) => {
    if (p.s - last < SPAN[type] - 1.2 || !stands(p)) return;
    const high = p.y - relief.at(p.x, p.z);
    if (high < .3) return;
    posts.set(i, legsOf(p, high));
    last = p.s;
  });
  const sites = [];
  const runs = [];
  const m = line.length;
  for (let i = 1, from = 0; i <= m - 1; i++) {
    const stop = i === m - 1 || drive(line[i]) !== drive(line[i - 1]) || hidden(line[i]) !== hidden(line[i - 1]);
    if (!stop) continue;
    runs.push([from, i]);
    from = i;
  }
  const ring = closed ? line.slice(0, -1) : line;
  for (const [a, b] of runs) {
    if (hidden(line[a]) && hidden(line[Math.min(b, m - 1)])) continue;
    const index = Array.from({ length: b - a + 1 }, (_, k) => line[a + k].s + (line[a + k].last ? 1 : 0));
    for (const [u, v] of pieces(index, 12, type === 'coaster' ? 24 : 30)) {
      const site = piece('track', line, a + u, a + v, false, { type: TYPES.indexOf(type), look, drive: drive(line[a + u]), id });
      if (closed && a + u === 0) site.points[0] = { ...ring.at(-1), face: ring.at(-1).face - 2 * Math.PI * Math.round((ring.at(-1).face - line[0].face) / (2 * Math.PI)) };
      if (closed && a + v === m - 1) site.points[site.points.length - 1] = { ...line[1], face: line[1].face + 2 * Math.PI * Math.round((line.at(-1).face - line[1].face) / (2 * Math.PI)) };
      site.posts = Array.from({ length: v - u }, (_, k) => a + u + k).filter(i => posts.has(i)).map(i => ({ at: i - a - u + 1, legs: posts.get(i) }));
      sites.push(site);
    }
  }
  return sites;
}

/** A track that follows the ground at some height, not steeper than the ground is on the whole: [y of each point] */
function over(way, closed, relief, clear, wide) {
  const ground = way.map(([x, z]) => Math.max(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => relief.at(x + a, z + b))));
  const soft = smooth(ground, wide, closed);
  const lack = Math.max(0, ...ground.map((g, i) => g - soft[i]));
  // raised where the smooth line would cut into the ground
  const more = smooth(ground.map((g, i) => Math.max(0, g - soft[i])), wide / 2, closed);
  return soft.map((v, i) => Math.max(ground[i] + clear * .75, v + clear + Math.min(lack, 1.6 * more[i])));
}

const CLEAR = { small: 1.7, alpine: 1, tube: 1.3, pedal: 3.2 };
const WIDE = { small: 14, alpine: 9, tube: 10, pedal: 30 };

function simple({ id, type, points, closed }, look) {
  const relief = heightsOf(id);
  const way = wayOf(points, { closed, wide: type === 'small' ? 4 : 2.5 });
  const y = smooth(over(way, closed, relief, CLEAR[type], WIDE[type]), 3, closed);
  const n = way.length;
  if (type === 'small') y.forEach((v, i) => { y[i] = v + 1.3 * Math.sin(i / n * 6 * Math.PI) ** 2 * Math.min(1, i / 20, (n - i) / 20); }); // some gentle hills
  // it goes over itself where the map lets it cross
  for (const [i, j] of passes(way, closed, 2)) {
    const d = 3 - Math.abs(y[i] - y[j]);
    if (d > 0) for (let k = -18; k <= 18; k++) y[(j + k + n) % n] += d * Math.cos(k / 18 * Math.PI / 2) ** 2;
  }
  const turn = bends(way, closed, 3);
  const speed = { small: 6.5, alpine: 8, tube: 0, pedal: 0 }[type];
  const bank = smooth(turn.map(t => Math.atan(speed ** 2 * t / 9.81)), 3, closed);
  const at = i => (closed ? way[(i + n) % n] : way[Math.max(0, Math.min(n - 1, i))]);
  const P = way.map(([x, z], i) => ({ x, z, y: y[i], s: i, bank: bank[i], face: faceOf(at(i - 1), at(i + 1)) }));
  const hidden = p => (roofAt(p.x, p.z, relief, .6) ?? -Infinity) > p.y - 1;
  return { id, type, way, points: P, relief, sites: cutUp({ id, type, look, points: P, closed, relief, hidden }) };
}

/** Every mapped track that is built: { id, type, points, sites, ride (of a coaster with a lift) } */
export function builtTracks() {
  const out = coasters().map((c, k) => {
    const points = spaced(c);
    const lifted = p => p.s >= c.liftFrom - 6 && p.s < c.liftTo;
    const braked = p => p.s >= c.brakes + 2;
    const hidden = p => (p.s < c.station + 6 || p.s > c.brakes - 6) && (roofAt(p.x, p.z, c.relief, .5) ?? -Infinity) > p.y - 1;
    return {
      id: c.id, type: 'coaster', points, relief: c.relief, ride: c, way: c.way,
      sites: cutUp({ id: c.id, type: 'coaster', look: k * 2 + 1, points, closed: true, relief: c.relief, hidden, station: points.filter(p => p.s < c.station), drive: p => (lifted(p) ? CHAIN : braked(p) ? BRAKE : 0) }),
    };
  });
  readTracks().filter(t => t.type !== 'coaster').forEach((t, k) => out.push(simple(t, k + 3)));
  return out;
}
