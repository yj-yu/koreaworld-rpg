// What the unnamed walkers of the far crowd (ambient-crowd.js) say: one line over the head for a few seconds. bubble(o, at): speech-bubble.js.
// No THREE and no DOM.
const { hypot } = Math;
const HEARD = 40, TOP = 1.95; // m from the player, m over the feet

/** S: createAmbientSim(). ear: the player { x, z } */
export function createWalkerVoices(S, bubble, ear) {
  const list = new Map(); // walker -> { say, line, wait, left }
  function hush(i) { const v = list.get(i); if (v) { bubble(v, null); list.delete(i); } }
  return {
    hush, list,
    /** s: for how long, wait: seconds until they open their mouth */
    say(i, line, s = 2.4, wait = 0) { const v = list.get(i) || {}; Object.assign(v, { line, wait, left: s }); list.set(i, v); },
    talks: i => list.has(i),
    frame(dt) {
      for (const [i, v] of list) {
        if (v.wait > 0) { v.wait -= dt; continue; } v.say = v.line;
        if ((v.left -= dt) <= 0 || !S.ch[i] || hypot(S.x[i] - ear.x, S.z[i] - ear.z) > HEARD) hush(i); else bubble(v, { x: S.x[i], y: S.y[i] + TOP, z: S.z[i] });
      }
    },
  };
}
