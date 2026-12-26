// Where the things of a village stand: a search for the shared place and the layout of both sites. Pure rules, tested without a renderer.
// The entrance is a free circle of about 3 m beside the road, from the data. The shared place (tree, pavilion, village hall front) is looked for once the ground is loaded:
// rings of places round a point near the entrance or in the middle, first a wide free circle beside a road, then a smaller one.
// Mojeong stand by the road into the village (38 %), at the edge of the paddies (28 %) or among them (25 %) (survey of 1994, see customs.js).
import { hash } from '../../nature/kit.js';
import { TURN, dist, groundRange } from './forms.js';

export const GATE_R = 3;
/** Free radius of a shared place with tree and pavilion, with one of them, and a small one */
export const ROOMS = [9, 6.5, 4.5];
export const SEEK = 45; // metres round the first guess
const RING = 5;
const WOODS = 1; // land cover

/** First guess of the shared place: inside the entrance, or in the middle of the village where its hall is */
export function guess(village, customs) {
  const { gate } = village;
  const dx = village.x - gate.x;
  const dz = village.z - gate.z;
  const l = Math.hypot(dx, dz) || 1;
  const t = customs.byHall ? 1 : Math.min(1, 20 / l);
  return { x: gate.x + dx * t, z: gate.z + dz * t };
}

/** Whether a circle of radius r can hold a shared place */
function fits(env, village, x, z, r) {
  if (dist(village.gate, { x, z }) < r + GATE_R + .5) return false;
  for (const y of village.yards) if (Math.hypot(y.x - x, y.z - z) < r + y.half) return false;
  if (env.cover(x, z) % 6 === WOODS || !env.free(x, z, r)) return false;
  const { low, high } = groundRange(env.H, x, z, r);
  return high - low < r * .17;
}

/** The shared place { x, z, room, yaw } or null. A generator: every step looks at one place */
export function* findPlace(village, from, env, least = 0) {
  for (const byRoad of [true, false]) {
    for (const room of ROOMS) {
      if (room < least) continue;
      for (let ring = 0; ring * RING <= SEEK - 9; ring++) {
        const n = Math.max(1, ring * 5);
        for (let k = 0; k < n; k++) {
          const a = k / n * TURN + ring;
          const x = from.x + Math.cos(a) * ring * RING;
          const z = from.z + Math.sin(a) * ring * RING;
          yield;
          if (!fits(env, village, x, z, room)) continue;
          const road = env.road(x, z, room + 7);
          if (byRoad && !road) continue;
          return { x, z, room, yaw: road ? towards(road.way.pts, x, z) : Math.atan2(village.gate.x - x, village.gate.z - z) };
        }
      }
    }
  }
  return null;
}

/** Direction from a place to the nearest point of a way, as sculpt() turns +z */
export function towards(pts, x, z) {
  let best = Infinity;
  let yaw = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i];
    const dx = pts[i + 1][0] - ax;
    const dz = pts[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t - x;
    const pz = az + dz * t - z;
    if (Math.hypot(px, pz) >= best) continue;
    best = Math.hypot(px, pz);
    yaw = Math.atan2(px, pz);
  }
  return yaw;
}

/** Puts pieces given in the frame of a place (+z to the road) into the world */
function placer(at, flip) {
  const c = Math.cos(at.yaw);
  const s = Math.sin(at.yaw);
  const pieces = [];
  const put = (kind, u, v, r, more = {}) => {
    const x = u * flip;
    pieces.push({ kind, r, ...more, x: at.x + c * x + s * v, z: at.z - s * x + c * v, yaw: at.yaw + flip * (more.turn || 0) });
  };
  return { pieces, put };
}

/** Things at the entrance. r: radius of their foot */
export function layGate(village, customs) {
  const { gate } = customs;
  const { pieces, put } = placer(village.gate, customs.mirror ? -1 : 1);
  if (!gate) return pieces;
  if (gate.kind === 'stone') put('stone', 0, 0, 1.2, { shape: gate.shape, basalt: gate.basalt });
  if (gate.kind === 'cairn' || gate.kind === 'bangsatap') put(gate.kind, 0, 0, 1.6, { figure: gate.figure });
  if (gate.kind === 'guardians') {
    // man and woman look at each other a little, across the path between them
    put('jangseung', -1.35, .5, .3, { male: true, stone: gate.stone, turn: .35 });
    put('jangseung', 1.35, .5, .3, { male: false, stone: gate.stone, turn: -.35 });
  }
  for (let i = 0; i < (gate.birds || 0); i++) put('sotdae', (i - (gate.birds - 1) / 2) * .8, -1.2 - .3 * (i % 2), .15, { nth: i });
  return pieces;
}

// Slots of the hall things in a room of 9 m, as shares of it, on the rim left and right of the open front
const SLOTS = {
  board: [.6, .62, 1.1, -.25],
  speaker: [.86, .3, .3, 0],
  flags: [-.8, .38, .9, .2],
  bins: [-.42, .68, 1.6, .15],
  exercise: [.02, .54, 1.7, 0],
  bicycle: [.26, .2, .9, .9],
};

/** Width and depth between the outer posts in metres. A bay is 2.4 or 2.7 m, 8 or 9 feet of old, in most mojeong of the survey; round ones are ESTIMATED */
export function pavilionSize(pavilion, large, small) {
  if (pavilion.style === 'round') {
    const w = small ? 2.8 : pavilion.sides === 4 ? 3.2 : 3.8;
    return { ...pavilion, w, d: w };
  }
  const bays = pavilion.bays === 3 && !large ? 2 : pavilion.bays;
  const deep = small ? 1 : pavilion.deep;
  const bay = small ? 2.1 : bays * deep > 2 ? 2.4 : 2.7;
  return { ...pavilion, bays, deep, w: bays * bay, d: deep * bay };
}

/** Things of the shared place. A smaller room holds fewer of them */
export function layCommon(place, village, customs) {
  const { room } = place;
  const { pieces, put } = placer(place, customs.mirror ? -1 : 1);
  const wide = room >= ROOMS[0];
  const tree = customs.tree;
  // without room for both, the tree stays: it is older
  const pavilion = wide || !tree ? customs.pavilion : null;
  const small = room < ROOMS[1];
  const slim = k => k === 'board' || k === 'speaker';
  // a pavilion leaves room for two of the large things, with a tree beside it for one
  let large = small ? 0 : !pavilion ? 3 : tree ? 1 : 2;
  const hall = customs.hall.filter(k => slim(k) || (wide || k !== 'exercise') && large-- > 0);
  const company = hall.reduce((sum, k) => sum + (slim(k) ? .5 : 1.3), pavilion ? 1.5 : 0);
  if (tree) {
    const [u, v] = pavilion ? [-3.7, -2.4] : small ? [0, -1] : [-1, -2];
    const crown = Math.min(pavilion ? 4.9 : 6.2, room - Math.hypot(u, v) + 1.2) * (.86 + .14 * tree.age);
    put('tree', u, v, 1, { ...tree, crown });
    if (tree.seat === 'ring') put('ring', u, v, 1.75, { basalt: customs.region === 'jeju' });
    if (tree.seat === 'platform') {
      put('platform', u + .3, v + 2.3, 1.45, { drying: company < 1.5, seed: hash(village.houses, Math.round(village.x), 31) });
      if (wide && customs.size > 1 && !pavilion && hall.length < 3) put('platform', u + 3, v + .6, 1.45, { seed: hash(village.houses, Math.round(village.z), 31), turn: 1.4 });
    }
  }
  if (pavilion) {
    const p = pavilionSize(pavilion, wide && !tree, small);
    put('pavilion', tree ? 3.8 : 0, tree ? -2.6 : small ? -1.1 : -2.6, Math.hypot(p.w, p.d) / 2, p);
  }
  for (const kind of hall) {
    const [u, v, r, turn] = SLOTS[kind];
    put(kind, u * room, v * room, r, { turn, islands: customs.region === 'jeju' });
  }
  return pieces;
}
