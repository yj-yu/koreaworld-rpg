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
export function frameGuard({ aim = 30, actions = {}, slowFor = 3, settle = 4, upAfter = 20, maxWait = 320, grace = 0, deep = false } = {}) {
  const stack = [];
  let slow = 0, calm = 0, since = 1e9, wait = upAfter, lastUp = -1e9, t = 0, dprSteps = 0, noQuality = -1, trial = null;
  let lastFps = 0;
  const state = { cpuBound: false, far: false, steps: stack, get wait() { return wait; },
    // A jump to another place loads a whole street at once: the next measured seconds say nothing about the device.
    rest(seconds) { grace = Math.max(grace, seconds); slow = calm = 0; },
  };

  function down(cpu) {
    const tries = [], far = state.far;
    if (!cpu && dprSteps < (far || deep ? 6 : 2) && actions.dpr) tries.push(['dpr', () => actions.dpr(far ? .8 : .88)]);
    if (actions.reflect && !stack.some(s => s[0] === 'reflect')) tries.push(['reflect', actions.reflect]);
    // When the CPU is the limit a lower preset helps little and costs a lot of the picture:
    // at most one preset step, kept only if it really raised the frame rate (see the trial below).
    if (actions.quality && t >= noQuality && !(cpu && stack.some(s => s[0] === 'quality'))) tries.push(['quality', actions.quality]);
    for (const [name, act] of tries) {
      const undo = act();
      if (!undo) continue;
      if (name === 'dpr') dprSteps++;
      stack.push([name, undo, t]);
      if (name === 'quality' && cpu) trial = { fps: lastFps, at: t };
      return name;
    }
    return null;
  }

  function up() {
    const s = stack.pop();
    if (!s) return null;
    if (s[0] === 'dpr') dprSteps--;
    s[1]();
    lastUp = t;
    return s[0];
  }

  // fps: frames in the last second; work: mean main-thread ms per frame; cap: frame cap or 0.
  state.sample = (fps, work, cap = 0) => {
    t++; since++;
    if (!(fps > 0)) { slow = calm = 0; return null; }
    if (grace > 0) { grace--; return null; }
    const goal = cap ? Math.min(aim, cap * .9) : aim, frame = 1000 / fps;
    // A preset step taken while CPU bound must raise the frame rate by a tenth, or it is undone and
    // not tried again for five minutes.
    if (trial && t - trial.at >= settle + 2) {
      const top = stack[stack.length - 1], ok = fps >= trial.fps * 1.1;
      trial = null;
      if (!ok && top?.[0] === 'quality') { up(); noQuality = t + 300; since = 0; slow = 0; lastFps = fps; return '+quality'; }
    }
    lastFps = fps;
    state.cpuBound = work > .7 * frame;
    state.far = !state.cpuBound && fps < goal * .5;
    // A display held at 30 Hz (Low Power Mode, battery saver) with little work per frame is not slow.
    const held = fps >= 28.5 && fps <= 31.5 && work < .5 * frame;
    if (fps < goal && !held) {
      calm = 0;
      if (++slow < slowFor || since < (state.far ? 2 : settle)) return null;
      // Needed again soon after an undo: wait longer before the next try.
      if (t - lastUp < 12) wait = Math.min(maxWait, wait * 2);
      const name = down(state.cpuBound);
      if (name) { since = 0; slow = 0; }
      return name && '-' + name;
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
