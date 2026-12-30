// One queue for everything that is put together a few milliseconds at a time while the player moves: signs, gates, lamps,
// stairs, garages and so on. Each of these used to ask for its own animation frame and took 1 to 4 ms of it. Alone that is
// little, but on the way into a new street a dozen of them work at once, and their shares added up to a dropped frame.
// Here they stand in line: a frame serves them in order until its share is used up, the rest wait at the front for the next one.
//   raf = nextTurn(step)   like requestAnimationFrame(step): step is called once, works for its own few ms and asks again
//   dropTurn(raf)          like cancelAnimationFrame(raf)
export const SHARE = 4; // ms of a frame for all of them together
const LEAST = 1.5; // The next one starts only while at least this much of the share is left: most of them work for 2 ms or more.

const line = [], S = { longest: 0, turns: 0, waited: 0, get waiting() { return line.length; } };
let ids = 0, asked = null, cover;
if (typeof globalThis.document !== 'undefined') globalThis.__buildTurns = S;

// Behind the loading screen nobody sees a long frame: everyone works in every frame, so that the street is ready sooner.
function covered() {
  const d = globalThis.document;
  if (!d?.getElementById) return false;
  if (!cover?.isConnected) cover = d.getElementById('loading');
  return !!cover?.style && cover.style.display !== 'none';
}

function ask() {
  const frame = globalThis.requestAnimationFrame || (f => setTimeout(f, 16));
  if (asked === frame) return;
  asked = frame;
  frame(serve);
}

function serve(now) {
  asked = null;
  const t0 = performance.now(), all = covered();
  // Those who ask again during this frame have a higher number: they stand behind the ones that wait already, and are not served twice.
  const last = ids;
  try {
    while (line.length && line[0].id <= last) {
      const q = line.shift();
      S.turns++;
      try { q.step(now); } catch (e) { fail(e); }
      if (!all && performance.now() - t0 > SHARE - LEAST) break;
    }
  } finally {
    for (const q of line) if (q.id <= last) S.waited++;
    S.longest = all ? S.longest : Math.max(S.longest, performance.now() - t0);
    if (line.length) ask();
  }
}

// A step that throws must not take the turns of the others with it. It is reported as an error of its own, as before.
function fail(e) {
  if (globalThis.reportError) globalThis.reportError(e); else setTimeout(() => { throw e; });
}

export function nextTurn(step) {
  const id = ++ids;
  line.push({ id, step });
  ask();
  return id;
}

export function dropTurn(id) {
  const i = id ? line.findIndex(q => q.id === id) : -1;
  if (i >= 0) line.splice(i, 1);
}
