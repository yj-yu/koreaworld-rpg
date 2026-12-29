// Read only finished seats. Wooden platforms share the front edge with
// the seated villagers. Stone caps face away from the trunk.
import { visitor } from '../../lib/visitor.js';
import { mats, peppers } from './season.js';

const providers = new WeakMap();
const G = () => globalThis.__game;
const EDGE = .75;
const RANGE = 1.65;

export function detach(data) {
  const p = data.provider;
  if (p?.data === data) p.data = p.env = null;
  data.provider = null;
}

export function attach(data, env) {
  const interact = G()?.interact;
  if (env.signal?.aborted || !interact?.register) return detach(data);
  let p = providers.get(interact);
  if (!p) {
    p = { near, scan:0 };
    providers.set(interact, p);
    interact.register(p);
  }
  p.scan++;
  if (data.provider === p && p.data === data && p.env === env) return;
  if (data.provider !== p) detach(data);
  data.provider = p;
  p.data = data;
  p.env = env;
}

function open(env, b, side, checked) {
  const built = G()?.scene?.userData?.nature?.built;
  if (built?.get(b.key)?.coll !== b.coll || env.signal?.aborted) return false;
  if (b.radius) return checked || landing(env, b, side);
  return !env.villageOccupied?.(b.crew)
    && (!b.drying || !peppers(env.day, env.hour)) && b.mat === mats(env.day);
}

// The ring is a ten-sided cap over six square collision blocks. The two
// faces along +/-z have the most space between blocks. A seat at r-.17
// is on the stone; the controller stands .34 m farther out when leaving.
function landing(env, b, side) {
  const z = b.z + side * (b.radius - .17 + .34);
  const game = G();
  const n = (typeof game.npc === 'function' ? game.npc() : game.npc)?.nearest;
  if (n && Math.hypot(n.x - b.x, n.z - z) < .85) return false;
  // While seated, recheck only when the country scene updates (2 Hz).
  // Check both sides of the footing before the controller moves the player.
  for (const dx of [-.22, 0, .22]) {
    if (!(Math.abs(env.H(b.x + dx, z) - b.y) < .16)) return false;
  }
  return env.free(b.x, z, .32);
}

function distance(pos, b, seated, side) {
  const x = pos.x - b.x, z = pos.z - b.z;
  if (b.radius) {
    const front = z * side, seat = b.radius - .17;
    if (!(Math.abs(x) <= .4 && Math.abs(pos.y - b.y) < .35 &&
        front >= (seated ? seat - .05 : b.radius + .14))) return Infinity;
    return Math.hypot(x, front - seat);
  }
  if (!(Math.abs(x) < 3 && Math.abs(z) < 3 && Math.abs(pos.y - b.y) < .55)) return Infinity;
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  const across = x * c - z * s, front = x * s + z * c;
  // The shared seat controller stands .34 m in front of the seat, so
  // the landing is beyond the .90 m edge. Never approach through the tree.
  if (front < (seated ? EDGE - .05 : .92) || Math.abs(across) > .95) return Infinity;
  return Math.hypot(across, front - EDGE);
}

function near(x, z, out) {
  const { data, env } = this;
  if (!data) return;
  const st = G()?.st;
  if (!st?.pos || st.mode !== 'walk' || st.seat || st.metro || st.stay) return;
  let best, facing, d = RANGE;
  for (const seats of data.nearby) for (const b of seats) {
    if (b.radius && (st.bike || st.home?.active)) continue;
    const side = st.pos.z < b.z ? -1 : 1;
    const delta = distance(st.pos, b, false, side);
    if (delta <= d && open(env, b, side, false)) { best = b; d = delta; facing = side; }
  }
  if (!best) {
    if (data.boards?.length) data.offerBoard?.(this, x, z, out);
    return;
  }
  const current = visitor({ G, st, signal: env.signal });
  const { y, mat, radius } = best;
  const yaw = radius ? (facing > 0 ? 0 : Math.PI) : best.yaw;
  const edge = radius ? radius - .17 : EDGE;
  let checkedAt = this.scan;
  out.push({
    kind: 'seat', x: best.x + Math.sin(yaw) * edge, z: best.z + Math.cos(yaw) * edge, y,
    yaw, d, r: RANGE, seatHeight: radius ? .46 : mat ? .44 : .42,
    label: radius ? '앉아서 쉬기' : '평상에 앉기', icon: '🪑',
    seatReady: seated => {
      if (this.data !== data || !current() || st.mode !== 'walk' || st.stay ||
          radius && (st.bike || st.home?.active) || !(distance(st.pos,best,seated,facing) <= RANGE)) return false;
      if (!open(env, best, facing, seated && checkedAt === this.scan)) return false;
      checkedAt = this.scan;
      return true;
    },
  });
}
