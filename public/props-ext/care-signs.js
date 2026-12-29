// Advisory plate, not a regulatory sign. The surveyed point identifies
// neither a road boundary nor a speed applying to all nearby traffic.
import { onStreet } from './road-furniture-core.js';
import { BACK, BLACK } from './sign-plates.js';

const plate = (w, h) => [[-w, h], [w, h], [w, -h], [-w, -h]];
const outline = plate(.63, .415), face = plate(.594, .379), amber = [1, .67, .038];

// Runtime lines can reverse or differ slightly from the offline tile. Align
// to the same road and kerb, skipping any place where paint may be covered.
export function careFoot(st, heightAt, [a, b, heading]) {
  const co = st.collider;
  if (!co?.kindAt || !co.sidewalkAt || !co.hits) return;
  const ways = [...st.roadWaysAround(a, b, 20)];
  const road = onStreet(ways, a, b, 1, 3, 4);
  if (!road || road.way.ys) return;
  const { x, z, way } = road, half = way.w * .5;
  if (!(half >= 2 && half <= 7)) return;
  const angle = heading * Math.PI / 128;
  let { ux, uz } = road;
  const dot = ux * Math.cos(angle) + uz * Math.sin(angle);
  if (Math.abs(dot) < .97) return;
  if (dot < 0) { ux = -ux; uz = -uz; }
  // Refuse nearby junctions, including crossing lanes of the same class.
  for (const w of ways) {
    if (w === way) continue;
    const other = onStreet([w], x, z, 9, 0, 5);
    if (other && Math.abs(other.ux * uz - other.uz * ux) > .28) return;
  }
  if (co.kindAt(x, z) !== 1) return;
  // Crosswalk or stop stripe: the renderer gives painted road the auxiliary
  // sidewalk layer too. Do not put a post by a landing or paint a speed.
  for (let t = -4; t <= 4; t++) for (let d = .35; d < half; d += .65) {
    const px = x + t * ux - d * uz, pz = z + t * uz + d * ux;
    if (co.sidewalkAt(px, pz, 2) > -1e8 && co.kindAt(px, pz) === 1) return;
  }
  const ground = heightAt(x, z);
  for (const d of [half + .85, half + 1.35, half + 1.85]) {
    const px = x - d * uz, pz = z + d * ux, k = co.kindAt(px, pz);
    if ((k !== 2 && k !== 0) || co.hits({ x: px, z: pz }, .7)) continue;
    if (co.kindAt(px + uz * .66, pz - ux * .66) === 1) continue;
    const y = k === 2 ? co.sidewalkAt(px, pz) : heightAt(px, pz);
    if (Number.isFinite(y) && Math.abs(y - ground) < 1) return { x: px, z: pz, nx: -ux, nz: -uz, y };
  }
}

// At most four plates in the existing road furniture mesh. No extra texture,
// timer, scene object or per-frame traversal.
export function careShapes(B, G, heightAt, rows, px, pz) {
  const d2 = ([x, z]) => (x - px) ** 2 + (z - pz) ** 2;
  let count = 0;
  for (const row of rows.sort((a, b) => d2(a) - d2(b))) {
    if (d2(row) > 450 ** 2 || count === 4) break;
    const at = careFoot(G.streamer, heightAt, row);
    if (!at) continue;
    const { x, z, nx, nz, y } = at, h = y + 2.65;
    B.post(x - nx * .054, z - nz * .054, y, h + .28, .04, false);
    B.plate(at, h, -.008, outline, BACK, true);
    B.rail(at, h + .19, .5, -.008, -.027);
    B.rail(at, h - .19, .5, -.008, -.027);
    B.plate(at, h, 0, outline, BLACK);
    B.plate(at, h, .012, face, amber);
    B.text(at, h + .035, .023, '보행자', .5, .25, BLACK);
    B.text(at, h - .276, .023, '보호', .45, .25, BLACK);
    count++;
  }
  return count;
}
