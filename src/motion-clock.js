// When a long draw holds back the next animation frame the main thread
// can sometimes still move people and prepare the next street. Borrow
// time from the same clock. Never count those turns as extra pictures.
//
// step(dt, wall, whole): most turns only have to move the player, so that they get
// as far as the clock says. The city around them (people, signs, lamps, weather)
// costs several times more, and stepping it four times after every stall made the
// stall longer: with a slow processor nine tenths of each frame went into it. It
// gets one whole turn with each picture, and one every 100 ms while a draw keeps
// the pictures waiting and the main thread has nothing else to do.
// What the short turns leave to the city. cars() and rest() take the length of
// a turn and give the time to step now, or 0 when it waits for a later turn.
export function cityTime() {
  let cars = 0, rest = 0;
  return {
    cars(dt, wait) {
      const t = Math.min(.1, cars + dt);
      cars = wait ? t : 0;
      return wait ? 0 : t;
    },
    rest(dt, wait) {
      const t = Math.min(.2, rest + dt);
      rest = wait ? t : 0;
      return wait ? 0 : t;
    },
  };
}

export function motionClock(clock, active, step, now = () => performance.now(), later = setTimeout) {
  let pending = false, waited = 0;
  function advance(raw, frame) {
    // Keep at most 200 ms of physics after a synchronous compile. Keep
    // the last slice for the regular frame when it beats the timer.
    const n = Math.min(4, Math.ceil(raw / .05));
    const slice = raw / n;
    if (!frame) waited += raw;
    for (let i = frame; i < n; i++) {
      const whole = !frame && i === n - 1 && waited > .095;
      if (whole) waited = 0;
      step(Math.min(.05, slice), Math.min(1, raw) / n, whole);
    }
    return Math.min(1, raw) / n;
  }
  function wake() {
    pending = false;
    if (now() - clock._t < 45 || !active()) return;
    schedule();
    const raw = clock.getDelta();
    clock.between += raw;
    advance(raw, 0);
  }
  function schedule() {
    if (!pending) {
      pending = true;
      later(wake, 50);
    }
  }
  clock.between = 0;
  clock.frame = raw => {
    clock.span = raw + clock.between;
    clock.between = waited = 0;
    if (clock.span <= .05 || !active()) return raw;
    schedule();
    return raw > .05 ? advance(raw, 1) : raw;
  };
}
