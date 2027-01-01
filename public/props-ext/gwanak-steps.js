// The nine bays on the sloping side of the rounded shop block on Gwanak-ro
// (-5_18/0, edge 8). The wall and terrain are from the map. Stair runs, stone
// and tubular steelwork are estimates, not surveyed fixtures. Three door pairs
// are only 1.60 m apart. Separate stairs along this wall ran into the next door.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { TREAD } from './shop-steps.js';

const MAX_RISE = .175, LAND = 1.23, SIDE = .73, GAP = .8, TOE = .10;
const STONE = [.245, .233, .218], CAP = [.41, .398, .378], GRIP = [.095, .086, .075];
const METAL = [.268, .274, .286], BASE = [.182, .167, .151];

// Origin at the upper end, looking at the wall. The worker can write the quad
// in either order. Check the span and normal to leave the corner return alone.
export function gwanakWall(x, z, nx, nz, width, count, y) {
  return count === 9 && Math.abs(y - 45.003) < .02 && Math.abs(x + 2013) < .018 && Math.abs(z - 9179.1) < .018 &&
    Math.abs(nx + .67847) < .001 && Math.abs(nz + .73462) < .001 && Math.abs(width - 4.7492) < .003;
}

export function gwanakSteps(f, heightAt) {
  const [x, z, rx, rz, nx, nz, y, , w, first, dir, n] = f;
  if (!gwanakWall(x, z, nx, nz, w, n, y) || first % 2 || Math.abs(dir) !== 1) return null;
  const ground = (a, d) => heightAt(x + rx * a + nx * d, z + rz * a + nz * d) - y;
  const parts = [], boxes = [];
  const solid = (a, b, p, q, low, top, air = false) => {
    parts.push({ low, top, air, see: true, pts: [[a, p], [b, p], [b, q], [a, q]] });
  };
  // boxList pads the back by 4 mm. Centres of open treads and their collision
  // footprints must agree all the way to the last edge.
  const box = (a, b, p, q, low, top, c, trim = false) => {
    const t = (a + b) / 2, d = p - .004;
    boxes.push([trim, x + rx * t + nx * d, y + (low + top) / 2, z + rz * t + nz * d,
      rx, rz, nx, nz, b - a, top - low, q - p, ...c]);
  };
  // Run the local X axis along the handrail. The slant follows the stair
  // pitch, leaving the entire landing open in front of the moving leaf.
  const rail = (a, p, q, h, fall) => {
    const t = a + .024, d = (p + q) / 2;
    boxes.push([false, x + rx * t + nx * d, y + h - fall / 2, z + rz * t + nz * d,
      nx, nz, -rx, -rz, q - p, .04, .04, ...METAL, -fall]);
  };
  for (let i = 2; i < n; i += 2) {
    const last = i === n - 1, mid = (i + 1) * w, a = mid - GAP - SIDE, b = mid + (last ? -GAP : GAP) + SIDE;
    const low = d => Math.min(ground(a, d), ground(b, d), ground((a + b) / 2, d));
    // Sample the outer edge again after rounding to whole risers. The first
    // riser above the ground may be shorter at the uphill side of a pair.
    const count = Math.max(2, Math.ceil(-low(LAND) / MAX_RISE));
    const end = LAND + (count - 1) * TREAD, rise = -low(end) / count;
    if (!(count <= 8 && rise >= .045 && rise <= .18)) return null;
    const bottom = Math.min(low(0), low(end)) - TOE;
    for (let j = 0; j < count; j++) {
      const p = j ? LAND + (j - 1) * TREAD : 0, q = LAND + j * TREAD, h = -j * rise;
      solid(a, b, p, q, bottom, h);
      box(a, b, p, q, bottom, h - .038, STONE);
      box(a, b, p, q, h - .038, h, CAP);
      box(a + .06, b - .06, q - .085, q - .042, h, h + .004, GRIP, true);
    }
    if (count < 4) continue;
    for (const s of [a + .041, b - .041]) {
      const p = .18, q = end - .075, h = .91, fall = (count - 1) * rise;
      rail(s, p, LAND, h, 0);
      rail(s, LAND, q, h, fall);
      for (const [d, v] of [[p, 0], [LAND, 0], [q, -fall]])
        box(s - .018, s + .018, d - .018, d + .018, v - .018, v + h, METAL);
      // The guard stops a body coming from the side but never offers a
      // second floor on top of a 4 cm handrail.
      solid(s - .02, s + .02, p, q, bottom, h, true);
      parts.at(-1).rise = [LAND, h, q, h - fall];
    }
  }
  // Continue the exposed plinth below the shop kit's 60 cm apron. The backing
  // wall is already in the chunk. End each stone course below the terrain.
  for (let i = 5; i < n; i++) {
    const a = i * w, b = a + w;
    const bottom = Math.min(ground(a, .09), ground(b, .09)) - TOE;
    if (bottom < -.6) box(a + .003, b - .003, 0, .084, bottom, -.574, BASE);
  }
  return {
    draw(list, close) {
      for (const [trim, ...args] of boxes) if (!trim || close) list.add(...args);
    },
    attach(collider) {
      const registry = solidsOf(collider);
      if (!registry) return;
      const body = registry.add(parts, 'stairs');
      body.shopSteps = true;
      registry.move(body, x, y, z, nx, nz);
      return () => registry.remove(body);
    },
  };
}

// Bind once to the shown tile, including the old tile under a pending upload.
// Camera changes can replace the trim, never the walking surface under a foot.
const near = p => {
  if (!p || Math.abs(p.x + 2034) > 109 || Math.abs(p.z - 9199) > 109) return false;
  const x = p.x + 2013, z = p.z - 9179.1, t = Math.max(12.7, Math.min(42.68, z * .67847 - x * .73462));
  return (x + t * .73462) ** 2 + (z - t * .67847) ** 2 < 95 ** 2;
};

export function gwanakEntrance(shopFronts) {
  let source, plan = null, current, owner, clear;
  return {
    read(g) {
      const e = (near(g.camera.position) || near(g.st?.pos)) && g.streamer.relief.tiles.get('-5,18');
      const geo = (e?.waiting ? e.back : e)?.group?.userData.shopGeo;
      if (source !== geo) {
        source = geo; plan = null;
        const a = geo?.attributes;
        if (a?.position?.array && a.normal?.array && a.uv?.array && g.heightAt) {
          const f = shopFronts(a.position.array, a.normal.array, a.uv.array, -2028.7, 9193.6, 1)
            .find(v => gwanakWall(v[0], v[1], v[4], v[5], v[8], v[11], v[6]));
          if (f) plan = gwanakSteps(f, g.heightAt);
        }
      }
      return plan;
    },
    show(next, collider) {
      if (current === next && collider === owner) return;
      clear?.(); current = next; owner = collider;
      clear = current?.attach(collider);
    },
  };
}
