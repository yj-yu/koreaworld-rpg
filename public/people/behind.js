// Is somebody at x, y, z hidden by the buildings, seen from the eye at ex, ez? Asks the skyline of src/horizon.js, which never guesses:
// true only for what is wholly behind a wall. The skyline belongs to the last picture, so a step of the eye is allowed for by the
// margin (m round the person, metres) and after a jump nothing is hidden until the next picture. In front of a street of buildings
// three walkers in four stand behind one (Myeongdong, December 2026: 600 of the 800 inside the picture).
const TALL = 2.4, STEP = 2; // metres: a person under an umbrella, and how far the eye may have moved since
export function behind(x, y, z, m, ex, ez) {
  const h = globalThis.__koopHorizon, e = h?.eye;
  if (!e || !(Math.abs(e[0] - ex) < STEP && Math.abs(e[2] - ez) < STEP) || y + TALL < e[1] - 4) return false; // stairs and halls can run under a building
  return h.box(x - m, y, z - m, x + m, y + TALL, z + m);
}

// Can the shadow of somebody outside the picture still fall into it? The shadow lies along one line from the body away from the sun.
// With both of its ends beyond the same edge of the picture, or all of it behind one building, there is nothing to draw: true for most
// of the people behind the camera. frustum: of the picture. The sun is asked for once a frame with sunward().
const DROP = 2, WIDE = 2.2, FLAT = 60; // metres: how far the ground may fall away under a shadow, room round the line, the longest shadow
const sun = { x: 0, y: 0, z: 0, long: 0, on: false };
export function sunward(light = globalThis.__game?.sun) {
  sun.on = false; if (!light?.target) return;
  const a = light.position, b = light.target.position, x = a.x - b.x, y = a.y - b.y, z = a.z - b.z; if (!(y > 0)) return;
  const k = Math.min((TALL + DROP) / y, FLAT / Math.hypot(x, y, z)); sun.x = -x * k; sun.y = -y * k; sun.z = -z * k; sun.long = Math.hypot(sun.x, sun.z) + .5; sun.on = true;
}
// Is the shadow of somebody d metres from the eye at least a pixel high in the picture? It lies on the ground, seen the flatter the
// further away: at eye level and with the sun 30 degrees up that ends about 60 m away. rise: of the eye over their feet, focal: pixels.
export const dark = (d, rise, focal) => !sun.on || d * d < sun.long * Math.max(1.5, Math.abs(rise)) * focal;
export function shades(frustum, x, y, z, ex, ez) {
  if (!sun.on) return true;
  for (const { normal: n, constant } of frustum.planes) {
    const at = n.x * x + n.y * (y + 1.2) + n.z * z + constant;
    if (at < -WIDE && at + n.x * sun.x + n.y * sun.y + n.z * sun.z < -WIDE) return false;
  }
  return !behind(x + sun.x / 2, y, z + sun.z / 2, Math.hypot(sun.x, sun.z) / 2 + 1, ex, ez);
}
