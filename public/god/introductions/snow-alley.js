import { lob } from '../../interact/loose.js';
import { wxWalk } from '../../npc/pace.js';

export const width = 9, height = 7, pitch = 2;
export const ticks = 30, matchTicks = 180 * ticks;
export const names = [['하늘', 'Haneul'], ['봄', 'Bom'], ['누리', 'Nuri'], ['겨울', 'Gyeoul']];
export const lanes = [
  { name: ['은행나무길', 'Ginkgo lane'], cars: [11, 15, 37, 43], banks: [22, 40], road: 3 },
  { name: ['우체국 뒷길', 'Post office lane'], cars: [10, 23, 39, 42], banks: [4, 58], road: 3 },
  { name: ['세탁소 골목', 'Laundry row'], cars: [12, 20, 41, 46], banks: [16, 38], road: 3 },
];
export const validCell = i => Number.isInteger(i) && i >= 0 && i < width * height;
export const at = i => ({ x: (i % width) * pitch, z: Math.floor(i / width) * pitch });
export const cell = p => Math.round(p.z / pitch) * width + Math.round(p.x / pitch);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const speed = wxWalk(false, 'snow', false, false);

export function cover(map, i) {
  if (!validCell(i)) return Infinity;
  if (map.cars.includes(i) || map.cars.includes(i - 1) && i % width) return 1.68;
  return map.banks.includes(i) ? .87 : 0;
}

export function exits(map, i) {
  const col = i % width;
  return [i - width, i + width, col ? i - 1 : -1, col < width - 1 ? i + 1 : -1].filter(j => !cover(map, j));
}

// Orthogonal pavement paths. Mark on enqueue to keep tie breaking stable.
export function route(map, start, goal) {
  if (cover(map, start) || cover(map, goal)) return null;
  const queue = [start], via = new Map([[start, null]]);
  for (const i of queue) {
    if (i === goal) {
      const path = [];
      for (let n = i; n !== start; n = via.get(n)) path.push(n);
      return path.reverse();
    }
    for (const j of exits(map, i)) {
      if (via.has(j)) continue;
      queue.push(j);
      via.set(j, i);
    }
  }
  return null;
}

export function createAlley(level = 0, short = false) {
  if (!Number.isInteger(level) || !lanes[level]) return null;
  const kids = [45, 9, 17, 53].map((home, id) => ({
    ...at(home), id, home, side: id < 2 ? 0 : 1, route: [], pack: 0, ready: id === 2,
    shield: 0, next: [0, 62, 20, 83][id], hits: 0, thrown: 0,
  }));
  return {
    map: lanes[level], level, kids, frame: 0, limit: short ? 45 * ticks : matchTicks,
    stage: 'play', visitor: null, shots: [], sprays: [], event: null, round: 1, regroup: 0,
    apologies: 0, impacts: [], covered: 0, lead: [0, 0], logs: [],
  };
}

export function walkTo(s, id, goal) {
  const p = s.kids[id];
  if (!p || s.stage !== 'play' || s.regroup || p.pack) return false;
  const here = cell(p);
  const path = route(s.map, here, goal);
  if (!path) return false;
  // Return to the centre before turning to avoid clipping a parked car.
  if (distance(p, at(here)) > .01) path.unshift(here);
  p.route = path;
  return true;
}

export function pack(s, id) {
  const p = s.kids[id];
  if (!p || s.stage !== 'play' || s.regroup || p.pack || p.ready) return false;
  p.route = [];
  p.pack = 24;
  return true;
}

const air = .045;
export function release(p, goal, high) {
  const origin = { x: p.x, z: p.z, y: 1.08 };
  const v = lob(origin, { x: goal.x, z: goal.z, y: .89 }, high ? .55 : .09, air);
  return { ...origin, origin, v, t: 0, id: p.id, side: p.side };
}

// Exact drag solution paired with loose.lob. Subdivide for thin targets.
export function position(shot, t) {
  const w = -Math.expm1(-air * t) / air;
  return {
    x: shot.origin.x + w * shot.v.x,
    z: shot.origin.z + w * shot.v.z,
    y: shot.origin.y + w * shot.v.y - 9.81 * (t - w) / air,
  };
}

export function throwAt(s, id, goal, high = false) {
  const p = s.kids[id];
  if (s.stage !== 'play' || s.regroup || !p?.ready || !Number.isFinite(goal?.x) || !Number.isFinite(goal?.z) ||
      goal.x < 0 || goal.x > 16 || goal.z < 0 || goal.z > 12 || distance(p, goal) < .6) return false;
  s.shots.push(release(p, goal, high));
  p.ready = false;
  p.thrown++;
  return true;
}

export function passer(map, frame) {
  const t = (frame / ticks) % 40;
  if (t < 12 || t > 28) return null;
  const east = Math.floor(frame / (40 * ticks)) % 2 === 0;
  return { x: east ? t - 12 : 28 - t, z: map.road * pitch };
}

function strike(s, b) {
  if (b.x < -1 || b.z < -1 || b.x >= 17 || b.z >= 13) return 'edge';
  if (b.y <= .08) return 'ground';
  if (b.y <= cover(s.map, cell(b)) + .08) return 'cover';
  if (s.visitor && distance(s.visitor, b) < .54 && b.y < 1.82) return 'visitor';
  for (const p of s.kids) {
    if (p.id === b.id || distance(p, b) > .48 || b.y > 1.56) continue;
    if (p.side === b.side || p.shield) return 'soft';
    return p.id;
  }
  return null;
}

function fly(s, b) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.v.x, b.v.z) / (ticks * .1)));
  for (let n = 0; n < steps; n++) {
    b.t += 1 / ticks / steps;
    Object.assign(b, position(b, b.t));
    const hit = strike(s, b);
    if (hit != null) return hit;
  }
  return null;
}

function land(s, b, hit) {
  if (hit === 'edge') return;
  s.sprays.push({ x: b.x, z: b.z, y: b.y, born: s.frame });
  if (hit !== 'cover') s.impacts.push(cell(b));
  if (hit === 'visitor') {
    s.event = { kind: hit, actor: b.id };
    s.stage = 'sorry';
  } else if (hit === 'cover') {
    if (b.id === 0) s.covered++;
    s.event = { kind: 'cover', actor: b.id };
  } else if (typeof hit === 'number') {
    const kid = s.kids[hit];
    kid.side = b.side;
    kid.shield = 2 * ticks;
    s.kids[b.id].hits++;
    s.event = { kind: 'switch', actor: b.id, target: hit };
    s.logs.push({ ...s.event, at: s.frame });
  }
}

export function apologise(s) {
  if (s.stage !== 'sorry') return false;
  s.apologies++;
  s.event = { kind: 'thanks' };
  s.stage = 'play';
  if (s.frame >= s.limit) finish(s);
  return true;
}

function move(p) {
  if (!p.route.length) return;
  const target = at(p.route[0]), d = distance(target, p);
  const step = speed * (p.id ? 2.65 : 3.2) / ticks;
  if (d <= step) {
    Object.assign(p, target);
    p.route.shift();
  } else {
    p.x += step * (target.x - p.x) / d;
    p.z += step * (target.z - p.z) / d;
  }
}

function decide(s, p) {
  if (s.frame < p.next || p.pack || p.route.length) return;
  const peers = s.kids.filter(k => k.side !== p.side);
  const goal = peers.sort((a, b) => distance(a, p) - distance(b, p))[0];
  if (!goal) return;
  const cycle = p.thrown + p.id + s.round;
  p.next = s.frame + 24 + (cycle % 5) * 6;
  if (p.ready) {
    const high = cycle % 3 !== 0;
    // Wait while a neighbour is crossing the line of play.
    const shot = release(p, goal, high);
    for (let t = 0; t <= shot.v.T + .2; t += .05) {
      const v = passer(s.map, s.frame + Math.round(t * ticks));
      const pos = position(shot, t);
      if (v && distance(pos, v) < .9 && pos.y < 2.1) return;
    }
    throwAt(s, p.id, goal, high);
  } else if (p.thrown && p.moved !== p.thrown) {
    p.moved = p.thrown;
    const options = exits(s.map, cell(p)).filter(i => i !== cell(goal) && !s.kids.some(k => cell(k) === i));
    if (options.length) walkTo(s, p.id, options[cycle % options.length]);
  } else pack(s, p.id);
}

function resetSides(s) {
  s.round++;
  s.kids.forEach((p, i) => {
    p.side = i === 0 || i === 1 + (s.round - 1) % 3 ? 0 : 1;
    Object.assign(p, at(p.home), { pack: 0, ready: i === 2, route: [], shield: 0, next: s.frame + 30 + i * 7 });
  });
  s.event = { kind: 'again' };
}

export function tick(s) {
  if (s.stage !== 'play') return;
  s.frame++;
  s.visitor = passer(s.map, s.frame);
  s.sprays = s.sprays.filter(p => s.frame - p.born < 14);
  if (s.regroup) {
    if (!--s.regroup) resetSides(s);
  } else {
    for (const p of s.kids) {
      if (p.shield) p.shield--;
      if (p.pack && !--p.pack) p.ready = true;
      if (p.id) decide(s, p);
      move(p);
    }
    const flying = [];
    for (const b of s.shots) {
      const hit = fly(s, b);
      if (hit == null) flying.push(b);
      else land(s, b, hit);
      if (s.stage === 'sorry') break;
    }
    s.shots = s.stage === 'sorry' ? [] : flying;
    if (s.kids.every(k => k.side === s.kids[0].side)) {
      s.regroup = 60;
      s.shots = [];
      if (s.stage !== 'sorry') s.event = { kind: 'together' };
    }
    const n = s.kids.filter(k => k.side === 0).length;
    if (n !== 2) s.lead[n > 2 ? 0 : 1]++;
  }
  if (s.frame >= s.limit && s.stage === 'play') finish(s);
}

export function finish(s) {
  if (s.stage !== 'play') return false;
  s.stage = 'clear';
  s.shots = [];
  s.sprays = [];
  s.visitor = null;
  return true;
}
