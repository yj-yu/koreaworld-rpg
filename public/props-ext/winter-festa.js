// Gwanghwamun winter light festival and market (광화문 겨울 빛 축제): wooden market huts, string lights over the aisle and a tall light tree.
//   When: the 'winter-light' festival window in public/data/news/events.json (KST month-day on the news clock, the same rule the city
//   news uses), so the square shows what the news says. The booths stay up on rainy days, when the news drops the evening crowd. ?fest=1 forces it on (shots, tests), ?fest=0 off.
//   Where: the paved band of the square east of the water channel (data/gwanghwamun/layout.json: waterway x -117.6, lamp rows x -114.6 and
//   -90.5), z -862 to -768, south of the lawn (x -120.7 to -102.3, z -917.7 to -864.7) and north of the Sejong statue base. Booth count, size, spacing, the arches and the tree are estimates
//   (typical sizes of Korean winter market booths; the city publishes no layout), not a survey. No brand, logo or real stall name.
//   Drawing: 2 instanced meshes (+2 draw calls, only within SPOT.near m of the square): 0 unit boxes (walls, counters, roof slabs, Lambert +
//   instanceColor), 1 bulbs (unlit warm colour, shown when the shop glow of the environment says it is dark, like church-lights).
//   Huts are solid: one collider box each in the streamer collider extra list, removed when the festival ends or the player leaves.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
export const SPOT = { x: -102, z: -815, near: 700 };
export const ROWS = [{ x: -110.5, face: 1 }, { x: -93.5, face: -1 }]; // face: +1 opens east, -1 opens west (towards the aisle)
export const Z0 = -862, Z1 = -768, PITCH = 3.4, HUT = { w: 3.0, d: 2.2, wall: 2.3, peak: 3.15 };
export const TREE = { x: -102, z: -758, h: 12, r: 3.8, turns: 2.5, strands: 8, n: 80 };
const lin = c => c.map(v => v ** 2.2);
const WOOD = [[0.4, 0.31, 0.23], [0.47, 0.37, 0.27], [0.35, 0.27, 0.2]].map(lin), ROOF = [[0.2, 0.21, 0.2], [0.16, 0.24, 0.2]].map(lin);
const AWN = [[0.62, 0.1, 0.1], [0.12, 0.34, 0.2], [0.85, 0.83, 0.78]].map(lin), COUNTER = lin([0.6, 0.46, 0.3]);
const INSIDE = lin([0.62, 0.42, 0.22]), BULB = lin([1, 0.72, 0.38]), STAR = lin([1, 0.9, 0.55]), TREEB = lin([0.95, 0.85, 0.6]);

// [month, day] in KST
export const kstMD = (t = Date.now()) => { const d = new Date(t + 9 * 36e5); return String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); };
export const inWindow = (md, d) => !!d && (d[0] <= d[1] ? md >= d[0] && md <= d[1] : md >= d[0] || md <= d[1]);
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('fest'); return v == null ? null : v !== '0'; } catch { return null; } };

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Layout only (no THREE): boxes [x, y0, z, yaw, sx, sy, sz, rgb, roll], bulbs [x, y, z, s, rgb, sx, sy, sz] (box of 1.4 m x scale), colliders. ground(x, z) = walking surface.
export function layout(ground) {
  const boxes = [], bulbs = [], colls = [], huts = [];
  for (const row of ROWS) for (let z = Z0 + HUT.w / 2, k = 0; z <= Z1 - HUT.w / 2; z += PITCH, k++) {
    const x = row.x, y = ground(x, z);
    if (!Number.isFinite(y)) continue;
    // the hut stands level: skip a spot whose four corners differ by more than 0.35 m (steps, planters, the edge of the deck)
    const hx = HUT.d / 2, hz = HUT.w / 2, ys = [ground(x - hx, z - hz), ground(x + hx, z - hz), ground(x - hx, z + hz), ground(x + hx, z + hz)];
    if (ys.some(v => !Number.isFinite(v)) || Math.max(...ys) - Math.min(...ys) > 0.35) continue;
    const y0 = Math.min(...ys), r = hash(Math.round(z * 3), Math.round(x)), wood = WOOD[Math.floor(r * 3) % 3], aw = AWN[Math.floor(r * 7) % 3];
    huts.push({ x, z, y0, face: row.face });
    // back wall + two side walls + floor block, open front with a counter
    const bx = x - row.face * (HUT.d / 2 - 0.06);
    boxes.push([bx, y0, z, 0, 0.12, HUT.wall, HUT.w, wood]);
    for (const s of [-1, 1]) boxes.push([x, y0, z + s * (HUT.w / 2 - 0.06), 0, HUT.d, HUT.wall, 0.12, wood]);
    boxes.push([x + row.face * (HUT.d / 2 - 0.35), y0, z, 0, 0.5, 1.0, HUT.w - 0.24, COUNTER]);
    // front header board above the opening (no text: real booths carry their own names, which we do not copy)
    boxes.push([x + row.face * (HUT.d / 2 - 0.05), y0 + HUT.wall - 0.42, z, 0, 0.1, 0.42, HUT.w - 0.1, aw]);
    // gable roof: two slabs pitched along the hut depth (ridge runs along z), dark shingles (snow on them comes from the weather layer, not from here)
    const rise = HUT.peak - HUT.wall, half = HUT.d / 2 + 0.25, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
    for (const s of [-1, 1]) {
      boxes.push([x + s * half / 2, y0 + HUT.wall + rise / 2 - 0.06, z, 0, len, 0.1, HUT.w + 0.4, ROOF[r < 0.5 ? 0 : 1], -s * slope]);
    }
    // the lit inside of the back wall (unlit shops are dark at night; open booths glow warm under their own lamps). Lives in the bulb
    //   mesh, so it only shows when the bulbs do; by day the wooden wall behind it is what you see
    bulbs.push([bx + row.face * 0.07, y0 + 0.9 + 0.65, z, 1, INSIDE, 0.02, 1.3 / 1.4, (HUT.w - 0.4) / 1.4]);
    // a strand of warm bulbs under the front eave
    for (let i = 0; i < 7; i++) bulbs.push([x + row.face * (HUT.d / 2 + 0.12), y0 + HUT.wall - 0.05 - 0.12 * Math.sin(Math.PI * i / 6), z - HUT.w / 2 + 0.2 + i * (HUT.w - 0.4) / 6, 0.04, BULB]);
    colls.push(box(x, z, HUT.d / 2, HUT.w / 2, y0 + HUT.peak));
  }
  // string-light arches across the aisle every second hut, between the two eave lines (sag 0.7 m)
  const xa = ROWS[0].x + HUT.d / 2 + 0.1, xb = ROWS[1].x - HUT.d / 2 - 0.1;
  for (let z = Z0 + 4, k = 0; z <= Z1 - 4; z += PITCH * 2, k++) {
    const ya = ground(xa, z), yb = ground(xb, z);
    if (!Number.isFinite(ya) || !Number.isFinite(yb)) continue;
    const top = Math.max(ya, yb) + 3.9;
    for (let i = 0; i <= 18; i++) { const t = i / 18; bulbs.push([xa + (xb - xa) * t, top - 0.7 * Math.sin(Math.PI * t), z, 0.04, i % 3 === 1 ? STAR : BULB]); }
  }
  // light tree at the south entrance of the aisle (the north end is the lawn of the square, an Overture hole of the plaza): bulbs on a cone spiral, a trunk post and a star
  const gy = ground(TREE.x, TREE.z);
  if (Number.isFinite(gy)) {
    boxes.push([TREE.x, gy, TREE.z, 0, 0.16, TREE.h, 0.16, lin([0.25, 0.25, 0.27])]);
    // strands from the top to the base, half winding each way, so the cone reads as a lit net rather than one thin spiral
    for (let k = 0; k < TREE.strands; k++) for (let i = 0; i < TREE.n; i++) {
      const t = i / TREE.n, a = k / TREE.strands * Math.PI * 2 + (k % 2 ? 1 : -1) * t * TREE.turns * Math.PI * 2 / TREE.strands * 2, rr = TREE.r * (1 - t) + 0.1;
      bulbs.push([TREE.x + Math.cos(a) * rr, gy + 0.6 + t * (TREE.h - 0.8), TREE.z + Math.sin(a) * rr, 0.06, (i + k) % 6 ? TREEB : STAR]);
    }
    bulbs.push([TREE.x, gy + TREE.h + 0.35, TREE.z, 0.45, STAR]);
    colls.push(box(TREE.x, TREE.z, 0.6, 0.6, gy + TREE.h));
  }
  return { boxes, bulbs, colls, huts };
}
function box(cx, cz, hx, hz, top) {
  const pts = new Float32Array([cx - hx, cz - hz, cx + hx, cz - hz, cx + hx, cz + hz, cx - hx, cz + hz]);
  return { pts, x0: cx - hx, z0: cz - hz, x1: cx + hx, z1: cz + hz, top, festa: 1 };
}

export function createWinterFesta({ THREE: T0 }, scene, heightAt) {
  let D = null, built = null, dead = 0, lit = -1, timer = 0, checkAt = 0;
  const G = () => window.__game;
  const ground = (x, z) => { const s = G()?.surfaceAt; const v = s ? s(x, z, heightAt(x, z) + 1.5) : heightAt(x, z); return Number.isFinite(v) ? v : heightAt(x, z); };
  fetch(new URL('../data/news/events.json', import.meta.url)).then(r => r.json()).then(j => { D = (j?.fest || []).find(f => f.id === 'winter-light') || null; }, () => {});
  const on = () => { const f = forced(); return f != null ? f : inWindow(kstMD(G()?.news?.now?.() ?? Date.now()), D?.d); };
  const glow = () => G()?.streamer?.mats?.shop?.emissiveIntensity ?? 0;
  const coll = () => G()?.streamer?.collider;
  function clear() {
    if (!built) return;
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    const ex = coll()?.extra; if (ex) for (const c of built.colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    built = null; lit = -1;
  }
  function build() {
    const THREE = G()?.THREE || T0; // the full namespace (the bundle passes a trimmed one without Euler, MeshBasicMaterial)
    const L = layout(ground);
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const bm = new THREE.InstancedMesh(unit, new THREE.MeshLambertMaterial({ color: 0xffffff }), L.boxes.length);
    L.boxes.forEach(([x, y, z, yaw, sx, sy, sz, rgb, roll = 0], i) => {
      bm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, roll)), S.set(sx, sy, sz)));
      bm.setColorAt(i, C.setRGB(...rgb));
    });
    // bulbs: unlit colour (MeshBasic, instanceColor x material colour), so they read as lamps at night; hidden by day (unlit bulbs
    //   of 7 cm are not visible from a few metres anyway)
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0xffffff }), L.bulbs.length);
    L.bulbs.forEach(([x, y, z, s, rgb, sx = s, sy = s, sz = s], i) => { lm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.identity(), S.set(sx, sy, sz))); lm.setColorAt(i, C.setRGB(...rgb)); });
    bm.name = 'winter-festa'; lm.name = 'winter-festa-lights';
    bm.castShadow = bm.receiveShadow = true; lm.visible = false;
    for (const m of [bm, lm]) { m.computeBoundingSphere(); scene.add(m); }
    if (L.colls.length) coll()?.addExtra(L.colls);
    const probes = [[ROWS[0].x, (Z0 + Z1) / 2], [ROWS[1].x, Z0 + 6], [TREE.x, TREE.z]].map(([x, z]) => [x, z, ground(x, z)]);
    built = { meshes: [bm, lm], colls: L.colls, lm, huts: L.huts.length, probes };
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead) return;
      const now = performance.now();
      const near = Math.hypot(px - SPOT.x, pz - SPOT.z) < SPOT.near;
      if (now >= checkAt) {
        checkAt = now + 5000;
        const want = near && (D || forced() != null) && on();
        if (want && built && built.probes.some(([x, z, y]) => Math.abs(ground(x, z) - y) > 0.3)) clear(); // the plaza deck or near terrain arrived after the build
        if (want && !built) { try { build(); } catch (e) { checkAt = now + 60000; console.warn('[winter-festa] build failed', e?.message || e); } } else if (!want && built) clear();
      }
      if (built) {
        const g = glow(), l = g > 0.3 ? 1 : 0;
        if (l !== lit) { built.lm.visible = !!l; lit = l; }
        if (l) built.lm.material.color.setScalar(Math.min(1.6, 0.6 + g * 0.5));
      }
    },
    dispose() { dead = 1; clearInterval(timer); clear(); },
  };
  timer = setInterval(() => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); }, 500);
  return api;
}
