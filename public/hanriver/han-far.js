// Han River pieces far from a street-level view (out of bundle, run from han-water.js's update loop).
// From the street, buildings hide the river beyond about two kilometres, but its water, bridges, piers, boats,
// pools and bridge names were still submitted: about ten draw calls in Myeongdong (phone budget 120).
// They are hidden while the eye is near the ground and far from the water, and come back before they could show.
// Seen from above (flight, hills, tall roofs) everything stays. ?hanfar=0 or __koopHanFar = 0 turns this off.
const NAMES = ['han-river-system', 'hangang-piers', 'hangang-boats', 'hangang-cruiser', 'hangang-pools-water', 'hangang-pools-rim',
  'han-bridge-names', 'han-bridge-name-stones'];
// Metres. Pools and piers lie within about 300 m of the water, so hide only past 2.3 km and show again under 2.1 km.
export const HIDE = 2300, SHOW = 2100, LOW = 35, HIGH = 45;

// Metres from (x, z) to the edge of the river. The centre line [x, z, width] stays in memory. The water mesh does not:
// it drops its vertices after the upload, so reading them hid the river from people standing on its bank.
export function waterDistance(spine, x, z) {
  let best = Infinity;
  for (let i = 0; i + 1 < spine.length; i++) {
    const [ax, az, aw] = spine[i], [bx, bz, bw] = spine[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - (aw + (bw - aw) * t) / 2);
  }
  return Math.max(0, best);
}

// far: current state; returns the new one. Hysteresis on both distance and height so the river never flickers.
export function decide(far, dist, height) {
  if (far) return dist > SHOW && height < HIGH;
  return dist > HIDE && height < LOW;
}

export function createHanFar({ scene }) {
  let far = false, frame = 0;
  const hidden = [];
  const off = () => globalThis.__koopHanFar === 0 || /[?&]hanfar=0/.test(globalThis.location?.search || '');
  const show = () => { for (const o of hidden.splice(0)) o.visible = true; far = false; };
  return {
    update() {
      if (++frame % 15) return;
      const g = globalThis.__game, cam = g?.camera;
      if (!cam || off()) { if (far) show(); return; }
      const spine = g.hanRiver?.spine;
      if (!(spine?.length > 1)) { if (far) show(); return; } // unknown is never far
      const p = cam.position;
      const ground = g.heightAt?.(p.x, p.z);
      const height = Number.isFinite(ground) ? p.y - ground : 0;
      const next = decide(far, waterDistance(spine, p.x, p.z), height);
      if (next === far) return;
      if (!next) return show();
      far = true;
      const want = new Set(NAMES), walk = o => { for (const c of o.children) { if (want.has(c.name)) { if (c.visible) { c.visible = false; hidden.push(c); } } else if (c.children.length && !c.isCamera) walk(c); } };
      walk(scene);
    },
    dispose() { show(); },
  };
}
