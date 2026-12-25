// What the loading screens wait for, and how far along it is. The start screen (src/main.js) and a jump to another
// place (safeTeleport) use the same rule: the city is shown once streets, buildings, props and people stand still.
import { loadRoom } from './room-transition.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

// Work still to come around the player. `need` lists things that must exist first (a body, the cars): each counts as several jobs.
export function remaining(G, props = [], need = []) {
  const s = G.streamer.stats();
  return s.inFlight + s.queued + s.commitQueueLen + Math.min(6, G.streamer.pendingUploads || 0) + (globalThis.__koopWork?.pending || 0)
    + props.reduce((n, p) => n + (p?.busy ? 1 : 0), 0) + need.reduce((n, f) => n + (f() ? 0 : 4), 0);
}

// Resolves true once nothing is left for `calm` drawn frames in a row. The share done goes to on(0..1).
// A slow line or a file that never answers must not keep the player out: false after `stall` ms without any progress, and after ms in all.
export async function settle(G, { props = () => [], need = [], ms = 15000, stall = 5000, calm = 3, on, live = () => true } = {}) {
  const t0 = performance.now();
  let most = 1, least = Infinity, moved = t0, quiet = 0, frame = G.worldFrames;
  while (live() && performance.now() - t0 < ms && performance.now() - moved < stall) {
    G.streamer.flushCommits?.(6); // nobody sees these frames: put finished tiles up in larger slices
    const n = remaining(G, props(), need);
    most = Math.max(most, n);
    if (n < least || !n) { least = n; moved = performance.now(); }
    on?.(1 - n / most);
    if (n) quiet = 0;
    else if (G.worldFrames !== frame) quiet = G.zeroHitch.info.skips ? 0 : quiet + 1;
    frame = G.worldFrames;
    if (quiet >= calm) return true;
    await wait(40);
  }
  return false;
}

// A bar that only moves forward. Between two reports it creeps towards `ceil`, so that a long download never looks frozen.
export function meter(draw, every = 80) {
  let at = 0, goal = 0, ceil = .1;
  const step = () => {
    at = Math.min(1, at + Math.max((goal - at) * .3, (ceil - at) * .012, 0));
    draw(at);
  };
  const timer = setInterval(step, every);
  return {
    to(v, top = ceil) { goal = Math.max(goal, v); ceil = Math.max(ceil, top); },
    full() { clearInterval(timer); draw(at = 1); },
    stop() { clearInterval(timer); },
    get at() { return at; },
  };
}

// The screen of a jump. go(report) moves the player and resolves false when the trip did not happen.
export async function travel(G, name, go, { props, off } = {}) {
  // Another screen already hides the city: only move.
  if (document.querySelector('#room-transition, #crossing')) return go();
  const work = globalThis.__koopWork;
  try {
    return await loadRoom('travel', name || '순간이동', async (live, show) => {
      const bar = meter(show);
      try {
        bar.to(0, .55);
        const r = await go(f => bar.to(f * .55));
        if (r === false || !live()) return r;
        // The street stands. From here it is only filled in, behind larger slices of work.
        show(bar.at, '거리와 사람을 놓고 있어요');
        bar.to(.55, .97);
        work?.cover(24);
        await settle(G, { props, live, on: f => bar.to(.55 + f * .4) });
        bar.full();
        return r;
      } finally { bar.stop(); work?.cover(0); }
    });
  } catch (e) {
    if (e.message !== 'called off') throw e;
    off?.();
    return false;
  }
}
