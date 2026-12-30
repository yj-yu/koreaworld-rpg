// A bench of the map: sit down on the free place that is nearest, look round, get up again with the walking keys, E or Escape. The clock of the game goes on meanwhile.
import { local, world } from '../school/course-map.js';

const SEAT = .44;        // public/grounds/points/seats.js
const PLACE = .6;        // metres of seat for one
const OUT = .55;         // metres before the seat at which one stands up
const REST = 45;         // seconds after which one feels rested
const POSES = [
  { doing: 'hands_lap', label: '다리 꼬기' }, { doing: 'cross_leg', label: '몸 숙이기' }, { doing: 'lean_knees', label: '바로 앉기' },
];

/** Where one sits on it: { x, z, yaw, out: the place before it } */
export function seatOf(site, x, z) {
  if (site.kind === 'round') {
    const a = Math.atan2(x - site.x, z - site.z);
    const r = site.wide / 2 - .22;
    const at = q => [site.x + Math.sin(a) * q, site.z + Math.cos(a) * q];
    const [sx, sz] = at(r);
    return { x: sx, z: sz, yaw: a, out: at(r + OUT) };
  }
  const [u, v] = local(site, x, z);
  const half = Math.max(0, site.wide / 2 - PLACE / 2);
  const n = Math.max(1, Math.floor(site.wide / PLACE));
  const i = n < 2 ? 0 : Math.max(0, Math.min(n - 1, Math.round((u + half) / (2 * half) * (n - 1))));
  const su = n < 2 ? 0 : -half + 2 * half * i / (n - 1);
  // a bench with a back is used from the front, any other one from the side on which one stands
  const e = site.kind === 'bench' || v >= 0 ? 1 : -1;
  const deep = site.kind === 'block' ? Math.max(0, site.deep / 2 - .22) : .02;
  const [sx, sz] = world(site, su, e * deep);
  return { x: sx, z: sz, yaw: site.yaw + (e > 0 ? 0 : Math.PI), out: world(site, su, e * (deep + .2 + OUT)) };
}

export function create(K) {
  function start(site, seat) {
    const H = K.G().heightAt;
    const half = site.wide / 2;
    const foot = Math.max(...[[-half, 0], [half, 0], [0, .2], [0, -.2]].map(([u, v]) => H(...world(site, u, v))));
    let n = 0;
    let rested = false;
    const change = () => {
      n = (n + 1) % POSES.length;
      Object.assign(K.act.body, { do: POSES[n].doing, fresh: true });
      tools();
    };
    const tools = () => K.tools([{ id: 'pose', icon: '🪑', label: POSES[n].label, key: 'Q', run: change }]);
    const ok = K.begin({
      icon: '🧍', stop: '일어서기', seat: { sit: SEAT, doing: POSES[0].doing, free: .8 },
      step(dt, o) {
        [o.x, o.y, o.z, o.yaw] = [seat.x, foot, seat.z, seat.yaw];
        if (!rested && this.t > REST) {
          rested = true;
          K.say('🪑 잠시 쉬니 몸이 가벼워졌습니다');
          K.fun('🪑', 'shelter', .6);
        }
      },
      end: () => ({ x: seat.out[0], z: seat.out[1] }),
    });
    if (!ok) return;
    tools();
    K.look(seat.yaw, .12);
  }

  return {
    near(x, z, items, offer) {
      for (const site of items) {
        // something else of the game may stand there: then the bench was not built
        const seat = seatOf(site, x, z);
        if (built(K, site)) offer(seat.x, seat.z, 1.5, '🪑', '앉아서 쉬기', () => start(site, seat));
      }
    },
  };
}

/** Whether a thing of the points stands: its solid is in the way of walkers */
export function built(K, site) {
  const c = K.G().streamer?.collider;
  if (!c?.extra) return true;
  return c.extra.some(e => e.x0 <= site.x + .3 && e.x1 >= site.x - .3 && e.z0 <= site.z + .3 && e.z1 >= site.z - .3);
}
