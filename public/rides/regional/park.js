// Nearby parks share the island timetable, the Everland seat, ticket, and one moving mesh.
// The common loader owns E-key registration and cancels this visit when the player leaves.
import { createMesh } from '../everland/mesh.js';
import { createSeat } from '../everland/seat.js';
import { createPass, atSeat } from '../visit.js';
import { about, add, spin, mul, STILL } from '../everland/turns.js';
import { STAY, opened } from '../cycle.js';

const { hypot, ceil, abs, max, min } = Math;
const clock = () => Date.now() / 1000;
const tr = (s, o = {}) => (globalThis.__i18n?.tr?.(s) ?? s).replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);

export function stage({ T, stay = STAY, phase }, seconds) {
  const D = T + stay, u = ((seconds + phase) % D + D) % D;
  return u < stay ? { on: false, t: 0, left: stay - u } : { on: true, t: u - stay, left: D - u };
}

// A solid footing for the whole sweep, with the E-key landing outside of it.
// Stand on the highest point under the deck, even as finer terrain arrives.
function footing(site, heightAt) {
  const { x, z, turn, deck: [w, d] } = site, pts = [], xs = [], zs = [];
  let y = heightAt(x, z);
  for (const [a, b] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
    const [u, , v] = spin(turn, [a * w / 2, 0, b * d / 2]);
    xs.push(x + u); zs.push(z + v); pts.push(x + u, z + v);
    y = max(y, heightAt(x + u, z + v), heightAt(x + u * .5, z + v * .5));
  }
  for (let i = 0; i < 4; i++) y = max(y, heightAt((xs[i] + xs[(i + 1) % 4]) / 2, (zs[i] + zs[(i + 1) % 4]) / 2));
  site.y = y + .12;
  return { pts, x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), low: y - 5, top: y + 3 };
}

export async function createRegional({ THREE, scene, signal, assetUrl }, rides, id, fare, build, storage, open = opened) {
  signal?.throwIfAborted();
  const file = await build();
  // The shared worker can finish a job in flight. Retire its arrays without allocating GPU resources.
  signal?.throwIfAborted();
  const G = globalThis.__game, g = () => G, o = G.manifest.origin;
  const hour = () => (typeof G.clockH === 'function' ? G.clockH() : G.clockH) ?? 14;
  const say = (s, args) => G.toast?.(tr(s, args)), people = () => typeof G.npc === 'function' ? G.npc() : G.npc;
  const ground = (x, z) => G.streamer?.terrainHeightAt?.(x, z) ?? G.heightAt(x, z);
  const surface = (x, z) => G.surfaceAt?.(x, z) ?? ground(x, z);
  const sites = rides.map((ride, i) => {
    const [lat, lon] = ride.at, x = (lon - o.lon) * o.kx, z = (o.lat - lat) * o.kz, turn = about(ride.yaw || 0);
    const [a, , b] = spin(turn, [ride.gate[0], 0, ride.gate[1]]);
    const gate = { kind: ride.kind, x: x + a, z: z + b, r: ride.reach ?? 2.1 };
    return { ...ride, x, z, y: ground(x, z), turn, gate, phase: i * 37 };
  });
  const by = Object.fromEntries(sites.map(r => [r.kind, r]));
  const gates = sites.map(r => r.gate), gateOf = Object.fromEntries(gates.map(k => [k.kind, k]));
  const park = { LENGTH: Object.fromEntries(sites.map(r => [r.kind, r.T])), seats: Object.fromEntries(sites.map(r => [r.kind, r.seats])), isWay: k => !!by[k].way };
  const art = sites.filter(r => !r.hero), placed = sites.filter(r => r.hero || r.track);
  const { x: X, y: Y, z: Z } = art[0];
  const from = Object.fromEntries(art.map(r => [r.kind, [r.x - X, r.y - Y, r.z - Z]]));
  const shape = createMesh(THREE, file, from, [X, Y, Z]), { mesh } = shape;
  mesh.name = id + '-rides';
  const ticket = createPass({ g, say, hour, people, signal, storage, fare });
  let disposed = false, active = false, busy = false, survey = 0, solids = [], coll = null;

  // A run started after closing stays on the player's own clock until the return.
  function now(kind) {
    const r = by[kind], seconds = clock();
    if (r.start != null) {
      const t = seconds - r.start;
      if (t < r.T) return { on: t >= 0, t: max(0, t), left: t < 0 ? -t : r.T - t, own: true };
      r.start = null;
    }
    return open(hour()) ? stage(r, seconds) : { on: false, t: 0, left: Infinity, shut: true };
  }
  function unlink(r) {
    if (r.mount) { r.mount.restore(); r.mount = null; }
    if (r.node && r.node.parkStep === r.step) delete r.node.parkStep;
    r.node = r.step = r.drop = null;
  }
  function link(r) {
    if (r.track) {
      // A coaster follows the existing track only after its landmark is ready.
      // nearObj is optional. Accessing nearGroup here would create a missing group.
      const root = r.entry?.nearObj;
      if (r.mount && r.mount.mesh.parent !== root) unlink(r);
      if (root && !r.mount) r.mount = r.attach(root);
      if (root) r.y = root.position.y;
      return;
    }
    const node = r.entry?.carriage;
    if (node === r.node) return;
    unlink(r);
    if (node) {
      r.node = node;
      node.parkStep = r.step = dropHeight => {
        r.drop = dropHeight;
        r.drive(node, now(r.kind).t, dropHeight);
      };
    }
  }
  // A regional overview can differ from the local grid by tens of metres.
  // A ready grid can itself be replaced. Let landmarks realign their own geometry
  // and footprints first, even for a non-kr entry that already used an interim tile.
  function grounded(r) {
    const S = G.streamer;
    if (!S?.groundReady) return true;
    if (!S.groundReady(r.x, r.z) || !S.groundReady(r.gate.x, r.gate.z)) return false;
    const e = r.entry;
    if (!e?.nearObj || abs(e.nearObj.position.y - (e.yOff || 0) - ground(r.x, r.z)) < .25) return true;
    if (r.track && e.demSynced) e.demSynced = false;
    return false;
  }
  function refresh() {
    const next = [];
    for (const r of sites) {
      if (!r.entry && (r.hero || r.track)) r.entry = G.landmarks?.entries?.find?.(e => e.id === (r.hero || r.track));
      r.wait = !grounded(r);
      if (r.hero || r.track) {
        if (r.wait) unlink(r);
        else link(r);
      } else if (!r.wait && r.deck) next.push(footing(r, ground));
      r.gate.y = surface(r.gate.x, r.gate.z);
    }
    const owner = G.streamer?.collider ?? G.coll;
    if (coll !== owner || next.length !== solids.length || next.some((s, i) => s.top !== solids[i].top || s.x0 !== solids[i].x0)) {
      if (solids.length) coll?.removeExtra?.(solids);
      coll = owner; solids = next; if (solids.length) coll?.addExtra?.(solids);
    }
  }
  const ready = r => !r.wait && (r.track ? !!(r.mount && r.mount.mesh.parent === r.entry?.nearObj) :
    !r.hero || !!(r.drop && r.node && r.node === r.entry?.carriage));
  const visible = r => G === globalThis.__game && !disposed && !signal?.aborted && active && ready(r);
  function pose(only) {
    for (const r of sites) {
      if (only && r.kind !== only) continue;
      if (r.hero) {
        if (ready(r)) r.step(r.drop);
        continue;
      }
      if (!ready(r)) {
        if (!r.hidden) {
          if (!r.track) shape.put(r.kind, [0,-200,0], STILL, true);
          for (const name in r.parts || r.pose({ on: true, t: 0 })) shape.put(name, [0,-200,0], STILL, true);
          r.hidden = true; r.lastY = null;
        }
        continue;
      }
      if (r.track) r.y = r.entry.nearObj.position.y;
      const s = now(r.kind);
      // Leave the closed mesh alone until the ground or the clock changes.
      if (!only && r.parts && r.lastY === r.y && (s.shut && r.shut || s.on && r.t === s.t)) continue;
      r.lastY = r.y; r.shut = s.shut; r.t = s.t;
      const base = [r.x - X, r.y - Y, r.z - Z];
      r.hidden = false;
      if (!r.track) shape.put(r.kind, base, r.turn);
      r.parts = r.pose(s);
      for (const name in r.parts) {
        const part = r.parts[name];
        shape.put(name, add(base, spin(r.turn, part.p)), mul(r.turn, part.q));
      }
    }
  }
  const P = new THREE.Vector3(), Q = new THREE.Quaternion();
  function seat(kind, i) {
    const r = by[kind], s = r.seats[i];
    if (r.hero) {
      const root = r.entry.nearGroup;
      P.set(...s.p).applyQuaternion(r.node.quaternion).add(r.node.position);
      P.multiply(root.scale).applyQuaternion(root.quaternion).add(root.position);
      Q.set(...s.q).premultiply(r.node.quaternion).premultiply(root.quaternion);
    } else {
      const frame = r.parts[s.part];
      P.set(...spin(r.turn, add(frame.p, spin(frame.q, s.p))));
      P.x += r.x; P.y += r.y; P.z += r.z;
      Q.set(...mul(r.turn, mul(frame.q, s.q || STILL)));
    }
    return { p: P, q: Q };
  }
  const player = createSeat({ THREE, g, say, park, gateOf, ticket, signal, now, pose, seat, landing: surface,
    riders: { taken: () => false }, start: k => { by[k].start = clock() + 5; } });
  function atGate(r, x, z) {
    const { st } = G, k = r.gate;
    return visible(r) && st.mode === 'walk' && !player.ride && !st.seat && st.onGround !== false &&
      abs(st.pos.y - k.y) < 1.5 && hypot(x - k.x, z - k.z) <= k.r && grounded(r);
  }
  async function board(r) {
    // The terrain can change between a prompt and its wallet reply, before refresh().
    const check = () => atGate(r, G.st.pos.x, G.st.pos.z) &&
      abs(surface(r.gate.x, r.gate.z) - r.gate.y) < .25;
    if (busy || !check()) return;
    const s = now(r.kind);
    if (s.on) return say('운행 중이에요. {n}초 뒤에 탈 수 있어요.', { n: ceil(s.left) });
    busy = true;
    try {
      await player.board(r.kind, () => check() && !now(r.kind).on);
    } finally { busy = false; }
  }
  function near(x, z, out) {
    for (const r of sites) {
      if (!atGate(r, x, z)) continue;
      const { x: a, z: b, r: reach } = r.gate, name = tr(r.name), s = now(r.kind);
      let label = s.shut ? tr('{r} 권능으로 한 번 돌리기', { r: name }) :
        s.on ? tr('{r} {n}초 뒤 탑승', { r: name, n: ceil(s.left / 5) * 5 }) : tr('{r} 타기', { r: name });
      if (!s.on && !ticket.has()) label += ' (' + tr('종합이용권 {n}원', { n: ticket.price().toLocaleString() }) + ')';
      out.push({ kind: 'ride', x: a, z: b, d: hypot(x-a, z-b) / 4, r: reach, icon: r.icon || '🎢', name, label, run: ticket.offer(() => board(r)) });
    }
  }
  // The camera may be outside the park. Do not import the mixer or fetch audio until audible.
  const drives = art.filter(r => r.motor);
  let sound, loading, createDrive;
  function hear(dt) {
    const e = G.camera?.matrixWorld?.elements;
    const ride = e && globalThis.__koopSfx?.on && !G.home?.room && drives.find(r => ready(r) && !r.shut &&
      (e[12] - r.x) ** 2 + (e[13] - r.y - 2) ** 2 + (e[14] - r.z) ** 2 < (sound?.ride === r ? 70 : 64) ** 2);
    if (sound && sound.ride !== ride) { sound.dispose(); sound = null; }
    if (!ride) return;
    if (!createDrive) {
      loading ||= import('./drive.js').then(m => { createDrive = m.createDrive; }, e => console.warn('[ride sound]', e));
      return;
    }
    sound ||= createDrive(ride, assetUrl, now, player);
    sound.update(dt, e);
  }
  function stop() {
    sound?.dispose(); sound = null;
    active = mesh.visible = false; player.leave();
    for (const r of placed) unlink(r);
    if (solids.length) coll?.removeExtra?.(solids);
    solids = []; coll = null;
  }
  scene.add(mesh);
  return {
    mesh, gates, player, now, pose, seat, near, ticket, sites,
    update(dt, pos, tod, close) {
      if (disposed || signal?.aborted || !close) { if (active) stop(); return; }
      if (!active || (survey -= dt) <= 0) { refresh(); survey = .55; }
      active = true; mesh.visible = art.some(ready);
      if (player.ride && (!atSeat(G.st, player.ride) || !ready(by[player.ride.kind]))) player.leave();
      if (!player.ride) pose();
      hear(dt);
      shape.light(open(hour()) || player.ride ? 3 * (G.streetlights?.glow || 0) ** 2 : 0);
    },
    dispose() { if (disposed) return; disposed = true; stop(); shape.dispose(); },
  };
}
