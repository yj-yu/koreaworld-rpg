// A module that is there only while the player is near its place (docs/LOCAL-FEATURES.md): asked for on arrival, once, and let go on leaving, also in the
// middle of loading.
export function createNear(load, make) {
  let it = null;
  let asked = false;
  let wanted = false;
  function leave() {
    wanted = false;
    it?.dispose();
    it = null;
  }
  return {
    get stats() { return it?.stats || null; },
    /** near: whether the place is in sight. The rest goes to the tick of the module */
    tick(near, ...rest) {
      if (!near) return leave();
      wanted = true;
      if (it) return it.tick(...rest);
      if (asked) return;
      asked = true;
      load().then(m => { if (wanted) it = make(m); }).catch(e => console.warn('[near]', e)).finally(() => { asked = false; });
    },
    dispose: leave,
  };
}
