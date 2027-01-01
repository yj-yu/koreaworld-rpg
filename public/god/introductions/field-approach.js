import { checkRadius } from './field-course.js';

export const surveyRange = 125;
const step = 2;
const finish = checkRadius - 5;
const half = 65;
const width = half * 2 + 1;
const size = width ** 2;

// Four-way search avoids cutting across the corner of a wall. Check the
// midpoint as well as each node. Unknown ground is never a shortcut.
// Coordinates are in world metres, not geographic degrees.
export function approach(centre, starts, sample, budget = size) {
  if (!Number.isFinite(centre?.x) || !Number.isFinite(centre?.z) || !starts.length) return null;
  const origin = starts[0];
  if (![origin?.x, origin?.z].every(Number.isFinite)) return null;
  const x0 = origin.x - step * Math.round((origin.x - centre.x) / step);
  const z0 = origin.z - step * Math.round((origin.z - centre.z) / step);
  const point = i => ({ x: x0 + (i % width - half) * step,
    z: z0 + (Math.floor(i / width) - half) * step });
  const from = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  const heights = new Float64Array(size);
  const tested = new Uint8Array(size);
  let head = 0, tail = 0;
  function height(i, p) {
    if (!tested[i]) {
      const y = sample(p.x, p.z);
      heights[i] = Number.isFinite(y) ? y : NaN;
      tested[i] = 1;
    }
    return heights[i];
  }
  for (const p of starts) {
    if (![p?.x, p?.z].every(Number.isFinite) ||
        Math.hypot(p.x - centre.x, p.z - centre.z) > surveyRange) continue;
    const i = (Math.round((p.z - z0) / step) + half) * width + Math.round((p.x - x0) / step) + half;
    if (from[i] !== -1 || !Number.isFinite(height(i, point(i)))) continue;
    from[i] = i;
    queue[tail++] = i;
  }
  while (head < tail && head < budget) {
    const i = queue[head++], p = point(i);
    if (Math.hypot(p.x - centre.x, p.z - centre.z) <= finish) {
      const path = [p];
      for (let k = i; from[k] !== k; k = from[k]) path.push(point(from[k]));
      return path.reverse();
    }
    for (const j of [i - 1, i + 1, i - width, i + width]) {
      if (from[j] !== -1) continue;
      const q = point(j);
      if (Math.abs(q.x - p.x) > step + .001 || Math.hypot(q.x - centre.x, q.z - centre.z) > surveyRange + 2) continue;
      const end = height(j, q);
      if (!Number.isFinite(end) || Math.abs(heights[i] - end) > .8) continue;
      const mid = sample((p.x + q.x) / 2, (p.z + q.z) / 2);
      if (!Number.isFinite(mid) || Math.max(Math.abs(heights[i] - mid), Math.abs(end - mid)) > .4) continue;
      from[j] = i;
      queue[tail++] = j;
    }
  }
  return null;
}

export function fieldDirections(game, place) {
  const o = game?.manifest?.origin, start = game?.st?.pos;
  if (!o || !start || ![o.lat,o.lon,o.kx,o.kz,start.x,start.z,place?.lat,place?.lon].every(Number.isFinite) ||
      !(o.kx > 0 && o.kz > 0) || !game.coll?.hits || !game.heightAt || !game.coverAt) return null;
  const centre = { x: (place.lon - o.lon) * o.kx, z: (o.lat - place.lat) * o.kz };
  if (Math.hypot(centre.x - start.x, centre.z - start.z) > surveyRange) return null;
  function sample(x, z) {
    const y = game.heightAt(x, z);
    if (!Number.isFinite(y) || game.coverAt(x,z) === 3 || game.coll.hits({ x,y,z }, .45)) return NaN;
    return y;
  }
  try {
    const path = approach(centre, [start], sample, 4200);
    if (!path) return null;
    // Keep corners only, so map redraws do no collision queries.
    const turns = path.filter((p, i) => {
      if (!i || i === path.length - 1) return true;
      const a = path[i-1], b = path[i+1];
      return a.x !== b.x && a.z !== b.z;
    });
    return { metres: (path.length - 1) * step,
      turns: turns.map(p => ({ lat: o.lat - p.z / o.kz, lon: o.lon + p.x / o.kx })) };
  } catch {
    return null;
  }
}
