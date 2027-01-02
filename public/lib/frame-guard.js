// Keeps play smooth on the WebGL path when frames run slow for a few seconds.
// Reads two numbers each second: the frame rate and the main thread's own work
// per frame. Work close to the whole frame means the CPU is the limit, and fewer
// pixels would not help; otherwise the GPU (or the compositor) is waiting.
//
// Steps follow CLAUDE.md section 4: resolution only when GPU bound, then the
// costliest effects (street reflections, then the quality preset, which turns off
// shadows and shortens detail ranges). People and cars are not cut here: the far
// crowd and the extra cars already shrink by frame time on their own.
//
// Every step is undone in reverse order once there is clear headroom for a while.
// A step that is undone and then needed again within a short time doubles the
// wait before the next try, so the picture does not flicker between settings.
//
// actions: { dpr(scale) -> undo fn | null, reflect() -> undo fn | null,
//            quality() -> undo fn | null } ; any may be missing.
// deep: allow all six resolution steps although play is not far behind (the lowest preset, public/lib/lite.js).
// grace: measured seconds ignored at the start (loading and first shader builds).
// Far behind (under half the goal while the GPU is the limit, a weak integrated chip): larger and more
// resolution steps, a shorter settle, and state.far tells the quality action that a preset step is allowed
// even where it is otherwise not (desktops): at 5 fps a one-off shader rebuild costs less than staying.
//
// Half the screen's rate. A graphics card that needs a little more than one refresh for a picture shows every second
// one: a card a tenth too slow for 60 runs at 30, with the main thread idle most of the frame. That looks exactly like
// a screen held at 30 Hz (Low Power Mode), which is not slow and is left alone. `peak`, the fastest rate the screen
// has shown lately, tells the two apart: a held screen never shows more than its 30.
// With a faster screen the resolution steps are a run to win that rate back: up to four of them (state.half lets the
// action go as low as for a chip that is far behind), judged by the mean rate, since a mix of short and long frames
// is no rhythm. A run that gets there stays, and the rate it won is what counts as slow from then on. A run that does
// not get there with its last step is undone whole, and the 30 is left alone like a held screen for five minutes,
// then ten and so on: nobody keeps a softer picture at the same 30. With its last step taken, a run that shows a fifth
// more pictures than it began with keeps its steps: that is no longer the same 30.
// (Apple M5, High, by the pictures really shown: at 2560 x 1440, 33 a second at full size and 57 with the world at 0.6;
// at 3840 x 2160, 17 at full size, 25 after the two ordinary steps and 33 at 0.6. The "30 and 60" first written here
// were counts of the browser's callbacks, see frameMeter below.)
export function frameGuard({ aim = 30, actions = {}, slowFor = 3, settle = 4, upAfter = 20, maxWait = 320, grace = 0, deep = false } = {}) {
  const stack = [];
  let slow = 0, calm = 0, since = 1e9, wait = upAfter, lastUp = -1e9, t = 0, dprSteps = 0, noQuality = -1, trial = null;
  let run = null, rested = -1, rest = 300; // run: { goal: the rate to win back, n: its steps on the stack, from: the pictures a second it began with, low: seconds on end with too little won }; rested: no new run before
  let lastFps = 0, lastMean = 0;
  const state = { cpuBound: false, far: false, steps: stack, get wait() { return wait; }, get half() { return !!run; },
    // A jump to another place loads a whole street at once: the next measured seconds say nothing about the device.
    rest(seconds) { grace = Math.max(grace, seconds); slow = calm = 0; },
  };

  // rhythm: the rate to win back when the frames come at half the screen's rate, else 0.
  function down(cpu, rhythm) {
    const tries = [], far = state.far;
    if (rhythm && !run && actions.dpr) run = { goal: rhythm, n: 0, from: lastMean || lastFps, low: 0 };
    if (!cpu && dprSteps < (far || deep ? 6 : run ? 4 : 2) && actions.dpr) tries.push(['dpr', () => actions.dpr(far ? .8 : .88)]);
    if (actions.reflect && !stack.some(s => s[0] === 'reflect')) tries.push(['reflect', actions.reflect]);
    // When the CPU is the limit a lower preset helps little and costs a lot of the picture:
    // at most one preset step, kept only if it really raised the frame rate (see the trial below).
    if (actions.quality && t >= noQuality && !(cpu && stack.some(s => s[0] === 'quality'))) tries.push(['quality', actions.quality]);
    // No resolution step is left and the rate is not all back. What the steps did win stays while it is a fifth more
    // pictures than the run began with: 33 that became 56, or 25 that became 33, is no longer the same 30. Less than that
    // for five seconds on end, and the run has failed. (Counted by the pictures really shown, a run that has won still
    // has a second or two under its goal on a busy street: giving everything up for that put the picture back to 33 a
    // second for five minutes.) When the scripts are the limit no pixel count helps, and it ends at once.
    const spent = () => {
      if (cpu) return give();
      run.low = (lastMean || lastFps) >= run.from * 1.2 ? 0 : run.low + 1;
      return run.low >= 5 ? give() : null;
    };
    for (const [name, act] of tries) {
      if (run && name !== 'dpr') return spent();
      const undo = act();
      if (!undo) continue;
      if (name === 'dpr') { dprSteps++; if (run) run.n++; }
      stack.push([name, undo, t]);
      if (name === 'quality' && cpu) trial = { fps: lastFps, at: t };
      return name;
    }
    return run ? spent() : null;
  }

  function up() {
    const s = stack.pop();
    if (!s) return null;
    if (s[0] === 'dpr') { dprSteps--; if (run && run.n && !--run.n) run = null; }
    s[1]();
    lastUp = t;
    return s[0];
  }

  // Undo a run that did not win the rate back, and leave the frames alone for a while, longer after every failure.
  function give() {
    const taken = run.n, before = lastUp;
    run = null; rested = t + rest; rest = Math.min(2400, rest * 2);
    let undone = 0;
    while (undone < taken && stack.length && stack[stack.length - 1][0] === 'dpr') { up(); undone++; }
    lastUp = before; // this undo is no sign that a step was given back too early
    return undone ? 'run' : null;
  }

  // fps: frames in the last second; work: mean main-thread ms per frame; cap: frame cap or 0;
  // peak: the fastest rate the screen has shown lately, 0 when nobody knows; mean: frames really shown in that second,
  // where fps comes from the usual gap between two (a mix of short and long gaps then reads as the short ones).
  state.sample = (fps, work, cap = 0, peak = 0, mean = fps) => {
    t++; since++;
    if (!(fps > 0)) { slow = calm = 0; return null; }
    if (grace > 0) { grace--; return null; }
    // A cap that does not divide the screen's rate (30 on 75, 50 or 144 Hz) is kept with long and short gaps in turn, and
    // the usual gap can be the long one: 25 read where all 30 are shown. With the cap's pictures all there, they count.
    if (cap && mean >= cap * .97 && mean > fps) fps = mean;
    const goal = cap ? Math.min(aim, cap * .9) : aim, frame = 1000 / fps;
    // A preset step taken while CPU bound must raise the frame rate by a tenth, or it is undone and
    // not tried again for five minutes.
    if (trial && t - trial.at >= settle + 2) {
      const top = stack[stack.length - 1], ok = fps >= trial.fps * 1.1;
      trial = null;
      if (!ok && top?.[0] === 'quality') { up(); noQuality = t + 300; since = 0; slow = 0; lastFps = fps; return '+quality'; }
    }
    lastFps = fps; lastMean = mean;
    state.cpuBound = work > .7 * frame;
    state.far = !state.cpuBound && fps < goal * .5;
    // A display held at 30 Hz (Low Power Mode, battery saver) with little work per frame is not slow. One that has shown
    // more lately is not held: there the graphics card takes two refreshes for a picture, and a run may win the rate back.
    const even = fps >= 28.5 && fps <= 31.5 && work < .5 * frame, faster = peak > 40 && t >= rested;
    const held = even && !faster && !run, rhythm = even && faster ? Math.min(peak, cap || peak) * .92 : 0;
    if (run && Math.min(fps, mean) >= run.goal) rest = 300, run.low = 0; // a good second ends a row of poor ones. Won: the next run, if it ever comes to one, waits the short time again
    if (held ? false : run ? Math.min(fps, mean) < run.goal : fps < goal) {
      calm = 0;
      // A run is a chase: two seconds between its steps, as for a chip that is far behind.
      if (++slow < (run ? 2 : slowFor) || since < (state.far || run ? 2 : settle)) return null;
      // Needed again soon after an undo: wait longer before the next try.
      if (t - lastUp < 12) wait = Math.min(maxWait, wait * 2);
      const name = down(state.cpuBound, rhythm);
      if (name) { since = 0; slow = 0; }
      return name && (name === 'run' ? '+dpr' : '-' + name);
    }
    slow = 0;
    // Headroom: comfortably above the goal with the main thread not near full.
    const room = fps >= goal * 1.12 || (cap && fps >= cap * .97);
    calm = room && work < .55 * Math.max(frame, 1000 / goal) ? calm + 1 : 0;
    if (!stack.length || calm < wait || since < settle) return null;
    calm = 0; since = 0;
    const name = up();
    return name && '+' + name;
  };
  return state;
}

// What the guard is told each second (public/ui/menu.js).
// The browser calls back once for every refresh of the screen, also for a refresh that the game lets pass because the graphics
// card is still at the last picture (src/main.js loop, src/startup.js gpuLead). Counted by the callbacks, an Apple M5 at
// 2560 x 1440 "ran at 60" while it showed 33 pictures a second, and the guard left it alone. So the callbacks only say what the
// screen can show, and a callback counts as a picture when the game has drawn a world frame since the one before.
//   tick(t, frame, work)  t: the callback's time in ms; frame: the game's count of world frames, or null for a scene that draws
//                         by itself on every callback (window.__loopHook); work: main-thread ms of the game's last frame.
//   take()                once a second: { gap: the usual ms between two pictures, mean: pictures really shown a second,
//                         screen: the rate of the screen itself (its second shortest refresh: one odd one does not count),
//                         work: the usual main-thread ms of a frame }. All 0 when nothing was drawn.
export function frameMeter(limit = 600) {
  const shown = [], works = [], ticks = [];
  const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0;
  let lastT = 0, lastShown = 0, lastFrame = null;
  return {
    tick(t, frame, work = 0) {
      const step = lastT && t > lastT ? t - lastT : 0;
      lastT = t;
      if (step && ticks.length < limit) ticks.push(step);
      if (frame == null) { // every callback is a picture
        if (step && shown.length < limit) { shown.push(step); works.push(work); }
        lastShown = t; lastFrame = null;
        return;
      }
      if (frame === lastFrame) return;
      // Two world frames between two callbacks (the loop also runs from a timer) share the time.
      if (lastFrame != null && frame > lastFrame && t > lastShown && shown.length < limit) { shown.push((t - lastShown) / (frame - lastFrame)); works.push(work); }
      lastFrame = frame; lastShown = t;
    },
    take() {
      const span = shown.reduce((a, b) => a + b, 0), mean = span > 0 ? shown.length * 1000 / span : 0;
      const gap = med(shown), work = med(works);
      ticks.sort((x, y) => x - y);
      const screen = ticks[1] > 0 ? 1000 / ticks[1] : 0;
      shown.length = works.length = ticks.length = 0;
      return { gap, mean, screen, work };
    },
  };
}
