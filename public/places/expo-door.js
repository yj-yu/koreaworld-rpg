// Keep the city building solid. Doors are usable from the public pavement,
// both with the interaction key and by walking up to the threshold.
export function doorVisit(K, site, doors, label) {
  let pending = false,
    hall,
    armed = true;
  const st = K.g.st;
  function check(d) {
    if (K.closed || !K.onFoot() || st.bike || hall || pending) return false;
    const p = K.p;
    if (Math.hypot(p.x - d.x, p.z - d.z) > d.r) return false;
    return Math.abs(p.y - K.ground(p.x, p.z, p.y)) < 2;
  }
  async function enter(d) {
    if (!check(d)) return;
    pending = true;
    armed = false;
    const from = st.tpFrom;
    const valid = () =>
      !K.closed && K.onFoot() && !st.bike && from === st.tpFrom && Math.hypot(K.p.x - d.x, K.p.z - d.z) < d.r;
    try {
      const { enterExpo } = await import('./expo-hall.js');
      if (!valid()) return;
      K.g.hands?.react?.('open_door', { seconds: 0.8 });
      hall = await enterExpo(
        K,
        site,
        d.entry,
        () => {
          hall = null;
        },
        valid,
      );
    } catch (e) {
      console.warn('[places]', site, e);
      if (!K.closed) K.toast('문이 열리지 않아요. 잠시 뒤에 다시 와 주세요');
    } finally {
      pending = false;
    }
  }
  for (const d of doors) {
    d.icon = '🚪';
    d.label = label;
    d.run = () => enter(d);
    d.ok = () => check(d);
  }
  return {
    near(x, z, out) {
      for (const d of doors) K.prompt(out, d);
    },
    tick() {
      if (hall || pending || !K.onFoot()) return;
      const p = K.p,
        v = K.g.velVec;
      let close = false;
      for (const d of doors) {
        if (!d.auto || Math.abs(p.x - d.x) > 10 || Math.abs(p.z - d.z) > 10) continue;
        const dx = p.x - d.x,
          dz = p.z - d.z,
          s = Math.sin(d.yaw),
          c = Math.cos(d.yaw);
        const depth = dx * s + dz * c;
        if (Math.abs(dx * c - dz * s) > d.auto || depth > 2.4 || depth < -2.2) continue;
        close = true;
        if (armed && depth < 0.6 && v && v.x * s + v.z * c < -0.22) {
          enter(d);
          break;
        }
      }
      if (!close) armed = true;
    },
    dispose() {
      hall?.exit(true, true);
    },
  };
}
