import { companySeed, orderOf, company } from './company.js';

export function canopy(lane, offset, size) {
  return Array.from({length:lane.span}, (_,i) => lane.vertical
    ? (offset+i)*size + lane.line
    : lane.line*size + offset+i);
}

function choices(lanes, size) {
  const layouts = [];
  function place(indices, used) {
    if (indices.length === lanes.length) {
      layouts.push(indices);
      return;
    }
    const lane = lanes[indices.length];
    for (let offset = 0; offset <= size - lane.span; offset++) {
      const cells = canopy(lane, offset, size);
      if (cells.some(cell => used.includes(cell))) continue;
      place([...indices, offset], [...used, ...cells]);
    }
  }
  place([], []);
  return layouts;
}

function coverage(lanes, size, layout) {
  return lanes.flatMap((lane,i) => canopy(lane, layout[i], size));
}

function distance(a,b) {
  return a.reduce((sum,v,i) => sum+Number(v !== b[i]), 0);
}

// A rain squall arrives before the first act. Horizontal and vertical
// retractable awnings meet at crossings. The crew can also park a canopy
// provisionally across another one, but must clear every crossing to open.
export function rainPlan(ids, seed, level) {
  const size = level + 3;
  const all = Array.from({length:size}, (_,i) => i);
  const base = companySeed(seed, ids);
  const rows = orderOf(all, base ^ 0x752);
  const columns = orderOf(all, base ^ 0xd14);
  const lanes = ids.slice(0,-1).map((id,i) => {
    const vertical = !!(i%2);
    const line = (vertical ? columns : rows)[i >> 1];
    return {vertical, line, span:2 + Number(company[id].prop === 2 && level > 1)};
  });
  // When several long roofs meet in the middle, use a compact awning set.
  if (choices(lanes, size).length < 2) for (const lane of lanes) lane.span = 2;
  const layouts = orderOf(choices(lanes, size), base ^ 0xe291);
  const reserved = layouts[0];
  const lots = coverage(lanes, size, reserved);
  // One cart per track and one more at any remaining covered position.
  const targets = lanes.map((lane,i) =>
    orderOf(canopy(lane, reserved[i], size), base ^ (i << 8))[0]);
  targets.push(lots.find(cell => !targets.includes(cell)));
  const bays = orderOf(targets, base ^ 0xab19).map((cell,i) => ({cell, id:ids[i]}));
  const vents = orderOf(Array.from({length:size*size}, (_,i) => i)
    .filter(i => !lots.includes(i)), base ^ 0x3100).slice(0, level);
  const solutions = layouts.filter(layout => {
    const covered = coverage(lanes,size,layout);
    return targets.every(cell => covered.includes(cell)) && !vents.some(cell => covered.includes(cell));
  });
  const farthest = layouts.find(layout =>
    solutions.every(solution => distance(solution,layout) >= level + 1));
  const initial = farthest || layouts.find(layout =>
    solutions.every(solution => distance(solution,layout) > 0));
  return {size, bays, vents, lanes, initial, solutions};
}

export function inspectRain(plan, layout) {
  const {lanes, size, bays, vents} = plan;
  if (!Array.isArray(layout) || layout.length !== lanes.length ||
      lanes.some((lane,i) => !Number.isInteger(layout[i]) ||
        layout[i] < 0 || layout[i]+lane.span > size)) return null;
  const cells = Array.from({length:size*size}, () => []);
  lanes.forEach((lane,i) => {
    for (const cell of canopy(lane, layout[i], size)) cells[cell].push(i);
  });
  const wet = bays.filter(({cell}) => cells[cell].length === 0);
  const blocked = vents.filter(cell => cells[cell].length > 0);
  const collisions = cells.filter(list => list.length > 1).length;
  return {cells, wet, blocked, collisions, clear: !wet.length && !blocked.length && !collisions};
}

export function shelterHint(plan, layout) {
  const best = plan.solutions.reduce((a,b) =>
    distance(a,layout) > distance(b,layout) ? b : a);
  const lane = layout.findIndex((offset,i) => best[i] !== offset);
  return lane >= 0 ? {lane, offset:best[lane]} : null;
}
