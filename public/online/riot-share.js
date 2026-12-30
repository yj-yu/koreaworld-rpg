// The police riot bus of another player and the officers round them (함께하기, univ-online.js; the bus itself: traffic-ext/riot-bus.js).
// Every device makes its own police. The device whose player is wanted tells the channel, in one look token, where its bus is, which
// officers are outside and what they stand round. The others move one of their own reserve buses there and walk the same officers.
//   write(share), read(token, near)   share: { bus: [x, z, yaw] | null, door 0..2, few, at: [x, z], here: bits, down: [slot, slot] }, metres of the world
//   createRiotShare().hear(e, token, now) / .frame(dt, now, find)   what the others draw
// Not sent: blows, their faces and the exact step of each officer. Places are worked out again here, so somebody may stand a little differently.
import { loadPerson, releaseCitizen, keepDoing, riotWear } from '../npc/citizen-double.js';
import { ringOf } from '../traffic-ext/riot-bus.js';
import { busGate, createGate } from '../carjack/door-spot.js';

const { sin, cos, atan2, hypot, min, max, abs, round, exp, PI } = Math;
export const TOKEN = /^r[0-9a-z]{15}$/, SLOTS = 20;
const WIDE = 640, FINE = .25, TURNS = 128, ROOM = 64, HALF = .5;                 // the bus within 640 m, the middle of the ring within 64 m
const LOST = 7000, RUN = 4.6, WALK = 1.8, SEE = 420, PART = [4, 2, WIDE / FINE, WIDE / FINE, TURNS, ROOM / HALF, ROOM / HALF, 2 ** SLOTS, SLOTS + 1, SLOTS + 1];
const wrap = (v, size, step) => round(((v % size) + size) % size / step) % (size / step), near = (v, size, at) => v + round((at - v) / size) * size;

export function write(q) {
  const [bx, bz, yaw] = q.bus || [0, 0, 0], v = [q.bus ? 1 + q.door : 0, q.few ? 1 : 0, wrap(bx, WIDE, FINE), wrap(bz, WIDE, FINE), wrap(yaw, 2 * PI, 2 * PI / TURNS), wrap(q.at[0], ROOM, HALF), wrap(q.at[1], ROOM, HALF), q.here, (q.down[0] ?? -1) + 1, (q.down[1] ?? -1) + 1];
  return 'r' + v.reduce((n, a, i) => n * BigInt(PART[i]) + BigInt(a), 0n).toString(36).padStart(15, '0');
}
/** at: where the player who sent it is */
export function read(token, [px, pz]) {
  if (!TOKEN.test(token || '')) return null;
  let n = 0n; for (const c of token.slice(1)) n = n * 36n + BigInt(parseInt(c, 36));
  const v = []; for (let i = PART.length; i--;) { v[i] = Number(n % BigInt(PART[i])); n /= BigInt(PART[i]); } if (n) return null;
  return { bus: v[0] ? [near(v[2] * FINE, WIDE, px), near(v[3] * FINE, WIDE, pz), v[4] / TURNS * 2 * PI] : null, door: max(0, v[0] - 1), few: !!v[1], at: [near(v[5] * HALF, ROOM, px), near(v[6] * HALF, ROOM, pz)], here: v[7], down: [v[8] - 1, v[9] - 1].filter(i => i >= 0) };
}
/** The third place of the look while both an ordinary crew and the riot bus are to be told: the bus once in two seconds */
export const turn = now => now % 2000 < 700;

export function createRiotShare({ THREE, scene, seen = () => {}, load = loadPerson, drop = releaseCitizen, G = () => globalThis.__game }) {
  const all = new Map(), D = () => G()?.traffic?.dispatch, few = () => !!(D()?.lowSpec || G()?.mobile?.enabled);
  const gone = m => { m.o.removeFromParent(); drop(m.n); };
  function unbus(s) { s.door?.shut(); s.root?.removeFromParent(); s.car?.free(); s.car = null; s.open = 0; }
  function off(e) { const s = all.get(e.id); if (!s) return; for (const m of s.list.values()) gone(m); unbus(s); all.delete(e.id); }
  function hear(e, token, now) {
    let s = all.get(e.id); const q = read(token, [e.tx, e.tz]); if (!q) return;
    if (!s) all.set(e.id, s = { e, list: new Map(), car: null, open: 0, wait: 0, at: 0 });
    if (s.q && token === s.token) { s.at = now; return; }
    s.gap = min(4, max(.6, (now - s.at) / 1000)); s.at = now; s.token = token; s.q = q;
  }
  const doorOf = (s, out) => { const [x, z, yaw] = s.now || s.q.bus, g = s.gate, a = -out - 1.3; return [x + sin(yaw) * g.z + cos(yaw) * a, z + cos(yaw) * g.z - sin(yaw) * a]; };
  function make(s, i, x, z) {
    const o = new THREE.Group(), n = { o, keep: true, own: true, pose: { gesture: 'none', yaw: 0 } }; o.name = 'mp-riot'; o.visible = false; scene.add(o);
    load(n, look => riotWear(look, 'riot-' + i % 10)).then(() => { if (!n.d) return; seen(o); o.visible = true; if (n.d.body) n.d.body.least = 2; });
    return { n, o, i, x, z, y: s.e.ty, yaw: 0, v: 0, arg: { k: 0 }, late: 0 };
  }
  function bus(s, dt) {
    const T = D(), want = s.q.bus, P = G()?.st?.pos; if (!want || !P || hypot(want[0] - P.x, want[1] - P.z) > SEE) { unbus(s); s.now = null; return; }
    if (s.car && !s.car.alive()) unbus(s);
    if (!s.car) { if ((s.wait -= dt) > 0) return; s.wait = .5; s.now = [...want]; s.car = T?.puppet?.('policecoach', want[0], want[1]) || null; if (!s.car) return; s.y = T.surf(want[0], want[1], s.e.ty); s.gate = busGate(s.car.ag); }
    const N = s.now, d = hypot(want[0] - N[0], want[1] - N[1]), jump = d > 90, v = jump || d < .1 ? 0 : s.speed = max(d / s.gap, min(s.speed || 0, 1)), k = jump ? 1 : min(1, v * dt / max(d, 1e-6));
    N[0] += (want[0] - N[0]) * k; N[1] += (want[1] - N[1]) * k; N[2] += atan2(sin(want[2] - N[2]), cos(want[2] - N[2])) * (jump ? 1 : min(1, dt * 2.5)); s.y = T.surf(N[0], N[1], s.y);
    s.car.move(N[0], s.y, N[1], N[2], v);
    s.open = max(0, min(1, s.open + (s.q.door && d < 1 ? dt : -dt) / .8));
    if (s.open > 0) { s.door ||= createGate(THREE); s.root ||= new THREE.Group(); s.root.position.set(N[0], s.y, N[1]); s.root.rotation.set(0, N[2] + PI, 0); if (!s.root.parent) scene.add(s.root); s.door.set(s.gate, s.open, { root: s.root }); } else if (s.root?.parent) { s.door.shut(); s.root.removeFromParent(); }
  }
  function people(s, dt) {
    const { q, list } = s, n = q.few ? 8 : SLOTS, [cx, cz] = q.at, by = s.car ? s.now : q.bus, ring = ringOf(n, by ? atan2(by[0] - cx, by[1] - cz) : 0), most = few() ? 8 : SLOTS, T = D();
    const P = G()?.st?.pos, close = P && hypot(cx - P.x, cz - P.z) < 160;
    for (let i = 0; i < n; i++) {
      const on = close && q.here >> i & 1; let m = list.get(i);
      if (on && !m && list.size < most) { const r = ring[i], a = s.car && q.door === 1 && s.open > .5 ? doorOf(s, -.6) : [cx + sin(r[0]) * r[1], cz + cos(r[0]) * r[1]]; list.set(i, m = make(s, i, ...a)); }
      if (!on && m) { m.late += dt; const a = s.car && close ? doorOf(s, -.5) : null; if (!a || m.late > 5 || hypot(a[0] - m.x, a[1] - m.z) < .5) { gone(m); list.delete(i); continue; } m.to = a; } else if (m) m.late = 0;
      if (!m) continue;
      const [a, r, shield] = ring[i], lies = q.down.includes(i), back = q.door === 2 && s.car;
      if (on) { const w = back ? doorOf(s, .8 + .75 * (i % 2)) : null; m.to = back ? [w[0] - sin(s.now[2]) * .5 * i, w[1] - cos(s.now[2]) * .5 * i] : [cx + sin(a) * r, cz + cos(a) * r]; }
      const dx = m.to[0] - m.x, dz = m.to[1] - m.z, d = hypot(dx, dz), want = lies || d < (m.v > .1 ? .08 : .35) ? 0 : min(back ? WALK : RUN, .5 + d * 1.7); m.v += (want - m.v) * (1 - exp(-dt * 8)); if (!want && m.v < .05) m.v = 0;
      if (d > 1e-4) { const go = min(d, m.v * dt); m.x += dx / d * go; m.z += dz / d * go; } if (m.v > .1 && !m.late) T?.shove?.(m, .28);
      const look = m.v > .5 && d > .5 ? atan2(dx, dz) : back ? s.now[2] : atan2(cx - m.x, cz - m.z); if (!lies) m.yaw += atan2(sin(look - m.yaw), cos(look - m.yaw)) * min(1, dt * 8);
      m.y = T?.surf?.(m.x, m.z, m.y) ?? m.y; m.o.position.set(m.x, m.y, m.z); m.o.rotation.y = m.yaw; if (!m.n.d) continue;
      m.arg.k += ((m.v < .1 && !back ? 1 : 0) - m.arg.k) * min(1, dt * 7);
      if (lies) keepDoing(m.n, 'knocked_down', {}); else if (shield) keepDoing(m.n, 'shield_up', { side: 'L', arg: m.arg }); else keepDoing(m.n, m.v < .1 && !back && i % 2 ? 'baton_ready' : null, {});
      m.n.pose.yaw = m.yaw; m.n.d.step(dt, m.v > .15 ? m.v : 0, undefined, m.n.pose);
    }
  }
  return {
    hear, off, all,
    frame(dt, now) { for (const s of [...all.values()]) { if ((s.e.heardAt ?? now) - s.at > LOST || s.e.room) { off(s.e); continue; } bus(s, dt); people(s, dt); } },
    dispose() { for (const s of [...all.values()]) off(s.e); },
  };
}
