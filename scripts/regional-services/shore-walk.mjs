import { settleArrival, canLeave } from '../../src/arrival.js';
import { plan } from '../../public/nav/nav.js';

const radius = 50;
const directions = [[1,0], [0,1], [-1,0], [0,-1]];
const exits = [...directions, [.6,.8], [.6,-.8], [-.6,.8], [-.6,-.8]];
const options = { budget: 1e6, cache: false, goalR: 0 };

// Look for competing banks before filtering by district or obstacles.
// Two banks separated locally by water must not become a single option
// just because one has no navigable approaches or no district assignment.
export function shoreCells(x, z, coverAt) {
  const cells = new Map();
  for (let a = Math.ceil((x - 65) / 10) * 10; a <= x + 65; a += 10) {
    for (let b = Math.ceil((z - 65) / 10) * 10; b <= z + 65; b += 10) {
      const distance = Math.hypot(a - x, b - z);
      if (distance > 65 || coverAt(a, b) === 3) continue;
      cells.set(a + ',' + b, { a, b, distance });
    }
  }
  const sorted = [...cells.values()].sort((p, q) =>
    p.distance - q.distance || p.a - q.a || p.b - q.b);
  if (!sorted.length || sorted[0].distance > radius) return [];
  const queue = [sorted[0]], connected = new Set(queue);
  for (const { a, b } of queue) {
    for (const [u, v] of directions) {
      const next = cells.get((a + u * 10) + ',' + (b + v * 10));
      if (next && !connected.has(next)) {
        connected.add(next);
        queue.push(next);
      }
    }
  }
  const competitor = sorted.find(cell => !connected.has(cell))?.distance ?? Infinity;
  return sorted.filter(cell => cell.distance <= radius && cell.distance + 10 < competitor &&
    cell.distance <= sorted[0].distance + 15 && connected.has(cell));
}

// Both the pin and walk must avoid bridges, buildings and roads, even
// if the road deck coincides with ground or hides the water underneath.
function clear(G, x, z) {
  const collider = G.streamer.collider;
  if (collider.roadAt(x, z) !== -Infinity || collider.roofAt(x, z, Infinity) !== -Infinity) return false;
  const p = { x, z, y: G.heightAt(x, z) };
  settleArrival(collider, p, G.surface);
  return Number.isFinite(p.y) && Math.hypot(p.x - x, p.z - z) < .001;
}

function safeWalk(G, path, inside) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .4));
    let previous = G.heightAt(x, z);
    for (let j = 0; j <= steps; j++) {
      const a = x + dx * j / steps, b = z + dz * j / steps;
      const y = G.heightAt(a, b);
      if (G.coverAt(a, b) === 3 || !clear(G, a, b) || !inside(a, b) ||
          Math.abs(y - previous) > .36) return false;
      previous = y;
    }
  }
  return true;
}

async function walk(G, x, z, inside) {
  if (!clear(G, x, z) || !canLeave(G.streamer.collider, { x, z, y: G.surface(x, z) }, G.surface)) return false;
  let grid;
  for (const [u, v] of exits) {
    const a = x + u * 12, b = z + v * 12;
    if (G.coverAt(a, b) === 3 || !clear(G, a, b)) continue;
    const route = await plan(G, x, z, a, b, { ...options, grid });
    grid = route.grid;
    if (route.ok && route.pts.length >= 2 && Math.hypot(route.end[0] - x, route.end[1] - z) >= 12 &&
        safeWalk(G, [[x, z], ...route.pts], inside)) return true;
  }
  return false;
}

export async function shoreStart(G, [name, x, z, kind, area], areas) {
  const inside = (a, b) => areas.at(a, b) === area;
  if (!area || G.coverAt(x, z) !== 3 || !clear(G, x, z) || !inside(x, z)) return;
  for (const { a, b, distance } of shoreCells(x, z, G.coverAt)) {
    let valid = true, hitLand = false;
    // A closer strip of land followed by water suggests a different bank.
    const steps = Math.ceil(distance);
    for (let i = 1; i <= steps; i++) {
      const u = x + (a - x) * i / steps, v = z + (b - z) * i / steps;
      const dry = G.coverAt(u, v) !== 3;
      if ((hitLand && !dry) || !inside(u, v)) { valid = false; break; }
      hitLand = dry;
    }
    if (valid && await walk(G, a, b, inside)) return [name, x, z, kind, a - x, b - z];
  }
}
