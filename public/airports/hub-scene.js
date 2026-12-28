// Joins a big terminal to the airport around it: builds the inside when somebody comes near its doors, hides the building seen
// from outside while they are in it, and moves the walk-in bridge, cabin and aircraft to the gate that is in use.
import { buildHub } from './hub-build.js';
import { hubs as hubWalk, ground } from './hub-walk.js';
import { hubOf, upcoming, atGate } from './hub-flights.js';
import { hubUi, placeName } from './hub-ui.js';
import { hubMap } from './hub-map.js';
import { gateDisplays } from './displays.js';
import { local, point } from './layout.js';
import { UPPER } from './hubs.js';
import { timetable } from './service.js';
import { elbow, jetZ, sill } from './boarding.js';
const NEAR = 170, FAR = 900;

/** A coarse copy of the parked aircraft for the far gates: corners within the same cell become one. */
function coarse(T, g, cell = 1.3) {
  const p = g.attributes.position, c = g.attributes.color, index = g.index.array, at = new Map(), of = [], sum = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / cell)).join(); let n = at.get(key); if (n == null) { at.set(key, n = sum.length); sum.push([0, 0, 0, 0, 0, 0, 0]); }
    const s = sum[of[i] = n]; s[0] += p.getX(i); s[1] += p.getY(i); s[2] += p.getZ(i); s[3] += c.getX(i); s[4] += c.getY(i); s[5] += c.getZ(i); s[6]++;
  }
  const out = [], seen = new Set();
  for (let i = 0; i < index.length; i += 3) { const [a, b, d] = [of[index[i]], of[index[i + 1]], of[index[i + 2]]], key = [a, b, d].sort((x, y) => x - y).join(); if (a !== b && b !== d && a !== d && !seen.has(key)) { seen.add(key); out.push(a, b, d); } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(sum.flatMap(s => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3)); b.setAttribute('color', new T.Float32BufferAttribute(sum.flatMap(s => [s[3] / s[6], s[4] / s[6], s[5] / s[6]]), 3)); b.setIndex(out); b.computeVertexNormals();
  return b;
}

/** The stand of a big terminal as boarding.js knows it. Its parts follow stand.t, the frame of a gate. */
export function hubStand(T, root, field, t, cabinMesh) {
  const hub = hubOf(field, t), stand = { t: hub.gates[0], hub, d: -10, f: 1 };
  hub.deck = UPPER;
  const at = (m, x = 0, y = 0, z = 0, turn = 1) => { const g = stand.t, [wx, wz] = point(g, x, z); m.set(turn * g.u, 0, -turn * g.v, wx - root.position.x, 0, 1, 0, y, turn * g.v, 0, turn * g.u, wz - root.position.z, 0, 0, 0, 1); return m; };
  stand.moveCheckpoint = () => {}; stand.barrier = {}; stand.sleeve = { visible: false };
  stand.cabin = cabinMesh(T); stand.cabin.matrixAutoUpdate = false; stand.cabin.visible = false; root.add(stand.cabin);
  gateDisplays(T, root, stand, (_, x, z, y) => [x, y, z], field); stand.screen.matrixAutoUpdate = false; stand.screen.visible = false;
  const shell = new T.Vector3(1, 1, 1);
  stand.extend = f => { stand.f = f; const s = stand.view?.sleeve; if (s) { s.scale.copy(shell).setX(Math.max(.05, f)); } };
  stand.move = frame => {
    stand.t = frame; const g = frame, [cx, cz] = point(g, stand.d, elbow);
    // The cabin's own frame runs from the door back to the tail: z of the cabin is -across.
    stand.cabin.matrix.set(g.u, 0, g.v, cx - root.position.x, 0, 1, 0, sill, g.v, 0, -g.u, cz - root.position.z, 0, 0, 0, 1); stand.cabin.matrixWorldNeedsUpdate = true;
    at(stand.screen.matrix); stand.screen.matrixWorldNeedsUpdate = true;
    if (stand.view) { at(stand.view.walkIn.matrix); stand.view.walkIn.matrixWorldNeedsUpdate = true; stand.view.stale = true; }
    stand.rehang?.();
  };
  stand.move(stand.t);
  return stand;
}

export function hubScene(T, root, scene, field, stands, gate, collider, time, shells) {
  const ui = hubUi(), maps = hubMap(), real = () => timetable(), list = stands.filter(s => s.hub);
  const standOf = h => list.find(s => s.hub === h);
  let hidden = [], shown = null, boardT = 0, jetT = 0, last = 0;
  for (const s of list) s.rehang = () => { if (!s.place) return; const was = s.away; if (!was) collider.removeExtra([s.hull]); s.place(); if (!was) collider.addExtra([s.hull]); s.show(!was); };
  function view(h) {
    const s = standOf(h); if (s.view) return s.view;
    const v = buildHub(T, h.t, h.plan, root); v.G = ground(h.plan, v.K); s.view = v; v.boardAt = 0; s.move(s.t); s.extend(s.f); boards(h);
    const jets = root.getObjectByName('parked-airliners');
    if (jets) {
      const some = (geometry, n, name) => { const m = new T.InstancedMesh(geometry, jets.material, n); m.name = name; m.frustumCulled = false; m.count = 0; v.group.add(m); return m; };
      v.jets = some(jets.geometry, 2, 'hub-jets'); v.far = some(v.coarse = coarse(T, jets.geometry), h.gates.length, 'hub-jets-far'); v.lift = .06 - jets.geometry.boundingBox.min.y; fleet(h);
    }
    return v;
  }
  function drop(s) {
    const v = s.view; if (!v) return;
    s.view = null; maps.clear(v);
    if (v.jets) for (const m of [v.jets, v.far]) { m.removeFromParent(); m.dispose(); }
    v.coarse?.dispose(); v.dispose();
  }
  /** Aircraft at the other gates: gone for the minute after their departure, and never two on one spot. */
  function fleet(h) {
    const s = standOf(h), v = s.view; if (!v?.jets) return; const now = time.now() / 1000, free = [];
    const mine = local(h.t, ...point(s.t, s.d, jetZ)); free.push(mine);
    v.parked = [];
    h.gates.forEach((g, i) => {
      const p = local(h.t, ...point(g, -10, jetZ)), r = atGate(h, g, now, real()), away = r.at < now, close = free.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 37);
      if (g !== s.t && !away && !close) { free.push(p); v.parked.push({ d: p[0], k: p[1], f: h.plan.gates[i].f }); }
      if (g === s.t) v.mine = i;
    });
    v.stale = false; v.again = true;
  }
  /** What is drawn follows the eye: the tiles in view, the two nearest aircraft in full and the rest coarse, moving parts only near them. */
  function eye(h) {
    const v = standOf(h).view, { d, k, y } = walker.at, cam = globalThis.__game?.camera, e = cam?.matrixWorld?.elements, dx = e ? -e[8] : 0, dz = e ? -e[10] : 1, u = h.t.u, w = h.t.v;
    const a = Math.atan2(dx * u + dz * w, dz * u - dx * w), wide = e ? Math.atan(Math.tan((cam.fov || 60) * Math.PI / 360) * (cam.aspect || 1)) : Math.PI, up = y > 3, { cases, steps, leaves, trays } = v.parts;
    const moved = v.aim(d, k, y, a, wide), off = (x, z) => Math.abs(Math.atan2(Math.sin(Math.atan2(x - d, z - k) - a), Math.cos(Math.atan2(x - d, z - k) - a)));
    // In view, with `half` metres on either side of the point, and nearer than r.
    const by = (f, s, t, r, half) => { const p = f.to(s, t), l = Math.hypot(p[0] - d, p[1] - k); return l < r && (l < half + 6 || off(...p) < wide + .34 + Math.asin(half / l)); };
    if (!moved && !v.again) return; v.again = false;
    steps.visible = h.plan.escalators.some(q => by(q.f, 0, q.run / 2, 50, 12)); leaves.visible = trays.visible = up && h.plan.clear.some(c => by(c.f, 0, 10, c.half + 45, c.half + 4)); cases.visible = !!v.S.bag || !up && v.loops.some(f => by(f, 0, 0, 70, 8));
    // The bridge that can be walked through replaces the plain one only near its gate.
    const gateF = h.plan.gates[v.mine]?.f; v.walkIn.visible = !gateF || by(gateF, 0, -10, 80, 100); v.without(v.walkIn.visible ? v.mine : -1);
    if (!v.jets) return; let n = 0, m = 0;
    if (up) for (const q of v.parked.map(q => [Math.hypot(q.d - d, q.k - k), q]).sort((p, q) => p[0] - q[0])) {
      const [r, { d: x, k: z, f }] = q; if (r > 45 && off(x, z) > wide + .3 + 30 / r) continue;
      if (n < 2 && r < 90) v.put(v.jets, n++, f, -10, -18.5 - jetZ, v.lift); else v.put(v.far, m++, f, -10, -18.5 - jetZ, v.lift);
    }
    for (const [l, c] of [[v.jets, n], [v.far, m]]) { l.count = c; l.visible = c > 0; l.instanceMatrix.needsUpdate = true; }
  }
  const en = () => document.documentElement?.lang === 'en';
  function boards(h) {
    const v = standOf(h).view, now = time.now() / 1000, rows = upcoming(h, now, real(), 26, 4), e = en();
    for (const r of rows) r.dest = { ...r.dest, name: placeName(r.dest, false) };
    for (const r of rows) { r.note = r.open ? e ? 'Boarding' : '탑승 중' : r.left < 200 ? e ? 'Gate opens' : '탑승 준비' : e ? 'Check-in' : '수속 중'; r.tone = r.open ? '#65f3c1' : r.left < 200 ? '#ffd267' : '#cfe3f2'; }
    v.flights(rows, l => rows.filter((r, i) => r.letter === l && r.left > 180 && rows.findIndex(o => o.number === r.number) === i));
  }
  function show(h, on) {
    const s = standOf(h); if (on) { shown = h; view(h).group.visible = true; s.view.again = true; s.screen.visible = true; hide(h); }
    else { if (s.view) { s.view.group.visible = false; s.view.walkIn.visible = false; s.view.trail([]); } s.screen.visible = false; shown = null; for (const [o, p] of hidden) p.add(o); hidden = []; for (const m of shells.get(h.t) || []) m.visible = true; }
  }
  function hide(h) { for (const m of shells.get(h.t) || []) m.visible = false; const o = h.t.id && scene.getObjectByName('lm-near-' + h.t.id); if (o?.parent) { hidden.push([o, o.parent]); o.removeFromParent(); } }
  const walker = hubWalk(field, {
    view, show, gate, time, ui, real, ready: () => gate.ready() && !standOf(walker.on)?.away,
    aim(h, frame) { const s = standOf(h); if (s.t !== frame) { s.move(frame); jetT = 0; } },
    board(h, G, st) { const s = standOf(h), f = h.gates[h.plan.gates.indexOf(G)]; if (s.t !== f) s.move(f); if (gate.ready() && !s.away) gate.board(s, st); },
  });
  const out = {
    walker, ui, view, stands: list,
    /** Floor plan for the minimap (ui/indoor-map.js), null on the bridge and in the cabin. */
    map: (st, size) => walker.on && !gate.inside ? maps.plan(walker, view(walker.on), st, size) : null,
    pass() { const J = walker.trip; if (J?.flight) ui.pass(J, walker.on.plan, time.now() / 1000); },
    walk(p, x, z, st, toast, dt) { return walker.walk(p, x, z, st, toast, dt); },
    update(pos) {
      const t = time.now(), dt = Math.min(.1, Math.max(0, t - last) / 1000); last = t;
      if (walker.on && !gate.inside && globalThis.__game?.st && (__game.st.mode !== 'walk' || !__game.st.hallEye)) { const J = __game.st.airTrip; if (J && __game.st.mode === 'drive') { J.flight = null; J.stage = 0; } walker.leave(); }
      for (const s of list) {
        const [d, k] = local(s.hub.t, pos.x, pos.z), door = s.hub.plan.door.to(0, 0), far = Math.hypot(d - door[0], k - door[1]);
        if (!s.view && far < NEAR && gate.ready()) view(s.hub); else if (s.view && far > FAR && s.hub !== shown) drop(s);
        if (s.view && s.hub === shown) { s.view.step(dt); if (t - boardT > 1000) { boardT = t; boards(s.hub); hide(s.hub); } if (t - jetT > 2000 || s.view.stale) { jetT = t; fleet(s.hub); } eye(s.hub); }
      }
    },
    visitors() { return walker.on && !gate.inside ? walker.visitors(time.now() / 1000) : undefined; },
    indoor: () => gate.inside ? null : walker.indoor(),
    dispose() { walker.leave(); ui.dispose(); maps.clear(); for (const s of list) drop(s); },
  };
  return out;
}
