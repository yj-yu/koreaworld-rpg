// Estimated acoustics for the geometry in trail.js and water.js. No recordings.
// The listener faces away from the camera. A stream follows +u (trail left).
import { sideOf } from './lamps.js';
import { rockAt } from './rock.js';
import { railed } from './trail.js';
import { fallsOf } from './water.js';

const { abs, min, max, cos, sin, hypot } = Math;

export function waterSources(R) {
  return fallsOf(R).map(f => {
    const u = sideOf(f) * max(1.8, min(R.w(f.at) / 2 - .5, 6));
    const [x, z] = R.side(f.at, u);
    return { at: f.at, x, z, height: min(f.h, R.h(f.at) - .5) };
  });
}

// A river runs along the left side of the deck. A lake lies underneath.
// Blend the two sides of a part boundary over the last/first four metres.
// Use trail distance for attenuation: two passages may share a wall.
// Mix bearings and brightness into one loop. Its loudness follows the
// strongest source, so six falls don't play six times as loud as one.
export function waterAt(R, falls, s, yaw, out) {
  const p = R.P[Math.floor(s)], part = R.parts[p];
  const before = s - R.starts[p], after = part.len - before;
  const neighbour = before < 4 ? R.parts[p - 1] : after < 4 ? R.parts[p + 1] : null;
  const blend = neighbour ? (4 - min(before, after)) / 8 : 0;
  const river = .075 * ((part.k === 'river' ? 1 - blend : 0) + (neighbour?.k === 'river' ? blend : 0));
  const lake = .019 * ((part.k === 'lake' ? 1 - blend : 0) + (neighbour?.k === 'lake' ? blend : 0));
  let weight = river + lake, level = weight;
  let brightness = river * 1450 + lake * 520;
  let pan = river ? river * .62 * cos(R.yaw(s) - yaw) : 0;
  let x, z, rightX, rightZ;
  for (const f of falls) {
    const d = abs(s - f.at);
    if (d >= 70) continue;
    if (x === undefined) {
      x = R.x(s); z = R.z(s);
      rightX = cos(yaw); rightZ = -sin(yaw);
    }
    const power = min(.29, .11 + f.height * .014) * (1 - d / 70) / (1 + (d / 35) ** 2);
    const dx = f.x - x, dz = f.z - z;
    const side = (dx * rightX + dz * rightZ) / max(1, hypot(dx, dz));
    weight += power;
    level = max(level, power);
    pan += .8 * side * power;
    brightness += (3500 - d * 37) * power;
  }
  out.level = level;
  out.cutoff = weight ? brightness / weight : 520;
  out.pan = weight ? pan / weight : 0;
  return out;
}

export function footing(R, s) {
  const p = R.P[Math.floor(s)];
  for (const f of R.flights[p]) if (s >= f.s - .01 && s < f.s + f.len - .01) return 'stair';
  return railed(R, s) ? 'deck' : 'gravel';
}

// Round trip to the nearest wall and roof. Quantise to three short impulse
// responses so walking into a wider hall does not bend a playing sound.
export function chamber(R, s) {
  const span = min(R.w(s), R.h(s) * 2);
  return span < 4 ? 0 : span < 10 ? 1 : 2;
}

export function dripInterval(R, s, random) {
  const rock = rockAt(R, s);
  const dryness = rock === 'mine' ? 3 : rock === 'lava' ? 2 : 1;
  return (.7 + random * 2.4) * dryness;
}
