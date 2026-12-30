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

  // Bound consecutive runs, including both ends of each segment. Keep
  // their original order so ties at crossings and loop endpoints are stable.
  const blocks = [];
  for (let first = 0; first < segments.length; first += 16) {
    const end = Math.min(first + 16, segments.length);
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let i = first; i < end; i++) {
      const s = segments[i];
      const x = s.x + s.dx * s.size, z = s.z + s.dz * s.size;
      left = Math.min(left, s.x, x);
      right = Math.max(right, s.x, x);
      top = Math.min(top, s.z, z);
      bottom = Math.max(bottom, s.z, z);
    }
    blocks.push({ first, end, left, right, top, bottom });
  }

  function segmentAt(distance) {
    let low = 0, high = segments.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (segments[mid].start <= distance) low = mid;
      else high = mid - 1;
    }
    return segments[low];
  }

  function at(distance, s = segmentAt(distance)) {
    const d = Math.min(s.size, Math.max(0, distance - s.start));
    return [s.x + s.dx * d, s.z + s.dz * d];
  }

  function project(x, z, previous, allowance, motion, elapsed) {
    // Keep an unambiguous global match for rejoining. Where the trace
    // crosses itself, favor the leg reachable from the previous sample.
    let best = Infinity, reachable = Infinity, bestAlong, localAlong, bestIndex, localIndex;
    // The last projected point is still on this line. Its distance from
    // the new position is at most the old offset plus the movement. Keep
    // an extra four metres for the reachable-arm preference below.
    const radius = previous ? previous.offsetM + motion + 4.001 : Infinity;
    // When joining or returning from off trail there is no continuity
    // bias. Each block starts on the trail, so even the nearest sampled
    // start gives an upper bound. Only discard boxes strictly beyond it:
    // the winning segment may cross a box with both endpoints far away.
    let upper = Infinity;
    if (!previous && blocks.length > 2) {
      for (const block of blocks) {
        const p = segments[block.first];
        upper = Math.min(upper, (x - p.x) ** 2 + (z - p.z) ** 2);
      }
      upper += 1e-6; // allow for roundoff in reconstructed endpoints
    }
    for (const block of blocks) {
      if (previous) {
        if (x < block.left - radius || x > block.right + radius ||
            z < block.top - radius || z > block.bottom + radius) continue;
      } else {
        const dx = Math.max(block.left - x, x - block.right, 0);
        const dz = Math.max(block.top - z, z - block.bottom, 0);
        if (dx * dx + dz * dz > Math.min(upper, best + 1e-6)) continue;
      }
      for (let i = block.first; i < block.end; i++) {
        const s = segments[i];
        const dx = x - s.x, dz = z - s.z;
        const t = Math.min(s.size, Math.max(0, dx * s.dx + dz * s.dz));
        const distance2 = (dx - t * s.dx) ** 2 + (dz - t * s.dz) ** 2;
        const along = s.start + t;
        if (distance2 < best) {
          best = distance2;
          bestAlong = along;
          bestIndex = s.index;
        }
        if (previous && Math.abs(along - previous.alongM) <= allowance) {
          // Out-and-back spurs share exactly the same pavement. Roundoff
          // must not switch arms before the turnaround or send us back
          // to the start afterwards. Break ties only within reach.
          if (Math.abs(distance2 - reachable) <= 1e-10) {
            const expected = previous.alongM + (motion ? previous.pace * elapsed : 0);
            const gap = Math.abs(along - expected) - Math.abs(localAlong - expected);
            // At the tip of a retraced spur a pause resets the pace. On
            // departure both arms are equally close in space and distance
            // along the route. Continue in the chosen traversal direction.
            if (gap >= 0 && !(motion && !previous.pace && gap <= 1e-8 && along > localAlong)) continue;
          } else if (distance2 > reachable) continue;
          reachable = distance2;
          localAlong = along;
          localIndex = s.index;
        }
      }
    }
    // At most four metres of bias. A jump to another arm cannot generate
    // travel credit, even when that arm lies closer than the original one.
    if (Math.sqrt(reachable) <= Math.sqrt(best) + 4) {
      return { alongM: localAlong, index: localIndex, offsetM: Math.sqrt(reachable) };
    }
    return { alongM: bestAlong, index: bestIndex, offsetM: Math.sqrt(best) };
  }

  return { at, segmentAt, project, segments, lengthM };
}

function instructions(line, cycling) {
  const turns = [];
  // Tangents over a short baseline reduce flickering on dense GPS traces.
  const span = cycling ? 15 : 8;
  // Both ends of the tangent move forward as the guide visits each
  // vertex. Advance each cursor once per segment, including on a reversed line.
  const segments = line.segments;
  let left = 0, right = 0;
  for (const s of segments) {
    if (s.start < 2 || line.lengthM - s.start < 2) continue;
    const before = s.start - span, after = s.start + span;
    while (left + 1 < segments.length && segments[left + 1].start <= before) left++;
    while (right + 1 < segments.length && segments[right + 1].start <= after) right++;
    const a = segments[left], b = segments[right];
    const da = Math.min(a.size, Math.max(0, before - a.start));
    const db = Math.min(b.size, Math.max(0, after - b.start));
    const ux = s.x - (a.x + a.dx * da), uz = s.z - (a.z + a.dz * da);
    const vx = b.x + b.dx * db - s.x, vz = b.z + b.dz * db - s.z;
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
  const [endX, endZ] = line.at(lengthM);
  const corridor = cycling ? 34 : 24;
  const speed = cycling ? 24 : 11;
  const finishZone = Math.min(12, lengthM * .1);
  const joinSlack = Math.min(5, lengthM * .04);
  let previous = null, traveledM = 0, covered = 0;

  function update(x, z, timeMs, teleported = false) {
    if (![x, z, timeMs].every(Number.isFinite)) throw new TypeError('Invalid trail sample');
    const elapsed = previous ? (timeMs - previous.timeMs) / 1000 : 0;
    const motion = previous ? Math.hypot(x - previous.x, z - previous.z) : 0;
    // Keep the same speed tolerance per second at the faster polling rate.
    const limit = speed * elapsed + 2 * Math.min(1, elapsed / 1.5);
    // Long background pauses, clock resets and transport jumps re-localize
    // the marker but cannot count the missing section as traveled.
    const continuous = !teleported && elapsed > 0 && elapsed <= 10 && motion <= limit;
    const allowance = Math.min(limit, motion * 1.65 + 2);
    // A stationary resume keeps the chosen arm of a retraced route.
    // No movement is credited, and the next sample uses a fresh clock.
    const resumed = !teleported && elapsed > 10 && motion === 0;
    const anchor = (continuous || resumed) && !previous.offRoute ? previous : null;
    const projected = line.project(x, z, anchor, allowance, motion, elapsed);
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
    const arm = line.segmentAt(alongM);
    const nearest = line.at(alongM, arm);
    const lookahead = cycling ? 80 : 55;
    const next = offRoute ? nearest.slice() : line.at(alongM + lookahead);
    // On a switchback the return leg can still be ahead of the walker,
    // but short of the bend along the current heading. Keep the pin at
    // the bend until we enter the outgoing arm. Preserve right angles
    // and pins that have yet to reach the bend.
    const toBend = arm.start + arm.size - alongM;
    if (!offRoute && toBend < lookahead) {
      const forward = (next[0] - nearest[0]) * arm.dx + (next[1] - nearest[1]) * arm.dz;
      if (forward <= 0 || forward < toBend - 1e-6) {
        next[0] = arm.x + arm.dx * arm.size;
        next[1] = arm.z + arm.dz * arm.size;
      }
    }
    const cue = guide(alongM);
    const pace = anchor && motion > 0 && Math.abs(alongM - anchor.alongM) <= allowance
      ? (alongM - anchor.alongM) / elapsed : 0;
    previous = { x, z, timeMs, alongM, offsetM, offRoute, pace };
    return {
      ...projected, remainingM, traveledM, offRoute, arrived, reachedEnd, next, nearest,
      turn: offRoute ? 'straight' : cue.turn,
      turnM: offRoute ? offsetM : Math.max(0, cue.at - alongM),
    };
  }

  // While guidance owns the same pin, an unchanged fix can keep its
  // snapshot. Advance the clock so resting never banks extra travel speed.
  function hold(x, z, timeMs) {
    if (!previous || previous.offRoute || previous.x !== x || previous.z !== z ||
        !(timeMs > previous.timeMs && timeMs - previous.timeMs <= 10000)) return false;
    previous.timeMs = timeMs;
    previous.pace = 0;
    return true;
  }

  return { update, hold, lengthM };
}
