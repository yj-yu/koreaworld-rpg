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
// Collection days (estimated from district rules, which differ: e.g. Geumcheon-gu, Seoul: no putting out on Saturday or on the eve of a
// public holiday; Gimhae: no collection on Saturday and Sunday): the common rule kept here is no collection in the small hours of a Sunday
// or a public holiday (lib/shop-hours.js dayType 'rest', real KST date, __game.weekday when set). Sweepers still run.
import { dayType } from '../lib/shop-hours.js';
export const collectDay = (t = Date.now()) => dayType(t) !== 'rest';
// Snow duty (제설): while it snows, or live snow lies on the ground (weather.snowCover 0.3, about 1.4 cm), the same municipal orange trucks
// work the arterials at any hour as snow ploughs: a front blade (one instanced mesh, angled 25 degrees) instead of the brushes, at
// PLOW_V (about 32 km/h; ploughing and spreading speeds of 30 to 40 km/h are usual, ESTIMATED). Garbage collection is not changed.
export const PLOW_V = 9, PLOW_COVER = 0.3;
export const snowDuty = (W = globalThis.__game?.weather) => W?.mode === 'snow' || (W?.snowCover ?? 0) >= PLOW_COVER;
// Heat duty (도로 물 뿌리기): under heat-wave conditions (체감온도 feelsC 33 or more, the 폭염주의보 threshold) the same trucks spray the
// arterials in the hottest hours HEAT_H, 12:00 to 16:00 (서울시 폭염 대책 물청소: 낮 기온이 가장 높은 12~16시에 집중 살수; other cities
// alike, ESTIMATED), at SPRAY_V (about 14 km/h, ESTIMATED), with a fan of water from the front (one instanced mesh) instead of brushes.
export const HEAT_C = 33, HEAT_H = [12, 16], SPRAY_V = 4;
export const heatDuty = (h, W = globalThis.__game?.weather) => { const t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) && t >= HEAT_C && inHours(h, HEAT_H); };
export const GARBAGE_H = [2, 5], SWEEP_H = [4.5, 7], GV = 3.5, SV = 3, GAP = [20, 40], STOP = [8, 15], RELOC = [150, 600];
// Cold shift (한파 작업시간 조정): when the feels-like temperature is -12 or lower (한파경보 level), 고용노동부 한파 대비 근로자 건강보호
// 대책 asks outdoor dawn work to move from about 06:00 to 09:00; many 자치구 move 환경미화 street cleaning later the same way. The dawn
// sweep window then becomes SWEEP_COLD_H, 09:00 to 11:30 (same length, ESTIMATED). Garbage collection keeps its hours.
export const COLD_C = -12, SWEEP_COLD_H = [9, 11.5];
export const coldShift = (W = globalThis.__game?.weather) => { const t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) && t <= COLD_C; };
export const sweepHours = (W = globalThis.__game?.weather) => (coldShift(W) ? SWEEP_COLD_H : SWEEP_H);
const rh = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const inHours = (h, [a, b]) => Number.isFinite(h) && (((h % 24) + 24) % 24) >= a && (((h % 24) + 24) % 24) < b;
// the class a service works on: garbage local streets, sweepers arterials
export const works = (kind, c) => (kind === 'garbage' ? c >= 3 : c >= 1 && c <= 2);
// next edge at a junction: garbage: a local street (c 4, then c 3), hashed among them; sweeper: the straightest arterial
export function pickNext(kind, cur, outs, seed) {
  const C = outs.filter(c => c && !c.dead && !c.ys && (!c.cf || cur.cf) && c.v !== cur.u && c.L > 15); // no way into a car-free street
  if (kind === 'garbage') {
    for (const k of [4, 3]) { const L = C.filter(c => c.c === k); if (L.length) return L[Math.floor(rh(seed, cur.krSeed ?? cur.id) * L.length)]; }
    return null;
  }
  let best = null, bd = 0.5;
  for (const c of C) { if (!works('sweeper', c.c)) continue; const d = cur.dx1 * c.dx0 + cur.dz1 * c.dz0; if (d > bd) { bd = d; best = c; } }
  return best;
}

// deps: { THREE, scene }; ctx per update: { edgesNear(x, z, r), out(e), at(e, s, off) -> [x, z], unseen(x, z), agents, place(ag, e, s) }
export function createNightServices({ THREE, scene }) {
  const stats = { garbage: 0, sweepers: 0, stops: 0, moved: 0, swept: 0, plows: 0, sprays: 0 };
  let onG = false, onS = false, plow = false, heat = false, brush = null, blade = null, fan = null;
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
  function blades() {
    if (blade) return blade;
    // the plough blade: a curved-looking plate (box), municipal orange with a dark cutting edge band (vertex colours), 2.6 m wide
    const g = new THREE.BoxGeometry(2.6, 0.8, 0.12).translate(0, 0.45, 0), c = [], P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const lo = P.getY(i) < 0.2; c.push(lo ? 0.12 : 0.95, lo ? 0.12 : 0.45, lo ? 0.12 : 0.08); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    blade = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 8);
    blade.name = 'regional-plough-blades'; blade.count = 0; blade.frustumCulled = false; scene.add(blade);
    return blade;
  }
  function fans() {
    if (fan) return fan;
    // the spray: a pale translucent fan of water on the road ahead of the truck, 3.4 m wide, 2.2 m long
    const g = new THREE.PlaneGeometry(3.4, 2.2).rotateX(-Math.PI / 2).translate(0, 0.08, 1.1);
    fan = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.32, depthWrite: false }), 8);
    fan.name = 'regional-water-spray'; fan.count = 0; fan.frustumCulled = false; scene.add(fan);
    return fan;
  }
  // a local street (garbage) or arterial (sweeper) out of sight RELOC m from the player
  function spot(kind, px, pz, ctx, seed) {
    const C = [];
    for (const e of ctx.edgesNear(px, pz, RELOC[1])) {
      if ((ctx.ok ? !ctx.ok(e) : !e.kr) || e.dead || e.ys || e.cf || e.L < 60 || !works(kind, e.c)) continue;
      const d = Math.hypot(e.mx - px, e.mz - pz);
      if (d < RELOC[0] || d > RELOC[1] || !ctx.unseen(e.mx, e.mz)) continue;
      C.push(e);
    }
    return C.length ? C[Math.floor(rh(seed, C.length) * C.length)] : null;
  }
  const workSpeed = kind => kind === 'sweeper' ? (plow ? PLOW_V : heat ? SPRAY_V : SV) : GV;
  return {
    stats,
    // A respawn skips the speed controller for one frame.
    entrySpeed(kind, c, v) { return works(kind, c) ? Math.min(v, workSpeed(kind)) : v; },
    on: kind => (kind === 'garbage' ? onG : onS),
    update(dt, now, px, pz, h, ctx) {
      plow = snowDuty(); heat = !plow && heatDuty(h); onG = inHours(h, GARBAGE_H) && collectDay(); onS = plow || heat || inHours(h, sweepHours());
      let ng = 0, ns = 0, nb = 0, nl = 0, nf = 0;
      for (const ag of ctx.agents) {
        const kind = ag.kind === 'garbage' && !ctx.noGarbage ? 'garbage' : ag.kind === 'sweeper' ? 'sweeper' : null; /* 서울은 쓰레기차를 carjack/street-traffic.js가 따로 돌림(ctx.noGarbage) */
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
        if (kind === 'sweeper' && plow) {
          const L = blades(), fx = m[7], fz = m[8], f = ag.len * 0.5 + 0.5;
          if (nl < L.instanceMatrix.count) { V.set(m[4] + fx * f, m[5], m[6] + fz * f); L.setMatrixAt(nl++, M4.compose(V, Q.setFromAxisAngle(UP, Math.atan2(fx, fz) + 0.44), S1)); }
        } else if (kind === 'sweeper' && heat) {
          const F = fans(), fx = m[7], fz = m[8], f = ag.len * 0.5;
          if (nf < F.instanceMatrix.count) { V.set(m[4] + fx * f, m[5], m[6] + fz * f); F.setMatrixAt(nf++, M4.compose(V, Q.setFromAxisAngle(UP, Math.atan2(fx, fz)), S1)); }
        } else if (kind === 'sweeper') {
          const B = brushes(), fx = m[7], fz = m[8], f = ag.len * 0.5 - 0.35, w = ag.wid * 0.5 - 0.05;
          for (const sd of [-1, 1]) {
            if (nb >= B.instanceMatrix.count) break;
            V.set(m[4] + fx * f - fz * w * sd, m[5] + 0.06, m[6] + fz * f + fx * w * sd);
            B.setMatrixAt(nb++, M4.compose(V, Q.setFromAxisAngle(UP, now * 6 * sd), S1));
          }
        }
      }
      stats.garbage = ng; stats.sweepers = ns; stats.plows = plow ? ns : 0; stats.sprays = heat ? ns : 0;
      if (fan) { fan.count = nf; fan.visible = nf > 0; fan.instanceMatrix.needsUpdate = true; }
      if (blade) { blade.count = nl; blade.visible = nl > 0; blade.instanceMatrix.needsUpdate = true; }
      if (brush) { brush.count = nb; brush.visible = nb > 0; brush.instanceMatrix.needsUpdate = true; }
    },
    // traffic hooks (src/traffic/index.js), only for an agent with ag.ns
    next(ag, cur, outs) { return pickNext(ag.ns.kind, cur, outs, ag.slot * 7 + (ag.spawnN | 0)); },
    speed(ag, e, s, sp, dt, now) {
      const r = ag.ns, m = ag.motion;
      if (!works(r.kind, e.c)) {
        // Approach the first working street at collection speed. Allow for
        // the front overhang and speed controller lag (0.12 s, estimated).
        if (ag.nf !== e || !ag.nx || !works(r.kind, ag.nx.c)) return sp;
        const target = workSpeed(r.kind);
        const distance = Math.max(0, e.L - s - ag.len * .5 - m[1] * .12);
        return Math.min(sp, Math.sqrt(target * target + 2 * 2.2 * distance));
      }
      ag.kb = now + 1;
      sp = Math.min(sp, workSpeed(r.kind));
      if (r.kind === 'sweeper') return sp;
      r.gd -= m[1] * dt;
      if (r.gd <= 0 && m[1] > 0.5 && s > 8 && e.L - s > 12) {
        r.gd = GAP[0] + rh(ag.slot, Math.floor(now)) * (GAP[1] - GAP[0]);
        m[2] = STOP[0] + rh(ag.slot + 1, Math.floor(now * 3)) * (STOP[1] - STOP[0]); m[1] = 0; ag.sig = 3; ag.kb = now + m[2] + 2;
        stats.stops++;
        return 0;
      }
      return sp;
    },
    dispose() { for (const o of [brush, blade, fan]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } brush = blade = fan = null; },
  };
}
