// Village exercise uses the same player hands and life activity as
// the town. Locations and machine types are estimated by the village plan.
import { visitor } from '../../lib/visitor.js';

const G = () => globalThis.__game;
const text = s => globalThis.__i18n?.tr?.(s) ?? s;
const providers = new WeakMap();
const LABELS = ['손잡이 잡고 옆구리 풀기', '허리 돌리기 운동', '어깨 돌리기 운동'];
const RANGE = 1.5;
const FRONT = 1.35;
const SECONDS = 6;

function at(m, across, height, front) {
  return { x: m.x + across * m.c + front * m.s, y: m.y + height, z: m.z - across * m.s + front * m.c };
}

// Stand only on the player's side of the machine. Do not walk through a
// post or turn the player around from the other machine's bay.
function distance(m, pos) {
  const dx = pos.x - m.x, dz = pos.z - m.z;
  const across = dx * m.c - dz * m.s, front = dx * m.s + dz * m.c;
  if (!(Math.abs(pos.y - m.y) <= .45) || Math.abs(across) > .78 || front < .8) return Infinity;
  return Math.hypot(across, front - .55);
}

function landing(env, m) {
  const p = at(m, 0, 0, FRONT);
  p.y = env.H(p.x, p.z);
  return Math.abs(p.y - m.y) <= .32 && env.free(p.x, p.z, .37) ? p : null;
}

function available(st) {
  return st?.mode === 'walk' && st.onGround && !st.bike && !st.metro && !st.stay && !st.home?.active;
}

// Same front rail, triangle and rim dimensions as leisure.js. These are
// exercises against the fixed grips. The pooled machine mesh never moves.
function motion(m) {
  if (m.kind === 2) {
    const grip = at(m, .36, 1.35, .16);
    return {
      name: 'use_at', grip, stand: at(m, 0, 0, .68), hand: 'shaft', arg: { k: 1 },
      move(_, t) {
        const a = t * Math.PI;
        const u = .36 * Math.cos(a);
        grip.x = m.x + u * m.c + .16 * m.s;
        grip.y = m.y + 1.35 + .36 * Math.sin(a);
        grip.z = m.z - u * m.s + .16 * m.c;
      },
    };
  }
  const plate = m.kind === 1;
  const width = plate ? .13 : .27, h = plate ? 1.2 : 1.38, z = plate ? .075 : .22;
  return {
    name: 'waist', grip: at(m, 0, h, z), stand: at(m, 0, 0, plate ? .5 : .77),
    points: { L: at(m, -width, h, z), R: at(m, width, h, z) },
    arg: { k: plate ? 1 : .58, lift: plate ? .16 : 0 },
  };
}

// A provider can outlive every scene. Keep its relay outside the workout
// closure so clearing read also releases the first environment and nearby list.
function relay(x, z, out) { this.read?.(x, z, out); }

export function createWorkout(env, nearby) {
  let provider, held, closed = false;
  const mounted = m => !closed && !env.signal?.aborted && nearby.includes(m) &&
    G()?.scene?.userData?.nature?.built?.get(m.key)?.coll === m.coll;

  async function exercise(m, owner, st) {
    const g = G(), hands = g?.hands;
    if (!owner() || !mounted(m) || !available(st) || st.seat || held || !hands?.do || hands.busy) return;
    if (!(distance(m, st.pos) <= RANGE) || !landing(env, m)) return;
    const action = motion(m);
    const valid = () => owner() && mounted(m) && available(st) && G()?.hands === hands &&
      Math.abs(st.pos.y - m.y) < .55 && Math.hypot(st.pos.x - m.x, st.pos.z - m.z) < 2.2;
    let walkingAway = false;
    const promise = hands.do(action.name, action.grip, {
      ...action, own: true, valid, mustFinish: true, hold: SECONDS, facing: m.yaw + Math.PI,
      walkAway() { walkingAway = true; },
      touch: () => g.toast?.(text('운동을 시작했어요. 걸으면 멈춰요.')),
    });
    if (!st.seat) return;
    const token = held = { hands, st, control: st.seat, valid };
    const completed = await promise;
    if (held !== token) return;
    held = null;
    // Movement may release the player inside the post's collision box.
    // Never reposition on removal, a scene change or another controller.
    if ((!completed && !walkingAway) || !valid() || st.seat || hands.busy ||
        Math.hypot(st.pos.x - action.stand.x, st.pos.z - action.stand.z) > .45) return;
    const exit = landing(env, m);
    if (!exit) return;
    st.pos.set(exit.x, exit.y, exit.z);
    // The normal workout also spends energy and hygiene. Use the game's
    // existing effect exactly once, after both the exercise and release.
    if (completed) {
      dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'fit', icon: '💪' } }));
      g.toast?.(text('운동을 마쳤어요.'));
    }
  }

  function near(x, z, out) {
    const g = G(), st = g?.st;
    if (held || !available(st) || st.seat || !g.hands?.do || g.hands.busy) return;
    let best, d = RANGE;
    for (const m of nearby) {
      const delta = distance(m, st.pos);
      if (delta <= d && mounted(m) && landing(env, m)) { best = m; d = delta; }
    }
    if (!best) return;
    const owner = visitor({ G, st, signal: env.signal });
    out.push({ kind: 'gym', icon: '💪', label: LABELS[best.kind], d, r: RANGE,
      x: best.x, y: best.y, z: best.z, run: () => exercise(best, owner, st) });
  }

  function stop() {
    if (held && (held.st.seat === held.control || !held.st.seat)) held.hands.stop();
  }
  return {
    update() {
      if (held && (!held.valid() || held.st.seat !== held.control)) stop();
      const interact = G()?.interact;
      if (closed || !interact?.register) return;
      let next = providers.get(interact);
      if (!next) {
        next = { near: relay };
        providers.set(interact, next);
        interact.register(next);
      }
      if (provider && provider !== next && provider.read === near) provider.read = null;
      provider = next;
      provider.read = near;
    },
    close() {
      closed = true;
      stop();
      if (provider?.read === near) provider.read = null;
      provider = null;
    },
  };
}
