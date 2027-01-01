// The moving rides of Everland and Caribbean Bay, made the way Magic Island was. The tracks and towers are landmark models; what moves is in
// everland.bin. Here the parts are put together: mesh, motion, riders, ticket, seat and sound.
// Anyone can get on (E) with a day ticket while a ride stands still. C changes between the rider's eyes and the view from outside.
import { atSeat } from '../visit.js';
import { crowd } from '../passengers.js';
import { createRideSound } from '../ride-mix.js';
import { FIXED } from './tours.js';
import { STILL } from './turns.js';
import { createPark } from './park.js';
import { createBook } from './heard.js';
import { createMesh } from './mesh.js';
import { createRiders } from './riders.js';
import { createTicket } from './ticket.js';
import { createSeat } from './seat.js';
import { opened } from './hours.js';
import { RIDES, KINDS } from './list.js';
import { readRide } from '../prepare.js';
const { hypot, min, max, ceil, abs } = Math;
const GLOW = 3; // how bright the bulbs are (estimate)
const FAR = 120, HEARD = 230; // metres: where rides move in coarser steps, and how far they are heard

export async function createEverland({ THREE, scene, assetUrl, signal, data }) {
  const g = () => globalThis.__game, tr = (s, o = {}) => globalThis.__i18n?.tr?.(s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m)) ?? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const say = (s, o) => g()?.toast?.(tr(s, o));
  const buf = data ?? await fetch(assetUrl('rides/everland/everland.bin'), { signal }).then(r => { if (!r.ok) throw new Error('rides ' + r.status); return r.arrayBuffer(); });
  if (signal?.aborted) return;
  const file = await readRide(buf, false);
  if (signal?.aborted) return;
  const { head } = file;
  const park = createPark(file.ways, head.feet), o = g().manifest.origin;
  // every model stands at the height of the ground under its anchor
  const world = Object.fromEntries(Object.entries(head.sites).map(([id, [lat, lon]]) => { const x = (lon - o.lon) * o.kx, z = (o.lat - lat) * o.kz; return [id, [x, g().heightAt(x, z), z]]; }));
  const [X, Y, Z] = world.everland, from = Object.fromEntries(Object.entries(world).map(([id, [x, y, z]]) => [id, [x - X, y - Y, z - Z]]));

  const shape = createMesh(THREE, file, from, [X, Y, Z]), { mesh } = shape; scene.add(mesh);
  for (const { name, at, p } of FIXED) shape.put(name, p.map((v, i) => v + from[at][i]), STILL);

  // ---- motion ----
  const Q = new THREE.Quaternion(), V = new THREE.Vector3(), own = {}; // own: runs started by the player's own power, { kind: seconds at the start }
  const clock = () => Date.now() / 1000, hour = () => { const h = g()?.clockH; return (typeof h === 'function' ? h() : h) ?? 14; };
  const now = kind => { if (own[kind] != null) { const t = clock() - own[kind], L = park.LENGTH[kind]; if (t < L) return t < 0 ? { on: false, t: 0, left: -t, own: true } : { on: true, t, left: L - t, own: true }; delete own[kind]; } return opened(hour()) ? park.stage(kind, clock()) : { on: false, t: 0, left: Infinity, shut: true }; };
  const seen = {}; // the parts that stand still are not worked out again
  const last = {}, posed = (kind, t) => (last[kind]?.t === t ? last[kind] : last[kind] = { t, all: park.pose(kind, t) }).all; // the riders of a ride share its pose
  let turn = 0;
  /** only: one ride. P: where the player stands; rides more than FAR metres away move on every third frame, in turn. */
  function pose(only, P) {
    turn++;
    for (const [i, kind] of (only ? [only] : KINDS).entries()) {
      if (P && (turn + i) % 3 && hypot(gateOf[kind].x - P.x, gateOf[kind].z - P.z) > FAR && player.ride?.kind !== kind) continue;
      const s = now(kind), spare = s.shut && kind.includes('#'), key = spare ? -1 : s.t; if (seen[kind] === key) continue; seen[kind] = key; const [x, y, z] = from[park.at[kind]], all = posed(kind, s.t);
      for (const name in all) { const { p, q } = all[name]; shape.put(name, [p[0] + x, p[1] + y, p[2] + z], q, spare); }
    }
  }
  /** Seat i of a ride in the world: its place and turning, the rider's front is +z. The same two objects every time. */
  function seat(kind, i, t = now(kind).t) { const { p, q } = park.seat(kind, i, t, posed(kind, t)), [x, y, z] = world[park.at[kind]]; return { p: V.set(p[0] + x, p[1] + y, p[2] + z), q: Q.set(...q) }; }
  const gates = RIDES.map(r => { const [x, y, z] = world[park.at[r.kinds[0]]], [a, b] = park.gate[r.name]; return { ...r, x: x + a, z: z + b, y: g().heightAt(x + a, z + b) }; }), gateOf = Object.fromEntries(gates.flatMap(r => r.kinds.map(k => [k, r])));

  const people = () => { const N = g()?.npc; return typeof N === 'function' ? N() : N; };
  const ticket = createTicket({ g, say, hour, people, signal });
  const riders = createRiders({ g, park, gates, gateOf, now, seat, mine: () => player.ride, hour, people });
  const player = createSeat({ THREE, g, say, park, gateOf, ticket, riders, now, start: kind => { own[kind] = clock() + 5; }, pose, seat, signal });

  // ---- what is heard ----
  const ear = new THREE.Vector3(), ground = kind => world[park.at[kind]][1];
  const sound = createRideSound({ url: assetUrl, X, Y, Z, at: {}, book: createBook(park), base: ground, now, crowd: () => crowd(hour()) * .8, riders: riders.chosen, mine: () => player.ride?.kind ?? null, room: () => !!g()?.home?.room,
    far: P => max(0, min(...gates.map(r => hypot(r.x - P.x, r.z - P.z))) - 20), kinds: () => KINDS.filter(k => player.ride?.kind === k || hypot(gateOf[k].x - ear.x, gateOf[k].z - ear.z) < HEARD),
    ways: Object.fromEntries(KINDS.map(k => [k, t => { const [x, , z] = from[park.at[k]], { p } = park.seat(k, 0, t); return [p[0] + x, p[1], p[2] + z]; }])) });
  function hear(dt) { const c = g()?.camera; if (!c) return; const e = c.matrixWorld.elements; ear.setFromMatrixPosition(c.matrixWorld); sound.update(dt, ear, [e[0], e[2]], player.ride?.inside); }

  // ---- what the E key offers ----
  function near(x, z, out) {
    const st = g()?.st; if (!mesh.visible || player.ride || st.mode !== 'walk' || st.seat) return;
    for (const R of gates) {
      const d = hypot(x - R.x, z - R.z); if (d > R.r || abs(st.pos.y - R.y) > 9) continue;
      const [kind, s] = R.kinds.map(k => [k, now(k)]).sort((p, q) => p[1].on - q[1].on || p[1].left - q[1].left)[0], r = tr(R.name), label = s.shut ? tr('{r} 권능으로 한 번 돌리기', { r }) : s.on ? tr('{r} {n}초 뒤 탑승', { r, n: ceil(s.left / 5) * 5 }) : tr('{r} 타기', { r });
      out.push({ kind: 'ride', x: R.x, z: R.z, d: d / 4, r: R.r, icon: R.icon || (R.bay ? '🌊' : '🎢'), name: r, label: s.on || ticket.has() ? label : label + ' (' + tr('종합이용권 {n}원', { n: ticket.price().toLocaleString() }) + ')', run: ticket.offer(() => player.board(kind, () => hypot(st.pos.x - R.x, st.pos.z - R.z) <= R.r && abs(st.pos.y - R.y) <= 9)) });
    }
  }
  return {
    park, mesh, sound, gates, riders, player, now, own, seat, pose, near, world,
    update(dt, P, tod, close) {
      mesh.visible = !!close; if (!close) { riders.clear(); player.leave(); hear(dt); return; }
      const lit = g()?.streetlights?.glow || 0; shape.light(opened(hour()) || player.ride ? GLOW * lit * lit : 0);
      if (!player.ride) pose(null, P); if (P) riders.update(dt, P); hear(dt); if (player.ride && !atSeat(g().st, player.ride)) player.leave();
    },
    dispose() { mesh.visible = false; player.leave(); sound.dispose(); riders.clear(); shape.dispose(); },
  };
}
