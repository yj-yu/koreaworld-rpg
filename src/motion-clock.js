// When a long draw holds back the next animation frame the main thread
// can sometimes still move people and prepare the next street. Borrow
// time from the same clock. Never count those turns as extra pictures.
export function motionClock(clock, active, step, now = () => performance.now(), later = setTimeout) {
  let pending = false;
  function advance(raw, frame) {
    // Keep at most 200 ms of physics after a synchronous compile. Keep
    // the last slice for the regular frame when it beats the timer.
    const n = Math.min(4, Math.ceil(raw / .05));
    const slice = raw / n;
    for (let i = frame; i < n; i++) step(Math.min(.05, slice), Math.min(1, raw) / n);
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
    clock.between = 0;
    if (clock.span <= .05 || !active()) return raw;
    schedule();
    return raw > .05 ? advance(raw, 1) : raw;
  };
}
