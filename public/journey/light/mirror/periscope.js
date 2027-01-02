// Cross section in drawing units, with y increasing down the page.
// The bundle samples three parallel rays. Mechanical settings are
// discrete, but intersections and reflection directions are continuous.
export const upper = { x: 236, y: 72 };
export const sourceX = 36;
export const eyeX = 576;
export const baseY = 334;
export const pitch = 8;
export const mirrorHalf = 26;
export const aperture = 9;
export const angleTolerance = 0.5;
export const offsets = [-5, 0, 5];
const rad = Math.PI / 180;
const epsilon = 1e-8;

const stages = [
  {
    name: ['수평선', 'Horizon'],
    clue: ['두 거울을 45도로 맞춰 보세요. 빛이 두 번 꺾이면 수평으로 나와요.',
      'Set both mirrors to 45°. Two turns send the beam out horizontally.'],
    incidence: 0, eyeY: 334, gaps: [[195, 236, 28]], start: [41, 47, 0, 0]
  },
  {
    name: ['비켜 선 창', 'Off-centre window'],
    clue: ['오른쪽 틈으로 빛을 보내려면 윗거울 각도를 45도보다 작게 잡으세요.',
      'Choose an upper angle below 45° to bend the beam toward the right.'],
    incidence: 0, eyeY: 334, gaps: [[183, 248, 11]], start: [47, 44, 3, 0]
  },
  {
    name: ['움직이는 받침', 'Sliding mount'],
    clue: ['빛줄기가 아래 거울을 벗어나면 받침을 좌우로 움직여 받아내세요.',
      'If light misses the lower mirror, slide its mount under the beam.'],
    incidence: 0, eyeY: 334, gaps: [[191, 219, 9]], start: [46, 45, 1, 0]
  },
  {
    name: ['두 개의 격벽', 'Two baffles'],
    clue: ['두 틈을 먼저 통과시키세요. 받침을 올리면 출구의 높이도 바뀌어요.',
      'Clear both gaps first. Raising the mount changes the exit height.'],
    incidence: 0, eyeY: 310, gaps: [[147,249,10], [239,265,9]], start: [42, 48, 0, 1]
  },
  {
    name: ['비스듬한 햇살', 'Sloping sunlight'],
    clue: ['빛이 아래로 4도 기울어 들어와요. 아래 거울을 윗거울보다 2도 작게 맞추세요.',
      'The beam slopes down 4°. Set the lower mirror 2° below the upper angle.'],
    incidence: 4, eyeY: 358, gaps: [[161,233,9], [252,230,8]], start: [43, 44, 4, -1]
  },
  {
    name: ['수면 아래의 창', 'Lower porthole'],
    clue: ['들어오는 빛이 위를 향해요. 수평으로 내보내려면 아래 거울 각도가 더 커야 해요.',
      'Incoming light points upward. Use a steeper lower mirror to restore a level beam.'],
    incidence: -4, eyeY: 350, gaps: [[132,223,9], [188,211,9], [238,201,8]], start: [45, 42, 0, -2]
  },
  {
    name: ['엇갈린 창틀', 'Staggered windows'],
    clue: ['가운데 선만 통과해서는 안 돼요. 양쪽 가장자리 빛까지 창 안에 들여보내세요.',
      'The centre ray alone is not enough. Keep both edges of the beam inside every gap.'],
    incidence: 6, eyeY: 326, gaps: [[141,251,8], [185,260,8], [247,273,7]], start: [48, 46, -2, 3]
  },
  {
    name: ['달의 눈', 'Eye of the moon'],
    clue: ['거울이 1도 돌면 반사광은 2도 돌아요. 기울기와 높이를 차례로 조정하세요.',
      'Turn a mirror 1° and its reflection moves by 2°. Adjust slope and height in turn.'],
    incidence: -6, eyeY: 318, gaps: [[128,228,7], [169,222,7], [209,217,7], [252,211,7]], start: [39, 43, 5, 3]
  }
];

export function periscope(level) {
  if (!Number.isInteger(level) || !stages[level]) throw new RangeError('Invalid periscope stage');
  const stage = stages[level];
  const fixed = i => [stage.start[i], stage.start[i]];
  return {
    ...stage, mode: 2, level,
    ranges: [[37,53], [37,53], level < 2 ? fixed(2) : [-9,9], level < 3 ? fixed(3) : [-4,4]]
  };
}

export function lowerCenter(values) {
  return { x: upper.x + pitch * values[2], y: baseY + pitch * values[3] };
}

export function validScope(board, values) {
  return Array.isArray(values) && values.length === board.ranges.length &&
    board.ranges.every(([min,max], i) => Number.isInteger(values[i]) && values[i] >= min && values[i] <= max);
}

export function adjustScope(board, values, action) {
  if (!Number.isInteger(action) || action < 0 || action >= values.length * 2) return { error: 'invalid' };
  const result = [...values];
  result[Math.floor(action / 2)] += action % 2 ? 1 : -1;
  return validScope(board, result) ? { next: result } : { error: 'end' };
}

export function direction(degrees) {
  return { x: Math.cos(degrees * rad), y: Math.sin(degrees * rad) };
}

export function advance(start, ray, length) {
  return { x: start.x + length * ray.x, y: start.y + length * ray.y };
}

function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

// Intersect a forward ray with a finite mirror segment. The reflected
// vector retains the tangential component and negates the normal one.
export function bounce(start, ray, center, degrees) {
  const tangent = direction(degrees);
  const det = cross(ray, tangent);
  if (Math.abs(det) < epsilon) return null;
  const offset = { x: center.x - start.x, y: center.y - start.y };
  const along = cross(offset, tangent) / det;
  const hit = cross(offset, ray) / det;
  if (along < epsilon || Math.abs(hit) > mirrorHalf + epsilon) return null;
  const dot = tangent.x * ray.x + tangent.y * ray.y;
  return {
    point: advance(start, ray, along), hit,
    ray: { x: 2 * dot * tangent.x - ray.x, y: 2 * dot * tangent.y - ray.y }
  };
}

function rayPath(board, values, offset) {
  const incoming = direction(board.incidence);
  const start = {
    x: sourceX,
    y: upper.y + offset + (sourceX - upper.x) * incoming.y / incoming.x
  };
  const points = [start];
  const first = bounce(start, incoming, upper, values[0]);
  if (!first) return { points, reason: 'upper' };
  points.push(first.point);
  const down = y => advance(first.point, first.ray, (y - first.point.y) / first.ray.y);
  for (const [index, [y, x, half]] of board.gaps.entries()) {
    const crossing = down(y);
    if (Math.abs(crossing.x - x) > half + epsilon) {
      points.push(crossing);
      return { points, reason: 'gap', index };
    }
  }
  const second = bounce(first.point, first.ray, lowerCenter(values), values[1]);
  if (!second) {
    points.push(down(390));
    return { points, reason: 'miss' };
  }
  points.push(second.point);
  const angle = Math.atan2(second.ray.y, second.ray.x) / rad;
  const end = advance(second.point, second.ray, (eyeX - second.point.x) / second.ray.x);
  const error = end.y - board.eyeY;
  points.push(end);
  if (Math.abs(angle) > angleTolerance + epsilon) return { points, reason: 'angle', angle, error };
  if (Math.abs(error) > aperture + epsilon) return { points, reason: 'height', angle, error };
  return { points, reason: 'aligned', angle, error };
}

export function focus(board, values) {
  const rays = offsets.map(offset => rayPath(board, values, offset));
  const bad = rays.find(ray => ray.reason !== 'aligned');
  const passed = rays.filter(ray => ray.reason === 'aligned').length;
  return { rays, bad, passed, complete: passed === rays.length };
}

// For level output, beta = incidence + 2(lower - upper) must be zero.
// The controls use whole degrees and the eyepiece tolerance is smaller
// than one degree. This leaves at most one candidate lower angle.
export function alignments(board) {
  const targets = [];
  const [[low, high], lower, slide, lift] = board.ranges;
  for (let top = low; top <= high; top++) {
    const bottom = top - board.incidence / 2;
    if (bottom < lower[0] || bottom > lower[1]) continue;
    for (let x = slide[0]; x <= slide[1]; x++) {
      for (let y = lift[0]; y <= lift[1]; y++) {
        const proposal = [top, bottom, x, y];
        if (focus(board, proposal).complete) targets.push(proposal);
      }
    }
  }
  return targets;
}

export function scopePlan(values, solutions) {
  let best;
  for (const solution of solutions) {
    const actions = [];
    solution.forEach((v, i) => {
      const steps = v - values[i];
      for (let j = 0; j < Math.abs(steps); j++) actions.push(i * 2 + Number(steps > 0));
    });
    if (!best || actions.length < best.length) best = actions;
  }
  return best;
}
