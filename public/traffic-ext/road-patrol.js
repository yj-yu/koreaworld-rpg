// One patrol for a witnessed collision. incidents.js owns the crew, the job clock and the
// trip home. Ambulance, fire and wreck services keep their own dispatches and patients.
// Keep the factory self-contained so the installed client can use the same rule until the
// hosted game has it. The game supplies all people, movement, vehicles and props.
export function createRoadPatrol(c, { crew, stats, jobs }, { officerWear, createProps }, time = () => c.dispatch.now) {
  const { dispatch, st, G, scene, THREE } = c;
  const { hypot, abs } = Math;
  // ---- 이야기 도구 ----
  function* wait(j, s) { for (let t = 0; t < s && !j.over; t += j.dt) yield; }
  function* until(j, f, s = 1e9) { for (let t = 0; t < s && !j.over; t += j.dt) { if (f()) return true; yield; } return false; }

  // ---- 순찰차 한 대와 경찰관 두 사람 ----
  // A van can already be unloading by the time police reach the kerb.
  // Keep its rear doors and the space for a bed and handler clear. Check
  // in the van's axes so that parallel lanes stay usable. Dimensions are
  // conservative allowances in metres, not an instruction to the medics.
  function loading(x, y, z, pad, tx, tz) {
    for (const a of dispatch.rescue?.jobs || []) {
      const r = a.run;
      if (a.end || a.done || a.kit || r?.state !== 'there' || !r.ag?.active) continue;
      const m = r.ag.motion;
      if (abs(y - m[5]) >= 2.5) continue;
      const dx = x - m[4], dz = z - m[6], aft = -dx * m[7] - dz * m[8] - (r.ag.len || 5.3) / 2;
      if (aft < -pad || aft > 3.5 + pad) continue;
      const side = tx == null ? pad : 1.2 + 1.4 * abs(tx * m[8] - tz * m[7]);
      if (abs(dx * m[8] - dz * m[7]) < 1.1 + side) return true;
    }
    return false;
  }
  const attemptLimit = 4;
  function send(j) {
    const F = j.F; if (j.run || j.over) return; j.asks = (j.asks || 0) + 1;
    const medical = j.kind === 'road' && F.to === 119;
    const run = dispatch.call({
      kind: 'police', x: F.x, z: F.z, y: F.y, along: medical ? 16 : 7, min: medical ? 12 : 5, reach: 120,
      ok: medical ? (e, s, x, z, tx, tz) => !loading(x, F.y, z, 2.6, tx, tz) : null,
      early: j.kind !== 'road', onStop: r => land(j, r),
      onEnd: (r, why) => {
        if (j.run !== r) return;
        j.run = null;
        // The dispatcher can lose a route or the assigned car in transit.
        // Leave the original caller with the job until respond can retry.
        if (j.kind === 'road' && j.asks < attemptLimit && !j.cops.length && (why === 'stuck' || why === 'gone')) {
          F.coming = false; j.phase = 'reported'; return;
        }
        away(j);
      },
    });
    if (run) { j.run = run; F.coming = true; stats.police++; } else if (j.asks < attemptLimit && j.kind !== 'road') j.again = time() + 5; else F.coming = false;
  }
  function land(j, r) {
    if (j.cops.length || j.run !== r) return; if (j.over || !live(j)) return void leave(j);
    const m = r.ag.motion; for (const s of [1, -1]) { const [x, z] = r.place(s * 1.5, .3); const q = crew.add({ id: `police-foot-${r.ag.slot}${s > 0 ? 'l' : 'r'}`, dress: officerWear, x, z, y: m[5], yaw: m[9] }); q.mortal = 'officer'; j.cops.push(q); }
    globalThis.__koopSfx?.cue?.('door_open', .35, m[4], m[6]);
  }
  function away(j) { for (const m of j.cops) m.remove(); j.cops.length = 0; if (j.F) { j.F.coming = false; if (j.F.law) j.F.law = 'end'; } j.over = true; }
  function leave(j) { const r = j.run; j.run = null; away(j); r?.release({ siren: false }); }
  const live = j => j.alive ? j.alive() : j.S.live.includes(j.s);
  const up = j => j.cops.filter(m => m.ready && !m.down);
  // 두 경찰관이 차로 돌아가 타고 떠난다
  function* home(j) {
    const r = j.run; if (!r) return;
    for (const m of j.cops) { m.act(null); m.hold = null; }
    yield* until(j, () => up(j).map((m, i) => m.go(...r.place(i ? -1.5 : 1.5, .3), { speed: 1.5, near: .45 })).every(Boolean), 30);
    globalThis.__koopSfx?.cue?.('door_close', .35, r.ag.motion[4], r.ag.motion[6]); leave(j);
  }

  // All thresholds are gameplay estimates in metres and seconds. Keep the point of
  // impact fixed even when the car (or later the stretcher) moves.
  const sites = new Set(), seen = new WeakSet(), handled = new WeakSet();
  const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
  const close = (a, b, d = 15) => b && abs(a.y - b.y) < 2.5 && distance(a, b) < d;
  const local = (p, d) => {
    const g = G(), pos = st?.mode === 'drive' && st.car?.pos || st?.pos;
    return pos && !st.metro && !st.home?.active && !g?.interact?.inside && !g?.npc?.inNorth && distance(pos, p) < d;
  };
  const injured = () => globalThis.__koopCasualties?.list || [];
  const roadInjury = p => !p.why && p.felled !== 'police';
  const active = (s, p) => roadInjury(p) && close(s, p, 17);
  const caller = (s, key) => {
    if (s.witness?.walker) return s.witness.a.on() ? s.witness.a : null;
    const npc = G()?.npc;
    for (const group of [npc?.active, npc?.crowd]) for (const a of group || []) {
      if (key ? a.npc?.uuid === key && !a.ab && !a.kdT && close(s, a, 16)
        : a.re?.e === s && a.re.pose === 'call' && !a.re.phone) return a;
    }
  };
  // Fire crews, the tow scene and a pursuit already have their own procedures.
  function covered(s, events, W) {
    if (events.some(e => (e.kind === 'fire' || e.kind === 'blast') && close(s, e, 18))) return true;
    if (jobs.some(j => j.kind === 'hitrun' && (j.a === s.event.who || close(s, j.F)))) return true;
    if (dispatch.services?.some(a => a.wrecks && close(s, a.scene, 22))) return true;
    if (dispatch.runs?.some(r => r !== s.job?.run && r.kind === 'police' && close(s, r))) return true;
    for (const q of W.calls.values()) if (q.kind === 'hitrun' && q.state !== 'none' && close(s, q.at?.() || q)) return true;
    return false;
  }
  // The person who made the call may stay to speak to the crew. Reuse the
  // post-startle pause. It can be interrupted by new danger, a conversation or
  // another call. Leave people who are crossing the road, and the rest of the crowd, free.
  function stay(s, q) {
    const key = q.by.key;
    const walker = G()?.npc?.ambient?.sim?.callers?.stay?.(key, s, 82, q.at?.()?.id ?? q.id);
    if (walker) { s.witness = { a: walker, walker: true }; return; }
    const a = key && caller(s, key), r = a?.re;
    if (!r || !s.events.has(r.e) || r.ph !== 'watch' || r.phone || r.act2 !== 'watch' ||
        a.xg || a._crossWalk || a.sit || a.talkT > 0 || r.stay || r.kid || distance(a, s) < 4) return;
    s.witness = { a, r, until: r.t + 82 };
    r.ph = 'calm'; r.pose = null; r.dur = s.witness.until;
  }
  function resume(s) {
    const w = s.witness;
    if (!w) return;
    if (w.walker) w.a.release();
    else if (w.a.re === w.r && w.r.ph === 'calm' && w.r.dur === w.until) w.r.dur = Math.min(w.r.dur, w.r.t + 1.2);
    s.witness = null;
  }
  function waiting(s, w) {
    const { a, r } = w;
    if (!close(s, a, 17)) return resume(s);
    if (w.walker ? !a.on() : a.re !== r || a.ab || a.kdT > 0 || a.talkT > 0 || a.xg ||
        a._crossWalk || r.ph !== 'calm' || r.dur !== w.until || r.t >= w.until) return resume(s);
    // A patrol can be audible on the approach long before it finishes
    // parking. Let a willing caller wait once more for that car. A route
    // estimate, an unrelated siren or a car on an overpass won't do.
    if (w.extended || (w.walker ? a.left : w.until - r.t) > 12) return;
    const run = s.job?.run, car = run?.ag, m = car?.motion;
    if (car?.active && (car.sr || run.state === 'there') && abs(m[5] - a.y) < 2.5 &&
        hypot(m[4] - a.x, m[6] - a.z) < 45) {
      w.extended = true;
      if (w.walker) a.extend(42);
      else { w.until += 42; r.dur = w.until; }
    }
  }
  function hangUp(s) {
    if (s.own) { s.W.drop(s.id); s.own = null; }
  }
  function retire(s, finished = false) {
    hangUp(s); resume(s); sites.delete(s);
    const j = s.job;
    if (j && !j.over) { leave(j); if (!finished) j.tale.return(); }
    if (s.props) { s.props.dispose(); s.mat.dispose(); s.props = s.mat = null; }
  }
  function report(s, now) {
    // Only ambulance.js calls 119. A genuine call about a road injury is enough
    // for both services. Its unattended fallback has no caller and stays medical.
    const patients = injured().filter(p => active(s, p) && !p.bed);
    if (patients.length) {
      hangUp(s); s.medical = true;
      for (const p of patients) {
        const q = s.W.calls.get('fallen:' + p.id);
        if (q?.state === 'done' && q.by) return q;
      }
      return;
    }
    if (s.medical) return retire(s);
    if (!s.own && now >= s.next) {
      s.own = s.W.call({ id: s.id, kind: 'road', to: 112, x: s.x, y: s.y, z: s.z, see: 40 });
      s.next = now + 1.5;
    }
    if (s.own?.state === 'none') { hangUp(s); if (now - s.start > 6) retire(s); }
    if (s.own?.state === 'done' && s.own.by) return s.own;
  }
  function watch(now) {
    const S = globalThis.__koopStreetEvents, W = globalThis.__koopWitness;
    if (!S?.any && !sites.size) return;
    const events = S?.live() || [];
    for (const e of events) {
      if (!W || seen.has(e) || (e.kind !== 'crash' && e.kind !== 'hit') || !Number.isFinite(e.y) || !local(e, 150)) continue;
      // witness.gather also posts 'hit' for illnesses, fights and people on stretchers.
      if (e.kind === 'hit' && !e.player) {
        if (!injured().some(p => active(e, p) && !p.bed)) continue;
        // A person struck by the player can have no 'why'. fight.js
        // already owns that 112 call, even if an officer saw it directly.
        // Exclude just the generic fall. An actual crash still stands.
        if (events.some(q => q.kind === 'shock' && q.who === 'fist-fight' && close(e, q, 6))) {
          seen.add(e); continue;
        }
      }
      if (e.kind === 'crash' && e.power < .3 && !caller(e)) continue;
      let shared = false;
      for (const s of sites) if (close(s, e)) { s.events.add(e); shared = true; break; }
      if (shared) { seen.add(e); continue; }
      if (sites.size >= 4) continue;
      seen.add(e);
      sites.add({ event: e, events: new WeakSet([e]), id: 'road:' + e.id, x: e.x, y: e.y, z: e.z, W, start: now, next: now + .6 });
    }
    for (const s of sites) {
      const j = s.job, w = s.witness;
      if (w) waiting(s, w);
      if (!local(s, 240) || W !== s.W || j?.over) { retire(s); continue; }
      if (covered(s, events, W)) {
        if (j?.run?.state === 'there') { s.handoff = true; continue; }
        retire(s); continue;
      }
      if (j) continue;
      if (now - s.start > 30) { retire(s); continue; }
      const q = report(s, now);
      if (!q) continue;
      if (handled.has(q)) { retire(s); continue; }
      if (jobs.filter(a => a.kind === 'road').length >= 2) continue;
      handled.add(q); stay(s, q);
      const F = { x: s.x, y: s.y, z: s.z, by: q.by, to: q.to, coming: false };
      const job = s.job = { kind: 'road', F, cops: [], dt: 0, t: 0, phase: 'reported', alive: () => sites.has(s) };
      job.tale = respond(job, s); jobs.push(job); stats.by.road = (stats.by.road || 0) + 1;
    }
  }

  // Work in parallel. Keep both the stretcher path and the officer's own lane
  // free. Only put down a cone when the officer has actually reached the spot.
  function beside(r, s, m, i, put) {
    const M = r.ag.motion, { env } = crew, blocked = env.test(M[5], .3, env.cars(M[4], M[6], 16));
    const tip = s.props.cones[i], first = s.props.cones[0];
    // A car waiting behind the patrol can occupy either point. Stay
    // alongside the patrol lane and try the nearer end of the taper.
    const rear = (r.ag.len || 4.6) / 2 + (i ? 3.5 : 1.2);
    for (const [side, back] of put ? [[i ? .25 : .85, rear], [1.45, rear], [-.55, rear],
      [1.15, rear - .6], [1.65, rear - .6]] : [[0, 0]]) {
      const [x, z] = put ? r.place(side, -back) : [tip.x, tip.z];
      const y = c.surf(x, z, M[5]);
      if (!Number.isFinite(y) || abs(y - M[5]) > 1.2 || hypot(x - M[4], z - M[6]) > 14 ||
          put && (blocked(x, z) || loading(x, y, z, .4) || i && first.on && distance(first, { x, z }) < 1.4)) continue;
      // Approach the cone from the crew member's side, as in wrecks.js.
      const a = Math.atan2(m.x - x, m.z - z);
      for (const turn of [0, 1.25, -1.25, Math.PI]) {
        const ax = x + .5 * Math.sin(a + turn), az = z + .5 * Math.cos(a + turn);
        if (!blocked(ax, az)) return { x, y, z, ax, az };
      }
    }
  }
  function* cone(j, s, m, i, put) {
    const p = beside(j.run, s, m, i, put); if (!p) return;
    const { x, y, z, ax, az } = p;
    m.act(null); m.go(ax, az, { speed: 2.4, near: .35, face: [x, z] });
    yield* until(j, () => m.at || m.down || (put && s.handoff), 9);
    if (j.over || m.down || (put && s.handoff) || distance(m, p) > 1.05 || !crew.env.open([m.x, m.z], [x, z], y)) return;
    m.stop(); m.face([x, z]);
    m.act('pick_up'); yield* wait(j, .6); m.act(null);
    if (j.over || m.down) return;
    if (put) {
      if (s.handoff || loading(x, y, z, .4) || crew.env.test(y, .22, crew.env.cars(x, z, 12))(x, z)) return;
      s.props.put(i, x, y, z);
    } else s.props.take(i);
    yield* wait(j, .35);
  }
  function* guide(j, s, m) {
    for (const i of [0, 1]) {
      if (j.over || m.down || s.handoff) return;
      yield* cone(j, s, m, i, true);
    }
    if (j.over || m.down || s.handoff) return;
    m.stop(); m.face(j.run.place(0, -22)); m.act('baton', { side: 'R' });
  }
  function* check(j, s, m) {
    const patient = injured().find(p => active(s, p) && !p.bed);
    const by = j.F.by.key && caller(s, j.F.by.key);
    const a = patient || by || s;
    const d = patient ? 2.1 : by ? 1.3 : 2.6, angle = Math.atan2(m.x - a.x, m.z - a.z) + .5;
    m.go(a.x + Math.sin(angle) * d, a.z + Math.cos(angle) * d, { speed: 2.15, near: .4, face: [a.x, a.z] });
    yield* until(j, () => m.at || m.down || s.handoff, 18);
    if (j.over || m.down || s.handoff) return;
    m.stop();
    const near = m.at && close(m, a, 3.4);
    if (near && (patient ? !patient.bed && injured().includes(patient) : by && caller(s, j.F.by.key) === by)) {
      m.face([a.x, a.z]); m.act('talk_hand');
      if (!patient && s.witness?.walker) by.face(m);
      const van = patient && dispatch.rescue?.jobs.some(q => q.e === patient && !q.kit && q.run?.state === 'drive');
      m.say = van ? '구급차가 오고 있습니다. 잠시만요.' : '경찰입니다. 다치신 데는 없으세요?';
      m.sayT = 3;
      yield* wait(j, 3.2);
      // Use street-reacts' own conversation and return to the previous
      // walk. Never speak for somebody who left, fell or began a new task.
      const w = s.witness;
      if (!patient && !j.over && !m.down && !s.handoff && w && w.a === by && close(m, by, 2.7) &&
          (w.walker ? by.on() : w.r === by.re && w.r.ph === 'calm' && !by.kdT && !by.ab && !(by.talkT > 0))) {
        const line = '괜찮아요, 고맙습니다!';
        if (w.walker) by.answer(line);
        else {
          Object.assign(w.r, { ph: 'talk', pose: null, t: 0, at: .2, dur: 3, told: 0, mate: null, line });
          s.witness = null;
        }
        m.act(null);
        yield* wait(j, 2.8);
      }
    }
    if (j.over || m.down || s.handoff) return;
    m.face([s.x, s.z]); m.act('text', { arg: { one: false } });
    yield* wait(j, 4); m.act(null);
  }
  function* respond(j, s) {
    try {
      // Leave the first kerb reservation to 119. A busy ambulance pool
      // must not prevent traffic control and first contact by the police.
      if (s.medical) yield* until(j, () => !injured().some(p => active(s, p) && p.state === 'down'), 2);
      // A previously loaded incidents module can have an earlier local clock.
      // Use elapsed job time for retries, never an absolute dispatch timestamp.
      // Share one attempt limit and one arrival deadline across retries.
      // Let watch retire the site on a handoff or departure during a wait.
      let deadline;
      for (let i = 0; i < attemptLimit && !j.over; i++) {
        if (i) yield* wait(j, 5);
        if (j.over || !live(j) || (deadline != null && j.t >= deadline)) return;
        send(j);
        if (!j.run) continue;
        j.phase = 'enroute';
        deadline ??= j.t + 150;
        if (!(yield* until(j, () => !j.run || j.run.state === 'there' && up(j).length === 2 && j.run.settle(), deadline - j.t))) return;
        if (j.run) break;
      }
      if (!j.run || j.over) return;
      // The road-side officer directs traffic. The kerb-side officer
      // can reach a witness without first walking around the patrol car.
      const [n, m] = up(j), M = j.run.ag.motion;
      if (s.handoff || abs(M[5] - s.y) > 3 || hypot(M[4] - s.x, M[6] - s.z) > 48) return yield* home(j);
      s.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
      s.props = createProps(THREE, scene, s.mat, 2);
      s.props.at(M[4], M[5], M[6]);
      j.phase = 'secure';
      const cones = guide(j, s, n), visit = check(j, s, m);
      let set = false, noted = false;
      while (!j.over && !s.handoff && (!set || !noted)) {
        set ||= cones.next().done; noted ||= visit.next().done;
        if (noted) resume(s);
        yield;
      }
      resume(s); j.phase = 'assist';
      // The 119 team remains responsible through treatment, loading and departure.
      // Wait for the last person, including a second one found during the visit.
      const progress = new WeakMap();
      let clear = 0;
      while (!j.over && !s.handoff && j.t < 215 && clear < 4) {
        let busy = injured().some(p => active(s, p));
        for (const q of dispatch.rescue?.jobs || []) {
          // The original ambulance pickup stays put even when its stretcher
          // leaves the radius. Don't follow a patient on to the hospital.
          if (q.end || q.done || !q.e || !roadInjury(q.e) || !close(s, q, 17)) continue;
          busy = true;
          // incidents.js times out a stalled job. A new patient, arrival,
          // treatment and loading are real progress, once per patient.
          // Repeated retries for one casualty cannot hold a patrol forever.
          const phase = q.e.bed ? 4 : q.e.state === 'treating' ? 3 : q.run?.state === 'there' ? 2 : 1;
          if (phase > (progress.get(q.e) || 0)) { progress.set(q.e, phase); j.t = 0; }
        }
        clear = busy ? 0 : clear + .5;
        yield* wait(j, .5);
      }
      if (j.over) return;
      j.phase = 'clear'; n.act(null);
      for (const i of [1, 0]) if (!n.down && s.props.cones[i].on) yield* cone(j, s, n, i, false);
      if (j.over) return;
      j.phase = 'return'; yield* home(j);
    } finally { retire(s, true); }
  }
  let scan = 0;
  function frame(dt, now, addOb) {
    if (!dt) return;
    if ((scan -= dt) <= 0) { scan = .25; watch(time()); }
    for (const s of sites) if (s.props) {
      const k = st.car, v = st.mode === 'drive' && k?.pos && !(k.agl > 1) && close(s, k.pos, 60);
      const spec = v && G()?.fleet?.currentSpec;
      s.props.step(dt, v ? { x: k.pos.x, z: k.pos.z, fx: -Math.sin(k.yaw), fz: -Math.cos(k.yaw),
        half: (spec?.length || 4.6) / 2, wide: (spec?.width || 1.85) / 2, v: k.speed || 0 } : null);
      for (const q of s.props.cones) if (q.on && q.tip < 1) addOb?.(q.x, q.y, q.z, .22, 1, q);
    }
  }
  const api = { sites, frame, wait, until, up, live, home, send, leave,
    dispose() {
      for (const s of sites) retire(s);
      if (dispatch.roadside === api) delete dispatch.roadside;
    },
  };
  return dispatch.roadside = api;
}
