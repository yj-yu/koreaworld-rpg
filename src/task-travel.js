// One trip owns the controls. A phone contact and an unrelated quest can
// both stay on the map. Pending route loads must not reclaim the controls.
export function taskTravel(map, st, io) {
  let trip = null;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function current(t) {
    const g = t.goal;
    return trip === t && (g === map.phoneGoal || g === map.mission()) &&
      g.phase === t.phase && Number.isFinite(g.x + g.z) &&
      (g.live ? g.present?.() !== false : g.x === t.x && g.z === t.z);
  }
  function stop() {
    const old = trip;
    trip = null;
    old?.walker?.stop();
    if (old?.flight && old.flight === io.fly.dest) io.stopFly();
    if (old?.car) old.car.autopilot(false);
  }
  map.travelTarget = () => trip && current(trip) ? trip.goal : map.phoneGoal || map.mission();
  map.walkRoute = () => trip?.walker?.job;
  map.moving = goal => goal ? trip?.goal === goal && current(trip)
    : !!trip || io.fly.on || !!io.traffic()?.autopiloting;
  map.flyingTo = goal => !!trip?.flight && trip.goal === goal && trip.flight === io.fly.dest;

  function fly(t) {
    io.takeoff();
    const g = t.goal;
    const end = t.door?.landing || t.door || t;
    io.fly.start({ x:end.x, z:end.z, label:g.targetName || g.name || g.label, task:true, apron:!!t.door });
    t.flight = io.fly.dest;
  }
  const walkInterrupted = () => st.mode !== 'walk' || st.seat || st.metro || st.airRide ||
    io.traffic()?.riding || io.interrupted?.();
  // Imports and route searches can settle after boarding, before the next
  // frame can cancel this trip. A failed path must not launch the suit then.
  function resumeWalk(t) {
    if (trip !== t) return false;
    if (current(t) && !walkInterrupted()) return true;
    stop();
    return false;
  }
  async function walk(t) {
    try {
      t.walker ??= await io.walker();
      if (!resumeWalk(t)) return;
      if (t.goal.live) {
        t.x = t.goal.x;
        t.z = t.goal.z;
        if (!t.door && distance(t,st.pos) > 600) return start(t.goal);
      }
      const end = t.door || t;
      const result = await t.walker.go(end.x,end.z,t.door ? { r:2, goalR:3 } : { r:t.goal.near ? 2 : 4 });
      if (!resumeWalk(t)) return;
      if (result === 'stopped') return stop();
      if (result === 'arrived') {
        if (t.goal.live && distance(t,t.goal) > 3 && distance(st.pos,t.goal) > 4)
          return start(t.goal);
        if (t.landed || (t.door ? distance(st.pos,end) < 6 : distance(st.pos,t.goal) < 24)) return stop();
      }
    } catch {
      if (!resumeWalk(t)) return;
    }
    t.walker?.stop();
    t.walker = null;
    if (t.landed) return stop();
    io.fallback();
    fly(t);
  }
  async function start(goal,landed = false) {
    stop();
    if (io.fly.on) io.stopFly();
    if (io.traffic()?.autopiloting) io.traffic().autopilot(false);
    // Capture the requested mode before automatic takeoff changes it.
    const door = st.mode === 'walk' && goal.walkTo;
    const t = trip = { goal, x:goal.x, z:goal.z, phase:goal.phase, landed, door };
    if (st.mode === 'walk' && distance(door || t,st.pos) <= 600 && !st.seat && !io.traffic()?.riding)
      return walk(t);
    if (st.mode === 'drive' && !io.aircraft()) {
      t.loading = true;
      try {
        const car = await io.loadTraffic();
        t.loading = false;
        if (trip !== t) return;
        if (!current(t) || st.mode !== 'drive' || io.aircraft()) return stop();
        t.car = car;
        if (!car.autopilot(true,goal.x,goal.z)) stop();
      } catch {
        if (trip !== t) return;
        const report = current(t) && st.mode === 'drive' && !io.aircraft();
        stop();
        if (report) io.driveError();
      }
      return;
    }
    fly(t);
  }
  map.travel = goal => {
    if (!goal || (goal !== map.phoneGoal && goal !== map.mission()) || !Number.isFinite(goal.x + goal.z)) return;
    return map.moving(goal) ? stop() : start(goal);
  };
  return {
    stop,
    get goal() { return trip?.goal; },
    landed() {
      const t = trip;
      if (!t?.flight) return;
      if (current(t) && distance(t.door || t.goal,st.pos)>5) start(t.goal,true);
      else stop();
    },
    step(dt) {
      const t = trip;
      if (!t) return;
      if (!current(t)) return stop();
      if (t.flight) {
        if (io.fly.dest !== t.flight) return stop();
        if (t.goal.live && distance(t,t.goal)>12) {
          t.x = t.goal.x;
          t.z = t.goal.z;
          fly(t);
        }
        return;
      }
      if (t.car) {
        if (st.mode !== 'drive' || !t.car.autopiloting) stop();
        return;
      }
      if (t.loading) {
        if (st.mode !== 'drive' || io.aircraft()) stop();
        return;
      }
      if (walkInterrupted()) return stop();
      // Follow a moving contact in useful steps, without restarting the path
      // search after every small change in the citizen's position.
      if (t.goal.live && t.walker && distance(t,t.goal)>7) {
        start(t.goal);
        return;
      }
      t.walker?.step(dt);
    },
  };
}
