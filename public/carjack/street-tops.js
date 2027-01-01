// Most things use their collision box. Only model-specific surfaces (a seat below
// its backrest, the rim of a fountain and so on) need a measured profile here.
const { hypot, abs, atan2, sin, cos, PI, min, max, floor } = Math;
const ring = (r0, r1, n, y) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 2 * PI, r = (r0 + r1) / 2; return [sin(t) * r, cos(t) * r, r1 * Math.tan(PI / n) + .02, (r1 - r0) / 2, y, t]; });
// file: { box: its first box in rooftop-props-meta.json, tops: [middle x, z, half length, half width, height, turn], back: closed on the -z side }
export const THINGS = {
  'park-bench-lamp': { box: [-.28, -.05, .9, .3, .88], tops: [[-.28, .02, .9, .2, .47]], back: true },
  'park-bench-illustrative-front-stretcher-gussets-vc': { box: [0, -.05, .9, .29, .87], tops: [[0, .02, .9, .2, .47]], back: true },
  'seoul-park-seat-block-illustrative-tapered-supports': { box: [0, 0, .81, .23, .47], tops: [[0, 0, .8, .22, .46]] },
  'sedge-planter': { box: [0, 0, .67, .31, .78], tops: [[0, 0, .67, .31, .36]] },                 // on the soil, a hand below the rim
  'seoul-vent-illustrative-side-louvers-drip-groove': { box: [0, 0, 1.21, .56, .85], tops: [[0, 0, 1.2, .55, .85]] },
  'park-table-tennis-illustrative-eased-deck': { box: [0, 0, 1.37, .92, .91], tops: [[0, 0, 1.37, .76, .76]] },
  'seoul-park-picnic-table-illustrative-slat-fasteners': { box: [0, 0, .87, .75, .76], tops: [[0, 0, .86, .35, .75], [0, .59, .86, .14, .48], [0, -.59, .86, .14, .48]] },
  'park-baduk-table-illustrative-bearing-pads-vc': { box: [0, 0, .39, .39, .75], tops: [[0, 0, .38, .38, .74]] },
  'seoul-market-pallet-illustrative-foot-recesses': { box: [0, 0, .55, .55, .15], tops: [[0, 0, .55, .55, .15]] },
  'plaza-fountain-round': { box: [0, 0, 2.3, 2.3, .5], tops: ring(2.7, 3, 16, .5) },
  'plaza-fountain-rect': { box: [0, 0, 3, 2, .5], tops: [[0, 1.85, 3, .15, .5], [0, -1.85, 3, .15, .5], [2.85, 0, .15, 2, .5], [-2.85, 0, .15, 2, .5]] },
};
export const LEAST = .26;      // m: anything lower is an ordinary step
export const flatTop = (x, y, z, yaw, hl, hw, h, more) => { const f = { x, y, z, yaw, hl, hw, h, vx: 0, vz: 0, model: '', pitch: 0, flat: true, least: LEAST, most: 1.5, back: false, thin: hw < .2, who: null, ...more }; return f.who = f; };

// The tops of one placed thing. b: its box in the collider (pts: the four corners in the model's order, scaled and turned).
export function topsOf(b) {
  const t = THINGS[b.kind]; if (!t) return [];
  const p = b.pts, [cx, cz, hx, hz, h] = t.box, ux = (p[2] - p[0]) / (2 * hx), uz = (p[3] - p[1]) / (2 * hx), vx = (p[4] - p[2]) / (2 * hz), vz = (p[5] - p[3]) / (2 * hz), k = hypot(ux, uz), w = hypot(vx, vz), up = (b.top - b.base) / h;   // a fountain is made wider without growing taller
  const yaw = atan2(ux, uz);
  return t.tops.map(([x, z, hl, hw, y, turn = 0]) => {
    const u = x - cx + hx, v = z - cz + hz; return flatTop(p[0] + ux * u + vx * v, b.base, p[1] + uz * u + vz * v, yaw + turn, hl * k, hw * w, y * up, { back: !!t.back });
  });
}

// Shared by the walker and the hands. Compute the rotated parts only when
// someone comes close, and let them go when the street layout is discarded.
const profiles = new WeakMap();
function parts(b) {
  let tops = profiles.get(b);
  if (!tops) {
    // A placed prop keeps its axes until its box is replaced.
    tops = topsOf(b);
    for (const c of tops) { c.fx = sin(c.yaw); c.fz = cos(c.yaw); }
    profiles.set(b, tops);
  }
  return tops;
}
export function footing(b, x, z, limit) {
  // A rim can extend beyond its box. Each profile stays within one full
  // local width plus one depth of the centre, even with independent scales.
  // The sum of the world spans bounds those lengths for a rotated box.
  const span = (b.x1 - b.x0) + (b.z1 - b.z0);
  if (abs(x - (b.x0 + b.x1) / 2) > span || abs(z - (b.z0 + b.z1) / 2) > span) return -Infinity;
  let best = -Infinity;
  for (const c of parts(b)) {
    const y = c.y + c.h; if (y > limit || y <= best) continue;
    const dx = x - c.x, dz = z - c.z, u = c.fx, v = c.fz;
    if (abs(dx * u + dz * v) <= c.hl && abs(dz * u - dx * v) <= c.hw) best = y;
  }
  return best;
}

// Handholds on ordinary solid boxes, garden walls and low walkable decks.
// taken: [x, , z, , length] of the walls with pickets or a gate on them.
export function boxTop(b, ground, taken = null, solid = false, foot) {
  const p = b.pts; if (p.length !== 8 || !b.wall && (!solid && !b.walkableRoof || b.walkableRoof === false || b.ledge || b.ridge || b.tank || b.in)) return null;
  const x = (p[0] + p[4]) / 2, z = (p[1] + p[5]) / 2, ax = p[2] - p[0], az = p[3] - p[1], bx = p[4] - p[2], bz = p[5] - p[3], A = hypot(ax, az), B = hypot(bx, bz), long = A >= B, hl = max(A, B) / 2, hw = min(A, B) / 2, yaw = long ? atan2(ax, az) : atan2(bx, bz);
  if (abs(ax * bx + az * bz) > .05 * A * B) return null;                                      // not a rectangle
  if (b.wall) { for (const list of taken || []) for (const t of list) if (abs(t[0] - x) < 5 && abs(t[2] - z) < 5 && hypot(t[0] - x, t[2] - z) < hl) return null; return flatTop(x, b.top - 1.5, z, yaw, hl, .135, 1.55, { most: 1.95 }); }
  const y = b.base ?? ground(x, z), h = b.top - y;
  if (solid) return h > LEAST && b.top - (foot ?? y) <= 1.95 && hw >= .04 && !(b.low > y + .4) ? flatTop(x, y, z, yaw, hl, hw, h, { most: 1.95, solid: true }) : null;
  return h > LEAST && h < 1.5 && !((b.low ?? y) > y + .4) && hw > .12 && hl < 8 ? flatTop(x, y, z, yaw, hl, hw, h) : null;
}

// Those around the player, looked up again after a few steps or when the street has been laid out anew.
export function createStreetTops({ P, st, coll, tops, dt, ground = () => 0, moving = null }) {
  let near = [], at = { x: NaN, z: 0 }, laid = null, version = -1, extra, count, down; const R = .3;
  // The collider reuses one array for successive queries. Compare its owners,
  // not the array itself. A tile can load, be replaced or leave between jumps.
  const owners = [];
  let blocked;
  function sameOwners(lists) {
    if (owners.length !== lists.length) return false;
    for (let i = 0; i < lists.length; i++) if (lists[i] !== owners[i]) return false;
    return true;
  }
  function look(foot) {
    const C = coll(), all = C?.propObstacles || null, v = all?._v ?? all?.length ?? 0;
    // Recheck the exact takeoff height when reaching from a nearby prop.
    // While walking, keep the cache through small steps and gentle slopes.
    const y = foot ?? P.y, taken = globalThis.__koopWallsTaken;
    const lists = C?._bc ? C._buildingLists(floor(P.x / 500), floor(P.z / 500)) : null;
    if (all === laid && v === version && extra === C?.extra && count === extra?.length && down === C?.hydrantsDown?.size
        && (foot == null && !st.onGround || abs(y - at.y) <= (foot == null ? .5 : 1e-6)) && (P.x - at.x) ** 2 + (P.z - at.z) ** 2 < 9
        && blocked === taken && (lists ? sameOwners(lists) : !owners.length)) return near;
    blocked = taken;
    owners.length = 0;
    if (lists) for (const list of lists) owners.push(list);
    extra = C?.extra; count = extra?.length; down = C?.hydrantsDown?.size;
    laid = all; version = v; at = { x: P.x, y, z: P.z }; near = [];
    const by = (b, r) => P.x > b.x0 - r && P.x < b.x1 + r && P.z > b.z0 - r && P.z < b.z1 + r;
    const add = (b, solid) => { const f = boxTop(b, ground, taken, solid, y); if (f) near.push(f); };
    for (const b of C?.nearbyProps?.(P) || []) {
      if (!by(b, 8) || b.hydrant && C.hydrantsDown?.has(b.hydrant)) continue;
      if (THINGS[b.kind]) near.push(...parts(b)); else add(b, true);
    }
    if (C?._bc) {
      // The 5 m search includes the 3 m reuse distance. Query the same pad
      // at the tile boundary. The collision grid already extends boxes by 8 m.
      for (const b of C._bc(extra, P, 5, 8)) if (by(b, 5) && (b.walkableRoof || C.standable?.(b, P.y))) add(b, true);
      for (const l of owners) for (const b of C._bc(l, P, 5, 8)) if (b.wall && by(b, 5)) add(b, false);
    }
    return near;
  }
  return {
    look,
    // after the cars of this frame, between begin() and end() of the standing
    step() {
      for (const c of look()) {
        // The walking collider has already resolved these sides and picked
        // the highest supporting face. Only add balance on that face.
        if (c.solid && (!st.onGround || abs(P.y - c.y - c.h) > .001)) continue;
        const fx = c.fx ?? sin(c.yaw), fz = c.fz ?? cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z, a = dx * fx + dz * fz, s = dz * fx - dx * fz, pa = c.hl + R - abs(a), ps = c.hw + R - abs(s), touch = pa > 0 && ps > 0;
        if (!touch && tops.was !== c || abs(P.y - c.y) > 4) continue; if (tops.on) continue;
        const how = tops.step(c, dt());
        if (how === 'on' && c.back) { const m = .1 - c.hw - ((P.z - c.z) * fx - (P.x - c.x) * fz); if (m > 0) { P.x -= fz * m; P.z += fx * m; } continue; }     // the back rest: only a jump goes over it
        // On a wall or a rim no wider than two feet: whoever walks along it keeps to the middle, only a step straight across leads down
        if (how === 'on' && c.thin) { const m = (P.z - c.z) * fx - (P.x - c.x) * fz, v = moving ? hypot(moving.x, moving.z) : 0, along = v > .2 ? abs(moving.x * fx + moving.z * fz) / v : 1, k = along > .6 ? min(1, dt() * 9) * m : 0; P.x += fz * k; P.z -= fx * k; }
        if (how !== 'beside' || !touch || P.y + 1.7 < c.y || c.y + c.h - P.y <= .25) continue;       // so low that a step does it
        const pen = st.onGround ? min(pa, ps) : min(pa, ps, 3 * dt()), g = pa < ps ? (a < 0 ? -pen : pen) : 0, k = pa < ps ? 0 : (s < 0 ? -pen : pen); P.x += fx * g - fz * k; P.z += fz * g + fx * k;
      }
    },
  };
}
