// [BLDG-B] Regional night services (out of the bundle, loaded by src/traffic/index.js in regional cities). Generic and estimated: hours,
// speeds and stop spacing are guesses (no collection timetables or sweeping routes; collection hours differ by city and district).
// Garbage collection, GARBAGE_H (02:00 to 05:00): the small compactor trucks (traffic kind 'garbage', truck_1t "pack") work the local
// streets (c 3 and 4: the regional graph has no smaller roads; c 4 first). At the kerb at 3.5 m/s, a stop every 20 to 40 m for 8 to 15 s
// with hazard lights (the traffic's kerb stop, motion[2]); at junctions they turn into local streets; one that comes out on an
// arterial is moved, out of sight, onto a local street 150 to 600 m from the player. Outside the hours they are off in regional cities
// (Seoul keeps public/carjack/street-traffic.js's own night garbage run, which now stands aside in regional cities).
// Street sweeping, SWEEP_H (04:30 to 07:00): road sweepers (kind 'sweeper', scripts/patches/sweeper-agents.mjs: the compactor body in
// municipal orange) run along the arterials (c 1 and 2) in the kerb lane at 3 m/s, keeping to the arterial at junctions, with two
// spinning gutter brushes at the front (one instanced mesh for all sweepers, hidden when none runs). Off outside the hours.
export const GARBAGE_H = [2, 5], SWEEP_H = [4.5, 7], GV = 3.5, SV = 3, GAP = [20, 40], STOP = [8, 15], RELOC = [150, 600];
const rh = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const inHours = (h, [a, b]) => Number.isFinite(h) && (((h % 24) + 24) % 24) >= a && (((h % 24) + 24) % 24) < b;
// the class a service works on: garbage local streets, sweepers arterials
export const works = (kind, c) => (kind === 'garbage' ? c >= 3 : c >= 1 && c <= 2);
// next edge at a junction: garbage: a local street (c 4, then c 3), hashed among them; sweeper: the straightest arterial
export function pickNext(kind, cur, outs, seed) {
  const C = outs.filter(c => c && !c.dead && !c.ys && c.v !== cur.u && c.L > 15);
  if (kind === 'garbage') {
    for (const k of [4, 3]) { const L = C.filter(c => c.c === k); if (L.length) return L[Math.floor(rh(seed, cur.id) * L.length)]; }
    return null;
  }
  let best = null, bd = 0.5;
  for (const c of C) { if (!works('sweeper', c.c)) continue; const d = cur.dx1 * c.dx0 + cur.dz1 * c.dz0; if (d > bd) { bd = d; best = c; } }
  return best;
}

// deps: { THREE, scene }; ctx per update: { edgesNear(x, z, r), out(e), at(e, s, off) -> [x, z], unseen(x, z), agents, place(ag, e, s) }
export function createNightServices({ THREE, scene }) {
  const stats = { garbage: 0, sweepers: 0, stops: 0, moved: 0, swept: 0 };
  let onG = false, onS = false, brush = null;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  function brushes() {
    if (brush) return brush;
    // a flat brush disc with dark bristle spokes (vertex colours), 0.45 m radius
    const g = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12, 1), c = [], P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = (Math.round(a / (Math.PI / 6)) & 1) ? 0.08 : 0.32; c.push(k, k * 0.9, k * 0.5); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    brush = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 8);
    brush.name = 'regional-sweeper-brushes'; brush.count = 0; brush.frustumCulled = false; scene.add(brush);
    return brush;
  }
  // a local street (garbage) or arterial (sweeper) out of sight RELOC m from the player
  function spot(kind, px, pz, ctx, seed) {
    const C = [];
    for (const e of ctx.edgesNear(px, pz, RELOC[1])) {
      if (!e.kr || e.dead || e.ys || e.L < 60 || !works(kind, e.c)) continue;
      const d = Math.hypot(e.mx - px, e.mz - pz);
      if (d < RELOC[0] || d > RELOC[1] || !ctx.unseen(e.mx, e.mz)) continue;
      C.push(e);
    }
    return C.length ? C[Math.floor(rh(seed, C.length) * C.length)] : null;
  }
  return {
    stats,
    on: kind => (kind === 'garbage' ? onG : onS),
    update(dt, now, px, pz, h, ctx) {
      onG = inHours(h, GARBAGE_H); onS = inHours(h, SWEEP_H);
      let ng = 0, ns = 0, nb = 0;
      for (const ag of ctx.agents) {
        const kind = ag.kind === 'garbage' ? 'garbage' : ag.kind === 'sweeper' ? 'sweeper' : null;
        if (!kind || !ag.active || !ag.edge || ag.off) continue;
        kind === 'garbage' ? ng++ : ns++;
        ag.ns ||= { kind, gd: GAP[0] + rh(ag.slot, 3) * (GAP[1] - GAP[0]), t: 0 };
        // on the wrong class of road for 4 s and out of sight: moved to work
        const m = ag.motion;
        ag.ns.t = works(kind, ag.edge.c) ? 0 : ag.ns.t + dt;
        if (ag.ns.t > 4 && ctx.unseen(m[4], m[6]) && m[2] <= 0) {
          const e = spot(kind, px, pz, ctx, ag.slot * 31 + Math.floor(now));
          if (e && ctx.place(ag, e, e.L * 0.2)) { ag.ns = { kind, gd: GAP[0], t: 0 }; stats.moved++; }
        }
        if (kind === 'sweeper' && m[1] > 0.3) stats.swept += m[1] * dt;
        // brushes at the front corners, spinning
        if (kind === 'sweeper') {
          const B = brushes(), fx = m[7], fz = m[8], f = ag.len * 0.5 - 0.35, w = ag.wid * 0.5 - 0.05;
          for (const sd of [-1, 1]) {
            if (nb >= B.instanceMatrix.count) break;
            V.set(m[4] + fx * f - fz * w * sd, m[5] + 0.06, m[6] + fz * f + fx * w * sd);
            B.setMatrixAt(nb++, M4.compose(V, Q.setFromAxisAngle(UP, now * 6 * sd), S1));
          }
        }
      }
      stats.garbage = ng; stats.sweepers = ns;
      if (brush) { brush.count = nb; brush.visible = nb > 0; brush.instanceMatrix.needsUpdate = true; }
    },
    // traffic hooks (src/traffic/index.js), only for an agent with ag.ns
    next(ag, cur, outs) { return pickNext(ag.ns.kind, cur, outs, ag.slot * 7 + (ag.spawnN | 0)); },
    speed(ag, e, s, sp, dt, now) {
      const r = ag.ns, m = ag.motion;
      if (!works(r.kind, e.c)) return sp;
      ag.kb = now + 1;
      if (r.kind === 'sweeper') return Math.min(sp, SV);
      sp = Math.min(sp, GV);
      r.gd -= m[1] * dt;
      if (r.gd <= 0 && m[1] > 0.5 && s > 8 && e.L - s > 12) {
        r.gd = GAP[0] + rh(ag.slot, Math.floor(now)) * (GAP[1] - GAP[0]);
        m[2] = STOP[0] + rh(ag.slot + 1, Math.floor(now * 3)) * (STOP[1] - STOP[0]); m[1] = 0; ag.sig = 3; ag.kb = now + m[2] + 2;
        stats.stops++;
        return 0;
      }
      return sp;
    },
    dispose() { if (brush) { scene.remove(brush); brush.geometry.dispose(); brush.material.dispose(); brush = null; } },
  };
}
