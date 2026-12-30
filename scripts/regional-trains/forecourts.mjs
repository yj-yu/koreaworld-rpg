import { inPoly, nearRail, xz } from '../lib/korea-cells.mjs';
import { edge } from '../../public/props-ext/small-stations/mesh.js';
import { canLeave, settleArrival } from '../../src/arrival.js';

// A station point is a useful label but an awkward walking target if it
// sits on a rail or inside the modeled hall. Exclude overhead concourses:
// surface tiles alone cannot show which deck the pedestrian should use.
export function affectedStation([name, lat, lon], model) {
  if (!model?.house || model.house.over) return;
  const [x, z] = xz(lon, lat);
  if (Math.hypot(model.x - x, model.z - z) > 100) return;
  const { P, front } = model.house;
  const wall = inPoly(x, z, P);
  const track = nearRail([[x, z]], 2.5);
  if (!wall && !track) return;
  const { ax, az, bx, bz, nx, nz, L } = edge(P, front);
  if (L < 4) return;
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  if (Math.hypot(mx - x, mz - z) > 115) return;
  return { name, lat, lon, x, z, wall, track, mx, mz, nx, nz };
}

function approach(G, area, inside, start, end) {
  const collider = G.streamer.collider;
  const path = [];
  const dx = end.x - start.x, dz = end.z - start.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / .35);
  let y = G.heightAt(start.x, start.z);
  for (let n = 0; n <= steps; n++) {
    const x = start.x + dx * n / steps, z = start.z + dz * n / steps;
    const ground = G.heightAt(x, z);
    if (!Number.isFinite(ground) || Math.abs(ground - y) > .28 ||
        G.coverAt(x, z) === 3 || inside(x, z) !== area ||
        collider.roadAt(x, z) !== -Infinity || collider.roofAt(x, z, Infinity) !== -Infinity) return false;
    const p = { x, z, y: ground };
    settleArrival(collider, p, G.surface);
    if (Math.hypot(p.x - x, p.z - z) > .001) return false;
    path.push([x, z]);
    y = ground;
  }
  return !nearRail(path, 6);
}

// Validate the packed metre offsets, including quantization, rather than
// testing an idealized point that will not be used by the game.
export function forecourt(G, point, inside) {
  const { x, z, mx, mz, nx, nz } = point, area = inside(x, z);
  if (!area) return;
  const door = { x: mx + nx * 1.5, z: mz + nz * 1.5 };
  for (const metres of [4, 5, 6]) {
    const dx = Math.round(mx + nx * metres - x), dz = Math.round(mz + nz * metres - z);
    if (Math.hypot(dx, dz) > 115) continue;
    const start = { x: x + dx, z: z + dz };
    if (!approach(G, area, inside, start, door)) continue;
    // Labels round their targets to metres independently of the stamp UI.
    const label = { x: Math.round(start.x), z: Math.round(start.z) };
    if (!approach(G, area, inside, label, door)) continue;
    const leave = p => canLeave(G.streamer.collider, { ...p, y: G.surface(p.x, p.z) }, G.surface);
    if (leave(start) && leave(label)) return [dx, dz];
  }
}
