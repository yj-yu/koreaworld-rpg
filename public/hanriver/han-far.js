// Han River pieces far from a street-level view (out of bundle, run from han-water.js's update loop).
// From the street, buildings hide the river beyond about two kilometres, but its water, bridges, piers, boats,
// pools and bridge names were still submitted: about ten draw calls in Myeongdong (phone budget 120).
// They are hidden while the eye is near the ground and far from the water, and come back before they could show.
// Seen from above (flight, hills, tall roofs) everything stays. ?hanfar=0 or __koopHanFar = 0 turns this off.
const NAMES = ['han-river-system', 'hangang-piers', 'hangang-boats', 'hangang-cruiser', 'hangang-pools-water', 'hangang-pools-rim',
  'han-bridge-names', 'han-bridge-name-stones'];
// Metres. Pools and piers lie within about 300 m of the water, so hide only past 2.3 km and show again under 2.1 km.
export const HIDE = 2300, SHOW = 2100, LOW = 35, HIGH = 45, CELL = 250;

// Points along the water every CELL metres (from the river mesh, world space), sorted into a coarse grid.
export function riverPoints(positions, matrix) {
  const seen = new Set(), pts = [];
  const e = matrix ? matrix.elements : null;
  for (let i = 0; i < positions.length; i += 3) {
    let x = positions[i], z = positions[i + 2];
    if (e) { const y = positions[i + 1], X = e[0] * x + e[4] * y + e[8] * z + e[12], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; z = Z; }
    const k = Math.round(x / CELL) + ',' + Math.round(z / CELL);
    if (seen.has(k)) continue;
    seen.add(k); pts.push(x, z);
  }
  return new Float32Array(pts);
}

export function nearestWater(pts, x, z) {
  let best = Infinity;
  for (let i = 0; i < pts.length; i += 2) { const dx = pts[i] - x, dz = pts[i + 1] - z, d = dx * dx + dz * dz; if (d < best) best = d; }
  return Math.sqrt(best);
}

// far: current state; returns the new one. Hysteresis on both distance and height so the river never flickers.
export function decide(far, dist, height) {
  if (far) return dist > SHOW && height < HIGH;
  return dist > HIDE && height < LOW;
}

export function createHanFar({ scene }) {
  let pts = null, far = false, frame = 0;
  const hidden = [];
  const off = () => globalThis.__koopHanFar === 0 || /[?&]hanfar=0/.test(globalThis.location?.search || '');
  const show = () => { for (const o of hidden.splice(0)) o.visible = true; far = false; };
  return {
    update() {
      if (++frame % 15) return;
      const g = globalThis.__game, cam = g?.camera;
      if (!cam || off()) { if (far) show(); return; }
      if (!pts) {
        const water = scene.getObjectByName('han-water');
        if (!water?.geometry?.attributes?.position) return;
        water.updateWorldMatrix(true, false);
        pts = riverPoints(water.geometry.attributes.position.array, water.matrixWorld);
      }
      const p = cam.position;
      const ground = g.heightAt?.(p.x, p.z);
      const height = Number.isFinite(ground) ? p.y - ground : 0;
      const next = decide(far, nearestWater(pts, p.x, p.z), height);
      if (next === far) return;
      if (!next) return show();
      far = true;
      const want = new Set(NAMES), walk = o => { for (const c of o.children) { if (want.has(c.name)) { if (c.visible) { c.visible = false; hidden.push(c); } } else if (c.children.length && !c.isCamera) walk(c); } };
      walk(scene);
    },
    dispose() { show(); },
  };
}
