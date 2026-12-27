// The floor of a shop as numbers: which way a shelf or counter faces from where a customer stands, where goods lie on the
// counter, where people browse and where they queue. Read by till.js (the player) and shop-people.js (everybody else).
// Rooms may give exact anchors, all of them optional and in room space:
//   room.till    { x, y, z, yaw }   the customer display or card reader on the counter, yaw: the way its screen looks
//   room.machine { x, z, yaw, y }   where a barista stands at the coffee machine, heading, and the height of the work
//   room.shelves [[x, z, yaw, what], ...] (what: optional, a desk of a ski house)
//                                   where a customer stands in front of a shelf and the way they look at it. A point
//                                   inside the furniture is taken as the shelf itself, with yaw the way its face looks
const { hypot, abs, sin, cos, atan2, PI, min, max } = Math;
export const TOP = 1.05; // counter top in metres when the room does not say

export const blocked = (room, x, z, r = .25) => abs(x) > room.W / 2 - .1 - r || abs(z) > room.D / 2 - .1 - r ||
  room.solid.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
const clerkBox = ([a, b, c, d]) => abs(c - a - .6) < .01 && abs(d - b - .6) < .01; // interiors.js puts one round every clerk

// The nearest piece of furniture from a spot: [x, z] of the closest point, yaw to look at it, its box, and how far it is.
export function faceOf(room, x, z, reach = 1.4) {
  let best = null;
  for (const box of room.solid) {
    if (clerkBox(box)) continue;
    const [a, b, c, d] = box, px = max(a, min(c, x)), pz = max(b, min(d, z)), dx = px - x, dz = pz - z, l = hypot(dx, dz);
    if (l > .01 && l < reach && (!best || l < best.d)) best = { x: px, z: pz, d: l, box, yaw: abs(dx) > abs(dz) ? (dx > 0 ? PI / 2 : -PI / 2) : dz > 0 ? 0 : PI };
  }
  return best;
}

// Everything about paying. n: from the customer to the counter, r: the customer's right hand side.
export function tillOf(room) {
  if (!room.counter?.length) return null;
  const [x, z] = room.counter, staff = (room.cast || []).filter(c => c.role === 'staff'), clerk = staff.sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0];
  const f = faceOf(room, x, z), yaw = f ? f.yaw : clerk ? atan2(clerk.x - x, clerk.z - z) : PI, n = [sin(yaw), cos(yaw)], r = [-cos(yaw), sin(yaw)], high = room.till?.y > 1.12, y = high ? TOP : room.till?.y ?? TOP; // a till given at the height of its screen
  const t0 = f ? f.d : .5, deep = f ? (abs(n[0]) > .5 ? f.box[2] - f.box[0] : f.box[3] - f.box[1]) : .7, at = (side, on = .2) => [x + n[0] * (t0 + on) + r[0] * side, z + n[1] * (t0 + on) + r[1] * side];
  // the display stands on the open side of the room, where the camera looks from; goods come in on the other one
  const T = room.till, left = T ? (T.x - x) * r[0] + (T.z - z) * r[1] < 0 : x * r[0] + z * r[1] > 0, k = left ? 1 : -1, screen = T ? [T.x, T.z] : at(left ? -.40 : .40, .13);
  // behind the counter, across from the customer, if there is room to stand
  const back = [x + n[0] * (t0 + deep + .40), z + n[1] * (t0 + deep + .40)], box = room.solid.filter(b => !clerkBox(b)), free = !blocked({ ...room, solid: box }, back[0], back[1], .16);
  const post = free && (!clerk || hypot(back[0] - clerk.x, back[1] - clerk.z) < 2.2) ? back : clerk ? [clerk.x, clerk.z] : null;
  return { x, z, y, yaw, n, r, k, clerk, post, screen, screenY: high ? room.till.y : y + .17, screenYaw: Number.isFinite(T?.yaw) ? T.yaw : yaw + PI, hasScreen: !!T, in: i => at(k * (.14 + .13 * i), .17 + .10 * (i & 1)), scan: at(0, .24), out: i => at(-k * (.12 + .07 * i), .30), give: at(0, .12) };
}

// The strip of floor behind the counter where only the staff goes. Customers are asked to stay out, as in a real shop.
export function staffOnly(F, x, z) {
  if (!F?.post) return false; const along = (p, q) => (p - F.x) * F.n[0] + (q - F.z) * F.n[1], side = (p, q) => (p - F.x) * F.r[0] + (q - F.z) * F.r[1], d = along(x, z) - along(...F.post);
  return d > -.45 && d < .7 && abs(side(x, z) - side(...F.post)) < 1.2;
}

// Where people look at goods: { x, z, yaw, at: [x, y, z] of something on the shelf }
export function standsOf(room) {
  const out = [], add = (x, z, yaw, d = .5, what) => {
    if (blocked(room, x, z, .22) || hypot(x - room.door[0], z - room.door[1]) < 1.1 || room.counter?.length && hypot(x - room.counter[0], z - room.counter[1]) < 1.1 || out.some(o => hypot(o.x - x, o.z - z) < .7)) return;
    out.push({ x, z, yaw, what, at: [x + sin(yaw) * (d + .08), 1.12, z + cos(yaw) * (d + .08)] });
  };
  if (room.shelves?.length) { for (const [x, z, yaw, what] of room.shelves) blocked(room, x, z, 0) ? add(x + sin(yaw) * .55, z + cos(yaw) * .55, yaw + PI, .5, what) : add(x, z, yaw, .5, what); return out; }
  const boxes = new Set();
  for (const [x, z, kind] of room.spots || []) if (kind === 'shelf') { const f = faceOf(room, x, z); if (f) { add(x, z, f.yaw, f.d); boxes.add(f.box); } }
  // along both long sides of the same shelves, a step apart
  for (const [a, b, c, d] of boxes) {
    const w = c - a, l = d - b;
    if (l >= w) for (let i = 1, n = max(2, Math.round(l / 1.1)); i < n; i++) { const z = b + l * i / n; add(c + .5, z, -PI / 2); add(a - .5, z, PI / 2); }
    else for (let i = 1, n = max(2, Math.round(w / 1.1)); i < n; i++) { const x = a + w * i / n; add(x, d + .5, PI); add(x, b - .5, 0); }
  }
  return out;
}

// A line at the till: straight back from the counter, round the corner when furniture or the door is in the way.
export function queueOf(room, count = 5) {
  const T = tillOf(room); if (!T) return [];
  const out = [{ x: T.x, z: T.z, yaw: T.yaw }]; let dir = [-T.n[0], -T.n[1]];
  const free = (x, z) => !blocked(room, x, z, .2) && hypot(x - room.door[0], z - room.door[1]) > .95 && out.every(o => hypot(o.x - x, o.z - z) > .68);
  while (out.length < count) {
    const p = out[out.length - 1]; let next = null;
    for (const [dx, dz] of [dir, [dir[1], -dir[0]], [-dir[1], dir[0]]]) { const x = p.x + dx * .74, z = p.z + dz * .74; if (free(x, z)) { next = { x, z, yaw: atan2(p.x - x, p.z - z) }; dir = [dx, dz]; break; } }
    if (!next) break; out.push(next);
  }
  return out;
}
