// One in-game trail section, in local metres. Positive z points south.
// The guide follows the displayed geometry. It does not infer junctions,
// one-way permissions, or the existence of a path between separate sections.
function makeLine(points, reverse) {
  if (!Array.isArray(points) || !points.length || points.some(p =>
    !Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) {
    throw new TypeError('Expected finite trail coordinates');
  }
  const segments = [];
  let lengthM = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const index = reverse ? points.length - 2 - i : i;
    const [x, z] = points[index + (reverse ? 1 : 0)];
    const [endX, endZ] = points[index + (reverse ? 0 : 1)];
    const dx = endX - x, dz = endZ - z;
    const size = Math.hypot(dx, dz);
    if (!size) continue;
    segments.push({ index, x, z, dx: dx / size, dz: dz / size, size, start: lengthM });
    lengthM += size;
  }
  if (!lengthM || !Number.isFinite(lengthM)) throw new RangeError('Invalid trail length');

  function at(distance) {
    let low = 0, high = segments.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (segments[mid].start <= distance) low = mid;
      else high = mid - 1;
    }
    const s = segments[low];
    const d = Math.min(s.size, Math.max(0, distance - s.start));
    return [s.x + s.dx * d, s.z + s.dz * d];
  }

  function project(x, z, previous, allowance) {
    // Keep an unambiguous global match for rejoining. Where the trace
    // crosses itself, favor the leg reachable from the previous sample.
    let best = Infinity, reachable = Infinity, bestAlong, localAlong, bestIndex, localIndex;
    for (const s of segments) {
      const dx = x - s.x, dz = z - s.z;
      const t = Math.min(s.size, Math.max(0, dx * s.dx + dz * s.dz));
      const distance2 = (dx - t * s.dx) ** 2 + (dz - t * s.dz) ** 2;
      const along = s.start + t;
      if (distance2 < best) {
        best = distance2;
        bestAlong = along;
        bestIndex = s.index;
      }
      if (previous && distance2 < reachable && Math.abs(along - previous.alongM) <= allowance) {
        reachable = distance2;
        localAlong = along;
        localIndex = s.index;
      }
    }
    // At most four metres of bias. A jump to another arm cannot generate
    // travel credit, even when that arm lies closer than the original one.
    if (Math.sqrt(reachable) <= Math.sqrt(best) + 4) {
      return { alongM: localAlong, index: localIndex, offsetM: Math.sqrt(reachable) };
    }
    return { alongM: bestAlong, index: bestIndex, offsetM: Math.sqrt(best) };
  }

  return { at, project, segments, lengthM };
}

function instructions(line, cycling) {
  const turns = [];
  // Tangents over a short baseline reduce flickering on dense GPS traces.
  const span = cycling ? 15 : 8;
  for (const s of line.segments) {
    if (s.start < 2 || line.lengthM - s.start < 2) continue;
    const [ax, az] = line.at(s.start - span);
    const [bx, bz] = line.at(s.start + span);
    const ux = s.x - ax, uz = s.z - az, vx = bx - s.x, vz = bz - s.z;
    const angle = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
    const strength = Math.abs(angle);
    if (strength < Math.PI / 5 || strength > Math.PI * .98) continue;
    const last = turns.at(-1);
    if (last && s.start - last.at < span) {
      if (last.strength >= strength) continue;
      turns.pop();
    }
    turns.push({ at: s.start, turn: angle > 0 ? 'right' : 'left', strength });
  }
  turns.push({ at: line.lengthM, turn: 'finish' });
  return along => {
    let low = 0, high = turns.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (turns[mid].at <= along + 1) low = mid + 1;
      else high = mid;
    }
    return turns[low];
  };
}

// index always identifies the lower original point index of the projected
// segment. alongM, next and turn follow the selected direction. A new
// tracker has no history, even if placed directly at the destination.
export function createProgress(points, { reverse = false, cycling = false } = {}) {
  const line = makeLine(points, reverse);
  const guide = instructions(line, cycling);
  const { lengthM } = line;
  const corridor = cycling ? 34 : 24;
  const speed = cycling ? 24 : 11;
  const finishZone = Math.min(12, lengthM * .1);
  const joinSlack = Math.min(5, lengthM * .04);
  let previous = null, traveledM = 0, covered = 0;

  function update(x, z, timeMs, teleported = false) {
    if (![x, z, timeMs].every(Number.isFinite)) throw new TypeError('Invalid trail sample');
    const elapsed = previous ? (timeMs - previous.timeMs) / 1000 : 0;
    const motion = previous ? Math.hypot(x - previous.x, z - previous.z) : 0;
    const limit = speed * elapsed + 2;
    // Long background pauses, clock resets and transport jumps re-localize
    // the marker but cannot count the missing section as traveled.
    const continuous = !teleported && elapsed > 0 && elapsed <= 10 && motion <= limit;
    const allowance = Math.min(limit, motion * 1.65 + 2);
    const anchor = continuous && !previous.offRoute ? previous : null;
    const projected = line.project(x, z, anchor, allowance);
    const { alongM, offsetM } = projected;
    const offRoute = offsetM > (anchor ? corridor + 4 : corridor);
    const remainingM = lengthM - alongM;
    if (anchor && !offRoute) {
      const delta = Math.abs(alongM - anchor.alongM);
      if (motion > 0 && delta <= allowance) {
        traveledM += delta;
        // Odometer distance can include backtracking. Completion requires
        // connected progress starting near the chosen origin as well.
        if (anchor.alongM <= covered + joinSlack) covered = Math.max(covered, alongM);
      }
    }
    const [endX, endZ] = line.at(lengthM);
    const endDistance = Math.hypot(x - endX, z - endZ);
    const nearEnd = !offRoute && !teleported && remainingM <= finishZone && endDistance <= finishZone;
    const arrived = nearEnd && covered >= lengthM - finishZone &&
      traveledM >= lengthM - finishZone - joinSlack;
    // Joining midway or landing on a nearby road can leave part of the
    // section untraveled. End guidance on a continuous approach without
    // awarding a full traversal. A loop's start is also its endpoint.
    const reachedEnd = arrived || Boolean(nearEnd && anchor && anchor.alongM > 0 &&
      alongM >= anchor.alongM && alongM - anchor.alongM <= allowance &&
      endDistance < Math.hypot(anchor.x - endX, anchor.z - endZ));
    const nearest = line.at(alongM);
    const next = offRoute ? nearest.slice() : line.at(alongM + (cycling ? 80 : 55));
    const cue = guide(alongM);
    previous = { x, z, timeMs, alongM, offRoute };
    return {
      ...projected, remainingM, traveledM, offRoute, arrived, reachedEnd, next, nearest,
      turn: offRoute ? 'straight' : cue.turn,
      turnM: offRoute ? offsetM : Math.max(0, cue.at - alongM),
    };
  }

  return { update, lengthM };
}
