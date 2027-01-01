import { orderOf } from './company.js';

// Direction codes run clockwise from east. Pointing the light downward
// on a backslash mirror and upward on a slash is also used by the preview.
const vectors = [[1,0],[0,1],[-1,0],[0,-1]];
const slash = [3,2,1,0];
const backslash = [1,0,3,2];

export function trace(plan, tilts) {
  const {size, start, mirrors, flags, goal} = plan;
  if (!Array.isArray(tilts) || tilts.length !== mirrors.length ||
      mirrors.some((_,i) => typeof tilts[i] !== 'boolean')) return null;
  const route = [], seen = new Set(), lit = [];
  let x = 0, y = start, direction = 0, loop = false;
  while (x >= 0 && y >= 0 && x < size && y < size) {
    const at = y*size + x;
    const mark = 4*at + direction;
    if (seen.has(mark)) {
      loop = true;
      break;
    }
    seen.add(mark);
    const index = mirrors.indexOf(at);
    const incoming = direction;
    if (index >= 0) direction = (tilts[index] ? backslash : slash)[direction];
    route.push({at, incoming, direction, index});
    const flag = flags.findIndex(f => f.cell === at);
    if (flag >= 0) lit.push(flag);
    const [dx, dy] = vectors[direction];
    x += dx;
    y += dy;
  }
  const hit = !loop && x === goal && y === size;
  let right = 0;
  while (right < lit.length && lit[right] === right) right++;
  return {hit, route, lit, loop, right, clear:hit && right === flags.length && lit.length === right};
}

// A continuous ribbon of light should visit each troupe's lantern once,
// then leave through the designated footlight. Build a folded, self-avoiding
// path. Every row turn has its own column and at least one straight cell.
export function lightPlan(order, seed, level) {
  const size = 4 + level;
  const start = seed & 1;
  const rows = level + 1;
  const bends = [], mirrors = [];
  const pool = Array.from({length:size - start - 2}, (_,i) => start+1+i);
  const lower = orderOf(pool, seed ^ 0x71d8).slice(0, rows-1).sort((a,b) => a-b);
  const rowNumbers = [start, ...lower];
  let column = 0;
  for (let i = 0; i < rows; i++) {
    const y = rowNumbers[i];
    const east = i%2 === 0;
    if (i) {
      mirrors.push(y*size+column);
      bends.push(east);
    }
    const narrow = (seed >>> (i+6)) & 1;
    column = east ? size-1-narrow : narrow;
    mirrors.push(y*size+column);
    bends.push(east);
  }
  const path = trace({size,start,mirrors,flags:[],goal:column}, bends);
  const straight = path.route.filter(p => p.index < 0);
  const flags = order.map((id,i) => {
    const pick = Math.floor((i+.5)*straight.length/order.length);
    return {id, cell:straight[pick].at};
  });
  const changes = orderOf(mirrors, seed ^ 0x9f272).slice(0,level+1);
  const initial = bends.map((v,i) => changes.includes(mirrors[i]) ? !v : v);
  return {size,start,mirrors,flags,goal:column,initial};
}

// Enumerate all orientations, including unintended shortcuts. A useful
// hint should change a mirror the player can see on the current beam.
export function lightHint(plan, tilts) {
  const now = trace(plan,tilts);
  if (!now || now.clear) return null;
  let best = null, distance = Infinity;
  for (let bitset = 0; bitset < 2**tilts.length; bitset++) {
    const candidate = tilts.map((_,i) => !!(bitset & (1 << i)));
    const diff = candidate.reduce((n,v,i) => n+Number(v !== tilts[i]),0);
    if (diff < distance && trace(plan,candidate).clear) {
      best = candidate;
      distance = diff;
    }
  }
  if (!best) return null;
  const step = now.route.find(p => p.index >= 0 && best[p.index] !== tilts[p.index]);
  return step && {index:step.index, cell:step.at, direction:best[step.index]};
}
