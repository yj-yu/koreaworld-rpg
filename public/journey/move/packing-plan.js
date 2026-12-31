import { WIDTH, HEIGHT, LETTERS, replayTruck, ready, cells } from './truck.js';

// Each diagram is both a solvability witness and a compact description of
// the parcel cuts. The player may use any packing that passes the checks.
export const cuts = [
  ['HIIJJJ', 'HFFGGG', 'DDDEEE', 'AABBCC'],
  ['HHIIJJ', 'DFFGGG', 'DEECCC', 'AAABBB'],
  ['GHHIJJ', 'GFFIEE', 'DDDBEE', 'AAABCC'],
  ['HHHIJJ', 'FFGIEE', 'DDGCCC', 'AAABBB'],
  ['HIIJJJ', 'HFFGGG', 'DDEECC', 'AABBCC'],
  ['GHHIIJ', 'GFFEEJ', 'DDDEEB', 'AACCCB'],
  ['GHHIJJ', 'GFFIEE', 'DAABBC', 'DAABBC'],
  ['HHIIJJ', 'GFFEEE', 'GDDCCC', 'AAABBB'],
];

function rectangle(rows, letter) {
  const points = [];
  for (let row = 0; row < HEIGHT; row++) {
    for (let x = 0; x < WIDTH; x++) {
      if (rows[row][x] === letter) points.push([x, HEIGHT - 1 - row]);
    }
  }
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1;
  if (!points.length || w * h !== points.length) throw Error('Bad parcel ' + letter);
  return { x, y, w, h };
}

export function packingPlan(level) {
  const rows = cuts[level];
  if (!rows || rows.length !== HEIGHT || rows.some(line => line.length !== WIDTH)) {
    throw RangeError('Missing truck plan');
  }
  const rects = [...LETTERS].map(letter => rectangle(rows, letter));
  if (new Set(rects.flatMap(cells)).size !== WIDTH * HEIGHT) throw Error('Truck has holes');
  const boxes = rects.map(({ w, h, y }, id) => {
    const rotate = w !== h && id !== 0 && id !== 7;
    const flipped = rotate && (id + level) % 3 === 0;
    return {
      w: flipped ? h : w, h: flipped ? w : h,
      mass: (HEIGHT - y) * w * h + (level + id) % 3,
      limit: Infinity, rotate, flipped,
    };
  });
  const order = rects.map((p, id) => id).sort((a, b) => rects[a].y - rects[b].y);
  const solution = order.map(id => [id, rects[id].x, boxes[id].flipped]);
  const plan = { boxes, solution };
  const truck = replayTruck(plan, solution);
  if (!truck) throw Error('Invalid reference stack');
  // Allow a little variation in load distribution. Keep at least one
  // fragile piece on the upper surface and a real balance requirement.
  truck.stack.forEach(({ id }, i) => {
    boxes[id].limit = truck.loads[i] === 0 ? 0 : Math.ceil(truck.loads[i]) + (level < 2 ? 5 : 1);
    delete boxes[id].flipped;
  });
  plan.maxMoment = Math.abs(truck.moment) + (level < 2 ? 24 : 8);
  if (ready(plan, replayTruck(plan, solution))) throw Error('Unbalanced reference stack');
  return plan;
}
