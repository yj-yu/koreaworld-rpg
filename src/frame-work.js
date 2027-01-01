// One allowance per frame for work that can wait: building managers, shaping models, painting sheets.
// Before this every module cut its own work into slices of a few ms from its own timers, so ten slices could land in one frame,
// and the big one-off builds after the start (traffic 1 s, landmarks 0.3 s on a slow machine) were not cut at all.
//   run(steps)   an iterator (generator). It goes on a piece at a time after frames and resolves with its return value.
//   turn()       for async code: `await turn()` goes on when a frame has room. One such piece runs per frame.
//   pump(used)   the main loop calls this after drawing, with the ms the frame has already taken.
// Pieces run in the order they were asked for, so results do not depend on the machine's speed.
const now = () => performance.now();
export const runAll = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };

export function createFrameWork({ room = 14, least = 4, most = 8, idle = 60, later = (f, ms) => setTimeout(f, ms) } = {}) {
  const jobs = [], turns = [];
  let last = -1e9, waiting = false, wide = 0, slowest = 0;
  // Only iterators count here. A turn goes on after this call returns, so at most one is given each time.
  function spend(ms) {
    const t0 = now();
    while (jobs.length) {
      const job = jobs[0], t = now();
      let r;
      try { r = job.steps.next(); } catch (e) { jobs.shift(); job.fail(e); continue; }
      slowest = Math.max(slowest, now() - t);
      if (r.done) { jobs.shift(); job.done(r.value); }
      if (now() - t0 >= ms) return;
    }
    turns.shift()?.();
  }
  // Nobody pumps behind the start screen, in a hidden tab or underground: a timer takes over so that nothing waits forever.
  function watch() {
    if (waiting) return;
    waiting = true;
    // Behind the loading screen every gap between two pictures is used.
    const shut = () => wide > 16;
    later(() => {
      waiting = false;
      if (!jobs.length && !turns.length) return;
      if (shut() || now() - last > idle) spend(wide || most * 2);
      watch();
    }, now() - last > idle || shut() ? 0 : idle);
  }
  return {
    run(steps) { return new Promise((done, fail) => { jobs.push({ steps, done, fail }); watch(); }); },
    turn() { return new Promise(done => { turns.push(done); watch(); }); },
    pump(used = 0) { last = now(); if (jobs.length || turns.length) spend(wide || Math.max(least, Math.min(most, room - used))); },
    // While the loading screen still covers the city, frames may be long and the work should end sooner.
    cover(ms = 0) { wide = ms; },
    // ms a layer with an allowance of its own may take on top while nobody sees the frames, else 0.
    get extra() { return wide > 16 ? wide : 0; },
    get pending() { return jobs.length + turns.length; },
    get slowest() { return slowest; },
  };
}
// One for the whole page. Modules outside the bundle reach it as globalThis.__koopWork (it may be missing in tests).
export const work = globalThis.__koopWork ||= createFrameWork();
